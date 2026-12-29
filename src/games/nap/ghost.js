// Where the guest you are leading would lie down: worked out afresh every tick, and generous about it.
import { DT, snap } from '../common.js';
import { CELL, NX, NZ, SHAPES, X0, Z0, at, fits, lie, spot, squares, tryOut } from './grid.js';
const FAR = 1.5 * CELL, // how far from where you point a spot may be
  STICK = 0.28; // how much better another spot must be before the ghost moves
const DWELL = 0.12, // a better spot must stay better for this long
  CALM = 0.12; // and small wobbles of the stick are smoothed over about this time
const facing = p => ({ x: Math.sin(p.heading), z: Math.cos(p.heading) });
/** Call once a tick. */
export function steadyAim(p) {
  const f = facing(p),
    a = (p.aim ||= f),
    k = Math.min(1, DT / CALM),
    x = a.x + (f.x - a.x) * k,
    z = a.z + (f.z - a.z) * k,
    d = Math.hypot(x, z);
  // turned right round: no point in easing through the middle
  p.aim = d < 0.3 ? f : { x: snap(x / d), z: snap(z / d) };
}
const same = (a, b) => a.c === b.c && a.r === b.r && a.turn === b.turn;

/** The point just in front of somebody's paws, with room for half the guest. */
export function aimAt(p, species, turn) {
  const s = SHAPES[species],
    w = turn ? s.h : s.w,
    h = turn ? s.w : s.h,
    a = p.aim || facing(p),
    sx = a.x,
    sz = a.z,
    reach = 0.45 + (Math.min(w / 2 / (Math.abs(sx) + 1e-6), h / 2 / (Math.abs(sz) + 1e-6)) * CELL || 0);
  return { x: p.x + sx * reach, z: p.z + sz * reach };
}
/** Squares the other one is tucking somebody into at this moment. */
export function spokenFor(S, p) {
  const w = S.players[1 - p.i].work;
  return w?.kind === 'tuck' && w.spot ? new Set(squares(w.spot).map(([c, r]) => at(c, r))) : null;
}
/** now: they asked for it to move, so no waiting. */
export function ghostFor(S, p, g, now) {
  const s = SHAPES[g.species],
    square = s.w === s.h,
    want = square ? 0 : p.turn,
    off = q => Math.max(X0 - q.x, q.x - X0 - NX * CELL, Z0 - q.z, q.z - Z0 - NZ * CELL, 0),
    first = aimAt(p, g.species, want);
  if (off(first) > 0.75) return null;
  const taken = spokenFor(S, p),
    was = p.ghost?.ok && p.ghost.g === g.id ? p.ghost.spot : null;
  // just pressed Y: that way round and no other, until they have moved on
  if (p.turnAt && Math.hypot(p.x - p.turnAt.x, p.z - p.turnAt.z) > CELL) p.turnAt = null;
  let best = null,
    bd = 1e9;
  for (let k = 0; k < (square ? 1 : 2); k++) {
    const turn = square ? 0 : k ? 1 - want : want,
      aim = aimAt(p, g.species, turn);
    if (k && p.turnAt && best) break;
    for (let r = 0; r < NZ; r++)
      for (let c = 0; c < NX; c++) {
        const q = spot(g.species, turn, c, r),
          d = Math.hypot(q.x - aim.x, q.z - aim.z);
        if (d > FAR || !fits(S.cells, q, taken)) continue;
        // a cosy fit draws the ghost in a little, so it drops into holes instead of hanging half beside them
        const L = lie(S.cells, q),
          v = d + (k ? 0.85 : 0) - 0.3 * (1 - L.open / L.sides) - (was && same(was, q) ? STICK : 0);
        if (v < bd) {
          bd = v;
          best = q;
        }
      }
  }
  if (!best) {
    const w = want ? s.h : s.w,
      h = want ? s.w : s.h,
      c = Math.min(NX - w, Math.max(0, Math.round((first.x - X0) / CELL - w / 2))),
      r = Math.min(NZ - h, Math.max(0, Math.round((first.z - Z0) / CELL - h / 2))),
      q = spot(g.species, want, c, r);
    return {
      g: g.id,
      ok: false,
      cells: squares(q),
      spot: q,
      turn: want,
      hearts: 0,
      kinds: 0,
      others: [],
      pays: [],
      x: q.x,
      z: q.z,
    };
  }
  if (was && !same(was, best) && !now && fits(S.cells, was, taken)) {
    const aim = aimAt(p, g.species, was.turn);
    p.sway += DT;
    if (p.sway < DWELL && Math.hypot(was.x - aim.x, was.z - aim.z) < FAR * 1.3) best = was;
    else p.sway = 0;
  } else p.sway = 0;
  if (was && same(was, best) && p.ghost.rev === S.rev) return p.ghost;
  return ghostOn(S, g, best);
}
/** The ghost of a guest at q, with all that tucking them in there would bring now. */
export function ghostOn(S, g, q) {
  const t = tryOut(S.cells, g.species, q, id => S.byId[id]);
  return {
    g: g.id,
    ok: true,
    cells: squares(q),
    spot: q,
    turn: q.turn,
    hearts: t.own,
    kinds: t.kinds,
    others: t.others,
    pays: t.pays.map(k => ({ ...k, id: k.id || g.id })),
    x: q.x,
    z: q.z,
    rev: S.rev,
  };
}
