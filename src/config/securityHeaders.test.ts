import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { SECURITY_HEADERS, CSP } from './securityHeaders';

/**
 * public/_headers cannot import TypeScript, so it repeats the policy literally.
 * These tests are the guard against the two drifting apart — the same class of
 * bug that left the nav and sidebar with different tool lists.
 */
const headersFile = fs.readFileSync('public/_headers', 'utf8');

describe('public/_headers stays in sync with securityHeaders.ts', () => {
  it('contains every header with the exact value', () => {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      expect(headersFile, `${name} missing or stale in public/_headers — run: npx tsx scripts/gen-headers.mjs`).toContain(`  ${name}: ${value}`);
    }
  });

  it('applies them to every path', () => {
    expect(headersFile).toContain('/*');
  });
});

describe('Permissions-Policy', () => {
  it('allows the camera on this site only and keeps the microphone off', () => {
    expect(SECURITY_HEADERS['Permissions-Policy']).toContain('camera=(self)');
    expect(SECURITY_HEADERS['Permissions-Policy']).toContain('microphone=()');
  });
});

describe('CSP allows what the site actually loads', () => {
  it('keeps the existing third parties working', () => {
    for (const host of ['www.googletagmanager.com', 'clarity.ms', 'supabase.co', 'openrouter.ai', 'fonts.gstatic.com', 'static.cloudflareinsights.com', 'https://cloudflareinsights.com']) {
      expect(CSP).toContain(host);
    }
  });

  it('lets ASCII Lab open a video the visitor picked (blob: URL)', () => {
    expect(CSP).toMatch(/(^|; )media-src 'self' blob:(;|$)/);
  });

  it('keeps the directives that cost nothing and block real attacks', () => {
    expect(CSP).toContain("object-src 'none'");
    expect(CSP).toContain("base-uri 'self'");
    expect(CSP).toContain("form-action 'self'");
    expect(CSP).toContain("frame-ancestors 'self'");
  });

  it('does not fall back to a wildcard script-src', () => {
    expect(CSP).not.toMatch(/script-src[^;]*\*/);
  });
});
