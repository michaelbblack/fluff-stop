// The computer helper beside people who are not bots: idle, slow, wandering, hoarding or button mashing. It must never stand about while there is work,
// and never press where the garden asks whether that is not too early.
// node tools/helper.mjs [garden] [days per kind] [verbose]
import { createSim, step, dropIns, TRAITS, ROLES, needOf } from '../src/sim.js';
import { createBot, HELPER } from '../src/bot.js';
import { createKeepup } from '../src/keepup.js';
import { SPAS, setLevel } from '../src/level.js';
const only = process.argv[2] !== 'all' && process.argv[2],
  N = +process.argv[3] || 8,
  V = process.argv[4];
let fail = 0;
const KINDS = { idle: 0, slow: 1, wander: 2, hoard: 3, mash: 4 };
function day(kind, seed) {
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  r();
  const T = Object.keys(TRAITS),
    R = Object.keys(ROLES);
  const S = createSim({
      roles: [R[(r() * 4) | 0], R[(r() * 4) | 0]],
      traits: [T[(r() * T.length) | 0], T[(r() * T.length) | 0]],
      ...(seed % 2 ? { book: dropIns(seed) } : {}),
    }),
    me = createBot(0),
    helper = createBot(1, HELPER[process.env.LEVEL || 'easy']),
    watch = createKeepup();
  let hold = 0,
    dir = [0, 0],
    still = 0,
    lx = 0,
    lz = 0,
    worst = 0,
    info = null,
    asked = 0,
    away = 0;
  while (!S.over) {
    const p = S.players[0],
      h = S.players[1];
    let I = {};
    const wild = () => {
      if (r() < 0.03) {
        const a = r() * 6.28;
        dir = r() < 0.25 ? [0, 0] : [Math.cos(a), Math.sin(a)];
      }
      return { mx: dir[0], mz: dir[1] };
    };
    if (kind === 'slow' || kind === 'hoard') {
      if (hold > 0 && !p.work) hold--;
      else if (kind === 'hoard' && p.item && r() < 0.7 && away <= 0) away = 600;
      else if (away > 0 && !p.work) {
        away--;
        I = wild();
      } else {
        I = me(S);
        if (I.a || I.x) hold = (2 * (0.5 + r()) * 60) | 0;
      }
    } else if (kind === 'wander') I = wild();
    else if (kind === 'mash') I = { ...wild(), a: r() < 0.06, x: r() < 0.03, b: r() < 0.02, y: r() < 0.01 };
    p.botGoal = null;
    const o = helper(S);
    step(S, [{ ...I }, { ...o }]);
    watch(S, 0);
    const did = S.events.some(e => e.p === 1);
    asked += S.events.some(e => e.type === 'ask' && e.p === 1); // the garden asked it: is that not too early?
    S.events.length = 0;
    if (h.work || did || S.tram?.shut /* everyone waits for the tram */ || Math.hypot(h.x - lx, h.z - lz) > 0.6) {
      still = 0;
      lx = h.x;
      lz = h.z;
    } else still += 1 / 60;
    if (still > worst) {
      worst = still;
      info = {
        t: S.time.toFixed(0),
        h: [
          h.x.toFixed(1),
          h.z.toFixed(1),
          h.item,
          h.target?.act,
          h.botGoal && [h.botGoal.acts?.[0], h.botGoal.x.toFixed(1), h.botGoal.z.toFixed(1)],
        ],
        o: [p.x.toFixed(1), p.z.toFixed(1), p.item, p.work?.kind, p.botGoal?.acts?.[0]],
        jobs: helper
          .jobs(S)
          .slice(0, 3)
          .map(j => [j[0], j[1].acts?.[0]].join(':')),
        g: S.guests.map(g => [g.species, g.state, needOf(g), g.scent, g.wantCrown, g.leader].join('/')),
        tables: S.tables.map(t => t && t.kind + ':' + t.type),
        mort: S.mortars.map(m => m.item + (m.done ? '!' : '')),
        bench: S.benches.map(m => m.item + (m.done ? '!' : '')),
        scent: S.pools.map(P => P.scent),
      };
    }
  }
  return { worst, info, asked, score: S.score };
}
for (const id of only ? only.split(',') : SPAS) {
  setLevel(id);
  for (const k in KINDS) {
    const a = [];
    for (let i = 1; i <= N; i++) a.push(day(k, i * 7919 + KINDS[k] * 101));
    const w = a.reduce((x, y) => (y.worst > x.worst ? y : x)),
      n = a.filter(q => q.worst > 8).length,
      asked = a.reduce((x, q) => x + q.asked, 0);
    if (n || asked) fail++;
    console.log(
      n || asked ? 'FAIL' : 'ok  ',
      id,
      k,
      `longest standstill ${w.worst.toFixed(0)}s, ${n}/${N} days over 8s, ${asked} early presses, score ${(a.reduce((x, y) => x + y.score, 0) / N) | 0}`,
    );
    if (n && V)
      for (const q of a.filter(q => q.worst > 8).slice(0, +V))
        console.log('   ', q.worst.toFixed(0) + 's', JSON.stringify(q.info));
  }
}
process.exit(fail ? 1 : 0);
