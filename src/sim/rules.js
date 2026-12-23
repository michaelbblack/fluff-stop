// The numbers and the people: guests, aprons, gifts, pacing and who visits when.
import { LEVEL as L } from '../level.js';
export const DT = 1 / 60;
export const SPECIES = {
  bunny: { walk: 4.7, soak: 7, dry: 2.4, quirk: 'Quick on their paws. Short soak.' },
  duck: { walk: 3.6, soak: 11, dry: 4.5, selfDry: true, quirk: 'Shakes dry on a mat. No towel needed!' },
  sheep: { walk: 3.6, soak: 11, dry: 5.6, quirk: 'So much wool! Dry together, twice as fast.' },
  capybara: { walk: 3.0, soak: 16, dry: 2.8, zen: true, quirk: 'Slow and zen. Pool-mates stay perfectly glowy.' },
  panda: { walk: 4.0, soak: 11, dry: 2.8, wander: true, quirk: 'Wanders off to sniff flowers if left waiting.' },
};
export const RULES = {
  glow: 5.5,
  heartEvery: 34,
  press: 2.4,
  weave: 2.8,
  dampDry: 13,
  photo: 3,
  petTime: 1.1,
  cap: 2,
  reach: 1.25,
  base: 100,
  heart: 20,
  perfect: 40,
  crown: 40,
  group: [0, 0, 30, 60],
  staff: 15,
  teeter: 0.34,
  dip: 1.9,
  firefly: 30,
  leaf: 2.6,
  leafBack: 14,
  // left too long (seconds): a guest nods off, a kettle boils over, a dryer goes poof, a pool goes cool, a crown droops. Then the time it takes to put right.
  doze: 11,
  wake: 2.2,
  brew: 5.5,
  boil: 11,
  mop: 1.8,
  dryer: 1.6,
  poof: 9,
  brush: 2.2,
  cool: 85,
  wilt: 26,
  belt: 1.5,
}; // teeter: how long you can lean over the bank before you fall in; dip: how long you are out of action
export const ROLES = {
  host: { name: 'Host', text: 'Leads 3 guests at once, and they walk faster.' },
  herbalist: { name: 'Herbalist', text: 'Presses fizz and weaves crowns twice as fast.' },
  fluffer: { name: 'Fluffer', text: 'Dries guests twice as fast.' },
  runner: { name: 'Runner', text: 'Moves faster and dashes more often.' },
};
// Arrivals follow the players, not the clock. The garden starts nearly empty and makes room for more as guests go home happy,
// so a slow pair is never swamped and a quick pair soon has a full house.
export const PACE = { room: 3, perServed: 0.5, most: 8, gap0: 15, gap1: 9, ramp: 120, quick: 2.5 };
export const roomFor = S => Math.min(PACE.most, PACE.room + Math.floor(S.served.length * PACE.perServed));
export const gapNow = S => PACE.gap0 + (PACE.gap1 - PACE.gap0) * Math.min(1, S.time / PACE.ramp);
// Everyone on staff has a gift of their own, on top of whichever apron they wear.
export const TRAITS = {
  bee: { name: 'Bee', tag: 'big sister, always upset', text: 'Huge paws grind herbs, dry and brush much faster.' },
  pj: {
    name: 'PJ',
    tag: 'middle child, sweetheart',
    text: 'Pets and wakes guests twice as fast, and cheers up everyone nearby.',
  },
  kiko: { name: 'Kiko', tag: 'baby cousin, never afraid', text: 'Leaping the stream gives him the zoomies.' },
  marmalade: {
    name: 'Marmalade',
    tag: 'orange tabby, sun worshipper',
    text: 'Towels Marmalade hangs up dry three times as fast. Dryers speed up too.',
  },
  patches: {
    name: 'Patches',
    tag: 'calico cat, a bit artistic',
    text: 'Crowns Patches puts on win back a heart and score 20 extra.',
  },
  juniper: {
    name: 'Juniper',
    tag: 'Siamese cat, great listener',
    text: 'Guests near Juniper stay patient four times as long.',
  },
  sunny: {
    name: 'Sunny',
    tag: 'golden pup, lives for fetch',
    text: 'Tosses fly much further, and every catch brings the zoomies.',
  },
  crumpet: {
    name: 'Crumpet',
    tag: 'corgi, natural leader',
    text: 'Guests trot along half as fast again behind Crumpet.',
  },
  ranger: {
    name: 'Ranger',
    tag: 'German shepherd, keeps everyone together',
    text: 'Photos Ranger takes score 20 extra for every guest.',
  },
  koda: { name: 'Koda', tag: 'husky, never tired', text: 'Dashes come back twice as fast.' },
  cocoa: {
    name: 'Cocoa',
    tag: 'chocolate lab, water dog',
    text: 'Guests Cocoa leads to a pool keep their glow twice as long.',
  },
};
export const GIFT = {
  paws: 1.6,
  petTime: 0.55,
  petReach: 3,
  zoom: 4.5,
  peg: 3,
  photo: 20,
  crown: 20,
  calm: 0.25,
  calmReach: 3.4,
  fetch: 1.7,
  herd: 1.5,
  dash: 0.5,
  glow: 2,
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
