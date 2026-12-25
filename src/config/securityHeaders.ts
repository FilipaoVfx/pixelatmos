/**
 * Security headers — single source of truth.
 *
 * These must be applied twice, because Astro middleware only runs for SSR
 * routes: almost every page here is `prerender = true` and is served straight
 * from Cloudflare's asset store, bypassing middleware entirely. That is why the
 * site shipped with no CSP in production despite middleware.ts setting one.
 *
 *   - SSR routes  -> src/middleware.ts imports these
 *   - Static pages -> public/_headers repeats them literally
 *
 * public/_headers cannot import, so the two are kept in sync by
 * securityHeaders.test.ts, which fails if they drift.
 */

export const CSP = [
  "default-src 'self'",
  "img-src 'self' data: https: blob:",
  `script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.clarity.ms https://static.cloudflareinsights.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  // blob: is how ASCII Lab reads the visitor's own video; without it media-src
  // falls back to default-src and every upload is blocked.
  "media-src 'self' blob:",
  `connect-src 'self' https://fonts.gstatic.com https://cauitdpbsedajkuodsaf.supabase.co https://openrouter.ai https://*.clarity.ms https://c.bing.com https://cloudflareinsights.com`,
  `frame-src 'self'`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  'upgrade-insecure-requests',
].join('; ');

/** Every security header, in the order public/_headers lists them. */
export const SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy': CSP,
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'X-Frame-Options': 'SAMEORIGIN',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // camera is same-origin only: Auroglyph asks for it when the visitor taps Camera.
  'Permissions-Policy': 'camera=(self), microphone=(), geolocation=(), interest-cohort=()',
};
