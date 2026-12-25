// The planner: lets the helper pair play one Snow Day over and over with slightly different habits and keeps the best, to see what the day allows.
// node tools/games/snowday-plan.mjs [seed 0] [seconds 50] [salt 1]
import { setLevel } from '../../src/level.js';
setLevel('snowday');
const { create, step, createBot } = await import('../../src/games/snowday/rules.js');
const { WAYS } = await import('../../src/games/snowday/choices.js');
const { dice } = await import('../../src/games/common.js');
const [seed, secs, salt] = [0, 1, 2].map(i => +(process.argv[2 + i] ?? [0, 50, 1][i]));
const r = dice(salt * 977 + 5);
const FREE = {
  waste: [0, 2],
  focus: [0, 20],
  order: [0, 20],
  cloud: [0, 4],
  help: [40, 200],
  heavy: [4, 18],
  hug: [2, 8],
  late: [0, 1.5],
  road: [0, 2.5],
  gates: [0, 1.5],
  per: [9, 24],
  least: [0, 25],
  noise: [0, 0.8],
};
function day(ws, k) {
  const S = create({ seed, traits: [] }),
    B = ws.map((w, i) => createBot(i, { w, seed: k }));
  while (!S.over) {
    step(
      S,
      B.map(b => b(S)),
    );
    S.events.length = 0;
  }
  return S;
}
let best = null,
  runs = 0;
const all = [],
  until = performance.now() + secs * 1000;
while (performance.now() < until) {
  const from = best && r() < 0.75 ? best.ws : [WAYS, WAYS],
    ws = from.map(w => {
      const q = { ...w, tries: 3 };
      for (const k in FREE)
        if (r() < 0.4) {
          const [a, b] = FREE[k];
          q[k] = Math.min(b, Math.max(a, q[k] + (r() - 0.5) * (b - a) * 0.5));
        }
      return q;
    }),
    k = runs + 1 + salt * 1000,
    S = day(ws, k);
  runs++;
  all.push(S.score);
  if (!best || S.score > best.S.score) best = { S, ws, k };
}
all.sort((a, b) => a - b);
const S = best.S,
  left = S.snow.a.reduce((a, b) => a + b, 0) / 16;
console.log(
  `seed ${seed}: ${runs} days, middle ${all[runs >> 1]}, best ${S.score}: ${S.finished} friends by ${S.doneAt.at(-1)?.toFixed(0)} s, ${S.visits} visitors, ${left.toFixed(0)} m2 of snow left, ${S.waste.toFixed(0)} wasted`,
);
console.log('friends at', S.doneAt.map(t => t.toFixed(0)).join(' '));
console.log(
  JSON.stringify(best.ws.map(w => Object.fromEntries(Object.entries(w).map(([k, v]) => [k, +v.toFixed(1)])))),
);
