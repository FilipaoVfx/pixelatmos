/**
 * Underground: live pieces that carry on the site's first wallpapers, where a
 * programmer joke is told as a scene. Their pages stay out of search engines until
 * the owner asks otherwise: see unlisted.json, which the sitemap also reads.
 */
import type { LivePiece, PieceOption } from './live-art';

const STYLE: PieceOption = {
  key: 'style',
  label: 'Style',
  player: 'estilo',
  values: [{ id: 'silk', label: 'Silk' }, { id: 'classic', label: 'Classic' }],
};

type Scene = Omit<LivePiece, 'player' | 'options' | 'group' | 'kind'>;

export const UNDERGROUND: LivePiece[] = ([
  {
    slug: 'kernel-panic',
    name: 'Kernel Panic',
    summary: 'A skull made of a crashing terminal. It watches you while the log blames everyone else.',
    about: [
      'The screen tears, the alerts pile up and a skull turns in the middle of it all, lit in cyan from one side and by a red alarm from the other. Now and then it laughs.',
      'Read the log on the left: nobody approved the deploy, coffee is critical, and it works on my machine. It follows CrakSociety and WSL, two of the first wallpapers on this site.',
    ],
    facts: [
      { label: 'After', value: 'CrakSociety, WSL: When Systems Lie' },
      { label: 'Colors', value: 'Near-black, bone, alarm red, green' },
      { label: 'Good for', value: 'Terminal setups, second monitors' },
    ],
  },
  {
    slug: 'iced-syntax',
    name: 'Iced Syntax',
    summary: 'A code tag set with diamonds swings on a chain while a dead signal flickers behind it.',
    about: [
      'The closing tag is the piece of jewelry a developer would actually wear. Every stone has a flat top and eight cut sides, so it throws color as the pendant swings.',
      'Blocks of broken signal stay at the sides, which leaves the center dark for your windows. It follows Jewerly.dev and DevIcon.',
    ],
    facts: [
      { label: 'After', value: 'Jewerly.dev, DevIcon' },
      { label: 'Colors', value: 'White fire, cyan, magenta, green' },
      { label: 'Good for', value: 'Phones, desktops, streaming backdrops' },
    ],
  },
  {
    slug: 'night-shift',
    name: 'Night Shift',
    summary: 'A tiny crew keeps your computer running, under a clock that shows your real time.',
    about: [
      'Inside the case, five workers in yellow helmets hammer, patrol and hang from a rope while the fans turn and light runs down the cables.',
      'The red clock on the wall is not decoration: it shows the time where you are. It follows AIsteRoid, Proud OF Work and Gaming/Fosil, which also hid small worlds inside a computer.',
    ],
    facts: [
      { label: 'After', value: 'AIsteRoid, Proud OF Work, Gaming/Fosil' },
      { label: 'Colors', value: 'Violet, cyan, molten orange, helmet yellow' },
      { label: 'Good for', value: 'Desktops, TVs, late work' },
    ],
  },
  {
    slug: 'phish-tank',
    name: 'Phish Tank',
    summary: 'A goldfish in a top hat studies a suspicious envelope. Do not take the bait.',
    about: [
      'An envelope hangs from a hook in the tank and the goldfish has noticed. Behind the glass there is rain, neon and two screens full of code; green hoses carry the catch away.',
      'It follows Fish-ING .exe, and it is the bridge between the underground pieces and the aquariums of this site.',
    ],
    facts: [
      { label: 'After', value: 'Fish-ING .exe' },
      { label: 'Colors', value: 'Goldfish orange, aqua, toxic green, neon' },
      { label: 'Good for', value: 'Desktops, security teams, phones' },
    ],
  },
] satisfies Scene[]).map((scene) => ({ ...scene, group: 'underground', kind: 'Underground', player: { file: 'underground.html', work: scene.slug }, options: [STYLE] }));
