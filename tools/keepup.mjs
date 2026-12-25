// The helper that keeps in step: never less than easy-going, never fooled, and the same presses give the same day.
// node tools/keepup.mjs
import { createBot, HELPER } from '../src/bot.js';
import { KEEPUP, createKeepup } from '../src/keepup.js';
import { ORDER, SPAS, setLevel } from '../src/level.js';
import { DT, ROLES, TRAITS, createSim, dropIns, step } from '../src/sim.js';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
const R = Object.keys(ROLES),
  T = Object.keys(TRAITS);
function day(who, helper, seed, o = {}) {
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  r();
  const S = createSim({
      roles: [R[(r() * 4) | 0], R[(r() * 4) | 0]],
      traits: [T[(r() * T.length) | 0], T[(r() * T.length) | 0]],
      ...(seed % 2 && o.spa !== false ? { book: dropIns(seed) } : {}),
    }),
    watch = createKeepup(),
    seat = o.seat || 0,
    me = createBot(seat, { think: 0.4 });
  let bot = createBot(1 - seat, HELPER[helper]),
    dir = [0, 0],
    sum = 0,
    n = 0,
    steep = 0,
    out = 0;
  while (!S.over) {
    let I = {};
    if (who === 'mash') {
      if (r() < 0.03) {
        const a = r() * 6.28;
        dir = [Math.cos(a), Math.sin(a)];
      }
      I = { mx: dir[0], mz: dir[1], a: r() < 0.06, x: r() < 0.03, b: r() < 0.02, y: r() < 0.01 };
    } else if (who === 'keen') I = { ...me(S) };
    if (o.swap && S.time > 60 && o.swap !== helper) {
      const was = S.pace;
      bot = createBot(1 - seat, HELPER[(helper = o.swap)]);
      o.kept = was > 0.1 && S.pace === was;
    }
    const J = { ...bot(S) },
      was = S.pace || 0;
    step(S, seat ? [J, I] : [I, J]);
    watch(S, seat);
    S.events.length = 0;
    const d = (S.pace || 0) - was;
    steep = Math.max(steep, d / DT / KEEPUP.rise, -d / DT / KEEPUP.fall);
    if (!(S.pace >= 0 && S.pace <= 1) && !S.kind) out++;
    sum += S.pace || 0;
    n++;
  }
  return {
    score: S.score,
    pace: sum / n,
    steep,
    out,
    end: S.players.map(p => p.x.toFixed(9) + ',' + p.z.toFixed(9)).join(' '),
  };
}
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
ok('mishaps are left just as long as easy-going leaves them', HELPER.instep.grace === HELPER.easy.grace);
ok(
  'it starts exactly as easy-going',
  KEEPUP.think[0] === HELPER.easy.think &&
    KEEPUP.walk[0] === HELPER.easy.walk &&
    KEEPUP.think[1] > 0 &&
    KEEPUP.walk[1] <= 1,
);
const keen = [],
  mash = [];
let steep = 0,
  out = 0;
for (const id of SPAS) {
  setLevel(id);
  const a = day('idle', 'instep', 5),
    b = day('idle', 'easy', 5);
  ok(
    `${id}: beside somebody idle it is easy-going to the point`,
    a.score === b.score && a.end === b.end && a.pace === 0,
  );
  for (let k = 0; k < 4; k++) {
    const q = day('keen', 'instep', 31 + k * 7, { seat: k % 2 });
    keen.push(q.pace);
    steep = Math.max(steep, q.steep);
    out += q.out;
    if (k) continue;
    const again = day('keen', 'instep', 31);
    ok(
      `${id}: the same presses give the same day`,
      again.score === q.score && again.end === q.end && again.pace === q.pace,
    );
  }
  for (let k = 0; k < 3; k++) mash.push(day('mash', 'instep', 77 + k * 5).pace);
}
ok(`a keen player brings it up (average pace ${mean(keen).toFixed(2)})`, mean(keen) >= 0.45);
ok(`mashing buttons does not (${mean(mash).toFixed(2)})`, mean(mash) <= 0.1);
ok(`it glides and stays in range (steepest ${steep.toFixed(3)} of the limit)`, steep <= 1.0001 && !out);
setLevel('springs');
{
  const pace = events => {
    const S = createSim(),
      watch = createKeepup();
    step(S, [{}, {}]);
    S.events.length = 0;
    S.events.push(...events);
    for (let n = 0; n < 120; n++) {
      watch(S, 0);
      S.events.length = 0;
    }
    return S.pace;
  };
  const woke = Array.from({ length: 4 }, (_, g) => ({ type: 'woke', p: 0, g }));
  ok(
    'waking somebody is work, a high paw that wakes them is not',
    pace(woke) > 0 && pace([...woke, { type: 'hipaw', full: true }]) === 0,
  );
}
const o = { swap: 'instep' };
day('keen', 'easy', 31, o);
ok('switching to it in the middle of a day finds the right pace', o.kept);
for (const id of ORDER.filter(g => !SPAS.includes(g))) {
  setLevel(id);
  const a = day('keen', 'instep', 4, { spa: false }),
    b = day('keen', 'easy', 4, { spa: false });
  ok(`${id}: a day off is just easy-going`, a.score === b.score && a.end === b.end);
}
process.exit(f ? 1 : 0);
