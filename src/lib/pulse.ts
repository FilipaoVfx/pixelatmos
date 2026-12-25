/**
 * Counts what people do with each piece, without identifying anyone: no cookie,
 * no visitor or session id, no IP. The server only adds one to a daily total
 * (see src/pages/api/event.ts). Visitors who send Do Not Track or Global
 * Privacy Control are not counted.
 */
export const ACTIONS = ['view', 'watch', 'card', 'fullscreen', 'copy', 'still', 'clip', 'live', 'projector', 'name', 'camera', 'upload', 'record', 'share', 'silk', 'classic'] as const;
export type Action = (typeof ACTIONS)[number];

const HOSTS = ['pixelatmos.com', 'www.pixelatmos.com'];
const NOT_PIECES = ['live', 'bettas', 'aquariums', 'cosmos', 'gems'];
const MAX_REPEATS = 5;
const OWNER = 'cw-owner';
const sent = new Map<string, number>();

/** Which piece an address belongs to, or null for every other page. */
export function pieceFromPath(path: string): string | null {
  const [a, b, c] = path.split('/').filter(Boolean);
  if (a === 'daily') return b === 'live' ? (c ? `daily/${c}` : null) : b && !NOT_PIECES.includes(b) ? `daily/${b}` : null;
  if ((a === 'live-wallpapers' || a === 'betta-wallpapers' || a === 'live') && b) return b;
  if (a === 'auroglyph') return 'auroglyph';
  return null;
}

/** Where a visit came from, as one of a few words. The full address never leaves the browser. */
export function sourceOf(search: string, referrer: string, host: string): string {
  const tag = (new URLSearchParams(search).get('utm_source') ?? '').toLowerCase();
  let from = '';
  try {
    from = referrer ? new URL(referrer).hostname.toLowerCase() : '';
  } catch {
    // An unreadable referrer counts as direct.
  }
  if (!tag && from && from.replace(/^www\./, '') === host.replace(/^www\./, '')) return 'internal';
  const text = tag || from;
  if (!text) return 'direct';
  const known: [RegExp, string][] = [
    [/tiktok/, 'tiktok'], [/instagram/, 'instagram'], [/pinterest|pin\.it/, 'pinterest'], [/facebook|fb\./, 'facebook'], [/youtu/, 'youtube'],
    [/whatsapp|wa\.me/, 'whatsapp'], [/telegram|t\.me/, 'telegram'], [/reddit/, 'reddit'], [/twitter|^x$|x\.com|t\.co$/, 'x'],
    [/chatgpt|openai|perplexity|claude\.ai|gemini|copilot/, 'ai'], [/google/, 'google'], [/bing|duckduckgo|yahoo|ecosia|brave/, 'search'],
  ];
  return known.find(([re]) => re.test(text))?.[1] ?? 'other';
}

function allowed(): boolean {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (!HOSTS.includes(location.hostname) || n.globalPrivacyControl || n.doNotTrack === '1') return false;
  try {
    return localStorage.getItem(OWNER) !== '1';
  } catch {
    return true;
  }
}

export function pulse(piece: string, action: Action): void {
  try {
    const key = `${piece} ${action}`;
    const times = sent.get(key) ?? 0;
    if (times >= MAX_REPEATS || !allowed()) return;
    sent.set(key, times + 1);
    navigator.sendBeacon('/api/event', JSON.stringify({ piece, action, source: sourceOf(location.search, document.referrer, location.hostname) }));
  } catch {
    // Counting must never break the page.
  }
}

/** The owner opens the site once with ?owner=1 on each device to leave their own visits out (?owner=0 undoes it). */
function rememberOwner(): void {
  const v = new URLSearchParams(location.search).get('owner');
  if (v !== '1' && v !== '0') return;
  try {
    if (v === '1') localStorage.setItem(OWNER, '1');
    else localStorage.removeItem(OWNER);
  } catch {
    // Without storage the visits are simply counted.
  }
}

/** Runs once `seconds` have passed with the page in view. */
function afterWatching(seconds: number, run: () => void): void {
  let seen = 0;
  const timer = setInterval(() => {
    if (document.visibilityState !== 'visible' || ++seen < seconds) return;
    clearInterval(timer);
    run();
  }, 1000);
}

/** Wires a whole page: its view, time spent, clicks on cards, and the daily page's buttons. */
export function watchPage(): void {
  rememberOwner();
  const here = pieceFromPath(location.pathname);
  const wallpaper = /^\/(daily\/)?live\//.test(location.pathname);
  if (here && wallpaper) afterWatching(10, () => pulse(here, 'live'));
  else if (here) {
    pulse(here, 'view');
    afterWatching(30, () => pulse(here, 'watch'));
  }
  if (wallpaper) return;
  document.addEventListener('click', (e) => {
    const el = (e.target as Element | null)?.closest?.('a[href], button[id], button[data-style]');
    if (!el) return;
    if (here?.startsWith('daily/')) {
      if (el.id === 'full') return pulse(here, 'fullscreen');
      if (el.id === 'copy') return pulse(here, 'copy');
      const style = el.getAttribute('data-style');
      if (style) return pulse(here, style === '1' ? 'classic' : 'silk');
      if (/\.(jpe?g|png|webp)$/.test(el.getAttribute('href') ?? '')) return pulse(here, 'still');
    }
    if (!(el instanceof HTMLAnchorElement) || el.origin !== location.origin) return;
    const target = pieceFromPath(el.pathname);
    if (target && target !== here && target !== 'auroglyph') pulse(target, 'card');
  }, { capture: true });
}
