/**
 * Receives the daily pieces from the wallpaper factory on the VPS.
 *
 * The factory signs every request with its own Ed25519 key; only the public half
 * is here, so nothing in this file is secret. That key can publish or hide daily
 * pieces and nothing else: the service role never leaves Supabase.
 * Deployed with verify_jwt = false because it does its own check.
 */
import { createClient } from 'jsr:@supabase/supabase-js@2';

const PUBLIC_KEY = 'DyvxhhxhLNxORovJ1iLxYFkKbV0/hGqxYMQ+i55IEFk=';
const THEMES: Record<string, string> = { cosmos: 'daily-cosmos', gems: 'daily-gems', betta: 'daily-aquarium' };
const PER_DAY = 12;
/** One featured piece a week. These are the only ones search engines may index. */
const FEATURE_EVERY = 6 * 864e5;

const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const text = (v: unknown, max: number) => typeof v === 'string' && v.length > 0 && v.length <= max && !/[<>]/.test(v);

/** Why a piece is refused, or null when it is fine. */
// deno-lint-ignore no-explicit-any
function problem(p: any): string | null {
  if (!p || typeof p !== 'object') return 'piece';
  if (!/^[a-z0-9-]{6,80}$/.test(p.slug ?? '')) return 'slug';
  if (!Object.hasOwn(THEMES, p.theme) || THEMES[p.theme] !== p.player) return 'theme';
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}$/.test(p.cycle ?? '')) return 'cycle';
  if (!text(p.name, 60) || !text(p.kind, 60) || !text(p.summary, 240)) return 'texts';
  if (!Array.isArray(p.about) || p.about.length !== 2 || !p.about.every((t: unknown) => text(t, 700))) return 'about';
  if (!Array.isArray(p.facts) || p.facts.length > 12 || !p.facts.every((f: { label: unknown; value: unknown }) => text(f?.label, 30) && text(f?.value, 120))) return 'facts';
  if (!/^#[0-9a-f]{6}$/.test(p.accent ?? '')) return 'accent';
  if (!p.recipe || typeof p.recipe !== 'object' || JSON.stringify(p.recipe).length > 5000) return 'recipe';
  const s = p.seo;
  if (!s || !text(s.title, 70) || !text(s.description, 170) || !text(s.subject, 60)) return 'seo';
  if (!Array.isArray(s.keywords) || s.keywords.length > 10 || !s.keywords.every((k: unknown) => text(k, 60))) return 'keywords';
  if (!Array.isArray(s.concepts) || s.concepts.length > 8 || !s.concepts.every((c: { term: unknown; definition: unknown }) => text(c?.term, 60) && text(c?.definition, 400))) return 'concepts';
  if (!Array.isArray(s.faqs) || s.faqs.length > 8 || !s.faqs.every((f: { q: unknown; a: unknown }) => text(f?.q, 160) && text(f?.a, 700))) return 'faqs';
  return null;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return reply(405, { error: 'method' });
  if (Number(req.headers.get('content-length') ?? 0) > 3_000_000) return reply(413, { error: 'size' });
  const raw = new Uint8Array(await req.arrayBuffer());
  try {
    const key = await crypto.subtle.importKey('raw', bytes(PUBLIC_KEY), 'Ed25519', false, ['verify']);
    if (!(await crypto.subtle.verify('Ed25519', key, bytes(req.headers.get('x-firma') ?? ''), raw))) throw 0;
  } catch {
    return reply(401, { error: 'signature' });
  }
  const body = JSON.parse(new TextDecoder().decode(raw));
  if (Math.abs(Date.now() - body.ts) > 5 * 60_000) return reply(401, { error: 'expired' });

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

  if (body.accion === 'ocultar') {
    const { data, error } = await db.from('daily_pieces').update({ hidden: true }).eq('slug', String(body.slug)).select('slug');
    return error ? reply(500, { error: 'database' }) : reply(data.length ? 200 : 404, { hidden: data.length });
  }
  if (body.accion === 'destacar') {
    const note = String(body.nota ?? '').trim();
    if (note.length < 200 || note.length > 2000 || /[<>]/.test(note)) return reply(422, { error: 'note' });
    const { count } = await db.from('daily_pieces').select('slug', { count: 'exact', head: true }).gte('featured_at', new Date(Date.now() - FEATURE_EVERY).toISOString());
    if (count === null || count > 0) return reply(429, { error: 'one a week' });
    const { data, error } = await db.from('daily_pieces').update({ featured_at: new Date().toISOString(), featured_note: note }).eq('slug', String(body.slug)).eq('hidden', false).select('slug');
    return error ? reply(500, { error: 'database' }) : reply(data.length ? 200 : 404, { featured: data.length });
  }
  if (body.accion !== 'publicar') return reply(400, { error: 'action' });

  const p = body.pieza;
  const why = problem(p);
  if (why) return reply(422, { error: why });
  const { data: known } = await db.from('daily_pieces').select('slug').eq('slug', p.slug).maybeSingle();
  if (known) return reply(200, { slug: p.slug, repeated: true }); // a retry after a lost answer

  const { count } = await db.from('daily_pieces').select('slug', { count: 'exact', head: true }).gte('created_at', new Date(Date.now() - 864e5).toISOString());
  if ((count ?? 0) >= PER_DAY) return reply(429, { error: 'daily limit' });

  const poster = bytes(String(body.poster ?? ''));
  if (poster.length < 5_000 || poster.length > 1_500_000 || poster[0] !== 0xff || poster[1] !== 0xd8) return reply(422, { error: 'poster' });
  const path = `daily/${p.slug}.jpg`;
  const up = await db.storage.from('images').upload(path, poster, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: true });
  if (up.error) return reply(500, { error: 'storage' });

  const { slug, theme, name, kind, summary, about, facts, accent, player, recipe, seo, cycle } = p;
  const { error } = await db.from('daily_pieces').insert({ slug, theme, name, kind, summary, about, facts, accent, player, recipe, seo, cycle, poster: db.storage.from('images').getPublicUrl(path).data.publicUrl });
  if (error) return reply(error.code === '23505' ? 409 : 500, { error: error.code === '23505' ? 'cycle already has this theme' : 'database' });
  return reply(201, { slug });
});
