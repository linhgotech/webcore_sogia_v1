'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  ArrowUpRight,
  Award,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Globe,
  GraduationCap,
  HeartPulse,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import type { StructuredSiteContentDto } from '../lib/api-client';

export interface ThemeMeta {
  key: string;
  label: string;
  badgeText: string;
  headerBg: string;
  heroBg: string;
  accentBg: string;
  accentText: string;
  pillBg: string;
  softSurface: string;
  ctaLabel: string;
}

export const INDUSTRY_THEMES: Record<string, ThemeMeta> = {
  'modern-clinic-v1': {
    key: 'modern-clinic-v1',
    label: 'Y tế & Phòng khám Cao cấp',
    badgeText: 'Phòng khám Xác thực • Bảo vệ Dữ liệu Y tế WAF',
    headerBg: 'bg-[#062C2A]',
    heroBg: 'bg-gradient-to-br from-[#062C2A] via-[#0D4F4B] to-[#065F46]',
    accentBg: 'bg-[#10B981] hover:bg-emerald-400',
    accentText: 'text-[#062C2A]',
    pillBg: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    softSurface: 'bg-[#F0FDF9]',
    ctaLabel: 'Đặt lịch Khám An toàn',
  },
  'retail-fast-v2': {
    key: 'retail-fast-v2',
    label: 'Thương mại & Bất động sản',
    badgeText: 'Giao dịch An toàn • Chống Giả mạo Thương hiệu',
    headerBg: 'bg-[#0F172A]',
    heroBg: 'bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#312E81]',
    accentBg: 'bg-[#F59E0B] hover:bg-amber-400',
    accentText: 'text-[#0F172A]',
    pillBg: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    softSurface: 'bg-amber-50/60',
    ctaLabel: 'Xem Bảng giá & Tư vấn',
  },
  'edu-portal-v1': {
    key: 'edu-portal-v1',
    label: 'Giáo dục & Đào tạo',
    badgeText: 'Cổng Đào tạo Chính chủ • Edu Shield',
    headerBg: 'bg-[#1E1B4B]',
    heroBg: 'bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#1D4ED8]',
    accentBg: 'bg-[#38BDF8] hover:bg-sky-300',
    accentText: 'text-[#0F172A]',
    pillBg: 'bg-sky-400/15 text-sky-200 border-sky-300/30',
    softSurface: 'bg-sky-50/70',
    ctaLabel: 'Đăng ký Tư vấn Tuyển sinh',
  },
  'portal-clean-v1': {
    key: 'portal-clean-v1',
    label: 'Cổng Thông tin Chính thống',
    badgeText: 'Nội dung Xác thực • Chống Chèn Mã độc',
    headerBg: 'bg-[#0F172A]',
    heroBg: 'bg-gradient-to-br from-[#0F172A] via-[#1E3A5F] to-[#0A1628]',
    accentBg: 'bg-[#10B981] hover:bg-emerald-400',
    accentText: 'text-[#0A1628]',
    pillBg: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    softSurface: 'bg-slate-50',
    ctaLabel: 'Tra cứu Chuyên mục',
  },
  'modern-corporate-v1': {
    key: 'modern-corporate-v1',
    label: 'Doanh nghiệp Executive',
    badgeText: 'Doanh nghiệp Chính chủ • SG-Shield WAF 24/7',
    headerBg: 'bg-[#0A1628]',
    heroBg: 'bg-gradient-to-br from-[#0A1628] via-[#112240] to-[#1E3A5F]',
    accentBg: 'bg-[#10B981] hover:bg-emerald-400',
    accentText: 'text-[#0A1628]',
    pillBg: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    softSurface: 'bg-slate-50',
    ctaLabel: 'Liên hệ Hợp tác Ngay',
  },
};

function ThemeIcon({ themeKey, className }: { themeKey: string; className?: string }) {
  if (themeKey === 'modern-clinic-v1') return <HeartPulse className={className} />;
  if (themeKey === 'retail-fast-v2') return <ShoppingBag className={className} />;
  if (themeKey === 'edu-portal-v1') return <GraduationCap className={className} />;
  if (themeKey === 'portal-clean-v1') return <Globe className={className} />;
  return <Building2 className={className} />;
}

export default function ModernPreviewRenderer({
  content,
  templateKey,
  activePath,
  onSelectMockAction,
}: {
  content: StructuredSiteContentDto;
  templateKey: string;
  activePath: string;
  onSelectMockAction: (label: string) => void;
}) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const theme = INDUSTRY_THEMES[templateKey] ?? INDUSTRY_THEMES['modern-corporate-v1'];

  const markBroken = (url: string) => {
    setFailedImages((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const canShowImage = (url: string | null | undefined): url is string =>
    Boolean(url && !failedImages[url]);

  return (
    <div className="min-h-full bg-[#F8FAFC] text-[#0F172A]">
      {/* Anti-Phishing Trust Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#020617] px-5 py-2 text-[11px] font-semibold text-[#10B981]">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5" />
          {theme.badgeText}
        </span>
        <span className="text-slate-300">
          URL SEO Gốc Bảo Toàn: <code className="text-white">{content.domain}{activePath}</code>
        </span>
      </div>

      {/* Modern Sticky Navigation */}
      <header className={`${theme.headerBg} border-b border-white/10 px-6 py-4 text-white`}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {canShowImage(content.logoUrl) ? (
              <Image
                src={content.logoUrl}
                alt={content.brandName}
                width={120}
                height={36}
                unoptimized
                onError={() => markBroken(content.logoUrl!)}
                className="h-9 w-auto rounded-lg bg-white p-1 object-contain"
              />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[#10B981]">
                <ThemeIcon themeKey={theme.key} className="h-5 w-5" />
              </span>
            )}
            <div>
              <div className="text-base font-extrabold tracking-tight">{content.brandName}</div>
              <div className="text-[11px] text-slate-300">{content.domain}</div>
            </div>
          </div>

          <nav className="hidden flex-wrap items-center gap-5 text-xs font-semibold text-slate-200 md:flex">
            {content.navItems.slice(0, 6).map((item, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onSelectMockAction(`Điều hướng giữ nguyên link gốc: ${item.href}`)}
                className="transition hover:text-[#10B981]"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => onSelectMockAction(theme.ctaLabel)}
            className={`rounded-xl px-4 py-2 text-xs font-extrabold shadow-md transition ${theme.accentBg} ${theme.accentText}`}
          >
            {theme.ctaLabel}
          </button>
        </div>
      </header>

      {/* Luxury Glassmorphism Hero */}
      <section className={`${theme.heroBg} px-6 py-12 text-white sm:py-16`}>
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${theme.pillBg}`}>
              <Sparkles className="h-3.5 w-3.5" />
              {theme.label} • Giao diện Mới Tối ưu Chuyển đổi
            </span>

            <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              {content.hero.headline}
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
              {content.hero.subheadline}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onSelectMockAction(theme.ctaLabel)}
                className={`inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-extrabold shadow-lg transition ${theme.accentBg} ${theme.accentText}`}
              >
                <CalendarCheck className="h-4 w-4" />
                {theme.ctaLabel}
              </button>
              {content.contacts.phones[0] && (
                <span className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-xs font-semibold text-white backdrop-blur">
                  <Phone className="h-4 w-4 text-[#10B981]" />
                  Hotline: {content.contacts.phones[0]}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-4 pt-2 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                Hiển thị chuẩn Di động 100%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-[#10B981]" />
                Lá chắn WAF Chặn SQLi/XSS
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Award className="h-4 w-4 text-[#10B981]" />
                Bảo toàn 100% Top SEO cũ
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            {canShowImage(content.hero.heroImageUrl) ? (
              <div className="overflow-hidden rounded-2xl border border-white/20 bg-slate-900 shadow-2xl">
                <Image
                  src={content.hero.heroImageUrl}
                  alt={content.brandName}
                  width={900}
                  height={560}
                  unoptimized
                  onError={() => markBroken(content.hero.heroImageUrl!)}
                  className="h-64 w-full object-cover sm:h-80"
                />
              </div>
            ) : (
              <div className="rounded-2xl border border-white/20 bg-white/10 p-6 backdrop-blur-md shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/15 pb-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    SG-Shield Edge Experience
                  </span>
                  <span className="rounded-full bg-[#10B981]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#10B981]">
                    Mobile UX 96/100
                  </span>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-4 text-center">
                  <div className="rounded-xl bg-white/10 p-4">
                    <div className="text-2xl font-black text-[#10B981]">&lt; 1.2s</div>
                    <div className="mt-1 text-[11px] text-slate-200">Tốc độ Tải Edge Cache</div>
                  </div>
                  <div className="rounded-xl bg-white/10 p-4">
                    <div className="text-2xl font-black text-white">100%</div>
                    <div className="mt-1 text-[11px] text-slate-200">Giữ nguyên Link SEO</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Content Cards (Extracted from Real Site Services/Packages/Articles) */}
      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#059669]">
              Dữ liệu Bóc tách Thực tế từ {content.domain}
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-[#0F172A]">
              Dịch vụ, Gói sản phẩm &amp; Chuyên mục Nổi bật
            </h2>
          </div>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">
            {content.cards.length} hạng mục được chuẩn hóa UI tự động
          </span>
        </div>

        {content.cards.length === 0 ? (
          <div className={`rounded-2xl border border-slate-200 p-8 text-center ${theme.softSurface}`}>
            <p className="text-sm text-slate-600">
              {content.metaDescription}
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {content.cards.map((card, idx) => (
              <article
                key={idx}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div className={`relative h-44 w-full overflow-hidden ${theme.softSurface}`}>
                  {canShowImage(card.imageUrl) ? (
                    <Image
                      src={card.imageUrl}
                      alt={card.title}
                      width={600}
                      height={320}
                      unoptimized
                      onError={() => markBroken(card.imageUrl!)}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center">
                      <ThemeIcon themeKey={theme.key} className="h-9 w-9 text-[#059669]/60" />
                      <span className="text-xs font-bold text-slate-500">{card.tag}</span>
                    </div>
                  )}
                  {card.priceText && (
                    <span className="absolute right-3 top-3 rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-[#0F172A] shadow">
                      {card.priceText}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <span className="w-fit rounded-md bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                    {card.tag}
                  </span>
                  <h3 className="mt-2.5 line-clamp-2 text-base font-bold text-[#0F172A]">
                    {card.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-slate-600">
                    {card.description}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      onSelectMockAction(`Xem chi tiết "${card.title}" (Link gốc: ${card.href})`)
                    }
                    className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#059669] hover:text-[#0A1628]"
                  >
                    Tìm hiểu chi tiết
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Highlights Strip if extracted */}
        {content.highlights.length > 0 && (
          <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Điểm nổi bật được giữ nguyên từ nội dung gốc
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {content.highlights.map((h, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                  <span>{h}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Modern Footer with Extracted Real Contacts */}
      <footer className="border-t border-slate-200 bg-[#0F172A] px-6 py-10 text-slate-300">
        <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-3">
          <div>
            <div className="text-base font-extrabold text-white">{content.brandName}</div>
            <p className="mt-2 text-xs text-slate-400">
              Phiên bản giao diện nâng cấp qua lớp biên SG-Shield Edge. Hệ thống quản trị lõi và dữ liệu gốc tại {content.domain} được bảo toàn tuyệt đối.
            </p>
          </div>
          <div className="space-y-2 text-xs">
            <div className="font-bold text-white">Thông tin Liên hệ Gốc</div>
            {content.contacts.phones.map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-[#10B981]" />
                {p}
              </div>
            ))}
            {content.contacts.emails.map((em, i) => (
              <div key={i} className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#10B981]" />
                {em}
              </div>
            ))}
            {content.contacts.addresses.map((addr, i) => (
              <div key={i} className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                <span>{addr}</span>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 text-xs">
            <div className="flex items-center gap-2 font-bold text-[#10B981]">
              <ShieldCheck className="h-4 w-4" />
              Chứng nhận An toàn Edge WAF
            </div>
            <p className="mt-1.5 text-slate-400">
              Mọi thao tác thanh toán/gửi form trong Bản xem trước này đều đang được khóa an toàn (`disable_mutations = true`).
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
