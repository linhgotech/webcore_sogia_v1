'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ExternalLink,
  Fish,
  Loader2,
  Plus,
  Radar,
  Sparkles,
} from 'lucide-react';
import SiteHeader from '../../components/SiteHeader';
import AdminAccessGuard from '../../components/AdminAccessGuard';
import PaginationControls from '../../components/PaginationControls';
import { useAuth } from '../../components/AuthProvider';
import type { AllowedPageSize } from '../../lib/api-client';
import {
  useDeepScanFromFishpond,
  useFishpondList,
  useImportFishpond,
  useSuggestFishpond,
} from '../../hooks/useReportAndSandbox';

type Vertical = 'HEALTHCARE' | 'RETAIL' | 'EDUCATION' | 'CORPORATE' | 'PORTAL';

export default function FishpondWarehousePage() {
  const { isAdmin } = useAuth();
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SUGGESTED' | 'SCANNED_DEEP'>('ALL');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState<AllowedPageSize>(10);
  const [vertical, setVertical] = useState<Vertical>('HEALTHCARE');
  const [bulkText, setBulkText] = useState('');
  const [scanningId, setScanningId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{
    domain: string;
    reportUrl: string;
    previewUrl: string;
    pagesScannedCount: number;
  } | null>(null);

  const { data, isLoading, refetch } = useFishpondList({
    status: statusFilter,
    page,
    limit,
    enabled: isAdmin,
  });
  const suggestMutation = useSuggestFishpond();
  const importMutation = useImportFishpond();
  const deepScanMutation = useDeepScanFromFishpond();

  const handleSuggest = () => {
    suggestMutation.mutate(
      { industryVertical: vertical },
      { onSuccess: () => void refetch() }
    );
  };

  const handleBulkImport = (e: React.FormEvent) => {
    e.preventDefault();
    const domains = bulkText
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (domains.length === 0) return;

    importMutation.mutate(
      { domains, industryVertical: vertical },
      {
        onSuccess: () => {
          setBulkText('');
          void refetch();
        },
      }
    );
  };

  const handleDeepScan = (id: string) => {
    setScanningId(id);
    setActionNotice(null);
    deepScanMutation.mutate(id, {
      onSuccess: (res) => {
        setActionNotice({
          domain: res.domain,
          reportUrl: res.reportUrl,
          previewUrl: res.previewUrl,
          pagesScannedCount: res.pagesScannedCount,
        });
        setScanningId(null);
        void refetch();
      },
      onError: () => setScanningId(null),
    });
  };

  return (
    <div className="sg-neu-page min-h-screen">
      <SiteHeader />

      <AdminAccessGuard>
        <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
          <header className="sg-neu-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-7">
            <div>
              <span className="sg-neu-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-amber-800">
                <Fish className="h-4 w-4 text-amber-600" />
                SO GIÁ Tầng 1 — Kho Ao Cá (sg_prospect_fishpond)
              </span>
              <h1 className="mt-2 text-2xl font-black text-slate-900">
                Kho Ao Cá Website Tiềm Năng &amp; Quét Sâu Theo Ngành
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Hệ thống tự động gợi ý doanh nghiệp theo lĩnh vực để bấm Quét Sâu &amp; Dựng Preview chỉ với 1 click.
              </p>
            </div>
            {data && (
              <div className="flex gap-3 text-center">
                <div className="sg-neu-inset rounded-2xl px-4 py-2.5">
                  <div className="text-xl font-black text-amber-700">{data.summary.total}</div>
                  <div className="text-[11px] font-semibold text-slate-600">Tổng cá trong ao</div>
                </div>
                <div className="sg-neu-inset rounded-2xl px-4 py-2.5">
                  <div className="text-xl font-black text-emerald-700">{data.summary.suggested}</div>
                  <div className="text-[11px] font-semibold text-slate-600">Chờ quét sâu</div>
                </div>
              </div>
            )}
          </header>

          {/* AI Auto-Suggest & Bulk Import Controls */}
          <section className="grid gap-6 lg:grid-cols-2">
            <div className="sg-neu-card rounded-3xl p-6">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                <Sparkles className="h-5 w-5 text-amber-600" />
                AI Tự Động Gợi Ý &amp; Thả Cá Theo Ngành Nghề
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Chọn lĩnh vực mục tiêu, AI rà soát bề mặt công khai và chấm điểm cơ hội chuyển đổi đưa vào kho.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <select
                  value={vertical}
                  onChange={(e) => setVertical(e.target.value as Vertical)}
                  aria-label="Chọn ngành nghề thả cá"
                  className="sg-neu-inset flex-1 cursor-pointer rounded-2xl px-4 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none"
                >
                  <option value="HEALTHCARE">Y tế / Phòng khám / Bệnh viện</option>
                  <option value="RETAIL">Bán lẻ / Chuỗi cửa hàng / Bất động sản</option>
                  <option value="EDUCATION">Giáo dục / Trường học / Trung tâm</option>
                  <option value="CORPORATE">Doanh nghiệp SME / B2B</option>
                  <option value="PORTAL">Cổng thông tin / Báo điện tử</option>
                </select>
                <button
                  type="button"
                  disabled={suggestMutation.isPending}
                  onClick={handleSuggest}
                  className="sg-neu-btn-gold inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-extrabold disabled:opacity-60"
                >
                  {suggestMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Đang dò tìm...
                    </>
                  ) : (
                    <>
                      <Radar className="h-4 w-4" />
                      Gợi ý &amp; Thả vào Ao
                    </>
                  )}
                </button>
              </div>
            </div>

            <form onSubmit={handleBulkImport} className="sg-neu-card rounded-3xl p-6">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                <Plus className="h-5 w-5 text-amber-600" />
                Nhập Hàng Loạt Tên Miền Vào Kho Ao Cá
              </h2>
              <textarea
                rows={2}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder="Nhập mỗi dòng 1 tên miền (vd: victoriavn.com, guland.vn)"
                className="sg-neu-inset mt-3 w-full rounded-2xl p-3 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
              <div className="mt-3 flex justify-end">
                <button
                  type="submit"
                  disabled={importMutation.isPending}
                  className="sg-neu-btn-gold rounded-2xl px-4 py-2 text-xs font-extrabold disabled:opacity-60"
                >
                  {importMutation.isPending ? 'Đang nạp...' : 'Thả Danh Sách Vào Ao'}
                </button>
              </div>
            </form>
          </section>

          {actionNotice && (
            <div
              role="status"
              className="sg-neu-card-sm flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 text-sm text-emerald-900"
            >
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <span>
                  Đã Quét Sâu hoàn tất <strong>{actionNotice.domain}</strong> ({actionNotice.pagesScannedCount} trang con đã chuẩn hóa).
                </span>
              </div>
              <div className="flex gap-2">
                <Link
                  href={actionNotice.reportUrl}
                  className="sg-neu-btn-soft rounded-xl px-4 py-2 text-xs font-bold text-slate-800"
                >
                  Xem Báo Cáo Từng Trang
                </Link>
                <Link
                  href={actionNotice.previewUrl}
                  className="sg-neu-btn-gold rounded-xl px-4 py-2 text-xs font-extrabold"
                >
                  Mở Preview SO GIÁ
                </Link>
              </div>
            </div>
          )}

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-2.5">
            {(['ALL', 'SUGGESTED', 'SCANNED_DEEP'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  statusFilter === st ? 'sg-neu-btn-gold' : 'sg-neu-btn-soft text-slate-700'
                }`}
              >
                {st === 'ALL'
                  ? 'Tất cả trong Ao'
                  : st === 'SUGGESTED'
                    ? 'Đang gợi ý (Chưa quét sâu)'
                    : 'Đã quét sâu & Có Preview'}
              </button>
            ))}
          </div>

          {/* Fishpond List Table */}
          <section className="sg-neu-card rounded-3xl p-6">
            {isLoading ? (
              <div className="flex items-center gap-2 py-8 text-sm text-slate-600">
                <Loader2 className="h-5 w-5 animate-spin text-amber-600" />
                Đang tải dữ liệu Kho Ao Cá...
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-300/60 text-xs uppercase text-slate-500">
                        <th className="py-3 pr-4">Tên miền &amp; Ngành</th>
                        <th className="py-3 pr-4">Nguồn Gợi Ý</th>
                        <th className="py-3 pr-4">Tín hiệu Kỹ thuật</th>
                        <th className="py-3 pr-4">Điểm Cơ hội</th>
                        <th className="py-3">Hành động</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70">
                      {(data?.items ?? []).map((item) => (
                        <tr key={item.id} className="align-top">
                          <td className="py-3.5 pr-4">
                            <div className="font-extrabold text-slate-900">{item.domain}</div>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {item.industryVertical}
                            </span>
                          </td>
                          <td className="py-3.5 pr-4">
                            <span className="sg-neu-pill rounded-lg px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                              {item.discoverySource}
                            </span>
                            {item.discoveredFromDomain && (
                              <div className="mt-1 text-[11px] text-slate-500">
                                Từ: {item.discoveredFromDomain}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 pr-4 text-xs text-slate-600">
                            <div className="font-semibold text-slate-800">
                              {item.detectedSignals?.titleHint ?? item.domain}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-500">
                              {item.detectedSignals?.reason}
                              {item.detectedSignals?.serverHint
                                ? ` • Tech: ${item.detectedSignals.serverHint}`
                                : ''}
                            </div>
                          </td>
                          <td className="py-3.5 pr-4">
                            <span className="sg-neu-pill rounded-full px-3 py-0.5 text-xs font-black text-amber-800">
                              {item.opportunityScore} / 100
                            </span>
                          </td>
                          <td className="py-3.5">
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={scanningId === item.id}
                                onClick={() => handleDeepScan(item.id)}
                                className="sg-neu-btn-gold inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold disabled:opacity-60"
                              >
                                {scanningId === item.id ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    Đang quét sâu...
                                  </>
                                ) : (
                                  <>
                                    <Radar className="h-3.5 w-3.5" />
                                    Quét Sâu &amp; Preview
                                  </>
                                )}
                              </button>

                              {item.auditSlug && (
                                <Link
                                  href={`/bao-cao/${item.auditSlug}`}
                                  className="sg-neu-btn-soft inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-emerald-700"
                                >
                                  Báo cáo <ExternalLink className="h-3 w-3" />
                                </Link>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {(data?.items ?? []).length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                            Kho Ao Cá đang trống. Bấm &ldquo;Gợi ý &amp; Thả vào Ao&rdquo; ở trên để AI tự động tìm và chấm điểm các website theo ngành!
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {data && (
                  <PaginationControls
                    page={data.pagination.page}
                    limit={data.pagination.limit}
                    totalItems={data.pagination.totalItems}
                    totalPages={data.pagination.totalPages}
                    onPageChange={setPage}
                    onLimitChange={(next) => {
                      setLimit(next);
                      setPage(1);
                    }}
                  />
                )}
              </>
            )}
          </section>
        </main>
      </AdminAccessGuard>
    </div>
  );
}
