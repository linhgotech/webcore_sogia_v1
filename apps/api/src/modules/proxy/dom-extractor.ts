import * as cheerio from 'cheerio';

export interface StructuredNavItem {
  label: string;
  href: string;
}

export interface StructuredCardItem {
  title: string;
  description: string;
  imageUrl: string | null;
  priceText: string | null;
  href: string;
  tag: string;
}

export interface StructuredContacts {
  phones: string[];
  emails: string[];
  addresses: string[];
}

export interface DiscoveredInternalLink {
  url: string;
  path: string;
  pageType: 'HOME' | 'SERVICE' | 'PRODUCT' | 'NEWS' | 'CONTACT' | 'OTHER';
  label: string;
}

export interface StructuredSiteContent {
  domain: string;
  originUrl: string;
  brandName: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  pageTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  hero: {
    headline: string;
    subheadline: string;
    heroImageUrl: string | null;
    ctaText: string;
    ctaHref: string;
  };
  navItems: StructuredNavItem[];
  cards: StructuredCardItem[];
  highlights: string[];
  contacts: StructuredContacts;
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
  const $ = cheerio.load(rawHtml || '<html><head><title>Site</title></head><body></body></html>');

  const pageTitle = $('title').first().text().trim() || domain;
  const ogSiteName = $('meta[property="og:site_name"]').attr('content')?.trim();
  const brandName = ogSiteName || pageTitle.split(/\s*[-|–|:]\s*/)[0]?.trim() || domain;

  const metaDescription =
    $('meta[name="description"]').attr('content')?.trim() ||
    $('meta[property="og:description"]').attr('content')?.trim() ||
    `Trải nghiệm giao diện hiện đại, tốc độ cao và bảo mật WAF cho ${domain}.`;

  const canonicalUrl =
    resolveAbsoluteUrl($('link[rel="canonical"]').attr('href'), originUrl) || originUrl;

  const faviconUrl =
    resolveAbsoluteUrl($('link[rel="icon"], link[rel="shortcut icon"]').attr('href'), originUrl) ||
    null;

  // Logo discovery
  let logoUrl: string | null = null;
  $('header img, .logo img, a.navbar-brand img, img[alt*="logo" i], img[class*="logo" i]').each(
    (_, el) => {
      if (!logoUrl) {
        logoUrl = extractImageUrl($(el), originUrl);
      }
    }
  );

  // Navigation items
  const navItems: StructuredNavItem[] = [];
  const seenNavLabels = new Set<string>();
  $('header a, nav a, .menu a, .navbar a').each((_, el) => {
    const label = $(el).text().replace(/\s+/g, ' ').trim();
    const href = resolveAbsoluteUrl($(el).attr('href'), originUrl);
    if (
      href &&
      label &&
      label.length >= 2 &&
      label.length <= 42 &&
      !seenNavLabels.has(label.toLowerCase()) &&
      !/đăng nhập|login|giỏ hàng/i.test(label)
    ) {
      seenNavLabels.add(label.toLowerCase());
      navItems.push({ label, href });
    }
  });

  // Hero section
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
    firstLeadP && firstLeadP.length <= 240 ? firstLeadP : metaDescription;

  const ogImage = resolveAbsoluteUrl(
    $('meta[property="og:image"]').attr('content'),
    originUrl
  );
  let heroImageUrl = ogImage;
  if (!heroImageUrl) {
    $('main img, .hero img, .banner img, section img').each((_, el) => {
      if (!heroImageUrl) {
        const candidate = extractImageUrl($(el), originUrl);
        if (candidate && candidate !== logoUrl) heroImageUrl = candidate;
      }
    });
  }

  // Cards extraction (Services, Packages, Products, Articles)
  const cards: StructuredCardItem[] = [];
  const seenCardTitles = new Set<string>();
  const priceRegex = /(\d{1,3}(?:[.,]\d{3})+\s*(?:đ|vnđ|vnd)|\$\s*\d+(?:[.,]\d+)?)/i;

  $('article, .card, .service-item, .product-item, .package-item, section div, main div, main li').each(
    (_, container) => {
      if (cards.length >= 9) return;
      const $c = $(container);
      const $heading = $c.children('h2, h3, h4, a').first();
      const title =
        ($c.find('h2, h3, h4').first().text() || $heading.text())
          .replace(/\s+/g, ' ')
          .trim();

      if (
        !title ||
        title.length < 4 ||
        title.length > 90 ||
        seenCardTitles.has(title.toLowerCase())
      ) {
        return;
      }

      const rawContainerText = $c.text().replace(/\s+/g, ' ').trim();
      if (rawContainerText.length > 600) return; // Skip giant wrapper divs

      const $img = $c.find('img').first();
      const imageUrl = $img.length ? extractImageUrl($img, originUrl) : null;
      const $p = $c.find('p').first();
      let description = $p.text().replace(/\s+/g, ' ').trim();
      if (!description) {
        description = rawContainerText.replace(title, '').trim().slice(0, 140);
      }

      const priceMatch = rawContainerText.match(priceRegex);
      const priceText = priceMatch ? priceMatch[0] : null;

      const $link = $c.find('a[href]').first();
      const href = resolveAbsoluteUrl($link.attr('href'), originUrl) || originUrl;

      if (!imageUrl && !priceText && description.length < 18) return;

      seenCardTitles.add(title.toLowerCase());
      cards.push({
        title,
        description: description.slice(0, 160) || `Thông tin chi tiết về ${title}`,
        imageUrl,
        priceText,
        href,
        tag: priceText ? 'Gói dịch vụ' : 'Chuyên mục',
      });
    }
  );

  // Fallback card synthesis from clean h2/h3 headings if container heuristic found < 3
  if (cards.length < 3) {
    $('h2, h3').each((_, el) => {
      if (cards.length >= 6) return;
      const title = $(el).text().replace(/\s+/g, ' ').trim();
      if (
        title.length >= 5 &&
        title.length <= 85 &&
        !seenCardTitles.has(title.toLowerCase())
      ) {
        seenCardTitles.add(title.toLowerCase());
        const nextText = $(el).next('p, div').text().replace(/\s+/g, ' ').trim();
        const priceMatch = nextText.match(priceRegex);
        const $nearImg = $(el).parent().find('img').first();
        const $nearLink = $(el).find('a[href]').first().length
          ? $(el).find('a[href]').first()
          : $(el).parent().find('a[href]').first();

        cards.push({
          title,
          description: nextText.slice(0, 150) || `Tìm hiểu chi tiết dịch vụ ${title} tại ${brandName}.`,
          imageUrl: $nearImg.length ? extractImageUrl($nearImg, originUrl) : null,
          priceText: priceMatch ? priceMatch[0] : null,
          href: resolveAbsoluteUrl($nearLink.attr('href'), originUrl) || originUrl,
          tag: priceMatch ? 'Bảng giá' : 'Nổi bật',
        });
      }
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

  // Contacts extraction (phones, emails, addresses)
  const fullText = $('body').text().replace(/\s+/g, ' ');
  const phoneMatches = fullText.match(/(?:\+84|0)(?:[\s.-]?\d){8,10}/g) ?? [];
  const phones = [...new Set(phoneMatches.map((p) => p.trim()))].slice(0, 3);

  const emailMatches =
    fullText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? [];
  const emails = [...new Set(emailMatches)].slice(0, 3);

  const addresses: string[] = [];
  $('footer p, footer li, footer div, .address').each((_, el) => {
    if (addresses.length >= 2) return;
    const t = $(el).text().replace(/\s+/g, ' ').trim();
    if (
      t.length >= 18 &&
      t.length <= 140 &&
      /(quận|phường|đường|tp\.|hồ chí minh|hà nội|đà nẵng|tầng|lầu|số \d)/i.test(t) &&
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
    const abs = resolveAbsoluteUrl($(el).attr('href'), originUrl);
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

  return {
    domain,
    originUrl,
    brandName,
    logoUrl,
    faviconUrl,
    pageTitle,
    metaDescription,
    canonicalUrl,
    hero: {
      headline,
      subheadline,
      heroImageUrl,
      ctaText: navItems[0]?.label ? 'Đặt lịch / Tư vấn Ngay' : 'Khám phá Ngay',
      ctaHref: cards[0]?.href || originUrl,
    },
    navItems: navItems.slice(0, 7),
    cards: cards.slice(0, 9),
    highlights,
    contacts: { phones, emails, addresses },
    discoveredInternalLinks,
    discoveredExternalDomains: [...discoveredExternalDomains].slice(0, 12),
  };
}
