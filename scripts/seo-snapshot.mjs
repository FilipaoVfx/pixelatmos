/**
 * Guards what search engines see when the interface changes.
 *
 *   node scripts/seo-snapshot.mjs save  before.json   after building the current site
 *   node scripts/seo-snapshot.mjs check before.json   after building the new one
 *
 * It fails when a page disappears, when its title, description, canonical, robots,
 * language links, headings or structured data change, when text is lost from <main>,
 * when a page loses an internal link, or when a new page can be indexed.
 */
import fs from 'node:fs';
import path from 'node:path';

const [, , mode, file] = process.argv;
const DIST = 'dist';
if (!['save', 'check'].includes(mode) || !file) throw new Error('usage: seo-snapshot.mjs save|check <file>');

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const clean = (s) => s.replace(/<(script|style|astro-island)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const all = (html, re) => [...html.matchAll(re)].map((m) => m[1]);
const same = (href) => (href.length > 1 ? href.replace(/[?#].*$/, '').replace(/\/$/, '') : href);

function read(html) {
  const main = html.match(/<main[\s\S]*<\/main>/)?.[0] ?? '';
  return {
    title: html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '',
    description: html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '',
    robots: html.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? '',
    canonical: html.match(/<link rel="canonical" href="([^"]*)"/)?.[1] ?? '',
    languages: all(html, /<link rel="alternate" hreflang="[^"]*" href="([^"]*)"/g),
    image: html.match(/<meta property="og:image" content="([^"]*)"/)?.[1] ?? '',
    h1: all(main, /<h1[^>]*>([\s\S]*?)<\/h1>/g).map(clean),
    h2: all(main, /<h2[^>]*>([\s\S]*?)<\/h2>/g).map(clean),
    data: all(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
    links: [...new Set(all(html, /<a\b[^>]*?href="(\/[^"]*)"/g).map(same))].sort(),
    words: [...new Set(clean(main).toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? [])].sort(),
  };
}

const pages = {};
for (const f of walk(DIST).filter((f) => f.endsWith('.html') && !f.includes(`players${path.sep}`))) pages[`/${path.relative(DIST, f).replaceAll('\\', '/')}`] = read(fs.readFileSync(f, 'utf8'));
const maps = Object.fromEntries(walk(DIST).filter((f) => /sitemap.*\.xml$/.test(f)).map((f) => [path.basename(f), all(fs.readFileSync(f, 'utf8'), /<loc>([^<]*)<\/loc>/g).sort()]));
const now = { pages, maps, robots: fs.readFileSync(`${DIST}/robots.txt`, 'utf8') };

if (mode === 'save') {
  fs.writeFileSync(file, JSON.stringify(now));
  console.log(`saved ${Object.keys(pages).length} pages, ${Object.values(maps).flat().length} sitemap addresses`);
} else {
  const before = JSON.parse(fs.readFileSync(file, 'utf8'));
  const faults = [], notes = [];
  if (before.robots !== now.robots) faults.push('robots.txt changed');
  for (const [name, locs] of Object.entries(before.maps)) {
    const next = now.maps[name] ?? [];
    locs.filter((l) => !next.includes(l)).forEach((l) => faults.push(`${name}: lost ${l}`));
    next.filter((l) => !locs.includes(l)).forEach((l) => faults.push(`${name}: new address ${l}`));
  }
  for (const [url, a] of Object.entries(before.pages)) {
    const b = now.pages[url];
    if (!b) { faults.push(`${url}: page is gone`); continue; }
    for (const k of ['title', 'description', 'robots', 'canonical', 'image']) if (a[k] !== b[k]) faults.push(`${url}: ${k} changed\n    ${a[k]}\n    ${b[k]}`);
    if (a.languages.join() !== b.languages.join()) faults.push(`${url}: language links changed`);
    if (a.h1.join('|') !== b.h1.join('|')) faults.push(`${url}: h1 changed: ${a.h1} -> ${b.h1}`);
    a.h2.filter((h) => !b.h2.includes(h)).forEach((h) => faults.push(`${url}: lost heading "${h}"`));
    if (a.data.join() !== b.data.join()) faults.push(`${url}: structured data changed`);
    const gone = a.links.filter((l) => !b.links.includes(l));
    if (gone.length) faults.push(`${url}: lost links ${gone.join(' ')}`);
    const words = a.words.filter((w) => !b.words.includes(w));
    if (words.length) faults.push(`${url}: lost words ${words.slice(0, 14).join(' ')}${words.length > 14 ? ` and ${words.length - 14} more` : ''}`);
  }
  for (const [url, b] of Object.entries(now.pages)) if (!before.pages[url]) (b.robots.includes('noindex') ? notes : faults).push(`${url}: new page${b.robots.includes('noindex') ? ' (noindex)' : ' can be indexed'}`);
  notes.forEach((n) => console.log(`note  ${n}`));
  faults.forEach((f) => console.log(`FAULT ${f}`));
  console.log(faults.length ? `${faults.length} faults` : `clean: ${Object.keys(before.pages).length} pages keep everything search engines read`);
  process.exitCode = faults.length ? 1 : 0;
}
