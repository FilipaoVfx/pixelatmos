import type { APIRoute } from 'astro';
import { LABS } from '../../config/labs';
import { LIVE_ITEMS, PIECES } from '../../data/live-art';
import { WallpaperService } from '../../services/wallpaperService';
import { wallpaperPath } from '../../utils/wallpaper';

/** What the search box knows. Under /api/, which robots.txt keeps away from crawlers. */
export const prerender = true;

const entry = (name: string, kind: string, href: string, words = '') => ({ name: name.trim(), kind, href, words });

/** Words people type that the piece itself does not use. */
const ALSO: Record<string, string> = {
  stone: 'gem gemstone mineral crystal', atmosphere: 'gem gemstone mineral crystal', geode: 'gem gemstone mineral crystal',
  aquascape: 'aquarium fish tank betta', duet: 'aquarium betta fish', betta: 'betta fish aquarium', underground: 'hacker programmer developer code cyberpunk',
};

export const GET: APIRoute = async () => {
  const wallpapers = await WallpaperService.getAllWallpapers();
  const list = [
    ...LABS.map((l) => entry(l.label, 'Tool', l.href, l.description)),
    entry('All Tools', 'Tools', '/creative-tools/', 'create make'),
    entry('SVG Tools', 'Tools', '/svg-tools/', 'vector optimize'),
    entry('3D Tools', 'Tools', '/3d-tools/', 'glb model'),
    entry('Live Wallpapers', 'Collection', '/live-wallpapers/', 'animated moving explore'),
    entry('Aquariums', 'Collection', '/aquarium-wallpapers/', 'fish tank water'),
    entry('Live Bettas', 'Collection', '/betta-wallpapers/', 'fish'),
    entry('Minerals', 'Collection', '/mineral-wallpapers/', 'gems stones crystals'),
    entry('Wallpapers', 'Collection', '/wallpapers/', 'originals still pictures hacker cyberpunk'),
    entry('New every day', 'Collection', '/daily/', 'daily today bettas cosmos gems aquariums'),
    ...LIVE_ITEMS.map((i) => entry(i.name, i.kind, i.page, `${i.summary} ${ALSO[PIECES.find((p) => p.slug === i.slug)?.group ?? 'betta']}`)),
    ...wallpapers.map((w) => entry(w.title, 'Original', wallpaperPath(w), `${w.category} ${(w.tags ?? []).join(' ')}`)),
    entry('What is ASCII art', 'Guide', '/ascii-art/', 'auroglyph history'),
    entry('Arte ASCII', 'Guide, Spanish', '/es/arte-ascii/', 'español'),
    entry('Visuales para proyector', 'Guide, Spanish', '/es/visuales-para-proyector/', 'español pared'),
    entry('How to Optimize SVG Files for the Web', 'Guide', '/blog/how-to-optimize-svg-files/'),
    entry('SVG vs PNG: Which Should You Use?', 'Guide', '/blog/svg-vs-png/'),
    entry('How to Turn Any SVG into a 3D Model in Your Browser', 'Guide', '/blog/svg-to-3d-browser-guide/'),
    entry('Making Faithful ASCII Art from Images and Video', 'Guide', '/blog/faithful-ascii-art-guide/'),
    entry('Visual Protocol: Turning an Image into Creative Direction', 'Guide', '/blog/visual-protocol-creative-direction/'),
    entry('Best Cyberpunk Wallpapers for Developers', 'Guide', '/blog/best-cyberpunk-wallpapers-developers/'),
    entry('The Ultimate Terminal Setup Aesthetic Guide', 'Guide', '/blog/terminal-setup-aesthetic-guide/'),
    entry('Defining Digital Underground Art in Modern Context', 'Guide', '/blog/digital-underground-art/'),
    entry('About', 'Pixelatmos', '/about/'),
    entry('Contact', 'Pixelatmos', '/contact/'),
    entry('License', 'Pixelatmos', '/license'),
    entry('Privacy', 'Pixelatmos', '/privacy-policy', 'cookies data'),
    entry('Terms', 'Pixelatmos', '/terms'),
  ];
  return new Response(JSON.stringify(list), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
