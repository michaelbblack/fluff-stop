// Three who came together. node tools/plans/friends.mjs
import { HELPER, createBot } from '../../src/bot.js';
import { createHints } from '../../src/hint.js';
import { LEVEL as L, LEVELS, SPAS, setLevel } from '../../src/level.js';
import { guestBook, planHere } from '../../src/plans/index.js';
import {
  SIZE,
  askFriends,
  awaited,
  friendsHere,
  groupAt,
  isFriend,
  kept,
  slower,
  slowest,
  together,
  whyWait,
} from '../../src/sim/friends.js';
import { doA } from '../../src/sim/actions.js';
import { admit, asks, createSim, dropIns, followersOf, pose, regulars, resolveA, step } from '../../src/sim.js';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
const garden = setLevel,
  WITH = SPAS.filter(id => LEVELS[id].friends),
  run = (S, secs, a = {}, b = {}) => {
    for (let i = 0; i < secs * 60; i++) step(S, [a, b]);
  },
  WHO = ['capybara', 'panda', 'bunny'],
  DONE = { soaked: true, fluff: 1, dryP: 1 };
/** Nobody about but one group: posing under the arch, following the first player, or drying. strangers likewise. */
function day({ posing = 0, led = 0, mats = 0, strange = 0, ledStrange = 0, time = 100 } = {}) {
  const S = createSim();
  step(S, [{}, {}]);
  S.guests.length = 0;
  S.arriveIn = 1e9;
  S.time = time;
  S.friends[1] = { n: SIZE, t: time };
  let k = 0;
  const who = () => [WHO[k], 0, ['Gus', 'Fern', 'Pip'][k++], null, null],
    join = g => Object.assign(g, { friends: 1 });
  for (let i = 0; i < strange; i++) pose(S, i, ['duck', 0, 'D' + i, null, null]);
  for (let i = 0; i < posing; i++) join(pose(S, strange + i, who()));
  const p = S.players[0],
    A = L.photo.arch;
  Object.assign(p, { x: A.x, z: A.z + 1.6, heading: Math.PI });
  Object.assign(S.players[1], { x: -6, z: 0 });
  const lead = g => admit(S, g, { ...DONE, state: 'follow', leader: 0, order: k + 9, x: p.x, z: p.z + 0.4 });
  for (let i = 0; i < ledStrange; i++) lead(['sheep', 0, 'S' + i, null, null]);
  for (let i = 0; i < led; i++) join(lead(who()));
  for (let i = 0; i < mats; i++) {
    const g = join(admit(S, who(), { ...DONE, state: 'mat', spot: i, x: L.mats[i].x, z: L.mats[i].z }));
    S.mats[i] = g.id;
  }
  return S;
}
const at = S => S.photo.spots.map(id => S.guests.find(g => g.id === id)?.name || '-').join(' '),
  shutter = { act: 'shutter', kind: 'camera', i: 0 };
garden('lagoon');
{
  const S = day({ posing: 3 });
  S.photo.t = 0.01;
  step(S, [{}, {}]);
  const best = Math.max(...S.served.map(g => g.pts));
  ok(
    `all three in one picture: the best of them counts twice (+${S.photos[0].more.friends})`,
    S.photos[0].more.friends === best && S.score === S.served.reduce((a, g) => a + g.pts, best),
  );
}
{
  const S = day({ posing: 2, mats: 1 });
  ok(
    'while the third is nearly there the camera asks',
    asks(S, S.players[0], shutter) === 'Pip is nearly here. Take it now?',
  );
  ok('and with two of them', /^Two friends are/.test(asks(day({ posing: 1, mats: 2 }), S.players[0], shutter)));
  const far = day({ posing: 2, mats: 1 });
  Object.assign(far.guests.at(-1), { soaked: false, wet: 1, dryP: 0, state: 'wait' });
  ok('but not while the third is still on a cushion', asks(far, far.players[0], shutter) === null && kept(far) === 1);
  const long = day({ posing: 2, mats: 1 });
  long.guests[0].t = 46;
  ok('nor for ever', asks(long, long.players[0], shutter) === null && kept(long) === 0);
  S.photo.t = 0.01;
  step(S, [{}, {}]);
  const g = S.guests.find(g => g.name === 'Pip');
  ok(
    'anybody may press anyway: they earn what anybody earns, and the third is a guest like any other',
    !S.photos[0].more.friends && S.served.length === 2 && !isFriend(S, g) && together(S, 1) === null && g.hearts === 3,
  );
  ok('in the last seconds nobody asks', asks(day({ posing: 2, mats: 1, time: 233 }), S.players[0], shutter) === null);
  ok('nor when there is no place left for the third', !awaited(day({ strange: 1, posing: 2, mats: 1 })).length);
}
{
  const S = day({ posing: 1, mats: 2, ledStrange: 1 }),
    p = S.players[0];
  step(S, [{}, {}]);
  const t = resolveA(S, p);
  ok(
    `somebody else in a friend’s place is a question: ${t?.ask}`,
    t?.act === 'spot' && /place\. Pose here instead\?$/.test(t.ask),
  );
  run(S, 0.5, { a: true });
  run(S, 0.2);
  ok(
    'a tap leaves the places alone',
    at(S)
      .split(' ')
      .filter(q => q !== '-').length === 1,
  );
  run(S, 1.2, { a: true });
  ok(
    'holding for a second takes one',
    S.guests.some(g => g.name === 'S0' && ['toSpot', 'spot'].includes(g.state)),
  );
}
{
  const S = day({ led: 1, mats: 2, ledStrange: 1 });
  step(S, [{}, {}]);
  step(S, [{ a: true }, {}]);
  ok(
    'friends step up first, and a single who came along does not take their place',
    S.guests.find(g => g.name === 'Gus').state === 'toSpot' && S.guests.find(g => g.name === 'S0').state === 'follow',
  );
  Object.assign(S.players[0], { x: L.mats[2].x, z: L.mats[2].z + 0.6, heading: Math.PI, vx: 0, vz: 0 });
  step(S, [{}, {}]);
  ok('that single can sit down on a free mat again', resolveA(S, S.players[0])?.label === 'Rest here');
  step(S, [{ a: true }, {}]);
  ok('and does', !followersOf(S, 0).length);
}
{
  garden('neon');
  const S = day({ led: 1, mats: 0, ledStrange: 1 }),
    g = S.guests.find(g => g.name === 'S0');
  Object.assign(g, { state: 'mat', spot: 0, leader: -1 });
  S.mats[0] = g.id;
  S.players[0].x = L.mats[1].x;
  doA(S, S.players[0], { act: 'mat', kind: 'mat', i: 1, x: L.mats[1].x, z: L.mats[1].z });
  ok('whoever has a place under the arch does not sit down', S.guests.find(g => g.name === 'Gus').state === 'follow');
  const q = day({ strange: 3, ledStrange: 1 }),
    p = q.players[0],
    dry = q.guests.at(-1);
  doA(q, p, { act: 'mat', kind: 'mat', i: 1, x: L.mats[1].x, z: L.mats[1].z });
  run(q, 20);
  ok('a dryer is only a seat for somebody who is resting', dry.state === 'mat' && !dry.poof);
}
{
  garden('snow');
  const S = day({ posing: 2, mats: 1 });
  ok(`the hints know whom they are waiting for: ${whyWait(S)}`, /^Bring Pip/.test(whyWait(S)));
  const T = day();
  for (const [i, k] of WHO.entries())
    admit(T, [k, 0, k, null, null], { state: 'wait', cushion: i, ...L.cushions[i], friends: 1 });
  T.guests[1].wantCrown = 'peony'; // woven while they bathe: that makes nobody slower
  ok(
    'and whom to start with',
    T.guests
      .filter(g => slowest(T, g))
      .map(g => g.species)
      .join() === 'capybara',
  );
}
for (const id of WITH) {
  garden(id);
  const bad = [];
  for (const book of [regulars(), dropIns(5), dropIns(77)]) {
    const list = guestBook(book);
    friendsHere().at.forEach((a, k) => {
      const q = list.slice(a, a + SIZE);
      if (groupAt(a) !== k || new Set(q.map(g => g[0])).size < 3 || new Set(q.map(g => g[3])).size > 1) bad.push(a);
      if (planHere().pay.crown && q.filter(g => g[4]).length > 1) bad.push('crown' + a);
    });
    if (new Set(list.map(g => g[2])).size !== list.length) bad.push('names');
  }
  ok(`${L.name}: three different animals, one scent ${bad.join(' ')}`, !bad.length);
}
for (const id of WITH) {
  // a whole day: when they come, that there is one group at a time, and that the helper never answers a question by pressing
  garden(id);
  const F = friendsHere(),
    S = createSim(),
    bots = [createBot(0, { think: 0.5 }), createBot(1, HELPER.easy)],
    came = {};
  let most = 0,
    asked = 0;
  while (!S.over) {
    step(S, [bots[0](S), bots[1](S)]);
    for (const k in S.friends) came[k] ??= S.time;
    most = Math.max(most, Object.keys(S.friends).filter(k => together(S, +k)?.length > 1).length);
    asked += S.events.filter(e => e.type === 'ask' && e.p === 1).length;
    S.events.length = 0;
  }
  const t = Object.values(came);
  ok(
    `${L.name}: ${t.length > 1 ? 'groups' : 'one group'} at ${t.map(Math.round).join(' and ')} s, ${Object.values(S.friends).filter(q => q.done).length} in one picture`,
    t.length && t.every(q => q >= F.from && q <= F.until + 1) && most < 2 && !asked,
  );
}
for (const id of WITH) {
  // nobody dry is lifted off a mat only to be sent back to it, and the hints begin with the slow one, as the plan page does
  garden(id);
  let again = 0,
    quick = 0;
  for (const book of [regulars(), dropIns(4004), dropIns(4008)]) {
    const S = createSim({ book, roles: ['host', 'fluffer'], traits: ['bee', 'pj'] }),
      bots = [0, 1].map(i => createBot(i, { think: 0.5 })),
      hints = createHints(),
      was = {},
      ups = {};
    while (!S.over) {
      step(
        S,
        bots.map(b => b(S)),
      );
      S.events.length = 0;
      hints.ask(0);
      const name = /^Invite (\S+) in/.exec(hints.update(S, 1 / 60, [true, false], false)[0]?.text)?.[1],
        g = name && S.guests.find(g => g.name === name && slower(S, g));
      if (g && slower(S, g).state === 'arrive') quick++;
      for (const g of S.guests) {
        if (was[g.id] === 'mat' && g.state === 'follow' && g.wet === 0) ups[g.id] = (ups[g.id] || 0) + 1;
        was[g.id] = g.state;
      }
    }
    again = Math.max(again, ...Object.values(ups));
  }
  ok(
    `${L.name}: a dry guest is lifted ${again} times at most, the slow one comes first in the hints`,
    again < 4 && !quick,
  );
}
for (const id of WITH) {
  // somebody puts the pad down after a minute and a half, perhaps with a friend behind them: the helper must get to the camera again
  garden(id);
  let worst = 0;
  for (let k = 0; k < 6; k++) {
    const S = createSim({ book: dropIns(71000 + k * 13) }),
      me = createBot(0, { think: 0.5 }),
      helper = createBot(1, HELPER.easy);
    let held = 0;
    while (!S.over) {
      const mine = S.time < 90 ? me(S) : {};
      if (S.time >= 90) S.players[0].botGoal = null;
      step(S, [mine, helper(S)]);
      S.events.length = 0;
      const asked =
        S.time > 90 &&
        S.photo.t === null &&
        !planHere().early?.(S, S.players[1], shutter) &&
        askFriends(S, shutter, []);
      held = asked ? held + 1 / 60 : 0;
      worst = Math.max(worst, held);
    }
  }
  ok(`${L.name}: with one of you gone the camera is held for ${worst.toFixed(0)} s at most`, worst < 46);
}
process.exit(f ? 1 : 0);
