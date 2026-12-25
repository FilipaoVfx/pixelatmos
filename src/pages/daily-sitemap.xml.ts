export const prerender = false;

import type { APIRoute } from 'astro';
import { dailyPath, featuredPieces } from '../data/daily';
import { HUBS } from '../data/daily-hubs';

const SITE = 'https://pixelatmos.com';
const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The four gallery pages and the featured pieces. The other daily pieces are
 * noindex, so they stay out: thousands of generated pages would be scaled content.
 */
export const GET: APIRoute = async () => {
  try {
    const pieces = await featuredPieces();
    const urls = pieces.map((p) => `  <url>
    <loc>${SITE}${dailyPath(p.slug)}</loc>
    <lastmod>${p.featured_at!.slice(0, 10)}</lastmod>
    <image:image><image:loc>${xml(p.poster)}</image:loc></image:image>
  </url>`);
    const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${Object.values(HUBS).map((h) => `  <url><loc>${SITE}${h.path}</loc></url>`).join('\n')}
${urls.join('\n')}
</urlset>`;
    return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=600, s-maxage=3600' } });
  } catch (e) {
    console.error('daily sitemap', e);
    return new Response('Unavailable', { status: 503 });
  }
};
