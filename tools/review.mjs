// The advice on the results page: does it name what really held the day back? node tools/review.mjs
import './test-level.mjs';
import { createBot } from '../src/bot.js';
import { LEVEL, SPAS, setLevel } from '../src/level.js';
import { reviewDay, slowest } from '../src/review.js';
import { createSim, step } from '../src/sim.js';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
const L = { stars: [600, 1500, 2300, 3500], lantern: 4500 };
// a guest who took the usual time everywhere, with some of the steps stretched
const guest = (o = {}, parts = { hearts: 60, crown: 40, group: 60 }) => {
  const g = { arrive: 0, soak: 10, ready: 24, out: 26, dry1: 41, photo: 61, parts };
  let late = 0;
  for (const k of ['arrive', 'soak', 'ready', 'out', 'dry1', 'photo']) g[k] += late += o[k] || 0;
  return g;
};
const day = (score, n, o, parts, photos = []) =>
  reviewDay({ score, served: Array.from({ length: n }, () => guest(o, parts)), photos }, L);
setLevel('lab');
ok('an empty day still says something kind', /first star/.test(day(0, 0).next));
ok(
  'counts the guests to the next star',
  day(1900, 8).more === 2 && /2 more guests .* third star/.test(day(1900, 8).next),
);
ok('one guest is not "guests"', /1 more guest would/.test(day(2250, 10).next));
ok('landing on a star asks for the one after it', /fourth star/.test(day(2300, 10).next));
ok('the lantern comes after the stars', /golden lantern/.test(day(3500, 14).next));
ok('nothing to ask of a lantern day', day(4500, 18).next === '' && day(4500, 18).slow === '');
const rough = { hearts: 40, crown: 0, group: 0 };
ok('says so when the missed points would do', /So would/.test(day(2200, 10, {}, rough).next));
ok('and not when they would not', !/So would/.test(day(1600, 8, {}, { hearts: 60, crown: 40, group: 30 }).next));
ok('nothing missed, nothing listed', day(1900, 8).missed === '');
ok(
  'lists only what was missed',
  day(1900, 8, {}, { hearts: 60, crown: 0, group: 60 }).missed === 'Points missed: 320 for flower crowns.',
);
ok('usual times bring no complaint', /No step/.test(day(1900, 8).slow));
for (const [late, key] of [
  ['soak', 'wait'],
  ['out', 'pool'],
  ['dry1', 'wet'],
  ['photo', 'photo'],
])
  ok(`finds the slow step: ${key}`, slowest(Array.from({ length: 5 }, () => guest({ [late]: 25 })))?.key === key);
ok('two guests are too few to judge', slowest([guest({ out: 60 }), guest({ out: 60 })]) === null);
{
  // Willow Springs has its own idea of what was missed, and a longer wait before the photo is part of the plan
  setLevel('springs');
  const full = { hearts: 60, group: 200 },
    three = { hearts: 60, group: 30 },
    small = [{ n: 3 }, { n: 3 }, { n: 2 }];
  ok('a day of full pictures missed nothing', day(1900, 8, {}, full).missed === '');
  ok('and a day of threes hears about the empty place', /1,360 for .*empty place/.test(day(1900, 8, {}, three).missed));
  const V = day(1900, 8, {}, three, small);
  ok(
    `which is the first thing said: ${V.next}`,
    /picture of three would have added about 810\. The third star was 400/.test(V.next),
  );
  ok('without praise for the pace', V.slow === '');
  ok(
    'a day of pairs hears what a full one pays',
    /Four friends in one picture pay about 1,200/.test(day(1900, 8, {}, three, [{ n: 2 }]).next),
  );
  ok(
    'and full pictures only ask for more guests',
    /more guest/.test(day(1900, 8, {}, full, [{ n: 4, full: true }]).next),
  );
  ok('waiting for friends is no complaint', /No step/.test(day(1900, 8, { photo: 18 }, full).slow));
}
// real days: a pair that hesitates a little is told nothing false, and the sums agree with the score
for (const id of SPAS) {
  setLevel(id);
  const S = createSim({}),
    bots = [0, 1].map(i => createBot(i, { think: 1.2 }));
  while (!S.over) {
    step(
      S,
      bots.map(b => ({ ...b(S) })),
    );
    S.events.length = 0;
  }
  const r = reviewDay(S, LEVEL),
    text = `${r.next} ${r.slow} ${r.missed}`;
  ok(
    `${id}: ${S.score}, ${S.served.length} guests. ${r.next}`,
    r.more > 0 && r.more < 12 && !/NaN|undefined|-\d/.test(text),
  );
}
{
  // a scarf trio that went home in different pictures: one line about it, and nothing when none did
  setLevel('lagoon');
  const pal = (name, species, soak, photo, friends = 1) => ({ ...guest(), name, species, soak, photo, friends }),
    say = (served, friends, leftovers = []) =>
      reviewDay({ score: 900, served, photos: [], friends, leftovers, trail: { best: 0 }, dayLength: 240 }, L).slow,
    split = { 1: { n: 3, split: true } },
    three = [pal('Pip', 'bunny', 60, 90), pal('Fern', 'panda', 62, 90), pal('Gus', 'capybara', 80, 130)];
  ok(
    `names the slow one: ${say(three, split)}`,
    say(three, split) === 'Next time, start Gus first: capybaras bathe the longest.',
  );
  ok('a finished trio hears nothing', !/scarf|Next time/.test(say(three, { 1: { n: 3, done: 90 } })));
  ok('nor does a garden without them', !/scarf|Next time/.test(say(three, null)));
  const sheep = [pal('Pip', 'bunny', 60, 90), pal('Fern', 'panda', 62, 90)],
    late = [{ name: 'Wool', species: 'sheep', soak: 81, friends: 1 }];
  ok(
    `also one who is still here at closing: ${say(sheep, split, late)}`,
    /start Wool first: sheep take the longest to dry/.test(say(sheep, split, late)),
  );
  const first = [pal('Pip', 'bunny', 60, 130), pal('Fern', 'panda', 62, 90), pal('Gus', 'capybara', 80, 90)];
  ok(`the slow one was not who was missing: ${say(first, split)}`, /^Next time, wait for Pip:/.test(say(first, split)));
  const soon = [pal('Pip', 'bunny', 60, 90), pal('Fern', 'panda', 62, 90), pal('Gus', 'capybara', 62, 130)];
  ok(`or started right behind the others: ${say(soon, split)}`, /^Next time, wait for Gus:/.test(say(soon, split)));
  const early = [pal('Gus', 'capybara', 50, 90), pal('Fern', 'panda', 62, 90), pal('Pip', 'bunny', 70, 130)];
  ok(`who did start with the slow one: ${say(early, split)}`, /^Next time, wait for Pip:/.test(say(early, split)));
}
process.exit(f ? 1 : 0);
