import crypto from 'node:crypto';
import { lookup } from 'node:dns/promises';
import tls from 'node:tls';
import * as cheerio from 'cheerio';
import type { PrismaClient, SgIndustryVertical, SgDiscoverySource, SgRiskLevel } from '@prisma/client';
import type { CacheClient } from '../../common/redis-client';
import { assertSafePublicOrigin, isPrivateOrReservedIp, SsrfBlockedError } from '../../common/ssrf-guard';
import type { EdgeProxyService } from '../proxy/edge-proxy.service';
import { extractStructuredSiteContent } from '../proxy/dom-extractor';
import { renderLuxuryIndustryHtml } from '../proxy/industry-templates';
import type { SandboxLeadService } from '../sandbox/sandbox-lead.service';

interface TlsInspectionResult {
  valid: boolean;
  issuer: string | null;
  expiresAt: Date | null;
  daysRemaining: number | null;
  protocol: string | null;
}

interface FindingSeed {
  category:
    | 'SSL_TLS'
    | 'SECURITY_HEADERS'
    | 'EXPOSED_ADMIN'
    | 'OUTDATED_TECH'
    | 'MIXED_CONTENT'
    | 'PII_LEAK_RISK'
    | 'OPEN_PORT';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  title: string;
  evidenceSnippet: string;
  businessImpact: string;
  virtualPatchAvailable: boolean;
  remediationSummary: string;
}

export class PassiveEasmService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly redis: CacheClient,
    private readonly edgeProxyService: EdgeProxyService,
    private readonly sandboxLeadService: SandboxLeadService,
    private readonly edgeCnameBaseDomain: string
  ) {}

  async scanAndDiagnoseDomain(params: {
    domain: string;
    industryVertical: SgIndustryVertical;
    discoverySource: SgDiscoverySource;
  }) {
    const initialHttpsUrl = `https://${params.domain}`;
    await assertSafePublicOrigin(initialHttpsUrl);

    const dnsRecords = await lookup(params.domain, { all: true, verbatim: true });
    const resolvedIp = dnsRecords.find((r) => !isPrivateOrReservedIp(r.address))?.address ?? null;

    // 1. Passive TLS Inspection
    const tlsInfo = await this.inspectTlsCertificate(params.domain);

    // 2. Safe Public HTTP Fetch (with SSRF validation on every redirect hop)
    const fetchResult = await this.safeFetchPublicHtml(
      tlsInfo.valid ? initialHttpsUrl : `http://${params.domain}`
    );

    const html = fetchResult.body;
    const rawHtmlHash = crypto.createHash('sha256').update(html).digest('hex');
    const $ = cheerio.load(html || '<html><head><title>Empty</title></head><body></body></html>');

    // 3. Tech Stack, DOM, UX & Technical SEO Surface Analysis
    const techStack = this.detectTechStack(fetchResult.headers, html);
    const hasViewport = $('meta[name="viewport"]').length > 0;
    const titleText = $('title').first().text().trim();
    const metaDesc = $('meta[name="description"]').attr('content')?.trim() ?? '';
    const canonicalHref = $('link[rel="canonical"]').attr('href')?.trim() ?? '';
    const h1Count = $('h1').length;
    const imgTotal = $('img').length;
    const imgMissingAlt = $('img').filter((_, el) => !$(el).attr('alt')?.trim()).length;
    const mixedContentCount = html
      ? (html.match(/(?:src|href)=["']http:\/\/[^"']+["']/gi) ?? []).length
      : 0;
    const formCount = $('form').length;
    const scriptCount = $('script').length;

    // 4. Security Findings & Pillar Scoring
    const findings: FindingSeed[] = [];
    let securityScore = 100;

    if (!tlsInfo.valid || !fetchResult.finalUrl.startsWith('https://')) {
      securityScore -= 30;
      findings.push({
        category: 'SSL_TLS',
        severity: 'CRITICAL',
        title: 'Kết nối HTTPS / Chứng chỉ SSL không hợp lệ hoặc chưa bắt buộc',
        evidenceSnippet: `Final URL: ${fetchResult.finalUrl} | TLS valid: ${String(tlsInfo.valid)}`,
        businessImpact:
          'Trình duyệt cảnh báo "Không bảo mật", khiến khách hàng rời bỏ trang và dễ bị nghe lén dữ liệu.',
        virtualPatchAvailable: true,
        remediationSummary: 'Kích hoạt Wildcard TLS 1.3 & HSTS tự động tại lớp biên SG-Shield Edge.',
      });
    } else if (tlsInfo.daysRemaining !== null && tlsInfo.daysRemaining < 21) {
      securityScore -= 12;
      findings.push({
        category: 'SSL_TLS',
        severity: 'HIGH',
        title: `Chứng chỉ SSL sắp hết hạn (còn ${tlsInfo.daysRemaining} ngày)`,
        evidenceSnippet: `Issuer: ${tlsInfo.issuer ?? 'Unknown'} | Expires: ${tlsInfo.expiresAt?.toISOString()}`,
        businessImpact: 'Website có nguy cơ sập truy cập đột ngột nếu quên gia hạn SSL.',
        virtualPatchAvailable: true,
        remediationSummary: 'Tự động hóa gia hạn chứng chỉ tại lớp Edge Proxy.',
      });
    }

    const requiredSecHeaders = [
      {
        header: 'strict-transport-security',
        penalty: 10,
        severity: 'HIGH' as const,
        title: 'Thiếu HTTP Header Strict-Transport-Security (HSTS)',
        impact: 'Dễ bị tấn công hạ cấp giao thức HTTPS xuống HTTP (SSL Stripping).',
      },
      {
        header: 'content-security-policy',
        penalty: 12,
        severity: 'HIGH' as const,
        title: 'Thiếu Content-Security-Policy (CSP)',
        impact: 'Tăng rủi ro chèn mã độc XSS hoặc skimming thanh toán từ script bên thứ ba.',
      },
      {
        header: 'x-frame-options',
        penalty: 8,
        severity: 'MEDIUM' as const,
        title: 'Thiếu X-Frame-Options chống Clickjacking',
        impact: 'Kẻ xấu có thể nhúng website vào iframe ẩn để lừa người dùng bấm nhầm.',
      },
      {
        header: 'x-content-type-options',
        penalty: 6,
        severity: 'MEDIUM' as const,
        title: 'Thiếu X-Content-Type-Options: nosniff',
        impact: 'Trình duyệt có thể diễn giải sai MIME-type của tệp tải lên.',
      },
    ];

    for (const rule of requiredSecHeaders) {
      if (!fetchResult.headers[rule.header]) {
        securityScore -= rule.penalty;
        findings.push({
          category: 'SECURITY_HEADERS',
          severity: rule.severity,
          title: rule.title,
          evidenceSnippet: `Response thiếu header "${rule.header}" tại ${fetchResult.finalUrl}`,
          businessImpact: rule.impact,
          virtualPatchAvailable: true,
          remediationSummary: 'Tiêm bổ sung Security Headers chuẩn OWASP ngay tại Edge Reverse Proxy.',
        });
      }
    }

    const serverBanner = fetchResult.headers['server'] ?? '';
    const poweredBy = fetchResult.headers['x-powered-by'] ?? '';
    if (poweredBy || /\d+\.\d+/.test(serverBanner)) {
      securityScore -= 8;
      findings.push({
        category: 'OUTDATED_TECH',
        severity: 'MEDIUM',
        title: 'Lộ phiên bản công nghệ máy chủ qua HTTP Header',
        evidenceSnippet: `Server: "${serverBanner || 'hidden'}" | X-Powered-By: "${poweredBy || 'none'}"`,
        businessImpact:
          'Giúp công cụ quét tự động của tin tặc xác định nhanh lỗ hổng CVE theo đúng phiên bản.',
        virtualPatchAvailable: true,
        remediationSummary: 'Ẩn dấu vân tay máy chủ gốc (Header Sanitization) tại Edge Gateway.',
      });
    }

    if (mixedContentCount > 0) {
      securityScore -= 10;
      findings.push({
        category: 'MIXED_CONTENT',
        severity: 'MEDIUM',
        title: `Phát hiện ${mixedContentCount} liên kết tài nguyên HTTP không mã hóa (Mixed Content)`,
        evidenceSnippet: `Found ${mixedContentCount} http:// resource references in HTML`,
        businessImpact: 'Làm mất biểu tượng khóa an toàn và ảnh hưởng uy tín khi giao dịch.',
        virtualPatchAvailable: true,
        remediationSummary: 'Tự động viết lại sang HTTPS khi HTML đi qua Edge Reverse Proxy.',
      });
    }

    if (techStack.cms === 'WordPress') {
      securityScore -= 8;
      findings.push({
        category: 'EXPOSED_ADMIN',
        severity: 'HIGH',
        title: 'Phát hiện nền tảng WordPress công khai — rủi ro dò quét xmlrpc.php & wp-login',
        evidenceSnippet: `Detected WordPress signatures in DOM/headers`,
        businessImpact: 'Thường xuyên bị bot brute-force mật khẩu quản trị hoặc tấn công plugin cũ.',
        virtualPatchAvailable: true,
        remediationSummary: 'Áp dụng rule Virtual Patching VPATCH-WP-004 và khóa đường dẫn nhạy cảm tại Edge.',
      });
    }

    securityScore = Math.max(15, Math.min(100, securityScore));

    // UX Score Calculation
    let uxScore = 92;
    const frictionPoints: string[] = [];
    if (!hasViewport) {
      uxScore -= 28;
      frictionPoints.push('Thiếu thẻ meta viewport: giao diện bị thu nhỏ/vỡ khung trên điện thoại.');
    }
    if (fetchResult.ttfbMs > 1200) {
      uxScore -= 18;
      frictionPoints.push(`Tốc độ phản hồi Origin chậm (TTFB ${fetchResult.ttfbMs}ms > 1200ms).`);
    } else if (fetchResult.ttfbMs > 600) {
      uxScore -= 8;
      frictionPoints.push(`TTFB trung bình (${fetchResult.ttfbMs}ms), có thể tăng tốc bằng Edge Cache.`);
    }
    if (scriptCount > 18) {
      uxScore -= 12;
      frictionPoints.push(`Tải quá nhiều script đồng bộ (${scriptCount} thẻ <script>), gây trễ tương tác.`);
    }
    if (formCount === 0) {
      uxScore -= 8;
      frictionPoints.push('Thiếu biểu mẫu/CTA thu thập nhu cầu khách hàng rõ ràng trên trang chủ.');
    }
    uxScore = Math.max(20, Math.min(100, uxScore));

    // SEO Score Calculation
    let seoScore = 95;
    if (!titleText) seoScore -= 20;
    if (!metaDesc) seoScore -= 15;
    if (!canonicalHref) seoScore -= 10;
    if (h1Count === 0 || h1Count > 2) seoScore -= 10;
    if (imgMissingAlt > 0) seoScore -= Math.min(15, imgMissingAlt * 3);
    seoScore = Math.max(25, Math.min(100, seoScore));

    const overallRiskLevel: SgRiskLevel =
      securityScore < 50
        ? 'CRITICAL'
        : securityScore < 70
          ? 'HIGH'
          : securityScore < 85
            ? 'MEDIUM'
            : 'LOW';

    const recommendedTemplateMap: Record<SgIndustryVertical, string> = {
      HEALTHCARE: 'modern-clinic-v1',
      EDUCATION: 'edu-portal-v1',
      RETAIL: 'retail-fast-v2',
      PORTAL: 'portal-clean-v1',
      CORPORATE: 'modern-corporate-v1',
    };
    const recommendedTemplateId = recommendedTemplateMap[params.industryVertical];

    const executiveSummary =
      `Kết quả thu thập bề mặt thụ động cho ${params.domain} (IP: ${resolvedIp ?? 'N/A'}, TTFB: ${fetchResult.ttfbMs}ms): ` +
      `Điểm An ninh ${securityScore}/100, Trải nghiệm UX ${uxScore}/100, Technical SEO ${seoScore}/100. ` +
      `Phát hiện ${findings.length} vấn đề bề mặt có thể vá ảo tức thì qua SG-Shield Reverse Proxy mà giữ nguyên 100% URL và mã nguồn gốc.`;

    // 5. Persist Target Domain + Snapshot + Audit + Findings + UI Report + Sandbox + Lead
    const targetDomain = await this.prisma.sgTargetDomain.upsert({
      where: { domain: params.domain },
      create: {
        domain: params.domain,
        canonicalOriginUrl: fetchResult.finalUrl,
        industryVertical: params.industryVertical,
        discoverySource: params.discoverySource,
        cnameTarget: `edge-${params.domain.replace(/\./g, '-')}.${this.edgeCnameBaseDomain}`,
        sslStatus: tlsInfo.valid ? 'VALID' : 'INVALID',
        status: 'PREVIEW_READY',
      },
      update: {
        canonicalOriginUrl: fetchResult.finalUrl,
        industryVertical: params.industryVertical,
        sslStatus: tlsInfo.valid ? 'VALID' : 'INVALID',
        status: 'PREVIEW_READY',
      },
    });

    const snapshot = await this.prisma.sgCrawlSnapshot.create({
      data: {
        targetDomainId: targetDomain.id,
        httpStatus: fetchResult.statusCode,
        ipAddress: resolvedIp,
        sslIssuer: tlsInfo.issuer,
        sslExpiresAt: tlsInfo.expiresAt,
        openPorts: tlsInfo.valid ? [80, 443] : [80],
        techStack,
        domMetrics: {
          hasViewport,
          h1Count,
          imgTotal,
          imgMissingAlt,
          mixedContentCount,
          formCount,
          scriptCount,
          titleLength: titleText.length,
        },
        cwvBaseline: {
          ttfbMs: fetchResult.ttfbMs,
          lcpMs: Math.round(fetchResult.ttfbMs * 2.4 + scriptCount * 45),
          cls: hasViewport ? 0.04 : 0.28,
          inpMs: Math.min(450, 90 + scriptCount * 12),
        },
        rawHtmlHash,
      },
    });

    const slugSuffix = crypto.randomBytes(3).toString('hex');
    const publicSlug = `${params.domain.replace(/[^a-z0-9]+/g, '-')}-${slugSuffix}`;

    const audit = await this.prisma.sgSecurityAudit.create({
      data: {
        targetDomainId: targetDomain.id,
        snapshotId: snapshot.id,
        publicSlug,
        securityScore,
        uxScore,
        seoScore,
        overallRiskLevel,
        executiveSummary,
        isPublicReport: true,
        findings: {
          create: findings,
        },
        uiAuditReport: {
          create: {
            mobileReadinessScore: hasViewport ? Math.min(95, uxScore + 5) : 38,
            accessibilityScore: imgMissingAlt === 0 ? 88 : Math.max(45, 88 - imgMissingAlt * 4),
            conversionFrictionPoints: frictionPoints,
            recommendedTemplateId,
            aiRedesignRationale:
              `Đề xuất áp dụng khung giao diện "${recommendedTemplateId}" tại lớp biên Proxy giúp chuẩn hóa hiển thị di động, nén tài nguyên và bảo toàn toàn bộ đường dẫn SEO hiện hữu.`,
            estimatedConversionLift: uxScore < 65 ? 32.5 : 18.0,
          },
        },
      },
    });

    // Normalize homepage into sg_crawled_pages & auto-seed discovered external prospects into sg_prospect_fishpond
    const homeStructured = extractStructuredSiteContent(html, params.domain, fetchResult.finalUrl);
    const homeMetrics = this.computeNormalizedPageAudit({
      url: fetchResult.finalUrl,
      path: '/',
      pageType: 'HOME',
      statusCode: fetchResult.statusCode,
      ttfbMs: fetchResult.ttfbMs,
      headers: fetchResult.headers,
      html,
      structured: homeStructured,
    });

    await this.prisma.sgCrawledPage.create({
      data: {
        auditId: audit.id,
        targetDomainId: targetDomain.id,
        ...homeMetrics,
        structuredContent: homeStructured as object,
      },
    });

    await this.harvestOutboundDomainsToFishpond(
      homeStructured.discoveredExternalDomains,
      params.domain,
      params.industryVertical
    );

    // Generate live luxury transformed preview HTML from extracted real content
    const transformedPreviewHtml = renderLuxuryIndustryHtml(homeStructured, {
      templateKey: recommendedTemplateId,
      injectJsonLd: true,
      antiPhishingBadge: true,
    });

    const sandboxResult = await this.sandboxLeadService.createPreviewSandbox({
      auditId: audit.id,
      templateKey: recommendedTemplateId,
      ttlHours: 168,
      themeTokens: {
        primaryColor: homeStructured.brandPalette.primaryColor,
        accentColor: homeStructured.brandPalette.secondaryColor,
        brandName: homeStructured.brandName.slice(0, 80) || params.domain,
      },
    });

    await this.redis.set(
      sandboxResult.cacheKey,
      transformedPreviewHtml,
      'EX',
      168 * 3600
    );

    return {
      targetDomainId: targetDomain.id,
      auditId: audit.id,
      domain: params.domain,
      status: targetDomain.status,
      reportSlug: publicSlug,
      reportUrl: `/bao-cao/${publicSlug}`,
      previewSlug: sandboxResult.previewSlug,
      previewUrl: sandboxResult.previewUrl,
      chatSessionId: sandboxResult.chatSessionId,
      securityScore,
      uxScore,
      seoScore,
      overallRiskLevel,
      findingsCount: findings.length,
      discoveredSubpagesCount: homeStructured.discoveredInternalLinks.length,
      message: `Đã hoàn tất chẩn đoán thụ động cho ${params.domain} (${findings.length} phát hiện bề mặt, phát hiện ${homeStructured.discoveredInternalLinks.length} trang con).`,
    };
  }

  async deepScanAuditPages(auditId: string, maxPages = 10) {
    const audit = await this.prisma.sgSecurityAudit.findUniqueOrThrow({
      where: { id: auditId },
      include: {
        targetDomain: true,
        crawledPages: { where: { path: '/' }, take: 1 },
      },
    });

    const homePage = audit.crawledPages[0];
    let links =
      ((homePage?.structuredContent as { discoveredInternalLinks?: Array<{ url: string; path: string; pageType: string }> } | null)
        ?.discoveredInternalLinks ?? []);

    if (links.length === 0) {
      const originRes = await this.safeFetchPublicHtml(audit.targetDomain.canonicalOriginUrl);
      const structured = extractStructuredSiteContent(
        originRes.body,
        audit.targetDomain.domain,
        originRes.finalUrl
      );
      links = structured.discoveredInternalLinks;
    }

    const targets = links.slice(0, Math.min(15, Math.max(1, maxPages)));
    const results: Array<{ path: string; pageType: string; httpStatus: number; seoScore: number; uxScore: number }> = [];

    // Process in controlled batches of 3 to stay respectful and within memory limits
    for (let i = 0; i < targets.length; i += 3) {
      const batch = targets.slice(i, i + 3);
      const batchSettled = await Promise.all(
        batch.map(async (target) => {
          try {
            const res = await this.safeFetchPublicHtml(target.url);
            const structured = extractStructuredSiteContent(
              res.body,
              audit.targetDomain.domain,
              res.finalUrl
            );
            const normalized = this.computeNormalizedPageAudit({
              url: res.finalUrl,
              path: target.path,
              pageType: target.pageType,
              statusCode: res.statusCode,
              ttfbMs: res.ttfbMs,
              headers: res.headers,
              html: res.body,
              structured,
            });

            await this.prisma.sgCrawledPage.upsert({
              where: { auditId_path: { auditId: audit.id, path: target.path } },
              create: {
                auditId: audit.id,
                targetDomainId: audit.targetDomainId,
                ...normalized,
                structuredContent: structured as object,
              },
              update: {
                ...normalized,
                structuredContent: structured as object,
                crawledAt: new Date(),
              },
            });

            await this.harvestOutboundDomainsToFishpond(
              structured.discoveredExternalDomains,
              audit.targetDomain.domain,
              audit.targetDomain.industryVertical
            );

            return {
              path: target.path,
              pageType: target.pageType,
              httpStatus: normalized.httpStatus,
              seoScore: normalized.seoScore,
              uxScore: normalized.uxScore,
            };
          } catch {
            return null;
          }
        })
      );

      for (const item of batchSettled) {
        if (item) results.push(item);
      }
    }

    // Recompute aggregate UX and SEO averages across all normalized pages
    const allPages = await this.prisma.sgCrawledPage.findMany({
      where: { auditId: audit.id },
      select: { uxScore: true, seoScore: true },
    });

    if (allPages.length > 0) {
      const avgUx = Math.round(allPages.reduce((s, p) => s + p.uxScore, 0) / allPages.length);
      const avgSeo = Math.round(allPages.reduce((s, p) => s + p.seoScore, 0) / allPages.length);
      await this.prisma.sgSecurityAudit.update({
        where: { id: audit.id },
        data: { uxScore: avgUx, seoScore: avgSeo },
      });
    }

    return {
      auditId: audit.id,
      domain: audit.targetDomain.domain,
      pagesScannedCount: results.length,
      totalNormalizedPages: allPages.length,
      pages: results,
    };
  }

  private computeNormalizedPageAudit(params: {
    url: string;
    path: string;
    pageType: string;
    statusCode: number;
    ttfbMs: number;
    headers: Record<string, string>;
    html: string;
    structured: ReturnType<typeof extractStructuredSiteContent>;
  }) {
    const $ = cheerio.load(params.html || '<html></html>');
    const hasViewport = $('meta[name="viewport"]').length > 0;
    const h1Text = $('h1').first().text().replace(/\s+/g, ' ').trim();
    const wordCount = $('body').text().trim().split(/\s+/).filter(Boolean).length;
    const imgTotal = $('img').length;
    const imgMissingAlt = $('img').filter((_, el) => !$(el).attr('alt')?.trim()).length;
    const mixedContentCount = (params.html.match(/(?:src|href)=["']http:\/\/[^"']+["']/gi) ?? []).length;
    const formCount = $('form').length;

    const secHeaderKeys = [
      'strict-transport-security',
      'content-security-policy',
      'x-frame-options',
      'x-content-type-options',
    ];
    const presentHeaders = secHeaderKeys.filter((k) => Boolean(params.headers[k])).length;
    const securityHeadersScore = Math.round((presentHeaders / secHeaderKeys.length) * 100);

    const issues: string[] = [];
    let uxScore = 95;
    if (!hasViewport) {
      uxScore -= 25;
      issues.push('Thiếu thẻ meta viewport (lỗi hiển thị Mobile)');
    }
    if (params.ttfbMs > 1200) {
      uxScore -= 18;
      issues.push(`TTFB chậm (${params.ttfbMs}ms)`);
    }
    if (mixedContentCount > 0) {
      uxScore -= 10;
      issues.push(`${mixedContentCount} tài nguyên http:// không mã hóa`);
    }
    if (params.statusCode >= 400 || params.statusCode === 0) {
      uxScore -= 35;
      issues.push(`HTTP Status bất thường (${params.statusCode})`);
    }
    uxScore = Math.max(15, Math.min(100, uxScore));

    let seoScore = 95;
    if (!params.structured.pageTitle) {
      seoScore -= 20;
      issues.push('Thiếu thẻ <title>');
    }
    if (!$('meta[name="description"]').attr('content')?.trim()) {
      seoScore -= 15;
      issues.push('Thiếu meta description');
    }
    if (!$('link[rel="canonical"]').attr('href')?.trim()) {
      seoScore -= 10;
      issues.push('Thiếu link rel="canonical"');
    }
    if (!h1Text) {
      seoScore -= 12;
      issues.push('Thiếu thẻ <h1>');
    }
    if (imgMissingAlt > 0) {
      seoScore -= Math.min(15, imgMissingAlt * 3);
      issues.push(`${imgMissingAlt}/${imgTotal} ảnh thiếu thuộc tính alt`);
    }
    seoScore = Math.max(20, Math.min(100, seoScore));

    return {
      url: params.url.slice(0, 1024),
      path: params.path.slice(0, 512),
      pageType: params.pageType,
      httpStatus: params.statusCode,
      ttfbMs: params.ttfbMs,
      title: params.structured.pageTitle.slice(0, 512),
      metaDescription: params.structured.metaDescription,
      canonicalUrl: params.structured.canonicalUrl.slice(0, 512),
      h1Text: h1Text.slice(0, 500) || null,
      hasViewport,
      wordCount,
      imgTotal,
      imgMissingAlt,
      mixedContentCount,
      formCount,
      securityHeadersScore,
      uxScore,
      seoScore,
      issues,
    };
  }

  private async harvestOutboundDomainsToFishpond(
    externalDomains: string[],
    sourceDomain: string,
    vertical: SgIndustryVertical
  ) {
    if (externalDomains.length === 0) return;
    for (const extDomain of externalDomains.slice(0, 6)) {
      try {
        await this.prisma.sgProspectFishpond.upsert({
          where: { domain: extDomain },
          create: {
            domain: extDomain,
            industryVertical: vertical,
            discoverySource: 'OUTBOUND_LINK',
            discoveredFromDomain: sourceDomain,
            detectedSignals: {
              reason: `Phát hiện liên kết trực tiếp từ ${sourceDomain} trong quá trình quét thụ động`,
            },
            opportunityScore: 68,
            status: 'SUGGESTED',
          },
          update: {},
        });
      } catch {
        // Ignore duplicate/constraint noise in concurrent discovery
      }
    }
  }

  private async inspectTlsCertificate(hostname: string): Promise<TlsInspectionResult> {
    return new Promise((resolve) => {
      const socket = tls.connect(
        { host: hostname, port: 443, servername: hostname, rejectUnauthorized: false },
        () => {
          const cert = socket.getPeerCertificate();
          const authorized = socket.authorized;
          const protocol = socket.getProtocol();
          socket.end();

          if (!cert || !cert.valid_to) {
            resolve({ valid: false, issuer: null, expiresAt: null, daysRemaining: null, protocol });
            return;
          }

          const expiresAt = new Date(cert.valid_to);
          const daysRemaining = Math.floor((expiresAt.getTime() - Date.now()) / (86400 * 1000));
          const issuerObj = cert.issuer as unknown as Record<string, string | undefined>;
          const issuer = issuerObj?.O ?? issuerObj?.CN ?? 'Unknown CA';

          resolve({
            valid: authorized && daysRemaining > 0,
            issuer,
            expiresAt,
            daysRemaining,
            protocol,
          });
        }
      );

      socket.setTimeout(4500, () => {
        socket.destroy();
        resolve({ valid: false, issuer: null, expiresAt: null, daysRemaining: null, protocol: null });
      });

      socket.on('error', () => {
        resolve({ valid: false, issuer: null, expiresAt: null, daysRemaining: null, protocol: null });
      });
    });
  }

  private async safeFetchPublicHtml(startUrl: string): Promise<{
    finalUrl: string;
    statusCode: number;
    ttfbMs: number;
    headers: Record<string, string>;
    body: string;
  }> {
    let currentUrl = startUrl;
    const startedAt = Date.now();

    for (let hop = 0; hop < 4; hop++) {
      await assertSafePublicOrigin(currentUrl);
      try {
        const res = await fetch(currentUrl, {
          method: 'GET',
          headers: {
            'user-agent': 'SG-Shield-Passive-EASM/1.0 (+https://sogia.lamthutuc.vn)',
            accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
          },
          redirect: 'manual',
          signal: AbortSignal.timeout(6500),
        });

        if (res.status >= 300 && res.status < 400) {
          const location = res.headers.get('location');
          if (!location) break;
          currentUrl = new URL(location, currentUrl).toString();
          continue;
        }

        const ttfbMs = Date.now() - startedAt;
        const headers: Record<string, string> = {};
        res.headers.forEach((val, key) => {
          headers[key.toLowerCase()] = val;
        });

        const rawText = await res.text();
        return {
          finalUrl: currentUrl,
          statusCode: res.status,
          ttfbMs,
          headers,
          body: rawText.slice(0, 512_000),
        };
      } catch (err) {
        if (err instanceof SsrfBlockedError) throw err;
        break;
      }
    }

    return {
      finalUrl: currentUrl,
      statusCode: 0,
      ttfbMs: Date.now() - startedAt,
      headers: {},
      body: `<html><head><title>${new URL(startUrl).hostname}</title></head><body><h1>Không thể kết nối HTTP tới ${new URL(startUrl).hostname}</h1></body></html>`,
    };
  }

  private detectTechStack(headers: Record<string, string>, html: string): Record<string, string> {
    const stack: Record<string, string> = {};
    if (headers['server']) stack.server = headers['server'];
    if (headers['x-powered-by']) stack.poweredBy = headers['x-powered-by'];
    if (headers['cf-ray']) stack.cdn = 'Cloudflare';

    if (/wp-content|wp-includes|wordpress/i.test(html)) stack.cms = 'WordPress';
    else if (/\/_next\/static|__NEXT_DATA__/i.test(html)) stack.framework = 'Next.js';
    else if (/laravel|csrf-token/i.test(html)) stack.framework = 'Laravel / PHP';
    else if (/__VIEWSTATE|asp\.net/i.test(html)) stack.framework = 'ASP.NET';

    if (/jquery/i.test(html)) stack.jsLib = 'jQuery';
    if (/bootstrap/i.test(html)) stack.cssFramework = 'Bootstrap';
    return stack;
  }
}
