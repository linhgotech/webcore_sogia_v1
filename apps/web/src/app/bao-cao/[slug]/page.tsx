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
        <div className="sg-neu-card h-32 animate-pulse rounded-3xl" />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="sg-neu-card-sm h-28 animate-pulse rounded-2xl" />
          <div className="sg-neu-card-sm h-28 animate-pulse rounded-2xl" />
          <div className="sg-neu-card-sm h-28 animate-pulse rounded-2xl" />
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
      title: 'Báo cáo Sức khỏe Số | SO GIÁ',
      robots: { index: false, follow: false },
    };
  }

  const canonical = `${PUBLIC_BASE_URL}/bao-cao/${report.publicSlug}`;
  const title = `Báo cáo Sức khỏe Số & Bảo mật WAF cho ${report.domain} | SO GIÁ`;
  const description = `Điểm An ninh ${report.securityScore}/100, Trải nghiệm UX ${report.uxScore}/100, SEO ${report.seoScore}/100.`;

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
      siteName: 'SO GIÁ',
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
    <div className="sg-neu-page min-h-screen">
      <SiteHeader />
      <main>
        {initialReport?.jsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(initialReport.jsonLd) }}
          />
        )}

        <nav aria-label="Breadcrumb" className="px-6 pt-5 text-xs font-bold text-slate-500">
          <ol className="mx-auto flex max-w-6xl items-center gap-2">
            <li>
              <Link href="/" className="hover:text-amber-700">
                Trang chủ
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/bao-cao" className="hover:text-amber-700">
                Báo cáo Sức khỏe Số
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-slate-900">{initialReport?.domain ?? slug}</li>
          </ol>
        </nav>

        <DigitalHealthReportClient slug={slug} initialData={initialReport ?? undefined} />
      </main>
    </div>
  );
}
