'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  Crown,
  Globe,
  Layers,
  Lock,
  Mail,
  MapPin,
  Palette,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { BrandPaletteDto, StructuredSiteContentDto } from '../lib/api-client';

export interface StoryThemeMeta {
  key: string;
  label: string;
  storyTitle: string;
  badgeText: string;
  description: string;
  tier: 'FREE' | 'EMAIL_UNLOCKED';
  ctaLabel: string;
  layoutMode:
    | 'classic-split'
    | 'care-sanctuary'
    | 'commerce-spotlight'
    | 'academy-story'
    | 'editorial-pulse'
    | 'soft-neumorph'
    | 'executive-split'
    | 'luxury-atelier'
    | 'concierge-journey'
    | 'bento-mosaic'
    | 'nordic-minimal'
    | 'aurora-aura';
}

export const STORY_THEMES_CATALOG: readonly StoryThemeMeta[] = [
  {
    key: 'modern-corporate-v1',
    label: 'Di sản Thương hiệu',
    storyTitle: 'Brand Heritage Classic',
    badgeText: 'Di sản Doanh nghiệp • SO GIÁ WAF Ready',
    description: 'Tôn vinh dấu ấn logo và hệ màu nhận diện nguyên bản theo bố cục chuẩn mực.',
    tier: 'FREE',
    ctaLabel: 'Liên hệ Hợp tác Ngay',
    layoutMode: 'classic-split',
  },
  {
    key: 'modern-clinic-v1',
    label: 'Niềm tin & Chuyên môn',
    storyTitle: 'Care & Trust Sanctuary',
    badgeText: 'Chuyên môn Tin cậy • Dữ liệu Bảo vệ WAF',
    description: 'Nhịp điệu dịu mắt, lấy sự an tâm và chứng thực chuyên môn làm tâm điểm.',
    tier: 'FREE',
    ctaLabel: 'Đặt lịch Tư vấn Ngay',
    layoutMode: 'care-sanctuary',
  },
  {
    key: 'retail-fast-v2',
    label: 'Tâm điểm Chuyển đổi',
    storyTitle: 'Commerce Spotlight',
    badgeText: 'Trải nghiệm Mua sắm Tối ưu • SO GIÁ Edge',
    description: 'Làm nổi bật sản phẩm, bảng giá và lời kêu gọi hành động trên nền màu thương hiệu.',
    tier: 'FREE',
    ctaLabel: 'Xem Bảng giá & Đặt ngay',
    layoutMode: 'commerce-spotlight',
  },
  {
    key: 'edu-portal-v1',
    label: 'Hành trình Tri thức',
    storyTitle: 'Academy Storyteller',
    badgeText: 'Câu chuyện Giá trị & Đào tạo • Verified',
    description: 'Kể câu chuyện thương hiệu theo lộ trình trực quan, thuyết phục từng điểm chạm.',
    tier: 'FREE',
    ctaLabel: 'Đăng ký Tư vấn Lộ trình',
    layoutMode: 'academy-story',
  },
  {
    key: 'portal-clean-v1',
    label: 'Nhịp đập Thông tin',
    storyTitle: 'Clean Editorial Pulse',
    badgeText: 'Cổng Thông tin Chính thống • Bảo toàn SEO',
    description: 'Cấu trúc tạp chí mạch lạc, giúp độc giả tiếp cận dịch vụ và tin tức tức thì.',
    tier: 'FREE',
    ctaLabel: 'Khám phá Chuyên mục',
    layoutMode: 'editorial-pulse',
  },
  {
    key: 'soft-neumorph-story-v1',
    label: 'Ánh sáng Soft-UI',
    storyTitle: 'Glossy Soft-UI Signature',
    badgeText: 'Phiên bản Độc quyền • Soft-UI Glossy',
    description: 'Phong cách nổi khối sáng bóng hiện đại, giữ trọn logo & sắc thái thương hiệu.',
    tier: 'EMAIL_UNLOCKED',
    ctaLabel: 'Trải nghiệm Tư vấn Riêng',
    layoutMode: 'soft-neumorph',
  },
  {
    key: 'executive-split-v1',
    label: 'Khát vọng Tiên phong',
    storyTitle: 'Executive Editorial Split',
    badgeText: 'Đẳng cấp Điều hành • Executive Edition',
    description: 'Chia đôi bất đối xứng mạnh mẽ, đưa tuyên ngôn thương hiệu lên vị trí dẫn dắt.',
    tier: 'EMAIL_UNLOCKED',
    ctaLabel: 'Đặt lịch Kết nối Lãnh đạo',
    layoutMode: 'executive-split',
  },
  {
    key: 'luxury-boutique-v1',
    label: 'Tinh hoa Độc bản',
    storyTitle: 'Luxury Brand Atelier',
    badgeText: 'Chế tác Thương hiệu • Atelier Story',
    description: 'Không gian trưng bày sang trọng với biểu trưng logo đặt làm vương miện trung tâm.',
    tier: 'EMAIL_UNLOCKED',
    ctaLabel: 'Khám phá Bộ sưu tập',
    layoutMode: 'luxury-atelier',
  },
  {
    key: 'service-concierge-v1',
    label: 'Đồng hành Tận tâm',
    storyTitle: 'Concierge Journey',
    badgeText: 'Chăm sóc Toàn diện • 24/7 Concierge',
    description: 'Đặt hotline, cam kết đồng hành và giải pháp khách hàng ở ngay ánh nhìn đầu tiên.',
    tier: 'EMAIL_UNLOCKED',
    ctaLabel: 'Kết nối Chuyên viên Ngay',
    layoutMode: 'concierge-journey',
  },
  {
    key: 'bento-showcase-v1',
    label: 'Hệ sinh thái Đa điểm chạm',
    storyTitle: 'Bento Modular Grid',
    badgeText: 'Bento Hệ sinh thái • Chuyển đổi Cao',
    description: 'Lưới Bento thông minh kết nối sản phẩm chủ đạo và năng lực thương hiệu.',
    tier: 'EMAIL_UNLOCKED',
    ctaLabel: 'Khám phá Hệ sinh thái',
    layoutMode: 'bento-mosaic',
  },
  {
    key: 'nordic-minimal-v1',
    label: 'Tối giản Bắc Âu',
    storyTitle: 'Nordic Whisper Story',
    badgeText: 'Tối giản Tinh khiết • High Clarity',
    description: 'Khoảng trắng tinh khôi, nhường trọn sân khấu cho hình ảnh và sắc màu doanh nghiệp.',
    tier: 'EMAIL_UNLOCKED',
    ctaLabel: 'Xem Chi tiết Giải pháp',
    layoutMode: 'nordic-minimal',
  },
  {
    key: 'aurora-impact-v1',
    label: 'Bứt phá Tương lai',
    storyTitle: 'Aurora Brand Aura',
    badgeText: 'Hào quang Thương hiệu • Future Edge',
    description: 'Hào quang gradient pha từ chính màu gốc thương hiệu trên nền thẻ kính mờ cao cấp.',
    tier: 'EMAIL_UNLOCKED',
    ctaLabel: 'Bắt đầu Hành trình Mới',
    layoutMode: 'aurora-aura',
  },
] as const;

// Backwards-compatible map export
export const INDUSTRY_THEMES: Record<string, StoryThemeMeta> = Object.fromEntries(
  STORY_THEMES_CATALOG.map((t) => [t.key, t])
);

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return `rgba(15, 76, 129, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function ModernPreviewRenderer({
  content,
  templateKey,
  activePath,
  brandPaletteOverride,
  onSelectMockAction,
}: {
  content: StructuredSiteContentDto;
  templateKey: string;
  activePath: string;
  brandPaletteOverride?: BrandPaletteDto;
  onSelectMockAction: (label: string) => void;
}) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const theme =
    STORY_THEMES_CATALOG.find((t) => t.key === templateKey) ?? STORY_THEMES_CATALOG[0];

  const palette: BrandPaletteDto = brandPaletteOverride ??
    content.brandPalette ?? {
      primaryColor: '#0F4C81',
      secondaryColor: '#F59E0B',
      backgroundTint: '#F4F7FB',
      contrastText: '#FFFFFF',
      source: 'BRAND_FALLBACK',
    };

  const primary = palette.primaryColor;
  const secondary = palette.secondaryColor;
  const softTint = palette.backgroundTint || '#F4F7FB';
  const contrastInk = palette.contrastText || '#FFFFFF';

  const isLightHeader =
    theme.layoutMode === 'soft-neumorph' ||
    theme.layoutMode === 'nordic-minimal' ||
    theme.layoutMode === 'luxury-atelier';

  const isLightHero =
    theme.layoutMode === 'soft-neumorph' ||
    theme.layoutMode === 'nordic-minimal' ||
    theme.layoutMode === 'luxury-atelier' ||
    theme.layoutMode === 'care-sanctuary';

  const markBroken = (url: string) => {
    setFailedImages((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const canShowImage = (url: string | null | undefined): url is string =>
    Boolean(url && !failedImages[url]);

  const monogram = (content.brandName || content.domain).slice(0, 2).toUpperCase();

  const headerStyle: React.CSSProperties = isLightHeader
    ? {
        background: 'rgba(255, 255, 255, 0.92)',
        color: '#0F172A',
        borderBottom: `2px solid ${hexToRgba(primary, 0.16)}`,
      }
    : {
        background: primary,
        color: contrastInk,
        borderBottom: '1px solid rgba(255, 255, 255, 0.14)',
      };

  const heroStyle: React.CSSProperties = (() => {
    if (theme.layoutMode === 'soft-neumorph') {
      return {
        background: `linear-gradient(145deg, #F3F7FC 0%, ${softTint} 100%)`,
        color: '#0F172A',
      };
    }
    if (theme.layoutMode === 'nordic-minimal' || theme.layoutMode === 'luxury-atelier') {
      return {
        background: `linear-gradient(180deg, #FFFFFF 0%, ${softTint} 100%)`,
        color: '#0F172A',
      };
    }
    if (theme.layoutMode === 'care-sanctuary') {
      return {
        background: `linear-gradient(135deg, ${softTint} 0%, #FFFFFF 55%, ${hexToRgba(secondary, 0.12)} 100%)`,
        color: '#0F172A',
      };
    }
    if (theme.layoutMode === 'aurora-aura') {
      return {
        background: `radial-gradient(circle at 18% 22%, ${secondary} 0%, ${primary} 56%, #0F172A 100%)`,
        color: '#FFFFFF',
      };
    }
    if (theme.layoutMode === 'executive-split') {
      return {
        background: `linear-gradient(110deg, ${primary} 0%, ${primary} 58%, ${secondary} 100%)`,
        color: contrastInk,
      };
    }
    return {
      background: `linear-gradient(135deg, ${primary} 0%, ${hexToRgba(primary, 0.88)} 62%, ${hexToRgba(secondary, 0.86)} 100%)`,
      color: contrastInk,
    };
  })();

  const canvasBgStyle: React.CSSProperties =
    theme.layoutMode === 'soft-neumorph'
      ? { background: '#E9EEF5' }
      : theme.layoutMode === 'aurora-aura'
        ? { background: softTint }
        : { background: '#F8FAFC' };

  const cardClass =
    theme.layoutMode === 'soft-neumorph'
      ? 'sg-neu-card rounded-3xl transition hover:-translate-y-0.5'
      : 'rounded-2xl border bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg';

  return (
    <div className="min-h-full text-[#0F172A]" style={canvasBgStyle}>
      {/* Brand Signature Story Ribbon */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-5 py-2 text-[11px] font-semibold"
        style={{
          background: '#0F172A',
          color: '#F8FAFC',
          borderBottom: `2px solid ${secondary}`,
        }}
      >
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5" style={{ color: secondary }} />
          <span>{theme.badgeText}</span>
          <span className="opacity-70">• Chủ đề: {theme.label}</span>
        </span>
        <span className="inline-flex items-center gap-2 text-slate-300">
          <Palette className="h-3 w-3" style={{ color: secondary }} />
          Màu thương hiệu:
          <span
            className="inline-block h-3 w-3 rounded-full border border-white/50"
            style={{ backgroundColor: primary }}
            title={`Chính: ${primary}`}
          />
          <span
            className="inline-block h-3 w-3 rounded-full border border-white/50"
            style={{ backgroundColor: secondary }}
            title={`Nhấn: ${secondary}`}
          />
          <code className="text-white">
            {content.domain}
            {activePath}
          </code>
        </span>
      </div>

      {/* Brand Logo & Adaptive Navigation */}
      <header className="px-6 py-4 backdrop-blur" style={headerStyle}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {canShowImage(content.logoUrl) ? (
              <div
                className="flex h-11 items-center rounded-xl bg-white px-2.5 py-1 shadow-sm"
                style={{ border: `1px solid ${hexToRgba(primary, 0.2)}` }}
              >
                <Image
                  src={content.logoUrl}
                  alt={content.brandName}
                  width={130}
                  height={38}
                  unoptimized
                  onError={() => markBroken(content.logoUrl!)}
                  className="h-8 w-auto max-w-[130px] object-contain"
                />
              </div>
            ) : (
              <span
                className="flex h-10 w-10 items-center justify-center rounded-xl font-black shadow"
                style={{ backgroundColor: secondary, color: '#0F172A' }}
              >
                {monogram}
              </span>
            )}
            <div>
              <div className="text-base font-extrabold tracking-tight">{content.brandName}</div>
              <div className="text-[11px] opacity-75">{content.domain}</div>
            </div>
          </div>

          <nav className="hidden flex-wrap items-center gap-5 text-xs font-semibold md:flex">
            {content.navItems.slice(0, 6).map((item, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onSelectMockAction(`Điều hướng giữ nguyên link gốc: ${item.href}`)}
                className="opacity-85 transition hover:opacity-100"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => onSelectMockAction(theme.ctaLabel)}
            style={{
              background: `linear-gradient(135deg, ${secondary}, ${primary})`,
              color: '#FFFFFF',
            }}
            className="rounded-xl px-4 py-2 text-xs font-extrabold shadow-md transition hover:brightness-110"
          >
            {theme.ctaLabel}
          </button>
        </div>
      </header>

      {/* Brand Story Hero */}
      <section className="px-6 py-12 sm:py-16" style={heroStyle}>
        <div
          className={`mx-auto max-w-6xl items-center gap-10 ${
            theme.layoutMode === 'luxury-atelier'
              ? 'flex flex-col text-center'
              : 'grid lg:grid-cols-12'
          }`}
        >
          <div
            className={`space-y-5 ${
              theme.layoutMode === 'luxury-atelier' ? 'max-w-3xl items-center' : 'lg:col-span-7'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2 justify-center lg:justify-start">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
                style={{
                  backgroundColor: isLightHero ? hexToRgba(primary, 0.1) : 'rgba(255,255,255,0.16)',
                  color: isLightHero ? primary : '#FFFFFF',
                  border: `1px solid ${isLightHero ? hexToRgba(primary, 0.25) : 'rgba(255,255,255,0.3)'}`,
                }}
              >
                {theme.tier === 'EMAIL_UNLOCKED' ? (
                  <Crown className="h-3.5 w-3.5" style={{ color: secondary }} />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" style={{ color: secondary }} />
                )}
                {theme.label} • {theme.storyTitle}
              </span>
            </div>

            <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              {content.hero.headline}
            </h1>

            <p className="text-sm leading-relaxed opacity-90 sm:text-base">
              {content.hero.subheadline}
            </p>

            <div
              className={`flex flex-wrap items-center gap-3 pt-1 ${
                theme.layoutMode === 'luxury-atelier' ? 'justify-center' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectMockAction(theme.ctaLabel)}
                style={{
                  background: `linear-gradient(135deg, ${secondary} 0%, ${primary} 100%)`,
                  color: '#FFFFFF',
                }}
                className="inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-extrabold shadow-lg transition hover:brightness-110"
              >
                {theme.ctaLabel}
              </button>

              {content.contacts.phones[0] && (
                <span
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold backdrop-blur"
                  style={{
                    backgroundColor: isLightHero
                      ? '#FFFFFF'
                      : 'rgba(255,255,255,0.14)',
                    color: isLightHero ? '#0F172A' : '#FFFFFF',
                    border: `1px solid ${hexToRgba(primary, 0.2)}`,
                  }}
                >
                  <Phone className="h-4 w-4" style={{ color: secondary }} />
                  Hotline: {content.contacts.phones[0]}
                </span>
              )}
            </div>

            <div
              className={`flex flex-wrap gap-4 pt-2 text-xs opacity-85 ${
                theme.layoutMode === 'luxury-atelier' ? 'justify-center' : ''
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" style={{ color: secondary }} />
                Đồng bộ Logo &amp; Màu gốc
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-4 w-4" style={{ color: secondary }} />
                Bảo vệ WAF Edge 24/7
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Award className="h-4 w-4" style={{ color: secondary }} />
                Giữ 100% URL SEO cũ
              </span>
            </div>
          </div>

          <div className={theme.layoutMode === 'luxury-atelier' ? 'w-full max-w-3xl' : 'lg:col-span-5'}>
            {canShowImage(content.hero.heroImageUrl) ? (
              <div
                className="overflow-hidden rounded-3xl bg-white shadow-2xl"
                style={{ border: `2px solid ${hexToRgba(secondary, 0.45)}` }}
              >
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
              <div
                className="rounded-3xl p-6 shadow-xl backdrop-blur-md"
                style={{
                  background: isLightHero ? '#FFFFFF' : 'rgba(255,255,255,0.12)',
                  border: `1px solid ${hexToRgba(primary, 0.25)}`,
                }}
              >
                <div className="flex items-center justify-between border-b border-current/10 pb-4">
                  <span className="text-xs font-bold uppercase tracking-wider">
                    {content.brandName} • Brand Story
                  </span>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    style={{ backgroundColor: softTint, color: primary }}
                  >
                    {theme.storyTitle}
                  </span>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-4 text-center">
                  <div className="rounded-2xl p-4" style={{ backgroundColor: hexToRgba(primary, 0.08) }}>
                    <div className="text-2xl font-black" style={{ color: secondary }}>
                      &lt; 1.2s
                    </div>
                    <div className="mt-1 text-[11px] opacity-80">Tốc độ Edge Cache</div>
                  </div>
                  <div className="rounded-2xl p-4" style={{ backgroundColor: hexToRgba(primary, 0.08) }}>
                    <div className="text-2xl font-black">100%</div>
                    <div className="mt-1 text-[11px] opacity-80">Bảo toàn Link SEO</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Content Cards with Brand Storytelling */}
      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: primary }}
            >
              Câu chuyện Thương hiệu trên Dữ liệu Thực từ {content.domain}
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-[#0F172A]">
              Dịch vụ, Sản phẩm &amp; Chuyên mục Nổi bật
            </h2>
          </div>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
            style={{
              backgroundColor: softTint,
              color: primary,
              border: `1px solid ${hexToRgba(primary, 0.2)}`,
            }}
          >
            <Layers className="h-3.5 w-3.5" />
            {content.cards.length} hạng mục chuẩn hóa • {theme.label}
          </span>
        </div>

        {content.cards.length === 0 ? (
          <div
            className="rounded-2xl border p-8 text-center"
            style={{ backgroundColor: softTint, borderColor: hexToRgba(primary, 0.2) }}
          >
            <p className="text-sm text-slate-600">{content.metaDescription}</p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {content.cards.map((card, idx) => {
              const bentoLead =
                theme.layoutMode === 'bento-mosaic' && idx === 0 ? 'lg:col-span-2' : '';
              return (
                <article
                  key={idx}
                  className={`group flex flex-col overflow-hidden ${cardClass} ${bentoLead}`}
                  style={{ borderColor: hexToRgba(primary, 0.14) }}
                >
                  <div
                    className="relative h-44 w-full overflow-hidden"
                    style={{ backgroundColor: softTint }}
                  >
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
                        <Globe className="h-9 w-9" style={{ color: hexToRgba(primary, 0.55) }} />
                        <span className="text-xs font-bold" style={{ color: primary }}>
                          {card.tag}
                        </span>
                      </div>
                    )}
                    {card.priceText && (
                      <span
                        className="absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-extrabold shadow"
                        style={{ backgroundColor: secondary, color: '#0F172A' }}
                      >
                        {card.priceText}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <span
                      className="w-fit rounded-md px-2.5 py-0.5 text-[11px] font-bold"
                      style={{ backgroundColor: softTint, color: primary }}
                    >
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
                      style={{ color: primary }}
                      className="mt-4 inline-flex items-center gap-1 text-xs font-bold hover:opacity-80"
                    >
                      Tìm hiểu chi tiết
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {content.highlights.length > 0 && (
          <div
            className="mt-10 rounded-2xl border bg-white p-6"
            style={{ borderColor: hexToRgba(primary, 0.16) }}
          >
            <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: primary }}>
              Giá trị Cốt lõi từ Nội dung Gốc
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {content.highlights.map((h, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: secondary }} />
                  <span>{h}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Brand Footer Anchored in Signature Primary Color */}
      <footer className="px-6 py-10" style={{ backgroundColor: primary, color: contrastInk }}>
        <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-3">
          <div>
            <div className="text-base font-extrabold">{content.brandName}</div>
            <p className="mt-2 text-xs opacity-85">
              Phiên bản nâng cấp trải nghiệm qua lớp biên SO GIÁ — bảo toàn logo, màu sắc thương hiệu và 100% dữ liệu gốc tại {content.domain}.
            </p>
          </div>
          <div className="space-y-2 text-xs">
            <div className="font-bold">Thông tin Liên hệ Chính thức</div>
            {content.contacts.phones.map((p, i) => (
              <div key={i} className="flex items-center gap-2 opacity-90">
                <Phone className="h-3.5 w-3.5" style={{ color: secondary }} />
                {p}
              </div>
            ))}
            {content.contacts.emails.map((em, i) => (
              <div key={i} className="flex items-center gap-2 opacity-90">
                <Mail className="h-3.5 w-3.5" style={{ color: secondary }} />
                {em}
              </div>
            ))}
            {content.contacts.addresses.map((addr, i) => (
              <div key={i} className="flex items-start gap-2 opacity-90">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: secondary }} />
                <span>{addr}</span>
              </div>
            ))}
          </div>
          <div className="rounded-xl bg-black/20 p-4 text-xs backdrop-blur">
            <div className="flex items-center gap-2 font-bold" style={{ color: secondary }}>
              <ShieldCheck className="h-4 w-4" />
              Chứng nhận An toàn Edge WAF SO GIÁ
            </div>
            <p className="mt-1.5 opacity-85">
              Mọi thao tác gửi biểu mẫu &amp; thanh toán trong Sandbox đều được khóa an toàn để bạn tự do trải nghiệm giao diện.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
