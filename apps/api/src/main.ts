import crypto from 'node:crypto';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';
import client from '@prometheus-io/client';
import { z } from 'zod';
import {
  ChatMessageSchema,
  CreateSandboxSchema,
  SandboxEventSchema,
  ScanDomainSchema,
} from './common/validation';
import { assertSafePublicOrigin, SsrfBlockedError } from './common/ssrf-guard';
import { SlidingWindowRateLimiter } from './common/rate-limiter';
import { createCacheClient } from './common/redis-client';
import { ensureExtendedSgTables } from './common/db-bootstrap';
import { EdgeProxyService } from './modules/proxy/edge-proxy.service';
import { SandboxLeadService } from './modules/sandbox/sandbox-lead.service';
import { SeoMetadataService } from './modules/seo/seo-metadata.service';
import { KnowledgeRagService } from './modules/rag/knowledge-rag.service';
import { PassiveEasmService } from './modules/easm/passive-easm.service';
import { FishpondService } from './modules/fishpond/fishpond.service';

const prisma = new PrismaClient();
const redis = createCacheClient();

// trustProxy: true is mandatory behind Render.com Load Balancer so request.ip reflects the real client IP
const app = Fastify({ logger: true, trustProxy: true });

const allowedOrigins = (
  process.env.CORS_ORIGINS ?? 'https://sogia.lamthutuc.vn,http://localhost:3000'
)
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.register(cors, {
  origin: (origin, cb) => {
    // Allow non-browser SSR/health requests (no Origin header) or explicitly allowlisted origins
    if (!origin || allowedOrigins.includes(origin)) {
      cb(null, true);
      return;
    }
    cb(new Error('CORS_ORIGIN_NOT_ALLOWED'), false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
});

app.addHook('onSend', async (_request, reply, payload) => {
  reply.header('X-Content-Type-Options', 'nosniff');
  reply.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  return payload;
});

// Prometheus Metrics Registry
const register = new client.Registry();
client.collectDefaultMetrics({ register });
const proxyLatencyHistogram = new client.Histogram({
  name: 'sg_edge_proxy_duration_seconds',
  help: 'Edge reverse proxy processing latency in seconds',
  labelNames: ['status_code', 'edge_mode'],
  buckets: [0.005, 0.015, 0.03, 0.05, 0.1, 0.25, 0.5, 1],
  registers: [register],
});

const ipSalt = process.env.IP_HASH_SALT ?? crypto.randomBytes(16).toString('hex');
const publicBaseUrl = process.env.PUBLIC_BASE_URL ?? 'https://sogia.lamthutuc.vn';
const edgeCnameBaseDomain = process.env.EDGE_CNAME_BASE_DOMAIN ?? 'edge.sogia.lamthutuc.vn';
const metricsBearerToken = process.env.METRICS_BEARER_TOKEN;

const rateLimiter = new SlidingWindowRateLimiter(redis);
const edgeProxyService = new EdgeProxyService(prisma, redis, ipSalt);
const sandboxLeadService = new SandboxLeadService(
  prisma,
  redis,
  async (originUrl, domain, templateKey) => {
    await assertSafePublicOrigin(originUrl);
    const res = await fetch(originUrl, {
      headers: { 'user-agent': 'SG-Shield-Preview-Engine/1.0' },
      signal: AbortSignal.timeout(5000),
    });
    const html = (await res.text()).slice(0, 512_000);
    return edgeProxyService.transformHtmlWithPreservedSeo(html, {
      domain,
      originalUrl: originUrl,
      selectorsRaw: {},
      templateKey,
      customCss: '',
      injectJsonLd: true,
      antiPhishingBadge: true,
    });
  }
);
const seoMetadataService = new SeoMetadataService(prisma, publicBaseUrl);
const knowledgeRagService = new KnowledgeRagService(prisma, sandboxLeadService);
const passiveEasmService = new PassiveEasmService(
  prisma,
  redis,
  edgeProxyService,
  sandboxLeadService,
  edgeCnameBaseDomain
);
const fishpondService = new FishpondService(prisma, passiveEasmService);

app.get('/api/v1/health', async () => {
  await prisma.$queryRaw`SELECT 1`;
  await redis.ping();
  return {
    status: 'ok',
    service: 'sg-shield-api-proxy',
    cache: redis.mode,
    timestamp: new Date().toISOString(),
  };
});

app.get('/metrics', async (request, reply) => {
  if (metricsBearerToken) {
    const authHeader = request.headers.authorization;
    if (authHeader !== `Bearer ${metricsBearerToken}`) {
      return reply.status(401).send({ error: 'UNAUTHORIZED_METRICS_SCRAPE' });
    }
  }
  reply.header('content-type', register.contentType);
  return register.metrics();
});

app.post('/api/v1/audits/scan', async (request, reply) => {
  const rl = await rateLimiter.consume(`scan:${request.ip}`, 10, 60);
  if (!rl.allowed) {
    return reply.status(429).send({ error: 'SCAN_RATE_LIMITED', retryAfter: rl.resetAfterSeconds });
  }

  const parsed = ScanDomainSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten() });
  }

  try {
    const diagnosis = await passiveEasmService.scanAndDiagnoseDomain({
      domain: parsed.data.domain,
      industryVertical: parsed.data.industryVertical,
      discoverySource: parsed.data.discoverySource,
    });
    return reply.status(201).send(diagnosis);
  } catch (err) {
    if (err instanceof SsrfBlockedError) {
      return reply.status(400).send({ error: 'SSRF_BLOCKED', message: err.message });
    }
    request.log.error(err);
    return reply.status(502).send({
      error: 'SCAN_EXECUTION_FAILED',
      message: 'Không thể hoàn tất thu thập thụ động cho tên miền này. Vui lòng kiểm tra lại DNS công khai.',
    });
  }
});

app.get('/api/v1/reports', async () => {
  const audits = await prisma.sgSecurityAudit.findMany({
    where: { isPublicReport: true },
    orderBy: { createdAt: 'desc' },
    take: 30,
    include: {
      targetDomain: true,
      _count: { select: { findings: true } },
      previewSandboxes: {
        where: { status: 'ACTIVE' },
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  });

  return {
    items: audits.map((a) => ({
      auditId: a.id,
      publicSlug: a.publicSlug,
      domain: a.targetDomain.domain,
      industryVertical: a.targetDomain.industryVertical,
      domainStatus: a.targetDomain.status,
      securityScore: a.securityScore,
      uxScore: a.uxScore,
      seoScore: a.seoScore,
      overallRiskLevel: a.overallRiskLevel,
      findingsCount: a._count.findings,
      hasActiveSandbox: a.previewSandboxes.length > 0,
      createdAt: a.createdAt,
    })),
  };
});

app.get('/api/v1/dashboard/overview', async () => {
  const [
    totalDomains,
    totalAudits,
    totalSandboxes,
    hotLeadsCount,
    warmLeadsCount,
    totalWafBlocked,
    recentLeads,
    recentDomains,
    recentWafLogs,
  ] = await Promise.all([
    prisma.sgTargetDomain.count(),
    prisma.sgSecurityAudit.count(),
    prisma.sgPreviewSandbox.count({ where: { status: 'ACTIVE' } }),
    prisma.sgLead.count({ where: { leadTier: 'HOT' } }),
    prisma.sgLead.count({ where: { leadTier: 'WARM' } }),
    prisma.sgWafLog.count({ where: { actionTaken: 'BLOCKED' } }),
    prisma.sgLead.findMany({
      orderBy: [{ leadScore: 'desc' }, { updatedAt: 'desc' }],
      take: 15,
      include: {
        targetDomain: true,
        audit: { select: { publicSlug: true, securityScore: true, uxScore: true } },
      },
    }),
    prisma.sgTargetDomain.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 15,
      include: { proxyConfig: true },
    }),
    prisma.sgWafLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 15,
      include: { targetDomain: { select: { domain: true } } },
    }),
  ]);

  return {
    kpis: {
      totalDomains,
      totalAudits,
      totalSandboxes,
      hotLeadsCount,
      warmLeadsCount,
      totalWafBlocked,
    },
    recentLeads: recentLeads.map((l) => ({
      id: l.id,
      domain: l.targetDomain.domain,
      reportSlug: l.audit.publicSlug,
      securityScore: l.audit.securityScore,
      uxScore: l.audit.uxScore,
      leadScore: l.leadScore,
      leadTier: l.leadTier,
      pipelineStage: l.pipelineStage,
      updatedAt: l.updatedAt,
    })),
    recentDomains: recentDomains.map((d) => ({
      id: d.id,
      domain: d.domain,
      status: d.status,
      industryVertical: d.industryVertical,
      cnameTarget: d.cnameTarget,
      proxyEnabled: d.proxyConfig?.isEnabled ?? false,
      wafMode: d.proxyConfig?.wafMode ?? 'BLOCK',
      updatedAt: d.updatedAt,
    })),
    recentWafLogs: recentWafLogs.map((w) => ({
      id: w.id,
      domain: w.targetDomain.domain,
      method: w.requestMethod,
      path: w.requestPath,
      ruleId: w.ruleId,
      actionTaken: w.actionTaken,
      riskScore: w.riskScore,
      createdAt: w.createdAt,
    })),
  };
});

app.post('/api/v1/proxy/activate', async (request, reply) => {
  const schema = z.object({
    targetDomainId: z.string().uuid(),
    wafMode: z.enum(['MONITOR', 'BLOCK']).default('BLOCK'),
  });
  const parsed = schema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten() });
  }

  const domainRecord = await prisma.sgTargetDomain.findUnique({
    where: { id: parsed.data.targetDomainId },
  });
  if (!domainRecord) {
    return reply.status(404).send({ error: 'DOMAIN_NOT_FOUND' });
  }

  const originUrl = new URL(domainRecord.canonicalOriginUrl);
  const proxyConfig = await prisma.sgProxyConfig.upsert({
    where: { targetDomainId: domainRecord.id },
    create: {
      targetDomainId: domainRecord.id,
      originHost: originUrl.hostname,
      originPort: originUrl.port ? Number(originUrl.port) : originUrl.protocol === 'https:' ? 443 : 80,
      originProtocol: originUrl.protocol.replace(':', ''),
      wafMode: parsed.data.wafMode,
      isEnabled: true,
      antiPhishingBadge: true,
      routes: {
        create: [
          { pathPattern: '/wp-admin/*', routeMode: 'BLOCK_PUBLIC', priority: 10 },
          { pathPattern: '/*', routeMode: 'TRANSFORM_UI', priority: 100 },
        ],
      },
      domTransformRules: {
        create: [
          {
            ruleName: 'Default Modern Responsive Edge Shell',
            targetPathRegex: '^/.*$',
            extractionSelectors: {},
            injectionTemplateKey: 'modern-corporate-v1',
            injectSchemaJsonld: true,
            isActive: true,
          },
        ],
      },
    },
    update: {
      wafMode: parsed.data.wafMode,
      isEnabled: true,
    },
  });

  await prisma.sgTargetDomain.update({
    where: { id: domainRecord.id },
    data: { status: 'ACTIVE_PROXY', dnsVerified: true },
  });

  return {
    proxyConfigId: proxyConfig.id,
    domain: domainRecord.domain,
    status: 'ACTIVE_PROXY',
    wafMode: proxyConfig.wafMode,
    testEdgePath: `/edge-proxy/`,
    cnameTarget: domainRecord.cnameTarget,
  };
});

app.post<{ Params: { auditId: string } }>(
  '/api/v1/audits/:auditId/deep-scan',
  async (request, reply) => {
    const schema = z.object({ maxPages: z.number().int().min(1).max(15).default(8) });
    const parsed = schema.safeParse(request.body ?? {});
    const maxPages = parsed.success ? parsed.data.maxPages : 8;
    const result = await passiveEasmService.deepScanAuditPages(request.params.auditId, maxPages);
    return reply.send(result);
  }
);

app.get<{ Querystring: { status?: string; vertical?: string } }>(
  '/api/v1/fishpond',
  async (request) => {
    const validVertical = ['HEALTHCARE', 'EDUCATION', 'RETAIL', 'CORPORATE', 'PORTAL'].includes(
      request.query.vertical ?? ''
    )
      ? (request.query.vertical as 'HEALTHCARE' | 'EDUCATION' | 'RETAIL' | 'CORPORATE' | 'PORTAL')
      : undefined;
    return fishpondService.listFishpond({
      status: request.query.status,
      industryVertical: validVertical,
    });
  }
);

app.post('/api/v1/fishpond/suggest', async (request, reply) => {
  const schema = z.object({
    industryVertical: z.enum(['HEALTHCARE', 'EDUCATION', 'RETAIL', 'CORPORATE', 'PORTAL']),
  });
  const parsed = schema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten() });
  }
  const result = await fishpondService.suggestProspectsByVertical(parsed.data.industryVertical);
  return reply.send(result);
});

app.post('/api/v1/fishpond/import', async (request, reply) => {
  const schema = z.object({
    domains: z.array(z.string()).min(1).max(25),
    industryVertical: z
      .enum(['HEALTHCARE', 'EDUCATION', 'RETAIL', 'CORPORATE', 'PORTAL'])
      .default('CORPORATE'),
  });
  const parsed = schema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten() });
  }
  const result = await fishpondService.importProspectDomains(
    parsed.data.domains,
    parsed.data.industryVertical
  );
  return reply.status(201).send(result);
});

app.post<{ Params: { id: string } }>(
  '/api/v1/fishpond/:id/deep-scan',
  async (request, reply) => {
    const result = await fishpondService.triggerDeepScanFromFishpond(request.params.id);
    return reply.send(result);
  }
);

app.get<{ Params: { slug: string } }>('/api/v1/reports/:slug', async (request, reply) => {
  const audit = await prisma.sgSecurityAudit.findUnique({
    where: { publicSlug: request.params.slug },
    include: {
      targetDomain: true,
      snapshot: true,
      findings: { orderBy: { severity: 'asc' } },
      uiAuditReport: true,
      crawledPages: { orderBy: { crawledAt: 'asc' } },
      previewSandboxes: {
        where: { status: 'ACTIVE' },
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  });

  if (!audit) {
    return reply.status(404).send({ error: 'REPORT_NOT_FOUND' });
  }

  const jsonLd = seoMetadataService.buildReportJsonLd({
    domain: audit.targetDomain.domain,
    publicSlug: audit.publicSlug,
    securityScore: audit.securityScore,
    uxScore: audit.uxScore,
    seoScore: audit.seoScore,
  });

  return {
    auditId: audit.id,
    publicSlug: audit.publicSlug,
    domain: audit.targetDomain.domain,
    industryVertical: audit.targetDomain.industryVertical,
    securityScore: audit.securityScore,
    uxScore: audit.uxScore,
    seoScore: audit.seoScore,
    overallRiskLevel: audit.overallRiskLevel,
    executiveSummary: audit.executiveSummary,
    cwvBaseline: audit.snapshot.cwvBaseline,
    techStack: audit.snapshot.techStack,
    findings: audit.findings,
    uiAuditReport: audit.uiAuditReport,
    crawledPages: audit.crawledPages.map((p) => ({
      id: p.id,
      url: p.url,
      path: p.path,
      pageType: p.pageType,
      httpStatus: p.httpStatus,
      ttfbMs: p.ttfbMs,
      title: p.title,
      metaDescription: p.metaDescription,
      canonicalUrl: p.canonicalUrl,
      h1Text: p.h1Text,
      hasViewport: p.hasViewport,
      wordCount: p.wordCount,
      imgTotal: p.imgTotal,
      imgMissingAlt: p.imgMissingAlt,
      mixedContentCount: p.mixedContentCount,
      securityHeadersScore: p.securityHeadersScore,
      uxScore: p.uxScore,
      seoScore: p.seoScore,
      issues: p.issues,
    })),
    hasActiveSandbox: audit.previewSandboxes.length > 0,
    jsonLd,
    createdAt: audit.createdAt,
  };
});

app.post('/api/v1/sandboxes', async (request, reply) => {
  const parsed = CreateSandboxSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten() });
  }
  const result = await sandboxLeadService.createPreviewSandbox(parsed.data);
  return reply.status(201).send(result);
});

app.get<{
  Params: { previewSlug: string };
  Querystring: { token?: string; path?: string; template?: string };
}>(
  '/api/v1/sandboxes/:previewSlug',
  async (request, reply) => {
    reply.header('X-Robots-Tag', 'noindex, nofollow, noarchive');
    const token =
      request.query.token ?? (request.headers['x-sg-preview-token'] as string | undefined) ?? '';

    if (!token) {
      return reply.status(401).send({ error: 'MISSING_PREVIEW_TOKEN' });
    }

    const result = await sandboxLeadService.getValidatedSandbox(request.params.previewSlug, token, {
      path: request.query.path,
      templateKey: request.query.template,
    });
    if (!result.authorized) {
      return reply.status(result.reason === 'SANDBOX_EXPIRED' ? 410 : 403).send({
        error: result.reason,
      });
    }
    return result.sandbox;
  }
);

app.post<{ Params: { previewSlug: string } }>(
  '/api/v1/sandboxes/:previewSlug/events',
  async (request, reply) => {
    reply.header('X-Robots-Tag', 'noindex, nofollow');
    const parsed = SandboxEventSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten() });
    }
    const res = await sandboxLeadService.trackSandboxEventAndScoreLead(
      request.params.previewSlug,
      parsed.data
    );
    return reply.send(res);
  }
);

app.post<{ Params: { sessionId: string } }>(
  '/api/v1/chat/sessions/:sessionId/messages',
  async (request, reply) => {
    const parsed = ChatMessageSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten() });
    }
    const result = await knowledgeRagService.handleCustomerChat(
      request.params.sessionId,
      parsed.data
    );
    return reply.send(result);
  }
);

app.get('/api/v1/seo/sitemap.xml', async (_, reply) => {
  const xml = await seoMetadataService.generateDynamicSitemapXml();
  reply.header('content-type', 'application/xml; charset=utf-8');
  return xml;
});

app.all('/edge-proxy/*', async (request, reply) => {
  const start = process.hrtime.bigint();
  const targetHost =
    (request.headers['x-sg-target-host'] as string | undefined) ?? request.hostname;
  const pathWithQuery = request.url.replace(/^\/edge-proxy/, '') || '/';

  const result = await edgeProxyService.handleRequest({
    host: targetHost,
    method: request.method,
    pathWithQuery,
    headers: request.headers as Record<string, string | undefined>,
    clientIp: request.ip,
    body: typeof request.body === 'string' ? request.body : undefined,
  });

  const elapsedSec = Number(process.hrtime.bigint() - start) / 1e9;
  proxyLatencyHistogram.observe(
    {
      status_code: String(result.statusCode),
      edge_mode: result.headers['x-sg-shield-edge'] ?? 'UNKNOWN',
    },
    elapsedSec
  );

  for (const [k, v] of Object.entries(result.headers)) {
    reply.header(k, v);
  }
  return reply.status(result.statusCode).send(result.body);
});

const port = Number(process.env.PORT ?? 4000);
ensureExtendedSgTables(prisma)
  .then(() => app.listen({ port, host: '0.0.0.0' }))
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
