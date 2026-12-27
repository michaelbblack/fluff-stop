// Sunset Rooftop: golden light. node tools/plans/sunlight.mjs
import { createBot, HELPER } from '../../src/bot.js';
import { createHints } from '../../src/hint.js';
import { createLesson } from '../../src/lessons.js';
import { LEVEL as L, setLevel } from '../../src/level.js';
import { planHere } from '../../src/plans/index.js';
import { COMING, GOING, LIGHT, goldNow, lit, strip } from '../../src/plans/sunlight/plan.js';
import { admit, createSim, needOf, pose, RULES, step } from '../../src/sim.js';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
setLevel('rooftop');
const P = planHere(),
  WHO = ['sheep', 'panda', 'bunny'],
  [[A, B]] = LIGHT;
/** A quiet day at second t, with n friends posing, nobody else about and both players out of the way. */
const day = (n, t, o = {}) => {
  const S = createSim({ ...o });
  step(S, [{}, {}]);
  S.guests.length = 0;
  S.arriveIn = 1e9;
  for (let i = 0; i < n; i++) pose(S, i, [WHO[i], 0, 'N' + i, null, null]);
  S.time = t;
  return S;
};
const run = (S, secs, a = {}, b = {}) => {
  const seen = [];
  for (let i = 0; i < secs * 60 && !S.over; i++) {
    step(S, [a, b]);
    for (const e of S.events) if (e.type === 'light') seen.push(e.phase);
    S.events.length = 0;
  }
  return seen;
};
/** Player 0 stands at the camera and presses (or holds) at second t. */
const press = (t, hold = 0, n = 3) => {
  const S = day(n, t - 0.2),
    p = S.players[0];
  Object.assign(p, { x: L.photo.camera.x, z: L.photo.camera.z - 0.8, heading: 0 });
  run(S, 0.2);
  run(S, Math.max(hold, 1 / 60), { a: true });
  run(S, RULES.photo + 0.2);
  return S;
};
{
  ok('three spells of light, the last one until closing', LIGHT.length === 3 && LIGHT.at(-1)[1] === L.dayLength);
  const gold = press(A + 5),
    dull = press(A - 30, 1.2);
  ok(
    `a guest in the light is worth nearly four in the shade: ${gold.score / 3} and ${dull.score / 3}`,
    gold.score === 900,
  );
  ok('and out of it eighty', dull.score === 240 && !dull.photos[0].gold && gold.photos[0].gold);
}
{
  ok('a tap in the light takes the picture', press(A + 1).photos[0]?.gold);
  ok('a tap in the shade does not', !press(A - 30).photos.length);
  ok('pressed at the very end, flash after it: still gold', press(B - 0.1).photos[0]?.gold);
  ok('pressed just before, flash in the light: gold, and no question', press(A - RULES.photo + 0.2).photos[0]?.gold);
  ok('held through the question, flash in the light: gold too', press(A - RULES.photo - 0.8, 1.2).photos[0]?.gold);
  ok('a second too late is too late', !press(B + 1, 1.2).photos[0]?.gold);
}
{
  const ask = t => P.early(day(2, t), null, { act: 'shutter' });
  ok(`while it is on its way: ${ask(A - 10)}`, /coming/.test(ask(A - 10)));
  ok(`long before: ${ask(B + 5)}`, /No sun/.test(ask(B + 5)));
  ok('in the light and in the last seconds of the day it does not ask', !ask(A + 1) && !ask(L.dayLength - 1));
}
{
  // what you see is what you get: the strip lies over every place exactly while pictures are gold
  let wrong = 0;
  for (let t = 0; t <= L.dayLength; t += 0.25) {
    const S = day(0, t),
      q = strip(S),
      over = q.k === 1 && L.photo.spots.every(s => Math.abs(s.x - q.x) < 2.2);
    if (lit(S) && !(over && q.on)) wrong++;
    if (!goldNow(S) && !LIGHT.some(([, b]) => t > b && t < b + GOING) && over) wrong++;
  }
  ok('the strip is on the arch when, and only when, it counts', !wrong);
  const S = day(0, A - COMING - 1);
  ok('nothing to see long before', strip(S).k === 0);
  S.time = A - COMING / 2;
  ok('and half way there ten seconds before', strip(S).k === 1 && strip(S).x > -6 && strip(S).x < 1);
  const T = day(3, A - COMING - 1);
  ok('everybody hears of it in time', run(T, 50).join() === 'coming,here,ending,away');
  T.time = LIGHT[2][0] - 1;
  ok('the last light stays', run(T, 60).join() === 'coming,here');
}
{
  const S = day(0, 0, { dayLength: 1e6 });
  S.time = 240 + A + 1;
  ok('on a day without closing time the sun comes back', lit(S) && !P.dial(S).length && P.dial(day(0, 0)).length === 3);
}
{
  // dryers wait for as long as it takes
  const S = createSim({ roles: ['host', 'host'] });
  while (S.time < 12) step(S, [{}, {}]);
  const g = S.guests[0];
  Object.assign(g, { state: 'mat', spot: 0, soaked: true, fluff: 1, dryP: 1, wet: 0, cushion: -1 });
  S.mats[0] = g.id;
  run(S, 100);
  ok('nobody goes poof or loses a heart on a dryer', !g.poof && g.hearts === 3 && g.state === 'mat');
}
for (const [name, set] of Object.entries(HELPER)) {
  const S = day(3, B + 2, { roles: ['host', 'host'] }),
    b = createBot(1, set),
    till = t => {
      while (S.time < t) step(S, [{}, b(S)]);
    };
  till(LIGHT[1][0] - RULES.photo - 0.1);
  ok(`a ${name} helper leaves the camera alone in the shade`, S.photo.t === null && !S.photos.length);
  till(LIGHT[1][0] + 13);
  ok(`a ${name} helper takes the picture in the light`, S.photos[0]?.gold);
}
for (const [name, set] of Object.entries(HELPER)) {
  // you have a third friend in tow and never bring them: the picture must not wait until the light has gone
  const S = day(2, LIGHT[1][0] - 1, { roles: ['host', 'host'] }),
    b = createBot(1, set),
    seat = { x: -6, z: 3, state: 'follow', leader: 0, soaked: true, fluff: 1, dryP: 1 };
  Object.assign(S.players[0], { x: -6, z: 2 });
  admit(S, ['bunny', 0, 'Dawdler', null, null], seat);
  while (S.time < LIGHT[1][1] + RULES.photo && !S.photos.length) step(S, [{}, b(S)]);
  ok(`the ${name} helper does not wait for a dawdler until it is dark`, S.photos[0]?.gold && S.photos[0].n === 2);
}
{
  // in the lesson: somebody presses while Mochi is still on the way to a place. There must be a place again next time
  const C = createLesson({ tricks: ['sunlight'], roles: ['host', 'host'], people: [0, 1] }),
    T = C.S,
    on = secs => {
      for (let i = 0; i < secs * 60; i++) {
        C.before?.();
        step(T, [{}, {}]);
        C.after(T.events);
        T.events.length = 0;
      }
    };
  on(0.1);
  const g = T.guests.find(g => g.name === 'Mochi');
  T.mats.fill(null);
  Object.assign(g, { state: 'toSpot', spot: 2, x: 4, z: 3 });
  T.photo.spots[2] = g.id;
  Object.assign(T.photo, { t: 0.05, by: 1 });
  on(3);
  ok(
    'a picture taken too early in the lesson leaves room for Mochi',
    T.photos.length === 1 && T.photo.spots[2] === null,
  );
}
{
  const h = createHints(),
    S = day(3, A - 10);
  h.ask(0);
  const tip = h.update(S, 1 / 60, [true, false], false)[0];
  ok(`the hint says what everybody is waiting for: ${tip?.text}`, /sun/.test(tip?.text));
}
{
  // two helpers left to themselves for a whole day
  const S = createSim({}),
    bots = [createBot(0, HELPER.easy), createBot(1, HELPER.easy)];
  while (!S.over) step(S, [bots[0](S), bots[1](S)]);
  ok(
    `two easy helpers alone: ${S.score}, pictures of ${S.photos.map(p => p.n).join(' ')}`,
    S.photos.length >= 4 && S.photos.every(p => p.gold) && S.guests.every(g => needOf(g)),
  );
}
process.exit(f ? 1 : 0);
