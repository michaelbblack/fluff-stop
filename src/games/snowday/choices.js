// What there is to do and what it is worth: every ball still missing, the roads, cuddles, a big ball to lean on. The helper picks from it, and so do the hints.
import { clamp, dist } from '../common.js';
import { NEED, ballOf, growing, pace } from './balls.js';
import * as pays from './friends.js';
import { UNIT, openOnes, ringOf } from './friends.js';
import { far, field, starts, white, whiteness } from './plan.js';
// the weights below were found with small numbers, and only their ratio counts
const small = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v / UNIT])),
  BALL = small(pays.BALL),
  WHOLE = small(pays.WHOLE),
  VISIT = small(pays.VISIT);

// Which of the two is a bot was last seen on which tick, and what size it is after. Kept beside the day, so the day itself stays clean.
const driven = new WeakMap();
export const seat = (S, i) => (
    driven.has(S) ||
      driven.set(
        S,
        [0, 1].map(() => ({ tick: -9, size: -1, lane: 0 })),
      ),
    driven.get(S)[i]
  ),
  isBot = (S, i) => S.tick - seat(S, i).tick < 3,
  aims = (S, i) => (isBot(S, i) ? seat(S, i).size : -1);
const SIZE_SHARE = f => f.slots.reduce((a, s) => a + NEED[s.size], 0);
/** Every ball still missing at the open spots, with who is already on it. */
export function missing(S, me) {
  const D = [];
  for (const f of openOnes(S))
    for (let k = f.n; k < f.slots.length; k++) D.push({ f, k, size: f.slots[k].size, by: null, ahead: k - f.n });
  const claim = (b, size, who) => {
    const d = D.filter(q => !q.by && q.size === size).sort(
      (a, c) => a.ahead * 4 + dist(a.f, b) - c.ahead * 4 - dist(c.f, b),
    )[0];
    if (d) d.by = { b, who };
    return d;
  };
  const o = S.players[1 - me],
    theirs = ballOf(S, o);
  // what the other one is rolling counts as spoken for, at the size it is heading for
  if (theirs && !theirs.by.includes(me)) {
    const s = Math.max(theirs.size, theirs.goal, aims(S, 1 - me));
    claim(theirs, s, 1 - me) || claim(theirs, s + 1, 1 - me) || claim(theirs, s + 2, 1 - me);
  } else if (!theirs && aims(S, 1 - me) >= 0) {
    const d = D.find(q => q.size === aims(S, 1 - me) && !q.ahead) || D.find(q => q.size === aims(S, 1 - me));
    if (d) d.by = { b: null, who: 1 - me };
  }
  for (const b of S.balls) if (!b.by.length && b.size >= 0) claim(b, b.size, -1);
  // a ball for later is only worth making once somebody is on the one below it
  for (const d of D) d.early = d.ahead > 0 && !D.find(q => q.f === d.f && q.k === d.k - 1).by;
  return D;
}
export const worth = (d, w, left = 1e9, open = 0) => {
  const f = d.f;
  // no time to finish this friend any more? Then a ball is only worth itself
  let more = 0;
  for (let k = d.k; k < f.slots.length; k++) more += f.slots[k].size * 5 + 6;
  if (more * w.late > left) return BALL[d.size] - d.ahead * w.order - (d.early ? 40 : 0);
  return (
    BALL[d.size] +
    ((WHOLE[f.species] + 6) * NEED[d.size]) / SIZE_SHARE(f) +
    (w.focus * (f.n + 0.5)) / f.slots.length +
    (d.k === f.slots.length - 1 ? VISIT[f.species] * open * w.gates : 0) -
    d.ahead * w.order -
    (d.early ? 40 : 0)
  );
};
/** What a road opened t seconds from now is likely to bring in before the next cloud shuts it. */
export function roadPays(S, side, t, per = 15) {
  const c = S.clouds.find(c => c.at + 3 > S.time && c.x[side < 0 ? 0 : 1] === side * 9),
    until = Math.min(c ? c.at + 3 : 1e9, S.dayLength),
    left = S.book.slice(S.finished);
  if (until - S.time < t || !left.length) return 0;
  const each = left.reduce((a, q) => a + VISIT[q.species], 0) / left.length;
  return Math.min(left.length, (until - S.time - t) / (S.rush ? per * 0.6 : per)) * each;
}
/** Everything this one could do next, best first. */
export function options(S, i, w, r, shun) {
  const p = S.players[i],
    o = S.players[1 - i],
    theirs = ballOf(S, o),
    D = missing(S, i),
    open = S.roads.filter(q => q.open).length,
    out = [],
    on = field(S, { x: p.x, z: p.z }),
    F = new Map(),
    to = (f, size) => {
      const k = f.id + '/' + size;
      if (!F.has(k)) F.set(k, field(S, f, { ball: 0.3 + size * 0.15, waste: w.waste }));
      return F.get(k);
    };
  // what a person put down stays theirs for a while, and longer with them standing over it
  const hands = b => (dist(o, b) < 2.2 ? w.hands * 2.5 : o.ball ? w.hands * 0.4 : w.hands);
  // look away from the snow the other one is about to need
  const hx = theirs ? theirs.x + Math.sin(theirs.heading) * 1.6 : 0,
    hz = theirs ? theirs.z + Math.cos(theirs.heading) * 1.6 : 0;
  const cool = theirs && growing(theirs) ? (x, z) => clamp((Math.hypot(x - hx, z - hz) - 1) / 2) : null,
    V = whiteness(S, cool);
  const next = S.clouds.find(c => S.time < c.at),
    bias =
      next && next.at - S.time < 45 && next.x[1] - next.x[0] < 12
        ? x => (x > next.x[0] && x < next.x[1] ? w.cloud : 0)
        : null;
  const add = (job, t, v) => {
    if (t < 200) out.push({ ...job, t, v: (v / (t + 1.5)) * (w.noise ? Math.exp((r() - 0.5) * w.noise) : 1) });
  };
  for (const d of D) {
    const F1 = to(d.f, d.size),
      left = S.dayLength - S.time;
    if (d.by && d.by.who === -1) {
      const b = d.by.b;
      if (w.hands && !b.last.includes(i) && b.idle < hands(b)) continue;
      // no use carrying it about before its turn
      if (d.ahead && dist(b, d.f) < ringOf(d.f, b)) continue;
      if (shun?.id === b.id && S.time < shun.until) continue;
      const t = Math.max(0, far(on, b.x, b.z) - 0.6) / 4.4 + far(F1, b.x, b.z) / pace(b.m, false, false);
      if (t < left) add({ do: 'bring', b: b.id, d }, t, worth(d, w, S.dayLength - S.time, open) + 4);
      continue;
    }
    if (d.by) continue;
    const q = starts(S, p, NEED[d.size], F1, V, on, { n: 1, bias })[0];
    if (q && q.f + 0.6 < left)
      add({ do: 'make', d, D: F1 }, q.f + 0.6 + (bias ? bias(q.x) : 0), worth(d, w, S.dayLength - S.time, open));
    // a road still to be opened: rolling this one in from the gate pays twice
    if (w.road)
      for (const R of S.roads) {
        if (
          R.open ||
          S.time < (shun?.lane || 0) ||
          (isBot(S, 1 - i) && seat(S, 1 - i).lane === R.side) ||
          (theirs && theirs.x * R.side > 5.5 && Math.abs(theirs.z) < 1.6)
        )
          continue;
        const t0 = far(on, R.side * 6.9, -0.35) / 4.4 + 4,
          pays = roadPays(S, R.side, t0, w.per);
        if (pays < w.least) continue;
        const t =
          far(on, R.side * 6.9, -0.35) / 4.4 +
          0.6 +
          Math.max(7.5, NEED[d.size] / 1.1 + 1) / pace(NEED[d.size], false, true) +
          far(F1, R.side * 4.8, 0) / pace(NEED[d.size], false, false);
        if (t < left)
          add({ do: 'make', d, D: F1, lane: R.side }, t, worth(d, w, S.dayLength - S.time, open) + pays * w.road);
      }
    // a smaller one lying about will do to start from
    for (const b of S.balls) {
      if (
        b.by.length ||
        b.m < 1 ||
        (shun?.id === b.id && S.time < shun.until) ||
        b.size >= d.size ||
        D.some(k => k.by?.b === b && k.ahead === 0)
      )
        continue;
      if (w.hands && !b.last.includes(i) && b.idle < hands(b)) continue;
      const g = Math.max(0.1, white(V, b.x, b.z)) * 1.1 * pace(NEED[d.size], false, true),
        t =
          far(on, b.x, b.z) / 4.4 +
          (NEED[d.size] - b.m) / g +
          (far(F1, b.x, b.z) * 0.8) / pace(NEED[d.size], false, false);
      if (t < left) add({ do: 'grow', b: b.id, d }, t, worth(d, w, S.dayLength - S.time, open));
    }
  }
  if (theirs && theirs.by.length === 1 && Math.max(theirs.goal, theirs.size) === 2) {
    const heavy = theirs.m > w.heavy,
      called = o.call > 0.2,
      d = far(on, theirs.x, theirs.z);
    // somebody who just stands there with it is not asking for a push
    if (
      (called || (heavy && theirs.moved > 0.3 && !(shun?.id === theirs.id && S.time < shun.until))) &&
      d < (called ? 20 : w.reach)
    )
      out.push({ do: 'help', b: theirs.id, t: d / 4.4, v: called ? 99 : w.help / (1 + d * 0.12) });
  }
  for (const f of S.friends)
    if (f.done && !f.cuddled) {
      const t = Math.max(0, far(on, f.x, f.z) - 2) / 4.4 + 0.2;
      add({ do: 'cuddle', f }, t - 1, w.hug);
    }
  out.sort((a, b) => b.v - a.v);
  return { list: out, V, on, D };
}
export const WAYS = {
  waste: 0.4, // how hard it tries to come home over green ground
  focus: 15, // finish what is started
  order: 7.8, // the next ball first
  cloud: 0.2, // seconds it would go out of its way for snow that is about to be topped up
  help: 120, // how keen to lean on somebody else's big ball
  heavy: 5, // from this much snow on
  reach: 21,
  hug: 3,
  keep: 7, // lines to compare
  tries: 3,
  noise: 0,
  late: 0.63, // how careful it is about starting on somebody near the end
  gates: 0.5, // how much it hurries a last ball while roads are open
  road: 1, // how much it cares for opening the roads
  hands: 0,
  per: 15, // seconds it expects between two friends waking up
  least: 3, // what a road has to promise before it walks out to a gate
};
