'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, FileBarChart2, Globe, Loader2, ShieldCheck } from 'lucide-react';
import SiteHeader from '../../components/SiteHeader';
import { useReportsList } from '../../hooks/useReportAndSandbox';

export default function ReportsHubPage() {
  const { data, isLoading, isError, error } = useReportsList();
  const [riskFilter, setRiskFilter] = useState<'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>('ALL');

  const items = (data?.items ?? []).filter((item) =>
    riskFilter === 'ALL' ? true : item.overallRiskLevel === riskFilter
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <SiteHeader />

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#0A1628] p-7 text-white">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10B981]">
              <ShieldCheck className="h-4 w-4" />
              Passive EASM Repository (&ldquo;Ao cá Tình báo Bề mặt&rdquo;)
            </span>
            <h1 className="mt-1 text-2xl font-extrabold">Kho Báo cáo Sức khỏe Số Doanh nghiệp</h1>
            <p className="mt-1 text-sm text-slate-300">
              Tổng hợp kết quả chẩn đoán Security, UI/UX và Technical SEO được lưu trữ trực tiếp trên Supabase.
            </p>
          </div>
          <Link
            href="/"
            className="rounded-xl bg-[#10B981] px-4 py-2.5 text-sm font-bold text-[#0A1628] hover:bg-emerald-400"
          >
            + Quét Tên miền Mới
          </Link>
        </header>

        {/* Risk Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {(['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setRiskFilter(level)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                riskFilter === level
                  ? 'bg-[#0A1628] text-white'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {level === 'ALL' ? 'Tất cả mức rủi ro' : level}
            </button>
          ))}
        </div>

        {isLoading && (
          <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-[#10B981]" />
            Đang tải danh sách báo cáo từ Supabase...
          </div>
        )}

        {isError && (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error?.message}
          </div>
        )}

        {!isLoading && !isError && items.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <Globe className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-lg font-bold text-[#0A1628]">Chưa có báo cáo nào phù hợp</h2>
            <p className="mt-1 text-sm text-slate-600">
              Hãy quay lại trang chủ và nhập một tên miền (vd: guland.vn) để hệ thống phân tích và lưu báo cáo.
            </p>
          </div>
        )}

        {!isLoading && items.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((item) => (
              <article
                key={item.auditId}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-[#0A1628]">{item.domain}</h2>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        item.overallRiskLevel === 'CRITICAL' || item.overallRiskLevel === 'HIGH'
                          ? 'bg-red-100 text-red-700'
                          : item.overallRiskLevel === 'MEDIUM'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {item.overallRiskLevel}
                    </span>
                  </div>

                  <div className="mt-1 text-xs text-slate-500">
                    Ngành: {item.industryVertical} • Trạng thái: {item.domainStatus} • {item.findingsCount} phát hiện
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-slate-50 p-2.5">
                      <div className="text-[11px] text-slate-500">Security</div>
                      <div className="text-base font-extrabold text-[#0A1628]">{item.securityScore}</div>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-2.5">
                      <div className="text-[11px] text-slate-500">UI/UX</div>
                      <div className="text-base font-extrabold text-[#0A1628]">{item.uxScore}</div>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-2.5">
                      <div className="text-[11px] text-slate-500">SEO</div>
                      <div className="text-base font-extrabold text-[#0A1628]">{item.seoScore}</div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-xs text-slate-400">
                    {new Date(item.createdAt).toLocaleString('vi-VN')}
                  </span>
                  <Link
                    href={`/bao-cao/${item.publicSlug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A1628] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E3A5F]"
                  >
                    <FileBarChart2 className="h-3.5 w-3.5 text-[#10B981]" />
                    Xem Chi tiết &amp; Sandbox
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
