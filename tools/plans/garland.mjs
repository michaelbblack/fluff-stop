// Maple Hollow: dress the arch, then open the fair. node tools/plans/garland.mjs
import { createBot, HELPER } from '../../src/bot.js';
import { createHints } from '../../src/hint.js';
import { LEVEL as L, setLevel } from '../../src/level.js';
import { planHere } from '../../src/plans/index.js';
import { HOOKS, OPENS, WORTH, legs } from '../../src/plans/garland/plan.js';
import { reviewDay } from '../../src/review.js';
import { createSim, findPath, pose, step } from '../../src/sim.js';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
setLevel('maple');
const P = planHere(),
  A = L.photo.arch,
  FRONT = { x: A.x, z: A.z + 1.6 },
  WHO = ['capybara', 'sheep', 'panda', 'bunny'];
/** A day with n guests posing and nobody else about. The gate stays shut, but the clock of the fair runs. */
const day = (n = 0, o = {}) => {
  const S = createSim({ dayLength: 240, ...o });
  step(S, [{}, {}]);
  S.guests.length = 0;
  S.arriveIn = 9e5;
  for (let i = 0; i < n; i++) pose(S, i, [WHO[i], 0, 'N' + i, null, null]);
  return S;
};
const run = (S, secs, a = {}, b = {}) => {
  const out = [];
  for (let i = 0; i < Math.round(secs * 60); i++) {
    step(S, [a, b]);
    out.push(...S.events);
    S.events.length = 0;
  }
  return out;
};
const put = (S, i, q) => Object.assign(S.players[i], { x: q.x, z: q.z, vx: 0, vz: 0 });
/** Garlands straight onto the arch, by the same press a player makes. */
const dress = (S, n, leg = k => k % 2) => {
  const p = S.players[0],
    out = [];
  for (let k = 0; k < n; k++) {
    const q = legs()[leg(k)];
    p.item = { kind: 'crown', type: ['peony', 'daisy', 'poppy'][k % 3], age: 0 };
    P.act(S, p, { act: 'hang', i: leg(k), ...q });
    out.push(S.events.at(-1));
  }
  return out;
};
const open = S => {
  put(S, 0, { x: FRONT.x - 0.4, z: FRONT.z });
  put(S, 1, { x: FRONT.x + 0.4, z: FRONT.z });
  return [...run(S, 0.05, { y: 1 }), ...run(S, 0.05), ...run(S, 0.1, {}, { y: 1 })];
};
{
  // what a row is worth
  const pay = [0, 3, 6, 9, 12, 8].map(n => {
    const S = day(1);
    dress(S, n);
    open(S);
    put(S, 0, { x: -5, z: 1.5 }); // out of the picture: that pays too
    put(S, 1, { x: -6, z: 2.5 });
    S.photo.t = 0.01;
    run(S, 0.1);
    return S.score - 100;
  });
  ok(
    `a guest pays by full rows, a half row counts for nothing: ${pay.join(', ')}`,
    pay.join() === [...WORTH, 80].join(),
  );
}
{
  const S = day(),
    e = dress(S, 4, () => 0);
  ok('the left leg fills its own side first, then the top, then the far side', e.map(q => q.slot).join() === '0,1,2,3');
  const T = day(),
    r = dress(T, 3, () => 1);
  ok('the right leg the other way round', r.map(q => q.slot).join() === '2,1,0' && r[2].full && r[2].rows === 1);
  dress(T, 20);
  ok('twelve garlands and no more', T.garland.n === HOOKS && T.garland.hung.every(Boolean));
}
// both legs within reach of anybody on foot while three guests are posing, from either side of the garden
for (const from of [
  { x: L.benches[0].x, z: L.benches[0].z - 1 },
  { x: A.x, z: -1.6 },
])
  for (const leg of [0, 1]) {
    const S = day(3),
      p = S.players[0],
      q = legs()[leg];
    put(S, 0, { x: from.x, z: from.z + 0.1 });
    put(S, 1, { x: -6, z: 2 });
    p.item = { kind: 'crown', type: 'peony', age: 0 };
    let secs = 0,
      moved = 0;
    const was = S.guests.map(g => [g.x, g.z]);
    while (secs < 8 && !S.garland.n) {
      const way = findPath(p.x, p.z, q.x, q.z, true, 9),
        to = way.find(w => Math.hypot(w.x - p.x, w.z - p.z) > 0.3) || q,
        l = Math.hypot(to.x - p.x, to.z - p.z) || 1,
        there = p.target?.act === 'hang' && p.target.i === leg;
      run(S, 1 / 60, there ? { a: 1 } : { mx: (to.x - p.x) / l, mz: (to.z - p.z) / l });
      secs += 1 / 60;
    }
    S.guests.forEach((g, i) => (moved = Math.max(moved, Math.hypot(g.x - was[i][0], g.z - was[i][1]))));
    ok(
      `three posing: the ${leg ? 'right' : 'left'} leg from ${from.z > 3 ? 'a bench' : 'behind the arch'} in ${secs.toFixed(1)}s`,
      S.garland.n === 1 && moved < 0.6,
    );
  }
{
  const S = day(3);
  put(S, 0, L.photo.camera);
  S.players[0].z += 0.7;
  const e = [...run(S, 0.1, { a: 1 }), ...run(S, 0.3)];
  ok('the camera is covered before the opening', S.photo.t === null && !e.some(q => q.type === 'shutter'));
  dress(S, 9);
  put(S, 1, { x: FRONT.x, z: FRONT.z });
  run(S, 0.1);
  ok(`the button says what it opens with: ${P.paw(S, S.players[1])}`, /three rows/.test(P.paw(S, S.players[1])));
  ok('not from the other side of the garden', P.paw(S, { x: -5, z: 2 }) === null);
  const o = open(S);
  ok('a high paw opens the fair', S.garland.open && S.garland.rows === 3 && o.some(q => q.type === 'fair'));
  put(S, 0, { x: L.photo.camera.x, z: L.photo.camera.z + 0.7 });
  run(S, 0.8);
  run(S, 0.1, { a: 1 });
  ok('and then the camera works', S.photo.t !== null);
  S.players[0].item = { kind: 'crown', type: 'peony', age: 0 };
  P.act(S, S.players[0], { act: 'hang', i: 0, ...legs()[0] });
  ok('the hanging is over', S.garland.n === 9);
}
{
  const S = day();
  dress(S, 5);
  S.players[0].item = { kind: 'crown', type: 'peony', age: 0 };
  S.players[1].item = { kind: 'flower', type: 'daisy' };
  S.benches[0].item = 'poppy';
  S.tables[0] = { kind: 'crown', type: 'daisy', age: 0 };
  S.tables[1] = { kind: 'towel' };
  S.floor.push({ id: 99, item: { kind: 'flower', type: 'peony' }, x: 2, z: 3 });
  S.time = OPENS - 0.5;
  const e = run(S, 1).find(q => q.type === 'fair');
  ok(`it opens by itself at ${OPENS} seconds`, S.garland.open && e.by === 'itself' && S.garland.rows === 1);
  ok(
    'nobody is left holding a flower, and a towel stays where it is',
    e.spare.length === 5 &&
      S.players.every(p => !p.item) &&
      !S.benches[0].item &&
      !S.tables[0] &&
      S.tables[1] &&
      !S.floor.length,
  );
}
for (const [name, set] of Object.entries(HELPER)) {
  // a person who sees to nobody and holds no flower: this helper dresses the arch, and leaves the opening to people
  const S = day(1, { roles: ['host', 'host'] }),
    b = createBot(1, set);
  let at = 0;
  while (S.time < 130) {
    step(S, [{}, b(S)]);
    if (S.garland.n >= 3 && !at) at = S.time;
  }
  ok(`a ${name} helper weaves when you don’t: a row at ${at.toFixed(0)}s, ${S.garland.n} by 130s`, S.garland.n >= 6);
  ok(`and never opens the fair on its own`, !S.garland.open);
  put(S, 0, FRONT);
  for (let i = 0; i < 60 * 10 && !S.garland.open; i++) step(S, [{ y: i % 120 < 2 }, b(S)]);
  ok(`but comes to a raised paw`, S.garland.open && S.garland.byPaw === 'paw');
}
{
  // the last garland, still in somebody's paws at the opening
  const S = day();
  dress(S, 8);
  put(S, 0, { x: FRONT.x - 0.4, z: FRONT.z });
  put(S, 1, { x: FRONT.x + 0.4, z: FRONT.z });
  S.players[1].item = { kind: 'crown', type: 'daisy', age: 0 };
  const says = P.paw(S, S.players[0]),
    e = open(S);
  ok(
    `a garland in hand at the opening is hung first, as the button said: ${says}`,
    /three rows/.test(says) && S.garland.rows === 3 && !e.find(q => q.type === 'fair').spare.length,
  );
}
{
  // a paw up too early: a helper comes, but leaves time to think better of it
  const after = away => {
    const S = day(),
      b = createBot(1, HELPER.keen);
    dress(S, 3);
    put(S, 0, FRONT);
    put(S, 1, { x: FRONT.x - 3, z: FRONT.z });
    step(S, [{ y: 1 }, {}]);
    const t = S.time;
    while (!S.garland.open && S.time < t + 9) step(S, [away && S.time > t + 2.5 ? { mx: -1 } : {}, b(S)]);
    return S.garland.open ? S.time - t : 0;
  };
  ok(`a helper answers an early paw after ${after(false).toFixed(1)}s`, after(false) > 3.5);
  ok('walking away from the arch lowers it again', !after(true));
}
{
  // nobody beside it at all: guests must not sit there until the fair opens
  const S = createSim({ roles: ['host', 'host'] }),
    b = createBot(1, HELPER.easy);
  while (S.time < 135) step(S, [{}, b(S)]);
  const washed = S.guests.filter(g => g.soaked || g.state === 'soak').length;
  ok(
    `left alone, it looks after guests too: ${washed} by 135s, ${S.garland.n} garlands`,
    washed >= 2 && S.garland.n >= 6,
  );
}
{
  // the other way about: somebody who weaves all the time gets the guests seen to
  const S = createSim({ roles: ['host', 'host'] }),
    b = createBot(1, HELPER.easy);
  S.choice = 1;
  while (S.time < 75) {
    if (S.time > 5) S.players[0].item ||= { kind: 'flower', type: 'daisy' };
    step(S, [{}, b(S)]);
  }
  const washed = S.guests.filter(g => g.soaked).length;
  ok(`you weave, it washes: ${washed} washed at 75s, ${S.garland.by[1]} garlands of its own`, washed >= 3);
}
{
  const S = day(3),
    h = createHints(),
    ask = () => {
      h.ask(0);
      return h.update(S, 1 / 60, [true, false], false)[0]?.text;
    };
  put(S, 0, { x: L.flowers[0].x, z: L.flowers[0].z - 1 });
  ok(`a hint at the start: ${ask()}`, /flower/.test(ask()));
  S.players[0].item = { kind: 'crown', type: 'daisy', age: 0 };
  ok(`with a garland: ${ask()}`, /arch/.test(ask()));
  S.players[0].item = null;
  dress(S, 12);
  ok(`when the arch is full: ${ask()}`, /paw/.test(ask()));
}
{
  // the results page
  const S = createSim({}),
    bots = [createBot(0, HELPER.easy), createBot(1, HELPER.easy)];
  while (!S.over) step(S, [bots[0](S), bots[1](S)]);
  const [row, sum] = P.results(S),
    V = reviewDay(S, L);
  ok(
    `two easy helpers alone: ${S.score}. ${row.join(' ')}. ${sum.join(' ')}`,
    S.garland.rows >= 2 && S.served.length >= 6 && /^Opened with (two|three|four) rows$/.test(row[0]),
  );
  S.garland.rows = 1;
  console.log('    ', V.next, '|', reviewDay(S, L).next, reviewDay(S, L).missed);
  ok('the first advice after a day with one row is about rows', /more rows/.test(reviewDay(S, L).next));
}
process.exit(f ? 1 : 0);
