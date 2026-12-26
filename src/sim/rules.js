// The numbers and the people: guests, aprons, gifts, pacing and who visits when.
import { LEVEL as L } from '../level.js';
import { planHere } from '../plans/index.js';
export const DT = 1 / 60;
export const SPECIES = {
  bunny: { walk: 4.7, soak: 9, dry: 5, quirk: 'Quick on their paws. Short soak.' },
  duck: { walk: 3.6, soak: 14, dry: 9, selfDry: true, quirk: 'Shakes dry on a mat. No towel needed!' },
  sheep: { walk: 3.6, soak: 14, dry: 10, quirk: 'So much wool! Dry together, twice as fast.' },
  capybara: { walk: 3.0, soak: 20, dry: 6, zen: true, quirk: 'Slow and zen. The longest soak of all.' },
  panda: { walk: 4.0, soak: 14, dry: 6, quirk: 'Such a neat coat. Quick to dry.' },
};
export const RULES = {
  glow: 6,
  heartEvery: 42,
  press: 6.5,
  weave: 7.5,
  dampDry: 16,
  photo: 3,
  petTime: 1.6,
  cap: 2,
  reach: 1.25,
  both: 50, // the first picture of the day with both of you in it. What a guest pays is up to each garden (plans/)
  pawEvery: 3, // guests sent home happy for one full high paw
  power: 10, // seconds a full high paw lasts
  golden: 15, // and a golden one: nobody who filled the paw left short of a heart
  powerWork: 0.4,
  raise: 8, // how long a raised paw waits for the other one
  flitFirst: 24,
  flitEvery: 30,
  flitStay: 14,
  flitReach: 1,
  teeter: 0.34,
  dip: 1.9,
  firefly: 30,
  leaf: 2.6,
  leafBack: 14,
  // left too long (seconds): a guest nods off, a kettle boils over, a dryer goes poof, a pool goes cool, a crown droops. Then the time it takes to put right.
  doze: 8,
  wake: 3.2,
  brew: 12,
  boil: 8.5,
  mop: 3,
  dryer: 1.9,
  poof: 7.5,
  brush: 4,
  ask: 1, // an early press is a question, and holding the button is the answer
  cool: 85,
  wilt: 24,
  belt: 1.5,
}; // teeter: how long you can lean over the bank before you fall in; dip: how long you are out of action
export const ROLES = {
  host: { name: 'Host', text: 'Leads 3 guests at once, and they walk faster.' },
  herbalist: { name: 'Herbalist', text: 'Presses fizz and weaves crowns half as fast again.' },
  fluffer: { name: 'Fluffer', text: 'Dries guests half as fast again.' },
  runner: { name: 'Runner', text: 'Moves faster and dashes more often.' },
};
// Arrivals follow the players, not the clock. The garden starts nearly empty and makes room for more as guests go home happy,
// so a slow pair is never swamped and a quick pair soon has a full house.
export const PACE = { room: 4, perServed: 0.5, most: 6, gap0: 15, gap1: 9, ramp: 120, quick: 2.5 };
export const roomFor = S => {
  const { room, most } = { ...PACE, ...planHere().pace };
  return Math.min(most, room + Math.floor(S.served.length * PACE.perServed));
};
export const gapNow = S => PACE.gap0 + (PACE.gap1 - PACE.gap0) * Math.min(1, S.time / PACE.ramp);
// Every third guest is shy, always the same ones, so a day can be learned
export const shyAt = i => i % 3 === 2;
// Jobs done with your own two paws, holding the button.
export const HANDS = new Set(['press', 'weave', 'towel', 'brush', 'mop']);
// Everyone on staff has a gift and a soft spot, on top of whichever apron they wear.
// pace: how fast they do each job (1 is ordinary; hands covers every hands-on job). text: the gift. but: the soft spot. play: how to make the most of them.
export const TRAITS = {
  bee: {
    name: 'Bee',
    tag: 'big sister, always upset',
    pace: { hands: 1.6, brew: 1.5, dryer: 1.5, walk: 0.88 },
    text: 'Huge paws do every hands-on job much faster. Kettles and dryers too.',
    but: 'Stomps everywhere, so she walks slower.',
    play: 'Stay by the work and let others fetch.',
  },
  pj: {
    name: 'PJ',
    tag: 'middle child, sweetheart',
    pace: { pet: 2, wake: 2, hands: 0.8 },
    text: 'Quick cuddles that cheer up everyone nearby. Each guest he pets scores 15 extra.',
    but: 'Easily distracted, so hands-on jobs take longer.',
    play: 'Pet every guest once.',
  },
  kiko: {
    name: 'Kiko',
    tag: 'baby cousin, never afraid',
    pace: { hands: 0.8 },
    text: 'Dashing across the middle gives him wild zoomies: faster feet and much faster paws.',
    but: 'Baby paws are slow without them.',
    play: 'Leap, work, leap back.',
  },
  marmalade: {
    name: 'Marmalade',
    tag: 'orange tabby, sun worshipper',
    pace: { dryer: 1.6, dash: 0.5 },
    text: 'Guests Marmalade seats dry in the sun all by themselves. Hung towels dry three times as fast.',
    but: 'Too sleepy to dash often.',
    play: 'Seat them, then go and do something else.',
  },
  patches: {
    name: 'Patches',
    tag: 'calico cat, a bit artistic',
    pace: { weave: 1.7, press: 0.7, brew: 0.7 },
    text: 'Weaves very fast, and every crown Patches puts on scores 20 extra. In a garden without flowers, drying goes fast instead.',
    but: 'Daydreams over the herbs, so fizz takes longer.',
    play: 'Take the flowers. No flowers? Take the towels.',
  },
  juniper: {
    name: 'Juniper',
    tag: 'Siamese cat, great listener',
    pace: { towel: 0.7, brush: 0.7, dryer: 0.8 },
    text: 'Guests nearby soak and dry a quarter faster, and stay perfectly calm.',
    but: 'Very gentle paws, so drying takes longer.',
    play: 'Stand where it is busiest.',
  },
  sunny: {
    name: 'Sunny',
    tag: 'golden pup, lives for fetch',
    pace: { hands: 0.8 },
    text: 'Tosses fly much further, and every catch gives you both the zoomies.',
    but: 'Can’t sit still, so hands-on jobs take longer.',
    play: 'Throw everything.',
  },
  crumpet: {
    name: 'Crumpet',
    tag: 'corgi, natural leader',
    pace: { walk: 0.9 },
    text: 'Leads one more guest than anyone else, and they trot half as fast again.',
    but: 'Little legs walk slower.',
    play: 'Take the whole parade at once.',
  },
  ranger: {
    name: 'Ranger',
    tag: 'German shepherd, keeps everyone together',
    pace: { pet: 0.5, wake: 0.5 },
    text: 'Photos Ranger takes score 10 extra for every guest.',
    but: 'Takes the job seriously. Cuddles need twice as long.',
    play: 'Always be the one at the camera.',
  },
  koda: {
    name: 'Koda',
    tag: 'husky, never tired',
    pace: { dash: 2, weave: 0.7 },
    text: 'Dashes come back twice as fast.',
    but: 'Too bouncy for flowers, so crowns take longer.',
    play: 'Do all the fetching.',
  },
  cocoa: {
    name: 'Cocoa',
    tag: 'chocolate lab, water dog',
    pace: { towel: 0.7, dryer: 0.8 },
    text: 'Swims straight across streams. Guests Cocoa leads to a pool hop in quickly and soak faster.',
    but: 'Always dripping, so drying takes longer.',
    play: 'Look after the pools and forget the bridges.',
  },
};
export const APRON_EXTRA = 0.5; // what an apron adds to the jobs it is for
export const GIFT = {
  petReach: 3,
  cuddle: 15,
  zoom: 7,
  zoomWork: 1.2,
  zoomRun: 1.35,
  peg: 3,
  sun: 0.45,
  photo: 10,
  crown: 20,
  calm: 0.25,
  calmReach: 3.4,
  fetch: 1.7,
  herd: 1.5,
  soothe: 1.25, // Juniper: baths and drying nearby
  water: 1.15, // Cocoa: the bath he led somebody to
  hop: 0.6, // and how long the hop in or out takes them
  dry: 1.4, // Patches, where nothing grows
};
// [species, variant, name, scent, crown]
export const REGULARS = [
  ['bunny', 0, 'Mochi', null, null],
  ['capybara', 0, 'Gus', 'yuzu', null],
  ['bunny', 1, 'Pip', 'yuzu', null],
  ['sheep', 0, 'Nimbus', 'mint', null],
  ['duck', 0, 'Waffles', 'mint', 'daisy'],
  ['panda', 0, 'Maple', 'lavender', 'peony'],
  ['bunny', 2, 'Biscuit', 'lavender', 'peony'],
  ['capybara', 1, 'Olive', 'mint', 'daisy'],
  ['duck', 1, 'Pickle', 'mint', null],
  ['sheep', 1, 'Cumulus', 'yuzu', 'poppy'],
  ['panda', 1, 'Rusty', 'yuzu', 'poppy'],
  ['bunny', 0, 'Clover', null, 'daisy'],
  ['sheep', 2, 'Fog', 'lavender', 'peony'],
  ['duck', 2, 'Noodle', 'lavender', 'peony'],
  ['capybara', 2, 'Hank', 'lavender', null],
  ['panda', 2, 'Ember', 'mint', 'daisy'],
  ['bunny', 1, 'Tofu', 'mint', 'daisy'],
  ['duck', 0, 'Dumpling', 'yuzu', 'poppy'],
  ['sheep', 0, 'Pudding', 'yuzu', 'poppy'],
  ['capybara', 0, 'Beans', 'yuzu', 'poppy'],
  ['bunny', 2, 'Sesame', null, 'peony'],
  ['panda', 0, 'Chestnut', 'lavender', 'daisy'],
  ['duck', 1, 'Pierogi', 'lavender', null],
  ['sheep', 1, 'Meringue', 'mint', 'daisy'],
  ['bunny', 0, 'Miso', 'mint', 'peony'],
  ['capybara', 1, 'Walnut', 'lavender', 'peony'],
  ['panda', 1, 'Paprika', 'yuzu', 'poppy'],
  ['duck', 2, 'Bagel', 'yuzu', 'daisy'],
  ['bunny', 1, 'Nori', 'lavender', 'poppy'],
  ['sheep', 2, 'Truffle', 'mint', 'peony'],
  ['capybara', 2, 'Yam', 'mint', null],
  ['panda', 2, 'Saffron', 'yuzu', 'poppy'],
  ['bunny', 2, 'Pepper', 'yuzu', 'poppy'],
  ['duck', 0, 'Ravioli', 'lavender', 'peony'],
  ['sheep', 0, 'Marshmallow', 'lavender', 'peony'],
  ['bunny', 0, 'Dot', null, 'daisy'],
];
export function dropIns(seed) {
  let s = seed >>> 0;
  const r = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = a => a[Math.floor(r() * a.length)];
  const names = REGULARS.map(g => g[2]);
  for (let i = names.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [names[i], names[j]] = [names[j], names[i]];
  }
  let sc = pick(['lavender', 'mint', 'yuzu']),
    fl = pick(['peony', 'daisy', 'poppy']),
    last = '';
  return names.map((n, i) => {
    let sp;
    do sp = pick(Object.keys(SPECIES));
    while (sp === last);
    last = sp;
    if (r() < 0.45) sc = pick(['lavender', 'mint', 'yuzu']);
    if (r() < 0.45) fl = pick(['peony', 'daisy', 'poppy']);
    return [sp, Math.floor(r() * 3), n, i === 0 || r() < 0.12 ? null : sc, i > 3 && r() < 0.68 ? fl : null];
  });
}

// The same guests in the same order every day: hand-written for the first garden, one fixed draw for each of the others.
export const regulars = () => (L.book === null ? REGULARS : dropIns(L.book));
