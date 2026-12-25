/** The three places of the site. Every page belongs to one, or to none (guides, legal). */
export const PLACES = [
  {
    label: 'Explore',
    href: '/live-wallpapers/',
    within: ['/live-wallpapers', '/aquarium-wallpapers', '/mineral-wallpapers', '/betta-wallpapers', '/daily', '/wallpapers', '/abstract', '/dark', '/nature'],
  },
  {
    label: 'Create',
    href: '/creative-tools/',
    within: ['/creative-tools', '/auroglyph', '/ascii-lab', '/visual-protocol', '/3d-lab', '/svg-optimizer', '/3d-text-generator', '/svg-tools', '/3d-tools'],
  },
  { label: 'Stage', href: '/projector-visuals/', within: ['/projector-visuals', '/es/visuales-para-proyector'] },
] as const;

export const placeOf = (pathname: string) =>
  PLACES.find((p) => p.within.some((w) => pathname === w || pathname.startsWith(`${w}/`)))?.label;
