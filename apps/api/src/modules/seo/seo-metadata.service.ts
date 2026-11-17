import type { PrismaClient } from '@prisma/client';

export class SeoMetadataService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly baseUrl: string
  ) {}

  async generateDynamicSitemapXml(): Promise<string> {
    const [seoArticles, publicAudits] = await Promise.all([
      this.prisma.sgSeoContent.findMany({
        where: { isPublished: true },
        select: { slug: true, siloPillar: true, updatedAt: true },
        orderBy: { publishedAt: 'desc' },
      }),
      this.prisma.sgSecurityAudit.findMany({
        where: { isPublicReport: true },
        select: { publicSlug: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 500,
      }),
    ]);

    const urls: Array<{ loc: string; lastmod: string; priority: string }> = [
      { loc: `${this.baseUrl}/`, lastmod: new Date().toISOString(), priority: '1.0' },
      { loc: `${this.baseUrl}/giai-phap`, lastmod: new Date().toISOString(), priority: '0.9' },
      { loc: `${this.baseUrl}/bang-gia`, lastmod: new Date().toISOString(), priority: '0.9' },
    ];

    for (const article of seoArticles) {
      const siloPath = this.mapSiloToPath(article.siloPillar);
      urls.push({
        loc: `${this.baseUrl}/giai-phap/${siloPath}/${article.slug}`,
        lastmod: article.updatedAt.toISOString(),
        priority: '0.8',
      });
    }

    for (const audit of publicAudits) {
      urls.push({
        loc: `${this.baseUrl}/bao-cao/${audit.publicSlug}`,
        lastmod: audit.createdAt.toISOString(),
        priority: '0.7',
      });
    }

    // Notice: sg_preview_sandboxes are NEVER included in sitemap.xml
    const itemsXml = urls
      .map(
        (u) =>
          `  <url>\n    <loc>${this.escapeXml(u.loc)}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <priority>${u.priority}</priority>\n  </url>`
      )
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${itemsXml}\n</urlset>`;
  }

  buildReportJsonLd(params: {
    domain: string;
    publicSlug: string;
    securityScore: number;
    uxScore: number;
    seoScore: number;
  }) {
    const reportUrl = `${this.baseUrl}/bao-cao/${params.publicSlug}`;
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': `${this.baseUrl}/#organization`,
          name: 'SG-Shield & Experience Platform',
          url: this.baseUrl,
        },
        {
          '@type': 'SoftwareApplication',
          name: 'SG-Shield Edge WAF & Dynamic Experience Proxy',
          applicationCategory: 'SecurityApplication',
          operatingSystem: 'Cloud Edge',
          offers: {
            '@type': 'Offer',
            priceCurrency: 'VND',
            price: '1500000',
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: this.baseUrl },
            { '@type': 'ListItem', position: 2, name: 'Báo cáo Sức khỏe Số', item: `${this.baseUrl}/bao-cao` },
            { '@type': 'ListItem', position: 3, name: params.domain, item: reportUrl },
          ],
        },
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'Nâng cấp giao diện qua Reverse Proxy có làm mất thứ hạng SEO cũ không?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Không. Toàn bộ URL cũ, thẻ Canonical, cấu trúc điều hướng và dữ liệu trên máy chủ gốc được giữ nguyên 100%, đồng thời cải thiện Core Web Vitals giúp tăng hạng SEO.',
              },
            },
            {
              '@type': 'Question',
              name: 'Website cũ có cần ngừng hoạt động để nâng cấp bảo mật WAF không?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Không cần downtime và không sửa mã nguồn gốc. Chỉ cần trỏ bản ghi DNS CNAME qua lớp biên SG-Shield Edge.',
              },
            },
          ],
        },
      ],
    };
  }

  private mapSiloToPath(silo: string): string {
    const mapping: Record<string, string> = {
      EDGE_PROXY_SEO: 'nang-cap-giao-dien-giu-seo',
      WAF_SECURITY: 'bao-mat-website-waf',
      VIRTUAL_PATCHING: 'va-lo-hong-ao',
      PHISHING_DEFENSE: 'chong-gia-mao-thuong-hieu',
    };
    return mapping[silo] ?? 'giai-phap';
  }

  private escapeXml(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}
