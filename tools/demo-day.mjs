import { createSim, step, REGULARS } from '../src/sim.js';
import { createBot } from '../src/bot.js';
import { setLevel } from '../src/level.js';
if (process.env.GARDEN) setLevel(process.env.GARDEN);
const R = ['host', 'herbalist', 'fluffer', 'runner'],
  A = [
    'putMortar',
    'putBench',
    'pour',
    'crown',
    'putPeg',
    'towel',
    'takePeg',
    'takeMortar',
    'takeBench',
    'takeHerb',
    'takeFlower',
    'takeTable',
    'takeFloor',
    'pet',
    'pool',
    'mat',
    'spot',
    'invite',
    'shutter',
    'work',
    'putTable',
  ];
let s = +process.argv[2] || 1;
const r = () => {
  s = (s + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const mk = () => {
    const w = { dist: 1 + r() * 4, trio: 3, dash: 1 };
    for (const a of A) w[a] = 0.6 + r() * 0.8;
    return w;
  },
  mut = w => {
    const o = { ...w };
    for (const k in o) if (k !== 'trio' && k !== 'dash' && r() < 0.25) o[k] *= 0.8 + r() * 0.4;
    return o;
  };
const run = g => {
  const S = createSim({ roles: g.roles });
  const b = [createBot(0, { slack: 2, w: g.w[0] }), createBot(1, { slack: 2, w: g.w[1] })];
  while (!S.over) {
    step(S, [b[0](S), b[1](S)]);
    S.events.length = 0;
  }
  return S;
};
let pop = Array.from({ length: 70 }, (_, i) => {
  const g = { roles: [R[i % 4], R[(i >> 2) % 4]], w: [mk(), mk()] };
  g.S = run(g);
  return g;
});
const end = Date.now() + (+process.argv[3] || 100) * 1000;
while (Date.now() < end) {
  pop.sort((a, b) => b.S.score - a.S.score);
  pop.length = 24;
  const p = pop[Math.floor(r() * r() * 24)];
  const g = { roles: r() < 0.1 ? [R[(r() * 4) | 0], R[(r() * 4) | 0]] : p.roles, w: p.w.map(mut) };
  g.S = run(g);
  pop.push(g);
}
pop.sort((a, b) => b.S.score - a.S.score);
// prints the best pair with rounded weights, re-scored: used for the sped-up day in the how-to-play demo
const rd = w => Object.fromEntries(Object.entries(w).map(([k, v]) => [k, +v.toFixed(2)]));
let best = null;
for (const p of pop) {
  const g = { roles: p.roles, w: p.w.map(rd) };
  g.S = run(g);
  if (!best || g.S.score > best.S.score) best = g;
}
console.log(
  JSON.stringify({ score: best.S.score, photos: best.S.photos.map(p => p.n).join(''), roles: best.roles, w: best.w }),
);
