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
import { useActivateEdgeProxy, useDashboardOverview } from '../../hooks/useReportAndSandbox';

const API_ORIGIN =
  (process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1').replace(/\/api\/v1$/, '');

export default function CommandCenterPage() {
  const { data, isLoading, isError, error, refetch } = useDashboardOverview();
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
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <SiteHeader />

      <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#0A1628] p-7 text-white">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10B981]">
              <Activity className="h-4 w-4" />
              SG-Shield Command Center (Supabase Real-Time Telemetry)
            </span>
            <h1 className="mt-1 text-2xl font-extrabold">
              Quản trị Phễu Lead, Edge Reverse Proxy &amp; Tường lửa WAF
            </h1>
          </div>
          <Link
            href="/"
            className="rounded-xl bg-[#10B981] px-4 py-2.5 text-xs font-bold text-[#0A1628] hover:bg-emerald-400"
          >
            + Quét Domain Mới
          </Link>
        </header>

        {activatedDomain && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900"
          >
            <span>
              Đã kích hoạt <strong>Smart Reverse Proxy + WAF (BLOCK)</strong> cho{' '}
              <strong>{activatedDomain}</strong>. Có thể kiểm thử biến đổi DOM trực tiếp qua Edge!
            </span>
            <span className="font-mono text-xs font-semibold">
              {API_ORIGIN}/edge-proxy/ (Header X-SG-Target-Host: {activatedDomain})
            </span>
          </div>
        )}

        {isLoading && (
          <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-sm">
            <Loader2 className="h-5 w-5 animate-spin text-[#10B981]" />
            Đang tải dữ liệu vận hành từ Supabase...
          </div>
        )}

        {isError && (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error?.message}
          </div>
        )}

        {data && (
          <>
            {/* KPI Summary Grid */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <KpiCard label="Tổng Domain (sg_target_domains)" value={data.kpis.totalDomains} />
              <KpiCard label="Báo cáo Audit (sg_security_audits)" value={data.kpis.totalAudits} />
              <KpiCard label="Sandbox Active" value={data.kpis.totalSandboxes} />
              <KpiCard label="Hot Leads (>=75đ)" value={data.kpis.hotLeadsCount} highlight="amber" />
              <KpiCard label="Cuộc tấn công WAF Đã chặn" value={data.kpis.totalWafBlocked} highlight="emerald" />
            </section>

            {/* Lead Scoring Pipeline Table */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-lg font-bold text-[#0A1628]">
                <Flame className="h-5 w-5 text-[#F59E0B]" />
                Phễu Chấm điểm Lead Tự động (sg_leads)
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2.5 pr-4">Domain</th>
                      <th className="py-2.5 pr-4">Lead Score</th>
                      <th className="py-2.5 pr-4">Phân hạng</th>
                      <th className="py-2.5 pr-4">Giai đoạn Pipeline</th>
                      <th className="py-2.5">Báo cáo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.recentLeads.map((lead) => (
                      <tr key={lead.id}>
                        <td className="py-3 pr-4 font-semibold text-[#0A1628]">{lead.domain}</td>
                        <td className="py-3 pr-4 font-bold">{lead.leadScore} / 100</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              lead.leadTier === 'HOT'
                                ? 'bg-red-100 text-red-700'
                                : lead.leadTier === 'WARM'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {lead.leadTier}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-600">{lead.pipelineStage}</td>
                        <td className="py-3">
                          <Link
                            href={`/bao-cao/${lead.reportSlug}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] hover:underline"
                          >
                            Mở báo cáo <ExternalLink className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                    {data.recentLeads.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-xs text-slate-500">
                          Chưa có Lead nào. Hãy quét thử 1 tên miền ở trang chủ!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Edge Reverse Proxy & Domain Activation Table */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-lg font-bold text-[#0A1628]">
                <ShieldCheck className="h-5 w-5 text-[#10B981]" />
                Kích hoạt Smart Reverse Proxy &amp; WAF (sg_proxy_configs)
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2.5 pr-4">Domain</th>
                      <th className="py-2.5 pr-4">CNAME Target</th>
                      <th className="py-2.5 pr-4">Trạng thái</th>
                      <th className="py-2.5">Thao tác Edge Proxy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.recentDomains.map((d) => (
                      <tr key={d.id}>
                        <td className="py-3 pr-4 font-semibold">{d.domain}</td>
                        <td className="py-3 pr-4 font-mono text-xs text-slate-600">{d.cnameTarget}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              d.proxyEnabled
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-700'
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
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A1628] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E3A5F] disabled:opacity-60"
                          >
                            <Power className="h-3.5 w-3.5 text-[#10B981]" />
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
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-lg font-bold text-[#0A1628]">
                <ShieldAlert className="h-5 w-5 text-[#EF4444]" />
                Nhật ký Chặn Tấn công WAF (sg_waf_logs)
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2.5 pr-4">Domain</th>
                      <th className="py-2.5 pr-4">Rule ID</th>
                      <th className="py-2.5 pr-4">Request Path</th>
                      <th className="py-2.5 pr-4">Hành động</th>
                      <th className="py-2.5">Thời gian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.recentWafLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-2.5 pr-4 font-semibold">{log.domain}</td>
                        <td className="py-2.5 pr-4 font-mono text-xs text-red-700">{log.ruleId}</td>
                        <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">
                          {log.method} {log.path}
                        </td>
                        <td className="py-2.5 pr-4">
                          <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">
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
                          Chưa có sự kiện chặn WAF. Hãy kích hoạt Edge Proxy cho 1 domain và thử gửi payload SQLi/XSS tới /edge-proxy/.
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
      ? 'text-[#F59E0B]'
      : highlight === 'emerald'
        ? 'text-[#10B981]'
        : 'text-[#0A1628]';
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className={`mt-2 text-3xl font-extrabold ${accent}`}>{value}</div>
    </div>
  );
}
