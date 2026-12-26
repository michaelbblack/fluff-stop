// Snowdrop Ridge: steam rings. node tools/plans/rings.mjs
import { createBot, HELPER } from '../../src/bot.js';
import { createHints } from '../../src/hint.js';
import { LEVEL as L, setLevel } from '../../src/level.js';
import { planHere } from '../../src/plans/index.js';
import { FULL, ringsOf } from '../../src/plans/rings/plan.js';
import { admit, createSim, needOf, step } from '../../src/sim.js';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
setLevel('snow');
const P = planHere();
/** A quiet day: nobody comes by themselves, and both players stand far away. */
const day = (o = {}) => {
  const S = createSim({ dayLength: 1e5, roles: ['host', 'host'], ...o });
  step(S, [{}, {}]);
  S.guests.length = 0;
  S.arriveIn = 1e9;
  S.pools.forEach(q => (q.warm = 1));
  return S;
};
/** Somebody whose bath in pool k is done. */
const bathe = (S, k, i, steam = 0, who = ['bunny', 0, 'Pip' + i]) => {
  const q = L.pools[k].seats[i],
    o = { state: 'ready', pool: k, spot: i, soaked: true, wet: 1, sink: 1, soakP: 1, steam },
    g = admit(S, [...who, null, null], { x: q.x, z: q.z, ...o });
  S.pools[k].seats[i] = g.id;
  return g;
};
const at = (S, i, q) => Object.assign(S.players[i], { x: q.x, z: q.z, vx: 0, vz: 0 }),
  beside = (S, k, i = 0) => at(S, i, L.pools[k].door);
const run = (S, secs, a = {}, b = {}, see = () => {}) => {
  for (let i = 0; i < secs * 60; i++) {
    step(S, [typeof a === 'function' ? a(S) : a, typeof b === 'function' ? b(S) : b]);
    S.events.forEach(see);
    S.events.length = 0;
  }
};
const tap = (S, button = 'a') => {
  step(S, [{ [button]: true }, {}]);
  run(S, 0.1);
};
{
  const pay = [0, 1, 2, 3, 4, 5].map(n => P.bonus({}, { steam: n + 0.4 }).rings);
  ok(`every ring is worth more than the one before: ${pay.join(', ')}`, pay.join() === '0,10,30,60,100,150');
  const S = day(),
    g = bathe(S, 0, 0),
    came = [];
  run(S, 27, {}, {}, e => e.type === 'ring' && came.push(S.time));
  ok(
    `five rings, five seconds apart`,
    came.length === 5 && came.every((t, i) => !i || Math.abs(t - came[i - 1] - 5) < 0.1),
  );
  run(S, 60);
  ok('nobody loses a heart or nods off while they stay in', g.hearts === 3 && !g.asleep && ringsOf(g) === FULL);
}
{
  const S = day(),
    g = bathe(S, 0, 0, 2.5);
  S.pools[0].warm = 0;
  run(S, 20);
  ok('a cold pool keeps the rings that are up and brings no new ones', g.steam === 2.5 && g.hearts === 3);
  at(S, 0, L.pools[0].door);
  S.players[0].item = { kind: 'log', type: 'log' };
  run(S, 0.2);
  tap(S);
  run(S, 3);
  ok('one log and they rise again', S.pools[0].warm > 0.9 && ringsOf(g) === 3);
}
{
  // who comes out on a tap, who only after holding
  const S = day(),
    a = bathe(S, 0, 0, 5),
    b = bathe(S, 0, 1, 2.2);
  beside(S, 0);
  run(S, 0.2);
  ok('with one of two done, a tap is a tap', S.players[0].target?.act === 'pool' && !S.players[0].target.held);
  tap(S);
  ok('whoever has all five comes out, the other one stays', a.state !== 'ready' && b.state === 'ready');
  ok(`and for a moment the pool only smiles: ${S.players[0].target?.label}`, S.players[0].target?.act === 'linger');
  tap(S);
  ok('so a second tap does nothing', b.state === 'ready' && !S.players[0].work);
  run(S, 1.2);
  const q = P.early(S, S.players[0], S.players[0].target);
  ok(`after that it asks: ${q}`, q === 'Come out, 2 of 5 rings?');
  tap(S);
  ok('letting go changes your mind', b.state === 'ready');
  run(S, 1.3, { a: true });
  ok('holding brings them out with what they have', b.state !== 'ready' && ringsOf(b) === 2 && b.log.rings === 2);
}
{
  const S = day();
  bathe(S, 0, 0, 3.1);
  bathe(S, 0, 1, 1.1);
  ok(
    'two in one pool are asked about together',
    P.early(S, S.players[0], { act: 'pool', i: 0 }) === 'Come out, 3 and 1 of 5 rings?',
  );
  S.time = 10;
  S.dayLength = 10 + 21;
  ok('near closing nobody asks', P.early(S, S.players[0], { act: 'pool', i: 0 }) === null);
}
{
  const S = day(),
    a = bathe(S, 0, 0, 1.2),
    b = bathe(S, 0, 1, 1.6);
  let rings = 0;
  beside(S, 0);
  run(S, 0.2);
  ok('X offers the next ring', S.players[0].xtarget?.act === 'pet' && S.players[0].xtarget.label === 'Pet for a ring');
  run(
    S,
    8,
    S => ({ x: S.time % 2 < 1.8 }),
    {},
    e => e.type === 'pet' && rings++,
  );
  ok('one for each of them, and once only', rings === 2 && a.ringPet && b.ringPet && ringsOf(b) === 4);
  ok('it is the next ring and not a different clock', a.steam > 3.7 && a.steam < 3.9);
  const was = a.steam + b.steam;
  ok('after that X is a pat and no more', S.players[0].xtarget?.act === 'pet' && S.players[0].xtarget.label === 'Pet');
  let pats = 0;
  run(
    S,
    5,
    S => ({ x: S.time % 2.5 < 2.2 }),
    {},
    e => e.type === 'pet' && pats++,
  );
  ok(
    `holding X again and again (${pats} pats) brings no rings and nobody out`,
    pats && a.steam + b.steam - was < 2.1 && a.state === 'ready' && b.state === 'ready',
  );
}
{
  // a hand on every button: only a real hold ends anybody's bath early
  const S = day(),
    g = bathe(S, 0, 0, 0);
  beside(S, 0);
  beside(S, 0, 1);
  run(
    S,
    20,
    S => ({ a: S.tick % 20 < 9, x: S.tick % 34 < 15 }),
    S => ({ a: S.tick % 13 < 6 }),
  );
  ok('two people mashing A and X cost nobody a ring', g.state === 'ready' && ringsOf(g) >= 4);
}
{
  // a full parade behind you and nobody ready to leave: a free seat is still a free seat
  const S = day(),
    g = bathe(S, 0, 0, 1);
  const n = admit(S, ['duck', 0, 'Newcomer', null, null], { state: 'follow', leader: 0 });
  beside(S, 0);
  Object.assign(n, { x: S.players[0].x + 0.5, z: S.players[0].z + 0.4 });
  run(S, 0.2);
  tap(S);
  run(S, 1);
  ok('a tap seats the newcomer and leaves the other one be', n.pool === 0 && g.state === 'ready');
}
for (const [name, set] of Object.entries(HELPER)) {
  const S = day(),
    b = createBot(1, set),
    g = bathe(S, 0, 0, 0),
    out = [];
  let logs = 0;
  S.pools[0].warm = 0.35;
  at(S, 0, L.gate);
  run(S, 60, {}, b, e => {
    if (e.type === 'out') out.push(ringsOf(S.guests.find(g => g.id === e.g)));
    if (e.type === 'stoke') logs++;
  });
  ok(
    `a ${name} helper waits for the fifth ring (${out}), keeps the fire going and is kind`,
    out.join() === '5' && logs && g.ringPet,
  );
  const E = day(),
    c = createBot(1, set),
    late = bathe(E, 2, 0, 1);
  E.dayLength = E.time + 18;
  run(E, 14, {}, c);
  ok(`a ${name} helper lets nobody miss the last picture`, late.state !== 'ready');
}
{
  const S = day(),
    h = createHints();
  bathe(S, 0, 0, 1.2, ['bunny', 0, 'Mochi']);
  beside(S, 0);
  const tip = () => {
    h.ask(0);
    return h.update(S, 0.4, [true, false], false)[0]?.text;
  };
  ok(`the hint: ${tip()}`, tip() === 'Pet Mochi for the next ring');
  S.guests[0].ringPet = true;
  ok(`then: ${tip()}`, /still rising/.test(tip()));
  S.guests[0].steam = 5;
  ok(`and then: ${tip()}`, tip() === 'Mochi has all five rings. Time to come out');
  ok(
    'the card says how many',
    P.want(S, S.guests[0])[1] === 'All five!' && P.want(S, { state: 'ready', steam: 3 })[1] === '3 of 5 rings',
  );
}
for (const who of ['bunny', 'duck', 'sheep', 'capybara', 'panda']) {
  // everybody left alone for half a minute wherever a guest can be left alone
  const S = day();
  admit(S, [who, 0, 'Idle', null, null], { state: 'wait', x: L.gate.x, z: L.gate.z });
  bathe(S, 0, 0, 0, [who, 1, 'Wet']);
  const m = L.mats[0],
    g = admit(S, [who, 0, 'Mat', null, null], { state: 'mat', spot: 0, x: m.x, z: m.z, soaked: true, wet: 1 });
  S.mats[0] = g.id;
  run(S, 30);
  ok(`a ${who} with nothing to do`, S.guests.length === 3 && S.guests.every(g => needOf(g)));
}
{
  const S = createSim({}),
    bots = [createBot(0, HELPER.easy), createBot(1, HELPER.easy)];
  run(S, S.dayLength + 1, bots[0], bots[1]);
  const full = S.served.filter(g => g.rings >= FULL).length;
  ok(`two easy helpers alone: ${S.score}, ${full} of ${S.served.length} with all five`, full >= S.served.length * 0.7);
  ok(
    'nobody wants what does not grow here',
    S.served.every(g => !g.scent && !g.wantCrown),
  );
  ok(`the results say it: ${P.results(S)[0].join(', ')}`, P.results(S)[0][1] === `${full} of ${S.served.length}`);
  ok(
    'and the best pictures get a badge',
    S.photos.some(q => P.album(q) === 'snow'),
  );
}
process.exit(f ? 1 : 0);
