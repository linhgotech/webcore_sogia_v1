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
import {
  useDeepScanFromFishpond,
  useFishpondList,
  useImportFishpond,
  useSuggestFishpond,
} from '../../hooks/useReportAndSandbox';

type Vertical = 'HEALTHCARE' | 'RETAIL' | 'EDUCATION' | 'CORPORATE' | 'PORTAL';

export default function FishpondWarehousePage() {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SUGGESTED' | 'SCANNED_DEEP'>('ALL');
  const [vertical, setVertical] = useState<Vertical>('HEALTHCARE');
  const [bulkText, setBulkText] = useState('');
  const [scanningId, setScanningId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{
    domain: string;
    reportUrl: string;
    previewUrl: string;
    pagesScannedCount: number;
  } | null>(null);

  const { data, isLoading, refetch } = useFishpondList(statusFilter);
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
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <SiteHeader />

      <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#0A1628] p-7 text-white">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10B981]">
              <Fish className="h-4 w-4" />
              Tầng 1 — Tự động Khám phá &amp; Kho Ao Cá (sg_prospect_fishpond)
            </span>
            <h1 className="mt-1 text-2xl font-extrabold">
              Kho Ao Cá Website Tiềm Năng &amp; Quét Sâu Theo Ngành
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Hệ thống tự động thu thập tên miền liên kết khi quét + AI gợi ý doanh nghiệp theo lĩnh vực để bạn bấm Quét Sâu &amp; Dựng Preview chỉ với 1 click.
            </p>
          </div>
          {data && (
            <div className="flex gap-3 text-center">
              <div className="rounded-xl bg-[#112240] px-4 py-2.5">
                <div className="text-xl font-extrabold text-[#10B981]">{data.summary.total}</div>
                <div className="text-[11px] text-slate-300">Tổng cá trong ao</div>
              </div>
              <div className="rounded-xl bg-[#112240] px-4 py-2.5">
                <div className="text-xl font-extrabold text-amber-400">{data.summary.suggested}</div>
                <div className="text-[11px] text-slate-300">Chờ quét sâu</div>
              </div>
            </div>
          )}
        </header>

        {/* AI Auto-Suggest & Bulk Import Controls */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0A1628]">
              <Sparkles className="h-5 w-5 text-[#10B981]" />
              AI Tự Động Gợi Ý &amp; Thả Cá Theo Ngành Nghề
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Chọn lĩnh vực mục tiêu, AI sẽ rà soát nhanh bề mặt công khai (DNS, Header, WordPress/Tech cũ) và chấm điểm cơ hội chuyển đổi đưa vào kho.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <select
                value={vertical}
                onChange={(e) => setVertical(e.target.value as Vertical)}
                aria-label="Chọn ngành nghề thả cá"
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#10B981] focus:outline-none"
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
                className="inline-flex items-center gap-2 rounded-xl bg-[#10B981] px-5 py-2.5 text-sm font-bold text-[#0A1628] hover:bg-emerald-400 disabled:opacity-60"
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

          <form
            onSubmit={handleBulkImport}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0A1628]">
              <Plus className="h-5 w-5 text-[#0A1628]" />
              Nhập Hàng Loạt Tên Miền Vào Kho Ao Cá
            </h2>
            <textarea
              rows={2}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder="Nhập mỗi dòng 1 tên miền (vd: victoriavn.com, guland.vn)"
              className="mt-3 w-full rounded-xl border border-slate-300 p-3 text-xs focus:border-[#10B981] focus:outline-none"
            />
            <div className="mt-3 flex justify-end">
              <button
                type="submit"
                disabled={importMutation.isPending}
                className="rounded-xl bg-[#0A1628] px-4 py-2 text-xs font-bold text-white hover:bg-[#1E3A5F] disabled:opacity-60"
              >
                {importMutation.isPending ? 'Đang nạp...' : 'Thả Danh Sách Vào Ao'}
              </button>
            </div>
          </form>
        </section>

        {actionNotice && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-300 bg-emerald-50 p-5 text-sm text-emerald-900"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <span>
                Đã Quét Sâu hoàn tất <strong>{actionNotice.domain}</strong> ({actionNotice.pagesScannedCount} trang con đã chuẩn hóa).
              </span>
            </div>
            <div className="flex gap-2">
              <Link
                href={actionNotice.reportUrl}
                className="rounded-lg bg-white px-3.5 py-2 text-xs font-bold text-[#0A1628] shadow-sm"
              >
                Xem Báo Cáo Từng Trang
              </Link>
              <Link
                href={actionNotice.previewUrl}
                className="rounded-lg bg-[#10B981] px-3.5 py-2 text-xs font-bold text-[#0A1628]"
              >
                Mở Preview Cao Cấp
              </Link>
            </div>
          </div>
        )}

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {(['ALL', 'SUGGESTED', 'SCANNED_DEEP'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                statusFilter === st
                  ? 'bg-[#0A1628] text-white'
                  : 'border border-slate-300 bg-white text-slate-700'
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
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          {isLoading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-slate-600">
              <Loader2 className="h-5 w-5 animate-spin text-[#10B981]" />
              Đang tải dữ liệu Kho Ao Cá...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-4">Tên miền &amp; Ngành</th>
                    <th className="py-3 pr-4">Nguồn Gợi Ý</th>
                    <th className="py-3 pr-4">Tín hiệu Kỹ thuật</th>
                    <th className="py-3 pr-4">Điểm Cơ hội</th>
                    <th className="py-3">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data?.items ?? []).map((item) => (
                    <tr key={item.id} className="align-top">
                      <td className="py-3.5 pr-4">
                        <div className="font-bold text-[#0A1628]">{item.domain}</div>
                        <span className="text-[11px] text-slate-500">{item.industryVertical}</span>
                      </td>
                      <td className="py-3.5 pr-4">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold">
                          {item.discoverySource}
                        </span>
                        {item.discoveredFromDomain && (
                          <div className="mt-1 text-[11px] text-slate-500">
                            Từ: {item.discoveredFromDomain}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-600">
                        <div>{item.detectedSignals?.titleHint ?? item.domain}</div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {item.detectedSignals?.reason}
                          {item.detectedSignals?.serverHint
                            ? ` • Tech: ${item.detectedSignals.serverHint}`
                            : ''}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4">
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-800">
                          {item.opportunityScore} / 100
                        </span>
                      </td>
                      <td className="py-3.5">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={scanningId === item.id}
                            onClick={() => handleDeepScan(item.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A1628] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E3A5F] disabled:opacity-60"
                          >
                            {scanningId === item.id ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#10B981]" />
                                Đang quét sâu...
                              </>
                            ) : (
                              <>
                                <Radar className="h-3.5 w-3.5 text-[#10B981]" />
                                Quét Sâu &amp; Dựng Preview
                              </>
                            )}
                          </button>

                          {item.auditSlug && (
                            <Link
                              href={`/bao-cao/${item.auditSlug}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"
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
          )}
        </section>
      </main>
    </div>
  );
}
