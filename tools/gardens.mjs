// every garden: each station can be reached and used, bots can run a full day without anyone getting stuck or wet, and the numbers behind the star goals
import { LEVEL as L, SPAS, setLevel } from '../src/level.js';
import { createSim, step, findPath, dropIns, regulars, inStream } from '../src/sim.js';
import { createBot } from '../src/bot.js';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
const R = ['host', 'herbalist', 'fluffer', 'runner'];
const N = { mx: 0, mz: 0 };
const only = process.argv[2];
for (const id of SPAS) {
  if (only && only !== id) continue;
  setLevel(id);
  console.log('\n' + L.name);
  // reach: a walker visits every station and must see the right thing to press
  const goals = [
    ...L.herbs.map(q => [q, 0.85, 'takeHerb']),
    ...L.flowers.map(q => [q, -0.85, 'takeFlower']),
    ...L.pegs.map(q => [q, 0.85, 'takePeg']),
    ...L.mortars.map(q => [q, -0.85, 'putMortar', { kind: 'herb', type: 'mint' }]),
    ...L.benches.map(q => [q, -0.85, 'putBench', { kind: 'flower', type: 'peony' }]),
    ...L.tables.map(q => [q, 0.85, 'putTable', { kind: 'herb', type: 'mint' }]),
  ];
  let bad = [];
  for (const [q, dz, act, item] of goals) {
    const S = createSim();
    S.arriveIn = 1e9;
    const p = S.players[0];
    if (item) p.item = item;
    const b = walker(p, q.x, q.z + dz);
    let n = 0;
    while (!b(S) && n++ < 900);
    for (let k = 0; k < 12; k++) step(S, [{ mx: 0, mz: -Math.sign(dz) * 0.3 }, N]);
    if (p.target?.act !== act || p.dip)
      bad.push(`${act}@${q.x},${q.z}: ${p.target?.act} at ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
  }
  ok(`${goals.length} stations within reach ${bad.join(' | ')}`, !bad.length);
  const spots = [...L.cushions, ...L.mats, ...L.photo.spots, ...L.pools.map(p => p.door)];
  ok(
    "guests' places are on dry land",
    spots.every(q => L.water === 'ice' || !inStream(q.x, q.z, 0.2)),
  );
  let score = [],
    stuck = 0,
    wet = 0,
    n = 0,
    served = 0,
    drop = [];
  const t0 = Date.now();
  for (const a of R)
    for (const b of R) {
      const r = day([a, b], regulars());
      score.push([r.S.score, a + '+' + b]);
      stuck += r.slow;
      wet += r.S.dips;
      served += r.S.served.length;
      n++;
    }
  for (let s = 1; s < 9; s++) {
    const r = day(['host', 'herbalist'], dropIns(s));
    drop.push(r.S.score);
    stuck += r.slow;
  }
  score.sort((a, b) => b[0] - a[0]);
  ok(`nobody gets stuck (${stuck})`, stuck === 0);
  ok(`bots stay dry (${wet})`, wet === 0);
  console.log(
    `  bots ${score[score.length - 1][0]}..${score[0][0]} best ${score[0][1]}, median ${score[8][0]}, ${(served / n).toFixed(1)} guests; drop-ins ${Math.min(...drop)}..${Math.max(...drop)}; ${((Date.now() - t0) / 24).toFixed(0)} ms a day`,
  );
}
function walker(p, x, z) {
  let path = null;
  return S => {
    path ||= findPath(p.x, p.z, x, z);
    while (path.length && Math.hypot(path[0].x - p.x, path[0].z - p.z) < 0.25) path.shift();
    const q = path[0] || { x, z },
      d = Math.hypot(q.x - p.x, q.z - p.z);
    if (Math.hypot(x - p.x, z - p.z) < 0.2) return true;
    step(S, [{ mx: (q.x - p.x) / d, mz: (q.z - p.z) / d }, N]);
    return false;
  };
}
function day(roles, book) {
  const S = createSim({ roles, book }),
    b = [createBot(0), createBot(1)],
    still = new Map();
  let slow = 0;
  while (!S.over) {
    step(S, [b[0](S), b[1](S)]);
    S.events.length = 0;
    if (S.tick % 30) continue;
    for (const g of S.guests)
      if (['toMat', 'toSpot', 'leave', 'arrive', 'in'].includes(g.state)) {
        const q = still.get(g.id);
        if (!q || q.s !== g.state) still.set(g.id, { s: g.state, t: S.time });
        else if (S.time - q.t > 16) {
          slow++;
          if (process.env.V) console.log(g.state, g.x.toFixed(1), g.z.toFixed(1), S.time.toFixed(0));
          q.t = S.time;
        }
      } else still.delete(g.id); // whoever sits down a second time starts afresh
  }
  return { S, slow };
}
process.exit(f ? 1 : 0);
