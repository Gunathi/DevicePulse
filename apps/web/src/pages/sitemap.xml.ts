import type { APIRoute } from 'astro';
import { SEO_ROUTES } from '../data/seoRoutes';

export const GET: APIRoute = ({ site }) => {
  const baseUrl = (site ?? new URL('https://devicepulse.io')).toString().replace(/\/$/, '');
  const urls = Object.keys(SEO_ROUTES).map((slug) => {
    const loc = slug === '/' ? baseUrl : `${baseUrl}${slug}`;
    const priority = slug === '/' || ['/webcam-test', '/mic-test', '/speaker-test', '/controller-test'].includes(slug)
      ? '1.0'
      : '0.8';
    return `  <url>
    <loc>${loc}</loc>
    <changefreq>weekly</changefreq>
    <priority>${priority}</priority>
  </url>`;
  });

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};

