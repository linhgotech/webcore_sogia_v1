'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, FileBarChart2, Globe, Loader2, ShieldCheck } from 'lucide-react';
import SiteHeader from '../../components/SiteHeader';
import AdminAccessGuard from '../../components/AdminAccessGuard';
import PaginationControls from '../../components/PaginationControls';
import { useAuth } from '../../components/AuthProvider';
import type { AllowedPageSize } from '../../lib/api-client';
import { useReportsList } from '../../hooks/useReportAndSandbox';

export default function ReportsHubPage() {
  const { isAdmin } = useAuth();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState<AllowedPageSize>(10);
  const [riskFilter, setRiskFilter] = useState<'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>('ALL');

  const { data, isLoading, isError, error } = useReportsList({
    page,
    limit,
    riskLevel: riskFilter,
    enabled: isAdmin,
  });

  const items = data?.items ?? [];

  return (
    <div className="sg-neu-page min-h-screen">
      <SiteHeader />

      <AdminAccessGuard>
        <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
          <header className="sg-neu-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-7">
            <div>
              <span className="sg-neu-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-amber-800">
                <ShieldCheck className="h-4 w-4 text-amber-600" />
                SO GIÁ Repository (&ldquo;Ao cá Tình báo Bề mặt&rdquo;)
              </span>
              <h1 className="mt-2 text-2xl font-black text-slate-900">
                Kho Báo cáo Sức khỏe Số Doanh nghiệp
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Tổng hợp kết quả chẩn đoán Security, UI/UX và Technical SEO được lưu trữ trực tiếp trên Supabase.
              </p>
            </div>
            <Link
              href="/"
              className="sg-neu-btn-gold rounded-2xl px-5 py-3 text-sm font-extrabold"
            >
              + Quét Tên miền Mới
            </Link>
          </header>

          {/* Risk Filter Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            {(['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => {
                  setRiskFilter(level);
                  setPage(1);
                }}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  riskFilter === level ? 'sg-neu-btn-gold' : 'sg-neu-btn-soft text-slate-700'
                }`}
              >
                {level === 'ALL' ? 'Tất cả mức rủi ro' : level}
              </button>
            ))}
          </div>

          {isLoading && (
            <div className="sg-neu-card flex items-center gap-2 rounded-3xl p-8 text-sm text-slate-600">
              <Loader2 className="h-5 w-5 animate-spin text-amber-600" />
              Đang tải danh sách báo cáo từ Supabase...
            </div>
          )}

          {isError && (
            <div role="alert" className="sg-neu-card rounded-3xl p-6 text-sm font-bold text-red-700">
              {error?.message}
            </div>
          )}

          {!isLoading && !isError && items.length === 0 && (
            <div className="sg-neu-card rounded-3xl p-10 text-center">
              <Globe className="mx-auto h-10 w-10 text-amber-600" />
              <h2 className="mt-3 text-lg font-extrabold text-slate-900">
                Chưa có báo cáo nào phù hợp
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Hãy quay lại trang chủ và nhập một tên miền (vd: guland.vn) để hệ thống phân tích và lưu báo cáo.
              </p>
            </div>
          )}

          {!isLoading && items.length > 0 && (
            <>
              <div className="grid gap-5 md:grid-cols-2">
                {items.map((item) => (
                  <article
                    key={item.auditId}
                    className="sg-neu-card flex flex-col justify-between rounded-3xl p-6"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-lg font-extrabold text-slate-900">{item.domain}</h2>
                        <span
                          className={`sg-neu-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold ${
                            item.overallRiskLevel === 'CRITICAL' || item.overallRiskLevel === 'HIGH'
                              ? 'text-red-600'
                              : item.overallRiskLevel === 'MEDIUM'
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {item.overallRiskLevel}
                        </span>
                      </div>

                      <div className="mt-1 text-xs font-medium text-slate-500">
                        Ngành: {item.industryVertical} • Trạng thái: {item.domainStatus} •{' '}
                        {item.findingsCount} phát hiện
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                        <div className="sg-neu-inset rounded-2xl p-2.5">
                          <div className="text-[11px] font-semibold text-slate-500">Security</div>
                          <div className="text-base font-black text-slate-900">
                            {item.securityScore}
                          </div>
                        </div>
                        <div className="sg-neu-inset rounded-2xl p-2.5">
                          <div className="text-[11px] font-semibold text-slate-500">UI/UX</div>
                          <div className="text-base font-black text-slate-900">{item.uxScore}</div>
                        </div>
                        <div className="sg-neu-inset rounded-2xl p-2.5">
                          <div className="text-[11px] font-semibold text-slate-500">SEO</div>
                          <div className="text-base font-black text-slate-900">{item.seoScore}</div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-white/70 pt-4">
                      <span className="text-xs text-slate-500">
                        {new Date(item.createdAt).toLocaleString('vi-VN')}
                      </span>
                      <Link
                        href={`/bao-cao/${item.publicSlug}`}
                        className="sg-neu-btn-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
                      >
                        <FileBarChart2 className="h-3.5 w-3.5" />
                        Xem Chi tiết &amp; Sandbox
                      </Link>
                    </div>
                  </article>
                ))}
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
        </main>
      </AdminAccessGuard>
    </div>
  );
}
