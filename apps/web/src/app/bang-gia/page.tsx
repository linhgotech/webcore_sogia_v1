'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Building2, Check, ShieldCheck, Sparkles } from 'lucide-react';
import SiteHeader from '../../components/SiteHeader';

const PLANS = [
  {
    name: 'Shield Starter',
    tagline: 'Lá chắn WAF & SSL Edge cho Website SME',
    setupFee: '2.500.000đ (1 lần)',
    monthlyVnd: 1500000,
    features: [
      'Tường lửa Edge WAF chặn SQLi, XSS, Path Traversal 24/7',
      'Virtual Patching bảo vệ CMS cũ (WordPress/PHP/ASP.NET)',
      'Tự động tiêm Security Headers (HSTS, CSP, X-Frame-Options)',
      'Giữ nguyên 100% URL SEO và máy chủ Origin',
    ],
  },
  {
    name: 'Experience Pro',
    tagline: 'Thay áo Giao diện Biên + WAF + Tối ưu SEO',
    setupFee: '4.900.000đ (1 lần)',
    monthlyVnd: 2900000,
    recommended: true,
    features: [
      'Bao gồm toàn bộ tính năng gói Shield Starter',
      'Biến đổi DOM/UI động chuẩn di động qua Smart Reverse Proxy',
      'Tự động sinh JSON-LD Schema & tối ưu Core Web Vitals (LCP/CLS)',
      'Huy hiệu xác thực chính chủ chống giả mạo thương hiệu',
      'Báo cáo WAF & chuyển đổi theo thời gian thực',
    ],
  },
  {
    name: 'Enterprise & White-Label',
    tagline: 'Dành cho Chuỗi hệ thống & Đại lý Agency',
    setupFee: 'Theo quy mô triển khai',
    monthlyVnd: 5900000,
    features: [
      'Cổng nhãn trắng (White-Label) quản trị đa khách hàng',
      'Upsell Trợ lý AI CSKH RAG huấn luyện từ dữ liệu web riêng',
      'Định tuyến SLA 99.95% & Rule biến đổi DOM tùy biến sâu',
      'Hỗ trợ kiểm định tuân thủ Nghị định 13/2023/NĐ-CP',
    ],
  },
];

export default function PricingPage() {
  const [annual, setAnnual] = useState(true);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <SiteHeader />

      <main className="mx-auto max-w-6xl space-y-10 px-6 py-12">
        <header className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
            <ShieldCheck className="h-4 w-4" />
            Chi phí bằng ~1/10 so với đập web cũ làm lại
          </span>
          <h1 className="mt-3 text-3xl font-extrabold text-[#0A1628] sm:text-4xl">
            Bảng giá Chuyển đổi Biên &amp; Duy trì Lá chắn WAF 24/7
          </h1>
          <div className="mt-6 inline-flex rounded-xl border border-slate-300 bg-white p-1">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
                !annual ? 'bg-[#0A1628] text-white' : 'text-slate-600'
              }`}
            >
              Thanh toán Tháng
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
                annual ? 'bg-[#10B981] text-[#0A1628]' : 'text-slate-600'
              }`}
            >
              Thanh toán Năm (Tiết kiệm 20%)
            </button>
          </div>
        </header>

        <section className="grid gap-6 lg:grid-cols-3">
          {PLANS.map((plan) => {
            const price = annual ? Math.round(plan.monthlyVnd * 0.8) : plan.monthlyVnd;
            return (
              <article
                key={plan.name}
                className={`flex flex-col justify-between rounded-2xl p-7 ${
                  plan.recommended
                    ? 'border-2 border-[#10B981] bg-[#0A1628] text-white shadow-xl'
                    : 'border border-slate-200 bg-white text-[#0F172A] shadow-sm'
                }`}
              >
                <div>
                  {plan.recommended && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981] px-2.5 py-0.5 text-[11px] font-bold text-[#0A1628]">
                      <Sparkles className="h-3 w-3" />
                      Phổ biến nhất cho SME
                    </span>
                  )}
                  <h2 className="mt-3 text-xl font-bold">{plan.name}</h2>
                  <p className={`mt-1 text-xs ${plan.recommended ? 'text-slate-300' : 'text-slate-500'}`}>
                    {plan.tagline}
                  </p>
                  <div className="mt-5">
                    <span className="text-3xl font-extrabold">
                      {price.toLocaleString('vi-VN')}đ
                    </span>
                    <span className={`text-xs ${plan.recommended ? 'text-slate-300' : 'text-slate-500'}`}>
                      {' '}
                      / tháng
                    </span>
                    <div className={`mt-1 text-xs ${plan.recommended ? 'text-[#10B981]' : 'text-emerald-700'}`}>
                      Phí thiết lập: {plan.setupFee}
                    </div>
                  </div>
                  <ul className="mt-6 space-y-2.5 text-xs">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/"
                  className={`mt-8 block rounded-xl py-3 text-center text-xs font-bold transition ${
                    plan.recommended
                      ? 'bg-[#10B981] text-[#0A1628] hover:bg-emerald-400'
                      : 'bg-[#0A1628] text-white hover:bg-[#1E3A5F]'
                  }`}
                >
                  Tạo Bản Xem Trước Trước Khi Đăng Ký
                </Link>
              </article>
            );
          })}
        </section>

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-3">
            <Building2 className="h-8 w-8 text-[#0A1628]" />
            <div>
              <h2 className="text-base font-bold text-[#0A1628]">
                Chương trình Đối tác White-Label cho Agency Thiết kế Web
              </h2>
              <p className="text-xs text-slate-600">
                Biến danh sách website khách hàng cũ thành nguồn thu thuê bao WAF + AI CSKH định kỳ hàng tháng.
              </p>
            </div>
          </div>
          <Link
            href="/quan-tri"
            className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-[#0A1628] hover:bg-slate-100"
          >
            Mở Command Center
          </Link>
        </section>
      </main>
    </div>
  );
}
