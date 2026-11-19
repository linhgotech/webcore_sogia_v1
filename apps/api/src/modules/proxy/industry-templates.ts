import type { BrandPalette, StructuredSiteContent } from './dom-extractor';

export interface StoryThemeDefinition {
  key: string;
  name: string;
  storyTitle: string;
  description: string;
  tier: 'FREE' | 'EMAIL_UNLOCKED';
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

export const STORY_THEMES: readonly StoryThemeDefinition[] = [
  {
    key: 'modern-corporate-v1',
    name: 'Di sản Thương hiệu',
    storyTitle: 'Brand Heritage Classic',
    description: 'Tôn vinh dấu ấn logo và hệ màu nhận diện cốt lõi theo bố cục chuẩn mực doanh nghiệp.',
    tier: 'FREE',
    layoutMode: 'classic-split',
  },
  {
    key: 'modern-clinic-v1',
    name: 'Niềm tin & Chuyên môn',
    storyTitle: 'Care & Trust Sanctuary',
    description: 'Thẩm mỹ tinh khiết, dịu mắt, nâng cao uy tín dịch vụ và trải nghiệm đặt lịch.',
    tier: 'FREE',
    layoutMode: 'care-sanctuary',
  },
  {
    key: 'retail-fast-v2',
    name: 'Tâm điểm Chuyển đổi',
    storyTitle: 'Commerce Spotlight',
    description: 'Nổi bật sản phẩm chủ lực bằng điểm nhấn màu phụ thương hiệu và lưới thẻ tối ưu mua sắm.',
    tier: 'FREE',
    layoutMode: 'commerce-spotlight',
  },
  {
    key: 'edu-portal-v1',
    name: 'Hành trình Tri thức',
    storyTitle: 'Academy Storyteller',
    description: 'Kể câu chuyện giá trị qua lộ trình nội dung mạch lạc, truyền cảm hứng tin cậy.',
    tier: 'FREE',
    layoutMode: 'academy-story',
  },
  {
    key: 'portal-clean-v1',
    name: 'Nhịp đập Thông tin',
    storyTitle: 'Clean Editorial Pulse',
    description: 'Sắp xếp tin tức và chuyên mục đa tầng rõ ràng theo màu nhận diện chủ đạo.',
    tier: 'FREE',
    layoutMode: 'editorial-pulse',
  },
  {
    key: 'soft-neumorph-story-v1',
    name: 'Ánh sáng Soft-UI',
    storyTitle: 'Glossy Soft-UI Signature',
    description: 'Phong cách nổi khối Soft-UI sáng bóng đồng bộ sắc độ thương hiệu độc bản.',
    tier: 'EMAIL_UNLOCKED',
    layoutMode: 'soft-neumorph',
  },
  {
    key: 'executive-split-v1',
    name: 'Khát vọng Tiên phong',
    storyTitle: 'Executive Editorial Split',
    description: 'Bố cục bất đối xứng đẳng cấp, nhấn mạnh tuyên ngôn thương hiệu cạnh logo chính thống.',
    tier: 'EMAIL_UNLOCKED',
    layoutMode: 'executive-split',
  },
  {
    key: 'luxury-boutique-v1',
    name: 'Tinh hoa Độc bản',
    storyTitle: 'Luxury Brand Atelier',
    description: 'Khoảng thở tinh tế kiểu triển lãm, khung viền kép mang sắc màu nguyên bản doanh nghiệp.',
    tier: 'EMAIL_UNLOCKED',
    layoutMode: 'luxury-atelier',
  },
  {
    key: 'service-concierge-v1',
    name: 'Đồng hành Tận tâm',
    storyTitle: 'Concierge Journey',
    description: 'Trình bày cam kết dịch vụ, hotline và điểm chạm tư vấn nổi bật ngay đầu trang.',
    tier: 'EMAIL_UNLOCKED',
    layoutMode: 'concierge-journey',
  },
  {
    key: 'bento-showcase-v1',
    name: 'Hệ sinh thái Đa điểm chạm',
    storyTitle: 'Bento Modular Grid',
    description: 'Khối Bento hiện đại kết hợp thông số tin cậy, sản phẩm tiêu biểu và câu chuyện thương hiệu.',
    tier: 'EMAIL_UNLOCKED',
    layoutMode: 'bento-mosaic',
  },
  {
    key: 'nordic-minimal-v1',
    name: 'Tối giản Bắc Âu',
    storyTitle: 'Nordic Whisper Story',
    description: 'Đường nét tối giản, tập trung tuyệt đối vào hình ảnh sản phẩm và logo doanh nghiệp.',
    tier: 'EMAIL_UNLOCKED',
    layoutMode: 'nordic-minimal',
  },
  {
    key: 'aurora-impact-v1',
    name: 'Bứt phá Tương lai',
    storyTitle: 'Aurora Brand Aura',
    description: 'Hào quang gradient hòa quyện từ sắc màu gốc doanh nghiệp tạo ấn tượng hiện đại mạnh mẽ.',
    tier: 'EMAIL_UNLOCKED',
    layoutMode: 'aurora-aura',
  },
] as const;

export const FREE_STORY_THEME_KEYS = STORY_THEMES.filter((t) => t.tier === 'FREE').map((t) => t.key);

export function isFreeStoryTheme(templateKey: string): boolean {
  return FREE_STORY_THEME_KEYS.includes(templateKey);
}

export function resolveEffectiveBrandPalette(
  content: Partial<StructuredSiteContent> | null | undefined,
  themeTokens?: Record<string, unknown> | null
): BrandPalette {
  if (content?.brandPalette?.primaryColor) {
    return content.brandPalette;
  }
  const tokenPrimary =
    typeof themeTokens?.primaryColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(themeTokens.primaryColor)
      ? themeTokens.primaryColor
      : '#0F4C81';
  const tokenAccent =
    typeof themeTokens?.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(themeTokens.accentColor)
      ? themeTokens.accentColor
      : '#F59E0B';
  return {
    primaryColor: tokenPrimary,
    secondaryColor: tokenAccent,
    backgroundTint: '#F4F7FB',
    contrastText: '#FFFFFF',
    source: 'BRAND_FALLBACK',
  };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return `rgba(15, 76, 129, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function renderLuxuryIndustryHtml(
  content: StructuredSiteContent,
  opts: {
    templateKey: string;
    customCss?: string;
    injectJsonLd?: boolean;
    antiPhishingBadge?: boolean;
  }
): string {
  const theme = STORY_THEMES.find((t) => t.key === opts.templateKey) ?? STORY_THEMES[0];
  const brand = resolveEffectiveBrandPalette(content);

  const primary = brand.primaryColor;
  const secondary = brand.secondaryColor;
  const softTint = brand.backgroundTint || '#F4F7FB';
  const primaryContrast = brand.contrastText || '#FFFFFF';
  const primaryGlow = hexToRgba(primary, 0.2);
  const secondaryGlow = hexToRgba(secondary, 0.22);

  const isLightHeader =
    theme.layoutMode === 'soft-neumorph' ||
    theme.layoutMode === 'nordic-minimal' ||
    theme.layoutMode === 'luxury-atelier';

  const headerCss = isLightHeader
    ? `background:rgba(255,255,255,0.92);color:#0F172A;border-bottom:2px solid ${hexToRgba(primary, 0.16)};`
    : `background:${primary};color:${primaryContrast};border-bottom:1px solid rgba(255,255,255,0.14);`;

  const navLinkColor = isLightHeader ? '#1E293B' : primaryContrast;

  let heroBgCss = `background:linear-gradient(135deg, ${primary} 0%, ${hexToRgba(primary, 0.86)} 58%, ${hexToRgba(secondary, 0.82)} 100%);color:${primaryContrast};`;
  let bodyBgCss = '#F8FAFC';
  let cardStyleCss = `background:#FFFFFF;border:1px solid ${hexToRgba(primary, 0.12)};border-radius:18px;box-shadow:0 10px 30px rgba(15,23,42,0.06);`;

  if (theme.layoutMode === 'soft-neumorph') {
    bodyBgCss = '#E9EEF5';
    heroBgCss = `background:linear-gradient(145deg,#F3F7FC,${softTint});color:#0F172A;border-bottom:1px solid rgba(255,255,255,0.9);`;
    cardStyleCss = `background:#EEF2F7;border:1px solid rgba(255,255,255,0.85);border-radius:24px;box-shadow:9px 9px 20px rgba(163,177,198,0.45),-9px -9px 20px rgba(255,255,255,0.9);`;
  } else if (theme.layoutMode === 'nordic-minimal' || theme.layoutMode === 'luxury-atelier') {
    bodyBgCss = '#FAFBFD';
    heroBgCss = `background:linear-gradient(180deg, #FFFFFF 0%, ${softTint} 100%);color:#0F172A;border-bottom:2px solid ${hexToRgba(primary, 0.14)};`;
    cardStyleCss = `background:#FFFFFF;border:1px solid ${hexToRgba(primary, 0.18)};border-radius:14px;box-shadow:0 4px 18px rgba(15,23,42,0.04);`;
  } else if (theme.layoutMode === 'aurora-aura') {
    bodyBgCss = softTint;
    heroBgCss = `background:radial-gradient(circle at 18% 20%, ${secondary} 0%, ${primary} 55%, #0F172A 100%);color:#FFFFFF;`;
    cardStyleCss = `background:rgba(255,255,255,0.9);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,0.9);border-radius:22px;box-shadow:0 16px 36px ${primaryGlow};`;
  }

  const jsonLd = opts.injectJsonLd
    ? `<script type="application/ld+json">${JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: content.pageTitle,
        description: content.metaDescription,
        url: content.canonicalUrl,
        publisher: { '@type': 'Organization', name: content.brandName },
      })}</script>`
    : '';

  const navHtml = (content.navItems ?? [])
    .map((n) => `<a href="${escapeHtml(n.href)}" class="sg-nav-link">${escapeHtml(n.label)}</a>`)
    .join('');

  const cardsHtml = (content.cards ?? [])
    .map((c, idx) => {
      const spanBento = theme.layoutMode === 'bento-mosaic' && idx === 0 ? ' style="grid-column: span 2;"' : '';
      const imgBlock = c.imageUrl
        ? `<div class="sg-card-media"><img src="${escapeHtml(c.imageUrl)}" alt="${escapeHtml(c.title)}" loading="lazy" /></div>`
        : `<div class="sg-card-media sg-card-placeholder"><span>${escapeHtml(c.tag)}</span></div>`;
      const priceBlock = c.priceText
        ? `<div class="sg-price-pill">${escapeHtml(c.priceText)}</div>`
        : '';
      return `
        <article class="sg-card"${spanBento}>
          ${imgBlock}
          <div class="sg-card-body">
            <div class="sg-card-meta">
              <span class="sg-tag">${escapeHtml(c.tag)}</span>
              ${priceBlock}
            </div>
            <h3>${escapeHtml(c.title)}</h3>
            <p>${escapeHtml(c.description)}</p>
            <a class="sg-card-cta" href="${escapeHtml(c.href)}">Khám phá chi tiết &rarr;</a>
          </div>
        </article>`;
    })
    .join('');

  const monogram = escapeHtml((content.brandName || content.domain).slice(0, 2).toUpperCase());
  const brandLogoMarkup = content.logoUrl
    ? `<img src="${escapeHtml(content.logoUrl)}" alt="${escapeHtml(content.brandName)}" />`
    : `<span class="sg-monogram">${monogram}</span>`;

  const heroMedia = content.hero.heroImageUrl
    ? `<div class="sg-hero-visual"><img src="${escapeHtml(content.hero.heroImageUrl)}" alt="${escapeHtml(content.brandName)}" /></div>`
    : '';

  const heroCtaMarkup =
    content.hero.ctaText && content.hero.ctaHref
      ? `<a class="sg-btn-primary" href="${escapeHtml(content.hero.ctaHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(content.hero.ctaText)}</a>`
      : '';

  const contactBits: string[] = [];
  if (content.contacts?.phones?.[0]) contactBits.push(`Hotline: ${escapeHtml(content.contacts.phones[0])}`);
  if (content.contacts?.emails?.[0]) contactBits.push(`Email: ${escapeHtml(content.contacts.emails[0])}`);
  if (content.contacts?.taxId) contactBits.push(`MST: ${escapeHtml(content.contacts.taxId)}`);

  const productsSectionHtml =
    (content.cards ?? []).length > 0
      ? `<main class="sg-section">
    <div class="sg-section-head">
      <h2>Nội dung &amp; Dịch vụ Đồng bộ (${(content.cards ?? []).length})</h2>
      <span class="sg-story-note">${escapeHtml(theme.description)}</span>
    </div>
    <div class="sg-grid">${cardsHtml}</div>
  </main>`
      : '';

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(content.pageTitle)}</title>
  <meta name="description" content="${escapeHtml(content.metaDescription)}" />
  <link rel="canonical" href="${escapeHtml(content.canonicalUrl)}" />
  ${jsonLd}
  <style>
    *{box-sizing:border-box}
    body{margin:0;font-family:'Plus Jakarta Sans',Inter,system-ui,-apple-system,sans-serif;background:${bodyBgCss};color:#0F172A;line-height:1.6}
    .sg-trust-bar{background:#0F172A;color:#F8FAFC;font-size:12px;font-weight:600;padding:8px 20px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;border-bottom:2px solid ${secondary}}
    .sg-header{${headerCss}padding:14px 24px;position:sticky;top:0;z-index:20;backdrop-filter:blur(12px)}
    .sg-header-inner{max-width:1180px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
    .sg-brand{display:flex;align-items:center;gap:10px;color:${navLinkColor};font-weight:800;font-size:18px;text-decoration:none}
    .sg-brand img{height:38px;width:auto;max-width:160px;object-fit:contain;border-radius:8px;background:#fff;padding:3px;box-shadow:0 4px 12px ${primaryGlow}}
    .sg-monogram{display:inline-flex;align-items:center;justify-content:center;height:36px;width:36px;border-radius:10px;background:${secondary};color:#0F172A;font-weight:900;font-size:14px}
    .sg-nav{display:flex;gap:18px;flex-wrap:wrap}
    .sg-nav-link{color:${navLinkColor};opacity:0.9;text-decoration:none;font-size:13px;font-weight:600}
    .sg-nav-link:hover{color:${secondary};opacity:1}
    .sg-hero{${heroBgCss}padding:58px 24px}
    .sg-hero-inner{max-width:1180px;margin:0 auto;display:grid;grid-template-columns:1.2fr 1fr;gap:36px;align-items:center}
    @media(max-width:820px){.sg-hero-inner{grid-template-columns:1fr}}
    .sg-pill{display:inline-block;background:${secondaryGlow};border:1px solid ${secondary};color:${isLightHeader ? primary : '#FFFFFF'};font-size:12px;font-weight:700;padding:5px 14px;border-radius:999px;margin-bottom:14px}
    .sg-hero h1{margin:0 0 14px;font-size:34px;line-height:1.22;font-weight:800}
    .sg-hero p{margin:0 0 24px;opacity:0.88;font-size:15px}
    .sg-btn-primary{display:inline-block;background:linear-gradient(135deg,${secondary},${primary});color:#FFFFFF;font-weight:800;font-size:14px;padding:13px 24px;border-radius:14px;text-decoration:none;box-shadow:0 10px 24px ${primaryGlow}}
    .sg-hero-visual img{width:100%;max-height:340px;object-fit:cover;border-radius:20px;border:2px solid ${hexToRgba(secondary, 0.45)};box-shadow:0 24px 48px rgba(15,23,42,0.22)}
    .sg-hero-statcard{background:${hexToRgba(primary, 0.1)};border:1px solid ${hexToRgba(primary, 0.24)};border-radius:20px;padding:36px;text-align:center}
    .sg-stat-big{font-size:48px;font-weight:900;color:${secondary}}
    .sg-section{max-width:1180px;margin:44px auto;padding:0 24px}
    .sg-section-head{margin-bottom:24px;display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px}
    .sg-section-head h2{margin:0;font-size:24px;font-weight:800;color:#0F172A}
    .sg-story-note{font-size:12px;font-weight:700;color:${primary};background:${softTint};padding:6px 12px;border-radius:999px;border:1px solid ${hexToRgba(primary, 0.2)}}
    .sg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:22px}
    @media(max-width:760px){.sg-grid article{grid-column:span 1 !important}}
    .sg-card{${cardStyleCss}overflow:hidden;display:flex;flex-direction:column}
    .sg-card-media{height:190px;background:${softTint};overflow:hidden;display:flex;align-items:center;justify-content:center}
    .sg-card-media img{width:100%;height:100%;object-fit:cover}
    .sg-card-placeholder{font-weight:800;color:${primary};font-size:14px}
    .sg-card-body{padding:20px;display:flex;flex-direction:column;flex:1}
    .sg-card-meta{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px}
    .sg-tag{font-size:11px;font-weight:700;text-transform:uppercase;color:${primary};background:${softTint};padding:3px 10px;border-radius:999px}
    .sg-price-pill{font-size:12px;font-weight:800;color:#92400E;background:#FEF3C7;padding:3px 10px;border-radius:999px}
    .sg-card h3{margin:0 0 8px;font-size:17px;font-weight:700;color:#0F172A}
    .sg-card p{margin:0 0 16px;font-size:13px;color:#475569;flex:1}
    .sg-card-cta{font-size:13px;font-weight:700;color:${primary};text-decoration:none}
    .sg-footer{background:${primary};color:${primaryContrast};padding:36px 24px;margin-top:56px}
    .sg-footer-inner{max-width:1180px;margin:0 auto;display:flex;justify-content:space-between;flex-wrap:wrap;gap:20px;font-size:13px}
    ${opts.customCss ?? ''}
  </style>
</head>
<body data-sg-template="${escapeHtml(theme.key)}" data-sg-story="${escapeHtml(theme.storyTitle)}">
  ${opts.antiPhishingBadge !== false ? `<div class="sg-trust-bar"><span>&#10003; SO GIÁ Story Theme: ${escapeHtml(theme.name)} (${escapeHtml(theme.storyTitle)})</span><span>Hệ màu gốc: ${escapeHtml(primary)} &bull; ${escapeHtml(content.domain)}</span></div>` : ''}
  <header class="sg-header">
    <div class="sg-header-inner">
      <a href="${escapeHtml(content.originUrl)}" class="sg-brand">
        ${brandLogoMarkup}
        <span>${escapeHtml(content.brandName)}</span>
      </a>
      <nav class="sg-nav">${navHtml}</nav>
    </div>
  </header>
  <section class="sg-hero">
    <div class="sg-hero-inner"${heroMedia ? '' : ' style="grid-template-columns:1fr"'}>
      <div>
        <span class="sg-pill">${escapeHtml(theme.name)} &bull; ${escapeHtml(theme.storyTitle)}</span>
        <h1>${escapeHtml(content.hero.headline)}</h1>
        ${content.hero.subheadline ? `<p>${escapeHtml(content.hero.subheadline)}</p>` : ''}
        ${heroCtaMarkup}
      </div>
      ${heroMedia}
    </div>
  </section>
  ${productsSectionHtml}
  <footer class="sg-footer">
    <div class="sg-footer-inner">
      <div><strong>${escapeHtml(content.brandName)}</strong>${content.contacts?.addresses?.[0] ? `<br/>${escapeHtml(content.contacts.addresses[0])}` : ''}</div>
      ${contactBits.length > 0 ? `<div>${contactBits.join(' &bull; ')}</div>` : ''}
    </div>
  </footer>
</body>
</html>`;
}
