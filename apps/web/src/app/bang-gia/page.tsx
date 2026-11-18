'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Building2, Check, ShieldCheck, Sparkles } from 'lucide-react';
import SiteHeader from '../../components/SiteHeader';

const PLANS = [
  {
    name: 'SO GIÁ Starter',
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
    name: 'SO GIÁ Experience Pro',
    tagline: 'Thay áo Giao diện Thương hiệu + WAF + Tối ưu SEO',
    setupFee: '4.900.000đ (1 lần)',
    monthlyVnd: 2900000,
    recommended: true,
    features: [
      'Bao gồm toàn bộ tính năng gói SO GIÁ Starter',
      'Biến đổi UI/UX chuẩn di động đồng bộ Logo & Màu sắc thương hiệu',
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
    <div className="sg-neu-page min-h-screen">
      <SiteHeader />

      <main className="mx-auto max-w-6xl space-y-10 px-6 py-12">
        <header className="text-center">
          <span className="sg-neu-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold text-amber-800">
            <ShieldCheck className="h-4 w-4 text-amber-600" />
            Chi phí bằng ~1/10 so với đập web cũ làm lại
          </span>
          <h1 className="mt-3 text-3xl font-black text-slate-900 sm:text-4xl">
            Bảng giá Chuyển đổi Biên &amp; Duy trì Lá chắn WAF 24/7
          </h1>
          <div className="sg-neu-inset mt-6 inline-flex gap-1 rounded-2xl p-1.5">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                !annual ? 'sg-neu-btn-gold' : 'text-slate-600'
              }`}
            >
              Thanh toán Tháng
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                annual ? 'sg-neu-btn-gold' : 'text-slate-600'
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
                className={`sg-neu-card flex flex-col justify-between rounded-3xl p-7 ${
                  plan.recommended ? 'ring-2 ring-amber-400/80' : ''
                }`}
              >
                <div>
                  {plan.recommended && (
                    <span className="sg-neu-btn-gold inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold">
                      <Sparkles className="h-3 w-3" />
                      Phổ biến nhất cho SME
                    </span>
                  )}
                  <h2 className="mt-3 text-xl font-black text-slate-900">{plan.name}</h2>
                  <p className="mt-1 text-xs text-slate-500">{plan.tagline}</p>
                  <div className="mt-5">
                    <span className="text-3xl font-black text-slate-900">
                      {price.toLocaleString('vi-VN')}đ
                    </span>
                    <span className="text-xs text-slate-500"> / tháng</span>
                    <div className="mt-1 text-xs font-bold text-emerald-700">
                      Phí thiết lập: {plan.setupFee}
                    </div>
                  </div>
                  <ul className="mt-6 space-y-2.5 text-xs text-slate-700">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/login"
                  className={`mt-8 block rounded-2xl py-3 text-center text-xs font-extrabold transition ${
                    plan.recommended ? 'sg-neu-btn-gold' : 'sg-neu-btn-soft text-slate-800'
                  }`}
                >
                  Đăng nhập để Trải nghiệm Giao diện
                </Link>
              </article>
            );
          })}
        </section>

        <section className="sg-neu-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
          <div className="flex items-center gap-3">
            <div className="sg-neu-card-sm flex h-12 w-12 items-center justify-center rounded-2xl">
              <Building2 className="h-6 w-6 text-amber-600" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Chương trình Đối tác White-Label cho Agency Thiết kế Web
              </h2>
              <p className="text-xs text-slate-600">
                Biến danh sách website khách hàng cũ thành nguồn thu thuê bao WAF + Giao diện SO GIÁ định kỳ hàng tháng.
              </p>
            </div>
          </div>
          <Link href="/login" className="sg-neu-btn-soft rounded-2xl px-4 py-2.5 text-xs font-extrabold text-slate-800">
            Đăng nhập Quản trị
          </Link>
        </section>
      </main>
    </div>
  );
}
