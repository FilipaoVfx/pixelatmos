/**
 * Read-only totals for the Telegram bot on the VPS: what people did with each piece.
 *
 * Uses the same signature as daily-publish, so only the holder of the factory's
 * private key can ask. Deployed with verify_jwt = false because it does its own check.
 */
import { createClient } from 'jsr:@supabase/supabase-js@2';

const PUBLIC_KEY = 'DyvxhhxhLNxORovJ1iLxYFkKbV0/hGqxYMQ+i55IEFk=';
const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const day = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

Deno.serve(async (req) => {
  if (req.method !== 'POST') return reply(405, { error: 'method' });
  if (Number(req.headers.get('content-length') ?? 0) > 2_000) return reply(413, { error: 'size' });
  const raw = new Uint8Array(await req.arrayBuffer());
  try {
    const key = await crypto.subtle.importKey('raw', bytes(PUBLIC_KEY), 'Ed25519', false, ['verify']);
    if (!(await crypto.subtle.verify('Ed25519', key, bytes(req.headers.get('x-firma') ?? ''), raw))) throw 0;
  } catch {
    return reply(401, { error: 'signature' });
  }
  const body = JSON.parse(new TextDecoder().decode(raw));
  if (Math.abs(Date.now() - body.ts) > 5 * 60_000) return reply(401, { error: 'expired' });
  if (body.accion !== 'metricas') return reply(400, { error: 'action' });
  if (!day(body.desde) || !day(body.hasta) || body.desde > body.hasta) return reply(422, { error: 'dates' });

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data, error } = await db.rpc('piece_report', { p_from: body.desde, p_to: body.hasta });
  return error ? reply(500, { error: 'database' }) : reply(200, data);
});
