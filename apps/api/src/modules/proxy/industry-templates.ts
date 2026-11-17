import type { StructuredSiteContent } from './dom-extractor';

interface ThemePalette {
  name: string;
  badgeLabel: string;
  headerBg: string;
  heroGradient: string;
  accentHex: string;
  accentTextHex: string;
  softBgHex: string;
}

const THEME_PALETTES: Record<string, ThemePalette> = {
  'modern-clinic-v1': {
    name: 'Y tế & Phòng khám Cao cấp',
    badgeLabel: 'Y tế Chuẩn Bảo mật • Verified Clinic',
    headerBg: '#062C2A',
    heroGradient: 'linear-gradient(135deg, #062C2A 0%, #0D4F4B 55%, #065F46 100%)',
    accentHex: '#10B981',
    accentTextHex: '#062C2A',
    softBgHex: '#F0FDF9',
  },
  'retail-fast-v2': {
    name: 'Thương mại & Bất động sản Hiện đại',
    badgeLabel: 'Giao dịch An toàn • Verified Commerce',
    headerBg: '#111827',
    heroGradient: 'linear-gradient(135deg, #0F172A 0%, #1E293B 60%, #312E81 100%)',
    accentHex: '#F59E0B',
    accentTextHex: '#111827',
    softBgHex: '#FFFBEB',
  },
  'edu-portal-v1': {
    name: 'Giáo dục & Đào tạo Chuyên nghiệp',
    badgeLabel: 'Cổng Đào tạo Xác thực • Edu Shield',
    headerBg: '#1E1B4B',
    heroGradient: 'linear-gradient(135deg, #1E1B4B 0%, #312E81 55%, #1D4ED8 100%)',
    accentHex: '#38BDF8',
    accentTextHex: '#0F172A',
    softBgHex: '#EFF6FF',
  },
  'portal-clean-v1': {
    name: 'Cổng Thông tin & Truyền thông',
    badgeLabel: 'Thông tin Chính thống • Verified Portal',
    headerBg: '#0F172A',
    heroGradient: 'linear-gradient(135deg, #0F172A 0%, #1E3A5F 100%)',
    accentHex: '#10B981',
    accentTextHex: '#0A1628',
    softBgHex: '#F8FAFC',
  },
  'modern-corporate-v1': {
    name: 'Doanh nghiệp Executive Cao cấp',
    badgeLabel: 'Doanh nghiệp Xác thực • SG-Shield WAF',
    headerBg: '#0A1628',
    heroGradient: 'linear-gradient(135deg, #0A1628 0%, #112240 55%, #1E3A5F 100%)',
    accentHex: '#10B981',
    accentTextHex: '#0A1628',
    softBgHex: '#F8FAFC',
  },
};

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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
  const palette = THEME_PALETTES[opts.templateKey] ?? THEME_PALETTES['modern-corporate-v1'];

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

  const navHtml = content.navItems
    .map(
      (n) =>
        `<a href="${escapeHtml(n.href)}" class="sg-nav-link">${escapeHtml(n.label)}</a>`
    )
    .join('');

  const cardsHtml = content.cards
    .map((c) => {
      const imgBlock = c.imageUrl
        ? `<div class="sg-card-media"><img src="${escapeHtml(c.imageUrl)}" alt="${escapeHtml(c.title)}" loading="lazy" /></div>`
        : `<div class="sg-card-media sg-card-placeholder"><span>${escapeHtml(c.tag)}</span></div>`;
      const priceBlock = c.priceText
        ? `<div class="sg-price-pill">${escapeHtml(c.priceText)}</div>`
        : '';
      return `
        <article class="sg-card">
          ${imgBlock}
          <div class="sg-card-body">
            <div class="sg-card-meta">
              <span class="sg-tag">${escapeHtml(c.tag)}</span>
              ${priceBlock}
            </div>
            <h3>${escapeHtml(c.title)}</h3>
            <p>${escapeHtml(c.description)}</p>
            <a class="sg-card-cta" href="${escapeHtml(c.href)}">Xem chi tiết &rarr;</a>
          </div>
        </article>`;
    })
    .join('');

  const heroMedia = content.hero.heroImageUrl
    ? `<div class="sg-hero-visual"><img src="${escapeHtml(content.hero.heroImageUrl)}" alt="${escapeHtml(content.brandName)}" /></div>`
    : `<div class="sg-hero-visual sg-hero-statcard"><div class="sg-stat-big">100%</div><div>URL SEO &amp; Dữ liệu Gốc Bảo Toàn • WAF Active</div></div>`;

  const phone = content.contacts.phones[0] ?? 'Hotline doanh nghiệp';
  const email = content.contacts.emails[0] ?? `contact@${content.domain}`;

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
    body{margin:0;font-family:'Plus Jakarta Sans',Inter,system-ui,-apple-system,sans-serif;background:#F8FAFC;color:#0F172A;line-height:1.6}
    .sg-trust-bar{background:#020617;color:#10B981;font-size:12px;font-weight:600;padding:8px 20px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px}
    .sg-header{background:${palette.headerBg};border-bottom:1px solid rgba(255,255,255,0.1);padding:14px 24px;position:sticky;top:0;z-index:20}
    .sg-header-inner{max-width:1160px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
    .sg-brand{display:flex;align-items:center;gap:10px;color:#FFF;font-weight:800;font-size:18px;text-decoration:none}
    .sg-brand img{height:34px;width:auto;border-radius:6px;background:#fff;padding:2px}
    .sg-nav{display:flex;gap:18px;flex-wrap:wrap}
    .sg-nav-link{color:#E2E8F0;text-decoration:none;font-size:13px;font-weight:600}
    .sg-nav-link:hover{color:${palette.accentHex}}
    .sg-hero{background:${palette.heroGradient};color:#FFF;padding:56px 24px}
    .sg-hero-inner{max-width:1160px;margin:0 auto;display:grid;grid-template-columns:1.25fr 1fr;gap:36px;align-items:center}
    @media(max-width:820px){.sg-hero-inner{grid-template-columns:1fr}}
    .sg-pill{display:inline-block;background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.2);color:${palette.accentHex};font-size:12px;font-weight:700;padding:5px 12px;border-radius:999px;margin-bottom:14px}
    .sg-hero h1{margin:0 0 14px;font-size:34px;line-height:1.2;font-weight:800}
    .sg-hero p{margin:0 0 24px;color:#CBD5E1;font-size:15px}
    .sg-btn-primary{display:inline-block;background:${palette.accentHex};color:${palette.accentTextHex};font-weight:800;font-size:14px;padding:12px 22px;border-radius:12px;text-decoration:none}
    .sg-hero-visual img{width:100%;max-height:340px;object-fit:cover;border-radius:18px;border:1px solid rgba(255,255,255,0.2);box-shadow:0 24px 48px rgba(0,0,0,0.35)}
    .sg-hero-statcard{background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.15);border-radius:18px;padding:36px;text-align:center}
    .sg-stat-big{font-size:48px;font-weight:900;color:${palette.accentHex}}
    .sg-section{max-width:1160px;margin:44px auto;padding:0 24px}
    .sg-section-head{margin-bottom:24px}
    .sg-section-head h2{margin:0;font-size:24px;font-weight:800;color:#0F172A}
    .sg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:22px}
    .sg-card{background:#FFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 6px 24px rgba(15,23,42,0.05)}
    .sg-card-media{height:190px;background:${palette.softBgHex};overflow:hidden;display:flex;align-items:center;justify-content:center}
    .sg-card-media img{width:100%;height:100%;object-fit:cover}
    .sg-card-placeholder{font-weight:800;color:${palette.headerBg};font-size:14px}
    .sg-card-body{padding:20px;display:flex;flex-direction:column;flex:1}
    .sg-card-meta{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px}
    .sg-tag{font-size:11px;font-weight:700;text-transform:uppercase;color:#059669;background:#ECFDF5;padding:3px 9px;border-radius:999px}
    .sg-price-pill{font-size:12px;font-weight:800;color:#B45309;background:#FEF3C7;padding:3px 10px;border-radius:999px}
    .sg-card h3{margin:0 0 8px;font-size:17px;font-weight:700;color:#0F172A}
    .sg-card p{margin:0 0 16px;font-size:13px;color:#475569;flex:1}
    .sg-card-cta{font-size:13px;font-weight:700;color:#0A1628;text-decoration:none}
    .sg-footer{background:#0F172A;color:#CBD5E1;padding:36px 24px;margin-top:56px}
    .sg-footer-inner{max-width:1160px;margin:0 auto;display:flex;justify-content:space-between;flex-wrap:wrap;gap:20px;font-size:13px}
    ${opts.customCss ?? ''}
  </style>
</head>
<body data-sg-template="${escapeHtml(opts.templateKey)}">
  ${opts.antiPhishingBadge !== false ? `<div class="sg-trust-bar"><span>&#10003; ${escapeHtml(palette.badgeLabel)}</span><span>HTTPS TLS 1.3 &bull; Dữ liệu gốc từ ${escapeHtml(content.domain)}</span></div>` : ''}
  <header class="sg-header">
    <div class="sg-header-inner">
      <a href="${escapeHtml(content.originUrl)}" class="sg-brand">
        ${content.logoUrl ? `<img src="${escapeHtml(content.logoUrl)}" alt="${escapeHtml(content.brandName)}" />` : ''}
        <span>${escapeHtml(content.brandName)}</span>
      </a>
      <nav class="sg-nav">${navHtml}</nav>
    </div>
  </header>
  <section class="sg-hero">
    <div class="sg-hero-inner">
      <div>
        <span class="sg-pill">${escapeHtml(palette.name)}</span>
        <h1>${escapeHtml(content.hero.headline)}</h1>
        <p>${escapeHtml(content.hero.subheadline)}</p>
        <a class="sg-btn-primary" href="${escapeHtml(content.hero.ctaHref)}">${escapeHtml(content.hero.ctaText)}</a>
      </div>
      ${heroMedia}
    </div>
  </section>
  <main class="sg-section">
    <div class="sg-section-head">
      <h2>Dịch vụ, Sản phẩm &amp; Chuyên mục Nổi bật (${content.cards.length})</h2>
    </div>
    <div class="sg-grid">${cardsHtml}</div>
  </main>
  <footer class="sg-footer">
    <div class="sg-footer-inner">
      <div><strong style="color:#fff">${escapeHtml(content.brandName)}</strong><br/>${escapeHtml(content.contacts.addresses[0] ?? content.domain)}</div>
      <div>Liên hệ: ${escapeHtml(phone)} &bull; ${escapeHtml(email)}</div>
    </div>
  </footer>
</body>
</html>`;
}
