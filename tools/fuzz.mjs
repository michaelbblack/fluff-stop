import { createSim, step, dropIns, regulars, inStream, TRAITS } from '../src/sim.js';
import { LEVEL as L, setLevel } from '../src/level.js';
import { createBot } from '../src/bot.js';
const garden = process.argv[4] || 'springs';
setLevel(garden);
const R = ['host', 'herbalist', 'fluffer', 'runner'];
let bad = {};
const flag = (k, d) => {
  bad[k] ??= [0, d];
  bad[k][0]++;
};
let s = +process.argv[2] || 1;
const r = () => {
  s = (s + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
let days = 0,
  served = 0;
const acts = {};
const end = Date.now() + 25000;
while (Date.now() < end) {
  const mix = r() < 0.5,
    T = [...Object.keys(TRAITS), null];
  const S = createSim({
    traits: [T[(r() * T.length) | 0], T[(r() * T.length) | 0]],
    roles: [R[(r() * 4) | 0], R[(r() * 4) | 0]],
    book: r() < 0.5 ? regulars() : dropIns(r() * 1e6),
  });
  const inp = [0, 1].map(() => ({ mx: 0, mz: 0, a: 0, x: 0, b: 0, y: 0 })),
    bot = mix ? createBot(0) : null;
  days++;
  const still = new Map();
  while (!S.over) {
    for (const I of inp) {
      if (r() < 0.05) {
        const a = r() * 6.28,
          m = r() < 0.2 ? 0 : 1;
        I.mx = Math.cos(a) * m;
        I.mz = Math.sin(a) * m;
      }
      I.a = r() < 0.12;
      I.x = r() < 0.05;
      I.b = r() < 0.04;
      I.y = r() < 0.01;
    }
    step(S, [bot ? bot(S) : inp[0], inp[1]]);
    for (const e of S.events) acts[e.type] = (acts[e.type] || 0) + 1;
    S.events.length = 0;
    for (const p of S.players) {
      p._hop = p.hop ? (p._hop || 0) + 1 : 0;
      p._dip = p.dip ? (p._dip || 0) + 1 : 0;
      if (p._dip > 130) flag('stuck in the water', `${days}@${S.time.toFixed(1)}`);
      if (p._hop > 40) flag('stuck hopping', `${days}@${S.time.toFixed(1)} ${p.x.toFixed(2)},${p.z.toFixed(2)}`);
    }
    if (S.tick % 10) continue;
    const at = `${days}@${S.time.toFixed(1)}`;
    let tw =
      S.belts.flat().filter(q => q.item.kind === 'towel').length +
      S.pegs.filter(p => p.state !== 'empty').length +
      S.tables.filter(t => t?.kind === 'towel').length +
      S.floor.filter(f => f.item.kind === 'towel').length +
      S.tosses.filter(f => f.item.kind === 'towel').length +
      S.players.filter(p => p.item?.kind === 'towel').length;
    if (tw !== 4) flag('towels ' + tw, at);
    if (L.tricks.includes('kettle')) {
      // a kettle is always somewhere, and only in one place
      const n =
        S.mortars.filter(m => !m.gone).length +
        [
          ...S.belts.flat().map(q => q.item),
          ...S.tables,
          ...S.floor.map(q => q.item),
          ...S.tosses.map(q => q.item),
          ...S.players.map(p => p.item),
        ].filter(q => q?.pot != null).length;
      if (n !== S.mortars.length) flag('kettles ' + n, at);
    }
    for (const p of S.players) {
      if (!isFinite(p.x + p.z + p.heading)) flag('player NaN', at);
      if (inStream(p.x, p.z, -0.1) && !p.hop && !p.dip)
        flag('player in stream', at + ` ${p.x.toFixed(2)},${p.z.toFixed(2)}`);
      if (L.pools.some(P => ((p.x - P.x) / P.rx) ** 2 + ((p.z - P.z) / P.rz) ** 2 < 0.95)) flag('player in pool', at);
      if (p.x < -9.2 || p.x > 9.2 || p.z < -5 || p.z > 5.3) flag('player oob', at);
    }
    for (const g of S.guests) {
      if (!isFinite(g.x + g.z + g.heading)) flag('guest NaN', at);
      if (inStream(g.x, g.z, -0.2) && !['leave'].includes(g.state))
        flag('guest in stream ' + g.state, at + ` ${g.x.toFixed(2)},${g.z.toFixed(2)}`);
      if (g.state === 'follow' && L.pools.some(P => ((g.x - P.x) / P.rx) ** 2 + ((g.z - P.z) / P.rz) ** 2 < 0.8))
        flag('follower in pool', at + ` ${g.x.toFixed(2)},${g.z.toFixed(2)}`);
      if (['soak', 'ready'].includes(g.state) && S.pools[g.pool].seats[g.spot] !== g.id) flag('seat mismatch', at);
      if (g.state === 'mat' && S.mats[g.spot] !== g.id) flag('mat mismatch', at);
      if (['toMat', 'toSpot', 'leave', 'arrive', 'in'].includes(g.state)) {
        const q = still.get(g.id) || { st: g.state, t: S.time };
        if (q.st !== g.state) {
          q.st = g.state;
          q.t = S.time;
        }
        still.set(g.id, q);
        if (S.time - q.t > 14) flag('slow ' + g.state, at + ` ${g.x.toFixed(1)},${g.z.toFixed(1)}`);
      } else still.delete(g.id);
    }
    for (const arr of [S.mats, S.photo.spots, ...S.pools.map(p => p.seats)])
      for (const id of arr) if (id !== null && !S.guests.some(g => g.id === id)) flag('ghost slot', at);
    for (const f of S.floor)
      if (inStream(f.x, f.z) || L.pools.some(P => ((f.x - P.x) / P.rx) ** 2 + ((f.z - P.z) / P.rz) ** 2 < 1))
        flag('floor item unreachable', at + JSON.stringify(f));
  }
  served += S.served.length;
}
console.log(garden, { days, served }, bad);
if (process.argv[3] > 0) console.log(acts);
