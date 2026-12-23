import { TRAITS, createSim, step } from '../src/sim.js';
import { setLevel } from '../src/level.js';
setLevel(process.argv[4] || 'springs');
import { createBot } from '../src/bot.js';
const T = Object.keys(TRAITS);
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
  const S = createSim({ roles: g.roles, traits: g.traits });
  const b = [createBot(0, { slack: 2, w: g.w[0] }), createBot(1, { slack: 2, w: g.w[1] })];
  while (!S.over) {
    step(S, [b[0](S), b[1](S)]);
    S.events.length = 0;
  }
  return S;
};
let pop = Array.from({ length: 48 }, (_, i) => {
  const g = { roles: [R[i % 4], R[(i >> 2) % 4]], traits: [T[i % 11], T[(i * 4 + 1) % 11]], w: [mk(), mk()] };
  g.S = run(g);
  return g;
});
const end = Date.now() + (+process.argv[3] || 100) * 1000;
while (Date.now() < end) {
  pop.sort((a, b) => b.S.score - a.S.score);
  pop.length = 24;
  const p = pop[Math.floor(r() * r() * 24)];
  const g = {
    roles: r() < 0.1 ? [R[(r() * 4) | 0], R[(r() * 4) | 0]] : p.roles,
    traits: r() < 0.15 ? [T[(r() * 11) | 0], T[(r() * 11) | 0]] : p.traits,
    w: p.w.map(mut),
  };
  g.S = run(g);
  pop.push(g);
}
pop.sort((a, b) => b.S.score - a.S.score);
for (const g of pop.slice(0, 4))
  console.log(
    g.roles.join('+'),
    g.traits.join('+'),
    g.S.score,
    g.S.served.length,
    g.S.photos.map(p => p.n).join(''),
    'perfect',
    g.S.served.filter(x => x.perfect).length,
    'hearts',
    g.S.served.reduce((a, x) => a + x.hearts, 0),
  );
const by = {};
for (const g of pop) {
  const k = [...g.roles].sort().join('+');
  by[k] = Math.max(by[k] || 0, g.S.score);
}
console.log(by);
