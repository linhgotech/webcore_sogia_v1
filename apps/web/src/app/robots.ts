import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const allowIndex = process.env.ALLOW_SEARCH_INDEX === 'true';
  const baseUrl = process.env.PUBLIC_BASE_URL ?? 'https://sogia.lamthutuc.vn';

  // While operating on temporary/staging domain sogia.lamthutuc.vn,
  // keep ALLOW_SEARCH_INDEX=false unless intentionally publishing SEO pages early.
  if (!allowIndex) {
    return {
      rules: {
        userAgent: '*',
        disallow: '/',
      },
    };
  }

  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/giai-phap/', '/bao-cao/'],
      disallow: ['/preview/', '/api/', '/edge-proxy/'],
    },
    sitemap: `${baseUrl}/api/v1/seo/sitemap.xml`,
  };
}
