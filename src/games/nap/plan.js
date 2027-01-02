// What is worth doing next: weighs every guest on the cushions against every free spot. Shared by the helper, the hints and the balance tools.
import { NX, NZ, at, spots, squares, tryOut } from './grid.js';
import { guest } from './guests.js';
const SEES = [5, 10, 30, 300]; // how much more a planner cares for each heart. The weights below were found with these

/** How a planner thinks. The balance tools try many of these; the helper uses this one. */
export const TASTE = {
  pay: 0.42, // for each point paid there and then
  later: 0.21, // for each point that somebody still waiting has in prospect
  open: 1.6, // points off for each gap beside the newcomer: keeps the pile together
  nook: 3.13, // points off for each single square left walled in, past the first
  area: 0.53, // points for each square filled
  fill: 0.78, // the same once everybody stays
  haste: 0.76, // seconds added to every trip: higher cares less about walking
  like: { bunny: -17.6, duck: -22.2, sheep: -5.7, capybara: 1.8 }, // points for a species, just because
};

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
 * Points a tuck should bring in, all told. W.sees: what a planner believes the ladder to be (balance tools).
 * W.save: leaves three hearts for somebody else to finish. */
export function worth(S, species, q, W, id) {
  const t = tryOut(S.cells, species, q, k => (k === id ? { species } : guest(S, k))),
    ladder = W.sees || SEES,
    wish = n => ladder[n] * W.later,
    paid = new Map(t.pays.map(k => [k.id, k.hearts]));
  let v = paid.has(0) ? 0 : wish(t.own);
  for (const k of t.others) {
    const had = guest(S, k.id).hearts;
    if (!paid.has(k.id)) v += wish(had + k.n) - wish(had);
  }
  for (const [k, n] of paid) {
    v += ladder[n] * W.pay - (k ? wish(guest(S, k).hearts) : 0);
    if (W.save && n > 2) v -= W.save;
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
