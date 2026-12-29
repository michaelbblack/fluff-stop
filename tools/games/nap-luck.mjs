// What different pairs of pretend people earn, on the same days again and again with other wobbles, and how many stars that is.
//   node tools/games/nap-luck.mjs [days] [tries] [words of the names, with commas]     day 0 is the regulars
import { LEVELS, setLevel } from '../../src/level.js';
import { create, createBot, step } from '../../src/games/nap/rules.js';
import { TASTE } from '../../src/games/nap/plan.js';
import { HELPER as HELPERS } from '../../src/bot.js';
import { hand } from './nap-hand.mjs';
setLevel('nap');
const [days = 6, tries = 4, only] = process.argv.slice(2),
  HELPER = HELPERS[process.env.LEVEL || 'easy'],
  IDLE = () => ({ mx: 0, mz: 0 }),
  person = (i, k, o) => hand(i, { think: 1, late: 0.3, wobble: 0.15, ...o, seed: k + 1 }),
  two = o => k => [0, 1].map(i => person(i, k, o)),
  helped = o => k => [person(0, k, o), createBot(1, HELPER)];
export function day(seed, drive) {
  const S = create({ seed });
  while (!S.over) {
    step(
      S,
      drive.map(f => f(S)),
    );
    S.events.length = 0;
  }
  return S;
}
const mean = a => a.reduce((x, y) => x + y, 0) / a.length,
  spread = a => Math.sqrt(mean(a.map(v => (v - mean(a)) ** 2)));
const WAYS = {
  'careless, quick': two({ lazy: true, think: 0.4 }),
  careless: two({ lazy: true }),
  'closes gaps, never minds hearts': two({ taste: { ...TASTE, sees: [90, 90, 90, 90], later: 0 } }),
  newcomers: two({ think: 2.5, whim: 40 }),
  'planner, slow': two({ think: 3 }),
  planner: two({}),
  'planner, quick': two({ think: 0.5 }),
  'planner on their own': k => [person(0, k, {}), IDLE],
  'helper + careless': helped({ lazy: true }),
  'helper + newcomer': helped({ think: 2.5, whim: 40 }),
  'helper + slow planner': helped({ think: 3 }),
  'helper + planner': helped({}),
  'helper + somebody idle': () => [IDLE, createBot(1, HELPER)],
  'keen bots': () => [createBot(0), createBot(1)],
};
const { stars, lantern } = LEVELS.nap,
  score = S => S.score;
for (const [name, way] of Object.entries(WAYS)) {
  if (only && !only.split(',').some(w => name.includes(w))) continue;
  const same = /bots|idle/.test(name), // no dice in them: once a day is enough
    rows = [...Array(+days).keys()].map(d => [...Array(same ? 1 : +tries).keys()].map(k => day(d, way(k)))),
    all = rows.flat(),
    v = all.map(score);
  console.log(
    name.padEnd(32),
    `mean ${String(Math.round(mean(v))).padStart(5)}  ${Math.min(...v)} to ${Math.max(...v)}  regulars ${Math.round(mean(rows[0].map(score)))}`,
    ` luck ${Math.round(100 * mean(rows.map(r => spread(r.map(score)) / mean(r.map(score)))))}%`,
    ` paid with 0/1/2/3 hearts ${[0, 1, 2, 3].map(k => Math.round(mean(all.map(S => S.pays[k])))).join('/')}`,
    ` tucks ${Math.round(mean(all.map(S => S.tucks)))}  full ${Math.round(100 * mean(all.map(S => +!!S.earned.full)))}%`,
    ` stars ${[...stars, lantern].map(s => Math.round(100 * mean(v.map(q => +(q >= s)))) + '%').join(' ')}`,
  );
}
