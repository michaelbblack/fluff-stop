// The plain numbers. This file imports nothing, so anybody can read it at any time, even while the rest is still loading.
export const DT = 1 / 60;
export const SPECIES = {
  // quirk: for the plan page. warmAir: the same where there are dryers and no towels
  bunny: { walk: 4.7, soak: 9, dry: 5, quirk: 'Quick on their paws. Short soak.' },
  duck: {
    walk: 3.6,
    soak: 14,
    dry: 9,
    selfDry: true,
    quirk: 'Dries without a towel, in their own time.',
    warmAir: 'All those feathers! Takes a while to dry.',
  },
  sheep: {
    walk: 3.6,
    soak: 14,
    dry: 10,
    quirk: 'So much wool! Any towels about? Dry together.',
    warmAir: 'So much wool! Nobody takes longer to dry.',
  },
  capybara: { walk: 3.0, soak: 20, dry: 6, zen: true, quirk: 'Slow and zen. The longest soak of all.' },
  panda: { walk: 4.0, soak: 14, dry: 6, quirk: 'Such a neat coat. Quick to dry.' },
};
export const RULES = {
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
