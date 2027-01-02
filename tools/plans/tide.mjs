// Starfish Bay: the tide. node tools/plans/tide.mjs
import { createBot, HELPER } from '../../src/bot.js';
import { LEVEL as L, setLevel } from '../../src/level.js';
import { planHere } from '../../src/plans/index.js';
import { DEPTH, HIGH, LIKES, LOW, RIGHT, deepAt, nextAt, rowZ, topsOf } from '../../src/plans/tide/plan.js';
import { admit, createSim, dropIns, regulars, step } from '../../src/sim.js';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
setLevel('beach');
const P = planHere();
/** A beach with nobody on it but the two players, at second t. tops: how far the waves come. */
const day = (t, tops = [2, 4, 1, 3, 2]) => {
  const S = createSim({ dayLength: 240 });
  step(S, [{}, {}]);
  S.guests.length = 0;
  S.arriveIn = 1e9;
  S.time = t;
  S.tide.tops = tops;
  step(S, [{}, {}]);
  return S;
};
const run = (S, secs, a = {}, b = {}, see = () => {}) => {
  for (let i = 0; i < secs * 60; i++) {
    step(S, [typeof a === 'function' ? a(S) : a, typeof b === 'function' ? b(S) : b]);
    S.events.forEach(see);
    S.events.length = 0;
  }
};
const spot = (r, n = 0) => L.sand.spots.map((q, i) => ({ ...q, i, z: rowZ(q.r) })).filter(q => q.r === r)[n];
const behind = (S, who, q) => {
  const g = admit(S, [who, 0, 'Pip', null, null], { x: q.x + 0.6, z: q.z - 1.2, state: 'follow', leader: 0 });
  Object.assign(S.players[0], { x: q.x, z: q.z - 0.7, vx: 0, vz: 0, heading: 0 });
  return g;
};
{
  const all = [regulars(), ...Array.from({ length: 40 }, (_, k) => dropIns(3000 + k * 13))].map(topsOf);
  ok(
    'five waves a day, and never two in a row with something for everybody',
    all.every(t => t.length === HIGH.length && t.every((q, i) => !i || q > 2 || t[i - 1] > 2)),
  );
  ok('not every day has the same tides', new Set(all.map(String)).size > 2);
  ok('the regulars find the same tides every time', String(topsOf(regulars())) === String(topsOf(regulars())));
}
for (const top of [1, 2, 3, 4]) {
  const S = day(20, [top, 1, 1, 1, 1]);
  let up = LOW;
  run(S, 32, {}, {}, () => 0);
  for (const t of [HIGH[0] + 1]) {
    const T = day(t, [top, 1, 1, 1, 1]);
    up = T.tide.sea;
    ok(
      `a wave to row ${top}: ${[1, 2, 3, 4].map(r => deepAt(T, rowZ(r)).toFixed(1)).join(', ')} deep`,
      [1, 2, 3, 4].every(r =>
        r < top ? deepAt(T, rowZ(r)) === 0 : Math.abs(deepAt(T, rowZ(r)) - (r - top + 1)) < 0.35,
      ),
    );
  }
  ok('and the dry rows stay dry', up < rowZ(top) && (top === 1 || up > rowZ(top - 1)));
}
{
  const S = day(5),
    q = spot(2);
  Object.assign(S.players[0], { x: q.x, z: q.z - 0.7, heading: 0 });
  run(S, 0.1);
  ok(
    `the button says how deep it will be: ${S.players[0].target?.label}`,
    S.players[0].target?.label === 'Dig: toes deep',
  );
  let took = 0;
  run(S, 8, S => (S.tide.dug[q.i] < 1 ? ((took += 1 / 60), { a: true }) : {}));
  ok(`a hollow takes ${took.toFixed(1)} s`, S.tide.dug[q.i] === 1 && took > 3 && took < 7);
}
for (const [who, r] of [
  ['bunny', 2],
  ['panda', 3],
  ['sheep', 3],
  ['duck', 4],
  ['capybara', 4],
]) {
  const S = day(20),
    q = spot(r);
  S.tide.dug[q.i] = 1;
  const g = behind(S, who, q);
  run(S, 0.2);
  const label = S.players[0].target?.label;
  step(S, [{ a: true }, {}]);
  const told = [];
  run(S, 36, {}, {}, e => e.type === 'wave' && told.push(e));
  ok(
    `${who} on row ${r}, "${label}": ${DEPTH[g.bath]}, washed by the sea alone, and no heart lost`,
    told.length === 1 && g.right && g.soaked && g.bath === LIKES[who] && g.hearts === 3 && g.state === 'plot',
  );
  ok('the wave has smoothed the sand', S.tide.dug[q.i] === 0);
  ok(`and it pays ${P.bonus(S, g).right} more`, P.bonus(S, g).right === RIGHT);
}
{
  const S = day(20, [1, 4, 1, 3, 2]),
    q = spot(4);
  S.tide.dug[q.i] = 1;
  const g = behind(S, 'bunny', q);
  run(S, 0.2);
  ok(`too deep says so: ${S.players[0].target?.label}`, S.players[0].target?.label === 'Swim ring');
  step(S, [{ a: true }, {}]);
  run(S, 36);
  ok(
    'a bunny out of its depth bobs where it is, and is as happy as before',
    g.soaked && !g.right && g.hearts === 3 && Math.abs(g.x - q.x) < 0.3,
  );
}
{
  const S = day(20),
    q = spot(1);
  S.tide.dug[q.i] = 1;
  ok('no water comes this far for a while: the next wave that does is found', nextAt(S, 1)?.k === 2);
  const g = behind(S, 'bunny', q);
  run(S, 0.2);
  step(S, [{ a: true }, {}]);
  run(S, 3);
  ok('whoever sits in the sand can be fetched again', g.state === 'plot' && g.free);
}
{
  const S = day(HIGH[0]);
  Object.assign(S.players[0], { x: 0, z: 3.6 });
  run(S, 2, { my: 0, mx: 1 });
  ok('people wade through the sea as they like', S.players[0].x > 2);
}
for (const who of ['bunny', 'duck', 'sheep', 'capybara', 'panda'])
  ok(
    `${who}: the card says what they like: ${P.want({}, { species: who })[1]}`,
    /deep/.test(P.want({}, { species: who })[1]),
  );
for (const [name, set] of Object.entries(HELPER)) {
  const S = createSim({ roles: ['host', 'fluffer'] }),
    bots = [createBot(0, set), createBot(1, set)];
  run(S, S.dayLength + 1, bots[0], bots[1]);
  const n = S.served.filter(g => g.parts.right).length;
  ok(
    `two ${name} helpers alone: ${S.score}, ${n} of ${S.served.length} at the right depth`,
    n >= S.served.length * 0.6 && S.served.length >= 6,
  );
  if (name === 'easy') {
    ok(`the results say it: ${P.results(S)[0].join(', ')}`, P.results(S)[0][1] === `${n} of ${S.served.length}`);
    ok(
      'and the best pictures get a badge',
      S.photos.some(q => P.album(q) === 'tide'),
    );
  }
}
process.exit(f ? 1 : 0);
