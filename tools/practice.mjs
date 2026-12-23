// Students who only do what the practice coach points at. Some get bored and press random buttons first. Nobody may get stuck.
import { createPractice, STAGES } from '../src/practice.js';
import { step, TRAITS, ROLES } from '../src/sim.js';
import { student } from './student.mjs';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
function lesson({ duo, think = 1, seed = 1, chaos = 0, skip = -1, idle = false, leaves = 0, back = 1e9 }) {
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647,
    T = Object.keys(TRAITS),
    R = Object.keys(ROLES);
  const C = createPractice({
      people: duo ? [0, 1] : [0],
      roles: [R[(r() * 4) | 0], R[(r() * 4) | 0]],
      traits: [T[(r() * T.length) | 0], T[(r() * T.length) | 0]],
    }),
    S = C.S,
    kids = [student(0, think, r), student(1, think, r)],
    at = [],
    keys = new Set();
  let st = -1,
    dir = [0, 0],
    same = '',
    since = 0,
    longest = 0,
    where = '';
  while (!C.done && S.time < 900) {
    if (leaves) C.people = S.time > leaves && S.time < back ? [seed % 2] : [0, 1];
    if (C.stage !== st) {
      st = C.stage;
      at.push([STAGES[st], S.time]);
      if (st === skip) {
        C.skip();
        continue;
      }
    }
    keys.add(C.now.key);
    if (C.now.key !== same) {
      same = C.now.key;
      since = S.time;
    }
    if (S.time - since > longest) {
      longest = S.time - since;
      where = same;
    }
    const wild = () => {
      if (r() < 0.04) {
        const a = r() * 6.28;
        dir = [Math.cos(a), Math.sin(a)];
      }
      return { mx: dir[0], mz: dir[1], a: r() < 0.1, x: r() < 0.04, b: r() < 0.04, y: r() < 0.01 };
    };
    const mad = i => chaos && (((S.time / 10) | 0) + i) % 3 < chaos;
    const I = [0, 1].map(i =>
      i && !duo
        ? {}
        : !C.people.includes(i)
          ? {}
          : idle && i && !['walk', 'hipaw', 'toss'].includes(C.now.key)
            ? {}
            : mad(i)
              ? wild()
              : kids[i](C),
    );
    C.before();
    step(S, I);
    C.after(S.events);
    S.events.length = 0;
  }
  return { done: C.done, time: S.time, at, keys, longest, where, stage: STAGES[C.stage], now: C.now };
}
const show = q => q.at.map(([n, t], i) => `${n} ${((q.at[i + 1] || [0, q.time])[1] - t).toFixed(0)}s`).join(', ');
for (const duo of [true, false]) {
  const q = lesson({ duo, think: 1.2 });
  ok(
    `${duo ? 'two players' : 'one player'} finish in ${(q.time / 60).toFixed(1)} min (${show(q)})${q.done ? '' : ' STUCK ' + JSON.stringify(q.now)}`,
    q.done,
  );
  if (duo)
    for (const k of [
      'invite',
      'pickherb',
      'putherb',
      'pour',
      'lead',
      'pickflower',
      'putflower',
      'out',
      'mat',
      'towel',
      'dry',
      'crown',
      'invite2',
      'pose',
      'photo',
      'hipaw',
      'toss',
      'pet',
      'leap',
    ])
      ok('teaches ' + k, q.keys.has(k));
}
{
  const q = lesson({ duo: true, idle: true });
  ok(`one keen, one shy (${(q.time / 60).toFixed(1)} min)${q.done ? '' : ' STUCK ' + JSON.stringify(q.now)}`, q.done);
}
for (let k = 0; k < STAGES.length; k++)
  for (const duo of [true, false]) {
    const q = lesson({ duo, skip: k });
    if (!q.done) ok(`skipping ${STAGES[k]} ${duo}: ${q.stage} ${JSON.stringify(q.now)}`, false);
  }
ok('every part can be skipped', true);
let bad = 0,
  n = 0,
  worst = 0;
const N = +process.argv[2] || 60,
  from = +process.argv[3] || 1;
for (let k = from; k < from + N; k++) {
  const q = lesson({ duo: k % 3 > 0, seed: k * 977, think: 0.3, chaos: 1 + (k % 2) });
  n++;
  worst = Math.max(worst, q.time);
  if (!q.done || q.longest > 300) {
    bad++;
    if (bad < 5)
      console.log('  stuck', k, q.stage, q.where, q.longest | 0, q.time | 0, JSON.stringify(q.now)?.slice(0, 260));
  }
}
ok(`${n} lessons with random button pressing, ${bad} stuck (slowest ${(worst / 60).toFixed(1)} min)`, !bad);
{
  let n = 0,
    bad = 0;
  for (let k = 1; k <= 80; k++) {
    const q = lesson({
      duo: true,
      seed: k * 31 + from,
      think: 0.5,
      chaos: k % 2,
      leaves: 1 + k * 1.3,
      back: k % 3 ? 1e9 : 20 + k * 1.3,
    });
    n++;
    if (!q.done) {
      bad++;
      if (bad < 4) console.log('  stuck', k, q.stage, JSON.stringify(q.now).slice(0, 260));
    }
  }
  ok(`${n} lessons where a partner leaves part way, ${bad} stuck`, !bad);
}
process.exit(f ? 1 : 0);
