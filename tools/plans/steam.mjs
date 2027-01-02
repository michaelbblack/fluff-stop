// Hotel Waterlily: steam rises. node tools/plans/steam.mjs
import { createBot, HELPER } from '../../src/bot.js';
import { LEVEL as L, floorAt, setLevel } from '../../src/level.js';
import { planHere } from '../../src/plans/index.js';
import { BLOOM, BUD, BUDS, NEEDS, PER, lastCall, over } from '../../src/plans/steam/plan.js';
import { admit, createSim, findPath, guestById, step } from '../../src/sim.js';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
setLevel('hotel');
const P = planHere();
const day = (o = {}) => {
  const S = createSim({ dayLength: 1e5, ...o });
  S.arriveIn = 1e9;
  step(S, [{}, {}]);
  S.guests.length = 0;
  S.mats.fill(null);
  return S;
};
const run = (S, secs, a = {}, b = {}, see = () => {}) => {
  for (let i = 0; i < secs * 60 && !S.over; i++) {
    step(S, [typeof a === 'function' ? a(S) : a, typeof b === 'function' ? b(S) : b]);
    S.events.forEach(see);
    S.events.length = 0;
  }
};
/** Somebody damp on place m, and somebody in bath i. */
const damp = (S, m, who) => {
  const q = L.mats[m],
    g = admit(S, [who, 0, 'D' + m, null, null], { x: q.x, z: q.z, state: 'mat', spot: m, soaked: true, wet: 1 });
  S.mats[m] = g.id;
  return g;
};
const bathe = (S, i, who) => {
  const q = L.pools[i].seats[0],
    g = admit(S, [who, 0, 'B' + i, 'mint', null], { x: q.x, z: q.z, state: 'soak', pool: i, spot: 0, wet: 1, sink: 1 });
  S.pools[i].seats[0] = g.id;
  return g;
};
/** Player 0 stands at bath i with mint fizz. */
const ready = (S, i) => {
  const d = L.pools[i].door;
  Object.assign(S.players[0], { x: d.x, z: d.z, heading: Math.PI, item: { kind: 'fizz', type: 'mint' } });
  run(S, 0.1);
  return S.players[0].target;
};
{
  ok(
    'every place on a sofa is right over its bath',
    L.pools.every((p, i) => [i, i + 3].every(m => over(m) === i && Math.abs(L.mats[m].x - p.x) < 0.7)),
  );
  ok(
    'the sofas are upstairs, the baths are not',
    L.mats.every(m => floorAt(m.x, m.z) === 1.5) && L.pools.every(p => floorAt(p.x, p.z) === 0),
  );
  ok('the picture is taken higher still', floorAt(L.photo.camera.x, L.photo.camera.z) === 2.1);
  const S = day();
  for (const [x, z] of [
    [-4.4, 2.4],
    [3, 3.4],
    [-8.2, 2],
  ])
    for (const q of [L.mats[0], L.mats[5], L.photo.camera]) {
      const path = findPath(x, z, q.x, q.z + 0.9, true);
      // no step anywhere on the way: only the stairs go up
      let jump = 0,
        a = [x, z];
      for (const b of path) {
        for (let k = 1; k <= 20; k++) {
          const u = [a[0] + ((b.x - a[0]) * (k - 1)) / 20, a[1] + ((b.z - a[1]) * (k - 1)) / 20],
            v = [a[0] + ((b.x - a[0]) * k) / 20, a[1] + ((b.z - a[1]) * k) / 20],
            l = Math.hypot(v[0] - u[0], v[1] - u[1]);
          jump = Math.max(jump, Math.abs(floorAt(...v) - floorAt(...u)) - l * 0.8);
        }
        a = [b.x, b.z];
      }
      ok(`from ${x}, ${z} up to ${q.x}, ${q.z} by the stairs (${jump.toFixed(2)})`, path.length && jump < 0.06);
    }
  void S;
}
for (const [bath, coats] of [
  ['bunny', ['panda']],
  ['duck', ['duck']],
  ['panda', ['bunny', 'panda']],
  ['capybara', ['sheep']],
  ['capybara', ['panda', 'capybara']],
]) {
  const S = day();
  const on = coats.map((w, k) => damp(S, 1 + k * 3, w));
  bathe(S, 1, bath);
  run(S, 8);
  ok(
    `${bath} under ${coats.join(' and ')}: nothing happens before the pour`,
    on.every(g => g.wet === 1 && !g.dryP),
  );
  const t = ready(S, 1);
  ok('and the pour asks nothing', t?.act === 'pour' && !t.held);
  const at = S.time,
    told = [];
  step(S, [{ a: true }, {}]);
  run(S, BUDS[bath] * BUD + 2.5, {}, {}, e => e.type === 'pressed' && told.push(e));
  ok(
    `dry in the time of their buds, every bud used (${(S.time - at).toFixed(0)} s)`,
    on.every(g => g.wet === 0) && told.at(-1)?.bloom && !S.steam.wasted,
  );
  const pts = on.reduce((a, g) => a + P.bonus(S, g).steam + P.bonus(S, g).bloom, 0);
  ok(`together they pay ${pts} more`, pts === BUDS[bath] * PER + BLOOM);
  ok(
    'nobody lost a heart',
    S.guests.every(g => g.hearts === 3),
  );
}
{
  const S = day(),
    g = damp(S, 1, 'sheep');
  bathe(S, 1, 'bunny');
  ready(S, 1);
  step(S, [{ a: true }, {}]);
  run(S, 14);
  ok('steam never leaves anybody half dry: too little does not start', g.wet === 1 && !g.dryP);
  ok(`and the day remembers ${S.steam.wasted} buds lost`, S.steam.wasted === 3);
}
{
  const S = day(),
    g = damp(S, 6, 'sheep'),
    h = damp(S, 0, 'duck');
  run(S, 25);
  ok('by the fire anybody gets dry, and on a sofa without steam nobody does', g.wet === 0 && h.wet === 1);
  ok('the fire pays nothing extra', P.bonus(S, g).steam === 0);
}
{
  const S = day();
  bathe(S, 2, 'duck');
  const g = admit(S, ['panda', 0, 'Wet', null, null], { x: 0, z: 2, state: 'follow', leader: 1, soaked: true, wet: 1 });
  Object.assign(S.players[1], { x: -2, z: 2.4 });
  const t = ready(S, 2);
  ok(
    `an empty sofa and somebody damp about: ${P.early(S, S.players[0], t)}`,
    /Nobody on the sofa/.test(P.early(S, S.players[0], t)),
  );
  g.wet = 0;
  ok('nobody damp: nothing to ask', P.early(S, S.players[0], t) === null);
}
{
  const S = day();
  damp(S, 1, 'panda');
  const g = admit(S, ['bunny', 0, 'New', 'mint', null], { state: 'follow', leader: 0 }),
    d = L.pools[1].door;
  Object.assign(S.players[0], { x: d.x, z: d.z, heading: Math.PI });
  Object.assign(g, { x: d.x + 0.6, z: d.z + 0.6 });
  run(S, 0.1);
  ok(
    `who fits is said at the bath: ${S.players[0].target?.label}`,
    S.players[0].target?.label === 'Hop in: all 3 buds!',
  );
  g.species = 'duck';
  run(S, 0.1);
  ok(`and who does not: ${S.players[0].target?.label}`, S.players[0].target?.label === 'Hop in: 3 of 5 buds');
}
{
  const S = day({ dayLength: 60 }),
    on = [0, 1, 2].map(m => damp(S, m, 'sheep'));
  S.time = 36;
  run(S, 12);
  ok('near closing the whole house is warm', lastCall(S) && on.every(g => g.wet === 0));
}
{
  const S = createSim({});
  run(S, 1);
  const g = guestById(S, S.mats[1]);
  ok(
    `somebody is on the sofa when the day begins: ${g?.name}, ${NEEDS[g?.species]} drops`,
    g?.state === 'mat' && g.wet === 1,
  );
  ok('a guest list of its own animals', S.guests.length >= 1);
}
for (const [name, set] of Object.entries(HELPER)) {
  const S = createSim({ roles: ['host', 'herbalist'] }),
    bots = [createBot(0, set), createBot(1, set)];
  run(S, S.dayLength + 1, bots[0], bots[1]);
  const n = S.served.filter(g => g.parts.steam).length;
  ok(
    `two ${name} helpers alone: ${S.score}, ${n} of ${S.served.length} dried in the steam`,
    n >= S.served.length * 0.5 && S.served.length >= 6,
  );
  if (name === 'easy') {
    ok(`the results say it: ${P.results(S)[0].join(', ')}`, P.results(S)[0][1] === `${n} of ${S.served.length}`);
    ok('lilies have bloomed', S.served.some(g => g.parts.bloom) && S.photos.some(q => P.album(q) === 'steam'));
  }
}
process.exit(f ? 1 : 0);
