'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  FileText,
  Globe,
  Mail,
  MapPin,
  Newspaper,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import type {
  BrandPaletteDto,
  CrawledAssetDto,
  IndustryVerticalDto,
} from '../lib/api-client';

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return `rgba(15, 76, 129, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Sample demo dataset ONLY used inside Admin Template Factory QA preview
 * or Home Page Showroom Demo preview (explicitly labeled as sample demo data).
 * Real customer sync projects (/p/SG-XXXXXX) NEVER use this helper.
 */
export function buildSampleIndustryAsset(industry: IndustryVerticalDto): CrawledAssetDto {
  const presets: Record<
    IndustryVerticalDto,
    {
      domain: string;
      brandName: string;
      primary: string;
      secondary: string;
      headline: string;
      subheadline: string;
      menus: string[];
      products: Array<{ title: string; desc: string; price: string | null; tag: string }>;
      articles: Array<{ title: string; summary: string; date: string }>;
      phone: string;
      email: string;
      address: string;
      taxId: string;
    }
  > = {
    HEALTHCARE: {
      domain: 'demo-phongkham.vn',
      brandName: 'Phòng khám Đa khoa Quốc tế Demo',
      primary: '#0D6E6E',
      secondary: '#F59E0B',
      headline: 'Chăm sóc Sức khỏe Toàn diện Chuẩn Quốc tế',
      subheadline:
        'Đội ngũ bác sĩ chuyên khoa giàu kinh nghiệm, trang thiết bị chẩn đoán hiện đại và quy trình thăm khám minh bạch.',
      menus: ['Chuyên khoa', 'Gói khám', 'Đội ngũ Bác sĩ', 'Tin Y khoa', 'Liên hệ'],
      products: [
        {
          title: 'Gói Khám Tổng Quát Tiêu Chuẩn',
          desc: 'Tầm soát 28 chỉ số sinh hóa, siêu âm ổ bụng tổng quát và tư vấn chuyên sâu.',
          price: '1.890.000đ',
          tag: 'Gói khám',
        },
        {
          title: 'Chuyên khoa Tim mạch & Nội tổng quát',
          desc: 'Điện tâm đồ, siêu âm Doppler tim và phác đồ dự phòng cá nhân hóa.',
          price: '950.000đ',
          tag: 'Chuyên khoa',
        },
        {
          title: 'Tầm soát Ung thư Toàn diện',
          desc: 'Xét nghiệm dấu ấn ung thư chuẩn quốc tế cùng chẩn đoán hình ảnh độ phân giải cao.',
          price: '4.200.000đ',
          tag: 'Gói khám cao cấp',
        },
      ],
      articles: [
        {
          title: '5 dấu hiệu cần kiểm tra sức khỏe định kỳ mỗi 6 tháng',
          summary: 'Khuyến nghị từ hội đồng chuyên môn về theo dõi huyết áp, đường huyết và mỡ máu.',
          date: '15/11/2026',
        },
      ],
      phone: '1900 6868',
      email: 'cskh@demo-phongkham.vn',
      address: '128 Nguyễn Thị Minh Khai, Quận 3, TP. Hồ Chí Minh',
      taxId: '0314567890',
    },
    RETAIL: {
      domain: 'demo-thuongmai.vn',
      brandName: 'Hệ thống Bán lẻ & Nội thất Demo',
      primary: '#1E3A8A',
      secondary: '#F59E0B',
      headline: 'Bộ Sưu Tập Thiết Kế & Sản Phẩm Chủ Lực 2026',
      subheadline:
        'Sản phẩm chính hãng bảo hành dài hạn, niêm yết giá minh bạch và giao lắp nhanh toàn quốc.',
      menus: ['Sản phẩm', 'Dự án', 'Bảng giá', 'Khuyến mãi', 'Showroom'],
      products: [
        {
          title: 'Bộ Sofa Phòng Khách Chuẩn Bắc Âu',
          desc: 'Khung gỗ sồi tự nhiên kết hợp nệm chống xẹp lún bảo hành 5 năm.',
          price: '18.500.000đ',
          tag: 'Sản phẩm nổi bật',
        },
        {
          title: 'Combo Thiết bị Nhà Bếp Thông Minh',
          desc: 'Tiết kiệm điện năng chuẩn châu Âu, lắp đặt trọn gói tại nhà.',
          price: '12.900.000đ',
          tag: 'Ưu đãi tháng',
        },
        {
          title: 'Gói Thi Công Hoàn Thiện Căn Hộ 2PN',
          desc: 'Thiết kế 3D theo mặt bằng thực tế, cam kết tiến độ 25 ngày.',
          price: '145.000.000đ',
          tag: 'Trọn gói',
        },
      ],
      articles: [
        {
          title: 'Kinh nghiệm chọn vật liệu bền đẹp cho nhà phố hiện đại',
          summary: 'So sánh độ bền, chi phí bảo trì và thẩm mỹ giữa các dòng gỗ công nghiệp.',
          date: '10/11/2026',
        },
      ],
      phone: '0909 888 666',
      email: 'sales@demo-thuongmai.vn',
      address: '45 Nguyễn Văn Linh, Quận 7, TP. Hồ Chí Minh',
      taxId: '0319876543',
    },
    EDUCATION: {
      domain: 'demo-hocvien.edu.vn',
      brandName: 'Học viện Đào tạo Quốc tế Demo',
      primary: '#1D4ED8',
      secondary: '#F59E0B',
      headline: 'Kiến Tạo Lộ Trình Học Tập & Chứng Chỉ Quốc Tế',
      subheadline:
        'Chương trình đào tạo thực chiến cùng giảng viên đầu ngành, cam kết đầu ra và đồng hành 1:1.',
      menus: ['Chương trình', 'Lịch khai giảng', 'Giảng viên', 'Học bổng', 'Liên hệ'],
      products: [
        {
          title: 'Lộ trình Anh ngữ Học thuật IELTS 7.0+',
          desc: 'Phương pháp phản xạ chuẩn hóa kết hợp luyện đề thích ứng theo năng lực.',
          price: '8.900.000đ',
          tag: 'Khóa học',
        },
        {
          title: 'Chương trình Quản trị Kinh doanh Thực hành',
          desc: 'Tình huống doanh nghiệp thực tế, kết nối mạng lưới cựu học viên toàn quốc.',
          price: '14.500.000đ',
          tag: 'Đào tạo doanh nghiệp',
        },
      ],
      articles: [
        {
          title: 'Thông báo lịch khai giảng khóa mới tháng 12/2026',
          summary: 'Ưu đãi học bổng dành cho học viên đăng ký sớm trước ngày 30.',
          date: '18/11/2026',
        },
      ],
      phone: '028 7300 9999',
      email: 'tuyensinh@demo-hocvien.edu.vn',
      address: '210 Điện Biên Phủ, Quận Bình Thạnh, TP. Hồ Chí Minh',
      taxId: '0312223344',
    },
    PORTAL: {
      domain: 'demo-congthongtin.vn',
      brandName: 'Cổng Thông tin & Hiệp hội Demo',
      primary: '#0F4C81',
      secondary: '#D97706',
      headline: 'Cổng Thông Tin Chính Thống, Văn Bản & Sự Kiện Ngành',
      subheadline:
        'Cập nhật liên tục tin tức kinh tế, chính sách mới và tài liệu tra cứu chuẩn xác dành cho hội viên.',
      menus: ['Thời sự', 'Văn bản', 'Hội viên', 'Sự kiện', 'Liên hệ'],
      products: [
        {
          title: 'Chuyên mục Văn bản Pháp quy & Hướng dẫn',
          desc: 'Tổng hợp đầy đủ nghị định, thông tư hướng dẫn mới nhất có hiệu lực.',
          price: null,
          tag: 'Tra cứu',
        },
        {
          title: 'Diễn đàn Kết nối Doanh nghiệp Hội viên',
          desc: 'Cập nhật lịch hội thảo xúc tiến thương mại và hợp tác quốc tế.',
          price: null,
          tag: 'Hoạt động',
        },
      ],
      articles: [
        {
          title: 'Hội nghị Chuyển đổi số & An toàn thông tin năm 2026',
          summary: 'Hơn 500 doanh nghiệp tham gia thảo luận giải pháp bảo mật lớp biên.',
          date: '19/11/2026',
        },
      ],
      phone: '024 3822 5566',
      email: 'banbientap@demo-congthongtin.vn',
      address: 'Số 18 Lý Thường Kiệt, Quận Hoàn Kiếm, Hà Nội',
      taxId: '0101122334',
    },
    CORPORATE: {
      domain: 'demo-doanhnghiep.vn',
      brandName: 'Tập đoàn Giải pháp Doanh nghiệp Demo',
      primary: '#0F4C81',
      secondary: '#F59E0B',
      headline: 'Đối Tác Chiến Lược Nâng Tầm Vận Hành Doanh Nghiệp',
      subheadline:
        'Cung cấp giải pháp công nghệ, tư vấn triển khai và dịch vụ kỹ thuật chuẩn quốc tế cho hơn 1.200 doanh nghiệp.',
      menus: ['Giới thiệu', 'Giải pháp', 'Dự án', 'Tin tức', 'Liên hệ'],
      products: [
        {
          title: 'Giải pháp Tự động hóa Quy trình Vận hành',
          desc: 'Tối ưu năng suất quản trị, kết nối dữ liệu xuyên suốt nhiều chi nhánh.',
          price: null,
          tag: 'Giải pháp lõi',
        },
        {
          title: 'Dịch vụ Tư vấn & Bảo trì Hệ thống 24/7',
          desc: 'Cam kết SLA 99.95% cùng đội ngũ kỹ sư chuyên trách phản hồi trong 15 phút.',
          price: null,
          tag: 'Dịch vụ',
        },
        {
          title: 'Hạ tầng Điện toán & Bảo mật Doanh nghiệp',
          desc: 'Tuân thủ chuẩn bảo vệ dữ liệu cá nhân và phòng thủ đa lớp.',
          price: null,
          tag: 'Hạ tầng',
        },
      ],
      articles: [
        {
          title: 'Báo cáo xu hướng số hóa khối SME Việt Nam 2026',
          summary: 'Phân tích chi tiết hiệu quả đầu tư công nghệ và bảo mật website.',
          date: '14/11/2026',
        },
      ],
      phone: '028 6688 9900',
      email: 'info@demo-doanhnghiep.vn',
      address: 'Tầng 12, Tòa nhà trung tâm, Quận 1, TP. Hồ Chí Minh',
      taxId: '0315556677',
    },
  };

  const p = presets[industry] ?? presets.CORPORATE;
  return {
    id: `sample-${industry}`,
    domain: p.domain,
    originUrl: `https://${p.domain}/`,
    brandName: p.brandName,
    logoUrl: null,
    faviconUrl: null,
    brandPalette: {
      primaryColor: p.primary,
      secondaryColor: p.secondary,
      backgroundTint: '#F4F7FB',
      contrastText: '#FFFFFF',
      source: 'DEMO_PRESET',
    },
    heroData: {
      headline: p.headline,
      subheadline: p.subheadline,
      heroImageUrl: null,
      ctaText: 'Xem thông tin chi tiết',
      ctaHref: `https://${p.domain}/`,
    },
    rawMenus: p.menus.map((m, idx) => ({
      label: m,
      href: `https://${p.domain}/muc-${idx + 1}`,
      originalHref: `/muc-${idx + 1}`,
    })),
    rawProductsServices: p.products.map((item, idx) => ({
      title: item.title,
      description: item.desc,
      imageUrl: null,
      priceText: item.price,
      href: `https://${p.domain}/dich-vu-${idx + 1}`,
      tag: item.tag,
    })),
    rawArticles: p.articles.map((a, idx) => ({
      title: a.title,
      summary: a.summary,
      imageUrl: null,
      href: `https://${p.domain}/tin-tuc-${idx + 1}`,
      publishedHint: a.date,
    })),
    rawHighlights: [
      'Bảo toàn 100% đường dẫn gốc & thứ hạng SEO hiện tại',
      'Đồng bộ dữ liệu thực tế từ hệ thống gốc — tuyệt đối không tự sinh nội dung giả',
    ],
    contactInfo: {
      phones: [p.phone],
      emails: [p.email],
      addresses: [p.address],
      taxId: p.taxId,
    },
    urlMappings: [],
  };
}

export default function CuratedTemplateRenderer({
  layoutMode,
  templateCode,
  templateName,
  asset,
  isDemoMode = false,
}: {
  layoutMode: string;
  templateCode: string;
  templateName: string;
  asset: CrawledAssetDto;
  isDemoMode?: boolean;
}) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const palette: BrandPaletteDto = asset.brandPalette?.primaryColor
    ? asset.brandPalette
    : {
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

  const markBroken = (url: string) => {
    setFailedImages((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };
  const canShowImage = (url: string | null | undefined): url is string =>
    Boolean(url && !failedImages[url]);

  const isLightHeader =
    layoutMode === 'soft-neumorph' ||
    layoutMode === 'nordic-minimal' ||
    layoutMode === 'luxury-atelier' ||
    layoutMode === 'care-sanctuary';

  const headerStyle: React.CSSProperties = isLightHeader
    ? {
        background: 'rgba(255,255,255,0.95)',
        color: '#0F172A',
        borderBottom: `2px solid ${hexToRgba(primary, 0.16)}`,
      }
    : {
        background: primary,
        color: contrastInk,
        borderBottom: '1px solid rgba(255,255,255,0.14)',
      };

  const heroStyle: React.CSSProperties = (() => {
    if (layoutMode === 'soft-neumorph') {
      return {
        background: `linear-gradient(145deg, #F3F7FC 0%, ${softTint} 100%)`,
        color: '#0F172A',
      };
    }
    if (layoutMode === 'nordic-minimal' || layoutMode === 'luxury-atelier') {
      return {
        background: `linear-gradient(180deg, #FFFFFF 0%, ${softTint} 100%)`,
        color: '#0F172A',
      };
    }
    if (layoutMode === 'care-sanctuary') {
      return {
        background: `linear-gradient(135deg, ${softTint} 0%, #FFFFFF 55%, ${hexToRgba(secondary, 0.14)} 100%)`,
        color: '#0F172A',
      };
    }
    if (layoutMode === 'aurora-aura') {
      return {
        background: `radial-gradient(circle at 18% 22%, ${secondary} 0%, ${primary} 56%, #0F172A 100%)`,
        color: '#FFFFFF',
      };
    }
    if (layoutMode === 'executive-split') {
      return {
        background: `linear-gradient(110deg, ${primary} 0%, ${primary} 58%, ${secondary} 100%)`,
        color: contrastInk,
      };
    }
    return {
      background: `linear-gradient(135deg, ${primary} 0%, ${hexToRgba(primary, 0.88)} 62%, ${hexToRgba(secondary, 0.84)} 100%)`,
      color: contrastInk,
    };
  })();

  const canvasBg =
    layoutMode === 'soft-neumorph'
      ? '#E9EEF5'
      : layoutMode === 'aurora-aura'
        ? softTint
        : '#F8FAFC';

  const cardClass =
    layoutMode === 'soft-neumorph'
      ? 'sg-neu-card rounded-3xl transition hover:-translate-y-0.5'
      : 'rounded-2xl border bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg';

  const monogram = (asset.brandName || asset.domain).slice(0, 2).toUpperCase();
  const menus = asset.rawMenus ?? [];
  const products = asset.rawProductsServices ?? [];
  const articles = asset.rawArticles ?? [];
  const highlights = asset.rawHighlights ?? [];
  const contacts = asset.contactInfo ?? { phones: [], emails: [], addresses: [], taxId: null };
  const hasAnyContact =
    (contacts.phones?.length ?? 0) > 0 ||
    (contacts.emails?.length ?? 0) > 0 ||
    (contacts.addresses?.length ?? 0) > 0 ||
    Boolean(contacts.taxId);

  const hasHeroImage = canShowImage(asset.heroData?.heroImageUrl);

  return (
    <div className="min-h-full text-[#0F172A]" style={{ backgroundColor: canvasBg }}>
      {isDemoMode && (
        <div
          className="flex items-center justify-between px-5 py-2 text-[11px] font-bold"
          style={{ backgroundColor: '#0F172A', color: '#FDE68A' }}
        >
          <span>
            Dữ liệu mô phỏng kiểm định mẫu [{templateCode}] — {templateName}
          </span>
          <span>Khi đồng bộ thật sẽ chỉ hiển thị 100% dữ liệu gốc (Zero-Hallucination)</span>
        </div>
      )}

      {/* Slot 1 & 2: Brand Header + Canonical Navigation Menus */}
      <header className="px-6 py-4 backdrop-blur" style={headerStyle}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <a
            href={asset.originUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3"
          >
            {canShowImage(asset.logoUrl) ? (
              <div
                className="flex h-11 items-center rounded-xl bg-white px-2.5 py-1 shadow-sm"
                style={{ border: `1px solid ${hexToRgba(primary, 0.2)}` }}
              >
                <Image
                  src={asset.logoUrl}
                  alt={asset.brandName}
                  width={130}
                  height={38}
                  unoptimized
                  onError={() => markBroken(asset.logoUrl!)}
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
              <div className="text-base font-extrabold tracking-tight">{asset.brandName}</div>
              <div className="text-[11px] opacity-75">{asset.domain}</div>
            </div>
          </a>

          {/* Zero-Hallucination: Only render nav if origin actually had menu links */}
          {menus.length > 0 && (
            <nav className="flex flex-wrap items-center gap-4 text-xs font-semibold">
              {menus.slice(0, 7).map((item, i) => (
                <a
                  key={`${item.href}-${i}`}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="opacity-85 transition hover:opacity-100 hover:underline"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          )}
        </div>
      </header>

      {/* Slot 3: Deterministic Hero Banner */}
      <section className="px-6 py-12 sm:py-16" style={heroStyle}>
        <div
          className={`mx-auto max-w-6xl items-center gap-10 ${
            layoutMode === 'luxury-atelier' || !hasHeroImage
              ? 'flex flex-col text-center'
              : 'grid lg:grid-cols-12'
          }`}
        >
          <div
            className={`space-y-4 ${
              layoutMode === 'luxury-atelier' || !hasHeroImage
                ? 'max-w-3xl items-center'
                : 'lg:col-span-7'
            }`}
          >
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              {asset.heroData?.headline || asset.brandName}
            </h1>

            {asset.heroData?.subheadline && (
              <p className="text-sm leading-relaxed opacity-90 sm:text-base">
                {asset.heroData.subheadline}
              </p>
            )}

            {/* Zero-Hallucination: Only render CTA if origin had an actual CTA link & label */}
            {asset.heroData?.ctaText && asset.heroData?.ctaHref && (
              <div
                className={`flex flex-wrap items-center gap-3 pt-2 ${
                  layoutMode === 'luxury-atelier' || !hasHeroImage ? 'justify-center' : ''
                }`}
              >
                <a
                  href={asset.heroData.ctaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    background: `linear-gradient(135deg, ${secondary} 0%, ${primary} 100%)`,
                    color: '#FFFFFF',
                  }}
                  className="inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-extrabold shadow-lg transition hover:brightness-110"
                >
                  {asset.heroData.ctaText}
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                {contacts.phones?.[0] && (
                  <a
                    href={`tel:${contacts.phones[0].replace(/[^\d+]/g, '')}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-white/90 px-4 py-3 text-xs font-bold text-slate-900 shadow"
                  >
                    <Phone className="h-4 w-4" style={{ color: primary }} />
                    {contacts.phones[0]}
                  </a>
                )}
              </div>
            )}
          </div>

          {hasHeroImage && asset.heroData.heroImageUrl && (
            <div className={layoutMode === 'luxury-atelier' ? 'w-full max-w-3xl' : 'lg:col-span-5'}>
              <div
                className="overflow-hidden rounded-3xl bg-white shadow-2xl"
                style={{ border: `2px solid ${hexToRgba(secondary, 0.45)}` }}
              >
                <Image
                  src={asset.heroData.heroImageUrl}
                  alt={asset.brandName}
                  width={900}
                  height={560}
                  unoptimized
                  onError={() => markBroken(asset.heroData.heroImageUrl!)}
                  className="h-64 w-full object-cover sm:h-80"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Slot 4: Products & Services Grid — STRICTLY HIDDEN if origin has none */}
      {products.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 py-12">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: primary }}>
                Dữ liệu Đồng bộ từ {asset.domain}
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-[#0F172A]">
                Sản phẩm &amp; Dịch vụ ({products.length})
              </h2>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((item, idx) => {
              const bentoLead = layoutMode === 'bento-mosaic' && idx === 0 ? 'lg:col-span-2' : '';
              return (
                <article
                  key={`${item.href}-${idx}`}
                  className={`group flex flex-col overflow-hidden ${cardClass} ${bentoLead}`}
                  style={{ borderColor: hexToRgba(primary, 0.14) }}
                >
                  {canShowImage(item.imageUrl) ? (
                    <div
                      className="relative h-48 w-full overflow-hidden"
                      style={{ backgroundColor: softTint }}
                    >
                      <Image
                        src={item.imageUrl}
                        alt={item.title}
                        width={600}
                        height={340}
                        unoptimized
                        onError={() => markBroken(item.imageUrl!)}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      {item.priceText && (
                        <span
                          className="absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-extrabold shadow"
                          style={{ backgroundColor: secondary, color: '#0F172A' }}
                        >
                          {item.priceText}
                        </span>
                      )}
                    </div>
                  ) : (
                    item.priceText && (
                      <div className="px-5 pt-5">
                        <span
                          className="inline-block rounded-full px-3 py-1 text-xs font-extrabold"
                          style={{ backgroundColor: secondary, color: '#0F172A' }}
                        >
                          {item.priceText}
                        </span>
                      </div>
                    )
                  )}

                  <div className="flex flex-1 flex-col p-5">
                    <span
                      className="w-fit rounded-md px-2.5 py-0.5 text-[11px] font-bold"
                      style={{ backgroundColor: softTint, color: primary }}
                    >
                      {item.tag}
                    </span>
                    <h3 className="mt-2.5 line-clamp-2 text-base font-bold text-[#0F172A]">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-slate-600">
                        {item.description}
                      </p>
                    )}
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: primary }}
                      className="mt-4 inline-flex items-center gap-1 text-xs font-bold hover:underline"
                    >
                      Mở trang đích gốc
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Slot 5: News & Articles Feed — STRICTLY HIDDEN if origin has none */}
      {articles.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 pb-12">
          <div className="mb-6 flex items-center gap-2">
            <Newspaper className="h-5 w-5" style={{ color: primary }} />
            <h2 className="text-xl font-extrabold text-[#0F172A]">
              Tin tức &amp; Bài viết ({articles.length})
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {articles.map((art, idx) => (
              <article
                key={`${art.href}-${idx}`}
                className={`flex flex-col overflow-hidden ${cardClass}`}
                style={{ borderColor: hexToRgba(primary, 0.14) }}
              >
                {canShowImage(art.imageUrl) && (
                  <div className="h-40 w-full overflow-hidden" style={{ backgroundColor: softTint }}>
                    <Image
                      src={art.imageUrl}
                      alt={art.title}
                      width={560}
                      height={280}
                      unoptimized
                      onError={() => markBroken(art.imageUrl!)}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-5">
                  {art.publishedHint && (
                    <span className="text-[11px] font-bold text-slate-400">{art.publishedHint}</span>
                  )}
                  <h3 className="mt-1 line-clamp-2 text-sm font-bold text-slate-900">
                    {art.title}
                  </h3>
                  {art.summary && (
                    <p className="mt-2 line-clamp-3 flex-1 text-xs text-slate-600">{art.summary}</p>
                  )}
                  <a
                    href={art.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: primary }}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-bold hover:underline"
                  >
                    Đọc bài gốc <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Slot 6: Real Extracted Highlights — STRICTLY HIDDEN if origin has none */}
      {highlights.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 pb-12">
          <div
            className="rounded-2xl border bg-white p-6"
            style={{ borderColor: hexToRgba(primary, 0.16) }}
          >
            <h3 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: primary }}>
              Thông tin Nổi bật Trích xuất Từ Trang Gốc
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {highlights.map((h, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: secondary }} />
                  <span>{h}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Slot 7: Contact Footer — ONLY displays real extracted fields (zero fake fallback text) */}
      <footer className="px-6 py-10" style={{ backgroundColor: primary, color: contrastInk }}>
        <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2 text-base font-extrabold">
              <Building2 className="h-4 w-4" style={{ color: secondary }} />
              {asset.brandName}
            </div>
            <a
              href={asset.originUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs opacity-85 hover:underline"
            >
              <Globe className="h-3.5 w-3.5" />
              {asset.domain}
            </a>
          </div>

          {hasAnyContact && (
            <div className="space-y-2 text-xs">
              <div className="font-bold">Thông tin Liên hệ &amp; Pháp lý</div>
              {contacts.phones?.map((p, i) => (
                <div key={i} className="flex items-center gap-2 opacity-90">
                  <Phone className="h-3.5 w-3.5" style={{ color: secondary }} />
                  <a href={`tel:${p.replace(/[^\d+]/g, '')}`} className="hover:underline">
                    {p}
                  </a>
                </div>
              ))}
              {contacts.emails?.map((em, i) => (
                <div key={i} className="flex items-center gap-2 opacity-90">
                  <Mail className="h-3.5 w-3.5" style={{ color: secondary }} />
                  <a href={`mailto:${em}`} className="hover:underline">
                    {em}
                  </a>
                </div>
              ))}
              {contacts.addresses?.map((addr, i) => (
                <div key={i} className="flex items-start gap-2 opacity-90">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: secondary }} />
                  <span>{addr}</span>
                </div>
              ))}
              {contacts.taxId && (
                <div className="flex items-center gap-2 opacity-90">
                  <FileText className="h-3.5 w-3.5" style={{ color: secondary }} />
                  <span>MST: {contacts.taxId}</span>
                </div>
              )}
            </div>
          )}

          <div className="rounded-xl bg-black/20 p-4 text-xs backdrop-blur">
            <div className="flex items-center gap-2 font-bold" style={{ color: secondary }}>
              <ShieldCheck className="h-4 w-4" />
              SO GIÁ Curated Template • {templateCode}
            </div>
            <p className="mt-1.5 opacity-85">
              Bản dựng đồng bộ 100% từ dữ liệu thực của {asset.domain} — giữ nguyên toàn bộ đường dẫn gốc và không sinh nội dung giả.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
