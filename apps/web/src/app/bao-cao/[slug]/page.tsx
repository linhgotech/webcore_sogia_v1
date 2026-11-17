import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import SiteHeader from '../../../components/SiteHeader';
import type { DigitalHealthReportDto } from '../../../lib/api-client';

const DigitalHealthReportClient = dynamic(
  () => import('../../../components/DigitalHealthReportClient'),
  {
    loading: () => (
      <div className="mx-auto max-w-6xl space-y-6 p-6" aria-busy="true" aria-label="Đang tải báo cáo">
        <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="h-28 animate-pulse rounded-xl bg-slate-200" />
          <div className="h-28 animate-pulse rounded-xl bg-slate-200" />
          <div className="h-28 animate-pulse rounded-xl bg-slate-200" />
        </div>
      </div>
    ),
  }
);

const API_INTERNAL_URL =
  process.env.API_INTERNAL_URL ?? 'http://localhost:4000/api/v1';
const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL ?? 'https://sogia.lamthutuc.vn';
const ALLOW_SEARCH_INDEX = process.env.ALLOW_SEARCH_INDEX === 'true';

async function fetchReportServer(slug: string): Promise<DigitalHealthReportDto | null> {
  try {
    const res = await fetch(`${API_INTERNAL_URL}/reports/${encodeURIComponent(slug)}`, {
      next: { revalidate: 120 },
    });
    if (!res.ok) return null;
    return (await res.json()) as DigitalHealthReportDto;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const report = await fetchReportServer(slug);

  if (!report) {
    return {
      title: 'Báo cáo Sức khỏe Số | SG-Shield',
      robots: { index: false, follow: false },
    };
  }

  const canonical = `${PUBLIC_BASE_URL}/bao-cao/${report.publicSlug}`;
  const title = `Báo cáo Sức khỏe Số & Bảo mật WAF cho ${report.domain} | SG-Shield`;
  const description = `Điểm An ninh ${report.securityScore}/100, Trải nghiệm UX ${report.uxScore}/100, SEO ${report.seoScore}/100. Xem giải pháp nâng cấp giao diện qua Reverse Proxy giữ nguyên 100% URL cũ.`;

  return {
    title,
    description,
    robots: ALLOW_SEARCH_INDEX
      ? { index: true, follow: true }
      : { index: false, follow: false },
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: 'article',
      locale: 'vi_VN',
      siteName: 'SG-Shield & Experience Platform',
    },
  };
}

export default async function DigitalHealthReportPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const initialReport = await fetchReportServer(slug);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <SiteHeader />
      <main>
      {initialReport?.jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(initialReport.jsonLd) }}
        />
      )}

      <nav
        aria-label="Breadcrumb"
        className="border-b border-slate-200 bg-white px-6 py-3 text-sm text-slate-600"
      >
        <ol className="mx-auto flex max-w-6xl items-center gap-2">
          <li>
            <Link href="/" className="hover:text-[#0A1628]">
              Trang chủ
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/bao-cao" className="hover:text-[#0A1628]">
              Báo cáo Sức khỏe Số
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="font-medium text-[#0A1628]">
            {initialReport?.domain ?? slug}
          </li>
        </ol>
      </nav>

      <DigitalHealthReportClient slug={slug} initialData={initialReport ?? undefined} />
      </main>
    </div>
  );
}
