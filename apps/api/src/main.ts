import crypto from 'node:crypto';
import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';
import client from '@prometheus-io/client';
import { z } from 'zod';
import {
  AddFavoriteSchema,
  BindSandboxSchema,
  BootstrapRootSchema,
  ChatMessageSchema,
  CreateSandboxSchema,
  CreateSyncProjectSchema,
  CreateSyncRequestSchema,
  GenerateDraftTemplateSchema,
  LoginEmailSchema,
  RegisterEmailSchema,
  SandboxEventSchema,
  ScanDomainSchema,
  UpdateSyncProjectSchema,
  UpdateTemplateSchema,
} from './common/validation';
import { buildPaginationMeta, parsePagination } from './common/pagination';
import { assertSafePublicOrigin, SsrfBlockedError } from './common/ssrf-guard';
import { SlidingWindowRateLimiter } from './common/rate-limiter';
import { createCacheClient } from './common/redis-client';
import { ensureExtendedSgTables } from './common/db-bootstrap';
import { AuthError, AuthService, type SafeUserView } from './modules/auth/auth.service';
import { EdgeProxyService } from './modules/proxy/edge-proxy.service';
import { SandboxLeadService } from './modules/sandbox/sandbox-lead.service';
import { SeoMetadataService } from './modules/seo/seo-metadata.service';
import { KnowledgeRagService } from './modules/rag/knowledge-rag.service';
import { PassiveEasmService } from './modules/easm/passive-easm.service';
import { FishpondService } from './modules/fishpond/fishpond.service';
import { TemplateFactoryService } from './modules/templates/template-factory.service';
import { SyncEtlService } from './modules/etl/sync-etl.service';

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
const authService = new AuthService(prisma);
const templateFactoryService = new TemplateFactoryService(prisma);
const syncEtlService = new SyncEtlService(prisma, passiveEasmService);

async function requireAuth(request: FastifyRequest, reply: FastifyReply): Promise<SafeUserView | null> {
  const user = await authService.getSessionUserFromAuthHeader(request.headers.authorization);
  if (!user) {
    reply.status(401).send({
      error: 'AUTH_REQUIRED',
      message: 'Vui lòng đăng nhập để sử dụng tính năng này.',
    });
    return null;
  }
  return user;
}

async function requireAdmin(request: FastifyRequest, reply: FastifyReply): Promise<SafeUserView | null> {
  const user = await requireAuth(request, reply);
  if (!user) return null;
  if (!user.isAdmin) {
    reply.status(403).send({
      error: 'ADMIN_ROLE_REQUIRED',
      message: 'Chỉ Root Admin hoặc Admin mới có quyền quét và kiểm tra tên miền khách hàng.',
    });
    return null;
  }
  return user;
}

app.get('/api/v1/auth/status', async () => {
  return authService.getAuthStatus();
});

app.post('/api/v1/auth/bootstrap-root', async (request, reply) => {
  const rl = await rateLimiter.consume(`auth-boot:${request.ip}`, 10, 60);
  if (!rl.allowed) {
    return reply.status(429).send({ error: 'RATE_LIMITED', retryAfter: rl.resetAfterSeconds });
  }
  const parsed = BootstrapRootSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten() });
  }
  try {
    const result = await authService.bootstrapRootAdmin(parsed.data);
    return reply.status(201).send(result);
  } catch (err) {
    if (err instanceof AuthError) {
      return reply.status(err.statusCode).send({ error: err.code, message: err.message });
    }
    throw err;
  }
});

app.post('/api/v1/auth/register', async (request, reply) => {
  const rl = await rateLimiter.consume(`auth-reg:${request.ip}`, 15, 60);
  if (!rl.allowed) {
    return reply.status(429).send({ error: 'RATE_LIMITED', retryAfter: rl.resetAfterSeconds });
  }
  const parsed = RegisterEmailSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten() });
  }
  try {
    const result = await authService.registerWithEmail(parsed.data);
    return reply.status(201).send(result);
  } catch (err) {
    if (err instanceof AuthError) {
      return reply.status(err.statusCode).send({ error: err.code, message: err.message });
    }
    throw err;
  }
});

app.post('/api/v1/auth/login', async (request, reply) => {
  const rl = await rateLimiter.consume(`auth-login:${request.ip}`, 20, 60);
  if (!rl.allowed) {
    return reply.status(429).send({ error: 'RATE_LIMITED', retryAfter: rl.resetAfterSeconds });
  }
  const parsed = LoginEmailSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten() });
  }
  try {
    const result = await authService.loginWithEmail(parsed.data);
    return reply.send(result);
  } catch (err) {
    if (err instanceof AuthError) {
      return reply.status(err.statusCode).send({ error: err.code, message: err.message });
    }
    throw err;
  }
});

app.get('/api/v1/auth/me', async (request, reply) => {
  const user = await requireAuth(request, reply);
  if (!user) return;
  return { user };
});

app.post('/api/v1/auth/bind-sandbox', async (request, reply) => {
  const user = await requireAuth(request, reply);
  if (!user) return;
  const parsed = BindSandboxSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten() });
  }
  const boundDomain = await authService.tryBindSandboxToUser(
    user.id,
    parsed.data.previewSlug,
    parsed.data.previewToken
  );
  const refreshed = await authService.buildSafeUser(user.id);
  return { boundDomain, user: refreshed };
});

app.get<{ Querystring: { template?: string; path?: string } }>(
  '/api/v1/auth/my-sandbox',
  async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;
    const slug = await sandboxLeadService.findLatestSandboxSlugForOrganization(user.organizationId);
    if (!slug) {
      return reply.status(404).send({
        error: 'NO_BOUND_SANDBOX',
        message: 'Tài khoản của bạn chưa liên kết liên kết Sandbox website nào.',
      });
    }
    const result = await sandboxLeadService.getValidatedSandbox(slug, '', {
      path: request.query.path,
      templateKey: request.query.template,
      allowOwnerSessionOrgId: user.organizationId,
      isEmailAuthenticated: true,
    });
    if (!result.authorized) {
      return reply.status(result.reason === 'SANDBOX_EXPIRED' ? 410 : 403).send({ error: result.reason });
    }
    return result.sandbox;
  }
);

app.get<{ Querystring: { sandboxSlug?: string; page?: string; limit?: string } }>(
  '/api/v1/favorites',
  async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;
    const { page, limit } = parsePagination(request.query.page, request.query.limit, 10);
    return authService.listFavorites({
      userId: user.id,
      sandboxSlug: request.query.sandboxSlug,
      page,
      limit,
    });
  }
);

app.post('/api/v1/favorites', async (request, reply) => {
  const user = await requireAuth(request, reply);
  if (!user) return;
  const parsed = AddFavoriteSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten() });
  }
  try {
    const fav = await authService.addFavorite(user, {
      ...parsed.data,
      previewToken:
        parsed.data.previewToken ?? (request.headers['x-sg-preview-token'] as string | undefined),
    });
    return reply.status(201).send(fav);
  } catch (err) {
    if (err instanceof AuthError) {
      return reply.status(err.statusCode).send({ error: err.code, message: err.message });
    }
    throw err;
  }
});

app.delete<{ Params: { id: string } }>('/api/v1/favorites/:id', async (request, reply) => {
  const user = await requireAuth(request, reply);
  if (!user) return;
  try {
    return await authService.removeFavorite(user.id, request.params.id);
  } catch (err) {
    if (err instanceof AuthError) {
      return reply.status(err.statusCode).send({ error: err.code, message: err.message });
    }
    throw err;
  }
});

app.get('/api/v1/health', async () => {
  await prisma.$queryRaw`SELECT 1`;
  await redis.ping();
  return {
    status: 'ok',
    service: 'so-gia-api-proxy',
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
  const admin = await requireAdmin(request, reply);
  if (!admin) return;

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

app.get<{ Querystring: { page?: string; limit?: string; riskLevel?: string } }>(
  '/api/v1/reports',
  async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const { page, limit } = parsePagination(request.query.page, request.query.limit, 10);
    const validRisk = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].includes(request.query.riskLevel ?? '')
      ? (request.query.riskLevel as 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW')
      : undefined;

    const where = {
      isPublicReport: true,
      overallRiskLevel: validRisk,
    };

    const totalItems = await prisma.sgSecurityAudit.count({ where });
    const pagination = buildPaginationMeta(page, limit, totalItems);
    const audits = await prisma.sgSecurityAudit.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (pagination.page - 1) * pagination.limit,
      take: pagination.limit,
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
      pagination,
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
  }
);

app.get<{ Querystring: { page?: string; limit?: string } }>(
  '/api/v1/dashboard/overview',
  async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const { page, limit } = parsePagination(request.query.page, request.query.limit, 10);

    const [
      totalDomains,
      totalAudits,
      totalSandboxes,
      hotLeadsCount,
      warmLeadsCount,
      totalWafBlocked,
      totalLeadsAll,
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
      prisma.sgLead.count(),
      prisma.sgLead.findMany({
        orderBy: [{ leadScore: 'desc' }, { updatedAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          targetDomain: true,
          audit: { select: { publicSlug: true, securityScore: true, uxScore: true } },
        },
      }),
      prisma.sgTargetDomain.findMany({
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { proxyConfig: true },
      }),
      prisma.sgWafLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { targetDomain: { select: { domain: true } } },
      }),
    ]);

    return {
      pagination: {
        leads: buildPaginationMeta(page, limit, totalLeadsAll),
        domains: buildPaginationMeta(page, limit, totalDomains),
        wafLogs: buildPaginationMeta(page, limit, totalWafBlocked),
      },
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
  }
);

app.post('/api/v1/proxy/activate', async (request, reply) => {
  const admin = await requireAdmin(request, reply);
  if (!admin) return;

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
    const admin = await requireAdmin(request, reply);
    if (!admin) return;
    const schema = z.object({ maxPages: z.number().int().min(1).max(15).default(8) });
    const parsed = schema.safeParse(request.body ?? {});
    const maxPages = parsed.success ? parsed.data.maxPages : 8;
    const result = await passiveEasmService.deepScanAuditPages(request.params.auditId, maxPages);
    return reply.send(result);
  }
);

app.get<{ Querystring: { status?: string; vertical?: string; page?: string; limit?: string } }>(
  '/api/v1/fishpond',
  async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;
    const validVertical = ['HEALTHCARE', 'EDUCATION', 'RETAIL', 'CORPORATE', 'PORTAL'].includes(
      request.query.vertical ?? ''
    )
      ? (request.query.vertical as 'HEALTHCARE' | 'EDUCATION' | 'RETAIL' | 'CORPORATE' | 'PORTAL')
      : undefined;
    const { page, limit } = parsePagination(request.query.page, request.query.limit, 10);
    return fishpondService.listFishpond({
      status: request.query.status,
      industryVertical: validVertical,
      page,
      limit,
    });
  }
);

app.post('/api/v1/fishpond/suggest', async (request, reply) => {
  const admin = await requireAdmin(request, reply);
  if (!admin) return;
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
  const admin = await requireAdmin(request, reply);
  if (!admin) return;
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
    const admin = await requireAdmin(request, reply);
    if (!admin) return;
    const result = await fishpondService.triggerDeepScanFromFishpond(request.params.id);
    return reply.send(result);
  }
);

app.get<{ Params: { slug: string } }>('/api/v1/reports/:slug', async (request, reply) => {
  const user = await requireAuth(request, reply);
  if (!user) return;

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

  if (!user.isAdmin && audit.targetDomain.organizationId !== user.organizationId) {
    return reply.status(403).send({
      error: 'FORBIDDEN_REPORT_ACCESS',
      message: 'Chỉ Root Admin/Admin hoặc chủ sở hữu tên miền mới có quyền xem báo cáo kiểm tra chi tiết.',
    });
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
  const admin = await requireAdmin(request, reply);
  if (!admin) return;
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
    const user = await authService.getSessionUserFromAuthHeader(request.headers.authorization);

    if (!token && !user) {
      return reply.status(401).send({ error: 'MISSING_PREVIEW_TOKEN' });
    }

    const result = await sandboxLeadService.getValidatedSandbox(request.params.previewSlug, token, {
      path: request.query.path,
      templateKey: request.query.template,
      allowOwnerSessionOrgId: user?.organizationId,
      isAdminAuthorized: Boolean(user?.isAdmin),
      isEmailAuthenticated: Boolean(user),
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

// =========================================================================
// WORKFLOW 2: TEMPLATE FACTORY (Curated Library: DRAFT -> APPROVED -> PUBLISHED)
// =========================================================================

app.get<{ Querystring: { industryCategory?: string; page?: string; limit?: string } }>(
  '/api/v1/templates/published',
  async (request) => {
    const validIndustry = ['HEALTHCARE', 'EDUCATION', 'RETAIL', 'CORPORATE', 'PORTAL'].includes(
      request.query.industryCategory ?? ''
    )
      ? (request.query.industryCategory as 'HEALTHCARE' | 'EDUCATION' | 'RETAIL' | 'CORPORATE' | 'PORTAL')
      : undefined;
    const { page, limit } = parsePagination(request.query.page, request.query.limit, 10);
    return templateFactoryService.listPublishedTemplates({
      industryCategory: validIndustry,
      page,
      limit,
    });
  }
);

app.get<{ Querystring: { status?: string; industryCategory?: string; page?: string; limit?: string } }>(
  '/api/v1/templates',
  async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;
    const validStatus = ['DRAFT', 'APPROVED', 'PUBLISHED'].includes(request.query.status ?? '')
      ? (request.query.status as 'DRAFT' | 'APPROVED' | 'PUBLISHED')
      : undefined;
    const validIndustry = ['HEALTHCARE', 'EDUCATION', 'RETAIL', 'CORPORATE', 'PORTAL'].includes(
      request.query.industryCategory ?? ''
    )
      ? (request.query.industryCategory as 'HEALTHCARE' | 'EDUCATION' | 'RETAIL' | 'CORPORATE' | 'PORTAL')
      : undefined;
    const { page, limit } = parsePagination(request.query.page, request.query.limit, 10);
    return templateFactoryService.listAdminTemplates({
      status: validStatus,
      industryCategory: validIndustry,
      page,
      limit,
    });
  }
);

app.post('/api/v1/templates/generate', async (request, reply) => {
  const admin = await requireAdmin(request, reply);
  if (!admin) return;
  const parsed = GenerateDraftTemplateSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten() });
  }
  const tpl = await templateFactoryService.generateDraftTemplateByAgent(parsed.data);
  return reply.status(201).send(tpl);
});

app.patch<{ Params: { id: string } }>('/api/v1/templates/:id', async (request, reply) => {
  const admin = await requireAdmin(request, reply);
  if (!admin) return;
  const parsed = UpdateTemplateSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten() });
  }
  const updated = await templateFactoryService.updateTemplate(request.params.id, parsed.data);
  if (!updated) {
    return reply.status(404).send({ error: 'TEMPLATE_NOT_FOUND', message: 'Không tìm thấy mẫu giao diện.' });
  }
  return updated;
});

app.delete<{ Params: { id: string } }>('/api/v1/templates/:id', async (request, reply) => {
  const admin = await requireAdmin(request, reply);
  if (!admin) return;
  const res = await templateFactoryService.deleteTemplate(request.params.id);
  if (!res.deleted) {
    const code = res.reason === 'TEMPLATE_IN_USE' ? 409 : 404;
    return reply.status(code).send({
      error: res.reason,
      message:
        res.reason === 'TEMPLATE_IN_USE'
          ? 'Mẫu này đang được gắn với dự án hoặc yêu cầu đồng bộ, không thể xóa.'
          : 'Không tìm thấy mẫu giao diện.',
    });
  }
  return res;
});

// =========================================================================
// WORKFLOW 1: OUTBOUND DETERMINISTIC SYNC PROJECTS (/p/SG-XXXXXX)
// =========================================================================

app.post('/api/v1/sync-projects', async (request, reply) => {
  const admin = await requireAdmin(request, reply);
  if (!admin) return;
  const rl = await rateLimiter.consume(`sync-proj:${request.ip}`, 10, 60);
  if (!rl.allowed) {
    return reply.status(429).send({ error: 'RATE_LIMITED', retryAfter: rl.resetAfterSeconds });
  }
  const parsed = CreateSyncProjectSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten() });
  }
  try {
    const project = await syncEtlService.createAdminSyncProject(parsed.data);
    return reply.status(201).send(project);
  } catch (err) {
    if (err instanceof SsrfBlockedError) {
      return reply.status(400).send({ error: 'SSRF_BLOCKED', message: err.message });
    }
    request.log.error(err);
    return reply.status(502).send({
      error: 'SYNC_PROJECT_FAILED',
      message: 'Không thể thu thập dữ liệu sạch cho tên miền này. Vui lòng kiểm tra lại DNS công khai.',
    });
  }
});

app.get<{ Querystring: { status?: string; page?: string; limit?: string } }>(
  '/api/v1/sync-projects',
  async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;
    const validStatus = ['SYNCED', 'SENT', 'ACTIVE'].includes(request.query.status ?? '')
      ? (request.query.status as 'SYNCED' | 'SENT' | 'ACTIVE')
      : undefined;
    const { page, limit } = parsePagination(request.query.page, request.query.limit, 10);
    return syncEtlService.listSyncProjects({ status: validStatus, page, limit });
  }
);

app.patch<{ Params: { id: string } }>('/api/v1/sync-projects/:id', async (request, reply) => {
  const admin = await requireAdmin(request, reply);
  if (!admin) return;
  const parsed = UpdateSyncProjectSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten() });
  }
  const updated = await syncEtlService.updateSyncProject(request.params.id, parsed.data);
  if (!updated) {
    return reply.status(404).send({ error: 'PROJECT_NOT_FOUND' });
  }
  return updated;
});

app.get<{ Params: { uniqueCode: string } }>('/api/v1/p/:uniqueCode', async (request, reply) => {
  reply.header('X-Robots-Tag', 'noindex, nofollow, noarchive');
  const project = await syncEtlService.getPublicProjectByCode(request.params.uniqueCode);
  if (!project) {
    return reply.status(404).send({
      error: 'PROJECT_NOT_FOUND',
      message: 'Mã định danh bản xem trước không tồn tại hoặc đã được thu hồi.',
    });
  }
  return project;
});

// =========================================================================
// WORKFLOW 3: INBOUND SELF-SERVICE SYNC REQUESTS (Home Page Showroom Funnel)
// =========================================================================

app.post('/api/v1/sync-requests', async (request, reply) => {
  const user = await requireAuth(request, reply);
  if (!user) return;
  const rl = await rateLimiter.consume(`sync-req:${user.id}`, 8, 60);
  if (!rl.allowed) {
    return reply.status(429).send({ error: 'RATE_LIMITED', retryAfter: rl.resetAfterSeconds });
  }
  const parsed = CreateSyncRequestSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten() });
  }
  try {
    const created = await syncEtlService.createCustomerSyncRequest(user, parsed.data);
    return reply.status(201).send(created);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'SYNC_REQUEST_FAILED';
    if (msg === 'SELECTED_TEMPLATE_UNAVAILABLE') {
      return reply.status(400).send({
        error: 'SELECTED_TEMPLATE_UNAVAILABLE',
        message: 'Mẫu giao diện bạn chọn hiện chưa được xuất bản.',
      });
    }
    throw err;
  }
});

app.get<{ Querystring: { page?: string; limit?: string } }>(
  '/api/v1/sync-requests/mine',
  async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;
    const { page, limit } = parsePagination(request.query.page, request.query.limit, 5);
    return syncEtlService.listMySyncRequests(user.id, { page, limit });
  }
);

app.get<{ Querystring: { status?: string; page?: string; limit?: string } }>(
  '/api/v1/sync-requests',
  async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;
    const validStatus = ['PENDING', 'SCANNING', 'COMPLETED'].includes(request.query.status ?? '')
      ? (request.query.status as 'PENDING' | 'SCANNING' | 'COMPLETED')
      : undefined;
    const { page, limit } = parsePagination(request.query.page, request.query.limit, 10);
    return syncEtlService.listAdminSyncRequests({ status: validStatus, page, limit });
  }
);

app.post<{ Params: { id: string } }>(
  '/api/v1/sync-requests/:id/process',
  async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;
    await syncEtlService.processSyncRequestInBackground(request.params.id);
    const refreshed = await prisma.sgSyncRequest.findUnique({
      where: { id: request.params.id },
      include: {
        syncProject: { select: { id: true, uniqueCode: true, previewUrl: true, status: true } },
      },
    });
    if (!refreshed) return reply.status(404).send({ error: 'REQUEST_NOT_FOUND' });
    return refreshed;
  }
);

const port = Number(process.env.PORT ?? 4000);
ensureExtendedSgTables(prisma)
  .then(() => authService.ensureRootAdminFromEnv())
  .then(() => templateFactoryService.ensureDefaultTemplatesSeeded())
  .then(() => app.listen({ port, host: '0.0.0.0' }))
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
