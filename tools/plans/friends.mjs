// Three who came together. node tools/plans/friends.mjs
import { HELPER, createBot } from '../../src/bot.js';
import { LEVEL as L, SPAS, setLevel } from '../../src/level.js';
import { guestBook, planHere } from '../../src/plans/index.js';
import { OUTINGS, SIZE, awaited, friendsHere, groupAt, isFriend, together } from '../../src/sim/friends.js';
import { admit, asks, createSim, dropIns, followersOf, pose, regulars, resolveA, step } from '../../src/sim.js';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
const garden = id => {
    setLevel(id);
    L.friends = OUTINGS[id];
  },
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
  S.friends[1] = { n: SIZE };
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
  ok('while one is missing the camera asks', asks(S, S.players[0], shutter) === 'Wait for Pip?');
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
for (const id of SPAS) {
  garden(id);
  const F = L.friends;
  if (!F || F.trams) continue;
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
for (const id of Object.keys(OUTINGS)) {
  // a whole day: when they come, that there is one group at a time, and that the helper never answers a question by pressing
  garden(id);
  const S = createSim(),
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
    t.length && t.every(q => q >= 60) && most < 2 && !asked,
  );
}
process.exit(f ? 1 : 0);
