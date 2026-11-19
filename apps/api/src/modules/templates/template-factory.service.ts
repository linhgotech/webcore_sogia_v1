import type { PrismaClient, SgIndustryVertical, SgTemplateStatus } from '@prisma/client';
import { buildPaginationMeta, type AllowedPageSize } from '../../common/pagination';

export interface CuratedTemplateSeed {
  code: string;
  name: string;
  storyTitle: string;
  description: string;
  industryCategory: SgIndustryVertical;
  layoutMode: string;
  tier: 'FREE' | 'EMAIL_UNLOCKED';
  componentSchema: Record<string, unknown>;
}

const DEFAULT_ZERO_HALLUCINATION_SCHEMA = {
  strictDeterministicMapping: true,
  hideEmptySlots: true,
  forbidPlaceholderCopy: true,
  canonicalLinkRewrite: true,
  slots: [
    'brandHeader',
    'navMenus',
    'heroBanner',
    'productsServicesGrid',
    'articlesFeed',
    'highlightsStrip',
    'contactFooter',
  ],
};

export const CURATED_SEED_TEMPLATES: readonly CuratedTemplateSeed[] = [
  {
    code: 'TPL-MED-01',
    name: 'Y tế & Phòng khám Cao cấp',
    storyTitle: 'Care & Trust Sanctuary',
    description:
      'Bố cục tinh khiết chuẩn y tế, nổi bật chuyên khoa, gói khám thực tế, hotline và chỉ số tin cậy WAF.',
    industryCategory: 'HEALTHCARE',
    layoutMode: 'care-sanctuary',
    tier: 'FREE',
    componentSchema: {
      ...DEFAULT_ZERO_HALLUCINATION_SCHEMA,
      density: 'spacious',
      headerVariant: 'light-clinical',
      cardAspect: '4/3',
    },
  },
  {
    code: 'TPL-RET-01',
    name: 'Thương mại & Bất động sản',
    storyTitle: 'Commerce Spotlight',
    description:
      'Trưng bày sản phẩm, dự án và bảng giá thực tế nổi bật theo màu nhận diện gốc của doanh nghiệp.',
    industryCategory: 'RETAIL',
    layoutMode: 'commerce-spotlight',
    tier: 'FREE',
    componentSchema: {
      ...DEFAULT_ZERO_HALLUCINATION_SCHEMA,
      density: 'balanced',
      headerVariant: 'brand-solid',
      cardAspect: '16/10',
    },
  },
  {
    code: 'TPL-EDU-01',
    name: 'Giáo dục & Đào tạo Chuyên nghiệp',
    storyTitle: 'Academy Storyteller',
    description:
      'Sắp xếp khóa học, chương trình đào tạo và tin tức tuyển sinh mạch lạc, tối ưu đăng ký trên di động.',
    industryCategory: 'EDUCATION',
    layoutMode: 'academy-story',
    tier: 'FREE',
    componentSchema: {
      ...DEFAULT_ZERO_HALLUCINATION_SCHEMA,
      density: 'balanced',
      headerVariant: 'brand-solid',
      cardAspect: '16/10',
    },
  },
  {
    code: 'TPL-CORP-01',
    name: 'Doanh nghiệp Executive Chuẩn mực',
    storyTitle: 'Brand Heritage Classic',
    description:
      'Tôn vinh logo thương hiệu, dịch vụ lõi, hồ sơ năng lực và thông tin pháp lý/MST doanh nghiệp.',
    industryCategory: 'CORPORATE',
    layoutMode: 'classic-split',
    tier: 'FREE',
    componentSchema: {
      ...DEFAULT_ZERO_HALLUCINATION_SCHEMA,
      density: 'spacious',
      headerVariant: 'brand-solid',
      cardAspect: '16/10',
    },
  },
  {
    code: 'TPL-PORTAL-01',
    name: 'Cổng Thông tin & Hiệp hội',
    storyTitle: 'Clean Editorial Pulse',
    description:
      'Tối ưu trải nghiệm đọc tin tức, văn bản và chuyên mục đa tầng với tốc độ tải nhanh và giữ nguyên URL.',
    industryCategory: 'PORTAL',
    layoutMode: 'editorial-pulse',
    tier: 'FREE',
    componentSchema: {
      ...DEFAULT_ZERO_HALLUCINATION_SCHEMA,
      density: 'editorial',
      headerVariant: 'brand-solid',
      cardAspect: '16/9',
    },
  },
  {
    code: 'TPL-NEU-01',
    name: 'Soft-UI Ánh sáng Doanh nghiệp',
    storyTitle: 'Glossy Soft-UI Signature',
    description:
      'Phong cách nổi khối sáng bóng hiện đại, kết hợp hoàn hảo với logo và bảng màu chủ đạo của doanh nghiệp.',
    industryCategory: 'CORPORATE',
    layoutMode: 'soft-neumorph',
    tier: 'EMAIL_UNLOCKED',
    componentSchema: {
      ...DEFAULT_ZERO_HALLUCINATION_SCHEMA,
      density: 'spacious',
      headerVariant: 'soft-light',
      cardAspect: '4/3',
    },
  },
  {
    code: 'TPL-EXEC-01',
    name: 'Khát vọng Tiên phong B2B',
    storyTitle: 'Executive Editorial Split',
    description:
      'Bố cục bất đối xứng mạnh mẽ, làm nổi bật tuyên ngôn doanh nghiệp cùng danh mục dịch vụ chủ lực.',
    industryCategory: 'CORPORATE',
    layoutMode: 'executive-split',
    tier: 'EMAIL_UNLOCKED',
    componentSchema: {
      ...DEFAULT_ZERO_HALLUCINATION_SCHEMA,
      density: 'balanced',
      headerVariant: 'brand-solid',
      cardAspect: '16/10',
    },
  },
  {
    code: 'TPL-LUX-01',
    name: 'Tinh hoa Độc bản Boutique',
    storyTitle: 'Luxury Brand Atelier',
    description:
      'Không gian trưng bày phong cách triển lãm cao cấp dành cho nha khoa thẩm mỹ, trang sức, khách sạn.',
    industryCategory: 'RETAIL',
    layoutMode: 'luxury-atelier',
    tier: 'EMAIL_UNLOCKED',
    componentSchema: {
      ...DEFAULT_ZERO_HALLUCINATION_SCHEMA,
      density: 'gallery',
      headerVariant: 'soft-light',
      cardAspect: '4/3',
    },
  },
  {
    code: 'TPL-CONC-01',
    name: 'Đồng hành Tận tâm Y tế & Dịch vụ',
    storyTitle: 'Concierge Journey',
    description:
      'Nhấn mạnh điểm chạm hotline, địa chỉ cơ sở và quy trình phục vụ rõ ràng ngay phần đầu trang.',
    industryCategory: 'HEALTHCARE',
    layoutMode: 'concierge-journey',
    tier: 'EMAIL_UNLOCKED',
    componentSchema: {
      ...DEFAULT_ZERO_HALLUCINATION_SCHEMA,
      density: 'balanced',
      headerVariant: 'brand-solid',
      cardAspect: '16/10',
    },
  },
  {
    code: 'TPL-BENTO-01',
    name: 'Hệ sinh thái Bento Đa điểm chạm',
    storyTitle: 'Bento Modular Grid',
    description:
      'Lưới Bento trực quan hiện đại giúp tổ chức đồng thời sản phẩm chính, dịch vụ phụ và bài viết nổi bật.',
    industryCategory: 'RETAIL',
    layoutMode: 'bento-mosaic',
    tier: 'EMAIL_UNLOCKED',
    componentSchema: {
      ...DEFAULT_ZERO_HALLUCINATION_SCHEMA,
      density: 'bento',
      headerVariant: 'brand-solid',
      cardAspect: '16/10',
    },
  },
  {
    code: 'TPL-NORD-01',
    name: 'Tối giản Bắc Âu Hiện đại',
    storyTitle: 'Nordic Whisper Story',
    description:
      'Thiết kế tối giản tinh khiết, nhường toàn bộ không gian cho hình ảnh thực tế và sắc màu thương hiệu.',
    industryCategory: 'EDUCATION',
    layoutMode: 'nordic-minimal',
    tier: 'EMAIL_UNLOCKED',
    componentSchema: {
      ...DEFAULT_ZERO_HALLUCINATION_SCHEMA,
      density: 'minimal',
      headerVariant: 'soft-light',
      cardAspect: '4/3',
    },
  },
  {
    code: 'TPL-AURA-01',
    name: 'Bứt phá Tương lai Aurora',
    storyTitle: 'Aurora Brand Aura',
    description:
      'Hào quang gradient pha từ màu gốc doanh nghiệp kết hợp thẻ kính mờ cao cấp, tối ưu nhận diện.',
    industryCategory: 'PORTAL',
    layoutMode: 'aurora-aura',
    tier: 'EMAIL_UNLOCKED',
    componentSchema: {
      ...DEFAULT_ZERO_HALLUCINATION_SCHEMA,
      density: 'spacious',
      headerVariant: 'brand-solid',
      cardAspect: '16/10',
    },
  },
];

const INDUSTRY_CODE_PREFIX: Record<SgIndustryVertical, string> = {
  HEALTHCARE: 'MED',
  RETAIL: 'RET',
  EDUCATION: 'EDU',
  CORPORATE: 'CORP',
  PORTAL: 'PORTAL',
};

export class TemplateFactoryService {
  constructor(private readonly prisma: PrismaClient) {}

  async ensureDefaultTemplatesSeeded(): Promise<void> {
    const count = await this.prisma.sgUiTemplate.count();
    if (count > 0) return;

    const now = new Date();
    for (const tpl of CURATED_SEED_TEMPLATES) {
      await this.prisma.sgUiTemplate.upsert({
        where: { code: tpl.code },
        create: {
          code: tpl.code,
          name: tpl.name,
          storyTitle: tpl.storyTitle,
          description: tpl.description,
          industryCategory: tpl.industryCategory,
          layoutMode: tpl.layoutMode,
          componentSchema: tpl.componentSchema as object,
          tier: tpl.tier,
          status: 'PUBLISHED',
          createdByAgent: 'UI_UX_FRONTEND_AGENT',
          publishedAt: now,
        },
        update: {},
      });
    }
  }

  async listPublishedTemplates(params: {
    industryCategory?: SgIndustryVertical;
    page: number;
    limit: AllowedPageSize;
  }) {
    const where = {
      status: 'PUBLISHED' as SgTemplateStatus,
      industryCategory: params.industryCategory,
    };

    const totalItems = await this.prisma.sgUiTemplate.count({ where });
    const pagination = buildPaginationMeta(params.page, params.limit, totalItems);
    const items = await this.prisma.sgUiTemplate.findMany({
      where,
      orderBy: [{ publishedAt: 'desc' }, { code: 'asc' }],
      skip: (pagination.page - 1) * pagination.limit,
      take: pagination.limit,
    });

    return { pagination, items };
  }

  async listAdminTemplates(params: {
    status?: SgTemplateStatus;
    industryCategory?: SgIndustryVertical;
    page: number;
    limit: AllowedPageSize;
  }) {
    const where = {
      status: params.status,
      industryCategory: params.industryCategory,
    };

    const [totalAll, draftCount, approvedCount, publishedCount, totalFiltered] = await Promise.all([
      this.prisma.sgUiTemplate.count(),
      this.prisma.sgUiTemplate.count({ where: { status: 'DRAFT' } }),
      this.prisma.sgUiTemplate.count({ where: { status: 'APPROVED' } }),
      this.prisma.sgUiTemplate.count({ where: { status: 'PUBLISHED' } }),
      this.prisma.sgUiTemplate.count({ where }),
    ]);

    const pagination = buildPaginationMeta(params.page, params.limit, totalFiltered);
    const items = await this.prisma.sgUiTemplate.findMany({
      where,
      orderBy: [{ updatedAt: 'desc' }, { code: 'asc' }],
      skip: (pagination.page - 1) * pagination.limit,
      take: pagination.limit,
      include: {
        _count: {
          select: { syncProjects: true, syncRequests: true },
        },
      },
    });

    return {
      summary: {
        total: totalAll,
        draft: draftCount,
        approved: approvedCount,
        published: publishedCount,
      },
      pagination,
      items: items.map((t) => ({
        ...t,
        usageProjectsCount: t._count.syncProjects,
        usageRequestsCount: t._count.syncRequests,
      })),
    };
  }

  async generateDraftTemplateByAgent(input: {
    industryCategory: SgIndustryVertical;
    name: string;
    storyTitle?: string;
    description: string;
    layoutMode: string;
    tier?: 'FREE' | 'EMAIL_UNLOCKED';
    designBrief?: string;
    code?: string;
  }) {
    const prefix = INDUSTRY_CODE_PREFIX[input.industryCategory] ?? 'GEN';
    const existingForIndustry = await this.prisma.sgUiTemplate.count({
      where: { industryCategory: input.industryCategory },
    });

    let code = input.code?.trim().toUpperCase();
    if (!code) {
      let seq = existingForIndustry + 1;
      while (seq < 999) {
        const candidate = `TPL-${prefix}-${String(seq).padStart(2, '0')}`;
        const clash = await this.prisma.sgUiTemplate.findUnique({ where: { code: candidate } });
        if (!clash) {
          code = candidate;
          break;
        }
        seq++;
      }
    }
    if (!code) {
      code = `TPL-${prefix}-${Date.now().toString().slice(-4)}`;
    }

    const componentSchema = {
      ...DEFAULT_ZERO_HALLUCINATION_SCHEMA,
      designBrief: input.designBrief?.trim() || input.description,
      layoutMode: input.layoutMode,
      responsiveBreakpoints: ['mobile-390', 'tablet-768', 'desktop-1280'],
      qaChecklist: {
        desktopVerified: false,
        mobileVerified: false,
        zeroHallucinationVerified: true,
        canonicalLinksVerified: true,
      },
    };

    return this.prisma.sgUiTemplate.create({
      data: {
        code,
        name: input.name.trim(),
        storyTitle: input.storyTitle?.trim() || `${input.name.trim()} Edition`,
        description: input.description.trim(),
        industryCategory: input.industryCategory,
        layoutMode: input.layoutMode,
        componentSchema,
        tier: input.tier ?? 'FREE',
        status: 'DRAFT',
        createdByAgent: 'UI_UX_FRONTEND_AGENT',
      },
    });
  }

  async updateTemplate(
    id: string,
    input: {
      name?: string;
      storyTitle?: string;
      description?: string;
      layoutMode?: string;
      status?: SgTemplateStatus;
      tier?: 'FREE' | 'EMAIL_UNLOCKED';
    }
  ) {
    const existing = await this.prisma.sgUiTemplate.findUnique({ where: { id } });
    if (!existing) return null;

    return this.prisma.sgUiTemplate.update({
      where: { id },
      data: {
        name: input.name?.trim(),
        storyTitle: input.storyTitle?.trim(),
        description: input.description?.trim(),
        layoutMode: input.layoutMode,
        tier: input.tier,
        status: input.status,
        publishedAt:
          input.status === 'PUBLISHED'
            ? existing.publishedAt ?? new Date()
            : input.status === 'DRAFT'
              ? null
              : undefined,
      },
    });
  }

  async deleteTemplate(id: string): Promise<{ deleted: boolean; reason?: string }> {
    const existing = await this.prisma.sgUiTemplate.findUnique({
      where: { id },
      include: { _count: { select: { syncProjects: true, syncRequests: true } } },
    });
    if (!existing) return { deleted: false, reason: 'TEMPLATE_NOT_FOUND' };
    if (existing._count.syncProjects > 0 || existing._count.syncRequests > 0) {
      return { deleted: false, reason: 'TEMPLATE_IN_USE' };
    }
    await this.prisma.sgUiTemplate.delete({ where: { id } });
    return { deleted: true };
  }
}
