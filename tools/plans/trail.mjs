// Moonlight Lagoon: the firefly trail. node tools/plans/trail.mjs
import { createBot, HELPER } from '../../src/bot.js';
import { createHints } from '../../src/hint.js';
import { LEVEL as L, setLevel } from '../../src/level.js';
import { planHere } from '../../src/plans/index.js';
import { EACH, LANTERNS, after, ahead } from '../../src/plans/trail/plan.js';
import { admit, createSim, dropIns, pose, step } from '../../src/sim.js';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
setLevel('lagoon');
const P = planHere(),
  [LEFT, RIGHT, TUB] = [0, 1, 2];
const day = (o = {}) => {
  const S = createSim({ dayLength: 1e5, ...o });
  step(S, [{}, {}]);
  S.guests.length = 0;
  S.arriveIn = 1e9;
  return S;
};
/** Steps on, and gives back everything that happened. */
const run = (S, secs, a = {}, b = {}) => {
  const seen = [];
  for (let i = 0; i < secs * 60; i++) {
    step(S, [typeof a === 'function' ? a(S) : a, typeof b === 'function' ? b(S) : b]);
    seen.push(...S.events);
    S.events.length = 0;
  }
  return seen;
};
/** Player 0 at a pool with these guests right behind. */
const lead = (S, k, ...who) => {
  const D = L.pools[k].door;
  Object.assign(S.players[0], { x: D.x, z: D.z, vx: 0, vz: 0, heading: Math.PI, item: null, work: null, trail: [] });
  return who.map(([species, scent], i) =>
    admit(S, [species, 0, species + k + i, scent || null, null], {
      x: D.x + 0.7 - i * 1.4,
      z: D.z + 0.7,
      state: 'follow',
      leader: 0,
      order: i,
    }),
  );
};
/** A tap, or a press held for long enough to answer any question. */
const press = (S, held = false) => {
  run(S, 0.05);
  const seen = held ? run(S, 1.3, { a: true }) : run(S, 1 / 60, { a: true });
  return [...seen, ...run(S, 2.5)];
};
{
  const S = day();
  ok('the fireflies start at the right pool, with every lantern dark', S.fly === RIGHT && S.trail.lit === 0);
  ok('and go right, tub, left, right', [RIGHT, TUB, LEFT].map(after).join() === [TUB, LEFT, RIGHT].join());
  run(S, 60);
  ok('they wait there as long as it takes', S.fly === RIGHT);
  const [g] = lead(S, RIGHT, ['bunny']),
    seen = press(S);
  ok('a bath there lights a lantern, and they fly on', S.trail.lit === 1 && S.fly === TUB && g.lit === 1);
  ok('without any question', !seen.some(e => e.type === 'ask') && seen.some(e => e.type === 'bath' && e.step));
}
{
  // the bath counts, not the hop: somebody who wants a scent has to have it first
  const S = day(),
    [g] = lead(S, RIGHT, ['bunny', 'mint']);
  press(S);
  run(S, 5);
  ok('they wait for somebody who still waits for the fizz', S.fly === RIGHT && S.trail.lit === 0 && g.state === 'soak');
  S.pools[RIGHT].scent = 'mint';
  run(S, 0.1);
  ok('and the lantern lights when the bath begins', S.fly === TUB && S.trail.lit === 1 && g.lit === 1);
}
{
  const S = day();
  lead(S, RIGHT, ['bunny'], ['duck']);
  press(S);
  ok('two on one press are one step, and both earn it', S.trail.lit === 1 && S.guests.every(g => g.lit === 1));
}
{
  // joining a friend
  const S = day();
  S.trail.lit = 3;
  lead(S, RIGHT, ['capybara']);
  press(S);
  const [g] = lead(S, RIGHT, ['bunny']);
  run(S, 0.05);
  ok('joining a friend is never questioned', S.players[0].target?.act === 'pool' && !S.players[0].target.ask);
  const seen = press(S);
  ok(
    'it pays what is lit, and lights and dims nothing',
    g.lit === 4 && S.trail.lit === 4 && S.fly === TUB && seen.some(e => e.type === 'bath' && !e.step),
  );
}
{
  // another empty pool
  const S = day();
  S.trail.lit = S.trail.steps = 5;
  const [g] = lead(S, LEFT, ['bunny']);
  run(S, 0.05);
  ok(`another empty pool asks: ${S.players[0].target?.ask}`, /right pool/.test(S.players[0].target?.ask));
  press(S);
  ok('a tap changes nothing', S.trail.lit === 5 && S.fly === RIGHT && g.state === 'follow');
  const seen = press(S, true),
    e = seen.find(e => e.type === 'astray');
  ok('holding it brings them over, and three lanterns dim', e?.was === 5 && e.lit === 2 && S.trail.slips === 1);
  ok('the bath there lights one again and the round goes on from that pool', S.trail.lit === 3 && S.fly === RIGHT);
  // on to the results with that guest, the way the game does it
  Object.assign(g, { state: 'spot', spot: 0, soaked: true, wet: 0 });
  S.pools[LEFT].seats.fill(null);
  S.photo.spots[0] = g.id;
  S.photo.t = 0.01;
  run(S, 0.1);
  const lost = P.missed(S)[0];
  ok(`the results say what the dimmed ones would have paid: ${lost}`, lost?.[0] === 3 * EACH);
}
{
  const S = day();
  S.trail.lit = 2;
  lead(S, TUB, ['bunny']);
  press(S, true);
  ok('there is never less than none', S.trail.lit === 1);
}
{
  // the sixth lantern: all of them float off, and nothing dims those again
  const S = day();
  S.trail.lit = S.trail.steps = 5;
  const [g] = lead(S, RIGHT, ['bunny']),
    full = press(S).find(e => e.type === 'bath')?.full,
    T = S.trail;
  ok('six lanterns float off, and new ones hang there', full && T.away === LANTERNS && T.lit === 0 && g.lit === 6);
  lead(S, LEFT, ['duck']);
  press(S, true);
  ok('another pool never dims those on the water', T.slips === 1 && T.away === LANTERNS && T.lit === 1);
  ok('and every bath from then on pays for them', S.guests.at(-1).lit === LANTERNS + 1 && T.best === LANTERNS + 1);
  Object.assign(g, { state: 'spot', spot: 0, soaked: true, wet: 0 });
  S.photo.spots[0] = g.id;
  S.photo.t = 0.01;
  run(S, 0.1);
  ok('the picture with whoever lit the sixth gets the badge', P.album(S.photos[0]) === 'trail');
}
{
  // a tap still lets out whoever is ready, with somebody waiting behind you
  const S = day();
  lead(S, RIGHT, ['bunny']);
  press(S);
  run(S, 10);
  S.fly = LEFT;
  const [g] = lead(S, RIGHT, ['duck']);
  run(S, 0.05);
  const t = S.players[0].target;
  ok(`a tap at another pool still says “${t?.label}”`, t?.label === 'Come out' && !t.ask);
  press(S);
  ok('and only that', g.state === 'follow' && S.guests.find(q => q.species === 'bunny').state === 'follow');
}
{
  const S = day({ roles: ['runner', 'runner'] });
  lead(S, RIGHT, ['bunny']);
  press(S);
  run(S, 10);
  S.fly = LEFT;
  lead(S, RIGHT, ['duck'], ['panda']);
  run(S, 0.05);
  ok('with a full parade it is a swap, so it asks', S.players[0].target?.label === 'Swap' && S.players[0].target.ask);
}
{
  // pay
  const S = day();
  [1, 3, 14].forEach((lit, i) => (pose(S, i, ['bunny', i, 'B' + i, null, null]).lit = lit));
  S.photo.t = 0.01;
  run(S, 0.1);
  ok(
    `a bath pays by the lanterns lit when it began: ${S.served.map(g => g.parts.trail).join(', ')}`,
    S.served.map(g => g.parts.trail).join() === [1, 3, 14].map(n => n * EACH).join() && S.score === 300 + 18 * EACH,
  );
}
{
  // looking ahead: the quick one for the tub, and the fizz the next pools will need
  const S = day();
  admit(S, ['capybara', 0, 'Gus', 'mint', null], { ...L.cushions[0], state: 'wait', cushion: 0 });
  admit(S, ['bunny', 0, 'Pip', 'yuzu', null], { ...L.cushions[1], state: 'wait', cushion: 1 });
  const q = ahead(S);
  ok(
    'the bunny is for the tub, the capybara for the pool before it',
    q[0].k === RIGHT && q[0].who[0].name === 'Gus' && q[1].k === TUB && q[1].who[0].name === 'Pip',
  );
  ok('both need a fizz', q[0].need && q[1].need && q[0].scent === 'mint' && q[1].scent === 'yuzu');
  const h = createHints();
  h.ask(0);
  const tip = h.update(S, 1 / 60, [true, false], false)[0];
  ok(`the hint says so: ${tip?.text}`, /Gus|Pip/.test(tip?.text));
}
for (const [name, set] of Object.entries(HELPER)) {
  // the helper keeps to the trail, all day long, with somebody beside it who does nothing at all
  const S = createSim({ book: dropIns(77) }),
    h = createBot(1, set),
    asks = run(S, 238, {}, h).filter(e => e.type === 'ask').length;
  ok(
    `${name} helper alone: ${S.trail.best} lanterns, never off the trail`,
    !S.trail.slips && !asks && S.trail.best >= 4,
  );
}
{
  // two lavender guests behind the helper and yuzu in the tub, where the fireflies are: once a dead end for the whole day
  let least = 99;
  for (const seed of [9465, 9031, 9589, 70001]) {
    const S = createSim({ book: dropIns(seed) });
    run(S, 238, {}, createBot(1, HELPER.easy));
    least = Math.min(least, S.trail.best);
  }
  ok(`beside somebody who does nothing the helper always finds a way on: ${least} lanterns or more`, least >= 4);
}
{
  // a partner who forgets: the day is still worth more than one without the fireflies
  const pair = who => {
    let sum = 0;
    for (let k = 0; k < 6; k++) {
      const S = createSim({ book: dropIns(500 + k) }),
        b = who.map((plan, i) => createBot(i, { think: 0.5, plan }));
      while (!S.over) step(S, [b[0](S), b[1](S)]);
      sum += S.score / 6;
    }
    return Math.round(sum);
  };
  const both = pair([null, null]),
    one = pair([null, false]),
    none = pair([false, false]);
  ok(`both on the trail ${both}, one of them ${one}, nobody ${none}`, both > one * 1.1 && one > none * 1.1);
}
{
  const S = createSim({}),
    b = [createBot(0, HELPER.easy), createBot(1, HELPER.easy)];
  while (!S.over) step(S, [b[0](S), b[1](S)]);
  ok(`two easy helpers alone: ${S.score}, ${S.trail.best} lanterns`, S.trail.best > LANTERNS);
  ok(
    'every guest goes home with a water lily, nobody with a crown',
    S.guests.every(g => !g.wantCrown && !g.soaked === !P.wears(S, g)),
  );
}
process.exit(f ? 1 : 0);
