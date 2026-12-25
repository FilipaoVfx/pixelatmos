import type { APIRoute } from 'astro';
import { LIVE_ITEMS } from '../../data/live-art';
import { ACTIONS } from '../../lib/pulse';

/**
 * Adds one to a daily total. It stores no address, cookie or identifier: only the
 * piece, what happened, the kind of device, the country and a word for the source.
 * Always answers 204, so a page never waits or fails because of it.
 */
export const prerender = false;

const PIECES = new Set([...LIVE_ITEMS.map((i) => i.slug), 'auroglyph']);
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|embed|monitor|curl|wget|python|axios|node/i;
const done = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });

/** Holds back a flood from one address. Lives in memory for a minute and is never written down. */
const recent = new Map<string, number>();
let cleared = 0;
function flooding(ip: string): boolean {
  const now = Date.now();
  if (now - cleared > 60_000) {
    recent.clear();
    cleared = now;
  }
  const n = (recent.get(ip) ?? 0) + 1;
  recent.set(ip, n);
  return n > 40;
}

export function readEvent(raw: string): { piece: string; action: string; source: string } | null {
  if (raw.length > 300) return null;
  try {
    const { piece, action, source } = JSON.parse(raw) as Record<string, unknown>;
    if (typeof piece !== 'string' || !(PIECES.has(piece) || /^daily\/[a-z0-9-]{6,80}$/.test(piece))) return null;
    if (!(ACTIONS as readonly unknown[]).includes(action)) return null;
    return { piece, action: action as string, source: typeof source === 'string' && /^[a-z]{1,12}$/.test(source) ? source : 'other' };
  } catch {
    return null;
  }
}

export function deviceOf(ua: string): 'phone' | 'tablet' | 'computer' {
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return 'tablet';
  return /mobi|iphone|ipod/i.test(ua) ? 'phone' : 'computer';
}

export const POST: APIRoute = async ({ request, locals }) => {
  const ua = request.headers.get('user-agent') ?? '';
  const site = request.headers.get('sec-fetch-site');
  if (!ua || BOT.test(ua) || (site && site !== 'same-origin') || flooding(request.headers.get('cf-connecting-ip') ?? '')) return done();
  const event = readEvent(await request.text());
  const env = locals.runtime?.env;
  if (!event || !env?.SUPABASE_SERVICE_ROLE_KEY) return done();
  const country = (request.headers.get('cf-ipcountry') ?? 'XX').toUpperCase();
  const write = fetch(`${env.PUBLIC_SUPABASE_URL}/rest/v1/rpc/count_piece_event`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
    body: JSON.stringify({ p_piece: event.piece, p_action: event.action, p_device: deviceOf(ua), p_country: /^[A-Z0-9]{2}$/.test(country) ? country : 'XX', p_source: event.source }),
  }).then(async (r) => { if (!r.ok) console.error('piece event not counted:', r.status, (await r.text()).slice(0, 200)); }, (e) => console.error('piece event not counted:', String(e)));
  // Answer right away and let the write finish behind.
  if (locals.runtime?.ctx?.waitUntil) locals.runtime.ctx.waitUntil(write);
  else await write;
  return done();
};
