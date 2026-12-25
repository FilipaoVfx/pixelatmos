/**
 * What the four daily pages say. These are the pages meant for search, so the
 * explanations live here once, in full, instead of being repeated on every piece.
 */
import type { DailyTheme } from './daily';

export interface DailyHub {
  path: string;
  tab: string;
  title: string;
  description: string;
  heading: string;
  intro: string[];
  concepts: { heading: string; items: { term: string; definition: string }[] } | null;
  more: { text: string; href: string; link: string } | null;
  faqs: { q: string; a: string }[];
}

export const HUBS: Record<'all' | DailyTheme, DailyHub> = {
  all: {
    path: '/daily/',
    tab: 'All',
    title: 'New ASCII Live Wallpapers Every Day | Pixelatmos',
    description: 'Nine new animated ASCII wallpapers a day: planets and black holes, gemstones and betta aquariums. Each one is generated once, with its own shapes and colors. Free.',
    heading: 'New live wallpapers, daily',
    intro: ['Every eight hours our generator makes three moving pieces out of text characters: one from the cosmos, one gemstone and one aquarium with a betta. A program picks the shapes, colors and motion within styles we designed.'],
    concepts: null,
    more: { text: 'For the pieces we made by hand, see', href: '/live-wallpapers/', link: 'the main collection' },
    faqs: [
      { q: 'How often are new wallpapers added?', a: 'Every eight hours: one from the cosmos, one gemstone and one aquarium with a betta. That makes nine a day.' },
      { q: 'Who makes these wallpapers?', a: 'We design the styles and the rules, and a program makes each piece from them. It picks the shapes, colors and motion, and rejects pictures that are too dark, too still or too close to an earlier one.' },
      { q: 'Are they videos?', a: 'No. Each piece is calculated in your browser as it plays, so it does not repeat like a short video loop.' },
      { q: 'How do I put one on my desktop?', a: 'On Windows, open a piece, copy its live wallpaper link and paste it into Lively Wallpaper, a free app.' },
    ],
  },
  cosmos: {
    path: '/daily/cosmos/',
    tab: 'Cosmos',
    title: 'Cosmos ASCII Live Wallpapers: Planets and Black Holes | Pixelatmos',
    description: 'Animated ASCII wallpapers of colliding planets, talking worlds and black holes, with a plain explanation of the physics behind each scene. Three new ones a day in all themes. Free.',
    heading: 'Cosmos live wallpapers',
    intro: [
      'There are three kinds of scene. In the first, two worlds circle each other, brush past and sometimes crash, melt and split into two new ones. In the second, a family of planets trades spirals of light. In the third, worlds orbit a black hole until one falls in.',
      'The black hole is the closest to real physics. For every character on the screen, the light path is followed step by step as it bends around the center. The planets and the colors are invented.',
    ],
    concepts: {
      heading: 'The physics behind the scenes',
      items: [
        { term: 'Gravitational lensing', definition: 'Mass curves space, so light that passes near it changes direction. That is why you see the far side of the disk folded above and below the black hole.' },
        { term: 'Accretion disk', definition: 'Gas falling toward a black hole flattens into a spinning disk and heats up until it shines. The hole itself gives off no light.' },
        { term: 'Doppler beaming', definition: 'The part of the disk that moves toward you looks brighter than the part that moves away, so one side of the ring is always stronger.' },
        { term: 'Tidal force', definition: 'Gravity pulls harder on the near side of a world than on its far side. In the collision scenes it stretches both planets before they touch. On Earth it raises the tides.' },
        { term: 'Giant impact', definition: 'Most scientists think the Moon formed after a body about the size of Mars struck the young Earth. The collision scenes are a loose nod to that idea.' },
        { term: 'Tidal disruption', definition: 'A star or planet that gets too close to a black hole can be pulled into a long stream. The falling worlds in these pieces do a simplified version of it.' },
      ],
    },
    more: { text: 'Curious how a picture can be made of letters? Read', href: '/ascii-art/', link: 'how ASCII art works' },
    faqs: [
      { q: 'Would a black hole really look like this?', a: 'Partly. The bent disk and the dark center follow how light travels near a black hole that does not spin. The colors, the streaks and the planets are artistic choices.' },
      { q: 'Does a black hole suck everything in?', a: 'No. From a distance it pulls like any other object of the same mass, so things can orbit it safely. The danger is in getting close.' },
      { q: 'Do planets really collide?', a: 'Yes, mostly while a planetary system is young. Most scientists think our own Moon came from such an impact.' },
    ],
  },
  gems: {
    path: '/daily/gems/',
    tab: 'Gemstones',
    title: 'Gemstone ASCII Live Wallpapers: Light in Motion | Pixelatmos',
    description: 'Animated ASCII wallpapers that follow one gemstone from the cave wall to the finished cut: emerald, ruby-red spinel, sapphire, topaz and more. New pieces daily, free.',
    heading: 'Gemstone live wallpapers',
    intro: [
      'Every piece tells the story of one stone. You walk through a dark cave until something glints in the wall. The rock cracks and lets it go, the crust falls away, and the facets appear one by one. Then the finished gem holds the center, alone in the light.',
      'The variety, its color and the way it bends light follow a real stone, from amethyst to diamond. The cave, the cut and the exact shape are generated.',
    ],
    concepts: {
      heading: 'What stones do with light',
      items: [
        { term: 'Play of color', definition: 'Opal holds tiny silica spheres in a regular grid. The grid splits white light, and the color you see depends on the size of the spheres and on your angle.' },
        { term: 'Asterism', definition: 'A star that glides over a polished dome, as in star sapphire. It comes from fine needles that lie in several directions inside the stone.' },
        { term: 'Chatoyancy', definition: "A single bright band that slides across a stone, as in tiger's eye. Many parallel fibers reflect the light together." },
        { term: 'Dispersion', definition: 'Each color bends by a slightly different amount as it goes through a stone. Jewelers call the resulting sparks of color fire, and diamond is the famous example.' },
        { term: 'Fluorescence', definition: 'Some minerals absorb ultraviolet light, which we cannot see, and give it back as visible light. The word comes from fluorite.' },
        { term: 'Thin-film interference', definition: 'A transparent film thinner than a hair reflects light from both its faces, and its thickness decides which color wins. It paints the steps of bismuth crystals.' },
      ],
    },
    more: { text: 'We also made sixteen stones by hand. See', href: '/mineral-wallpapers/', link: 'what each mineral does with light' },
    faqs: [
      { q: 'Are these photos of real stones?', a: 'No. They are drawings made of text characters. The variety and its colors follow a real stone, and the exact shape is generated.' },
      { q: 'What is the difference between a gemstone and a mineral?', a: 'A mineral is a natural solid with a definite composition and, almost always, a crystal structure. A gemstone is any material people cut and wear for its beauty. Most are minerals, but lapis lazuli is a rock and opal has no crystal structure.' },
      { q: 'Are they good for OLED screens?', a: 'They suit them, because most of the picture is close to black. As with any wallpaper on OLED, it is wise to change it now and then.' },
    ],
  },
  betta: {
    path: '/daily/bettas/',
    tab: 'Aquariums',
    title: 'Aquarium ASCII Live Wallpapers with a Betta | Pixelatmos',
    description: 'Animated ASCII aquariums, each with one betta: sunken castles, pagodas, temple ruins, bridges, shipwrecks and moss gardens. New pieces daily, free.',
    heading: 'Aquarium live wallpapers',
    intro: [
      'Every piece is half fish, half garden. One long-finned betta swims around a centerpiece, such as a sunken castle, a pagoda or a shipwreck, with lanterns, amphoras, moss trees and grass around it.',
      'Some tanks are seen from inside the water. Others stand on a table in a lit room, with cherry trees outside the window, and now and then a cat comes to watch. The fish really passes behind the ornaments, and the plants move aside when it comes close.',
    ],
    concepts: {
      heading: 'How a planted tank is composed',
      items: [
        { term: 'Aquascaping', definition: 'The craft of arranging plants, wood and stone in an aquarium so that it reads as a landscape.' },
        { term: 'Hardscape', definition: 'Everything in a tank that is not alive: stones, wood and ornaments. It is usually placed first, and the plants go in around it.' },
        { term: 'Focal point', definition: 'The element the eye finds first. Aquascapers often set it off center, near a third of the width.' },
        { term: 'Negative space', definition: 'Open water and bare sand give the eye a place to rest, and they give the fish room to swim.' },
        { term: 'Moss trees', definition: 'Java moss is a hardy plant that needs little light. Tied to wood, it can be shaped into small trees.' },
        { term: 'Hiding places', definition: 'Ornaments, caves and dense plants give fish cover. A fish that can hide is usually calmer.' },
      ],
    },
    more: { text: 'We made the first tanks by hand. See', href: '/aquarium-wallpapers/', link: 'the original aquariums' },
    faqs: [
      { q: 'Are aquarium ornaments safe for bettas?', a: 'Many are. Choose ones sold for aquariums, with smooth edges, because long fins tear easily, and no openings where the fish could get stuck.' },
      { q: 'What size tank does a real betta need?', a: 'A common recommendation is at least 5 gallons, about 19 liters, with a filter and a heater. Bowls are too small.' },
      { q: 'Which plants suit a betta tank?', a: 'Java moss, java fern and anubias are common choices. They need little light and do not mind warm water.' },
    ],
  },
};
