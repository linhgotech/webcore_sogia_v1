'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ExternalLink,
  Flame,
  Loader2,
  Power,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import SiteHeader from '../../components/SiteHeader';
import AdminAccessGuard from '../../components/AdminAccessGuard';
import PaginationControls from '../../components/PaginationControls';
import { useAuth } from '../../components/AuthProvider';
import type { AllowedPageSize } from '../../lib/api-client';
import { useActivateEdgeProxy, useDashboardOverview } from '../../hooks/useReportAndSandbox';

const API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1'
).replace(/\/api\/v1$/, '');

export default function CommandCenterPage() {
  const { isAdmin } = useAuth();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState<AllowedPageSize>(10);

  const { data, isLoading, isError, error, refetch } = useDashboardOverview({
    page,
    limit,
    enabled: isAdmin,
  });
  const activateMutation = useActivateEdgeProxy();
  const [activatedDomain, setActivatedDomain] = useState<string | null>(null);

  const handleActivateProxy = (targetDomainId: string, domain: string) => {
    activateMutation.mutate(
      { targetDomainId, wafMode: 'BLOCK' },
      {
        onSuccess: () => {
          setActivatedDomain(domain);
          void refetch();
        },
      }
    );
  };

  return (
    <div className="sg-neu-page min-h-screen">
      <SiteHeader />

      <AdminAccessGuard>
        <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
          <header className="sg-neu-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-7">
            <div>
              <span className="sg-neu-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-amber-800">
                <Activity className="h-4 w-4 text-amber-600" />
                SO GIÁ Command Center (Supabase Real-Time Telemetry)
              </span>
              <h1 className="mt-2 text-2xl font-black text-slate-900">
                Quản trị Phễu Lead, Edge Reverse Proxy &amp; Tường lửa WAF
              </h1>
            </div>
            <Link href="/" className="sg-neu-btn-gold rounded-2xl px-5 py-3 text-xs font-extrabold">
              + Quét Domain Mới
            </Link>
          </header>

          {activatedDomain && (
            <div
              role="status"
              className="sg-neu-card-sm flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 text-sm text-emerald-900"
            >
              <span>
                Đã kích hoạt <strong>Smart Reverse Proxy + WAF (BLOCK)</strong> cho{' '}
                <strong>{activatedDomain}</strong>.
              </span>
              <span className="font-mono text-xs font-bold">
                {API_ORIGIN}/edge-proxy/ (Header X-SG-Target-Host: {activatedDomain})
              </span>
            </div>
          )}

          {isLoading && (
            <div className="sg-neu-card flex items-center gap-2 rounded-3xl p-8 text-sm">
              <Loader2 className="h-5 w-5 animate-spin text-amber-600" />
              Đang tải dữ liệu vận hành từ Supabase...
            </div>
          )}

          {isError && (
            <div role="alert" className="sg-neu-card rounded-3xl p-6 text-sm font-bold text-red-700">
              {error?.message}
            </div>
          )}

          {data && (
            <>
              <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <KpiCard label="Tổng Domain (sg_target_domains)" value={data.kpis.totalDomains} />
                <KpiCard label="Báo cáo Audit (sg_security_audits)" value={data.kpis.totalAudits} />
                <KpiCard label="Sandbox Active" value={data.kpis.totalSandboxes} />
                <KpiCard label="Hot Leads (>=75đ)" value={data.kpis.hotLeadsCount} highlight="amber" />
                <KpiCard
                  label="Tấn công WAF Đã chặn"
                  value={data.kpis.totalWafBlocked}
                  highlight="emerald"
                />
              </section>

              <PaginationControls
                page={page}
                limit={limit}
                totalItems={Math.max(
                  data.pagination.leads.totalItems,
                  data.pagination.domains.totalItems,
                  data.pagination.wafLogs.totalItems
                )}
                totalPages={Math.max(
                  data.pagination.leads.totalPages,
                  data.pagination.domains.totalPages,
                  data.pagination.wafLogs.totalPages
                )}
                onPageChange={setPage}
                onLimitChange={(next) => {
                  setLimit(next);
                  setPage(1);
                }}
              />

              {/* Lead Scoring Pipeline Table */}
              <section className="sg-neu-card rounded-3xl p-6">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                  <Flame className="h-5 w-5 text-amber-600" />
                  Phễu Chấm điểm Lead Tự động (sg_leads)
                </h2>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-300/60 text-xs uppercase text-slate-500">
                        <th className="py-2.5 pr-4">Domain</th>
                        <th className="py-2.5 pr-4">Lead Score</th>
                        <th className="py-2.5 pr-4">Phân hạng</th>
                        <th className="py-2.5 pr-4">Giai đoạn Pipeline</th>
                        <th className="py-2.5">Báo cáo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70">
                      {data.recentLeads.map((lead) => (
                        <tr key={lead.id}>
                          <td className="py-3 pr-4 font-bold text-slate-900">{lead.domain}</td>
                          <td className="py-3 pr-4 font-extrabold">{lead.leadScore} / 100</td>
                          <td className="py-3 pr-4">
                            <span
                              className={`sg-neu-pill rounded-full px-3 py-0.5 text-xs font-extrabold ${
                                lead.leadTier === 'HOT'
                                  ? 'text-red-600'
                                  : lead.leadTier === 'WARM'
                                    ? 'text-amber-700'
                                    : 'text-slate-700'
                              }`}
                            >
                              {lead.leadTier}
                            </span>
                          </td>
                          <td className="py-3 pr-4 text-xs text-slate-600">{lead.pipelineStage}</td>
                          <td className="py-3">
                            <Link
                              href={`/bao-cao/${lead.reportSlug}`}
                              className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:underline"
                            >
                              Mở báo cáo <ExternalLink className="h-3 w-3" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                      {data.recentLeads.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-xs text-slate-500">
                            Chưa có Lead nào trên trang này.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Edge Reverse Proxy & Domain Activation Table */}
              <section className="sg-neu-card rounded-3xl p-6">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                  <ShieldCheck className="h-5 w-5 text-emerald-600" />
                  Kích hoạt Smart Reverse Proxy &amp; WAF (sg_proxy_configs)
                </h2>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-300/60 text-xs uppercase text-slate-500">
                        <th className="py-2.5 pr-4">Domain</th>
                        <th className="py-2.5 pr-4">CNAME Target</th>
                        <th className="py-2.5 pr-4">Trạng thái</th>
                        <th className="py-2.5">Thao tác Edge Proxy</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70">
                      {data.recentDomains.map((d) => (
                        <tr key={d.id}>
                          <td className="py-3 pr-4 font-bold text-slate-900">{d.domain}</td>
                          <td className="py-3 pr-4 font-mono text-xs text-slate-600">
                            {d.cnameTarget}
                          </td>
                          <td className="py-3 pr-4">
                            <span
                              className={`sg-neu-pill rounded-full px-3 py-0.5 text-xs font-bold ${
                                d.proxyEnabled ? 'text-emerald-700' : 'text-slate-700'
                              }`}
                            >
                              {d.proxyEnabled ? `ACTIVE (${d.wafMode})` : d.status}
                            </span>
                          </td>
                          <td className="py-3">
                            <button
                              type="button"
                              disabled={activateMutation.isPending}
                              onClick={() => handleActivateProxy(d.id, d.domain)}
                              className="sg-neu-btn-gold inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold disabled:opacity-60"
                            >
                              <Power className="h-3.5 w-3.5" />
                              {d.proxyEnabled ? 'Cập nhật WAF Block' : 'Kích hoạt Edge Proxy'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* WAF Blocked Events Table */}
              <section className="sg-neu-card rounded-3xl p-6">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                  <ShieldAlert className="h-5 w-5 text-red-600" />
                  Nhật ký Chặn Tấn công WAF (sg_waf_logs)
                </h2>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-300/60 text-xs uppercase text-slate-500">
                        <th className="py-2.5 pr-4">Domain</th>
                        <th className="py-2.5 pr-4">Rule ID</th>
                        <th className="py-2.5 pr-4">Request Path</th>
                        <th className="py-2.5 pr-4">Hành động</th>
                        <th className="py-2.5">Thời gian</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70">
                      {data.recentWafLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="py-2.5 pr-4 font-bold">{log.domain}</td>
                          <td className="py-2.5 pr-4 font-mono text-xs text-red-600">
                            {log.ruleId}
                          </td>
                          <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">
                            {log.method} {log.path}
                          </td>
                          <td className="py-2.5 pr-4">
                            <span className="sg-neu-pill rounded px-2.5 py-0.5 text-xs font-extrabold text-red-600">
                              {log.actionTaken}
                            </span>
                          </td>
                          <td className="py-2.5 text-xs text-slate-500">
                            {new Date(log.createdAt).toLocaleString('vi-VN')}
                          </td>
                        </tr>
                      ))}
                      {data.recentWafLogs.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-xs text-slate-500">
                            Chưa có sự kiện chặn WAF trên trang này.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </main>
      </AdminAccessGuard>
    </div>
  );
}

function KpiCard({
  label,
  value,
  highlight,
}: {
  label: string;
  value: number;
  highlight?: 'amber' | 'emerald';
}) {
  const accent =
    highlight === 'amber'
      ? 'text-amber-600'
      : highlight === 'emerald'
        ? 'text-emerald-600'
        : 'text-slate-900';
  return (
    <div className="sg-neu-card-sm rounded-3xl p-5">
      <div className="text-xs font-semibold text-slate-500">{label}</div>
      <div className={`mt-2 text-3xl font-black ${accent}`}>{value}</div>
    </div>
  );
}
