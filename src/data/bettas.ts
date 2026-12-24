/**
 * The live betta collection: how each fish looks (read by the engine) and what
 * its page says. One entry here creates its page, its live link, its card and
 * its sitemap rows.
 */
export interface BettaLook {
  /** Lone fish, or a male facing his own reflection. */
  scene: 'single' | 'mirror';
  water: string;
  body: string;
  body2: string;
  fin: string;
  edge: string;
  spot: string;
  iri: string;
  /** 0 plain, 1 koi patches, 2 round spots. */
  pattern: 0 | 1 | 2;
  /** Where along the fin the edge colour starts, 0..1. */
  band: number;
  tail: number;
  /** Tail opening in degrees. */
  spread: number;
  droop: number;
  crown: boolean;
  dorsal: number;
  anal: number;
  ruffle: number;
  seed: number;
  /** Side it faces at first. */
  facing: 1 | -1;
}

export interface Betta {
  slug: string;
  name: string;
  variety: string;
  accent: string;
  /** One line for cards and meta descriptions. */
  summary: string;
  /** Two short paragraphs, unique to the page. */
  about: [string, string];
  facts: { label: string; value: string }[];
  look: BettaLook;
}

export const BETTAS: Betta[] = [
  {
    slug: 'golden-halfmoon',
    name: 'Golden Halfmoon',
    variety: 'Halfmoon butterfly',
    accent: '#ffd34d',
    summary: 'A yellow halfmoon betta with a sky-blue butterfly band, its tail open in a full half circle.',
    about: [
      'A halfmoon betta is named for its tail, which opens to 180 degrees when the fish flares, the shape of a capital D. This one carries the butterfly pattern as well: the yellow stops in a clean line and the rest of the fin turns pale blue.',
      'The water is deep green with slow shafts of light, so the yellow stays the brightest thing on the screen. It suits a dark desktop with icons on the left, since the fish spends most of its time near the middle.',
    ],
    facts: [
      { label: 'Tail', value: 'Halfmoon, opens to 180°' },
      { label: 'Pattern', value: 'Butterfly, two-tone fins' },
      { label: 'Colors', value: 'Yellow, pale blue, deep green water' },
    ],
    look: { scene: 'single', water: '#0b3a3c', body: '#ffc21f', body2: '#b06a10', fin: '#ffc928', edge: '#8fc6ff', spot: '#ffffff', iri: '#fff2b0', pattern: 0, band: 0.62, tail: 1.12, spread: 176, droop: 0.05, crown: false, dorsal: 0.95, anal: 0.95, ruffle: 0.03, seed: 3.7, facing: 1 },
  },
  {
    slug: 'koi-plakat',
    name: 'Koi Plakat',
    variety: 'Koi plakat',
    accent: '#ff7a35',
    summary: 'A short-finned koi betta in white, orange and navy, patched like a pond koi.',
    about: [
      'Plakat bettas have short fins, closer to wild bettas than the long-tailed show fish. The koi pattern lays orange and navy patches over a pale body, which is where the name comes from.',
      'With less fin to carry, this fish reads as a compact, bright shape. It is the easiest of the collection to keep behind a busy desktop or a phone lock screen.',
    ],
    facts: [
      { label: 'Tail', value: 'Plakat, short fins' },
      { label: 'Pattern', value: 'Koi patches' },
      { label: 'Colors', value: 'White, orange, navy, slate-blue water' },
    ],
    look: { scene: 'single', water: '#12283a', body: '#fff1e4', body2: '#ff5a1c', fin: '#ff4a22', edge: '#3f8cff', spot: '#1b2550', iri: '#bfe0ff', pattern: 1, band: 0.74, tail: 0.8, spread: 158, droop: 0, crown: false, dorsal: 0.62, anal: 0.72, ruffle: 0.02, seed: 5.6, facing: -1 },
  },
  {
    slug: 'violet-crowntail',
    name: 'Violet Crowntail',
    variety: 'Crowntail bicolor',
    accent: '#b48cff',
    summary: 'A violet crowntail betta whose fin rays reach past the webbing in gold-tipped spikes.',
    about: [
      'In a crowntail betta the webbing between the fin rays is much reduced, so each ray stands free at the end. Spread open, the tail looks like the points of a crown.',
      'Violet turns to gold along those points, which makes this the most graphic outline of the set. Drawn in characters, the free rays become single strokes of light.',
    ],
    facts: [
      { label: 'Tail', value: 'Crowntail, free rays' },
      { label: 'Pattern', value: 'Bicolor' },
      { label: 'Colors', value: 'Violet, gold, dark purple water' },
    ],
    look: { scene: 'single', water: '#22123c', body: '#6a3df0', body2: '#2f1a8a', fin: '#7c3cff', edge: '#ffb937', spot: '#ffb937', iri: '#7fd0ff', pattern: 0, band: 0.42, tail: 1.2, spread: 168, droop: 0.06, crown: true, dorsal: 1, anal: 1.02, ruffle: 0, seed: 7.5, facing: 1 },
  },
  {
    slug: 'dalmatian-plakat',
    name: 'Dalmatian Plakat',
    variety: 'Spotted plakat',
    accent: '#cfe0ff',
    summary: 'A porcelain-white plakat betta with round ink-blue spots.',
    about: [
      'This plakat is almost white, with round blue spots scattered over its body and fins like drops of ink on porcelain. Short fins keep the outline simple, so the spots do the talking.',
      'It is the calmest palette of the collection: white and blue on dark navy, with no warm colors. Choose it when you want movement on the screen without a strong color pulling at your attention.',
    ],
    facts: [
      { label: 'Tail', value: 'Plakat, short fins' },
      { label: 'Pattern', value: 'Round spots' },
      { label: 'Colors', value: 'White, ink blue, navy water' },
    ],
    look: { scene: 'single', water: '#101c33', body: '#f4f7ff', body2: '#a9b8dc', fin: '#e4ecff', edge: '#ffffff', spot: '#2340b0', iri: '#ffffff', pattern: 2, band: 0.9, tail: 0.88, spread: 172, droop: 0, crown: false, dorsal: 0.7, anal: 0.76, ruffle: 0.02, seed: 9.4, facing: -1 },
  },
  {
    slug: 'turquoise-veiltail',
    name: 'Turquoise Veiltail',
    variety: 'Veiltail',
    accent: '#5fe0cf',
    summary: 'A turquoise veiltail betta with a long, falling tail edged in coral.',
    about: [
      'The veiltail is the betta many people picture first: a long, flowing tail that falls under its own weight instead of opening like a fan. Here it is turquoise, with a thin coral edge that shows where each fold ends.',
      'Long fins follow the body with a delay, so every turn leaves a slow wave behind it. This is the one to choose if you want the most motion.',
    ],
    facts: [
      { label: 'Tail', value: 'Veiltail, long and falling' },
      { label: 'Pattern', value: 'Solid with a coral edge' },
      { label: 'Colors', value: 'Turquoise, coral, teal water' },
    ],
    look: { scene: 'single', water: '#0a2f38', body: '#28b8ac', body2: '#0d5c70', fin: '#23c6b8', edge: '#ff6a55', spot: '#ff6a55', iri: '#c4fff2', pattern: 0, band: 0.83, tail: 1.45, spread: 112, droop: 0.42, crown: false, dorsal: 0.8, anal: 0.95, ruffle: 0.06, seed: 11.3, facing: 1 },
  },
  {
    slug: 'red-halfmoon-mirror',
    name: 'Red Halfmoon Mirror',
    variety: 'Halfmoon, flaring',
    accent: '#ff5a5f',
    summary: 'A red halfmoon betta flares at his own reflection, two fans of fire on dark glass.',
    about: [
      'Male bettas flare at rivals: they spread every fin and open their gill covers to look bigger. A mirror sets off the same display, and that moment is the subject here, with the fish on one side of the glass and his reflection on the other.',
      'It is the only symmetrical piece of the collection. The dark line down the center makes it a natural fit for ultrawide screens and for a clock or widget in the middle.',
    ],
    facts: [
      { label: 'Tail', value: 'Halfmoon, flaring' },
      { label: 'Scene', value: 'Fish and reflection' },
      { label: 'Colors', value: 'Red, ember orange, wine-dark water' },
    ],
    look: { scene: 'mirror', water: '#2e0d16', body: '#ff2f3d', body2: '#8c0d28', fin: '#ff2438', edge: '#ff8a4a', spot: '#ffffff', iri: '#ffc0b0', pattern: 0, band: 0.8, tail: 1.1, spread: 178, droop: 0.04, crown: false, dorsal: 0.95, anal: 0.95, ruffle: 0.04, seed: 13.2, facing: 1 },
  },
];

export const bettaPath = (slug: string) => `/betta-wallpapers/${slug}/`;
export const livePath = (slug: string) => `/live/${slug}/`;
export const posterPath = (slug: string) => `/bettas/${slug}.webp`;
export const sharePath = (slug: string) => `/bettas/${slug}.jpg`;
export const previewPath = (slug: string) => `/bettas/${slug}.mp4`;
