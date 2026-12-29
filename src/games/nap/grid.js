// The quilt as squares: who fits where, who touches whom, and what one more sleeper would change. No state of its own.
export const NX = 10,
  NZ = 6,
  CELL = 1.2,
  X0 = -6,
  Z0 = -4.4;
/** w x h squares lying across the quilt; turned they swap. size: how big the animal grows asleep, to fill its squares. */
export const SHAPES = {
  bunny: { w: 1, h: 1, size: 1.1 },
  duck: { w: 2, h: 1, size: 1.6 },
  sheep: { w: 2, h: 2, size: 1.75 },
  capybara: { w: 3, h: 2, size: 2.1 },
};
export const PAY = [5, 10, 50, 300], // what somebody without a gap beside them pays, by hearts
  FULL = 300; // the quilt is full
export const at = (c, r) => r * NX + c,
  midX = c => X0 + (c + 0.5) * CELL,
  midZ = r => Z0 + (r + 0.5) * CELL,
  cellAt = (x, z) => {
    const c = Math.floor((x - X0) / CELL),
      r = Math.floor((z - Z0) / CELL);
    return c < 0 || r < 0 || c >= NX || r >= NZ ? -1 : at(c, r);
  };
/** The spot with its far left square at c, r: width, height and middle. */
export function spot(species, turn, c, r) {
  const s = SHAPES[species],
    w = turn ? s.h : s.w,
    h = turn ? s.w : s.h;
  return { c, r, w, h, turn, x: X0 + (c + w / 2) * CELL, z: Z0 + (r + h / 2) * CELL };
}
export function squares(q) {
  const out = [];
  for (let r = q.r; r < q.r + q.h; r++) for (let c = q.c; c < q.c + q.w; c++) out.push([c, r]);
  return out;
}
export function fits(cells, q, taken) {
  if (q.c < 0 || q.r < 0 || q.c + q.w > NX || q.r + q.h > NZ) return false;
  for (let r = q.r; r < q.r + q.h; r++)
    for (let c = q.c; c < q.c + q.w; c++) if (cells[at(c, r)] || taken?.has(at(c, r))) return false;
  return true;
}
/** Every free spot for a species, both ways round. taken: squares somebody else has spoken for. */
export function spots(cells, species, taken) {
  const out = [],
    s = SHAPES[species];
  for (let turn = 0; turn < (s.w === s.h ? 1 : 2); turn++)
    for (let r = 0; r < NZ; r++)
      for (let c = 0; c < NX; c++) {
        const q = spot(species, turn, c, r);
        if (fits(cells, q, taken)) out.push(q);
      }
  return out;
}
export const fitsSomewhere = (cells, species) => spots(cells, species).length > 0;
/** Calls f(square) for each square along the sides. -1 is the edge of the quilt. */
export function around(q, f) {
  const see = (c, r) => f(c < 0 || r < 0 || c >= NX || r >= NZ ? -1 : at(c, r));
  for (let c = q.c; c < q.c + q.w; c++) {
    see(c, q.r - 1);
    see(c, q.r + q.h);
  }
  for (let r = q.r; r < q.r + q.h; r++) {
    see(q.c - 1, r);
    see(q.c + q.w, r);
  }
}
/** How a sleeper lies: who is beside it, and how many of the squares along its sides are gaps. mine: squares to count as filled. */
export function lie(cells, q, mine) {
  const beside = new Set();
  let open = 0,
    sides = 0;
  around(q, k => {
    sides++;
    if (k < 0 || mine?.has(k)) return;
    if (cells[k]) beside.add(cells[k]);
    else open++;
  });
  return { beside, open, sides };
}
/** The square that is the only gap left beside somebody, or -1. */
export function lastGap(cells, q) {
  let gap = -1,
    n = 0;
  around(q, k => {
    if (k < 0 || cells[k]) return;
    gap = k;
    n++;
  });
  return n === 1 ? gap : -1;
}
export const KINDS = ['friend', 'pillow', 'warm'];
/** The three hearts somebody of one kind gives to a neighbour of another. The same for everybody: its own kind, a sheep, a capybara. */
export const gives = (species, to) => ({
  friend: species === to,
  pillow: species === 'sheep',
  warm: species === 'capybara',
});
/** Who gives which heart: { friend, pillow, warm }, an id or 0 each. Of several, whoever lies nearest. */
export function givers(species, q, L, of) {
  const out = { friend: 0, pillow: 0, warm: 0 },
    best = { friend: 1e9, pillow: 1e9, warm: 1e9 };
  for (const id of L.beside) {
    const g = of(id),
      has = gives(g.species, species),
      d = Math.hypot(g.spot.x - q.x, g.spot.z - q.z);
    for (const k of KINDS)
      if (has[k] && d < best[k]) {
        best[k] = d;
        out[k] = id;
      }
  }
  return out;
}
/** The three hearts, each yes or no. L: from lie(). of(id): the guest. */
export function heartsFor(species, L, of) {
  const out = { friend: false, pillow: false, warm: false };
  for (const id of L.beside) {
    const has = gives(of(id).species, species);
    for (const k of KINDS) out[k] ||= has[k];
  }
  return out;
}
/** The same three as one number, for the screen: 1 friend, 2 pillow, 4 warm. */
export const kinds = f => (f.friend ? 1 : 0) + (f.pillow ? 2 : 0) + (f.warm ? 4 : 0);
export const count = f => (f.friend ? 1 : 0) + (f.pillow ? 1 : 0) + (f.warm ? 1 : 0);
/**
 * What tucking this species in at q would do.
 * own: hearts the newcomer gets, kinds: which ones. others: [{ id, kinds }] who wins hearts, and which.
 * pays: [{ id, hearts }] who would have no gap left (id 0 is the newcomer, always last). open: gaps beside the newcomer.
 */
export function tryOut(cells, species, q, of) {
  const L = lie(cells, q),
    mine = new Set(squares(q).map(([c, r]) => at(c, r))),
    has = heartsFor(species, L, of),
    own = count(has),
    others = [],
    pays = [];
  for (const id of L.beside) {
    const g = of(id);
    if (g.paid) continue;
    const more = gives(species, g.species);
    for (const k of KINDS) more[k] &&= !g[k];
    const n = count(more);
    if (n) others.push({ id, kinds: kinds(more), n });
    if (!lie(cells, g.spot, mine).open) pays.push({ id, hearts: g.hearts + n });
  }
  if (!L.open) pays.push({ id: 0, hearts: own });
  return { own, kinds: kinds(has), others, pays, open: L.open, sides: L.sides, L };
}
