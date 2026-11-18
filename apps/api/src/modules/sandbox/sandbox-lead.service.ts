import crypto from 'node:crypto';
import * as cheerio from 'cheerio';
import type { PrismaClient, SgLeadTier } from '@prisma/client';
import type { CacheClient } from '../../common/redis-client';
import { assertSafePublicOrigin } from '../../common/ssrf-guard';
import type { CreateSandboxInput, SandboxEventInput } from '../../common/validation';
import { extractStructuredSiteContent } from '../proxy/dom-extractor';
import {
  STORY_THEMES,
  isFreeStoryTheme,
  renderLuxuryIndustryHtml,
  resolveEffectiveBrandPalette,
} from '../proxy/industry-templates';

export interface ScoringSignals {
  securitySeverityScore: number;
  uxAgeScore: number;
  previewViews: number;
  beforeAfterToggles: number;
  chatQuestionsCount: number;
  ctaClicked: boolean;
  hasContactInfo: boolean;
}

export class SandboxLeadService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly redis: CacheClient,
    private readonly regeneratePreviewHtml?: (
      originUrl: string,
      domain: string,
      templateKey: string
    ) => Promise<string>
  ) {}

  async createPreviewSandbox(input: CreateSandboxInput) {
    const audit = await this.prisma.sgSecurityAudit.findUniqueOrThrow({
      where: { id: input.auditId },
      include: { targetDomain: true, snapshot: true, uiAuditReport: true },
    });

    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = this.sha256(rawToken);
    const previewSlug = `${audit.targetDomain.domain.replace(/\./g, '-')}-${crypto
      .randomBytes(4)
      .toString('hex')}`;
    const expiresAt = new Date(Date.now() + input.ttlHours * 3600 * 1000);
    const cacheKey = `sg:sandbox:html:${previewSlug}`;

    const sandbox = await this.prisma.sgPreviewSandbox.create({
      data: {
        targetDomainId: audit.targetDomainId,
        auditId: audit.id,
        accessTokenHash: tokenHash,
        previewSlug,
        templateKey: input.templateKey,
        themeTokens: input.themeTokens,
        transformedHtmlCacheKey: cacheKey,
        disableMutations: true,
        expiresAt,
        status: 'ACTIVE',
      },
    });

    const initialScore = this.computeLeadScore({
      securitySeverityScore: Math.max(0, 100 - audit.securityScore),
      uxAgeScore: Math.max(0, 100 - audit.uxScore),
      previewViews: 0,
      beforeAfterToggles: 0,
      chatQuestionsCount: 0,
      ctaClicked: false,
      hasContactInfo: false,
    });

    const lead = await this.prisma.sgLead.create({
      data: {
        targetDomainId: audit.targetDomainId,
        auditId: audit.id,
        sandboxId: sandbox.id,
        leadScore: initialScore.score,
        leadTier: initialScore.tier,
        scoringSignals: initialScore.signals as object,
        pipelineStage: 'OUTREACH_SENT',
      },
    });

    const chatSession = await this.prisma.sgChatSession.create({
      data: {
        leadId: lead.id,
        sandboxId: sandbox.id,
        channel: 'PREVIEW_WIDGET',
        intentSummary: `Khởi tạo phiên xem trước cho ${audit.targetDomain.domain}`,
        messages: [],
      },
    });

    return {
      sandboxId: sandbox.id,
      leadId: lead.id,
      chatSessionId: chatSession.id,
      cacheKey,
      previewSlug,
      previewUrl: `/preview/${previewSlug}?token=${rawToken}&sessionId=${chatSession.id}`,
      expiresAt: expiresAt.toISOString(),
      robotsHeader: 'noindex, nofollow',
    };
  }

  async findLatestSandboxSlugForOrganization(organizationId: string): Promise<string | null> {
    const sandbox = await this.prisma.sgPreviewSandbox.findFirst({
      where: {
        status: 'ACTIVE',
        expiresAt: { gt: new Date() },
        targetDomain: { organizationId },
      },
      orderBy: { createdAt: 'desc' },
      select: { previewSlug: true },
    });
    return sandbox?.previewSlug ?? null;
  }

  async getValidatedSandbox(
    previewSlug: string,
    rawToken: string,
    opts?: {
      path?: string;
      templateKey?: string;
      allowOwnerSessionOrgId?: string;
      isAdminAuthorized?: boolean;
      isEmailAuthenticated?: boolean;
    }
  ) {
    const tokenHash = rawToken ? this.sha256(rawToken) : '';
    const sandbox = await this.prisma.sgPreviewSandbox.findUnique({
      where: { previewSlug },
      include: {
        targetDomain: true,
        chatSessions: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        audit: {
          include: {
            findings: true,
            uiAuditReport: true,
            snapshot: true,
            crawledPages: {
              orderBy: { crawledAt: 'asc' },
            },
          },
        },
      },
    });

    if (!sandbox) {
      return { authorized: false as const, reason: 'INVALID_TOKEN' };
    }

    const tokenAuthorized = Boolean(tokenHash) && sandbox.accessTokenHash === tokenHash;
    const orgOwnerAuthorized =
      Boolean(opts?.allowOwnerSessionOrgId) &&
      sandbox.targetDomain.organizationId === opts?.allowOwnerSessionOrgId;

    if (!tokenAuthorized && !orgOwnerAuthorized && !opts?.isAdminAuthorized) {
      return { authorized: false as const, reason: 'INVALID_TOKEN' };
    }

    if (sandbox.status !== 'ACTIVE' || sandbox.expiresAt.getTime() < Date.now()) {
      return { authorized: false as const, reason: 'SANDBOX_EXPIRED' };
    }

    const unlockedLibrary = Boolean(opts?.isEmailAuthenticated);
    const requestedTemplate = opts?.templateKey || sandbox.templateKey;
    const activeTemplateKey =
      unlockedLibrary || isFreeStoryTheme(requestedTemplate)
        ? requestedTemplate
        : isFreeStoryTheme(sandbox.templateKey)
          ? sandbox.templateKey
          : 'modern-corporate-v1';

    const requestedPath = opts?.path || '/';
    const matchedPage =
      sandbox.audit.crawledPages.find((p) => p.path === requestedPath) ??
      sandbox.audit.crawledPages.find((p) => p.path === '/') ??
      sandbox.audit.crawledPages[0];

    let structuredContent = matchedPage?.structuredContent as Record<string, unknown> | undefined;
    if (!structuredContent || Object.keys(structuredContent).length === 0) {
      try {
        await assertSafePublicOrigin(sandbox.targetDomain.canonicalOriginUrl);
        const res = await fetch(sandbox.targetDomain.canonicalOriginUrl, {
          headers: { 'user-agent': 'SG-Shield-Preview-Engine/1.0' },
          signal: AbortSignal.timeout(5000),
        });
        const html = (await res.text()).slice(0, 512_000);
        structuredContent = extractStructuredSiteContent(
          html,
          sandbox.targetDomain.domain,
          sandbox.targetDomain.canonicalOriginUrl
        ) as unknown as Record<string, unknown>;
      } catch {
        const fallbackPalette = resolveEffectiveBrandPalette(
          null,
          sandbox.themeTokens as Record<string, unknown>
        );
        structuredContent = {
          domain: sandbox.targetDomain.domain,
          originUrl: sandbox.targetDomain.canonicalOriginUrl,
          brandName: sandbox.targetDomain.domain,
          logoUrl: null,
          faviconUrl: null,
          brandPalette: fallbackPalette,
          pageTitle: sandbox.targetDomain.domain,
          metaDescription: sandbox.audit.executiveSummary,
          canonicalUrl: sandbox.targetDomain.canonicalOriginUrl,
          hero: {
            headline: sandbox.targetDomain.domain,
            subheadline: sandbox.audit.executiveSummary,
            heroImageUrl: null,
            ctaText: 'Liên hệ ngay',
            ctaHref: sandbox.targetDomain.canonicalOriginUrl,
          },
          navItems: [],
          cards: [],
          highlights: [],
          contacts: { phones: [], emails: [], addresses: [] },
          discoveredInternalLinks: [],
          discoveredExternalDomains: [],
        };
      }
    }

    const effectivePalette = resolveEffectiveBrandPalette(
      structuredContent as Record<string, never>,
      sandbox.themeTokens as Record<string, unknown>
    );
    structuredContent = {
      ...structuredContent,
      brandPalette: effectivePalette,
    };

    let rawTransformed =
      opts?.templateKey || opts?.path
        ? null
        : await this.redis.get(sandbox.transformedHtmlCacheKey);

    if (!rawTransformed) {
      rawTransformed = renderLuxuryIndustryHtml(structuredContent as never, {
        templateKey: activeTemplateKey,
        injectJsonLd: true,
        antiPhishingBadge: true,
      });
    }

    const neutralizedHtml = this.neutralizeInteractiveForms(rawTransformed);

    return {
      authorized: true as const,
      sandbox: {
        id: sandbox.id,
        previewSlug: sandbox.previewSlug,
        chatSessionId: sandbox.chatSessions[0]?.id ?? null,
        domain: sandbox.targetDomain.domain,
        originUrl: sandbox.targetDomain.canonicalOriginUrl,
        industryVertical: sandbox.targetDomain.industryVertical,
        templateKey: activeTemplateKey,
        unlockedLibrary,
        availableThemes: STORY_THEMES.map((t) => ({
          key: t.key,
          name: t.name,
          storyTitle: t.storyTitle,
          description: t.description,
          tier: t.tier,
          locked: t.tier === 'EMAIL_UNLOCKED' && !unlockedLibrary,
        })),
        brandPalette: effectivePalette,
        themeTokens: sandbox.themeTokens,
        disableMutations: sandbox.disableMutations,
        expiresAt: sandbox.expiresAt.toISOString(),
        securityScore: sandbox.audit.securityScore,
        uxScore: sandbox.audit.uxScore,
        seoScore: sandbox.audit.seoScore,
        techStack: sandbox.audit.snapshot.techStack,
        findings: sandbox.audit.findings,
        beforeScreenshotUrl: sandbox.audit.snapshot.screenshotBeforeUrl,
        transformedHtml: neutralizedHtml,
        structuredContent,
        activePath: matchedPage?.path ?? '/',
        availablePages: sandbox.audit.crawledPages.map((p) => ({
          path: p.path,
          pageType: p.pageType,
          title: p.title,
          httpStatus: p.httpStatus,
          uxScore: p.uxScore,
          seoScore: p.seoScore,
        })),
        findingsCount: sandbox.audit.findings.length,
      },
    };
  }

  async trackSandboxEventAndScoreLead(previewSlug: string, input: SandboxEventInput) {
    const tokenHash = this.sha256(input.token);
    const sandbox = await this.prisma.sgPreviewSandbox.findUnique({
      where: { previewSlug },
      include: { audit: true },
    });

    if (!sandbox || sandbox.accessTokenHash !== tokenHash) {
      throw new Error('UNAUTHORIZED_SANDBOX_TOKEN');
    }

    if (input.eventType === 'PREVIEW_OPENED') {
      await this.prisma.sgPreviewSandbox.update({
        where: { id: sandbox.id },
        data: { viewCount: { increment: 1 }, lastViewedAt: new Date() },
      });
    }

    const lead = await this.prisma.sgLead.findFirst({
      where: { sandboxId: sandbox.id },
      orderBy: { createdAt: 'desc' },
    });

    if (!lead) return null;

    const prev = (lead.scoringSignals ?? {}) as Partial<ScoringSignals>;
    const updatedSignals: ScoringSignals = {
      securitySeverityScore: prev.securitySeverityScore ?? Math.max(0, 100 - sandbox.audit.securityScore),
      uxAgeScore: prev.uxAgeScore ?? Math.max(0, 100 - sandbox.audit.uxScore),
      previewViews:
        (prev.previewViews ?? 0) + (input.eventType === 'PREVIEW_OPENED' ? 1 : 0),
      beforeAfterToggles:
        (prev.beforeAfterToggles ?? 0) +
        (input.eventType === 'BEFORE_AFTER_TOGGLED' ? 1 : 0),
      chatQuestionsCount: prev.chatQuestionsCount ?? 0,
      ctaClicked: Boolean(prev.ctaClicked || input.eventType === 'CTA_ACTIVATE_CLICKED'),
      hasContactInfo: Boolean(
        prev.hasContactInfo || input.contactEmail || input.contactPhone
      ),
    };

    const { score, tier } = this.computeLeadScore(updatedSignals);
    const shouldHandover = tier === 'HOT' && !lead.handoverTriggeredAt;

    const updatedLead = await this.prisma.sgLead.update({
      where: { id: lead.id },
      data: {
        contactName: input.contactName ?? lead.contactName,
        contactEmail: input.contactEmail ?? lead.contactEmail,
        contactPhone: input.contactPhone ?? lead.contactPhone,
        leadScore: score,
        leadTier: tier,
        scoringSignals: updatedSignals as object,
        pipelineStage: shouldHandover
          ? 'HANDOVER_SALES'
          : input.eventType === 'PREVIEW_OPENED' && lead.pipelineStage === 'OUTREACH_SENT'
            ? 'PREVIEW_OPENED'
            : lead.pipelineStage,
        handoverTriggeredAt: shouldHandover ? new Date() : lead.handoverTriggeredAt,
      },
    });

    return {
      leadId: updatedLead.id,
      leadScore: updatedLead.leadScore,
      leadTier: updatedLead.leadTier,
      pipelineStage: updatedLead.pipelineStage,
      handoverTriggered: shouldHandover,
    };
  }

  public computeLeadScore(signals: ScoringSignals): {
    score: number;
    tier: SgLeadTier;
    signals: ScoringSignals;
  } {
    let score = 0;
    // Security urgency (max 25 pts) + UX aging (max 15 pts)
    score += Math.min(25, Math.round(signals.securitySeverityScore * 0.25));
    score += Math.min(15, Math.round(signals.uxAgeScore * 0.15));
    // Behavioral intent (max 60 pts)
    score += Math.min(15, signals.previewViews * 5);
    score += Math.min(10, signals.beforeAfterToggles * 5);
    score += Math.min(15, signals.chatQuestionsCount * 5);
    if (signals.ctaClicked) score += 15;
    if (signals.hasContactInfo) score += 15;

    const clamped = Math.min(100, score);
    const tier: SgLeadTier = clamped >= 75 ? 'HOT' : clamped >= 40 ? 'WARM' : 'COLD';
    return { score: clamped, tier, signals };
  }

  private neutralizeInteractiveForms(html: string): string {
    const $ = cheerio.load(html);
    $('form').each((_, form) => {
      $(form).attr('data-sg-sandbox-disabled', 'true');
      $(form).attr('action', '#');
      $(form).attr('method', 'get');
      $(form).attr('onsubmit', 'return false;');
      $(form)
        .find('button[type="submit"], input[type="submit"]')
        .attr('disabled', 'disabled')
        .attr('title', 'Chức năng gửi dữ liệu/thanh toán được khóa an toàn trong Bản xem trước.');
    });
    return $.html();
  }

  private sha256(value: string): string {
    return crypto.createHash('sha256').update(value).digest('hex');
  }
}
