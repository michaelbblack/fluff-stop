// Snow Day: a ball pushed straight at the pond goes round it. Sixteen directions, three sizes, alone and with a partner who
// pulls another way, on an empty lawn and with friends all round. Also what the first friend sets going at the gate.
// node tools/games/snowday-rim.mjs, and part of snowday.mjs
import { setLevel } from '../../src/level.js';
setLevel('snowday');
const { create, step } = await import('../../src/games/snowday/rules.js');
const { NEED, RAD, RING, SIZES } = await import('../../src/games/snowday/balls.js');
const { spotAt, wake } = await import('../../src/games/snowday/friends.js');

const put = (S, x, z, size) => {
  const b = { id: ++S.ids, x, z, r: RAD[size], m: NEED[size], size, goal: size, heading: 0, v: 0, roll: 0, by: [] };
  Object.assign(b, { at: [-99, -99], last: [0], idle: 0, near: null, side: 0, moved: 0, jam: 0, drop: false });
  S.balls.push(b);
  return b;
};
/** Seconds until a ball pushed at the middle of the pond from angle h has the pond behind it. */
function round(size, h, duo, full) {
  const S = create({ lesson: true }),
    dx = -Math.sin(h),
    dz = -Math.cos(h),
    b = put(S, Math.sin(h) * (RING.rx + 0.6), Math.cos(h) * (RING.rz + 0.6), size);
  S.snow.a.fill(0);
  S.friends.length = 0;
  if (full)
    for (let k = 0; k < 12; k += 2)
      S.friends.push({ ...spotAt(k), id: 500 + k, r: k % 4 ? 0.5 : 0.35, done: true, slots: [], n: 0, cuddled: true });
  S.players.forEach((p, i) => {
    p.x = b.x - dx * (b.r + 0.4) + (i ? dz * 0.6 : 0);
    p.z = b.z - dz * (b.r + 0.4) - (i ? dx * 0.6 : 0);
    p.heading = Math.atan2(dx, dz);
  });
  if (!duo) S.players[1].x = S.players[1].z = 5;
  for (let t = 1; t < 60 * 15; t++) {
    step(S, [{ a: true, mx: dx, mz: dz }, duo && t > 3 ? { a: true, mx: -dz * duo, mz: dx * duo } : {}]);
    S.events.length = 0;
    // over the line through the middle of the pond, across the way it is pushed
    if (b.x * dx + b.z * dz > 0) return t / 60;
  }
  return 99;
}
export default function rim(ok) {
  for (const full of [false, true]) {
    const worst = [0, 1, 2].map(size => {
      let w = 0;
      for (let k = 0; k < 16; k++)
        for (const duo of [0, 1, -1]) {
          const t = round(size, (k / 16) * Math.PI * 2 + 0.0001, duo, full);
          if (process.env.SHOW && t > 4) console.log(SIZES[size], k, duo, full, t);
          w = Math.max(w, t);
        }
      return w;
    });
    // a large one alone rolls a metre a second: it needs longer, but it never stands still
    ok(
      `pushed straight at the pond, a ball goes round it${full ? ', friends and all' : ''}`,
      worst[0] < (full ? 6 : 4) && worst[1] < (full ? 7 : 4) && worst[2] < (full ? 9 : 6),
      worst.map((w, i) => `${SIZES[i]} ${w.toFixed(1)} s`).join(', '),
    );
  }
  {
    const S = create({}),
      f = S.friends[0],
      go = n => {
        for (let t = 0; t < n * 60; t++) step(S, []);
      };
    f.slots.forEach(s => (s.on = true));
    f.n = f.slots.length;
    wake(S, f);
    go(3);
    const g = S.guests.find(q => q.mode === 'wait'),
      R = S.roads.find(q => q.hope),
      stood = !!g && Math.abs(g.x) > 8 && R?.side === g.side && !S.visits;
    S.snow.a.fill(0);
    S.roadCheck = true;
    go(4);
    ok('the first friend brings a visitor to the gate, who comes in when the path opens', stood && g.mode === 'watch');
  }
}
if (process.argv[1]?.endsWith('snowday-rim.mjs')) {
  let bad = 0;
  rim((name, yes, more = '') => {
    if (!yes) bad++;
    console.log(`${yes ? 'ok  ' : 'FAIL'} ${name}  ${more}`);
  });
  process.exitCode = bad ? 1 : 0;
}
