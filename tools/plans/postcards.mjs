// Tramline Square: the tram, its three tickets and the postcards. node tools/plans/postcards.mjs
import { createBot, HELPER } from '../../src/bot.js';
import { createHints } from '../../src/hint.js';
import { LEVEL as L, setLevel } from '../../src/level.js';
import { planHere } from '../../src/plans/index.js';
import {
  CARDS,
  EVERY,
  TICKETS,
  WORTH,
  leavesAt,
  missing,
  passengers,
  sketched,
} from '../../src/plans/postcards/plan.js';
import { KINDS, SEATS, TRAMS } from '../../src/plans/postcards/timetable.js';
import { admit, createSim, dropIns, pose, regulars, step } from '../../src/sim.js';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
setLevel('square');
const P = planHere();
/** Steps on, and gives back everything that happened. */
const run = (S, secs, a = {}, b = {}) => {
  const seen = [];
  for (let i = 0; i < Math.round(secs * 60); i++) {
    step(S, [typeof a === 'function' ? a(S) : a, typeof b === 'function' ? b(S) : b]);
    seen.push(...S.events);
    S.events.length = 0;
  }
  return seen;
};
const until = (S, secs, done, a, b) => {
  const seen = [];
  while (S.time < secs && !S.over && !done(S)) seen.push(...run(S, 1 / 60, a, b));
  return seen;
};
/** Player i at the kerb beside this passenger. */
const beside = (S, g, i = 0) => {
  const p = S.players[i];
  Object.assign(p, { x: L.stop.x + 1.2, z: g.z, vx: 0, vz: 0, heading: -Math.PI / 2, item: null, work: null });
  run(S, 0.1);
};
const ask = (S, sp, held = false) => {
  const g = passengers(S).find(g => g.species === sp);
  beside(S, g);
  return { g, seen: [...run(S, held ? 1.3 : 1 / 60, { a: true }), ...run(S, 0.2)] };
};
/** Photographs these animals together, all by themselves under the arch. */
const shoot = (S, ...who) => {
  who.forEach((sp, i) => pose(S, i, [sp, 0, sp + S.photos.length + i, null, null]));
  S.photo.t = 0.01;
  return run(S, 0.1);
};

/* ---- the timetable ---- */
const shape = book => Array.from({ length: TRAMS }, (_, n) => book.slice(n * SEATS, (n + 1) * SEATS).map(q => q[0]));
{
  const same = JSON.stringify(P.guests(regulars()));
  ok('the regulars always come on the same trams', same === JSON.stringify(P.guests(regulars())));
  ok('and want a scent, but no crown', JSON.parse(same).every(q => q[4] === null) && /mint/.test(same));
  const days = Array.from({ length: 300 }, (_, i) => shape(P.guests(dropIns(1 + i * 7)))),
    all = [shape(JSON.parse(same)), ...days];
  ok(
    'six trams of five, every day',
    all.every(d => d.length === TRAMS && d.every(t => t.length === SEATS)),
  );
  ok(
    'three different animals in every tram, four in the first',
    all.every(d => d.every((t, n) => new Set(t).size >= (n ? 3 : 4))),
  );
  const count = (d, sp) => d.flat().filter(q => q === sp).length;
  ok(
    'at least four of every animal in a day',
    all.every(d => KINDS.every(sp => count(d, sp) >= CARDS + 1)),
  );
  // somebody who always asks for whoever is missing can fill every card, whatever day it is
  const full = d => {
    const n = Object.fromEntries(KINDS.map(k => [k, 0]));
    for (const t of d) {
      const left = [...t];
      for (let i = 0; i < TICKETS; i++)
        n[left.splice(left.indexOf(left.reduce((a, b) => (n[b] < n[a] ? b : a))), 1)[0]]++;
    }
    return Math.min(...Object.values(n));
  };
  ok(
    'every day can fill all the cards',
    all.every(d => full(d) >= CARDS),
  );
  ok('drop-in days differ', new Set(days.map(String)).size > 290);
  ok(
    'and the same seed gives the same day',
    String(shape(P.guests(dropIns(5)))) === String(shape(P.guests(dropIns(5)))),
  );
  const many = days.map(d => [...KINDS].sort((a, b) => count(d, b) - count(d, a))[0]);
  ok(`who is everywhere changes from day to day: ${[...new Set(many)].join(', ')}`, new Set(many).size === 4);
  const rows = P.rows(P.guests(regulars()));
  ok(
    `the plan page has a row for every tram: ${rows.map(r => r[0]).join(' ')}`,
    rows.map(r => r[0]).join() === '4:00,3:20,2:40,2:00,1:20,0:40' && rows.every(r => r[1].length === SEATS),
  );
}

/* ---- the tram ---- */
{
  const S = createSim({}),
    seen = [];
  let most = 0;
  const at = [];
  while (!S.over) {
    for (const e of run(S, 1 / 60)) if (e.type === 'tram' && e.phase === 'stand') at.push(Math.round(S.time));
    most = Math.max(most, S.guests.length);
    if (S.tour.phase === 'stand') seen.push(passengers(S).length);
  }
  ok(`trams stand there every ${EVERY} seconds, by the clock: 0 ${at.join(' ')}`, at.join() === '40,80,120,160,200');
  ok('five in every tram, and never more about', most === SEATS && seen.every(n => n === SEATS));
  ok('with nobody asked, all thirty have had their tour', S.tour.rode === TRAMS * SEATS);
  ok('and nobody lost a heart or gets a rain check', !S.guests.some(g => g.hearts < 3 && !g.aboard) && S.score === 0);
}
{
  const S = createSim({});
  run(S, 0.5);
  ok(
    'nobody on the tram asks for anything',
    passengers(S).every(g => !g.scent && P.bubble(S, g) === false),
  );
  const g = passengers(S)[1],
    likes = g.likes;
  beside(S, g);
  ok('what they would like shows when you come over', P.bubble(S, g)?.icon === likes);
  const { seen } = ask(S, g.species),
    q = S.guests.find(g => !g.aboard);
  ok('one press, one ticket, one guest', S.tour.left === TICKETS - 1 && passengers(S).length === SEATS - 1);
  ok(
    'they hop down and come along',
    seen.some(e => e.type === 'alight') && q.scent === q.likes && (run(S, 1), q.state === 'follow' && q.y === 0),
  );
}
{
  // calling beside the tram: a wave, and no ticket spent
  const S = createSim({});
  run(S, 0.5);
  beside(S, passengers(S)[2]);
  run(S, 1 / 60, { y: true });
  run(S, 0.2);
  ok(
    'a call spends no ticket, and they wave back',
    S.tour.left === TICKETS && passengers(S).some(g => g.pose === 'wave'),
  );
}
{
  const S = createSim({});
  run(S, 0.5);
  for (const sp of ['panda', 'duck']) ask(S, sp);
  // the third needs free paws: the first two go off for a bath
  S.guests.filter(g => !g.aboard).forEach(g => Object.assign(g, { state: 'idle', leader: null, x: 6, z: 3 }));
  ask(S, 'capybara');
  ok('three tickets, and then none', S.tour.left === 0 && passengers(S).length === 2);
  until(S, 20, () => S.tour.phase === 'go');
  ok('it rides on a moment later', S.time < 8 && S.tour.phase === 'go');
  run(S, 0.1);
  ok(
    'and everybody on board waves',
    passengers(S).every(g => g.pose === 'wave'),
  );
  until(S, 45, () => S.tour.n === 1 && S.tour.phase === 'stand');
  ok('the next one brings three tickets, not more', S.tour.left === TICKETS && Math.abs(S.time - EVERY) < 0.2);
}
{
  const S = createSim({}),
    seen = until(S, 38, () => S.tour.phase === 'go');
  ok(
    'there is a last call before it leaves with tickets left',
    seen.some(e => e.type === 'lastCall') && Math.abs(S.time - leavesAt(S)) < 0.1,
  );
}

/* ---- the postcards ---- */
{
  ok(
    'three animals on a card pay a little, four a bit more, all five by far the most',
    WORTH[5] > 5 * WORTH[4] && WORTH[4] > WORTH[3],
  );
  ok('the tickets of a day are enough for every place', TRAMS * TICKETS >= CARDS * KINDS.length);
  const S = createSim({});
  run(S, 0.1);
  S.arriveIn = 1e9;
  const pts = [];
  for (const who of [['bunny'], ['bunny'], ['duck'], ['sheep'], ['capybara'], ['panda']]) {
    const before = S.score;
    shoot(S, ...who);
    pts.push(S.score - before);
  }
  ok(`a guest is 100, and a card on top: ${pts.join(' ')}`, pts.join() === '100,100,100,150,200,950');
  ok('a second bunny went on the second card', Object.keys(S.tour.cards[1]).join() === 'bunny');
  ok('the results count finished cards', String(P.results(S)[0]) === `Finished postcards,1 of ${CARDS}`);
  ok('and know what the empty places would have paid', P.missed(S)[0][0] === WORTH[5]);
  for (let i = 0; i < 2; i++) (shoot(S, ...KINDS.slice(0, 3)), shoot(S, ...KINDS.slice(3)));
  shoot(S, 'bunny');
  ok(
    'a full rack: nothing is missing, and nothing breaks',
    !missing(S).who.length && !P.missed(S).length && /All three/.test(P.praise(S)),
  );
}
{
  const S = createSim({});
  run(S, 0.5);
  ok('all five are missing in the morning', missing(S).k === 0 && missing(S).who.length === 5);
  ask(S, 'panda');
  ok(
    'whoever is invited is pencilled in at once',
    sketched(S)[0].panda.soon && !missing(S).who.includes('panda') && !S.tour.cards[0].panda,
  );
}

/* ---- the question before the last ticket ---- */
{
  const S = createSim({});
  run(S, 0.5);
  S.tour.cards[0] = { bunny: { photo: 0 } };
  const { seen } = ask(S, 'bunny');
  ok('a tap is fine while there are tickets to spare', S.tour.left === 2 && !seen.some(e => e.type === 'ask'));
  S.tour.left = 1;
  const g = passengers(S).find(g => g.species === 'bunny'),
    q = P.early(S, S.players[0], { act: 'invite', i: g.id });
  ok(`the last one asks: ${q}`, /^The postcard needs a .* instead\?$/.test(q));
  ask(S, 'bunny');
  ok('a tap does not spend it', S.tour.left === 1 && passengers(S).length === 4);
  ok(
    'somebody who is missing needs no question',
    P.early(S, S.players[0], { act: 'invite', i: passengers(S).find(g => g.species === 'panda').id }) === null,
  );
  ask(S, 'bunny', true);
  ok('holding does', S.tour.left === 0);
}

/* ---- the helper and the hints ---- */
for (const [name, set] of Object.entries(HELPER)) {
  const S = createSim({ roles: ['host', 'host'] }),
    b = createBot(1, set);
  const inv = [];
  while (!S.over) {
    const miss = missing(S).who;
    for (const e of run(S, 1 / 60, {}, b))
      if (e.type === 'alight') inv.push([miss.includes(e.species), e.left, S.time]);
  }
  const early = inv.filter(q => q[1] === 0);
  ok(
    `a ${name} helper asks for whoever is missing: ${inv.filter(q => q[0]).length} of ${inv.length}`,
    inv.length > 5 && inv.filter(q => q[0]).length >= inv.length * 0.7,
  );
  ok(
    `and leaves the last ticket to you for a while: ${early.map(q => Math.round(q[2] % EVERY)).join(' ') || 'always'}`,
    early.every(q => q[2] % EVERY > 13),
  );
  const first = inv.filter(q => q[1] === TICKETS - 1).map(q => q[2] % EVERY);
  ok(
    `and lets you choose first: ${first.map(q => q.toFixed(1)).join(' ')}`,
    first.length > 1 && Math.min(...first) >= 4,
  );
}
{
  // the game makes its hints once, before anybody has chosen a garden
  setLevel('springs');
  const h = createHints();
  setLevel('square');
  const S = createSim({});
  run(S, 0.5);
  h.ask(0);
  const tip = h.update(S, 1 / 60, [true, false], false)[0];
  ok(`the hint names somebody who is missing: ${tip?.text}`, /still needs a/.test(tip?.text));
}
{
  const S = createSim({}),
    bots = [createBot(0, HELPER.easy), createBot(1, HELPER.easy)];
  while (!S.over) step(S, [bots[0](S), bots[1](S)]);
  const n = S.tour.cards.filter(c => Object.keys(c).length === KINDS.length).length;
  ok(`two easy helpers alone: ${S.score}, ${n} finished cards`, n >= 1);
}
/* ---- the square ---- */
{
  ok(
    'nothing crosses the square, and nobody can step on the track',
    !L.streams.length && !L.tram && L.walls.some(w => w[0] - w[2] < -9 && w[0] + w[2] < -7),
  );
  const S = createSim({}),
    p = S.players[0];
  p.z = 2;
  run(S, 3, { mx: -1, mz: 0 });
  ok(`the kerb is as far as it goes: ${p.x.toFixed(2)}`, p.x > -7.3 && p.x < -6.2);
  const g = admit(S, ['bunny', 0, 'Bun', null, null], { x: -7.6, z: 4, state: 'idle' });
  run(S, 0.5);
  ok(`a guest who was pushed over it steps back: ${g.x.toFixed(2)}`, g.x > -7);
}
process.exit(f ? 1 : 0);
