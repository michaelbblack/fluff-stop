// The nap pile, checked without a browser. node tools/games/nap.mjs
import { LEVELS, setLevel } from '../../src/level.js';
import { create, createBot, energy, hint, lesson, step, tally } from '../../src/games/nap/rules.js';
import {
  FULL,
  KINDS,
  PAY,
  at,
  count,
  givers,
  heartsFor,
  lastGap,
  lie,
  spot,
  spots,
  squares,
} from '../../src/games/nap/grid.js';
import { makeGuest } from '../../src/games/nap/guests.js';
import { layDown } from '../../src/games/nap/rules.js';
import { dice } from '../../src/games/common.js';
import { HELPER as HELPERS } from '../../src/bot.js';
import { TRAITS } from '../../src/sim/rules.js';
import { grip, hand } from './nap-hand.mjs';
setLevel('nap');
let bad = 0;
const ok = (name, yes, more = '') => {
  if (!yes) bad++;
  console.log(`${yes ? 'ok  ' : 'FAIL'}  ${name}${more !== '' ? '  (' + more + ')' : ''}`);
};
const NONE = { mx: 0, mz: 0 };
/** Everything that must hold at any moment. Returns what is wrong, or ''. */
function wrong(S) {
  for (const o of [...S.players, ...S.guests])
    for (const k of ['x', 'z', 'y', 'heading', 'speed'])
      if (!Number.isFinite(o[k])) return `${k} of ${o.species || 'player'} is ${o[k]}`;
  if (!Number.isFinite(S.score)) return 'score';
  for (const p of S.players)
    if (p.x < -8.91 || p.x > 8.91 || p.z < -4.71 || p.z > 5.01) return `player outside at ${p.x}, ${p.z}`;
  const cells = new Array(60).fill(0);
  for (const g of S.guests) {
    if (g.at === 'asleep') {
      for (const [c, r] of squares(g.spot)) {
        if (cells[at(c, r)]) return 'two guests in one square';
        cells[at(c, r)] = g.id;
      }
      const f = heartsFor(g.species, lie(S.cells, g.spot), id => S.byId[id]);
      if (!g.paid && KINDS.some(k => g[k] !== (f[k] || !!g.kept[k]))) return 'hearts out of date';
      if (count(g) !== g.hearts) return 'hearts miscounted';
      if (!g.paid && !lie(S.cells, g.spot).open) return 'no gap, but has not paid';
    } else if (g.spot) return 'awake with a spot';
    if (g.at === 'led' && !S.players[g.leader].lead.includes(g.id)) return 'led by nobody';
    if ((g.at === 'porch' || g.at === 'arrive') && !S.porch.some(P => P.id === g.id)) return 'waiting nowhere';
  }
  if (cells.some((k, i) => k !== S.cells[i])) return 'squares do not match the sleepers';
  if (S.pays.reduce((a, n, k) => a + n * PAY[k], S.earned.full) !== S.score) return 'the score is not what was paid';
  if (S.free !== cells.filter(k => !k).length) return 'free squares miscounted';
  const led = S.players.flatMap(p => p.lead);
  if (new Set(led).size !== led.length || led.some(id => S.byId[id]?.at !== 'led')) return 'followers muddled';
  for (const P of S.porch) if (P.id && P.held) return 'cushion both taken and kept';
  if (S.guests.length > 80) return 'too many guests';
  for (const p of S.players) if (p.lines.length > 2) return 'too many lines';
  return '';
}
const lead = (S, p, species) => {
  const g = makeGuest(S, species, { at: 'led', leader: p.i });
  p.lead.push(g.id);
  return g;
};
/** Plays a day. drive(S) gives both inputs. */
function play(drive, o = {}, each) {
  const S = create(o);
  let err = '',
    last = 0,
    n = 0,
    gap = 0;
  while (!S.over) {
    step(S, drive(S));
    each?.(S);
    if (S.tucks !== n) {
      n = S.tucks;
      gap = Math.max(gap, S.time - last);
      last = S.time;
    }
    S.events.length = 0;
    if (!err && S.tick % 7 === 0) err = wrong(S);
    if (err) break;
  }
  return { S, err, gap: Math.max(gap, S.time - last) };
}
const bots = o => {
  const b = [0, 1].map(i => createBot(i, o));
  return S => b.map(f => f(S));
};
const { easy: HELPER, ...FASTER } = HELPERS;

/* the rules, one by one */
{
  const S = create({}),
    put = (s, turn, c, r) => {
      const g = makeGuest(S, s);
      layDown(S, g, spot(s, turn, c, r));
      return g;
    };
  const a = put('bunny', 0, 0, 0),
    b = put('bunny', 0, 1, 0);
  ok('friends side by side win a heart each', a.hearts === 1 && b.hearts === 1 && a.friend);
  const d = put('duck', 1, 0, 1);
  ok(
    'no gap on any side: they pay there and then. The edge is no gap, an open side is one',
    a.paid && !b.paid && !d.paid && S.score === PAY[1] && S.pays.join() === '0,1,0,0',
    S.score,
  );
  const paid = S.events.filter(e => e.type === 'paid');
  ok(
    'and the screen is told',
    paid.length === 1 && paid[0].g === a.id && paid[0].pts === PAY[1] && paid[0].hearts === 1,
  );
  const s = put('sheep', 0, 1, 1);
  ok('a sheep is a pillow for whoever lies right beside it', b.pillow && d.pillow && !s.hearts);
  ok('hearts are settled once somebody has paid', a.hearts === 1);
  const c = put('capybara', 0, 3, 2);
  ok('a capybara warms along its sides, not across a corner', s.warm && c.pillow && !b.warm && !d.warm);
  for (let k = 0; k < 60 * 12 && S.guests.includes(a); k++) step(S, [NONE, NONE]);
  ok(
    'whoever has paid gets up after a while and leaves room, and pays nothing more',
    S.cells[0] === 0 && !S.guests.includes(a) && S.score === PAY[1],
  );
  ok('a heart once won stays, also when who gave it has got up', b.friend && b.hearts === 2 && !wrong(S), wrong(S));
}
{
  // the same rule for everybody: own kind, a sheep, a capybara. So one of its own kind is worth two hearts to a sheep and to a capybara
  const hearts = (one, ...others) => {
    const S = create({}),
      lay = (s, ...q) => {
        const g = makeGuest(S, s);
        layDown(S, g, spot(s, 0, ...q));
        return g;
      },
      g = lay(one, 4, 2),
      { w } = g.spot;
    others.forEach((s, k) => (k ? lay(s, 4 + w, 2) : lay(s, 4, 0)));
    return g.hearts;
  };
  const best = ['bunny', 'duck', 'sheep', 'capybara'].map(s => [
    s,
    hearts(s, 'sheep'),
    hearts(s, 'capybara'),
    hearts(s, 'sheep', 'capybara'),
  ]);
  ok(
    'every kind can have three hearts',
    best.map(b => b.slice(1).join('')).join() === '112,112,213,123',
    best.map(b => b.join(' ')).join(', '),
  );
}
{
  // one tuck that closes in three: one after another, the newcomer last, and each of them once
  const S = create({});
  for (const [c, r] of [
    [1, 0],
    [0, 1],
    [2, 1],
    [1, 2],
    [0, 0],
    [2, 0],
  ])
    layDown(S, makeGuest(S, 'bunny'), spot('bunny', 0, c, r));
  S.events.length = 0;
  const g = makeGuest(S, 'bunny');
  layDown(S, g, spot('bunny', 0, 1, 1), S.players[0]);
  const paid = S.events.filter(e => e.type === 'paid');
  ok(
    'several who pay for one tuck come one after another, the newcomer last',
    paid.length === 2 && paid.map(e => e.k).join() === '0,1' && paid[1].g === g.id && !S.players[0].last,
    paid.map(e => `${e.k}: +${e.pts}`).join(', '),
  );
}
{
  const S = create({}),
    lay = (c, r) => layDown(S, makeGuest(S, 'bunny'), spot('bunny', 0, c, r));
  lay(0, 0);
  const none = lastGap(S.cells, spot('bunny', 0, 0, 0));
  lay(1, 0);
  ok('the last gap beside somebody is known', none === -1 && lastGap(S.cells, spot('bunny', 0, 0, 0)) === at(0, 1));
}
{
  // from 3:20 on nobody gets up, the ladder stays the same, and a full quilt pays once
  const S = create({});
  S.time = 201;
  const g = makeGuest(S, 'bunny');
  layDown(S, g, spot('bunny', 0, 0, 0));
  layDown(S, makeGuest(S, 'duck'), spot('duck', 1, 1, 0));
  layDown(S, makeGuest(S, 'bunny'), spot('bunny', 0, 0, 1));
  const early = S.score;
  while (S.time < 220) step(S, [NONE, NONE]);
  ok(
    'late in the day everybody stays, and is paid for just the same',
    g.at === 'asleep' && early === PAY[1] && S.score === early,
    early,
  );
  for (const q of spots(S.cells, 'bunny')) layDown(S, makeGuest(S, 'bunny'), q);
  const before = S.score;
  while (!S.over) step(S, [NONE, NONE]);
  ok('a full quilt pays one round sum', S.score === before + FULL && S.earned.full === FULL && !wrong(S), wrong(S));
}
/* the same buttons make the same day */
{
  const day = () => {
    const { S } = play(bots());
    return JSON.stringify([S.score, S.tick, S.players.map(p => [p.x, p.z]), S.cells]);
  };
  ok('same inputs, same day', day() === day());
}
/* random buttons */
{
  let err = '',
    acts = 0;
  for (let seed = 0; seed < 5 && !err; seed++) {
    const roll = dice(seed + 77),
      I = [{ ...NONE }, { ...NONE }];
    const traits = [Object.keys(TRAITS)[(seed * 2) % 11], Object.keys(TRAITS)[(seed * 2 + 7) % 11]];
    const { S, err: e } = play(
      S => {
        for (const q of I)
          if (roll() < 0.05) {
            const h = roll() * 6.3,
              m = roll() < 0.2 ? 0 : 1;
            Object.assign(q, {
              mx: Math.sin(h) * m,
              mz: Math.cos(h) * m,
              a: roll() < 0.45,
              x: roll() < 0.2,
              b: roll() < 0.1,
              y: roll() < 0.15,
            });
          }
        S.tapWork = seed % 2 === 1;
        return I;
      },
      { seed, traits },
    );
    err = e;
    acts += S.tucks;
  }
  ok('five days of random buttons stay in order', !err, err || acts + ' tucked');
}
/* bots */
{
  const { S, err, gap } = play(bots());
  ok(
    'two keen helpers play a full day',
    !err && S.score > 14000 && S.score < 25000,
    `${S.score}, ${S.tucks} tucked, longest wait ${gap.toFixed(1)}s ${err}`,
  );
  const e = play(bots({ ...HELPER, as: '' }));
  ok(
    'two who take their time play a decent day',
    !e.err && e.S.score > 7000,
    `${e.S.score}, longest wait ${e.gap.toFixed(1)}s ${e.err}`,
  );
  const T = tally(S),
    num = t => +String(t).replace(/\D/g, '');
  ok(
    'the page at the end adds up to the score',
    T.lines.reduce((a, l) => a + num(l[1]), 0) === S.score && T.lines.length <= 6 && !T.left.length,
    T.lines.map(l => l[1]).join(' + '),
  );
  ok(
    'it has a tip with a number in it, and a badge for a full quilt only',
    /\d/.test(T.note) && !!T.patch === !S.free,
    T.note,
  );
  ok('nothing in the results is missing', T.title && T.caption && T.lines.every(l => l[0] && l[1] !== undefined));
}
/* a helper beside different people */
{
  const roll = dice(4);
  let m = { mx: 0, mz: 0 };
  const people = {
    'somebody idle': () => NONE,
    'somebody wandering': S => {
      if (S.tick % 50 === 0) {
        const h = roll() * 6.3;
        m = { mx: Math.sin(h), mz: Math.cos(h) };
      }
      return m;
    },
    'a button masher': S => {
      if (S.tick % 20 === 0)
        m = {
          mx: roll() * 2 - 1,
          mz: roll() * 2 - 1,
          a: roll() < 0.6,
          x: roll() < 0.4,
          y: roll() < 0.3,
          b: roll() < 0.3,
        };
      return m;
    },
    'somebody holding a guest and dithering': S => ({
      mx: S.time < 3 ? -1 : Math.sin(S.time),
      mz: S.time < 1 ? -0.6 : 0.1,
      a: S.time > 2 && S.time < 6 && S.tick % 30 < 3,
    }),
  };
  for (const [k, f] of Object.entries(people)) {
    const b = createBot(1, HELPER);
    let still = 0,
      most = 0,
      woke = 0;
    const { S, err } = play(
      S => [f(S), b(S)],
      { seed: 0 },
      S => {
        const p = S.players[1];
        still = p.speed < 0.15 && !p.work ? still + 1 / 60 : 0;
        if (!S.full) most = Math.max(most, still);
        woke += S.events.filter(e => e.type === 'cuddled' && e.p === 1).length;
      },
    );
    ok(
      `helper beside ${k} keeps busy`,
      !err && most < 7 && S.players[1].tucks > 15 && !woke,
      `${S.score}, helper tucked ${S.players[1].tucks}, stood still ${most.toFixed(1)}s ${err}`,
    );
  }
}
{
  // company for somebody who only watches, a real partner for somebody who plays
  const [one, two] = LEVELS.nap.stars,
    days = [0, 1, 2, 3],
    person = seed => hand(0, { think: 1.5, whim: 10, seed: seed + 1 }),
    idle = days.flatMap(seed =>
      [0, 1].map(i => {
        const b = createBot(i, HELPER);
        return play(S => (i ? [NONE, b(S)] : [b(S), NONE]), { seed }).S.score;
      }),
    ),
    sum = f => days.reduce((a, seed) => a + play(f(seed), { seed }).S.score, 0) / days.length,
    alone = sum(seed => {
      const h = person(seed);
      return S => [h(S), NONE];
    }),
    both = sum(seed => {
      const h = person(seed),
        b = createBot(1, HELPER);
      return S => [h(S), b(S)];
    });
  for (const [k, how] of Object.entries(FASTER)) {
    const got = days.map(seed => {
      const b = createBot(1, how);
      return play(S => [NONE, b(S)], { seed }).S.score;
    });
    ok(`nor does the ${k} one`, Math.max(...got) < two, got.join(' '));
  }
  ok(
    'a gentle helper does not win two stars alone',
    Math.min(...idle) > one && Math.max(...idle) < two,
    idle.join(' '),
  );
  ok(
    'it is a real help to somebody who plays',
    both > alone * 1.15,
    `${Math.round(alone)} alone, ${Math.round(both)} together`,
  );
}
/* pretend people with late eyes and wobbly thumbs */
for (const [k, o] of Object.entries({
  'on a pad': { think: 1.5, whim: 10 },
  'on four keys': { think: 1.5, whim: 10, keys: true },
})) {
  // three days: a single one is a matter of luck
  const days = [0, 1, 2].map(seed => {
      const h = [0, 1].map(i => hand(i, { ...o, seed: seed + 3 }));
      return { h, ...play(S => h.map(f => f(S)), { seed }) };
    }),
    logs = days.flatMap(d => d.h.map(f => f.log)),
    err = days.map(d => d.err).join(''),
    trips = logs.flatMap(l => l.trips).sort((a, b) => a - b),
    right = logs.reduce((a, l) => a + l.right, 0),
    all = right + logs.reduce((a, l) => a + l.wrong, 0);
  ok(
    `people ${k} get guests where they mean to`,
    !err && right / all > 0.75 && trips[(trips.length * 0.9) | 0] < 6,
    `${all} tucked, ${Math.round((100 * right) / all)}% where meant, 9 in 10 within ${trips[(trips.length * 0.9) | 0].toFixed(1)}s ${err}`,
  );
}
/* drop-in days */
{
  const out = [];
  let err = '',
    gap = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const r = play(bots({ think: 0.6 }), { seed });
    err ||= r.err;
    gap = Math.max(gap, r.gap);
    out.push(r.S.score);
  }
  ok(
    'drop-in days 1 to 20 are all playable',
    !err && Math.min(...out) > 9000 && gap < 15,
    `${Math.min(...out)} to ${Math.max(...out)}, longest wait ${gap.toFixed(1)}s ${err}`,
  );
}
/* two pairs of paws */
{
  const time = (help, trait) => {
    const S = create({ traits: [trait, null] }),
      g = makeGuest(S, 'capybara', { at: 'led', leader: 0 }),
      [p, o] = S.players;
    p.lead.push(g.id);
    Object.assign(p, { x: 0, z: 1, heading: Math.PI });
    Object.assign(o, { x: 1.6, z: 0.5 });
    let t = 0;
    while (g.at !== 'asleep' && t++ < 300) step(S, [{ a: t > 5 }, { a: help && t > 8 }]);
    return t / 60;
  };
  const alone = time(false),
    both = time(true);
  ok(
    'a capybara goes down faster with two',
    alone > 1.5 && both < 0.9,
    `${alone.toFixed(2)}s alone, ${both.toFixed(2)}s together, ${time(false, 'marmalade').toFixed(2)}s Marmalade`,
  );
}
/* waking and putting back */
{
  const S = create({}),
    p = S.players[0],
    g = makeGuest(S, 'bunny');
  layDown(S, g, spot('bunny', 0, 5, 2));
  Object.assign(p, { x: 0.6, z: -0.7, heading: Math.PI });
  for (let k = 0; k < 40; k++) step(S, [NONE, NONE]);
  const quiet = !p.lines.length;
  for (let k = 0; k < 110; k++) step(S, [{ x: true }, NONE]);
  ok('holding X cuddles a sleeper awake, unasked', quiet && p.lead[0] === g.id && !S.cells[at(5, 2)]);
  // every cushion has been taken again: still a way to be rid of a guest
  const P = S.porch[1];
  Object.assign(p, { x: P.x + 1.1, z: P.z, heading: -Math.PI / 2, vx: 0, vz: 0 });
  for (let k = 0; k < 150; k++) step(S, [NONE, NONE]);
  const both = p.lines.map(l => l.b).join('');
  step(S, [{ x: true }, NONE]);
  ok('a guest without a cushion may go home', both === 'ax' && !p.lead.length && g.at === 'leaving' && !wrong(S), both);
}
{
  const S = create({}),
    p = S.players[0],
    P = S.porch[1],
    tap = () => {
      for (let k = 0; k < 40; k++) step(S, [{ a: k > 25 && k < 30, mx: k < 3 ? -0.3 : 0 }, NONE]);
    };
  Object.assign(p, { x: P.x + 1.1, z: P.z, heading: -Math.PI / 2 });
  tap();
  const id = p.lead[0],
    first = p.lines[0]?.say;
  tap();
  const kept = p.lead[0] === id;
  for (let k = 0; k < 90; k++) step(S, [NONE, NONE]);
  const later = p.lines[0]?.label;
  tap();
  ok(
    'A picks up, A again at once does no harm, and after a while it sits them back down',
    id && first === 'Onto the quilt' && kept && later === 'Sit back down' && !p.lead.length && P.id === id && !wrong(S),
    [first, later, wrong(S)].join(', '),
  );
}
/* gifts: useful, none decisive */
{
  const score = traits =>
      [...Array(7).keys()].reduce((a, seed) => a + play(bots({ think: 0.8 }), { seed, traits }).S.score, 0) / 7,
    base = score([null, null]),
    all = ['bee', 'kiko', 'crumpet', 'marmalade', 'ranger'].map(t => [t, Math.round((100 * score([t, t])) / base)]);
  ok(
    'no gift runs away with the day',
    all.every(([, v]) => v > 65 && v < 130),
    all.map(a => a.join(' ')).join(', '),
  );
}
/* how people hold the button, and how much thinking matters */
{
  const pair = (o, seed, how) => {
    const h = [0, 1].map(i => hand(i, { think: 1, late: 0.3, wobble: 0.15, ...o, seed: seed + 1 })),
      f = how ? h.map(k => grip(k, how)) : h;
    let before = 0;
    const r = play(
      S => f.map(k => k(S)),
      { seed },
      S => {
        if (!S.over) before = S.score;
      },
    );
    return { ...r, last: (r.S.score - before) / r.S.score };
  };
  for (const how of ['hold', 'tap']) {
    const { S, err } = pair({ lazy: true }, 0, how);
    ok(
      `people who ${how} A all day still tuck guests in`,
      !err && Math.min(...S.players.map(p => p.tucks)) >= 10,
      S.tucks,
    );
  }
  const days = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    mean = a => a.reduce((x, y) => x + y, 0) / a.length,
    lazy = days.map(s => pair({ lazy: true }, s)),
    plan = days.map(s => pair({}, s)),
    [l, p] = [lazy, plan].map(a => Math.round(mean(a.map(r => r.S.score))));
  ok('choosing where pays: the first spot that comes along earns under 70%', l < 0.7 * p, `${l} against ${p}`);
  const [, , three, four] = LEVELS.nap.stars;
  ok(
    'the average careless day stays under three stars, and none gets four',
    l < three && lazy.every(r => r.S.score < four),
    lazy.map(r => r.S.score).join(' '),
  );
  const slow = days.map(s => pair({ think: 3 }, s).S.score);
  ok(
    'a pair who understand it but are not quick get three stars on most days',
    slow.filter(v => v >= three).length >= 7,
    slow.join(' '),
  );
  ok(
    'the last moment does not decide the day',
    mean([...lazy, ...plan].map(r => r.last)) < 0.15,
    `${Math.round(100 * mean(lazy.map(r => r.last)))}% and ${Math.round(100 * mean(plan.map(r => r.last)))}% of the score`,
  );
}
/* what the place promises is what is paid */
{
  let tucks = 0,
    off = 0,
    broken = 0,
    err = '';
  const sum = a => a.reduce((n, k) => n + PAY[k.hearts], 0);
  for (let seed = 0; seed < 8; seed++) {
    const h = [0, 1].map(i => hand(i, { think: 1, late: 0.3, wobble: 0.15, seed: seed + 1 })),
      first = [0, 0],
      now = [0, 0],
      busy = [null, null];
    const r = play(
      S => {
        S.players.forEach((p, i) => {
          const w = p.work?.kind === 'tuck' && !p.work.help ? p.work : null;
          now[i] = w ? sum(p.ghost.pays) : 0;
          if (w && w !== busy[i]) first[i] = now[i];
          busy[i] = w;
        });
        return h.map(f => f(S));
      },
      { seed },
      S => {
        // two at the very same moment: the second one's numbers were already different
        const done = S.events.filter(e => e.type === 'tucked');
        if (done.length !== 1) return;
        const { p } = done[0],
          got = S.events.filter(e => e.type === 'paid').reduce((n, e) => n + e.pts, 0);
        tucks++;
        if (got !== now[p]) off++;
        if (got < first[p]) broken++;
      },
    );
    err ||= r.err;
  }
  ok(
    'a tuck pays what the place promised',
    !err && tucks > 300 && !off && broken <= tucks * 0.01,
    `${tucks} tucks, ${off} other than shown, ${broken} less than at the press ${err}`,
  );
}
/* the other one is quicker */
{
  const S = create({}),
    [p, o] = S.players,
    b = lead(S, p, 'bunny');
  Object.assign(p, { x: 0, z: 0, heading: Math.PI });
  Object.assign(o, { x: 1.4, z: -1, heading: -Math.PI / 2 });
  for (let k = 0; k < 60 && b.at !== 'asleep'; k++) step(S, [{ a: k > 5 }, NONE]);
  const at0 = b.spot;
  Object.assign(o, { x: at0.x + 0.7, z: at0.z, heading: -Math.PI / 2 });
  for (let k = 0; k < 20; k++) step(S, [NONE, { x: true }]);
  const cuddling = o.work?.g === b.id;
  step(S, [{ x: true }, { x: true }]);
  let err = '';
  try {
    for (let k = 0; k < 120; k++) step(S, [NONE, { x: true }]);
  } catch (e) {
    err = e.message;
  }
  ok(
    'undo while the other one cuddles the same guest does no harm',
    cuddling && !err && p.lead[0] === b.id && !o.work && !wrong(S),
    err || wrong(S),
  );
}
{
  const S = create({}),
    [p, o] = S.players,
    b = makeGuest(S, 'bunny');
  layDown(S, b, spot('bunny', 0, 0, 0), p);
  const offered = p.last?.g === b.id;
  layDown(S, makeGuest(S, 'duck'), spot('duck', 0, 1, 0), o);
  const open = p.last?.g === b.id;
  layDown(S, makeGuest(S, 'duck'), spot('duck', 1, 0, 1), o);
  ok('undo is no longer offered once the other one has made that guest pay', offered && open && b.paid && !p.last);
}
/* two who want the same squares, second thoughts, handing over */
{
  let elsewhere = 0,
    told = 0;
  for (let late = 0; late < 24; late++) {
    const S = create({}),
      [p, o] = S.players;
    lead(S, p, 'bunny');
    const g = lead(S, o, 'bunny');
    Object.assign(p, { x: -0.45, z: -0.2, heading: Math.PI / 2 });
    Object.assign(o, { x: 1.65, z: -0.2, heading: -Math.PI / 2 });
    for (let k = 0; k < 20; k++) step(S, [NONE, NONE]);
    const same = p.ghost.cells.join() === o.ghost.cells.join();
    for (let k = 0; k < 50; k++) step(S, [{ a: true }, { a: k > late }]);
    if (!same || g.at === 'asleep') elsewhere++;
    if (S.events.some(e => e.type === 'taken' && e.p === 1)) told++;
  }
  ok(
    'the slower of two is told, not tucked in elsewhere',
    !elsewhere && told === 24,
    `${elsewhere} elsewhere, ${told} told`,
  );

  const S = create({}),
    p = S.players[0],
    b = lead(S, p, 'bunny'),
    n = makeGuest(S, 'bunny');
  layDown(S, n, spot('bunny', 0, 0, 0));
  Object.assign(p, { x: -5.4, z: -1, heading: Math.PI });
  for (let k = 0; k < 60 && b.at !== 'asleep'; k++) step(S, [{ a: k > 5 }, NONE]);
  const heart = n.hearts === 1 && b.spot.r === 1;
  step(S, [NONE, NONE]);
  step(S, [{ x: true }, NONE]);
  ok(
    'a tap of X takes the last tuck back, heart and all',
    heart && p.lead[0] === b.id && !n.hearts && !wrong(S),
    wrong(S),
  );

  const o = S.players[1];
  Object.assign(o, { x: p.x + 1.2, z: p.z, heading: -Math.PI / 2 });
  for (let k = 0; k < 20; k++) step(S, [NONE, NONE]);
  const offer = o.lines[0]?.label;
  step(S, [NONE, { a: true }]);
  ok(
    'A takes over the guest the other one leads',
    offer === `Take ${b.name}` && o.lead[0] === b.id && !wrong(S),
    offer,
  );
}
{
  // tuck, X, tuck, X: a tuck that somebody has paid for stays, so nobody pays twice
  const S = create({}),
    p = S.players[0],
    paid = {};
  let twice = 0;
  layDown(S, makeGuest(S, 'bunny'), spot('bunny', 0, 1, 0));
  layDown(S, makeGuest(S, 'bunny'), spot('bunny', 0, 0, 1));
  lead(S, p, 'bunny');
  Object.assign(p, { x: -5.4, z: -2.2, heading: Math.PI });
  for (let k = 0; k < 60 * 20; k++) {
    step(S, [{ a: k % 80 < 60 && k > 5, x: k % 80 > 64 }, NONE]);
    for (const e of S.events) if (e.type === 'paid') twice += (paid[e.g] = (paid[e.g] || 0) + 1) > 1;
    S.events.length = 0;
  }
  ok(
    'a tuck that somebody has paid for cannot be taken back and paid again',
    S.score > 0 && !twice && !wrong(S),
    S.score,
  );
}
{
  // full quilt, late, a guest still at somebody's heels
  const S = create({});
  Object.assign(S, { time: 205, stay: true });
  for (let r = 0; r < 6; r++) for (let c = 0; c < 10; c++) layDown(S, makeGuest(S, 'bunny'), spot('bunny', 0, c, r));
  S.players[1].lead.push(makeGuest(S, 'duck', { at: 'led', leader: 1 }).id);
  const b = createBot(1),
    said = hint(S, 1).text;
  while (!S.over) step(S, [{ a: true }, b(S)]);
  ok('a full quilt can always say good night', S.time < 210 && /good night/.test(said), said);
}
{
  const S = create({ traits: ['bee', null] }),
    p = S.players[0];
  p.lead.push(makeGuest(S, 'capybara', { at: 'led', leader: 0 }).id);
  Object.assign(p, { x: 0, z: 1, heading: Math.PI });
  Object.assign(S.players[1], { x: 8, z: 4 });
  for (let k = 0; k < 200; k++) step(S, [{ a: k > 5 }, NONE]);
  ok('a gift never reports lost time', S.events.find(e => e.type === 'gift')?.sec > 0);
}
{
  // names: never two of the same kind and name waiting or led at once
  let twice = 0;
  play(bots(), {}, S => {
    if (S.tick % 60) return;
    const n = S.guests.filter(g => g.at === 'porch' || g.at === 'led').map(g => g.species + g.name);
    if (new Set(n).size < n.length) twice++;
  });
  ok('nobody waiting shares a name with another of their kind', !twice, twice);
}
/* hints and music */
{
  // the words count the hearts right: a sheep beside a sheep has two
  const say = (one, ...beside) => {
    const S = create({});
    // little is free but the corner, with these beside it
    beside.forEach((s, k) => layDown(S, makeGuest(S, s), spot(s, 0, k ? 0 : 2, k ? 2 : 0)));
    S.cells = S.cells.map((id, n) => id || (n === 4 || (n % 10 < 2 && n < 30) ? 0 : 999));
    S.byId[999] = { id: 999, species: 'duck', at: 'asleep', paid: true, hearts: 0, spot: spot('duck', 0, 8, 4) };
    lead(S, S.players[0], one);
    return hint(S, 0).text;
  };
  const got = [say('sheep', 'sheep'), say('sheep', 'capybara')];
  ok('a hint counts the hearts right', /two hearts/.test(got[0]) && !/two hearts/.test(got[1]), got.join(' | '));
}
{
  const seen = new Set();
  let odd = '';
  play(bots(HELPER), {}, S => {
    if (S.tick % 40) return;
    for (const i of [0, 1]) {
      const h = hint(S, i);
      if (h) seen.add(h.text.split(' ')[0]);
      if (h && (!h.text || (h.x !== undefined && !(Math.abs(h.x) < 9 && Math.abs(h.z) < 6)))) odd = JSON.stringify(h);
      if (!h && !S.players[i].work && !S.over) odd = 'nothing to say';
    }
    const e = energy(S);
    if (!(e >= 0 && e <= 1)) odd = 'energy ' + e;
  });
  ok('there is always a sensible hint', !odd && seen.has('Fetch') && seen.has('Tuck'), odd || [...seen].join(', '));
}
{
  // two pairs of empty paws are never sent to the same cushion while two guests fit
  let same = 0,
    asked = 0,
    muddled = 0;
  const look = S => {
    if (!S.players.every(p => !p.lead.length && !p.work) || S.over) return;
    const fit = S.porch.filter(P => P.id && spots(S.cells, S.byId[P.id].species).length).length;
    if (fit < 2) return;
    const [a, b] = [0, 1].map(i => hint(S, i));
    asked++;
    if (a.x === b.x && a.z === b.z) same++;
    if (a.text === b.text) muddled++;
  };
  for (let seed = 0; seed < 21; seed++) {
    const S = create({ seed });
    for (let k = 0; k < 240; k++) step(S, [NONE, NONE]);
    look(S);
  }
  play(bots(), {}, S => S.tick % 15 || look(S));
  play(bots(HELPER), { seed: 3 }, S => S.tick % 15 || look(S));
  ok('two idle players are sent to two different guests', asked > 60 && !same && !muddled, `${asked} times`);
}
{
  // the threads from a ghost's hearts lead to somebody who really gives them
  let odd = 0,
    seen = 0;
  play(bots(), {}, S => {
    if (S.tick % 20) return;
    for (const p of S.players) {
      const G = p.ghost,
        g = S.byId[G?.g];
      if (!G?.ok || g?.at !== 'led' || G.rev !== S.rev) continue;
      const of = id => S.byId[id],
        L = lie(S.cells, G.spot),
        f = heartsFor(g.species, L, of),
        w = givers(g.species, G.spot, L, of);
      seen++;
      for (const k of ['friend', 'pillow', 'warm']) if (!!w[k] !== f[k]) odd++;
    }
  });
  ok('every heart in a ghost has somebody who gives it', seen > 50 && !odd, `${seen} ghosts`);
}
/* the lesson */
function learn(people, drive, limit) {
  const C = lesson({ roles: ['host', 'host'], traits: [null, null], people });
  let t = 0,
    err = '',
    words = 0;
  while (!C.done && t < limit && !err) {
    t += 1 / 60;
    C.before();
    const I = drive(C, t);
    if (C.done) break;
    step(C.S, I);
    C.after(C.S.events);
    C.S.events.length = 0;
    if (C.now) words = Math.max(words, C.now.text.split(' ').length);
    err = wrong(C.S);
  }
  return { C, t, err, words };
}
function pupil(i, think) {
  let wait = 1;
  return C => {
    const p = C.S.players[i],
      I = { mx: 0, mz: 0 },
      m = C.now?.marks.find(q => q.p < 0 || q.p === i);
    if (p.work) return { ...I, a: true };
    if (wait > 0) {
      wait -= 1 / 60;
      return I;
    }
    if (!m) return I;
    const dx = m.x - p.x,
      dz = m.z - p.z,
      d = Math.hypot(dx, dz),
      led = p.lead.length,
      G = p.ghost,
      act = b => {
        wait = think;
        return { ...I, [b]: true };
      };
    if (led ? G?.ok && Math.hypot(G.x - m.x, G.z - m.z) < 0.7 : p.pick) return act('a');
    // too close: step back and look again
    const k = led && d < 0.7 ? -1 : 1;
    return { mx: (k * dx) / d, mz: (k * dz) / d };
  };
}
for (const [k, who] of [
  ['one pupil', [0]],
  ['the second pupil alone', [1]],
  ['two pupils', [0, 1]],
]) {
  const ps = who.map(i => [i, pupil(i, 1.2)]),
    r = learn(
      who,
      C => {
        const I = [NONE, NONE];
        for (const [i, f] of ps) I[i] = f(C);
        return I;
      },
      90,
    );
  ok(
    `the lesson works for ${k}`,
    r.C.done && !r.err && r.words <= 18,
    `${r.t.toFixed(0)}s, ${r.words} words at most ${r.err} ${r.C.done ? '' : r.C.now.key}`,
  );
}
{
  const roll = dice(9),
    I = [{ ...NONE }, { ...NONE }];
  const r = learn(
    [0, 1],
    (C, t) => {
      for (const q of I)
        if (roll() < 0.05)
          Object.assign(q, {
            mx: roll() * 2 - 1,
            mz: roll() * 2 - 1,
            a: roll() < 0.6,
            x: roll() < 0.2,
            y: roll() < 0.3,
          });
      if (Math.floor(t / 40) !== Math.floor((t - 1 / 60) / 40)) C.skip();
      return I;
    },
    260,
  );
  ok('random buttons and skipping get through the lesson', r.C.done && !r.err, `${r.t.toFixed(0)}s ${r.err}`);
}
// pupils with ideas of their own: the lesson has to go on whatever they do, and say something about it
function stubborn(i, how) {
  const roll = dice(31 + i);
  let wait = 1,
    aim = null,
    lead0 = 0,
    mood = false; // a cuddle after every tuck
  return C => {
    const S = C.S,
      p = S.players[i],
      I = { mx: 0, mz: 0 },
      led = p.lead.length;
    if (p.work) return { ...I, [p.work.kind === 'cuddle' ? 'x' : 'a']: true };
    if ((wait -= 1 / 60) > 0) return I;
    if (led !== lead0) aim = null;
    lead0 = led;
    if (led) mood = how === 'cuddler';
    if (led || (mood && C.now.key !== 'tuck')) aim ||= { x: roll() * 10 - 5, z: roll() * 6 - 3.8 };
    const m = (led || aim ? aim : null) || C.now.marks[0];
    if (!m) return I;
    const dx = m.x - p.x,
      dz = m.z - p.z,
      d = Math.hypot(dx, dz) || 1;
    if (!led && p.pick) return ((wait = 0.6), { ...I, a: true });
    if (d < 0.6) {
      aim = null;
      if (!led) mood = false;
      wait = 0.5;
      return { ...I, a: !!led, x: !led };
    }
    return { mx: dx / d, mz: dz / d };
  };
}
for (const how of ['who tucks in anywhere', 'cuddler'])
  for (const who of [[0], [1], [0, 1]]) {
    const ps = who.map(i => [i, stubborn(i, how)]),
      cards = new Set(),
      r = learn(
        who,
        C => {
          cards.add(C.now.text);
          const I = [NONE, NONE];
          for (const [i, f] of ps) I[i] = f(C);
          return I;
        },
        240,
      );
    ok(
      `the lesson lets a pupil through ${how === 'cuddler' ? 'who cuddles sleepers awake' : how} (${who.join(' and ')})`,
      r.C.done && !r.err,
      `${r.t.toFixed(0)}s, ${r.C.S.tucks} tucked in ${r.err} ${r.C.done ? '' : r.C.now.key}`,
    );
    if (how !== 'cuddler')
      ok(
        'and says so',
        [...cards].some(c => /not the gap/.test(c)),
      );
  }
ok(
  'the planning page shows what is really paid',
  LEVELS.nap.page.rungs.every(([n, pts]) => PAY[n] === pts),
);
ok('every spot on an empty quilt is offered', spots(new Array(60).fill(0), 'capybara').length === 8 * 5 + 9 * 4);
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
