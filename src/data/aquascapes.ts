/** Tanks at night, each with one veil betta that swims around the centerpiece. */
import type { LivePiece } from './live-art';

const SCENES: Pick<LivePiece, 'slug' | 'name' | 'summary' | 'about' | 'facts'>[] = [
  {
    slug: 'still-water',
    name: 'Still Water',
    summary: 'Someone walks towards you with a fishbowl. As it touches the table, large letters split into fine ones and you are inside a sunlit aquarium.',
    about: [
      'It begins in large characters: a person walks slowly towards you with a round fishbowl in their hands, and a betta is already moving inside it. When the bowl meets the table, a ripple runs out from that point, every letter breaks into four smaller ones and daylight fills the room.',
      'The camera then goes through the glass. Inside there is a densely planted tank with moss trees, broad leaves, dark stones, a sand path and a stone lantern, all under sunbeams. A veil betta drifts through it, its skin and fins fading from pearl to blue, violet and rose. The bowl in the room and the tank you end up in are the same scene, so there is no cut. The story lasts 44 seconds and starts again.',
    ],
    facts: [
      { label: 'Betta', value: 'Long veiltail in pearl, blue, violet and rose' },
      { label: 'Layout', value: 'Moss trees, broad leaves, stones, sand path, stone lantern' },
      { label: 'Colors', value: 'Fresh green, cyan, sunlight' },
    ],
  },
  {
    slug: 'black-magma',
    name: 'Black Magma',
    summary: 'A betta patrols a white stone castle on a lava field, drawn in a single red tone with nothing but characters.',
    about: [
      'A castle stands on a rock in the middle of a volcanic tank. A betta circles it, passing behind the towers and out in front of the gate, close enough to read its scales, its gill and every ray of its fins.',
      'The whole scene uses one hue, from deep red to white, and there is no picture under the letters. What you see is only characters. Choose Classic for larger ones.',
    ],
    facts: [
      { label: 'Betta', value: 'Dark veiltail with white scale edges' },
      { label: 'Layout', value: 'Castle, volcano, obsidian, lava river' },
      { label: 'Colors', value: 'One red tone, up to white' },
    ],
  },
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
      'This is the most natural of the set: grass on both sides, a mossy bonsai in the middle and green light coming down in shafts. Red against green keeps the betta easy to find wherever it goes.',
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
  // Still Water moves between both styles by itself
  options: s.slug === 'still-water' ? [] : [{ key: 'style', label: 'Style', player: 'estilo', values: [{ id: 'silk', label: 'Silk' }, { id: 'classic', label: 'Classic' }] }],
}));
