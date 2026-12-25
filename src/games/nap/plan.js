// What is worth doing next: weighs every guest on the cushions against every free spot. Shared by the helper, the hints and the balance tools.
import { DREAMS, NX, NZ, HEART, at, spots, squares, tryOut } from './grid.js';
import { NAP, guest } from './guests.js';

/** How a planner thinks. The balance tools try many of these; the helper uses this one. */
export const TASTE = {
  heart: 1.79, // what a heart is worth, for each breath it should last
  far: 6.57, // how many breaths ahead to count
  gold: 3.43, // what a golden sleep pays, there and then
  later: 0.44, // the same, for those not golden yet
  hub: 0.02, // regret over losing the hearts a golden guest gives and has
  open: 1.62, // points off for each open side: keeps the pile together
  nook: 2.68, // points off for each single square left walled in, past the first
  area: 0.85, // points for each square filled
  fill: 0.74, // the same once golden guests stay put
  haste: 0.65, // seconds added to every trip: higher cares less about walking
  like: { bunny: -9.5, duck: -10.2, sheep: -1.9, capybara: -8.1 }, // points for a species, just because
};
const breathsLeft = S => (S.time < 240 ? 4 - S.breath.n : 0);

function nooks(cells, q, mine) {
  // free squares beside the newcomer that would have nothing free next to them
  let n = 0;
  const free = (c, r) => c >= 0 && r >= 0 && c < NX && r < NZ && !cells[at(c, r)] && !mine.has(at(c, r));
  for (let r = q.r - 1; r <= q.r + q.h; r++)
    for (let c = q.c - 1; c <= q.c + q.w; c++)
      if (free(c, r) && !free(c - 1, r) && !free(c + 1, r) && !free(c, r - 1) && !free(c, r + 1)) n++;
  return n;
}
/**
 * Points a tuck should bring in, all told. W.turnover: a planner who counts every golden sleep the same (balance tools).
 * W.save: leaves the sweetest dreams for somebody else to finish. */
export function worth(S, species, q, W, id) {
  const of = k => (k === id ? { species } : guest(S, k)),
    t = tryOut(S.cells, species, q, of),
    soon = S.breath.next < NAP.sleep - 1,
    left = Math.min(W.far, breathsLeft(S)),
    each = HEART * W.heart;
  let v = 0;
  const lasts = k => (t.gold.includes(k) && !S.stay ? (soon ? 1 : 0) : left);
  v += t.own * each * lasts(0);
  for (const k of t.others) v += each * lasts(k);
  // a heart on somebody who will turn golden later sweetens that sleep too
  const later = (n, m) => (DREAMS[Math.min(3, m)] - DREAMS[n]) * W.later;
  if (!t.gold.includes(0)) v += later(0, t.own);
  for (const k of new Set(t.others)) {
    const g = guest(S, k);
    if (!t.gold.includes(k)) v += later(g.hearts, g.hearts + t.others.filter(j => j === k).length);
  }
  for (const k of t.gold) {
    const n = k ? guest(S, k).hearts + t.others.filter(j => j === k).length : t.own;
    if (W.save && n >= 3) v -= W.save;
    const g = k ? guest(S, k) : { species, hearts: 0 };
    v += (W.turnover ?? DREAMS[Math.min(3, n)]) * W.gold;
    if (S.stay) continue;
    // it gets up and goes, and takes its hearts and its warmth along
    if (k) v -= g.hearts * each * (left - (soon ? 1 : 0)) * W.hub;
    if (k && (g.species === 'sheep' || g.species === 'capybara')) v -= 2 * each * (left - (soon ? 1 : 0)) * W.hub;
  }
  const mine = new Set(squares(q).map(([c, r]) => at(c, r)));
  v -= t.open * W.open + Math.max(0, nooks(S.cells, q, mine)) * W.nook * (S.stay ? 0.3 : 1);
  v += q.w * q.h * (S.stay ? W.fill : W.area) + W.like[species];
  return { v, t };
}
const SPEED = 4,
  // always above nought, so that a poor spot still beats dithering
  points = v => (v > -5 ? v + 6 : 1 / (-4 - v));
/** The best spots for a guest, seen from a point. avoid: squares to keep off. */
export function bestSpots(S, species, from, W, avoid, n = 1, id) {
  const out = [];
  for (const q of spots(S.cells, species, avoid)) {
    const { v, t } = worth(S, species, q, W, id),
      d = Math.hypot(q.x - from.x, q.z - from.z);
    out.push({ q, v, t, d, secs: d / SPEED });
  }
  // whim: a planner who does not think hard (only for the balance tools)
  const rate = o =>
    points(o.v + (W.whim ? W.whim * (((o.q.c * 37 + o.q.r * 101 + o.q.turn * 53 + S.tucks * 29) % 97) / 97) : 0)) /
    (o.secs + W.haste + 1);
  for (const o of out) o.s = rate(o);
  return out.sort((a, b) => b.s - a.s || a.q.r - b.q.r || a.q.c - b.q.c).slice(0, n);
}
/** Everything p could fetch, best first: { P, g, q, v, s }. */
export function fetches(S, p, W, avoid) {
  const out = [],
    o = S.players[1 - p.i];
  for (const P of S.porch) {
    const g = guest(S, P.id);
    if (!g || (W.only && !W.only.includes(g.species)) || (W.side >= 0 && P.side !== W.side)) continue;
    const b = bestSpots(S, g.species, P, W, avoid)[0];
    if (!b) continue;
    const d = Math.max(0, Math.hypot(P.x - p.x, P.z - p.z) - 1.2),
      // leave the one the other is about to pick up
      theirs = !o.lead.length && Math.hypot(P.x - o.x, P.z - o.z) < 1.9 && Math.hypot(P.x - o.x, P.z - o.z) < d + 1.2,
      heavy = g.species === 'capybara' ? 1 : 0; // seconds longer to tuck in
    out.push({ P, g, ...b, s: points(b.v) / (d / SPEED + b.secs + W.haste + heavy) - (theirs ? 1e3 : 0) });
  }
  return out.sort((a, b) => b.s - a.s || a.g.id - b.g.id);
}
/** Squares the other one means to use: where their ghost is. */
export function theirSquares(S, p) {
  const G = S.players[1 - p.i].ghost;
  return G?.ok ? new Set(G.cells.map(([c, r]) => at(c, r))) : null;
}
