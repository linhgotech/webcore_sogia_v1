import * as cheerio from 'cheerio';

export interface StructuredNavItem {
  label: string;
  href: string;
  originalHref?: string;
}

export interface StructuredCardItem {
  title: string;
  description: string;
  imageUrl: string | null;
  priceText: string | null;
  href: string;
  originalHref?: string;
  tag: string;
}

export interface StructuredArticleItem {
  title: string;
  summary: string;
  imageUrl: string | null;
  href: string;
  originalHref: string;
  publishedHint: string | null;
}

export interface CanonicalUrlMapping {
  originalHref: string;
  canonicalUrl: string;
  linkType: 'NAV' | 'IMAGE' | 'PRODUCT_SERVICE' | 'ARTICLE' | 'CTA' | 'INTERNAL';
  linkLabel: string | null;
}

export interface StructuredContacts {
  phones: string[];
  emails: string[];
  addresses: string[];
  taxId: string | null;
}

export interface DiscoveredInternalLink {
  url: string;
  path: string;
  pageType: 'HOME' | 'SERVICE' | 'PRODUCT' | 'NEWS' | 'CONTACT' | 'OTHER';
  label: string;
}

export interface BrandPalette {
  primaryColor: string;
  secondaryColor: string;
  backgroundTint: string;
  contrastText: '#FFFFFF' | '#0F172A';
  source: 'META_THEME_COLOR' | 'CSS_CUSTOM_PROP' | 'EXTRACTED_CSS' | 'BRAND_FALLBACK';
}

export interface StructuredSiteContent {
  domain: string;
  originUrl: string;
  brandName: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  brandPalette: BrandPalette;
  pageTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  hero: {
    headline: string;
    subheadline: string;
    heroImageUrl: string | null;
    ctaText: string | null;
    ctaHref: string | null;
  };
  navItems: StructuredNavItem[];
  cards: StructuredCardItem[];
  productsServices: StructuredCardItem[];
  articles: StructuredArticleItem[];
  highlights: string[];
  contacts: StructuredContacts;
  urlMappings: CanonicalUrlMapping[];
  discoveredInternalLinks: DiscoveredInternalLink[];
  discoveredExternalDomains: string[];
}

const EXCLUDED_EXTERNAL_DOMAINS = new Set([
  'facebook.com',
  'fb.com',
  'instagram.com',
  'youtube.com',
  'youtu.be',
  'tiktok.com',
  'zalo.me',
  'twitter.com',
  'x.com',
  'linkedin.com',
  'google.com',
  'google.com.vn',
  'maps.google.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'googletagmanager.com',
  'google-analytics.com',
  'cloudflare.com',
  'w3.org',
  'schema.org',
  'wordpress.org',
  'apple.com',
  'play.google.com',
  'apps.apple.com',
  'gov.vn',
  'online.gov.vn',
]);

function resolveAbsoluteUrl(raw: string | undefined | null, baseUrl: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (
    !trimmed ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('javascript:') ||
    trimmed.startsWith('#')
  ) {
    return null;
  }
  try {
    return new URL(trimmed, baseUrl).toString();
  } catch {
    return null;
  }
}

function normalizeHex(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().toUpperCase();
  if (/^#[0-9A-F]{6}$/.test(cleaned)) return cleaned;
  if (/^#[0-9A-F]{3}$/.test(cleaned)) {
    return `#${cleaned[1]}${cleaned[1]}${cleaned[2]}${cleaned[2]}${cleaned[3]}${cleaned[3]}`;
  }
  const rgbMatch = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i.exec(raw.trim());
  if (rgbMatch) {
    const clampByte = (v: string) => Math.max(0, Math.min(255, Number(v)));
    const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
    return `#${toHex(clampByte(rgbMatch[1]))}${toHex(clampByte(rgbMatch[2]))}${toHex(clampByte(rgbMatch[3]))}`;
  }
  return null;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function colorChromaAndLum(hex: string): { chroma: number; lum: number; hue: number } {
  const [r, g, b] = hexToRgb(hex);
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const chroma = maxC - minC;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  let hue = 0;
  if (chroma > 0) {
    if (maxC === r) hue = ((g - b) / chroma) % 6;
    else if (maxC === g) hue = (b - r) / chroma + 2;
    else hue = (r - g) / chroma + 4;
    hue = Math.round(hue * 60);
    if (hue < 0) hue += 360;
  }
  return { chroma, lum, hue };
}

function isBrandChromaticHex(hex: string): boolean {
  const { chroma, lum } = colorChromaAndLum(hex);
  return chroma >= 26 && lum >= 0.08 && lum <= 0.88;
}

function blendWithWhite(hex: string, whiteRatio = 0.94): string {
  const [r, g, b] = hexToRgb(hex);
  const mix = (c: number) => Math.round(c * (1 - whiteRatio) + 255 * whiteRatio);
  const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(mix(r))}${toHex(mix(g))}${toHex(mix(b))}`;
}

function contrastTextForHex(hex: string): '#FFFFFF' | '#0F172A' {
  const [r, g, b] = hexToRgb(hex);
  const srgb = [r, g, b].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  const luminance = 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
  return luminance > 0.45 ? '#0F172A' : '#FFFFFF';
}

export function extractBrandPalette(
  $: cheerio.CheerioAPI,
  rawHtml: string,
  domain: string
): BrandPalette {
  const colorScores = new Map<string, number>();
  let explicitSource: BrandPalette['source'] = 'BRAND_FALLBACK';

  const recordColor = (candidate: string | undefined | null, weight: number, src?: BrandPalette['source']) => {
    const hex = normalizeHex(candidate);
    if (!hex || !isBrandChromaticHex(hex)) return;
    colorScores.set(hex, (colorScores.get(hex) ?? 0) + weight);
    if (src && explicitSource === 'BRAND_FALLBACK') explicitSource = src;
  };

  // 1. Highest priority: explicit HTML meta theme-color
  recordColor($('meta[name="theme-color"]').attr('content'), 50, 'META_THEME_COLOR');
  recordColor($('meta[name="msapplication-TileColor"]').attr('content'), 35, 'META_THEME_COLOR');

  // 2. CSS Custom properties for brand/primary/accent
  const styleText = $('style').text();
  const combinedStyles = `${styleText}\n${rawHtml.slice(0, 120_000)}`;
  const varRegex = /--(?:[a-z0-9-]*?(?:primary|brand|main|theme|accent|secondary)[a-z0-9-]*)\s*:\s*(#[0-9a-fA-F]{3,6}|rgba?\([^)]+\))/gi;
  for (const m of combinedStyles.matchAll(varRegex)) {
    recordColor(m[1], 24, 'CSS_CUSTOM_PROP');
  }

  // 3. Header/Nav/Button inline attributes
  $('header, nav, .navbar, .btn-primary, a[class*="btn" i], button').each((_, el) => {
    const inline = $(el).attr('style') ?? '';
    for (const m of inline.matchAll(/(#[0-9a-fA-F]{3,6}|rgba?\([^)]+\))/gi)) {
      recordColor(m[1], 12, 'EXTRACTED_CSS');
    }
  });

  // 4. General stylesheet hex frequency scan
  for (const m of styleText.slice(0, 80_000).matchAll(/#[0-9a-fA-F]{6}\b/g)) {
    recordColor(m[0], 2, 'EXTRACTED_CSS');
  }

  const ranked = [...colorScores.entries()].sort((a, b) => b[1] - a[1]).map(([hex]) => hex);
  if (ranked.length === 0) {
    // Deterministic harmonious brand color from domain hash as last fallback
    let hash = 0;
    for (let i = 0; i < domain.length; i++) hash = (hash * 31 + domain.charCodeAt(i)) >>> 0;
    const curatedPrimary = ['#0F4C81', '#0D6E6E', '#1E3A8A', '#7C2D12', '#065F46'][hash % 5];
    return {
      primaryColor: curatedPrimary,
      secondaryColor: '#F59E0B',
      backgroundTint: blendWithWhite(curatedPrimary, 0.94),
      contrastText: '#FFFFFF',
      source: 'BRAND_FALLBACK',
    };
  }

  const primaryColor = ranked[0];
  const primaryHue = colorChromaAndLum(primaryColor).hue;
  const distinctSecondary = ranked.find((hex) => {
    if (hex === primaryColor) return false;
    const hueDiff = Math.abs(colorChromaAndLum(hex).hue - primaryHue);
    return Math.min(hueDiff, 360 - hueDiff) >= 32;
  });

  return {
    primaryColor,
    secondaryColor: distinctSecondary ?? '#F59E0B',
    backgroundTint: blendWithWhite(primaryColor, 0.94),
    contrastText: contrastTextForHex(primaryColor),
    source: explicitSource === 'BRAND_FALLBACK' ? 'EXTRACTED_CSS' : explicitSource,
  };
}

function extractImageUrl($el: cheerio.Cheerio<any>, baseUrl: string): string | null {
  const candidates = [
    $el.attr('data-src'),
    $el.attr('data-lazy-src'),
    $el.attr('data-original'),
    $el.attr('data-srcset')?.split(',')[0]?.trim().split(' ')[0],
    $el.attr('srcset')?.split(',')[0]?.trim().split(' ')[0],
    $el.attr('src'),
  ];
  for (const c of candidates) {
    const resolved = resolveAbsoluteUrl(c, baseUrl);
    if (resolved && !/spacer|blank|pixel|loading|1x1|\.svg$/i.test(resolved)) {
      return resolved;
    }
  }
  // Allow .svg logos explicitly if needed elsewhere, fallback check
  for (const c of candidates) {
    const resolved = resolveAbsoluteUrl(c, baseUrl);
    if (resolved) return resolved;
  }
  return null;
}

function classifyPageType(path: string, label: string): DiscoveredInternalLink['pageType'] {
  const text = `${path} ${label}`.toLowerCase();
  if (path === '/' || path === '') return 'HOME';
  if (/(lien-he|contact|chi-nhanh|dia-chi)/.test(text)) return 'CONTACT';
  if (/(tin-tuc|blog|bai-viet|kien-thuc|news|su-kien)/.test(text)) return 'NEWS';
  if (/(san-pham|goi-kham|bang-gia|product|shop|cua-hang|du-an)/.test(text)) return 'PRODUCT';
  if (/(dich-vu|chuyen-khoa|service|giai-phap|dao-tao|khoa-hoc)/.test(text)) return 'SERVICE';
  return 'OTHER';
}

export function extractStructuredSiteContent(
  rawHtml: string,
  domain: string,
  originUrl: string
): StructuredSiteContent {
  const $ = cheerio.load(rawHtml || '<html><head><title></title></head><body></body></html>');

  // Respect <base href> when resolving relative paths (../images/logo.png, /san-pham/...)
  const baseHrefRaw = $('base[href]').attr('href');
  const effectiveBaseUrl = resolveAbsoluteUrl(baseHrefRaw, originUrl) || originUrl;

  const urlMappings: CanonicalUrlMapping[] = [];
  const seenMappings = new Set<string>();
  const registerMapping = (
    originalHref: string | undefined | null,
    canonicalUrl: string | null,
    linkType: CanonicalUrlMapping['linkType'],
    linkLabel?: string | null
  ) => {
    if (!originalHref || !canonicalUrl) return;
    const orig = originalHref.trim();
    if (!orig) return;
    const key = `${linkType}|${orig}|${canonicalUrl}`;
    if (seenMappings.has(key) || urlMappings.length >= 120) return;
    seenMappings.add(key);
    urlMappings.push({
      originalHref: orig.slice(0, 1000),
      canonicalUrl: canonicalUrl.slice(0, 1000),
      linkType,
      linkLabel: linkLabel ? linkLabel.slice(0, 200) : null,
    });
  };

  const pageTitle = $('title').first().text().replace(/\s+/g, ' ').trim() || domain;
  const ogSiteName = $('meta[property="og:site_name"]').attr('content')?.trim();
  const brandName = ogSiteName || pageTitle.split(/\s*[-|–|:]\s*/)[0]?.trim() || domain;

  // Strict Zero-Hallucination: never invent marketing fluff if meta description is absent
  const metaDescription =
    $('meta[name="description"]').attr('content')?.replace(/\s+/g, ' ').trim() ||
    $('meta[property="og:description"]').attr('content')?.replace(/\s+/g, ' ').trim() ||
    '';

  const canonicalUrl =
    resolveAbsoluteUrl($('link[rel="canonical"]').attr('href'), effectiveBaseUrl) || originUrl;

  const faviconHrefRaw = $('link[rel="icon"], link[rel="shortcut icon"]').attr('href');
  const faviconUrl = resolveAbsoluteUrl(faviconHrefRaw, effectiveBaseUrl) || null;
  if (faviconUrl) registerMapping(faviconHrefRaw, faviconUrl, 'IMAGE', 'Favicon');

  // Logo discovery with canonical mapping
  let logoUrl: string | null = null;
  $('header img, .logo img, a.navbar-brand img, img[alt*="logo" i], img[class*="logo" i]').each(
    (_, el) => {
      if (!logoUrl) {
        const $img = $(el);
        const rawSrc = $img.attr('data-src') || $img.attr('src');
        const resolved = extractImageUrl($img, effectiveBaseUrl);
        if (resolved) {
          logoUrl = resolved;
          registerMapping(rawSrc, resolved, 'IMAGE', 'Brand Logo');
        }
      }
    }
  );

  // Navigation items (preserving originalHref -> canonicalUrl)
  const navItems: StructuredNavItem[] = [];
  const seenNavLabels = new Set<string>();
  $('header a, nav a, .menu a, .navbar a').each((_, el) => {
    const label = $(el).text().replace(/\s+/g, ' ').trim();
    const rawHref = $(el).attr('href');
    const href = resolveAbsoluteUrl(rawHref, effectiveBaseUrl);
    if (
      href &&
      label &&
      label.length >= 2 &&
      label.length <= 42 &&
      !seenNavLabels.has(label.toLowerCase()) &&
      !/đăng nhập|login|giỏ hàng/i.test(label)
    ) {
      seenNavLabels.add(label.toLowerCase());
      navItems.push({ label, href, originalHref: rawHref?.trim() || href });
      registerMapping(rawHref, href, 'NAV', label);
    }
  });

  // Hero section (Zero-Hallucination: only real CTA extracted from hero/banner, else null)
  const h1Text = $('h1').first().text().replace(/\s+/g, ' ').trim();
  const ogTitle = $('meta[property="og:title"]').attr('content')?.trim();
  const headline = h1Text || ogTitle || pageTitle;
  const firstLeadP = $('main p, article p, .hero p, section p')
    .filter((_, el) => $(el).text().trim().length > 35)
    .first()
    .text()
    .replace(/\s+/g, ' ')
    .trim();
  const subheadline =
    firstLeadP && firstLeadP.length <= 260 ? firstLeadP : metaDescription;

  const ogImageRaw = $('meta[property="og:image"]').attr('content');
  let heroImageUrl = resolveAbsoluteUrl(ogImageRaw, effectiveBaseUrl);
  if (heroImageUrl) registerMapping(ogImageRaw, heroImageUrl, 'IMAGE', 'Hero Image');
  if (!heroImageUrl) {
    $('main img, .hero img, .banner img, section img').each((_, el) => {
      if (!heroImageUrl) {
        const $img = $(el);
        const candidate = extractImageUrl($img, effectiveBaseUrl);
        if (candidate && candidate !== logoUrl) {
          heroImageUrl = candidate;
          registerMapping($img.attr('src') || $img.attr('data-src'), candidate, 'IMAGE', 'Hero Image');
        }
      }
    });
  }

  let heroCtaText: string | null = null;
  let heroCtaHref: string | null = null;
  $('.hero a[href], .banner a[href], main a[class*="btn" i][href], section a[class*="cta" i][href]')
    .each((_, el) => {
      if (heroCtaText) return;
      const text = $(el).text().replace(/\s+/g, ' ').trim();
      const rawHref = $(el).attr('href');
      const resolved = resolveAbsoluteUrl(rawHref, effectiveBaseUrl);
      if (text.length >= 3 && text.length <= 40 && resolved) {
        heroCtaText = text;
        heroCtaHref = resolved;
        registerMapping(rawHref, resolved, 'CTA', text);
      }
    });

  // Strict Semantic Separation: Products/Services vs News/Articles
  const productsServices: StructuredCardItem[] = [];
  const articles: StructuredArticleItem[] = [];
  const seenItemTitles = new Set<string>();
  const priceRegex = /(\d{1,3}(?:[.,]\d{3})+\s*(?:đ|vnđ|vnd)|\$\s*\d+(?:[.,]\d+)?)/i;
  const dateHintRegex = /\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}-\d{2}-\d{2})\b/;
  const articleSignalRegex = /(tin-tuc|blog|bai-viet|kien-thuc|news|su-kien|cam-nang|post|article)/i;

  $(
    'article, .card, .service-item, .product-item, .package-item, .post-item, .news-item, section div, main div, main li'
  ).each((_, container) => {
    if (productsServices.length >= 12 && articles.length >= 8) return;
    const $c = $(container);
    const $heading = $c.children('h2, h3, h4, a').first();
    const title = ($c.find('h2, h3, h4').first().text() || $heading.text())
      .replace(/\s+/g, ' ')
      .trim();

    if (
      !title ||
      title.length < 4 ||
      title.length > 100 ||
      seenItemTitles.has(title.toLowerCase())
    ) {
      return;
    }

    const rawContainerText = $c.text().replace(/\s+/g, ' ').trim();
    if (rawContainerText.length > 650) return;

    const $img = $c.find('img').first();
    const rawImgSrc = $img.attr('data-src') || $img.attr('src');
    const imageUrl = $img.length ? extractImageUrl($img, effectiveBaseUrl) : null;
    const $p = $c.find('p').first();
    let description = $p.text().replace(/\s+/g, ' ').trim();
    if (!description) {
      description = rawContainerText.replace(title, '').trim().slice(0, 160);
    }

    const priceMatch = rawContainerText.match(priceRegex);
    const priceText = priceMatch ? priceMatch[0] : null;
    const dateMatch = rawContainerText.match(dateHintRegex);

    const $link = $c.find('a[href]').first();
    const rawHref = $link.attr('href');
    const href = resolveAbsoluteUrl(rawHref, effectiveBaseUrl);

    if (!imageUrl && !priceText && description.length < 20) return;
    if (!href) return;

    const classStr = `${$c.attr('class') ?? ''} ${$c.parent().attr('class') ?? ''}`;
    const isArticle =
      !priceText &&
      ($c.is('article') ||
        articleSignalRegex.test(href) ||
        articleSignalRegex.test(classStr) ||
        Boolean(dateMatch));

    seenItemTitles.add(title.toLowerCase());
    if (imageUrl) registerMapping(rawImgSrc, imageUrl, 'IMAGE', title);

    if (isArticle && articles.length < 8) {
      registerMapping(rawHref, href, 'ARTICLE', title);
      articles.push({
        title,
        summary: description.slice(0, 180),
        imageUrl,
        href,
        originalHref: rawHref?.trim() || href,
        publishedHint: dateMatch ? dateMatch[1] : null,
      });
    } else if (productsServices.length < 12) {
      registerMapping(rawHref, href, 'PRODUCT_SERVICE', title);
      productsServices.push({
        title,
        description: description.slice(0, 180),
        imageUrl,
        priceText,
        href,
        originalHref: rawHref?.trim() || href,
        tag: priceText ? 'Sản phẩm / Dịch vụ' : 'Dịch vụ',
      });
    }
  });

  // Strict heading-level extraction ONLY when real linked heading + real text exist (ZERO synthetic copy)
  if (productsServices.length < 3 && articles.length === 0) {
    $('main h2, main h3, section h2, section h3').each((_, el) => {
      if (productsServices.length >= 6) return;
      const title = $(el).text().replace(/\s+/g, ' ').trim();
      if (title.length < 5 || title.length > 90 || seenItemTitles.has(title.toLowerCase())) return;
      const $nearLink = $(el).find('a[href]').first().length
        ? $(el).find('a[href]').first()
        : $(el).parent().find('a[href]').first();
      const rawHref = $nearLink.attr('href');
      const href = resolveAbsoluteUrl(rawHref, effectiveBaseUrl);
      const nextText = $(el).next('p').text().replace(/\s+/g, ' ').trim();
      if (!href && nextText.length < 24) return;

      seenItemTitles.add(title.toLowerCase());
      const priceMatch = nextText.match(priceRegex);
      const $nearImg = $(el).parent().find('img').first();
      const imageUrl = $nearImg.length ? extractImageUrl($nearImg, effectiveBaseUrl) : null;
      const finalHref = href || canonicalUrl;
      if (rawHref && href) registerMapping(rawHref, href, 'PRODUCT_SERVICE', title);
      productsServices.push({
        title,
        description: nextText.slice(0, 160),
        imageUrl,
        priceText: priceMatch ? priceMatch[0] : null,
        href: finalHref,
        originalHref: rawHref?.trim() || finalHref,
        tag: priceMatch ? 'Bảng giá' : 'Hạng mục',
      });
    });
  }

  // Highlights / Key selling points
  const highlights: string[] = [];
  $('main ul li, section ul li').each((_, el) => {
    if (highlights.length >= 6) return;
    const t = $(el).text().replace(/\s+/g, ' ').trim();
    if (t.length >= 12 && t.length <= 120 && !highlights.includes(t)) {
      highlights.push(t);
    }
  });

  // Contacts extraction (phones, emails, addresses, Vietnamese MST / Tax ID)
  const fullText = $('body').text().replace(/\s+/g, ' ');
  const phoneMatches = fullText.match(/(?:\+84|0)(?:[\s.-]?\d){8,10}/g) ?? [];
  const phones = [...new Set(phoneMatches.map((p) => p.trim()))].slice(0, 3);

  const emailMatches =
    fullText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? [];
  const emails = [...new Set(emailMatches)].slice(0, 3);

  const mstMatch = fullText.match(
    /(?:MST|Mã\s*số\s*thuế|MSDN|Mã\s*số\s*DN|Tax\s*ID)[\s:.-]*([0-9]{10}(?:-[0-9]{3})?)/i
  );
  const taxId = mstMatch ? mstMatch[1] : null;

  const addresses: string[] = [];
  $('footer p, footer li, footer div, .address').each((_, el) => {
    if (addresses.length >= 2) return;
    const t = $(el).text().replace(/\s+/g, ' ').trim();
    if (
      t.length >= 18 &&
      t.length <= 160 &&
      /(quận|phường|đường|tp\.|hồ chí minh|hà nội|đà nẵng|tầng|lầu|số \d|tỉnh|thành phố)/i.test(t) &&
      !addresses.includes(t)
    ) {
      addresses.push(t);
    }
  });

  // Discover Internal Pages & External Prospect Domains
  const discoveredInternalLinks: DiscoveredInternalLink[] = [];
  const seenPaths = new Set<string>(['/']);
  const discoveredExternalDomains = new Set<string>();
  const originHost = domain.replace(/^www\./, '').toLowerCase();

  $('a[href]').each((_, el) => {
    const rawHref = $(el).attr('href');
    const abs = resolveAbsoluteUrl(rawHref, effectiveBaseUrl);
    if (!abs) return;
    try {
      const u = new URL(abs);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return;
      const host = u.hostname.replace(/^www\./, '').toLowerCase();

      if (host === originHost || host.endsWith(`.${originHost}`)) {
        const cleanPath = `${u.pathname}${u.search}`.slice(0, 500) || '/';
        if (
          !seenPaths.has(cleanPath) &&
          !/\.(pdf|jpg|jpeg|png|gif|webp|zip|rar|doc|docx|xls)$/i.test(u.pathname) &&
          discoveredInternalLinks.length < 20
        ) {
          seenPaths.add(cleanPath);
          const label = $(el).text().replace(/\s+/g, ' ').trim() || cleanPath;
          discoveredInternalLinks.push({
            url: u.toString(),
            path: cleanPath,
            pageType: classifyPageType(cleanPath, label),
            label: label.slice(0, 80),
          });
          registerMapping(rawHref, u.toString(), 'INTERNAL', label);
        }
      } else {
        const isRootExcluded = [...EXCLUDED_EXTERNAL_DOMAINS].some(
          (ex) => host === ex || host.endsWith(`.${ex}`)
        );
        if (!isRootExcluded && /^[a-z0-9.-]+\.[a-z]{2,12}$/i.test(host)) {
          discoveredExternalDomains.add(host);
        }
      }
    } catch {
      // Ignore malformed URLs
    }
  });

  const brandPalette = extractBrandPalette($, rawHtml, domain);
  const combinedCards: StructuredCardItem[] = [
    ...productsServices,
    ...articles.map((a) => ({
      title: a.title,
      description: a.summary,
      imageUrl: a.imageUrl,
      priceText: null,
      href: a.href,
      originalHref: a.originalHref,
      tag: a.publishedHint ? `Tin tức • ${a.publishedHint}` : 'Tin tức',
    })),
  ].slice(0, 12);

  return {
    domain,
    originUrl,
    brandName,
    logoUrl,
    faviconUrl,
    brandPalette,
    pageTitle,
    metaDescription,
    canonicalUrl,
    hero: {
      headline,
      subheadline,
      heroImageUrl,
      ctaText: heroCtaText,
      ctaHref: heroCtaHref,
    },
    navItems: navItems.slice(0, 8),
    cards: combinedCards,
    productsServices,
    articles,
    highlights,
    contacts: { phones, emails, addresses, taxId },
    urlMappings,
    discoveredInternalLinks,
    discoveredExternalDomains: [...discoveredExternalDomains].slice(0, 12),
  };
}
