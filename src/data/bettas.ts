/**
 * The live betta collection: how each fish looks (read by the engine) and what
 * its page says. One entry here creates its page, its live link, its card and
 * its sitemap rows.
 */
/** A betta that swims, eats and flares. */
export interface SwimLook {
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

/** The tail shapes betta keepers name. Without one, a fish is a veiltail. */
export type BettaTail = 'veiltail' | 'halfmoon' | 'crowntail' | 'doubletail' | 'plakat' | 'dumbo';

export interface VeilFish {
  body: string;
  belly: string;
  /** Fin colour from the body out to the tip. */
  root: string;
  mid: string;
  edge: string;
  sheen: string;
  /** 0 matte, 1 satin. */
  gloss: number;
  size: number;
  /** Fin length, 1 is a standard veil. */
  veil: number;
  phase: number;
  /** Softer body and longer waves in the cloth; 1 when absent. */
  flow?: number;
  tail?: BettaTail;
}

/** Calm veiltails on light paper. They do not react to anything. */
export interface VeilLook {
  scene: 'veil';
  path: 'orbit' | 'eight' | 'rise' | 'close' | 'around';
  /** Water at the top, at the bottom, and the soft wash between. */
  paper: [string, string, string];
  fish: VeilFish[];
  seed: number;
}

export type Look = SwimLook | VeilLook;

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
  look: Look;
}

export const BETTAS: Betta[] = [
  {
    slug: 'amethyst-veil',
    name: 'Amethyst Veil',
    variety: 'Veiltail',
    accent: '#a45cff',
    summary: 'An amethyst veiltail betta gliding in slow circles over pale lilac water.',
    about: [
      'One purple veiltail swims a long, unhurried circle. The tail does not simply wave: it follows the line the fish has already swum, so each turn passes through the fins a moment later, from the body to the tips.',
      'The water is pale lilac and nothing else is on the screen. It is the quietest piece of the collection, made for a desktop you look at all day.',
    ],
    facts: [
      { label: 'Tail', value: 'Veiltail, long and falling' },
      { label: 'Motion', value: 'Slow circle, no interaction' },
      { label: 'Colors', value: 'Amethyst, deep violet, pale lilac water' },
    ],
    look: { scene: 'veil', path: 'orbit', paper: ['#fbf8ff', '#e6dcf7', '#d3c1f0'], seed: 1.1, fish: [
      { body: '#5a1fa8', belly: '#8a4bdc', root: '#4a158f', mid: '#8b35e0', edge: '#c58bff', sheen: '#e2c4ff', gloss: 0.8, size: 1, veil: 1, phase: 0 },
    ] },
  },
  {
    slug: 'black-orchid',
    name: 'Black Orchid',
    variety: 'Black orchid veiltail',
    accent: '#c9a2ff',
    summary: 'A matte black veiltail betta with violet light along its folds, on ivory water.',
    about: [
      'The body is matte black and gives almost no reflection. Color appears only where the fins thin out or turn away from you, and there it is violet, the way black petals show purple against the light.',
      'Black on ivory makes this the strongest contrast of the set. The outline is what you see first, so it holds up well on a large monitor or a TV across the room.',
    ],
    facts: [
      { label: 'Tail', value: 'Veiltail, extra long' },
      { label: 'Motion', value: 'Figure eight, no interaction' },
      { label: 'Colors', value: 'Matte black, violet, ivory water' },
    ],
    look: { scene: 'veil', path: 'eight', paper: ['#fffdf9', '#efe8ec', '#dccfe2'], seed: 2.4, fish: [
      { body: '#0c0a10', belly: '#17121d', root: '#09070c', mid: '#1b1225', edge: '#5b2f8f', sheen: '#6d42a8', gloss: 0.12, size: 1, veil: 1.05, phase: 1.3 },
    ] },
  },
  {
    slug: 'magenta-silk',
    name: 'Magenta Silk',
    variety: 'Veiltail, close view',
    accent: '#ff3fb4',
    summary: 'A close view of a magenta veiltail betta, its fins filling a blush-white screen like silk.',
    about: [
      'Here the view moves in until the fins are larger than the fish. Magenta cloth folds, thins out and opens again across the whole screen, and the body only passes through.',
      'It is the most energetic of the calm pieces because there is always a fold in motion somewhere. The speed stays slow, close to a resting breath.',
    ],
    facts: [
      { label: 'Tail', value: 'Veiltail, seen up close' },
      { label: 'Motion', value: 'Folding fins, no interaction' },
      { label: 'Colors', value: 'Magenta, plum, blush-white water' },
    ],
    look: { scene: 'veil', path: 'close', paper: ['#fff8fc', '#fbe1ef', '#f5c4e0'], seed: 3.3, fish: [
      { body: '#a50d6e', belly: '#d93a9c', root: '#7d0a5c', mid: '#e01f96', edge: '#ff8fd0', sheen: '#ffd0ec', gloss: 0.9, size: 1.5, veil: 1.05, phase: 2.2 },
    ] },
  },
  {
    slug: 'crimson-passion',
    name: 'Crimson Passion',
    variety: 'Red veiltail',
    accent: '#ff3b4e',
    summary: 'A passion-red veiltail betta rising and falling through warm, rose-white water.',
    about: [
      'This veiltail climbs, turns at the top and lets itself sink, and the red tail opens under it on the way down. The fins run from near-black at the root to pure red at the edge.',
      'Rose-white water keeps the red warm without letting it glare. Because the fish moves up and down, it is a good choice for a phone or a vertical monitor.',
    ],
    facts: [
      { label: 'Tail', value: 'Veiltail, long and falling' },
      { label: 'Motion', value: 'Rise and sink, no interaction' },
      { label: 'Colors', value: 'Passion red, oxblood, rose-white water' },
    ],
    look: { scene: 'veil', path: 'rise', paper: ['#fffaf8', '#f8e3e0', '#f1c9c8'], seed: 4.6, fish: [
      { body: '#a00618', belly: '#d3152c', root: '#4d0410', mid: '#c80a22', edge: '#ff3a4a', sheen: '#ffb3a8', gloss: 0.7, size: 1, veil: 1.08, phase: 3.1 },
    ] },
  },
  {
    slug: 'plum-ember',
    name: 'Plum Ember',
    variety: 'Bicolor veiltail',
    accent: '#ff5a8a',
    summary: 'A dark plum veiltail betta whose fins burn from black through magenta to red.',
    about: [
      'All the colors of the series meet in one fish: a near-black plum body, magenta in the middle of the fins and a red edge. As the cloth folds, the three slide over each other and briefly mix.',
      'The water is a cool pearl gray, chosen so none of the warm colors has competition. It pairs well with a neutral desktop theme.',
    ],
    facts: [
      { label: 'Tail', value: 'Veiltail, three-color fins' },
      { label: 'Motion', value: 'Wide figure eight, no interaction' },
      { label: 'Colors', value: 'Black plum, magenta, red, pearl-gray water' },
    ],
    look: { scene: 'veil', path: 'eight', paper: ['#fcfbfd', '#e7e5ee', '#d6cfe0'], seed: 5.7, fish: [
      { body: '#22091f', belly: '#4a1240', root: '#17060f', mid: '#b0106e', edge: '#ff3048', sheen: '#ff9cc4', gloss: 0.45, size: 1.08, veil: 1.05, phase: 4.4 },
    ] },
  },
  {
    slug: 'velvet-duet',
    name: 'Velvet Duet',
    variety: 'Two veiltails',
    accent: '#d06bff',
    summary: 'A matte black and a magenta veiltail betta circling each other over pale violet water.',
    about: [
      'Two veiltails share one circle, always on opposite sides of it. One is matte black, the other magenta violet, and their tails cross in front of and behind each other as they turn.',
      'In life two male bettas would fight, so this is a dance that only exists as a drawing. It fills wide screens evenly and never leaves one side empty.',
    ],
    facts: [
      { label: 'Tail', value: 'Two veiltails' },
      { label: 'Motion', value: 'Shared circle, no interaction' },
      { label: 'Colors', value: 'Matte black, magenta violet, pale violet water' },
    ],
    look: { scene: 'veil', path: 'orbit', paper: ['#fdfaff', '#ebe0f6', '#dac7ee'], seed: 0.4, fish: [
      { body: '#0d0a12', belly: '#1b1424', root: '#0a070d', mid: '#22142e', edge: '#7a3bb0', sheen: '#7d4db8', gloss: 0.15, size: 0.8, veil: 1.05, phase: 0.6 },
      { body: '#8d1191', belly: '#c23bc4', root: '#5f0c74', mid: '#cc22b4', edge: '#ff93e2', sheen: '#ffd2f4', gloss: 0.85, size: 0.8, veil: 1.05, phase: 3.7 },
    ] },
  },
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

/** Pieces to watch, and pieces that react to the pointer. */
export const isCalm = (b: Betta) => b.look.scene === 'veil';
export const VEILS = BETTAS.filter(isCalm);
export const SWIMMERS = BETTAS.filter((b) => !isCalm(b));
