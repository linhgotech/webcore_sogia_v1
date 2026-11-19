import crypto from 'node:crypto';
import type {
  PrismaClient,
  SgIndustryVertical,
  SgSyncProjectStatus,
  SgSyncRequestStatus,
} from '@prisma/client';
import { buildPaginationMeta, type AllowedPageSize } from '../../common/pagination';
import { assertSafePublicOrigin } from '../../common/ssrf-guard';
import type { SafeUserView } from '../auth/auth.service';
import type { PassiveEasmService } from '../easm/passive-easm.service';
import {
  extractStructuredSiteContent,
  type StructuredSiteContent,
} from '../proxy/dom-extractor';

const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function generateUniqueProjectCode(): string {
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `SG-${suffix}`;
}

export class SyncEtlService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly passiveEasmService: PassiveEasmService
  ) {}

  private async reserveUniqueCode(): Promise<string> {
    for (let attempt = 0; attempt < 8; attempt++) {
      const candidate = generateUniqueProjectCode();
      const clash = await this.prisma.sgSyncProject.findUnique({
        where: { uniqueCode: candidate },
        select: { id: true },
      });
      if (!clash) return candidate;
    }
    return `SG-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  }

  private async fetchOriginHtmlSafely(domain: string): Promise<{ html: string; finalUrl: string }> {
    const candidates = [`https://${domain}/`, `http://${domain}/`];
    for (const url of candidates) {
      try {
        await assertSafePublicOrigin(url);
        const res = await fetch(url, {
          headers: {
            'user-agent': 'Mozilla/5.0 (compatible; SOGIA-Deterministic-Crawler/2.0)',
            accept: 'text/html,application/xhtml+xml',
          },
          redirect: 'follow',
          signal: AbortSignal.timeout(9000),
        });
        const html = (await res.text()).slice(0, 750_000);
        if (html.trim().length > 0) {
          return { html, finalUrl: res.url || url };
        }
      } catch {
        // Fallback to next candidate
      }
    }
    return { html: '', finalUrl: `https://${domain}/` };
  }

  async crawlAndStoreDeterministicAsset(params: {
    domain: string;
    targetDomainId?: string;
    auditId?: string;
  }) {
    // Prefer freshly crawled homepage HTML from audit if available, else crawl live safely
    let structured: StructuredSiteContent | null = null;
    if (params.auditId) {
      const homePage = await this.prisma.sgCrawledPage.findFirst({
        where: { auditId: params.auditId, path: '/' },
        select: { structuredContent: true },
      });
      const maybeStructured = homePage?.structuredContent as Partial<StructuredSiteContent> | null;
      if (maybeStructured && Array.isArray(maybeStructured.urlMappings)) {
        structured = maybeStructured as StructuredSiteContent;
      }
    }

    if (!structured) {
      const { html, finalUrl } = await this.fetchOriginHtmlSafely(params.domain);
      structured = extractStructuredSiteContent(html, params.domain, finalUrl);
    }

    const asset = await this.prisma.sgCrawledAsset.create({
      data: {
        targetDomainId: params.targetDomainId ?? null,
        domain: params.domain,
        originUrl: structured.originUrl,
        brandName: structured.brandName.slice(0, 160),
        logoUrl: structured.logoUrl?.slice(0, 512) ?? null,
        faviconUrl: structured.faviconUrl?.slice(0, 512) ?? null,
        brandPalette: structured.brandPalette as unknown as object,
        heroData: structured.hero as unknown as object,
        rawMenus: structured.navItems as unknown as object,
        rawProductsServices: structured.productsServices as unknown as object,
        rawArticles: structured.articles as unknown as object,
        rawHighlights: structured.highlights as unknown as object,
        contactInfo: structured.contacts as unknown as object,
        urlMappingTable: structured.urlMappings as unknown as object,
      },
    });

    if (structured.urlMappings.length > 0) {
      await this.prisma.sgUrlMapping.createMany({
        data: structured.urlMappings.map((m) => ({
          crawledAssetId: asset.id,
          domain: params.domain,
          originalHref: m.originalHref,
          canonicalUrl: m.canonicalUrl,
          linkType: m.linkType,
          linkLabel: m.linkLabel,
        })),
      });
    }

    return { asset, structured };
  }

  private async resolveTemplateForIndustry(
    templateId: string | undefined,
    industryVertical: SgIndustryVertical
  ) {
    if (templateId) {
      const exact = await this.prisma.sgUiTemplate.findUnique({ where: { id: templateId } });
      if (exact) return exact;
    }

    const matchedPublished = await this.prisma.sgUiTemplate.findFirst({
      where: { status: 'PUBLISHED', industryCategory: industryVertical },
      orderBy: { publishedAt: 'desc' },
    });
    if (matchedPublished) return matchedPublished;

    const anyPublished = await this.prisma.sgUiTemplate.findFirst({
      where: { status: 'PUBLISHED' },
      orderBy: { publishedAt: 'desc' },
    });
    if (anyPublished) return anyPublished;

    return this.prisma.sgUiTemplate.findFirstOrThrow({ orderBy: { createdAt: 'asc' } });
  }

  /**
   * Luồng 1 (Outbound Flow): Admin Scan -> Clean JSON Extraction + Canonical URL Mapping
   * -> Curated Template Binding (Zero-Hallucination) -> Unique Code Project (/p/SG-XXXXXX)
   */
  async createAdminSyncProject(input: {
    domain: string;
    industryVertical: SgIndustryVertical;
    templateId?: string;
  }) {
    const template = await this.resolveTemplateForIndustry(
      input.templateId,
      input.industryVertical
    );

    // Step 1a: Passive EASM Security & UX Audit + Deep Crawl
    const diagnosis = await this.passiveEasmService.scanAndDiagnoseDomain({
      domain: input.domain,
      industryVertical: input.industryVertical,
      discoverySource: 'INBOUND_SCAN',
    });

    const { asset, structured } = await this.crawlAndStoreDeterministicAsset({
      domain: diagnosis.domain,
      targetDomainId: diagnosis.targetDomainId,
      auditId: diagnosis.auditId,
    });

    // Step 1d: Unique Project Code & Shareable Preview Link
    const uniqueCode = await this.reserveUniqueCode();
    const previewUrl = `/p/${uniqueCode}`;

    const project = await this.prisma.sgSyncProject.create({
      data: {
        uniqueCode,
        targetDomain: diagnosis.domain,
        targetDomainId: diagnosis.targetDomainId,
        templateId: template.id,
        crawledAssetId: asset.id,
        securityReportId: diagnosis.auditId,
        previewUrl,
        status: 'SYNCED',
      },
      include: {
        template: true,
        securityReport: {
          select: {
            publicSlug: true,
            securityScore: true,
            uxScore: true,
            seoScore: true,
            overallRiskLevel: true,
          },
        },
      },
    });

    return {
      id: project.id,
      uniqueCode: project.uniqueCode,
      targetDomain: project.targetDomain,
      previewUrl: project.previewUrl,
      status: project.status,
      template: {
        id: project.template.id,
        code: project.template.code,
        name: project.template.name,
        layoutMode: project.template.layoutMode,
      },
      securitySummary: project.securityReport,
      extractedStats: {
        menusCount: structured.navItems.length,
        productsServicesCount: structured.productsServices.length,
        articlesCount: structured.articles.length,
        urlMappingsCount: structured.urlMappings.length,
        hasLogo: Boolean(structured.logoUrl),
        hasTaxId: Boolean(structured.contacts.taxId),
      },
      createdAt: project.createdAt,
    };
  }

  async listSyncProjects(params: {
    status?: SgSyncProjectStatus;
    page: number;
    limit: AllowedPageSize;
  }) {
    const where = { status: params.status };
    const totalItems = await this.prisma.sgSyncProject.count({ where });
    const pagination = buildPaginationMeta(params.page, params.limit, totalItems);

    const items = await this.prisma.sgSyncProject.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (pagination.page - 1) * pagination.limit,
      take: pagination.limit,
      include: {
        template: {
          select: { id: true, code: true, name: true, industryCategory: true, layoutMode: true },
        },
        crawledAsset: {
          select: {
            brandName: true,
            logoUrl: true,
            _count: { select: { urlMappings: true } },
          },
        },
        securityReport: {
          select: {
            publicSlug: true,
            securityScore: true,
            uxScore: true,
            seoScore: true,
            overallRiskLevel: true,
          },
        },
      },
    });

    return {
      pagination,
      items: items.map((p) => ({
        id: p.id,
        uniqueCode: p.uniqueCode,
        targetDomain: p.targetDomain,
        previewUrl: p.previewUrl,
        status: p.status,
        viewCount: p.viewCount,
        lastViewedAt: p.lastViewedAt,
        template: p.template,
        brandName: p.crawledAsset.brandName,
        logoUrl: p.crawledAsset.logoUrl,
        urlMappingsCount: p.crawledAsset._count.urlMappings,
        securityReport: p.securityReport,
        createdAt: p.createdAt,
      })),
    };
  }

  async updateSyncProject(
    id: string,
    input: { templateId?: string; status?: SgSyncProjectStatus }
  ) {
    const existing = await this.prisma.sgSyncProject.findUnique({ where: { id } });
    if (!existing) return null;

    return this.prisma.sgSyncProject.update({
      where: { id },
      data: {
        templateId: input.templateId,
        status: input.status,
      },
      include: {
        template: { select: { id: true, code: true, name: true, layoutMode: true } },
      },
    });
  }

  /**
   * Public shareable preview endpoint: /api/v1/p/:uniqueCode
   * Returns strictly Deterministic Crawled Asset + Pre-approved Template + Top Security Bar telemetry.
   */
  async getPublicProjectByCode(rawCode: string) {
    const uniqueCode = rawCode.trim().toUpperCase();
    const project = await this.prisma.sgSyncProject.findUnique({
      where: { uniqueCode },
      include: {
        template: true,
        crawledAsset: {
          include: {
            urlMappings: {
              take: 80,
              orderBy: { createdAt: 'asc' },
            },
          },
        },
        securityReport: {
          include: {
            findings: {
              orderBy: { severity: 'asc' },
              take: 10,
            },
          },
        },
      },
    });

    if (!project) return null;

    await this.prisma.sgSyncProject.update({
      where: { id: project.id },
      data: {
        viewCount: { increment: 1 },
        lastViewedAt: new Date(),
      },
    });

    return {
      id: project.id,
      uniqueCode: project.uniqueCode,
      targetDomain: project.targetDomain,
      previewUrl: project.previewUrl,
      status: project.status,
      viewCount: project.viewCount + 1,
      template: {
        id: project.template.id,
        code: project.template.code,
        name: project.template.name,
        storyTitle: project.template.storyTitle,
        description: project.template.description,
        industryCategory: project.template.industryCategory,
        layoutMode: project.template.layoutMode,
        componentSchema: project.template.componentSchema,
      },
      asset: {
        id: project.crawledAsset.id,
        domain: project.crawledAsset.domain,
        originUrl: project.crawledAsset.originUrl,
        brandName: project.crawledAsset.brandName,
        logoUrl: project.crawledAsset.logoUrl,
        faviconUrl: project.crawledAsset.faviconUrl,
        brandPalette: project.crawledAsset.brandPalette,
        heroData: project.crawledAsset.heroData,
        rawMenus: project.crawledAsset.rawMenus,
        rawProductsServices: project.crawledAsset.rawProductsServices,
        rawArticles: project.crawledAsset.rawArticles,
        rawHighlights: project.crawledAsset.rawHighlights,
        contactInfo: project.crawledAsset.contactInfo,
        urlMappings: project.crawledAsset.urlMappings.map((m) => ({
          id: m.id,
          originalHref: m.originalHref,
          canonicalUrl: m.canonicalUrl,
          linkType: m.linkType,
          linkLabel: m.linkLabel,
        })),
      },
      securityReport: project.securityReport
        ? {
            publicSlug: project.securityReport.publicSlug,
            securityScore: project.securityReport.securityScore,
            uxScore: project.securityReport.uxScore,
            seoScore: project.securityReport.seoScore,
            overallRiskLevel: project.securityReport.overallRiskLevel,
            executiveSummary: project.securityReport.executiveSummary,
            findings: project.securityReport.findings.map((f) => ({
              id: f.id,
              severity: f.severity,
              title: f.title,
              businessImpact: f.businessImpact,
              virtualPatchAvailable: f.virtualPatchAvailable,
            })),
          }
        : null,
    };
  }

  /**
   * Luồng 3 (Inbound Self-Service Flow): Customer logs in -> confirms website domain
   * -> persists sg_sync_requests -> automatically kicks off background passive scan & ETL mapping.
   */
  async createCustomerSyncRequest(
    user: SafeUserView,
    input: {
      customerDomain: string;
      selectedTemplateId: string;
      customerPhone?: string;
      note?: string;
    }
  ) {
    const template = await this.prisma.sgUiTemplate.findUnique({
      where: { id: input.selectedTemplateId },
    });
    if (!template || (template.status !== 'PUBLISHED' && !user.isAdmin)) {
      throw new Error('SELECTED_TEMPLATE_UNAVAILABLE');
    }

    const request = await this.prisma.sgSyncRequest.create({
      data: {
        userId: user.id,
        customerDomain: input.customerDomain,
        selectedTemplateId: template.id,
        customerPhone: input.customerPhone?.trim() || null,
        note: input.note?.trim() || null,
        requestStatus: 'SCANNING',
      },
      include: {
        selectedTemplate: {
          select: { id: true, code: true, name: true, industryCategory: true, layoutMode: true },
        },
      },
    });

    // Fire-and-forget safe background scan so Admin queue immediately gets pre-built project data
    void this.processSyncRequestInBackground(request.id, template.industryCategory);

    return request;
  }

  async processSyncRequestInBackground(
    requestId: string,
    industryVertical: SgIndustryVertical = 'CORPORATE'
  ): Promise<void> {
    try {
      const req = await this.prisma.sgSyncRequest.findUnique({
        where: { id: requestId },
        include: { selectedTemplate: true },
      });
      if (!req) return;

      await this.prisma.sgSyncRequest.update({
        where: { id: req.id },
        data: { requestStatus: 'SCANNING', scanError: null },
      });

      const createdProject = await this.createAdminSyncProject({
        domain: req.customerDomain,
        industryVertical: req.selectedTemplate.industryCategory ?? industryVertical,
        templateId: req.selectedTemplateId,
      });

      await this.prisma.sgSyncRequest.update({
        where: { id: req.id },
        data: {
          requestStatus: 'COMPLETED',
          syncProjectId: createdProject.id,
          scanError: null,
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Background scan failed';
      await this.prisma.sgSyncRequest
        .update({
          where: { id: requestId },
          data: {
            requestStatus: 'PENDING',
            scanError: message.slice(0, 500),
          },
        })
        .catch(() => {});
    }
  }

  async listAdminSyncRequests(params: {
    status?: SgSyncRequestStatus;
    page: number;
    limit: AllowedPageSize;
  }) {
    const where = { requestStatus: params.status };
    const totalItems = await this.prisma.sgSyncRequest.count({ where });
    const pagination = buildPaginationMeta(params.page, params.limit, totalItems);

    const items = await this.prisma.sgSyncRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (pagination.page - 1) * pagination.limit,
      take: pagination.limit,
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        selectedTemplate: {
          select: { id: true, code: true, name: true, industryCategory: true },
        },
        syncProject: {
          select: { id: true, uniqueCode: true, previewUrl: true, status: true },
        },
      },
    });

    return { pagination, items };
  }

  async listMySyncRequests(userId: string, params: { page: number; limit: AllowedPageSize }) {
    const where = { userId };
    const totalItems = await this.prisma.sgSyncRequest.count({ where });
    const pagination = buildPaginationMeta(params.page, params.limit, totalItems);

    const items = await this.prisma.sgSyncRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (pagination.page - 1) * pagination.limit,
      take: pagination.limit,
      include: {
        selectedTemplate: {
          select: { id: true, code: true, name: true, industryCategory: true, layoutMode: true },
        },
        syncProject: {
          select: { id: true, uniqueCode: true, previewUrl: true, status: true },
        },
      },
    });

    return { pagination, items };
  }
}
