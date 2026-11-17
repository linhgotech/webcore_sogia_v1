import * as cheerio from 'cheerio';
import sanitizeHtml from 'sanitize-html';
import type { PrismaClient } from '@prisma/client';
import type { CacheClient } from '../../common/redis-client';
import { assertSafePublicOrigin, SsrfBlockedError } from '../../common/ssrf-guard';
import { hashClientIp, SlidingWindowRateLimiter } from '../../common/rate-limiter';
import { ExtractionSelectorsSchema } from '../../common/validation';

export interface EdgeProxyRequest {
  host: string;
  method: string;
  pathWithQuery: string;
  headers: Record<string, string | undefined>;
  clientIp: string;
  body?: string;
}

export interface EdgeProxyResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

interface WafSignature {
  ruleId: string;
  pattern: RegExp;
  riskScore: number;
  description: string;
}

const WAF_SIGNATURES: WafSignature[] = [
  {
    ruleId: 'WAF-SQLI-001',
    pattern: /(\bunion\b.*\bselect\b|\bor\b\s+1\s*=\s*1\b|;\s*drop\s+table|\bsleep\(\d+\)|benchmark\()/i,
    riskScore: 90,
    description: 'SQL Injection payload detected',
  },
  {
    ruleId: 'WAF-XSS-002',
    pattern: /(<script\b|javascript:|onerror\s*=|onload\s*=|<iframe\b[^>]*srcdoc)/i,
    riskScore: 85,
    description: 'Cross-Site Scripting payload detected',
  },
  {
    ruleId: 'WAF-TRAVERSAL-003',
    pattern: /(\.\.\/|\.\.\\|%2e%2e%2f|\/etc\/passwd|boot\.ini)/i,
    riskScore: 88,
    description: 'Path Traversal attempt detected',
  },
  {
    ruleId: 'VPATCH-WP-004',
    pattern: /(xmlrpc\.php|\?author=\d+|wp-config\.php\.bak|\.env(\.local|\.prod)?)/i,
    riskScore: 80,
    description: 'Virtual Patch: Blocked sensitive CMS/config probe',
  },
];

export class EdgeProxyService {
  private readonly rateLimiter: SlidingWindowRateLimiter;

  constructor(
    private readonly prisma: PrismaClient,
    private readonly redis: CacheClient,
    private readonly ipHashSalt: string
  ) {
    this.rateLimiter = new SlidingWindowRateLimiter(redis);
  }

  async handleRequest(req: EdgeProxyRequest): Promise<EdgeProxyResponse> {
    const cleanHost = req.host.split(':')[0].toLowerCase();
    const config = await this.loadCachedProxyConfig(cleanHost);

    if (!config || !config.isEnabled) {
      return {
        statusCode: 404,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ error: 'EDGE_DOMAIN_NOT_CONFIGURED', host: cleanHost }),
      };
    }

    // 1. Edge Rate Limiting
    const rl = await this.rateLimiter.consume(
      `proxy:${cleanHost}:${req.clientIp}`,
      config.rateLimitRpm,
      60
    );
    if (!rl.allowed) {
      await this.recordWafEvent(config.targetDomainId, req, 'WAF-RATE-004', 'BLOCKED', 75);
      return {
        statusCode: 429,
        headers: {
          'content-type': 'application/json',
          'retry-after': String(rl.resetAfterSeconds),
          'x-sg-shield-action': 'RATE_LIMITED',
        },
        body: JSON.stringify({ error: 'TOO_MANY_REQUESTS', ruleId: 'WAF-RATE-004' }),
      };
    }

    // 2. WAF & Virtual Patching Inspection
    const inspectionPayload = `${req.pathWithQuery} ${req.body ?? ''} ${req.headers['user-agent'] ?? ''}`;
    const matchedRule = WAF_SIGNATURES.find((sig) => sig.pattern.test(inspectionPayload));

    if (matchedRule) {
      const action = config.wafMode === 'BLOCK' ? 'BLOCKED' : 'LOGGED';
      await this.recordWafEvent(
        config.targetDomainId,
        req,
        matchedRule.ruleId,
        action,
        matchedRule.riskScore
      );

      if (action === 'BLOCKED') {
        return {
          statusCode: 403,
          headers: {
            'content-type': 'text/html; charset=utf-8',
            'x-sg-shield-action': 'BLOCKED',
            'x-sg-rule-id': matchedRule.ruleId,
          },
          body: `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>SG-Shield WAF Block</title></head><body style="font-family:sans-serif;background:#0A1628;color:#F8FAFC;padding:48px"><h1>Truy cập bị từ chối bởi SG-Shield Edge WAF</h1><p>Mã quy tắc bảo vệ: <code>${matchedRule.ruleId}</code></p></body></html>`,
        };
      }
    }

    // 3. Route Mode Resolution (Preserving 100% original URL paths & query strings)
    const [pathname] = req.pathWithQuery.split('?');
    const matchedRoute = config.routes
      .sort((a, b) => a.priority - b.priority)
      .find((r) => this.matchWildcardPath(r.pathPattern, pathname));

    if (matchedRoute?.routeMode === 'BLOCK_PUBLIC') {
      await this.recordWafEvent(config.targetDomainId, req, 'ROUTE-ADMIN-LOCK', 'BLOCKED', 70);
      return {
        statusCode: 403,
        headers: { 'content-type': 'application/json', 'x-sg-shield-action': 'ROUTE_LOCKED' },
        body: JSON.stringify({ error: 'PATH_PROTECTED_BY_SG_SHIELD' }),
      };
    }

    // 4. SSRF-Protected Origin Fetch
    const originUrlStr = `${config.originProtocol}://${config.originHost}:${config.originPort}${req.pathWithQuery}`;
    let safeOriginUrl: URL;
    try {
      safeOriginUrl = await assertSafePublicOrigin(originUrlStr);
    } catch (err) {
      const msg = err instanceof SsrfBlockedError ? err.message : 'Origin validation failed';
      return {
        statusCode: 502,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ error: 'ORIGIN_BLOCKED_SSRF_GUARD', detail: msg }),
      };
    }

    const upstreamRes = await fetch(safeOriginUrl.toString(), {
      method: req.method,
      headers: {
        host: config.preserveHostHeader ? cleanHost : config.originHost,
        'user-agent': req.headers['user-agent'] ?? 'SG-Shield-EdgeProxy/1.0',
        'x-forwarded-for': req.clientIp,
        'x-forwarded-host': cleanHost,
      },
      body: ['GET', 'HEAD'].includes(req.method.toUpperCase()) ? undefined : req.body,
      redirect: 'manual',
    });

    const contentType = upstreamRes.headers.get('content-type') ?? 'application/octet-stream';
    const rawBody = await upstreamRes.text();

    // Preserve redirects & non-HTML assets untouched
    if (
      upstreamRes.status >= 300 ||
      !contentType.includes('text/html') ||
      matchedRoute?.routeMode === 'PASSTHROUGH_ORIGIN'
    ) {
      const passthroughHeaders: Record<string, string> = {
        'content-type': contentType,
        'x-sg-shield-edge': 'PASSTHROUGH',
      };
      const location = upstreamRes.headers.get('location');
      if (location) passthroughHeaders['location'] = location;
      return {
        statusCode: upstreamRes.status,
        headers: passthroughHeaders,
        body: rawBody,
      };
    }

    // 5. Dynamic DOM/UI Transformation preserving original URLs, canonical & SEO metadata
    const activeRule = config.domTransformRules.find(
      (rule) => rule.isActive && new RegExp(rule.targetPathRegex).test(pathname)
    );

    const transformedHtml = activeRule
      ? this.transformHtmlWithPreservedSeo(rawBody, {
          domain: cleanHost,
          originalUrl: `https://${cleanHost}${req.pathWithQuery}`,
          selectorsRaw: activeRule.extractionSelectors,
          templateKey: activeRule.injectionTemplateKey,
          customCss: activeRule.customCss ?? '',
          injectJsonLd: activeRule.injectSchemaJsonld,
          antiPhishingBadge: config.antiPhishingBadge,
        })
      : rawBody;

    return {
      statusCode: upstreamRes.status,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': matchedRoute?.cacheBypass
          ? 'no-store'
          : `public, max-age=${config.cacheTtlSeconds}, stale-while-revalidate=60`,
        'strict-transport-security': 'max-age=31536000; includeSubDomains',
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'SAMEORIGIN',
        'x-sg-shield-edge': activeRule ? 'TRANSFORMED' : 'PROXIED',
      },
      body: transformedHtml,
    };
  }

  public transformHtmlWithPreservedSeo(
    rawHtml: string,
    opts: {
      domain: string;
      originalUrl: string;
      selectorsRaw: unknown;
      templateKey: string;
      customCss: string;
      injectJsonLd: boolean;
      antiPhishingBadge: boolean;
    }
  ): string {
    const selectors = ExtractionSelectorsSchema.parse(opts.selectorsRaw ?? {});
    const $ = cheerio.load(rawHtml);

    const pageTitle = $(selectors.title).first().text().trim() || opts.domain;
    const metaDesc =
      $(selectors.metaDescription).attr('content')?.trim() ||
      `Trang thông tin chính thức của ${opts.domain} được bảo vệ bởi SG-Shield Edge WAF.`;
    const canonicalHref = $(selectors.canonical).attr('href')?.trim() || opts.originalUrl;

    const navLinks: Array<{ href: string; label: string }> = [];
    $(selectors.navItems).each((_, el) => {
      const href = $(el).attr('href');
      const label = $(el).text().trim();
      if (href && label && !href.toLowerCase().startsWith('javascript:')) {
        navLinks.push({ href, label });
      }
    });

    const rawMainHtml = $(selectors.mainContent).first().html() || $('body').html() || '';
    const safeMainHtml = sanitizeHtml(rawMainHtml, {
      allowedTags: sanitizeHtml.defaults.allowedTags.concat([
        'img',
        'section',
        'article',
        'header',
        'footer',
        'figure',
        'figcaption',
        'h1',
        'h2',
      ]),
      allowedAttributes: {
        ...sanitizeHtml.defaults.allowedAttributes,
        img: ['src', 'alt', 'width', 'height', 'loading'],
        a: ['href', 'title', 'target', 'rel'],
        '*': ['class'],
      },
      allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    });

    const escapedTitle = this.escapeHtml(pageTitle);
    const escapedDesc = this.escapeHtml(metaDesc);
    const escapedCanonical = this.escapeHtml(canonicalHref);

    const jsonLdBlock = opts.injectJsonLd
      ? `<script type="application/ld+json">${JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: pageTitle,
          description: metaDesc,
          url: canonicalHref,
          publisher: { '@type': 'Organization', name: opts.domain },
        })}</script>`
      : '';

    const shieldBanner = opts.antiPhishingBadge
      ? `<div role="status" style="background:#0A1628;color:#10B981;font-size:13px;padding:8px 16px;text-align:center;border-bottom:1px solid #1E3A5F">✓ Kết nối chính chủ xác thực &amp; bảo vệ 24/7 bởi <strong>SG-Shield Edge</strong></div>`
      : '';

    const navHtml = navLinks
      .slice(0, 8)
      .map(
        (item) =>
          `<a href="${this.escapeHtml(item.href)}" style="color:#E2E8F0;text-decoration:none;font-weight:500">${this.escapeHtml(item.label)}</a>`
      )
      .join('');

    return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapedTitle}</title>
  <meta name="description" content="${escapedDesc}" />
  <link rel="canonical" href="${escapedCanonical}" />
  ${jsonLdBlock}
  <style>
    body{margin:0;font-family:Inter,system-ui,sans-serif;background:#F8FAFC;color:#0F172A;line-height:1.65}
    .sg-header{background:#0A1628;padding:16px 24px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px}
    .sg-nav{display:flex;gap:20px;flex-wrap:wrap}
    .sg-container{max-width:1120px;margin:32px auto;padding:0 20px}
    .sg-card{background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;padding:32px;box-shadow:0 4px 20px rgba(10,22,40,0.06)}
    .sg-card img{max-width:100%;height:auto;border-radius:10px}
    ${opts.customCss}
  </style>
</head>
<body data-sg-template="${this.escapeHtml(opts.templateKey)}">
  ${shieldBanner}
  <header class="sg-header">
    <strong style="color:#FFFFFF;font-size:18px">${this.escapeHtml(opts.domain)}</strong>
    <nav class="sg-nav" aria-label="Điều hướng chính">${navHtml}</nav>
  </header>
  <main class="sg-container">
    <article class="sg-card">
      ${safeMainHtml}
    </article>
  </main>
</body>
</html>`;
  }

  private async loadCachedProxyConfig(domain: string) {
    const cacheKey = `sg:proxy:cfg:${domain}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached) as NonNullable<Awaited<ReturnType<typeof this.fetchProxyConfigFromDb>>>;
    }

    const dbConfig = await this.fetchProxyConfigFromDb(domain);
    if (dbConfig) {
      await this.redis.set(cacheKey, JSON.stringify(dbConfig), 'EX', 60);
    }
    return dbConfig;
  }

  private async fetchProxyConfigFromDb(domain: string) {
    const domainRecord = await this.prisma.sgTargetDomain.findUnique({
      where: { domain },
      include: {
        proxyConfig: {
          include: {
            routes: true,
            domTransformRules: true,
          },
        },
      },
    });
    return domainRecord?.proxyConfig ?? null;
  }

  private async recordWafEvent(
    targetDomainId: string,
    req: EdgeProxyRequest,
    ruleId: string,
    actionTaken: 'BLOCKED' | 'CHALLENGED' | 'LOGGED',
    riskScore: number
  ): Promise<void> {
    await this.prisma.sgWafLog.create({
      data: {
        targetDomainId,
        clientIpHash: hashClientIp(req.clientIp, this.ipHashSalt),
        requestMethod: req.method.slice(0, 10),
        requestPath: req.pathWithQuery.slice(0, 1024),
        ruleId,
        actionTaken,
        riskScore,
        userAgent: req.headers['user-agent']?.slice(0, 512),
        countryCode: req.headers['cf-ipcountry']?.slice(0, 8) ?? 'VN',
      },
    });
  }

  private matchWildcardPath(pattern: string, pathname: string): boolean {
    const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
    return new RegExp(`^${escaped}$`).test(pathname);
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
