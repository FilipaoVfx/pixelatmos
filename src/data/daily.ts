/**
 * Daily pieces: made by the wallpaper factory, three every eight hours, and read
 * from Supabase when the page is requested. A piece is a recipe (colors, shapes,
 * behavior) that one of the players in public/players/daily-*.html draws.
 */
import { supabase } from '../lib/supabase';

export const DAILY_THEMES = { cosmos: 'Cosmos', gems: 'Gemstones', betta: 'Aquariums' } as const;
export type DailyTheme = keyof typeof DAILY_THEMES;

export interface DailyPiece {
  slug: string;
  theme: DailyTheme;
  name: string;
  kind: string;
  summary: string;
  about: string[];
  facts: { label: string; value: string }[];
  accent: string;
  player: string;
  recipe: Record<string, unknown>;
  seo: {
    title: string;
    description: string;
    subject: string;
    keywords: string[];
    concepts: { term: string; definition: string }[];
    faqs: { q: string; a: string }[];
  };
  poster: string;
  created_at: string;
  /** Set when a person picked it and wrote about it. Only these pieces are open to search. */
  featured_at: string | null;
  featured_note: string | null;
}

const PLAYERS = ['daily-cosmos', 'daily-gems', 'daily-aquarium', 'daily-betta']; // the last one draws the first bettas
export const DAILY_PAGE = 24;
/** The first bettas were made before every piece came in both styles. */
export const hasStyles = (piece: Pick<DailyPiece, 'player'>) => piece.player !== 'daily-betta';
export const dailyPath = (slug: string) => `/daily/${slug}/`;
export const dailyLivePath = (slug: string) => `/daily/live/${slug}/`;

/** Address of the player with the recipe inside, base64url. */
export function dailyPlayerUrl(piece: Pick<DailyPiece, 'player' | 'recipe'>, fps: 30 | 60, classic = false): string {
  const player = PLAYERS.includes(piece.player) ? piece.player : PLAYERS[0];
  const recipe = btoa(JSON.stringify(piece.recipe)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `/players/${player}.html?fondo&fps=${fps === 60 ? 1 : 0}${classic ? '&estilo=1' : ''}&g=${recipe}`;
}

/** Newest first. `before` is the created_at of the last piece already shown. */
export async function recentPieces(theme: DailyTheme | null, before: string | null, limit = DAILY_PAGE): Promise<DailyPiece[]> {
  let query = supabase.from('daily_pieces').select('slug,theme,name,kind,summary,poster,created_at').order('created_at', { ascending: false }).limit(limit);
  if (theme) query = query.eq('theme', theme);
  if (before && !Number.isNaN(Date.parse(before))) query = query.lt('created_at', before);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data as unknown as DailyPiece[];
}

export interface HubPieces {
  pieces: DailyPiece[];
  failed: boolean;
  /** Link to the pieces before these. */
  older: string | null;
  /** This view is itself a page of older pieces. */
  before: boolean;
}

export async function hubPieces(theme: DailyTheme | null, url: URL): Promise<HubPieces> {
  const before = url.searchParams.get('before');
  try {
    const pieces = await recentPieces(theme, before);
    const older = pieces.length === DAILY_PAGE ? `${url.pathname}?${new URLSearchParams({ before: pieces[pieces.length - 1].created_at })}` : null;
    return { pieces, older, failed: false, before: !!before };
  } catch (e) {
    console.error('daily gallery', e);
    return { pieces: [], older: null, failed: true, before: !!before };
  }
}

/** The featured pieces, for the sitemap: the only ones search engines may index. */
export async function featuredPieces(): Promise<Pick<DailyPiece, 'slug' | 'poster' | 'featured_at'>[]> {
  const { data, error } = await supabase.from('daily_pieces').select('slug,poster,featured_at').not('featured_at', 'is', null).order('featured_at', { ascending: false }).limit(1000);
  if (error) throw new Error(error.message);
  return data;
}

export async function dailyPiece(slug: string): Promise<DailyPiece | null> {
  if (!/^[a-z0-9-]{6,80}$/.test(slug)) return null;
  const { data, error } = await supabase.from('daily_pieces').select('*').eq('slug', slug).maybeSingle();
  if (error) throw new Error(error.message);
  return data as DailyPiece | null;
}
