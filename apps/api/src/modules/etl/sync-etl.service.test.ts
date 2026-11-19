import { describe, expect, it } from 'vitest';
import { extractStructuredSiteContent } from '../proxy/dom-extractor';
import { renderLuxuryIndustryHtml } from '../proxy/industry-templates';
import { generateUniqueProjectCode } from './sync-etl.service';
import { CURATED_SEED_TEMPLATES } from '../templates/template-factory.service';

describe('Deterministic Content ETL, Canonical Link Resolver & Zero-Hallucination', () => {
  it('resolves relative href/src against base URL and records canonical mappings', () => {
    const html = `
      <!doctype html>
      <html>
        <head>
          <base href="https://shopkhach.vn/vn/" />
          <title>Cửa hàng Thời trang ABC</title>
        </head>
        <body>
          <header>
            <img class="logo" src="../images/logo.png" alt="Logo" />
            <nav>
              <a href="/san-pham/ao-so-mi">Áo sơ mi</a>
              <a href="tin-tuc/khai-truong">Tin tức</a>
            </nav>
          </header>
          <main>
            <h1>Bộ sưu tập Thu Đông</h1>
            <a class="btn-primary" href="/dat-hang">Đặt hàng trực tiếp</a>
            <div class="product-item">
              <img src="../images/ao-1.jpg" alt="Áo sơ mi lụa" />
              <h3>Áo sơ mi lụa cao cấp</h3>
              <p>Chất liệu lụa tự nhiên thoáng mát cho môi trường công sở.</p>
              <span>450.000đ</span>
              <a href="/san-pham/ao-so-mi-lua">Xem sản phẩm</a>
            </div>
            <article class="news-item">
              <h3>Khai trương chi nhánh mới 12/10/2026</h3>
              <p>Sự kiện khai trương cửa hàng trưng bày mới tại trung tâm quận 1.</p>
              <a href="/tin-tuc/khai-truong-q1">Đọc bài viết</a>
            </article>
          </main>
          <footer>
            <p>Số 120 Đường Lê Lợi, Quận 1, TP. Hồ Chí Minh</p>
            <p>MST: 0312345678 - Hotline: 0909123456</p>
          </footer>
        </body>
      </html>
    `;

    const extracted = extractStructuredSiteContent(html, 'shopkhach.vn', 'https://shopkhach.vn/');

    expect(extracted.logoUrl).toBe('https://shopkhach.vn/images/logo.png');
    expect(extracted.navItems[0]?.href).toBe('https://shopkhach.vn/san-pham/ao-so-mi');
    expect(extracted.navItems[1]?.href).toBe('https://shopkhach.vn/vn/tin-tuc/khai-truong');
    expect(extracted.hero.ctaText).toBe('Đặt hàng trực tiếp');
    expect(extracted.hero.ctaHref).toBe('https://shopkhach.vn/dat-hang');
    expect(extracted.productsServices.length).toBeGreaterThanOrEqual(1);
    expect(extracted.productsServices[0]?.href).toBe('https://shopkhach.vn/san-pham/ao-so-mi-lua');
    expect(extracted.articles.length).toBe(1);
    expect(extracted.articles[0]?.href).toBe('https://shopkhach.vn/tin-tuc/khai-truong-q1');
    expect(extracted.contacts.taxId).toBe('0312345678');
    expect(extracted.contacts.phones).toContain('0909123456');
    expect(extracted.urlMappings.some((m) => m.originalHref === '../images/logo.png')).toBe(true);
  });

  it('enforces Zero-Hallucination when origin lacks CTA, products, articles, or contacts', () => {
    const bareHtml = `
      <!doctype html>
      <html>
        <head><title>Đơn vị Tối giản</title></head>
        <body><main><h1>Trang giới thiệu đơn giản</h1></main></body>
      </html>
    `;

    const extracted = extractStructuredSiteContent(bareHtml, 'minimal.vn', 'https://minimal.vn/');

    expect(extracted.metaDescription).toBe('');
    expect(extracted.hero.ctaText).toBeNull();
    expect(extracted.hero.ctaHref).toBeNull();
    expect(extracted.productsServices).toEqual([]);
    expect(extracted.articles).toEqual([]);
    expect(extracted.contacts.phones).toEqual([]);
    expect(extracted.contacts.emails).toEqual([]);
    expect(extracted.contacts.taxId).toBeNull();

    const html = renderLuxuryIndustryHtml(extracted, { templateKey: 'modern-corporate-v1' });
    expect(html).not.toContain('Hotline doanh nghiệp');
    expect(html).not.toContain('contact@minimal.vn');
    expect(html).not.toContain('Đặt lịch / Tư vấn Ngay');
    expect(html).not.toContain('<main class="sg-section">');
  });

  it('generates collision-resistant SG-XXXXXX project codes and valid curated templates', () => {
    const code = generateUniqueProjectCode();
    expect(code).toMatch(/^SG-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/);
    expect(CURATED_SEED_TEMPLATES.length).toBeGreaterThanOrEqual(12);
    expect(CURATED_SEED_TEMPLATES.every((t) => /^TPL-[A-Z]+-\d{2}$/.test(t.code))).toBe(true);
  });
});
