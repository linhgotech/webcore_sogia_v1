'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileSearch,
  Globe,
  Loader2,
  LogIn,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { AllowedPageSize, DigitalHealthReportDto } from '../lib/api-client';
import {
  useCreatePreviewSandbox,
  useDeepScanAudit,
  useDigitalHealthReport,
  useInitiateDomainScan,
} from '../hooks/useReportAndSandbox';
import { useAuth } from './AuthProvider';
import PaginationControls from './PaginationControls';

interface Props {
  slug: string;
  initialData?: DigitalHealthReportDto;
}

const DOMAIN_VALIDATION_REGEX =
  /^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;

export default function DigitalHealthReportClient({ slug, initialData }: Props) {
  const { user, isAdmin } = useAuth();
  const { data: report, isLoading, isError, error, refetch } = useDigitalHealthReport(
    slug,
    initialData
  );
  const scanMutation = useInitiateDomainScan();
  const sandboxMutation = useCreatePreviewSandbox();
  const deepScanMutation = useDeepScanAudit();

  const [domainInput, setDomainInput] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [scanSuccessMsg, setScanSuccessMsg] = useState<string | null>(null);

  const [findingsPage, setFindingsPage] = useState(1);
  const [findingsLimit, setFindingsLimit] = useState<AllowedPageSize>(5);
  const [pagesPage, setPagesPage] = useState(1);
  const [pagesLimit, setPagesLimit] = useState<AllowedPageSize>(10);

  const handleDomainSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setScanSuccessMsg(null);

    const cleaned = domainInput
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');

    if (!DOMAIN_VALIDATION_REGEX.test(cleaned)) {
      setValidationError(
        'Tên miền chưa đúng định dạng (ví dụ hợp lệ: phongkhamabc.vn). Tuyệt đối không nhập IP nội bộ.'
      );
      return;
    }

    scanMutation.mutate(
      { domain: cleaned, industryVertical: 'CORPORATE' },
      {
        onSuccess: (res) => {
          setScanSuccessMsg(
            `Đã tiếp nhận chẩn đoán thụ động cho ${res.domain}. Bản xem trước sẽ sẵn sàng trong ít phút.`
          );
          setDomainInput('');
        },
        onError: (apiErr) => setValidationError(apiErr.message),
      }
    );
  };

  const handleOpenSandbox = () => {
    if (!report) return;
    sandboxMutation.mutate(
      {
        auditId: report.auditId,
        templateKey: report.uiAuditReport?.recommendedTemplateId ?? 'modern-corporate-v1',
      },
      {
        onSuccess: (res) => {
          window.location.assign(res.previewUrl);
        },
      }
    );
  };

  if (isLoading) {
    return (
      <section className="mx-auto max-w-6xl space-y-6 px-6 py-10" aria-busy="true">
        <div className="sg-neu-card h-36 animate-pulse rounded-3xl" />
        <div className="grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="sg-neu-card-sm h-32 animate-pulse rounded-2xl" />
          ))}
        </div>
        <div className="sg-neu-card h-64 animate-pulse rounded-3xl" />
      </section>
    );
  }

  if (isError || !report) {
    const authDenied = error?.status === 401 || error?.status === 403;
    return (
      <section className="mx-auto max-w-2xl px-6 py-16 text-center">
        <div className="sg-neu-card rounded-3xl p-10">
          <Globe className="mx-auto h-12 w-12 text-amber-600" aria-hidden="true" />
          <h1 className="mt-4 text-2xl font-black text-slate-900">
            {authDenied
              ? 'Báo cáo Chẩn đoán Tên miền Dành cho Quản trị viên'
              : 'Chưa có dữ liệu báo cáo cho đường dẫn này'}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {error?.message ??
              'Chỉ Root Admin / Admin hoặc chủ sở hữu tên miền mới có quyền xem báo cáo chi tiết.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {!user && (
              <Link
                href="/login"
                className="sg-neu-btn-gold inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-extrabold"
              >
                <LogIn className="h-4 w-4" />
                Đăng nhập Quản trị SO GIÁ
              </Link>
            )}
            <Link
              href="/"
              className="sg-neu-btn-soft inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold text-slate-700"
            >
              Quay về Trang chủ
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const allFindings = report.findings ?? [];
  const findingsTotalPages = Math.max(1, Math.ceil(allFindings.length / findingsLimit));
  const safeFindingsPage = Math.min(findingsPage, findingsTotalPages);
  const visibleFindings = allFindings.slice(
    (safeFindingsPage - 1) * findingsLimit,
    safeFindingsPage * findingsLimit
  );

  const allPages = report.crawledPages ?? [];
  const pagesTotalPages = Math.max(1, Math.ceil(allPages.length / pagesLimit));
  const safePagesPage = Math.min(pagesPage, pagesTotalPages);
  const visiblePages = allPages.slice(
    (safePagesPage - 1) * pagesLimit,
    safePagesPage * pagesLimit
  );

  const riskBadgeClass =
    report.overallRiskLevel === 'CRITICAL' || report.overallRiskLevel === 'HIGH'
      ? 'text-red-700'
      : report.overallRiskLevel === 'MEDIUM'
        ? 'text-amber-800'
        : 'text-emerald-700';

  return (
    <article className="mx-auto max-w-6xl space-y-8 px-6 py-10">
      {/* Glossy Executive Header */}
      <header className="sg-neu-card rounded-3xl p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="sg-neu-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-emerald-700">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                SO GIÁ Passive EASM Audit
              </span>
              <span className={`sg-neu-pill rounded-full px-3 py-1 text-xs font-extrabold ${riskBadgeClass}`}>
                Rủi ro tổng thể: {report.overallRiskLevel}
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Báo cáo Sức khỏe Số &amp; Rủi ro: {report.domain}
            </h1>
            <p className="max-w-3xl text-sm text-slate-600">{report.executiveSummary}</p>
          </div>

          {isAdmin && (
            <div className="flex shrink-0 flex-col gap-2">
              <button
                type="button"
                onClick={handleOpenSandbox}
                disabled={sandboxMutation.isPending}
                className="sg-neu-btn-gold inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold transition disabled:opacity-60"
              >
                {sandboxMutation.isPending ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
                Tạo &amp; Mở Link Sandbox Khách Hàng
              </button>
              <span className="text-center text-xs font-medium text-slate-500">
                Sandbox cô lập • Khóa thanh toán • Giữ 100% URL cũ
              </span>
            </div>
          )}
        </div>
      </header>

      {/* 3-Pillar Score Cards */}
      <section aria-label="Điểm số ba trụ cột" className="grid gap-6 md:grid-cols-3">
        <ScoreCard
          label="An ninh Bề mặt (Security)"
          score={report.securityScore}
          hint="SSL/TLS, Headers, Virtual Patching"
        />
        <ScoreCard
          label="Trải nghiệm & Chuyển đổi (UI/UX)"
          score={report.uxScore}
          hint={`Mobile Readiness: ${report.uiAuditReport?.mobileReadinessScore ?? '--'}/100`}
        />
        <ScoreCard
          label="Sức khỏe Technical SEO"
          score={report.seoScore}
          hint={`LCP Baseline: ${report.cwvBaseline.lcpMs ?? '--'} ms`}
        />
      </section>

      {/* Security Findings & Virtual Patching Table */}
      <section className="sg-neu-card rounded-3xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <ShieldAlert className="h-5 w-5 text-amber-600" aria-hidden="true" />
            Phát hiện Bề mặt &amp; Vá Ảo qua Reverse Proxy ({allFindings.length})
          </h2>
        </div>

        {allFindings.length === 0 ? (
          <div className="sg-neu-inset flex items-center gap-3 rounded-2xl p-4 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            Không phát hiện lỗ hổng cấu hình bề mặt nghiêm trọng trong lần thu thập này.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-300/60 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-4">Mức độ</th>
                    <th className="py-3 pr-4">Hạng mục</th>
                    <th className="py-3 pr-4">Tác động Kinh doanh</th>
                    <th className="py-3">Xử lý tại Edge Proxy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70">
                  {visibleFindings.map((finding) => (
                    <tr key={finding.id} className="align-top">
                      <td className="py-3.5 pr-4">
                        <span
                          className={`sg-neu-pill inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-xs font-extrabold ${
                            finding.severity === 'CRITICAL' || finding.severity === 'HIGH'
                              ? 'text-red-600'
                              : 'text-amber-700'
                          }`}
                        >
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          {finding.severity}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="font-bold text-slate-900">{finding.title}</div>
                        <code className="mt-1 block text-xs text-slate-500">
                          {finding.evidenceSnippet}
                        </code>
                      </td>
                      <td className="py-3.5 pr-4 text-slate-600">{finding.businessImpact}</td>
                      <td className="py-3.5">
                        {finding.virtualPatchAvailable ? (
                          <span className="sg-neu-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold text-emerald-700">
                            <Sparkles className="h-3.5 w-3.5" />
                            Vá ảo tức thì (0s Downtime)
                          </span>
                        ) : (
                          <span className="text-xs text-slate-500">{finding.remediationSummary}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <PaginationControls
              page={safeFindingsPage}
              limit={findingsLimit}
              totalItems={allFindings.length}
              totalPages={findingsTotalPages}
              onPageChange={setFindingsPage}
              onLimitChange={(next) => {
                setFindingsLimit(next);
                setFindingsPage(1);
              }}
            />
          </>
        )}
      </section>

      {/* Page-by-Page Deep Crawl Normalization Matrix */}
      <section className="sg-neu-card rounded-3xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <FileSearch className="h-5 w-5 text-amber-600" aria-hidden="true" />
              Chuẩn hóa Hiện trạng Từng Trang ({allPages.length} trang đã quét)
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Quét sâu từng URL nội bộ để bóc tách Title, H1, Canonical, Viewport di động và tốc độ TTFB.
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              disabled={deepScanMutation.isPending}
              onClick={() =>
                deepScanMutation.mutate(
                  { auditId: report.auditId, maxPages: 8 },
                  { onSuccess: () => void refetch() }
                )
              }
              className="sg-neu-btn-gold inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold disabled:opacity-60"
            >
              {deepScanMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang quét sâu nhiều trang...
                </>
              ) : (
                <>
                  <Radar className="h-4 w-4" />
                  Quét Sâu Thêm Trang Con
                </>
              )}
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-300/60 text-xs uppercase text-slate-500">
                <th className="py-3 pr-4">Đường dẫn (Path)</th>
                <th className="py-3 pr-4">Loại / HTTP</th>
                <th className="py-3 pr-4">TTFB &amp; Mobile</th>
                <th className="py-3 pr-4">UX / SEO</th>
                <th className="py-3">Lỗi phát hiện trên trang</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {visiblePages.map((p) => (
                <tr key={p.id} className="align-top">
                  <td className="py-3 pr-4">
                    <div className="font-mono text-xs font-bold text-slate-900">{p.path}</div>
                    <div className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                      {p.title || '(Chưa có thẻ Title)'}
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    <span className="sg-neu-pill rounded-lg px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                      {p.pageType}
                    </span>
                    <div className="mt-1 text-xs text-slate-500">HTTP {p.httpStatus}</div>
                  </td>
                  <td className="py-3 pr-4">
                    <div className="font-bold">{p.ttfbMs} ms</div>
                    <div className={`text-xs ${p.hasViewport ? 'text-emerald-700' : 'text-red-600'}`}>
                      {p.hasViewport ? 'Viewport OK' : 'Thiếu Viewport'}
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    <div className="text-xs font-extrabold">
                      UX: {p.uxScore} • SEO: {p.seoScore}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {p.imgTotal} ảnh ({p.imgMissingAlt} thiếu alt)
                    </div>
                  </td>
                  <td className="py-3">
                    {Array.isArray(p.issues) && p.issues.length > 0 ? (
                      <ul className="list-disc space-y-0.5 pl-4 text-xs text-amber-800">
                        {p.issues.slice(0, 3).map((iss, idx) => (
                          <li key={idx}>{iss}</li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-xs font-bold text-emerald-700">Chuẩn hóa tốt</span>
                    )}
                  </td>
                </tr>
              ))}
              {allPages.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-xs text-slate-500">
                    Bấm nút &ldquo;Quét Sâu Thêm Trang Con&rdquo; để bóc tách và chuẩn hóa hiện trạng từng URL.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {allPages.length > 0 && (
          <PaginationControls
            page={safePagesPage}
            limit={pagesLimit}
            totalItems={allPages.length}
            totalPages={pagesTotalPages}
            onPageChange={setPagesPage}
            onLimitChange={(next) => {
              setPagesLimit(next);
              setPagesPage(1);
            }}
          />
        )}
      </section>

      {isAdmin && (
        <section className="sg-neu-card rounded-3xl p-6">
          <h2 className="text-base font-extrabold text-slate-900">
            Kiểm tra thêm tên miền khách hàng khác
          </h2>
          <form onSubmit={handleDomainSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="Nhập tên miền (ví dụ: benhvienxyz.vn)"
              aria-label="Tên miền website cần kiểm tra"
              className="sg-neu-inset flex-1 rounded-2xl px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={scanMutation.isPending}
              className="sg-neu-btn-gold rounded-2xl px-5 py-3 text-sm font-extrabold disabled:opacity-60"
            >
              {scanMutation.isPending ? 'Đang khởi tạo...' : 'Quét thụ động ngay'}
            </button>
          </form>
          {validationError && (
            <p role="alert" className="mt-2 text-sm font-bold text-red-600">
              {validationError}
            </p>
          )}
          {scanSuccessMsg && (
            <p role="status" className="mt-2 text-sm font-bold text-emerald-700">
              {scanSuccessMsg}
            </p>
          )}
        </section>
      )}
    </article>
  );
}

function ScoreCard({ label, score, hint }: { label: string; score: number; hint: string }) {
  const barColor =
    score >= 80 ? 'bg-emerald-500' : score >= 50 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className="sg-neu-card-sm rounded-3xl p-6">
      <div className="text-sm font-bold text-slate-600">{label}</div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-3xl font-black text-slate-900">{score}</span>
        <span className="text-sm text-slate-400">/ 100</span>
      </div>
      <div className="sg-neu-inset mt-3 h-2.5 w-full overflow-hidden rounded-full p-0.5">
        <div
          className={`h-full rounded-full ${barColor}`}
          style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
        />
      </div>
      <p className="mt-3 text-xs font-medium text-slate-500">{hint}</p>
    </div>
  );
}
