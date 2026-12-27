// Neon Lane: one cooks, one has the guests, and what comes by belt glows. node tools/plans/glowbelt.mjs
import { createBot, HELPER } from '../../src/bot.js';
import { createHints } from '../../src/hint.js';
import { LEVEL as L, setLevel } from '../../src/level.js';
import { planHere } from '../../src/plans/index.js';
import { GLOW, inKitchen, orders } from '../../src/plans/glowbelt/plan.js';
import { reviewDay } from '../../src/review.js';
import { admit, createSim, dropIns, pose, step } from '../../src/sim.js';
import players from '../players/glowbelt.mjs';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
setLevel('neon');
const P = planHere(),
  FIZZ = { kind: 'fizz', type: 'mint' },
  CROWN = { kind: 'crown', type: 'daisy' };
/** A quiet day with nobody about. */
const day = (o = {}) => {
  const S = createSim({ dayLength: 1e5, ...o });
  step(S, [{}, {}]);
  S.guests.length = 0;
  S.arriveIn = 1e9;
  return S;
};
const run = (S, secs, a = {}, b = {}) => {
  const seen = [];
  for (let i = 0; i < secs * 60; i++) {
    step(S, [a, b]);
    seen.push(...S.events.map(e => e.type));
    S.events.length = 0;
  }
  return seen;
};
const at = (p, x, z, heading = 0) => Object.assign(p, { x, z, heading, vx: 0, vz: 0 });
/** One press of a button by player i, and the release. */
const press = (S, i, btn) => {
  const I = [{}, {}];
  I[i] = { [btn]: 1 };
  step(S, I);
  step(S, [{}, {}]);
};
const bather = (S, k, seat, o = {}) => {
  const q = L.pools[k].seats[seat],
    g = admit(S, ['sheep', 0, 'N' + seat, 'mint', null], { ...q, state: 'soak', pool: k, spot: seat, wet: 1, sink: 1, ...o }); // prettier-ignore
  S.pools[k].seats[seat] = g.id;
  return g;
};
{
  ok(
    'both belts run from the kitchen to the baths',
    L.belts.length === 2 && L.belts.every(b => inKitchen(b.x0) && !inKitchen(b.x1)),
  );
  ok(
    'everything to make things with is on one side',
    [...L.herbs, ...L.mortars, ...L.flowers, ...L.benches].every(q => inKitchen(q.x)),
  );
  ok(
    'and everything for the guests on the other',
    [...L.cushions, ...L.pools, ...L.mats, ...L.photo.spots, L.photo.camera].every(q => !inKitchen(q.x)),
  );
  ok('no towels here', !L.pegs.length && L.tricks.includes('dryer'));
}
/** Somebody (by) puts or throws this on a belt, and somebody (to) takes it off at the end. */
const across = (it, by, to, thrown = false) => {
  const S = day(),
    b = L.belts[0],
    p = S.players[by],
    q = S.players[to];
  at(p, b.x0 + 0.6, b.z - 0.75);
  p.item = { ...it };
  if (thrown) {
    S.tosses.push({ id: 9e5, item: p.item, x0: p.x, z0: p.z, x1: b.x0 + 1, z1: b.z, x: p.x, y: 1, z: p.z, t: 0, T: 0.3, spin: 0, to: -1, by }); // prettier-ignore
    p.item = null;
  } else press(S, by, 'a');
  at(S.players[1 - to], 0.6, 3.1);
  run(S, 5);
  const there = S.belts[0][0]?.there;
  at(q, b.x1 - 0.2, b.z - 0.75);
  press(S, to, 'a');
  return { S, it: q.item, there };
};
for (const thrown of [false, true]) {
  const how = thrown ? 'thrown on' : 'put on',
    a = across(FIZZ, 1, 0, thrown),
    b = across(FIZZ, 0, 0, thrown);
  ok(`${how} by one and picked up by the other, it glows`, a.there && a.it?.lit === true);
  ok(`${how} and picked up by the same one, it does not`, b.there && b.it?.kind === 'fizz' && !b.it.lit);
}
{
  const a = across({ kind: 'herb', type: 'mint' }, 1, 0);
  ok('a herb that comes over does not glow yet', a.it?.kind === 'herb' && !a.it.lit && !a.S.glowbelt.sent);
}
{
  const { S, it } = across(FIZZ, 1, 0);
  ok('nobody sends it back from where it came out', it && S.players[0].target?.act !== 'putBelt');
  const two = [bather(S, 0, 0), bather(S, 0, 1)];
  at(S.players[0], L.pools[0].door.x, L.pools[0].door.z, Math.PI);
  press(S, 0, 'a');
  ok('a glowing fizz lights the pool', S.glowbelt.pools[0] && S.pools[0].scent === 'mint');
  run(S, 20);
  ok('and everybody in it', two.every(g => g.lit && g.state === 'ready')); // prettier-ignore
  press(S, 0, 'a');
  run(S, 2);
  ok('until the water runs clear', S.pools[0].scent === null && !S.glowbelt.pools[0]);
  const next = bather(S, 0, 0, { scent: null });
  run(S, 20);
  ok('so nobody after them gets it for nothing', next.state === 'ready' && !next.lit);
  // carried over by hand, into the other pool
  const by = bather(S, 1, 0);
  S.players[0].item = { ...FIZZ };
  at(S.players[0], L.pools[1].door.x, L.pools[1].door.z, Math.PI);
  press(S, 0, 'a');
  run(S, 20);
  ok('fizz carried over by hand is a bath like any other', by.state === 'ready' && !by.lit);
}
{
  const S = day(),
    who = (o, crown = null) => Object.assign(pose(S, S.photo.spots.indexOf(null), ['sheep', 0, 'A', 'mint', crown]), o);
  who({});
  who({ lit: true, crown: 'daisy' }, 'daisy');
  who({ lit: true, crown: 'daisy', litCrown: true }, 'daisy');
  S.photo.t = 0.01;
  run(S, 0.1);
  const pts = S.served.map(g => g.pts).join();
  ok(`what they pay: ${pts}`, pts === [100, 120 + GLOW, 120 + 2 * GLOW].join());
  ok('a picture is all aglow only when everybody is', !S.photos[0].aglow);
}
{
  const book = P.guests(dropIns(7));
  ok('every second guest wants a crown', book.every((g, k) => !!g[4] === (k > 0 && k % 2 === 0))); // prettier-ignore
  ok('and the list is the same when asked twice', JSON.stringify(P.guests(book)) === JSON.stringify(book));
}
{
  // cuddles: a bath and the drying go faster, hello on the way in, and nobody loses a heart by waiting
  const soak = pets => {
    const S = day(),
      g = bather(S, 0, 0);
    S.pools[0].scent = 'mint';
    at(S.players[0], g.x, L.pools[0].door.z, Math.PI);
    let t = 0;
    for (; g.state === 'soak' && t < 1800; t++) step(S, [{ x: pets && t % 110 < 105 }, {}]);
    return t / 60;
  };
  const [a, b] = [soak(false), soak(true)];
  ok(`a cuddle helps in the bath: ${a.toFixed(0)} seconds, with paws ${b.toFixed(0)}`, b < a * 0.6);
  const S = day(),
    g = admit(S, ['panda', 0, 'Maple', 'mint', null], { x: -5, z: 2.6, cushion: 0 });
  at(S.players[1], -4, 2.6, -Math.PI / 2);
  const x = g.x;
  run(S, 0.1);
  ok('the cook can say hello to whoever walks in', S.players[1].xtarget?.act === 'pet');
  const seen = run(S, 1.8, {}, { x: 1 });
  ok('they stop for it, and skip the rest of the way', seen.includes('pet') && g.greeted && Math.abs(g.x - x) < 0.8);
  run(S, 5);
  ok('to their cushion', g.state === 'wait' && !inKitchen(g.x));
  Object.assign(g, { state: 'idle' });
  run(S, 120);
  ok('nobody minds waiting', g.hearts === 3);
}
{
  const [a, b] = [day().players, day({ choice: 0 }).players];
  ok(
    'everybody begins on their own side',
    !inKitchen(a[0].x) && inKitchen(a[1].x) && inKitchen(b[0].x) && !inKitchen(b[1].x),
  );
}
{
  // the slips: whose, and where the thing is by now
  const S = day(),
    a = admit(S, ['bunny', 0, 'Mochi', 'mint', null], { x: 3, z: -0.35, state: 'wait', cushion: 0 }),
    b = admit(S, ['duck', 0, 'Waffles', 'mint', 'daisy'], { x: 4, z: -0.35, state: 'wait', cushion: 1 }),
    c = admit(S, ['panda', 0, 'Maple', 'mint', null], { x: 5, z: -0.35, state: 'wait', cushion: 2 }),
    list = () => orders(S).map(o => `${o.g.name} ${o.type}${o.at ? '!' : ''}`).join(', '); // prettier-ignore
  ok('a slip for everything they want', list() === 'Mochi mint, Waffles mint, Waffles daisy, Maple mint');
  S.belts[0].push({ id: 9e5, item: { ...FIZZ }, x: 0, by: 1 });
  ok('one fizz is for two', list() === 'Mochi mint!, Waffles mint!, Waffles daisy, Maple mint');
  const said = P.say(S, 0, { acts: ['takeBelt'], fx: 0, fz: L.belts[0].z });
  ok(`and the hint says for whom: ${said}`, /Mochi and Waffles/.test(said));
  S.pools[0].scent = 'mint';
  S.belts[0].length = 0;
  ok('two free seats in the right water do as well', list() === 'Waffles daisy, Maple mint');
  void [a, b, c];
}
for (const [name, set] of Object.entries(HELPER))
  for (const cook of [1, 0]) {
    // beside somebody who keeps to the plan, the helper never sets foot on the other side
    const S = createSim({ choice: cook, book: dropIns(31) }),
      me = createBot(0),
      b = createBot(1, set);
    let over = 0;
    while (!S.over) {
      step(S, [me(S), b(S)]);
      S.events.length = 0;
      if (inKitchen(S.players[1].x) !== (cook === 1)) over++;
    }
    ok(`a helper (${name}) ${cook ? 'cooks' : 'looks after the guests'} and never crosses over: ${S.score}`, !over && S.score > 1500); // prettier-ignore
  }
{
  const S = createSim({}),
    b = createBot(1, HELPER.easy);
  let first = 0;
  while (S.time < 120) {
    step(S, [{}, b(S)]);
    if (!first && !inKitchen(S.players[1].x)) first = S.time;
  }
  ok(`when the other one has put the controller down it sees to both sides (after ${first.toFixed(0)}s)`, first > 25 && S.served.length > 0); // prettier-ignore
  // somebody comes back: two at the far end of the pools, doing things
  for (let i = 0; i < 60 * 25; i++) {
    S.glowbelt.quiet[0] = 0;
    step(S, [{}, b(S)]);
  }
  ok('and goes back to its own when they return', inKitchen(S.players[1].x));
}
for (const cook of [1, 0]) {
  // the person takes to the other side for good: so does the helper, and neither side stays empty
  const S = createSim({ choice: cook, book: dropIns(44) }),
    swapped = { ...P, job: (S, p, i, v, j) => (j.acts?.[0] === 'DROP' || inKitchen(j.fx) === (cook === 1) ? v : null) },
    me = createBot(0, { think: 0.5, w: { dist: 2.2, dash: 1 }, plan: swapped }),
    b = createBot(1, HELPER.easy);
  let right = 0;
  while (!S.over) {
    step(S, [me(S), b(S)]);
    S.events.length = 0;
    if (S.time > 60 && inKitchen(S.players[1].x) === (cook === 0)) right++;
  }
  ok(`somebody who ${cook ? 'cooks' : 'has the guests'} after all: the helper changes over (${S.score})`, right > 60 * 150 && S.score > 1500); // prettier-ignore
}
{
  // belts piled full of things nobody asked for, by a cook who is having fun: the helper still gets at what is wanted
  const S = createSim({ choice: 0, book: dropIns(507) }),
    me = createBot(0, { think: 0.5, w: { dist: 2.2, dash: 1 } }),
    b = createBot(1, HELPER.easy);
  let n = 0;
  while (!S.over) {
    step(S, [me(S), b(S)]);
    S.events.length = 0;
    if (S.tick % 180 || S.time > 60) continue;
    const k = n % 2,
      type = ['mint', 'daisy', 'lavender', 'peony', 'yuzu'][n++ % 5],
      kind = { daisy: 'crown', peony: 'crown' }[type] || (n % 4 ? 'fizz' : 'herb');
    if (!S.belts[k].some(q => q.x < L.belts[k].x0 + 1))
      S.belts[k].push({ id: ++S.ids, item: { kind, type }, x: L.belts[k].x0 + 0.4, by: 0 });
  }
  ok(`belts full of odds and ends do not stop the day: ${S.score}`, S.score > 1200);
}
{
  const S = day(),
    h = createHints();
  S.players[1].item = null;
  at(S.players[0], 3, 3);
  S.players[1].item = { ...CROWN };
  at(S.players[1], -3.2, 2);
  admit(S, ['duck', 0, 'Waffles', null, 'daisy'], { x: 4, z: -0.35, state: 'wait', soaked: true });
  h.ask(1);
  const tip = h.update(S, 1 / 60, [false, true], false)[1];
  ok(`the cook’s hint: ${tip?.text}`, /belt/.test(tip?.text));
}
{
  // one of the two forgets all about it: still no worse than two who never heard of it
  const mean = habits => {
    let sum = 0;
    for (let k = 0; k < 12; k++) {
      const S = createSim({ book: dropIns(600 + k * 13), roles: ['host', 'herbalist'], traits: ['koda', 'bee'] }),
        bots = habits.map((h, i) => createBot(i, { think: 0.5, w: { dist: 2.2, dash: 1 }, plan: h?.(i) }));
      while (!S.over) {
        step(S, [bots[0](S), bots[1](S)]);
        S.events.length = 0;
      }
      sum += S.score / 12;
    }
    return Math.round(sum);
  };
  const any = () => ({ trio: 1, ...players.ordinary() }),
    none = mean([any, any]),
    guests = mean([null, any]),
    cook = mean([any, null]);
  ok(`one who forgets does not spoil it: ${guests} and ${cook}, two without a plan ${none}`, Math.min(guests, cook) > none); // prettier-ignore
}
{
  const S = createSim({ book: dropIns(5) }),
    any = [0, 1].map(i => createBot(i, { think: 0.5, plan: { trio: 1 } }));
  while (!S.over) step(S, [any[0](S), any[1](S)]);
  const r = reviewDay(S, { stars: L.stars, lantern: L.lantern });
  ok(`after a day without glow the results say so: ${r.next}`, /did not glow/.test(r.next) && /did not glow/.test(r.missed)); // prettier-ignore
}
process.exit(f ? 1 : 0);
