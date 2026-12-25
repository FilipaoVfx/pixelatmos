/**
 * Live pieces that come as self-contained players in public/players/ (WebGL 2),
 * and the full list of everything that can run as a live wallpaper or on a
 * projector. The bettas have their own engine and data in bettas.ts.
 */
import { AQUASCAPES } from './aquascapes';
import { ATMOSPHERES, STONE_PIECES } from './minerals';
import { UNDERGROUND } from './underground';
import unlisted from './unlisted.json';
import { BETTAS, bettaPath, livePath, posterPath, previewPath, sharePath } from './bettas';

export interface PieceOption {
  /** Name in the page address, e.g. ?style=classic */
  key: 'dance' | 'style';
  label: string;
  /** What the player calls it. */
  player: 'danza' | 'estilo';
  values: { id: string; label: string }[];
}

export interface LivePiece {
  slug: string;
  name: string;
  kind: string;
  group: 'aquascape' | 'duet' | 'atmosphere' | 'geode' | 'stone' | 'underground';
  summary: string;
  about: [string, string];
  facts: { label: string; value: string }[];
  /** Player file and, for pages that hold several works, which one. */
  player: { file: string; work?: string };
  options: PieceOption[];
  /** The light follows the pointer. */
  pointer?: boolean;
}

const STYLE: PieceOption = {
  key: 'style',
  label: 'Style',
  player: 'estilo',
  values: [{ id: 'silk', label: 'Silk' }, { id: 'classic', label: 'Classic' }],
};

const FIRST: LivePiece[] = [
  {
    slug: 'romeo-and-juliet',
    name: 'Romeo & Juliet',
    kind: 'Betta duet',
    group: 'duet',
    summary: 'A crimson and a pearl betta dance under moonlight, trailing ink through the water.',
    about: [
      'Two long-finned bettas, one crimson and one pearl, circle, chase and wrap around each other in dark water. Their fins push a simulated fluid, so every turn leaves a swirl of ink that keeps moving after they pass.',
      'The dance is improvised: the piece chooses among eight figures and never plays the same way twice. If you prefer a piece with a beginning and an end, choose the choreographed version, which lasts 98 seconds.',
    ],
    facts: [
      { label: 'Motion', value: 'Improvised or choreographed, no interaction' },
      { label: 'Colors', value: 'Crimson, pearl, midnight blue' },
      { label: 'Good for', value: 'Dark rooms, projectors, large screens' },
    ],
    player: { file: 'romeo-and-juliet.html' },
    options: [
      { key: 'dance', label: 'Dance', player: 'danza', values: [{ id: 'improvised', label: 'Improvised' }, { id: 'choreographed', label: 'Choreographed' }] },
      STYLE,
    ],
  },
  {
    slug: 'falling-geodes',
    name: 'Falling Geodes',
    kind: 'Geode',
    group: 'geode',
    summary: 'Rough stones fall through the dark and crack open to show glowing crystal inside.',
    about: [
      'Plain gray stones drift down, turning slowly. Now and then one splits in two and the crystal inside lights up the rest: amethyst, blue, green, amber or rose. Time slows for a moment when a large one opens.',
      'Because the background stays black, the stones seem to hang in the room when you project them on a wall.',
    ],
    facts: [
      { label: 'Motion', value: 'Slow fall, sudden openings' },
      { label: 'Colors', value: 'Black, amethyst, blue, green, amber' },
      { label: 'Good for', value: 'Projectors, dark desktops' },
    ],
    player: { file: 'geodes.html', work: 'caida' },
    options: [STYLE],
  },
  {
    slug: 'inside-the-geode',
    name: 'Inside the Geode',
    kind: 'Geode',
    group: 'geode',
    summary: 'A slow flight through a tunnel of crystal, following a light that stays just ahead.',
    about: [
      'The camera travels through the inside of a geode with crystal on every side. A small light moves ahead of it, and the facets catch its glow as you pass.',
      'It is the most immersive piece of the collection on a large image, and also one of the heaviest. If it stutters on an older computer, choose Endless Agate instead.',
    ],
    facts: [
      { label: 'Motion', value: 'Continuous flight' },
      { label: 'Colors', value: 'Blue, teal and shifting mineral tones' },
      { label: 'Good for', value: 'Full walls, TVs, fast computers' },
    ],
    player: { file: 'geodes.html', work: 'interior' },
    options: [STYLE],
  },
  {
    slug: 'endless-agate',
    name: 'Endless Agate',
    kind: 'Geode',
    group: 'geode',
    summary: 'The bands of a cut agate open one inside another in a zoom that never reaches the center.',
    about: [
      'A cut agate shows rings of color around a hollow. Here each ring opens to reveal another, and another inside that, so you keep moving toward a center that never arrives.',
      'The movement is steady and has no sudden events, which makes it a good background for reading, music or falling asleep. It works equally well upright on a phone.',
    ],
    facts: [
      { label: 'Motion', value: 'Slow endless zoom' },
      { label: 'Colors', value: 'Banded mineral tones' },
      { label: 'Good for', value: 'Phones, bedrooms, ceilings' },
    ],
    player: { file: 'geodes.html', work: 'agata' },
    options: [STYLE],
  },
];

export const PIECES: LivePiece[] = [...AQUASCAPES, FIRST[0], ...ATMOSPHERES, ...FIRST.slice(1), ...STONE_PIECES, ...UNDERGROUND];

/** Pieces whose pages stay out of search engines, sitemaps and structured data. */
export const isListed = (slug: string) => !unlisted.includes(slug);

export const piecePath = (slug: string) => `/live-wallpapers/${slug}/`;
/** Projector Stage with this piece already chosen. */
export const stagePath = (slug: string) => `/projector-visuals/?piece=${slug}`;
export const artPath = (slug: string, extension: 'webp' | 'jpg' | 'mp4') => `/live-art/${slug}.${extension}`;

export interface LiveItem {
  slug: string;
  name: string;
  kind: string;
  summary: string;
  page: string;
  live: string;
  poster: string;
  share: string;
  preview: string;
  /** Dark pieces suit projectors: black is simply no light on the wall. */
  dark: boolean;
}

export const LIVE_ITEMS: LiveItem[] = [
  ...PIECES.map((p) => ({
    slug: p.slug, name: p.name, kind: p.kind, summary: p.summary,
    page: piecePath(p.slug), live: livePath(p.slug),
    poster: artPath(p.slug, 'webp'), share: artPath(p.slug, 'jpg'), preview: artPath(p.slug, 'mp4'), dark: true,
  })),
  ...BETTAS.map((b) => ({
    slug: b.slug, name: b.name, kind: b.variety, summary: b.summary,
    page: bettaPath(b.slug), live: livePath(b.slug),
    poster: posterPath(b.slug), share: sharePath(b.slug), preview: previewPath(b.slug), dark: b.look.scene !== 'veil',
  })),
];

/** What search engines are told about. */
export const LISTED_ITEMS = LIVE_ITEMS.filter((i) => isListed(i.slug));

/**
 * Address of a player for the options in a query string such as
 * ?style=classic&dance=choreographed&title=0&fps=60&brightness=80.
 * Unknown keys and values are ignored.
 */
export function playerUrl(piece: LivePiece, query: string, defaults: { fps: 30 | 60 }): string {
  const asked = new URLSearchParams(query);
  const out = new URLSearchParams({ fondo: '' });
  for (const option of piece.options) {
    const index = option.values.findIndex((v) => v.id === asked.get(option.key));
    if (index > 0) out.set(option.player, String(index));
  }
  if (asked.get('title') === '0') out.set('titulo', 'false');
  const fps = asked.get('fps') === '60' ? 60 : asked.get('fps') === '30' ? 30 : defaults.fps;
  out.set('fps', fps === 60 ? '1' : '0');
  const brightness = Number(asked.get('brightness'));
  if (brightness >= 20 && brightness < 100) out.set('brillo', String(Math.round(brightness)));
  return `/players/${piece.player.file}?${out}${piece.player.work ? `#${piece.player.work}` : ''}`;
}
