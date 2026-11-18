import { describe, expect, it } from 'vitest';
import { extractStructuredSiteContent } from './dom-extractor';
import {
  FREE_STORY_THEME_KEYS,
  renderLuxuryIndustryHtml,
  STORY_THEMES,
} from './industry-templates';

describe('Brand Palette Extraction & 12 Story Themes', () => {
  it('extracts signature brand colors and logo from target website HTML', () => {
    const html = `
      <!doctype html>
      <html>
        <head>
          <title>Phòng khám Victoria | Y tế Cao cấp</title>
          <meta name="theme-color" content="#0B5ED7" />
          <style>:root { --secondary-color: #E67E22; }</style>
        </head>
        <body>
          <header>
            <img class="logo" src="/assets/brand-logo.png" alt="Victoria Logo" />
          </header>
          <main>
            <h1>Chăm sóc sức khỏe toàn diện</h1>
            <p>Dịch vụ thăm khám tận tâm với quy trình chuẩn quốc tế tại TP.HCM.</p>
          </main>
        </body>
      </html>
    `;

    const structured = extractStructuredSiteContent(
      html,
      'victoriavn.com',
      'https://victoriavn.com/'
    );

    expect(structured.logoUrl).toBe('https://victoriavn.com/assets/brand-logo.png');
    expect(structured.brandPalette.primaryColor).toBe('#0B5ED7');
    expect(structured.brandPalette.secondaryColor).toBe('#E67E22');
    expect(structured.brandPalette.source).toBe('META_THEME_COLOR');

    const rendered = renderLuxuryIndustryHtml(structured, {
      templateKey: 'soft-neumorph-story-v1',
      injectJsonLd: true,
      antiPhishingBadge: true,
    });
    expect(rendered).toContain('#0B5ED7');
    expect(rendered).toContain('https://victoriavn.com/assets/brand-logo.png');
    expect(rendered).toContain('SO GIÁ Story Theme');
  });

  it('exposes 12 story themes with 5 free tiers and 7 email-unlocked tiers', () => {
    expect(STORY_THEMES.length).toBe(12);
    expect(FREE_STORY_THEME_KEYS.length).toBe(5);
    expect(STORY_THEMES.filter((t) => t.tier === 'EMAIL_UNLOCKED').length).toBe(7);
  });
});
