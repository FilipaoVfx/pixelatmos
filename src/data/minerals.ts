/**
 * The mineral pieces: six atmospheres (whole scenes built on a mineral's optical
 * effect) and sixteen stones (one mineral, lit by a moving light).
 */
import type { LivePiece, PieceOption } from './live-art';

const STYLE: PieceOption = {
  key: 'style',
  label: 'Style',
  player: 'estilo',
  values: [{ id: 'silk', label: 'Silk' }, { id: 'classic', label: 'Classic' }],
};

type Atmosphere = Omit<LivePiece, 'player' | 'options' | 'group' | 'kind'>;

export const ATMOSPHERES: LivePiece[] = ([
  {
    slug: 'opal-storm',
    name: 'Opal Storm',
    summary: 'A storm cloud made of black opal, where patches of blue, green and fire switch on as the light circles.',
    about: [
      'In a black opal, color appears only when light meets the stone at the right angle. This piece turns that into weather: dark clouds fold over each other and whole patches light up, change from blue to green to red, and go out.',
      'Every so often a gust of light crosses the storm from side to side. Between gusts it is quiet enough to leave on behind your windows.',
    ],
    facts: [
      { label: 'Built on', value: 'Play of color in opal (diffraction)' },
      { label: 'Colors', value: 'Black, electric blue, green, ember' },
      { label: 'Good for', value: 'Projectors, music, dark desktops' },
    ],
  },
  {
    slug: 'labrador-aurora',
    name: 'Labrador Aurora',
    summary: 'Northern lights in labradorite colors over dark rock, mirrored in still water.',
    about: [
      'Labradorite looks gray until the angle matches, and then a whole sheet of it glows. Here the sky behaves like the stone: curtains of blue, green and gold light up and fade as they fold.',
      'Below, facets in the rock flash one at a time and the water repeats everything with a slow ripple. It is the widest view of the series, made for a full wall.',
    ],
    facts: [
      { label: 'Built on', value: 'Labradorescence' },
      { label: 'Colors', value: 'Teal, green, gold, copper' },
      { label: 'Good for', value: 'Full walls, ultrawide screens' },
    ],
  },
  {
    slug: 'malachite-tide',
    name: 'Malachite Tide',
    summary: 'Green malachite rings grow, meet and push each other like slow waves.',
    about: [
      'Malachite is known for its concentric bands of light and dark green. In this piece the bands do not stay still: they grow outward from several centers, meet and give way, like a tide seen from above.',
      'A silky light slides across the rings, so the surface seems to rise and sink. One color and a steady rhythm make it easy to live with.',
    ],
    facts: [
      { label: 'Built on', value: 'Concentric banding in malachite' },
      { label: 'Colors', value: 'Emerald to near-black green' },
      { label: 'Good for', value: 'Phones, focus, single-color desktops' },
    ],
  },
  {
    slug: 'lapis-night',
    name: 'Lapis Night',
    summary: 'A night sky of lapis lazuli, with flecks of pyrite for stars and a blue world rising below.',
    about: [
      'Lapis lazuli is a rock that already looks like a night sky: deep blue, clouded with white and speckled with gold-colored pyrite. This piece takes the likeness literally and lets you drift through it.',
      'The gold flecks glint one after another as the light turns. At the bottom, the edge of a planet made of the same stone turns slowly. It is the calmest of the six.',
    ],
    facts: [
      { label: 'Built on', value: 'Pyrite and calcite in lapis lazuli' },
      { label: 'Colors', value: 'Ultramarine, gold' },
      { label: 'Good for', value: 'Bedrooms, ceilings, falling asleep' },
    ],
  },
  {
    slug: 'amethyst-cavern',
    name: 'Amethyst Cavern',
    summary: 'A slow flight between giant amethyst crystals, following a lantern that is always out of reach.',
    about: [
      'You move through a cave where hexagonal crystals grow from the floor and the ceiling. As in many real amethysts, the violet gathers toward the tips, and here the tips glow.',
      'A small lantern floats ahead and lights each crystal as it passes. The path bends gently and never ends.',
    ],
    facts: [
      { label: 'Built on', value: 'Color zoning in amethyst' },
      { label: 'Colors', value: 'Deep violet, pale light' },
      { label: 'Good for', value: 'Projectors, TVs, fast computers' },
    ],
  },
  {
    slug: 'bismuth-city',
    name: 'Bismuth City',
    summary: 'A flight over endless metal terraces whose rainbow colors shift like oil on water.',
    about: [
      'Bismuth crystals grow as staircases, because their edges build up faster than their faces. Seen from above, a field of them looks like a city of stepped pyramids and squares.',
      'The colors come from a very thin film of oxide on the metal. In a real crystal they stay put. Here the film slowly changes thickness, so the color travels from terrace to terrace.',
    ],
    facts: [
      { label: 'Built on', value: 'Thin-film interference on bismuth' },
      { label: 'Colors', value: 'Magenta, gold, teal over metal' },
      { label: 'Good for', value: 'Parties, large screens' },
    ],
  },
] satisfies Atmosphere[]).map((a) => ({
  ...a, group: 'atmosphere' as const, kind: 'Mineral atmosphere', player: { file: 'mineral-atmospheres.html', work: a.slug }, options: [STYLE],
}));

interface Stone {
  slug: string;
  name: string;
  /** Id inside the player. */
  work: string;
  /** Name of the optical effect. */
  effect: string;
  /** What it does, in one sentence. Used in the guide's table and in answers. */
  why: string;
  summary: string;
  look: string;
  colors: string;
}

export const STONES: Stone[] = [
  { slug: 'amethyst', name: 'Amethyst', work: 'amatista', effect: 'Color zoning', why: 'Traces of iron in quartz turn violet after natural radiation, often strongest near the tips.', summary: 'A cluster of violet quartz crystals turning in a beam of light.', look: 'Thirteen crystals grow from one base. Light enters, bounces inside and leaves tinted, so the tips burn brightest and the bases stay almost clear.', colors: 'Violet, lilac' },
  { slug: 'black-opal', name: 'Black Opal', work: 'opalo', effect: 'Play of color', why: 'Tiny silica spheres stacked in a grid split light by diffraction: small spheres give blues, large ones reds.', summary: 'A dark opal whose patches change color with every degree it turns.', look: 'The patches sit at three depths, so turning the stone lights some and hides others. No two moments show the same pattern.', colors: 'Black, green, blue, red' },
  { slug: 'star-sapphire', name: 'Star Sapphire', work: 'zafiro', effect: 'Asterism', why: 'Fine rutile needles crossing at 120° reflect a six-rayed star that follows the light.', summary: 'A six-rayed star floats over a blue dome and follows the light.', look: 'The star is not drawn on the stone. It appears where the light meets three sets of needles, so it slides across the dome as the light moves.', colors: 'Royal blue, white' },
  { slug: 'ruby', name: 'Ruby', work: 'rubi', effect: 'Red fluorescence', why: 'Chromium colors the same mineral as sapphire red, and can make it glow under ultraviolet light.', summary: 'A step-cut ruby that brightens from within as the light changes.', look: 'Light bounces between the long facets before it leaves. Every few seconds the lamp shifts toward ultraviolet and the stone lights up on its own.', colors: 'Deep red' },
  { slug: 'trapiche-emerald', name: 'Trapiche Emerald', work: 'esmeralda', effect: 'Six-spoke growth pattern', why: 'Dark inclusions trapped between six growth sectors draw a wheel. It is material in the stone, not a star of light.', summary: 'A Colombian rarity: an emerald slice with a dark six-spoke wheel.', look: 'The slice is lit from behind, so the six green sectors glow and the spokes stay dark. The name comes from the wheel of a sugar mill.', colors: 'Emerald green, black' },
  { slug: 'diamond', name: 'Diamond', work: 'diamante', effect: 'Fire (dispersion)', why: 'With a refractive index of 2.42, diamond bends light strongly and splits white into colors.', summary: 'A round diamond scattering rainbow flashes as it turns.', look: 'Red, green and blue light are traced through the facets separately, which is how the colored flashes appear. The effect is a little exaggerated so you can see it from across a room.', colors: 'Clear, rainbow flashes' },
  { slug: 'alexandrite', name: 'Alexandrite', work: 'alejandrita', effect: 'Color change', why: 'Chromium makes it look green in daylight and red under a warm bulb.', summary: 'One stone that is green by day and red by lamplight.', look: 'In real life you would have to change the light. Here the light changes by itself every few seconds, and the stone crosses from green to red and back.', colors: 'Green, red' },
  { slug: 'labradorite', name: 'Labradorite', work: 'labradorita', effect: 'Labradorescence', why: 'Microscopic layers of feldspar send back blue, green or gold, but only from certain angles.', summary: 'A gray stone that suddenly fills with blue and gold.', look: 'Most of the time it looks like an ordinary gray pebble. When the angle matches, the whole face lights up at once.', colors: 'Gray, blue, gold' },
  { slug: 'moonstone', name: 'Moonstone', work: 'luna', effect: 'Adularescence', why: 'Thin layers of two feldspars scatter light into a soft glow that seems to float inside.', summary: 'A pale blue mist drifting inside a clear dome.', look: 'The glow sits below the surface and moves more slowly than the light, which gives it the look of mist under glass.', colors: 'Pale blue, white' },
  { slug: 'tigers-eye', name: "Tiger's Eye", work: 'tigre', effect: 'Chatoyancy', why: 'Parallel fibers in quartz reflect light as one bright band that slides across the stone.', summary: 'A golden band of light sliding over brown silk.', look: 'The band crosses the fibers at a right angle and moves whenever the light does, like light on a spool of thread.', colors: 'Gold, brown' },
  { slug: 'malachite', name: 'Malachite', work: 'malaquita', effect: 'Concentric banding', why: 'Copper carbonate builds up in layers. How such regular rings form is still being studied.', summary: 'Rings of light and dark green spreading over a polished stone.', look: 'In a real stone the rings are fixed. Here they grow slowly outward, as if the stone were still forming.', colors: 'Light and dark green' },
  { slug: 'lapis-lazuli', name: 'Lapis Lazuli', work: 'lapislazuli', effect: 'Mixed rock with pyrite', why: 'It is a rock, not one mineral: blue lazurite, white calcite and gold-colored pyrite.', summary: 'A blue sphere with gold flecks, like a planet with its own stars.', look: 'The flecks catch the light one at a time as the sphere turns. White calcite drifts across the blue like cloud.', colors: 'Ultramarine, gold, white' },
  { slug: 'fluorite', name: 'Fluorite', work: 'fluorita', effect: 'Fluorescence', why: 'Many specimens glow blue-violet under ultraviolet light. Fluorescence is named after this mineral.', summary: 'Stacked cubes that glow blue when the room goes dark.', look: 'Every few seconds the white light fades and an ultraviolet lamp takes over. The cubes stop reflecting and begin to glow.', colors: 'Violet, teal, blue glow' },
  { slug: 'watermelon-tourmaline', name: 'Watermelon Tourmaline', work: 'turmalina', effect: 'Color zoning', why: 'The chemistry changed while the crystal grew, leaving a pink center and a green rim.', summary: 'Three crystal slices with pink hearts and green rinds.', look: 'The slices are lit from behind like stained glass. Look for the pale ring between the pink and the green.', colors: 'Pink, white, green' },
  { slug: 'bismuth', name: 'Bismuth', work: 'bismuto', effect: 'Thin-film interference', why: 'A thin oxide film colors a silver metal. Stepped rainbow crystals like this are usually grown in a laboratory.', summary: 'Metal staircases with rainbow edges, turning slowly.', look: 'The edges of the crystal grow faster than its faces, which leaves square steps. The color of each step depends on how thick the film is.', colors: 'Magenta, gold, green, blue' },
  { slug: 'pyrite', name: 'Pyrite', work: 'pirita', effect: 'Metallic luster', why: 'Iron sulfide can grow as almost perfect cubes. The ones from Navajún, Spain, are famous for it.', summary: "Fool's gold: natural cubes with mirror faces.", look: 'Nobody cut these cubes; the mineral grows this way. Fine lines on the faces break up the reflections as they turn.', colors: 'Brass gold' },
];

export const STONE_PIECES: LivePiece[] = STONES.map((s) => ({
  slug: s.slug,
  name: s.name,
  kind: s.effect,
  group: 'stone',
  summary: s.summary,
  about: [s.why, s.look],
  facts: [
    { label: 'Effect', value: s.effect },
    { label: 'Colors', value: s.colors },
    { label: 'Motion', value: 'The stone turns slowly; the light follows your pointer' },
  ],
  player: { file: 'minerals.html', work: s.work },
  options: [STYLE],
  pointer: true,
}));
