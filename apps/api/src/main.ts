import Fastify from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';
import Redis from 'ioredis';
import client from 'prom-client';
import {
  ChatMessageSchema,
  CreateSandboxSchema,
  SandboxEventSchema,
  ScanDomainSchema,
} from './common/validation';
import { assertSafePublicOrigin, SsrfBlockedError } from './common/ssrf-guard';
import { SlidingWindowRateLimiter } from './common/rate-limiter';
import { EdgeProxyService } from './modules/proxy/edge-proxy.service';
import { SandboxLeadService } from './modules/sandbox/sandbox-lead.service';
import { SeoMetadataService } from './modules/seo/seo-metadata.service';
import { KnowledgeRagService } from './modules/rag/knowledge-rag.service';

const prisma = new PrismaClient();
const redisUrl = process.env.REDIS_URL ?? 'redis://localhost:6379';
const redis = new Redis(redisUrl, {
  tls: redisUrl.startsWith('rediss://') ? { rejectUnauthorized: true } : undefined,
  maxRetriesPerRequest: 3,
  enableReadyCheck: false,
});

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

const ipSalt = process.env.IP_HASH_SALT ?? 'sg-shield-dev-salt-change-in-prod';
const publicBaseUrl = process.env.PUBLIC_BASE_URL ?? 'https://sogia.lamthutuc.vn';
const edgeCnameBaseDomain = process.env.EDGE_CNAME_BASE_DOMAIN ?? 'edge.sogia.lamthutuc.vn';
const metricsBearerToken = process.env.METRICS_BEARER_TOKEN;

const rateLimiter = new SlidingWindowRateLimiter(redis);
const edgeProxyService = new EdgeProxyService(prisma, redis, ipSalt);
const sandboxLeadService = new SandboxLeadService(prisma, redis);
const seoMetadataService = new SeoMetadataService(prisma, publicBaseUrl);
const knowledgeRagService = new KnowledgeRagService(prisma, sandboxLeadService);

app.get('/api/v1/health', async () => {
  await prisma.$queryRaw`SELECT 1`;
  await redis.ping();
  return { status: 'ok', service: 'sg-shield-api-proxy', timestamp: new Date().toISOString() };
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

  const originUrl = `https://${parsed.data.domain}`;
  try {
    await assertSafePublicOrigin(originUrl);
  } catch (err) {
    if (err instanceof SsrfBlockedError) {
      return reply.status(400).send({ error: 'SSRF_BLOCKED', message: err.message });
    }
    throw err;
  }

  const targetDomain = await prisma.sgTargetDomain.upsert({
    where: { domain: parsed.data.domain },
    create: {
      domain: parsed.data.domain,
      canonicalOriginUrl: originUrl,
      industryVertical: parsed.data.industryVertical,
      discoverySource: parsed.data.discoverySource,
      cnameTarget: `edge-${parsed.data.domain.replace(/\./g, '-')}.${edgeCnameBaseDomain}`,
      status: 'DISCOVERED',
    },
    update: { updatedAt: new Date() },
  });

  return reply.status(202).send({
    targetDomainId: targetDomain.id,
    domain: targetDomain.domain,
    status: targetDomain.status,
    message: 'Đã đưa tên miền vào hàng đợi thu thập thụ động (Passive EASM).',
  });
});

app.get<{ Params: { slug: string } }>('/api/v1/reports/:slug', async (request, reply) => {
  const audit = await prisma.sgSecurityAudit.findUnique({
    where: { publicSlug: request.params.slug },
    include: {
      targetDomain: true,
      snapshot: true,
      findings: { orderBy: { severity: 'asc' } },
      uiAuditReport: true,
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

app.get<{ Params: { previewSlug: string }; Querystring: { token?: string } }>(
  '/api/v1/sandboxes/:previewSlug',
  async (request, reply) => {
    reply.header('X-Robots-Tag', 'noindex, nofollow, noarchive');
    const token =
      request.query.token ?? (request.headers['x-sg-preview-token'] as string | undefined) ?? '';

    if (!token) {
      return reply.status(401).send({ error: 'MISSING_PREVIEW_TOKEN' });
    }

    const result = await sandboxLeadService.getValidatedSandbox(request.params.previewSlug, token);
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
app.listen({ port, host: '0.0.0.0' }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
