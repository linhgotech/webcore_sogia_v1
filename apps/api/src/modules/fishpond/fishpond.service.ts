import { lookup } from 'node:dns/promises';
import type { PrismaClient, SgIndustryVertical } from '@prisma/client';
import { buildPaginationMeta, type AllowedPageSize } from '../../common/pagination';
import { assertSafePublicOrigin, isPrivateOrReservedIp } from '../../common/ssrf-guard';
import type { PassiveEasmService } from '../easm/passive-easm.service';

const CURATED_VERTICAL_SEEDS: Record<SgIndustryVertical, Array<{ domain: string; note: string }>> = {
  HEALTHCARE: [
    { domain: 'victoriavn.com', note: 'Hệ thống phòng khám đa khoa — nhiều gói khám & trang dịch vụ' },
    { domain: 'medlatec.vn', note: 'Chuỗi y tế & xét nghiệm quy mô lớn' },
    { domain: 'tamanhhospital.vn', note: 'Bệnh viện đa khoa chuyên sâu nhiều chuyên khoa' },
    { domain: 'careplusvn.com', note: 'Phòng khám quốc tế với danh mục gói khám phong phú' },
    { domain: 'hoanmy.com', note: 'Hệ thống bệnh viện đa khoa tư nhân' },
  ],
  RETAIL: [
    { domain: 'guland.vn', note: 'Cổng tra cứu quy hoạch & bất động sản lưu lượng cao' },
    { domain: 'batdongsan.com.vn', note: 'Sàn bất động sản & danh mục tin đăng' },
    { domain: 'hasaki.vn', note: 'Chuỗi bán lẻ mỹ phẩm & đặt lịch dịch vụ' },
    { domain: 'concung.com', note: 'Chuỗi bán lẻ mẹ và bé đa điểm bán' },
    { domain: 'pnj.com.vn', note: 'Thương hiệu bán lẻ trang sức & thương mại điện tử' },
  ],
  EDUCATION: [
    { domain: 'vus.edu.vn', note: 'Hệ thống trung tâm Anh ngữ & tuyển sinh trực tuyến' },
    { domain: 'ila.edu.vn', note: 'Trung tâm giáo dục & trang đích khóa học' },
    { domain: 'apaxleaders.edu.vn', note: 'Hệ thống đào tạo nhiều cơ sở' },
    { domain: 'mindx.edu.vn', note: 'Trường công nghệ & đăng ký học thử' },
    { domain: 'fpt.edu.vn', note: 'Hệ thống giáo dục đại học & cổng tuyển sinh' },
  ],
  CORPORATE: [
    { domain: 'misa.vn', note: 'Doanh nghiệp phần mềm kế toán & giải pháp SME' },
    { domain: 'kiotviet.vn', note: 'Nền tảng quản lý bán hàng cho SME' },
    { domain: 'sapo.vn', note: 'Giải pháp bán lẻ đa kênh cho doanh nghiệp' },
    { domain: 'haravan.com', note: 'Nền tảng thương mại điện tử doanh nghiệp' },
    { domain: 'base.vn', note: 'Nền tảng quản trị doanh nghiệp SaaS' },
  ],
  PORTAL: [
    { domain: 'thuvienphapluat.vn', note: 'Cổng dữ liệu văn bản & tin tức tra cứu' },
    { domain: 'cafef.vn', note: 'Cổng thông tin kinh tế tài chính lưu lượng lớn' },
    { domain: 'vnexpress.net', note: 'Cổng báo chí đa chuyên mục' },
    { domain: 'thanhnien.vn', note: 'Cổng thông tin thời sự & chuyên trang' },
    { domain: 'tuoitre.vn', note: 'Cổng tin tức đa nền tảng' },
  ],
};

export class FishpondService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly easmService: PassiveEasmService
  ) {}

  async listFishpond(params: {
    status?: string;
    industryVertical?: SgIndustryVertical;
    page?: number;
    limit?: AllowedPageSize;
  }) {
    const where = {
      status: params.status && params.status !== 'ALL' ? params.status : undefined,
      industryVertical: params.industryVertical,
    };

    const page = params.page ?? 1;
    const limit: AllowedPageSize = params.limit ?? 10;

    const [totalAll, suggestedAll, scannedDeepAll, totalFiltered] = await Promise.all([
      this.prisma.sgProspectFishpond.count(),
      this.prisma.sgProspectFishpond.count({ where: { status: 'SUGGESTED' } }),
      this.prisma.sgProspectFishpond.count({ where: { status: 'SCANNED_DEEP' } }),
      this.prisma.sgProspectFishpond.count({ where }),
    ]);

    const pagination = buildPaginationMeta(page, limit, totalFiltered);
    const items = await this.prisma.sgProspectFishpond.findMany({
      where,
      orderBy: [{ opportunityScore: 'desc' }, { updatedAt: 'desc' }],
      skip: (pagination.page - 1) * pagination.limit,
      take: pagination.limit,
    });

    const summary = {
      total: totalAll,
      suggested: suggestedAll,
      scannedDeep: scannedDeepAll,
    };

    return { summary, pagination, items };
  }

  async suggestProspectsByVertical(vertical: SgIndustryVertical) {
    const seeds = CURATED_VERTICAL_SEEDS[vertical] ?? CURATED_VERTICAL_SEEDS.CORPORATE;
    const insertedOrUpdated: Array<{ domain: string; opportunityScore: number; signals: object }> = [];

    for (const seed of seeds) {
      const probe = await this.lightweightPassiveProbe(seed.domain, seed.note);
      const record = await this.prisma.sgProspectFishpond.upsert({
        where: { domain: seed.domain },
        create: {
          domain: seed.domain,
          industryVertical: vertical,
          discoverySource: 'AI_SUGGESTED',
          detectedSignals: probe.signals,
          opportunityScore: probe.opportunityScore,
          status: 'SUGGESTED',
        },
        update: {
          detectedSignals: probe.signals,
          opportunityScore: probe.opportunityScore,
        },
      });
      insertedOrUpdated.push({
        domain: record.domain,
        opportunityScore: record.opportunityScore,
        signals: probe.signals,
      });
    }

    return {
      vertical,
      count: insertedOrUpdated.length,
      items: insertedOrUpdated,
    };
  }

  async importProspectDomains(domains: string[], vertical: SgIndustryVertical) {
    const results: Array<{ domain: string; status: string; opportunityScore: number }> = [];

    for (const raw of domains.slice(0, 25)) {
      const cleaned = raw
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/\/.*$/, '');
      if (!/^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(cleaned)) {
        continue;
      }

      const probe = await this.lightweightPassiveProbe(cleaned, 'Nhập trực tiếp vào kho ao cá');
      const record = await this.prisma.sgProspectFishpond.upsert({
        where: { domain: cleaned },
        create: {
          domain: cleaned,
          industryVertical: vertical,
          discoverySource: 'MANUAL_IMPORT',
          detectedSignals: probe.signals,
          opportunityScore: probe.opportunityScore,
          status: 'SUGGESTED',
        },
        update: {
          industryVertical: vertical,
          detectedSignals: probe.signals,
          opportunityScore: probe.opportunityScore,
        },
      });
      results.push({
        domain: record.domain,
        status: record.status,
        opportunityScore: record.opportunityScore,
      });
    }

    return { importedCount: results.length, items: results };
  }

  async triggerDeepScanFromFishpond(id: string) {
    const item = await this.prisma.sgProspectFishpond.findUniqueOrThrow({ where: { id } });

    await this.prisma.sgProspectFishpond.update({
      where: { id: item.id },
      data: { status: 'QUEUED' },
    });

    const initial = await this.easmService.scanAndDiagnoseDomain({
      domain: item.domain,
      industryVertical: item.industryVertical,
      discoverySource: 'PASSIVE_EASM',
    });

    const deepResult = await this.easmService.deepScanAuditPages(initial.auditId, 8);

    await this.prisma.sgProspectFishpond.update({
      where: { id: item.id },
      data: {
        status: 'SCANNED_DEEP',
        auditSlug: initial.reportSlug,
      },
    });

    return {
      fishpondId: item.id,
      domain: item.domain,
      reportUrl: initial.reportUrl,
      previewUrl: initial.previewUrl,
      pagesScannedCount: deepResult.pagesScannedCount,
      totalNormalizedPages: deepResult.totalNormalizedPages,
    };
  }

  private async lightweightPassiveProbe(domain: string, note: string) {
    let reachable = false;
    let missingSecurityHeaders = 0;
    let serverHint = 'Unknown';
    let titleHint = domain;
    let opportunityScore = 55;

    try {
      await assertSafePublicOrigin(`https://${domain}`);
      const records = await lookup(domain, { all: true });
      const hasPublicIp = records.some((r) => !isPrivateOrReservedIp(r.address));
      if (hasPublicIp) {
        const res = await fetch(`https://${domain}`, {
          method: 'GET',
          headers: { 'user-agent': 'SG-Shield-Fishpond-Discovery/1.0' },
          signal: AbortSignal.timeout(3500),
        });
        reachable = res.ok || res.status < 500;
        serverHint = res.headers.get('server') ?? res.headers.get('x-powered-by') ?? 'Standard';
        if (!res.headers.get('strict-transport-security')) missingSecurityHeaders++;
        if (!res.headers.get('content-security-policy')) missingSecurityHeaders++;
        if (!res.headers.get('x-frame-options')) missingSecurityHeaders++;

        const snippet = (await res.text()).slice(0, 12_000);
        const titleMatch = snippet.match(/<title[^>]*>([^<]+)<\/title>/i);
        if (titleMatch?.[1]) titleHint = titleMatch[1].trim().slice(0, 90);
        if (/wp-content|wordpress/i.test(snippet)) {
          serverHint = `WordPress (${serverHint})`;
          opportunityScore += 15;
        }
        opportunityScore += missingSecurityHeaders * 8;
      }
    } catch {
      opportunityScore = 45;
    }

    return {
      opportunityScore: Math.min(98, Math.max(30, opportunityScore)),
      signals: {
        reason: note,
        titleHint,
        serverHint,
        reachable,
        missingSecurityHeaders,
      },
    };
  }
}
