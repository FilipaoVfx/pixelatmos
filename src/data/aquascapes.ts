/** Planted tanks at night, each with one veil betta that swims around the wood. */
import type { LivePiece } from './live-art';

const SCENES: Pick<LivePiece, 'slug' | 'name' | 'summary' | 'about' | 'facts'>[] = [
  {
    slug: 'moonlit-blossom',
    name: 'Moonlit Blossom',
    summary: 'A pearl betta circles an underwater tree with pink leaves while moonlight falls through deep blue water.',
    about: [
      'A twisted piece of driftwood carries clouds of pink leaves, like a bonsai in bloom that happens to grow under water. A pearl-white betta swims around the trunk, passing behind it and out again, and its long fins catch the moonlight.',
      'Leaves let go now and then and drift down to the sand. When the fish comes close, they move out of its way.',
    ],
    facts: [
      { label: 'Betta', value: 'Pearl-white veiltail' },
      { label: 'Layout', value: 'Bonsai driftwood, grass, stones, sand' },
      { label: 'Colors', value: 'Midnight blue, rose, pearl' },
    ],
  },
  {
    slug: 'emerald-garden',
    name: 'Emerald Garden',
    summary: 'A crimson betta glides through a green planted tank under a moss-covered tree.',
    about: [
      'This is the most natural of the three: grass on both sides, a mossy bonsai in the middle and green light coming down in shafts. Red against green keeps the betta easy to find wherever it goes.',
      'The grass bends with a slow current. Bubbles rise in two thin lines, the way they do from a real air stone.',
    ],
    facts: [
      { label: 'Betta', value: 'Crimson veiltail' },
      { label: 'Layout', value: 'Mossy bonsai, tall and short grass, stones' },
      { label: 'Colors', value: 'Emerald, crimson, teal light' },
    ],
  },
  {
    slug: 'ember-grove',
    name: 'Ember Grove',
    summary: 'An electric-blue betta moves among amber leaves in violet water, like autumn at the bottom of a lake.',
    about: [
      'Amber leaves over violet water give this tank the feeling of an autumn evening. The betta is electric blue, the one cool light in a warm scene.',
      'More leaves seem to be falling here than anywhere else, and the fish swims through them. It looks especially good upright on a phone.',
    ],
    facts: [
      { label: 'Betta', value: 'Electric-blue veiltail' },
      { label: 'Layout', value: 'Bonsai driftwood, reddish grass, dark stones' },
      { label: 'Colors', value: 'Amber, violet, electric blue' },
    ],
  },
];

export const AQUASCAPES: LivePiece[] = SCENES.map((s) => ({
  ...s,
  kind: 'Aquascape',
  group: 'aquascape',
  player: { file: 'aquascapes.html', work: s.slug },
  options: [{ key: 'style', label: 'Style', player: 'estilo', values: [{ id: 'silk', label: 'Silk' }, { id: 'classic', label: 'Classic' }] }],
}));
