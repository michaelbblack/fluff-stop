// How much does each gift matter? node tools/cats.mjs [days] [garden|all] [who,who]
// Two bots who know the garden's plan, one of them with a gift and the other without, against the same pair without any.
// Kiko needs a hand, because bots neither bump nor leap: 'near' bumps when the two happen to be close, 'often' walks over
// every time his hips are ready, and a crossing by the bridge counts as a leap.
import { createBot } from '../src/bot.js';
import { LEVEL as L, SPAS, setLevel } from '../src/level.js';
import { createSim, dropIns, step, GIFT, TRAITS, clearLine } from '../src/sim.js';
const [days = 24, where = 'all', only] = process.argv.slice(2),
  home = {},
  W = { dist: 2.2, dash: 1 },
  ROLES = [
    ['host', 'fluffer'],
    ['runner', 'herbalist'],
    ['fluffer', 'host'],
    ['herbalist', 'runner'],
  ];
/** Turns one of them towards the other for a hip bump. */
function bump(S, I, how) {
  const k = S.players.findIndex(p => p.trait === 'kiko'),
    p = S.players[k],
    o = S.players[1 - k];
  if (!p || p.rest > 0 || p.work || p.dip || o.dip || p.leap || o.leap) return;
  const dx = o.x - p.x,
    dz = o.z - p.z,
    d = Math.hypot(dx, dz);
  if (d > (how === 'often' ? 6 : 2.2) || !clearLine(p.x, p.z, o.x, o.z)) return;
  I[k] = { mx: dx / d, mz: dz / d, b: d < 2 && p.dashCd <= 0 && S.tick % 2 === 0 };
}
function day(traits, k, how) {
  const S = createSim({ roles: ROLES[k % 4], traits, book: dropIns(100 + k * 7) }),
    bots = [0, 1].map(i => createBot(i, { think: 0.5, w: W, plan: home[L.plan]?.(i) }));
  let side = null;
  while (!S.over) {
    const I = bots.map(b => ({ ...b(S) }));
    if (how) {
      bump(S, I, how);
      const p = S.players.find(q => q.trait === 'kiko'),
        now = L.streams.map(s => p.x > s.x).join();
      if (side !== null && now !== side) p.buff = Math.max(p.buff, GIFT.zoom);
      side = now;
    }
    step(S, I);
    S.events.length = 0;
  }
  const g = S.players.find(q => q.trait)?.gift;
  return [S.score, g?.hips || 0];
}
const rows = [
  ...Object.keys(TRAITS)
    .filter(t => t !== 'kiko')
    .map(t => [t, t, null]),
  ['kiko, alone', 'kiko', null],
  ['kiko, near', 'kiko', 'near'],
  ['kiko, often', 'kiko', 'often'],
].filter(r => !only || only.split(',').some(w => r[0].startsWith(w)));
for (const g of where === 'all' ? SPAS : [where]) {
  setLevel(g);
  home[L.plan] ??= (await import(`./players/${L.plan}.mjs`)).default.home;
  const base = Array.from({ length: +days }, (_, k) => day([], k)[0]),
    mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  console.log(`${g}: ${mean(base).toFixed(0)} without gifts`);
  for (const [name, t, how] of rows) {
    const r = Array.from({ length: +days }, (_, k) => day(k % 2 ? [null, t] : [t, null], k, how)),
      d = r.map((q, k) => q[0] - base[k]),
      m = mean(d),
      se = Math.sqrt(mean(d.map(v => (v - m) ** 2)) / (d.length - 1)),
      pc = v => ((100 * v) / mean(base)).toFixed(1);
    console.log(
      `  ${name.padEnd(12)} ${m >= 0 ? '+' : ''}${pc(m)}% ± ${pc(se)}${how ? `  ${mean(r.map(q => q[1])).toFixed(1)} bumps a day` : ''}`,
    );
  }
}
