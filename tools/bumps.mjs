// Nobody walks through anybody. Players pushed at each other, at guests and at seats, walking and dashing, in every garden.
import { ORDER, setLevel, LEVEL as L } from '../src/level.js';
import { createSim, step, admit, RULES } from '../src/sim.js';
let f = 0;
const ok = (n, v) => {
    if (!v) f++;
    console.log(v ? 'ok  ' : 'FAIL', n);
  },
  R0 = 0.32,
  W = { bunny: 0.27, duck: 0.28, sheep: 0.37, capybara: 0.37, panda: 0.33 },
  only = process.argv[2];
const ready = () => {
    const S = createSim();
    S.arriveIn = 1e9;
    S.guests.length = 0;
    if (S.tram) S.tram.t = 1e9;
    return S;
  },
  N = { mx: 0, mz: 0 };
const spot = () => {
  for (let x = -7; x < 7; x += 0.5)
    for (let z = 4.6; z > 0; z -= 0.4) {
      const all = [
        ...L.herbs,
        ...L.flowers,
        ...L.mortars,
        ...L.benches,
        ...L.tables,
        ...L.mats,
        ...L.cushions,
        L.photo.camera,
        ...L.pools,
        ...(L.wood ? [L.wood] : []),
      ];
      if (
        x + 3.2 < 8 &&
        all.every(q => q.x < x - 2.6 || q.x > x + 4 || Math.abs(q.z - z) > 1.2) &&
        all.every(q => Math.hypot(q.x - x, q.z - z) > 1.7) &&
        L.streams.every(s => s.x + s.half < x - 1.7 || s.x - s.half > x + 3)
      ) {
        return { x, z };
      }
    }
  return null;
};
for (const id of only ? [only] : ORDER) {
  setLevel(id);
  const c = spot();
  if (!c) {
    ok(id + ': has open grass', false);
    continue;
  }
  const meet = (dash, item) => {
    const S = ready(),
      [a, b] = S.players;
    a.x = c.x - 1.2;
    b.x = c.x + 1.2;
    a.z = b.z = c.z;
    a.vx = a.vz = b.vx = b.vz = 0;
    a.item = item || null;
    let min = 9,
      ev = [],
      far = 0,
      crossed = false;
    for (let k = 0; k < 90; k++) {
      step(S, [{ mx: 1, mz: 0, b: dash && k === 6 }, N]);
      min = Math.min(min, Math.hypot(a.x - b.x, a.z - b.z));
      ev.push(...S.events.filter(e => e.type === 'bump').map(e => e.dash));
      S.events.length = 0;
      far = Math.max(far, b.x - c.x - 1.2);
      if (a.x > b.x + 0.1 && Math.abs(a.z - b.z) < 0.3) crossed = true;
    }
    return { min, ev, far, crossed, item: a.item };
  };
  const w = meet(false),
    d = meet(true, { kind: 'herb', type: 'mint' });
  ok(
    `${id}: walking into each other (closest ${w.min.toFixed(2)} m, soft)`,
    w.min > R0 * 2 - 0.1 && !w.crossed && w.ev.length && !w.ev[0],
  );
  ok(
    `${id}: dashing into each other (closest ${d.min.toFixed(2)}, knocked back ${d.far.toFixed(2)} m, keeps what it carries)`,
    d.min > R0 * 2 - 0.14 && !d.crossed && d.ev.includes(true) && d.far > 0.5 && d.item,
  );
  let low = 9,
    exc = 0,
    thru = 0;
  for (const sp of Object.keys(W))
    for (const dash of [0, 1])
      for (const dz of [0, 0.15]) {
        const S = ready(),
          p = S.players[0];
        S.players[1].x = c.x - 5;
        const g = admit(S, [sp, 0, 'Mochi', null, null], { x: c.x + 0.6, z: c.z + dz, state: 'idle' });
        p.x = c.x - 1;
        p.z = c.z;
        for (let k = 0; k < 60; k++) {
          step(S, [{ mx: 1, mz: 0, b: dash && k === 2 }, N]);
          const q = Math.hypot(p.x - g.x, p.z - g.z) / (R0 + W[sp]);
          low = Math.min(low, q);
          exc += S.events.filter(e => e.type === 'excuse').length;
          S.events.length = 0;
        }
      }
  ok(
    `${id}: into a guest: never closer than ${(low * 100).toFixed(0)}% of arm’s length, ${exc} polite hops aside`,
    low > 0.72 && exc > 0,
  );
  {
    let bad = 0;
    for (const sp of Object.keys(W))
      for (let gap = 0; gap < 2; gap++) {
        const S = ready();
        L.photo.spots.forEach((q, i) => {
          const g = admit(S, [sp, 0, 'Mochi', null, null], { x: q.x, z: q.z, state: 'spot', spot: i, soaked: true });
          S.photo.spots[i] = g.id;
        });
        const [a, b] = L.photo.spots.slice(gap, gap + 2),
          p = S.players[0];
        S.players[1].x = -7;
        p.x = (a.x + b.x) / 2 + 0.1;
        p.z = a.z - 0.75;
        for (let k = 0; k < 150; k++) step(S, [{ mx: 0, mz: 1 }, N]);
        if (p.z < a.z + 0.8) bad++;
        for (let k = 0; k < 120; k++) step(S, [N, N]);
        if (
          S.guests.some(
            g =>
              Math.hypot(g.x - L.photo.spots[g.spot].x, g.z - L.photo.spots[g.spot].z) > 0.06 &&
              Math.hypot(g.x - p.x, g.z - p.z) > 1,
          )
        )
          bad++;
      }
    ok(`${id}: a full photo row lets you squeeze through and closes up again`, !bad);
  }
  {
    let r = 5,
      deep = 0,
      wet = 0;
    const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    const S = createSim();
    let dir = [
      [0, 0],
      [0, 0],
    ];
    for (let k = 0; k < 60 * 120; k++) {
      const [a, b] = S.players,
        to = Math.atan2(b.x - a.x, b.z - a.z);
      if (k % 30 === 0)
        dir = [0, 1].map(i => {
          const h = rnd() < 0.6 ? to + (i ? Math.PI : 0) + (rnd() - 0.5) : rnd() * 6.28;
          return [Math.sin(h), Math.cos(h)];
        });
      step(
        S,
        dir.map(([mx, mz]) => ({ mx, mz, b: rnd() < 0.03 })),
      );
      S.events.length = 0;
      if (a.dip || b.dip) {
        wet++;
        continue;
      }
      const q = R0 * 2 - Math.hypot(a.x - b.x, a.z - b.z);
      deep = Math.max(deep, q);
    }
    ok(`${id}: two minutes of chasing and dashing, deepest overlap ${deep.toFixed(2)} m`, deep < 0.3);
  }
}
process.exit(f ? 1 : 0);
