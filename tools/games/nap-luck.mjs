// How much of a day is luck: the same pair of pretend people on the same day, again and again with other wobbles.
//   node tools/games/nap-luck.mjs [days] [tries] [dreams 2,4,8,200] [lazy,planning]
import { setLevel } from '../../src/level.js';
import { create, createBot, step } from '../../src/games/nap/rules.js';
import { DREAMS } from '../../src/games/nap/grid.js';
import { hand } from './nap-hand.mjs';
setLevel('nap');
const main = process.argv[1]?.endsWith('nap-luck.mjs'),
  [days = 3, tries = 8, pay, only] = main ? process.argv.slice(2) : [];
if (pay) pay.split(',').forEach((v, k) => (DREAMS[k] = +v));
const HELPER = { think: 1.2, grace: 10, walk: 0.84 },
  IDLE = () => ({ mx: 0, mz: 0 }),
  person = (i, k, o) => hand(i, { think: 1, late: 0.3, wobble: 0.15, ...o, seed: k + 1 });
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
  lazy: k => [0, 1].map(i => person(i, k, { lazy: true })),
  planning: k => [0, 1].map(i => person(i, k, {})),
  newcomers: k => [0, 1].map(i => person(i, k, { think: 2.5, whim: 40 })),
  'helper + planner': k => [person(0, k, {}), createBot(1, HELPER)],
  'helper + newcomer': k => [person(0, k, { think: 2.5, whim: 40 }), createBot(1, HELPER)],
  'planner alone': k => [person(0, k, {}), IDLE],
};
const show = (name, rows) => {
  const all = rows.flat(),
    v = all.map(S => S.score);
  console.log(
    name.padEnd(18),
    `mean ${Math.round(mean(v))}  ${Math.min(...v)} to ${Math.max(...v)}`,
    ` spread within a day ${Math.round(100 * mean(rows.map(r => spread(r.map(S => S.score)) / mean(r.map(S => S.score)))))}%`,
    ` breath/gold/full ${['breath', 'gold', 'full'].map(k => Math.round(mean(all.map(S => S.earned[k])))).join('/')}`,
    ` dreams ${[0, 1, 2, 3].map(k => mean(all.map(S => S.dreams[k])).toFixed(1)).join('/')}`,
    ` tucks ${Math.round(mean(all.map(S => S.tucks)))}`,
  );
};
if (main) {
  for (const [name, way] of Object.entries(WAYS))
    if (!only || only.split(',').includes(name))
      show(
        name,
        [...Array(+days).keys()].map(d => [...Array(+tries).keys()].map(k => day(d, way(k)))),
      );
  if (!only || only.includes('idle'))
    show(
      'helper + idle',
      [...Array(+days * 2).keys()].map(d => [day(d, [IDLE, createBot(1, HELPER)])]),
    );
}
