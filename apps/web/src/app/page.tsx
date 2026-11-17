'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  FileBarChart2,
  Globe,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import SiteHeader from '../components/SiteHeader';
import { useInitiateDomainScan } from '../hooks/useReportAndSandbox';
import type { ScanDiagnosisDto } from '../lib/api-client';

const DOMAIN_REGEX =
  /^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;

export default function HomePage() {
  const scanMutation = useInitiateDomainScan();
  const [domain, setDomain] = useState('');
  const [vertical, setVertical] = useState<
    'CORPORATE' | 'HEALTHCARE' | 'EDUCATION' | 'RETAIL' | 'PORTAL'
  >('CORPORATE');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [diagnosis, setDiagnosis] = useState<ScanDiagnosisDto | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setDiagnosis(null);

    const cleaned = domain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');

    if (!DOMAIN_REGEX.test(cleaned)) {
      setErrorMsg('Vui lòng nhập tên miền hợp lệ (ví dụ: guland.vn).');
      return;
    }

    scanMutation.mutate(
      { domain: cleaned, industryVertical: vertical },
      {
        onSuccess: (res) => {
          setDiagnosis(res);
          setDomain('');
        },
        onError: (err) => {
          setErrorMsg(err.message);
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-[#0A1628] text-white">
      <SiteHeader />

      <main className="mx-auto max-w-5xl px-6 py-16">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-[#10B981]">
          <ShieldCheck className="h-4 w-4" />
          SG-Shield &amp; Experience Platform • Smart Reverse Proxy Edge
        </div>

        <h1 className="mt-6 text-3xl font-extrabold tracking-tight sm:text-5xl">
          Nâng cấp Giao diện &amp; Lá chắn Bảo mật WAF —{' '}
          <span className="text-[#10B981]">Giữ nguyên 100% Web Cũ &amp; Link SEO</span>
        </h1>

        <p className="mt-4 max-w-2xl text-base text-slate-300">
          Thu thập thụ động bề mặt công khai (Passive EASM), phân tích tức thì SSL/Headers/UI-UX/SEO và dựng sẵn Bản xem trước giao diện mới trong Sandbox cô lập chỉ sau vài giây.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-10 rounded-2xl border border-slate-700 bg-[#112240] p-6 shadow-2xl"
        >
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Globe className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-slate-400" />
              <input
                type="text"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="Nhập tên miền cần chẩn đoán (vd: guland.vn)"
                aria-label="Tên miền cần chẩn đoán"
                className="w-full rounded-xl border border-slate-600 bg-[#0A1628] py-3 pl-11 pr-4 text-sm text-white placeholder-slate-400 focus:border-[#10B981] focus:outline-none"
              />
            </div>

            <select
              value={vertical}
              onChange={(e) => setVertical(e.target.value as typeof vertical)}
              aria-label="Ngành nghề"
              className="rounded-xl border border-slate-600 bg-[#0A1628] px-4 py-3 text-sm text-white focus:border-[#10B981] focus:outline-none"
            >
              <option value="CORPORATE">Doanh nghiệp SME</option>
              <option value="HEALTHCARE">Y tế / Phòng khám</option>
              <option value="EDUCATION">Giáo dục</option>
              <option value="RETAIL">Bán lẻ / Chuỗi</option>
              <option value="PORTAL">Cổng thông tin</option>
            </select>

            <button
              type="submit"
              disabled={scanMutation.isPending}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#10B981] px-6 py-3 text-sm font-bold text-[#0A1628] transition hover:bg-emerald-400 disabled:opacity-60"
            >
              {scanMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang quét bề mặt...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Chẩn đoán &amp; Tạo Preview
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>

          {errorMsg && (
            <p role="alert" className="mt-3 text-sm text-[#EF4444]">
              {errorMsg}
            </p>
          )}
        </form>

        {/* Live Diagnosis Result Card */}
        {diagnosis && (
          <section
            aria-label="Kết quả chẩn đoán nhanh"
            className="mt-8 rounded-2xl border border-emerald-500/40 bg-[#112240] p-6 shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#10B981]">
                  <CheckCircle2 className="h-4 w-4" />
                  {diagnosis.message}
                </div>
                <h2 className="mt-1 text-xl font-bold text-white">
                  Kết quả Chẩn đoán Đa chiều: {diagnosis.domain}
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-bold text-[#F59E0B]">
                <ShieldAlert className="h-4 w-4" />
                Rủi ro: {diagnosis.overallRiskLevel} • {diagnosis.findingsCount} phát hiện
              </span>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-700 bg-[#0A1628] p-4">
                <div className="text-xs text-slate-400">An ninh Bề mặt (Security)</div>
                <div className="mt-1 text-2xl font-extrabold text-white">
                  {diagnosis.securityScore}
                  <span className="text-sm font-normal text-slate-400"> / 100</span>
                </div>
              </div>
              <div className="rounded-xl border border-slate-700 bg-[#0A1628] p-4">
                <div className="text-xs text-slate-400">Trải nghiệm UI/UX</div>
                <div className="mt-1 text-2xl font-extrabold text-white">
                  {diagnosis.uxScore}
                  <span className="text-sm font-normal text-slate-400"> / 100</span>
                </div>
              </div>
              <div className="rounded-xl border border-slate-700 bg-[#0A1628] p-4">
                <div className="text-xs text-slate-400">Technical SEO</div>
                <div className="mt-1 text-2xl font-extrabold text-white">
                  {diagnosis.seoScore}
                  <span className="text-sm font-normal text-slate-400"> / 100</span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={diagnosis.reportUrl}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-[#0A1628] px-5 py-3 text-sm font-semibold text-white hover:border-[#10B981]"
              >
                <FileBarChart2 className="h-4 w-4 text-[#10B981]" />
                Xem Báo cáo Chi tiết &amp; Lỗ hổng
              </Link>
              <Link
                href={diagnosis.previewUrl}
                className="inline-flex items-center gap-2 rounded-xl bg-[#10B981] px-5 py-3 text-sm font-bold text-[#0A1628] hover:bg-emerald-400"
              >
                <Eye className="h-4 w-4" />
                Mở Phòng Thử Đồ Số (Preview + WAF)
              </Link>
            </div>
          </section>
        )}

        {/* Quick Links to Core Pages */}
        <section className="mt-12 grid gap-4 md:grid-cols-3">
          <Link
            href="/bao-cao"
            className="rounded-2xl border border-slate-800 bg-[#112240]/60 p-5 transition hover:border-[#10B981]/50"
          >
            <h3 className="font-bold text-white">1. Kho Báo cáo Sức khỏe Số</h3>
            <p className="mt-1.5 text-xs text-slate-300">
              Xem danh sách các tên miền đã thu thập thụ động, điểm Security/UX/SEO và lỗ hổng vá ảo.
            </p>
          </Link>
          <Link
            href="/giai-phap"
            className="rounded-2xl border border-slate-800 bg-[#112240]/60 p-5 transition hover:border-[#10B981]/50"
          >
            <h3 className="font-bold text-white">2. Kiến trúc 3 Tầng &amp; SEO Silos</h3>
            <p className="mt-1.5 text-xs text-slate-300">
              Tìm hiểu Passive EASM, Preview Sandbox không index và Smart Reverse Proxy giữ nguyên URL cũ.
            </p>
          </Link>
          <Link
            href="/quan-tri"
            className="rounded-2xl border border-slate-800 bg-[#112240]/60 p-5 transition hover:border-[#10B981]/50"
          >
            <h3 className="font-bold text-white">3. Command Center &amp; Lead CRM</h3>
            <p className="mt-1.5 text-xs text-slate-300">
              Theo dõi Lead Scoring (HOT/WARM/COLD), log chặn WAF và kích hoạt Edge Proxy trực tiếp.
            </p>
          </Link>
        </section>
      </main>
    </div>
  );
}
