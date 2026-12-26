// Willow Springs: a full house. node tools/plans/fullhouse.mjs
import { createBot, HELPER } from '../../src/bot.js';
import { createHints } from '../../src/hint.js';
import { LEVEL as L, setLevel } from '../../src/level.js';
import { planHere } from '../../src/plans/index.js';
import { createSim, needOf, pose, step } from '../../src/sim.js';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
setLevel('springs');
const P = planHere(),
  WHO = ['capybara', 'sheep', 'panda', 'bunny'];
/** A quiet day with n friends posing, nobody else about and both players out of the way. */
const day = (n, o = {}) => {
  const S = createSim({ dayLength: 1e5, ...o });
  step(S, [{}, {}]);
  S.guests.length = 0;
  S.arriveIn = 1e9;
  for (let i = 0; i < n; i++) pose(S, i, [WHO[i], 0, 'N' + i, null, null]);
  return S;
};
const run = (S, secs, a = {}, b = {}) => {
  for (let i = 0; i < secs * 60; i++) step(S, [a, b]);
};
const shoot = n => {
  const S = day(n);
  S.photo.t = 0.01;
  run(S, 0.1);
  return S;
};
{
  const pay = [1, 2, 3, 4].map(n => shoot(n).score / n);
  ok(`a guest with friends is worth more: ${pay.join(', ')}`, pay.join() === '100,120,150,250');
  ok(
    'every place is within reach of the photo and of the camera’s view',
    L.photo.spots.length === 4 && L.photo.spots.every(s => Math.abs(s.x - L.photo.arch.x) < 1.6),
  );
  ok('and the picture knows it is full', shoot(4).photos[0].full && !shoot(3).photos[0].full);
}
{
  const ask = (n, left = 100) => {
    const S = day(n);
    S.time = 10;
    S.dayLength = 10 + left;
    return P.early(S, S.players[0], { act: 'shutter' });
  };
  ok(
    'one, two or three: the camera asks',
    [1, 2, 3].every(n => / of four\. Take it now\?$/.test(ask(n))),
  );
  ok('all four, or the last seconds: it does not', ask(4) === null && ask(2, 7) === null);
}
{
  // friends look at the empty place, and stop when there is none
  const S = day(3),
    gap = L.photo.spots[3];
  ok(
    'everybody looks at the gap',
    S.guests.every(g => P.look(S, g) === gap),
  );
  ok(
    'nobody does once it is full',
    day(4).guests.every(g => P.look(day(4), g) === null),
  );
}
for (const [name, set] of Object.entries(HELPER)) {
  // the helper with an empty place: never at the camera. With four: straight there. At the very end: there too
  const S = day(3, { roles: ['host', 'host'] }),
    b = createBot(1, set);
  for (let i = 0; i < 60 * 20; i++) step(S, [{}, b(S)]);
  ok(`a ${name} helper leaves the camera alone while a place is empty`, S.photo.t === null && !S.photos.length);
  pose(S, 3, ['bunny', 0, 'Mochi', null, null]);
  for (let i = 0; i < 60 * 15 && !S.photos.length; i++) step(S, [{}, b(S)]);
  ok(`a ${name} helper takes a full picture`, S.photos[0]?.full);
  const E = day(2, { roles: ['host', 'host'] }),
    c = createBot(1, set);
  E.dayLength = E.time + 8;
  while (!E.over) step(E, [{}, c(E)]);
  ok(`a ${name} helper sees to the last picture of the day`, E.photos.length === 1);
}
{
  const S = day(3),
    h = createHints();
  h.ask(0);
  const tip = h.update(S, 1 / 60, [true, false], false)[0];
  ok(`the hint says what everybody is waiting for: ${tip?.text}`, /fourth/.test(tip?.text));
}
{
  // two helpers left to themselves for a whole day still fill the arch
  const S = createSim({}),
    bots = [createBot(0, HELPER.easy), createBot(1, HELPER.easy)];
  while (!S.over) step(S, [bots[0](S), bots[1](S)]);
  ok(
    `two easy helpers alone: ${S.score}, pictures of ${S.photos.map(p => p.n).join(' ')}`,
    S.photos.filter(p => p.full).length >= 2 && S.guests.every(g => needOf(g)),
  );
}
process.exit(f ? 1 : 0);
