// Balance bench for the nap pile: plays whole days with different tastes and prints what they earn.
//   node tools/games/nap-lab.mjs            compare ways to play
//   node tools/games/nap-lab.mjs climb 40   search for a better taste, 40 seconds
import { setLevel } from '../../src/level.js';
import { create, step, createBot } from '../../src/games/nap/rules.js';
import { TASTE } from '../../src/games/nap/plan.js';
import { dice } from '../../src/games/common.js';
setLevel('nap');
export function day(tastes, { seed = 0, opt = {}, traits = [null, null], roles = ['host', 'host'] } = {}) {
  const S = create({ seed, traits, roles }),
    bots = [0, 1].map(i => createBot(i, { taste: tastes[i], ...opt }));
  let idle = [0, 0],
    worst = 0;
  while (!S.over) {
    const n = S.steps;
    step(
      S,
      bots.map(b => b(S)),
    );
    S.events.length = 0;
    S.players.forEach((p, i) => {
      idle[i] = p.speed < 0.3 && !p.work ? idle[i] + 1 / 60 : 0;
      worst = Math.max(worst, idle[i]);
    });
    if (n !== S.steps) S.lastStep = S.time;
  }
  S.worstIdle = worst;
  return S;
}
export const line = S =>
  `${String(S.score).padStart(5)}  tucks ${String(S.tucks).padStart(3)}  hearts ${S.breaths.join('/').padEnd(12)}  rested ${Object.entries(
    S.rested,
  )
    .map(([k, v]) => k[0] + v)
    .join(' ')}  free ${S.free}  idle ${S.worstIdle.toFixed(1)}`;
const T = o => ({ ...TASTE, ...o, like: { ...TASTE.like, ...o.like } });
export const WAYS = {
  mixed: T({}),
  'all turnover': T({ heart: 0, hub: 0, later: 0, turnover: 20 }),
  'all hearts': T({ gold: 0, hub: 1.5, later: 0, far: 3 }),
  'bunnies first': T({ like: { bunny: 80, duck: 20 } }),
  'ducks first': T({ like: { duck: 80 } }),
  'sheep first': T({ like: { sheep: 80 } }),
  'capybaras first': T({ like: { capybara: 80 } }),
  'big first': T({ like: { sheep: 80, capybara: 80 } }),
  'only bunnies': T({ only: ['bunny'] }),
  'only small': T({ only: ['bunny', 'duck'] }),
  'only big': T({ only: ['sheep', 'capybara'] }),
  'no capybaras': T({ only: ['bunny', 'duck', 'sheep'] }),
  'no sheep': T({ only: ['bunny', 'duck', 'capybara'] }),
  'packing only': T({ heart: 0, gold: 0, hub: 0, later: 0 }),
};
if (process.argv[1]?.endsWith('nap-lab.mjs')) {
  if (process.argv[2] === 'climb') {
    // the average of a few days, so it learns to play well and not one day by heart
    const end = Date.now() + 1000 * (process.argv[3] || 40),
      roll = dice(+(process.argv[4] || 5)),
      seeds = (process.argv[5] || '0,1,2').split(',').map(Number),
      opt = { think: +(process.argv[6] || 0.12), walk: +(process.argv[7] || 1) },
      play = t => seeds.reduce((a, seed) => a + day([t, t], { seed, opt }).score, 0) / seeds.length;
    let best = process.argv[8] ? JSON.parse(process.argv[8]) : TASTE,
      top = play(best),
      n = 0;
    console.log('from', top);
    while (Date.now() < end) {
      const t = { ...best, like: { ...best.like } };
      for (const k of Object.keys(t)) {
        if (k === 'like') {
          for (const s in t.like) if (roll() < 0.25) t.like[s] += (roll() - 0.5) * 16;
        } else if (roll() < 0.4) t[k] = Math.max(0, t[k] * (0.6 + roll() * 0.9) + (roll() - 0.5) * 0.15);
      }
      const s = play(t);
      n++;
      if (s > top) {
        top = s;
        best = t;
        console.log(n, Math.round(s));
      }
    }
    console.log(n, top, JSON.stringify(best));
  } else if (process.argv[2] === 'people') {
    // from two who are new to it up to two who know it by heart
    for (const [k, think, walk, whim, o] of [
      ['all thumbs', 14, 0.6, 90, { heart: 0, gold: 0, hub: 0, open: 0, nook: 0, later: 0 }],
      ['very first go', 8, 0.7, 60, { heart: 0.1, gold: 0.1, hub: 0, open: 0, nook: 0 }],
      ['first evening', 3.4, 0.75, 45, { heart: 0.5, gold: 0.5, hub: 0 }],
      ['getting it', 2.4, 0.85, 30, {}],
      ['good', 1.6, 0.9, 15, {}],
      ['very good', 0.9, 1, 6, {}],
      ['keen', 0.12, 1, 0, {}],
    ]) {
      const t = T({ whim, ...o }),
        a = [0, 1, 2, 3].map(seed => day([t, t], { seed, opt: { think, walk } }));
      console.log(
        k.padEnd(14),
        line(a[0]),
        ' secs a tuck',
        (240 / a[0].tucks).toFixed(1),
        ' drop-ins',
        a
          .slice(1)
          .map(S => S.score)
          .join(' '),
      );
    }
    for (const w of [{ think: 1.2, grace: 10, walk: 0.84 }])
      console.log('two helpers   ', line(day([TASTE, TASTE], { opt: w })));
  } else
    for (const [k, t] of Object.entries(WAYS)) {
      const t0 = Date.now(),
        S = day([t, t]),
        more = [1, 2, 3, 4, 5].map(seed => day([t, t], { seed }).score),
        slow = [0, 1, 2].map(seed => day([t, t], { seed, opt: { think: 1.6, walk: 0.8 } }).score);
      console.log(
        k.padEnd(16),
        line(S),
        ' mean',
        Math.round([S.score, ...more].reduce((a, b) => a + b) / 6),
        ' slow pair',
        Math.round(slow.reduce((a, b) => a + b) / 3),
        Date.now() - t0 + 'ms',
      );
    }
}
