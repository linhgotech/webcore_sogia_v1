'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileSearch,
  Globe,
  Loader2,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { DigitalHealthReportDto } from '../lib/api-client';
import {
  useCreatePreviewSandbox,
  useDeepScanAudit,
  useDigitalHealthReport,
  useInitiateDomainScan,
} from '../hooks/useReportAndSandbox';

interface Props {
  slug: string;
  initialData?: DigitalHealthReportDto;
}

const DOMAIN_VALIDATION_REGEX =
  /^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;

export default function DigitalHealthReportClient({ slug, initialData }: Props) {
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
        onError: (apiErr) => {
          setValidationError(apiErr.message);
        },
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

  // State 1: Loading Skeleton (prevents CLS)
  if (isLoading) {
    return (
      <section className="mx-auto max-w-6xl space-y-6 px-6 py-10" aria-busy="true">
        <div className="h-36 animate-pulse rounded-2xl bg-slate-200" />
        <div className="grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl bg-slate-200" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      </section>
    );
  }

  // State 2: Empty / Not Found State
  if (isError || !report) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 shadow-sm">
          <Globe className="mx-auto h-12 w-12 text-[#1E3A5F]" aria-hidden="true" />
          <h1 className="mt-4 text-2xl font-bold text-[#0A1628]">
            Chưa có dữ liệu báo cáo cho đường dẫn này
          </h1>
          <p className="mt-2 text-slate-600">
            {error?.message ??
              'Hãy nhập tên miền website doanh nghiệp để AI thực hiện thu thập thụ động (Passive EASM) và tạo Bản xem trước.'}
          </p>
          <form onSubmit={handleDomainSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="Ví dụ: doanhnghiep.vn"
              aria-label="Tên miền cần kiểm tra"
              className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm focus:border-[#10B981] focus:outline-none"
            />
            <button
              type="submit"
              disabled={scanMutation.isPending}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0A1628] px-6 py-3 text-sm font-semibold text-white hover:bg-[#112240] disabled:opacity-60"
            >
              {scanMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Chẩn đoán miễn phí
            </button>
          </form>
          {validationError && (
            <p role="alert" className="mt-3 text-left text-sm text-[#EF4444]">
              {validationError}
            </p>
          )}
          {scanSuccessMsg && (
            <p role="status" className="mt-3 text-left text-sm text-[#059669]">
              {scanSuccessMsg}
            </p>
          )}
        </div>
      </section>
    );
  }

  const riskBadgeClass =
    report.overallRiskLevel === 'CRITICAL' || report.overallRiskLevel === 'HIGH'
      ? 'bg-red-500/15 text-red-400 border-red-500/30'
      : report.overallRiskLevel === 'MEDIUM'
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
        : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';

  // State 4: Success State
  return (
    <article className="mx-auto max-w-6xl space-y-8 px-6 py-10">
      {/* Executive Header */}
      <header className="rounded-2xl bg-[#0A1628] p-8 text-white shadow-lg">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-[#10B981]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Passive EASM Audit (Không xâm nhập hệ thống)
              </span>
              <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${riskBadgeClass}`}>
                Rủi ro tổng thể: {report.overallRiskLevel}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Báo cáo Sức khỏe Số &amp; Rủi ro Giao dịch: {report.domain}
            </h1>
            <p className="max-w-3xl text-sm text-slate-300">{report.executiveSummary}</p>
          </div>

          <div className="flex shrink-0 flex-col gap-3">
            <button
              type="button"
              onClick={handleOpenSandbox}
              disabled={sandboxMutation.isPending}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#10B981] px-6 py-3.5 text-sm font-bold text-[#0A1628] shadow-md transition hover:bg-emerald-400 disabled:opacity-60"
            >
              {sandboxMutation.isPending ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Eye className="h-5 w-5" />
              )}
              Mở Bản Xem Trước Giao Diện Mới + WAF
            </button>
            <span className="text-center text-xs text-slate-400">
              Sandbox cô lập • Khóa thanh toán • Giữ 100% URL cũ
            </span>
          </div>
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
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#0A1628]">
            <ShieldAlert className="h-5 w-5 text-[#F59E0B]" aria-hidden="true" />
            Phát hiện Bề mặt &amp; Khả năng Vá Ảo qua Reverse Proxy ({report.findings.length})
          </h2>
        </div>

        {report.findings.length === 0 ? (
          <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            Không phát hiện lỗ hổng cấu hình bề mặt nghiêm trọng trong lần thu thập này.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-3 pr-4">Mức độ</th>
                  <th className="py-3 pr-4">Hạng mục</th>
                  <th className="py-3 pr-4">Tác động Kinh doanh</th>
                  <th className="py-3">Xử lý tại Edge Proxy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.findings.map((finding) => (
                  <tr key={finding.id} className="align-top">
                    <td className="py-3.5 pr-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${
                          finding.severity === 'CRITICAL' || finding.severity === 'HIGH'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        {finding.severity}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4">
                      <div className="font-semibold text-[#0F172A]">{finding.title}</div>
                      <code className="mt-1 block text-xs text-slate-500">
                        {finding.evidenceSnippet}
                      </code>
                    </td>
                    <td className="py-3.5 pr-4 text-slate-600">{finding.businessImpact}</td>
                    <td className="py-3.5">
                      {finding.virtualPatchAvailable ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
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
        )}
      </section>

      {/* Page-by-Page Deep Crawl Normalization Matrix (sg_crawled_pages) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-[#0A1628]">
              <FileSearch className="h-5 w-5 text-[#10B981]" aria-hidden="true" />
              Chuẩn hóa Hiện trạng Từng Trang ({report.crawledPages?.length ?? 0} trang đã quét)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Quét sâu từng URL nội bộ để bóc tách Title, H1, Canonical, Viewport di động, tốc độ TTFB và lỗi thực tế trên từng page.
            </p>
          </div>
          <button
            type="button"
            disabled={deepScanMutation.isPending}
            onClick={() =>
              deepScanMutation.mutate(
                { auditId: report.auditId, maxPages: 8 },
                { onSuccess: () => void refetch() }
              )
            }
            className="inline-flex items-center gap-2 rounded-xl bg-[#0A1628] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1E3A5F] disabled:opacity-60"
          >
            {deepScanMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-[#10B981]" />
                Đang quét sâu nhiều trang...
              </>
            ) : (
              <>
                <Radar className="h-4 w-4 text-[#10B981]" />
                Quét Sâu Thêm Trang Con
              </>
            )}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-3 pr-4">Đường dẫn (Path)</th>
                <th className="py-3 pr-4">Loại / HTTP</th>
                <th className="py-3 pr-4">TTFB &amp; Mobile</th>
                <th className="py-3 pr-4">UX / SEO</th>
                <th className="py-3">Lỗi phát hiện trên trang</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(report.crawledPages ?? []).map((p) => (
                <tr key={p.id} className="align-top">
                  <td className="py-3 pr-4">
                    <div className="font-mono text-xs font-bold text-[#0A1628]">{p.path}</div>
                    <div className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                      {p.title || '(Chưa có thẻ Title)'}
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                      {p.pageType}
                    </span>
                    <div className="mt-1 text-xs text-slate-500">HTTP {p.httpStatus}</div>
                  </td>
                  <td className="py-3 pr-4">
                    <div className="font-semibold">{p.ttfbMs} ms</div>
                    <div className={`text-xs ${p.hasViewport ? 'text-emerald-700' : 'text-red-600'}`}>
                      {p.hasViewport ? 'Viewport OK' : 'Thiếu Viewport'}
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    <div className="text-xs font-bold">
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
                      <span className="text-xs font-semibold text-emerald-700">Chuẩn hóa tốt</span>
                    )}
                  </td>
                </tr>
              ))}
              {(!report.crawledPages || report.crawledPages.length === 0) && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-xs text-slate-500">
                    Bấm nút &ldquo;Quét Sâu Thêm Trang Con&rdquo; để bóc tách và chuẩn hóa hiện trạng từng URL của website này.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Quick Scan Another Domain (with State 3 Validation Error & State 4 Success) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-[#0A1628]">
          Kiểm tra thêm tên miền khác của doanh nghiệp
        </h2>
        <form onSubmit={handleDomainSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={domainInput}
            onChange={(e) => setDomainInput(e.target.value)}
            placeholder="Nhập tên miền (ví dụ: benhvienxyz.vn)"
            aria-label="Tên miền website cần kiểm tra"
            className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-[#10B981] focus:outline-none"
          />
          <button
            type="submit"
            disabled={scanMutation.isPending}
            className="rounded-xl bg-[#0A1628] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#112240] disabled:opacity-60"
          >
            {scanMutation.isPending ? 'Đang khởi tạo...' : 'Quét thụ động ngay'}
          </button>
        </form>
        {validationError && (
          <p role="alert" className="mt-2 text-sm text-[#EF4444]">
            {validationError}
          </p>
        )}
        {scanSuccessMsg && (
          <p role="status" className="mt-2 text-sm text-[#059669]">
            {scanSuccessMsg}
          </p>
        )}
      </section>
    </article>
  );
}

function ScoreCard({ label, score, hint }: { label: string; score: number; hint: string }) {
  const barColor =
    score >= 80 ? 'bg-[#10B981]' : score >= 50 ? 'bg-[#F59E0B]' : 'bg-[#EF4444]';
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="text-sm font-medium text-slate-600">{label}</div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-3xl font-extrabold text-[#0A1628]">{score}</span>
        <span className="text-sm text-slate-400">/ 100</span>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full ${barColor}`} style={{ width: `${Math.min(100, Math.max(0, score))}%` }} />
      </div>
      <p className="mt-3 text-xs text-slate-500">{hint}</p>
    </div>
  );
}
