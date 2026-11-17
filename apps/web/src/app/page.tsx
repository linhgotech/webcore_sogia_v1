'use client';

import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Globe, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import { useInitiateDomainScan } from '../hooks/useReportAndSandbox';

const DOMAIN_REGEX =
  /^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;

export default function HomePage() {
  const scanMutation = useInitiateDomainScan();
  const [domain, setDomain] = useState('');
  const [vertical, setVertical] = useState<
    'CORPORATE' | 'HEALTHCARE' | 'EDUCATION' | 'RETAIL' | 'PORTAL'
  >('CORPORATE');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleaned = domain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');

    if (!DOMAIN_REGEX.test(cleaned)) {
      setErrorMsg('Vui lòng nhập tên miền hợp lệ (ví dụ: phongkhamabc.vn).');
      return;
    }

    scanMutation.mutate(
      { domain: cleaned, industryVertical: vertical },
      {
        onSuccess: (res) => {
          setSuccessMsg(
            `Đã tiếp nhận chẩn đoán thụ động (Passive EASM) cho ${res.domain}. Trạng thái: ${res.status}.`
          );
          setDomain('');
        },
        onError: (err) => {
          setErrorMsg(err.message);
        },
      }
    );
  };

  return (
    <main className="min-h-screen bg-[#0A1628] text-white">
      <div className="mx-auto max-w-5xl px-6 py-20">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-[#10B981]">
          <ShieldCheck className="h-4 w-4" />
          SG-Shield &amp; Experience Platform • Smart Reverse Proxy Edge
        </div>

        <h1 className="mt-6 text-3xl font-extrabold tracking-tight sm:text-5xl">
          Nâng cấp Giao diện &amp; Lá chắn Bảo mật WAF —{' '}
          <span className="text-[#10B981]">Giữ nguyên 100% Web Cũ &amp; Link SEO</span>
        </h1>

        <p className="mt-4 max-w-2xl text-base text-slate-300">
          Thu thập thụ động bề mặt công khai (Passive EASM), dựng sẵn Bản xem trước giao diện mới trong Sandbox cô lập và bảo vệ doanh nghiệp qua DNS CNAME với 0 giây downtime.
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
                placeholder="Nhập tên miền cần chẩn đoán (vd: doanhnghiep.vn)"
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
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Chẩn đoán &amp; Tạo Preview
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {errorMsg && (
            <p role="alert" className="mt-3 text-sm text-[#EF4444]">
              {errorMsg}
            </p>
          )}
          {successMsg && (
            <p role="status" className="mt-3 flex items-center gap-2 text-sm text-[#10B981]">
              <CheckCircle2 className="h-4 w-4" />
              {successMsg}
            </p>
          )}
        </form>
      </div>
    </main>
  );
}
