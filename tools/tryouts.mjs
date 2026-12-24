// Pupils who only do what the garden try-outs point at, in every garden. Nobody may get stuck, alone or together, mashing buttons or not.
import { createLesson } from '../src/lessons.js';
import { step, TRAITS, ROLES } from '../src/sim.js';
import { student } from './student.mjs';
import { ORDER, setLevel, LEVEL as L } from '../src/level.js';
let f = 0;
const ok = (n, v) => {
    if (!v) f++;
    console.log(v ? 'ok  ' : 'FAIL', n);
  },
  only = process.argv[2],
  N = +process.argv[3] || 24;
function lesson({ duo, seed = 1, chaos = 0, leaves = 0, tricks }) {
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647,
    T = Object.keys(TRAITS),
    R = Object.keys(ROLES),
    C = createLesson({
      tricks: tricks || L.tricks,
      people: duo ? [0, 1] : [0],
      roles: [R[(r() * 4) | 0], R[(r() * 4) | 0]],
      traits: [T[(r() * T.length) | 0], T[(r() * T.length) | 0]],
    }),
    S = C.S,
    kids = [student(0, 0.8, r), student(1, 0.8, r)],
    at = [],
    keys = [];
  let st = -1,
    dir = [0, 0],
    got = [];
  C.learnt = k => got.push(k);
  while (!C.done && S.time < 400) {
    if (leaves && S.time > leaves) C.people = [seed % 2];
    if (C.stage !== st) {
      st = C.stage;
      at.push([L.tricks[st], S.time]);
    }
    if (keys.at(-1) !== C.now.key) keys.push(C.now.key);
    const wild = () => {
      if (r() < 0.04) {
        const a = r() * 6.28;
        dir = [Math.cos(a), Math.sin(a)];
      }
      return { mx: dir[0], mz: dir[1], a: r() < 0.1, x: r() < 0.04, b: r() < 0.04, y: r() < 0.01 };
    };
    const I = [0, 1].map(i =>
      !C.people.includes(i) ? {} : chaos && (((S.time / 8) | 0) + i) % 3 < chaos ? wild() : kids[i](C),
    );
    C.before();
    step(S, I);
    C.after(S.events);
    S.events.length = 0;
  }
  return { done: C.done, time: S.time, at, keys, now: C.now, got, S };
}
const show = q => q.at.map(([n, t], i) => `${n} ${((q.at[i + 1] || [0, q.time])[1] - t).toFixed(0)}s`).join(', ');
for (const id of only ? [only] : ORDER) {
  setLevel(id);
  for (const duo of [true, false]) {
    const q = lesson({ duo });
    ok(
      `${id} ${duo ? 'two' : 'one'}: ${q.time.toFixed(0)}s (${show(q)}) ${q.done ? '' : 'STUCK ' + JSON.stringify(q.now) + JSON.stringify(q.S.players.map(p => [p.x.toFixed(1), p.z.toFixed(1), p.item, p.target?.act, p.xtarget?.act]))}`,
      q.done && q.got.length === L.tricks.length,
    );
    if (duo && process.argv[4]) console.log('   ', q.keys.join(' '));
  }
  let bad = 0,
    worst = 0;
  for (let k = 1; k <= N; k++) {
    const q = lesson({ duo: k % 3 > 0, seed: k * 977, chaos: 1 + (k % 2), leaves: k % 4 ? 0 : k });
    worst = Math.max(worst, q.time);
    if (!q.done) {
      bad++;
      if (bad < 3)
        console.log(
          '  stuck',
          k,
          JSON.stringify(q.S.guests.map(g => [g.state, g.wet, g.poof, g.poofed, g.late, g.spot])),
          q.keys.slice(-6).join(),
          JSON.stringify(q.now)?.slice(0, 220),
          JSON.stringify(q.S.players.map(p => [p.x.toFixed(1), p.z.toFixed(1), p.item?.kind, p.target?.act])),
        );
    }
  }
  ok(`${id}: ${N} with random button pressing or a partner leaving, ${bad} stuck (slowest ${worst.toFixed(0)}s)`, !bad);
}
for (const id of only ? [only] : ORDER) {
  setLevel(id);
  if (!L.tricks.includes('kettle')) continue;
  let bad = 0;
  for (let j = 0; j < 2; j++) {
    const C = createLesson({
        tricks: ['kettle'],
        people: [0, 1],
        roles: ['herbalist', 'herbalist'],
        traits: [null, null],
      }),
      S = C.S;
    C.before();
    S.mortars[j].foam = 1;
    S.mortars[1 - j] = { ...S.mortars[1 - j], pot: null, gone: true };
    S.players[0].item = { kind: 'fizz', type: 'mint', pot: 1 - j };
    try {
      C.look();
      if (C.now?.key !== 'pour') bad++;
      S.players[0].item = null;
      S.mortars[1 - j] = { ...S.mortars[1 - j], pot: 1 - j, gone: false };
      C.after([{ type: 'pour' }, { type: 'stand' }]);
      if (C.now?.key !== 'mop' || Math.abs(C.now.target.x - L.mortars[j].x) > 0.01) bad++;
    } catch (e) {
      bad++;
      console.log(e.message);
    }
  }
  ok(`${id}: two brews at once, one boils over while the other is in hand`, !bad);
}
process.exit(f ? 1 : 0);
