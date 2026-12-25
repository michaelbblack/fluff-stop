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
export const HEART = 8, // what a heart pays at every breath
  DREAMS = [3, 8, 40, 250], // what being snug all round pays, by hearts. Only from two hearts on does it look golden too
  FULL = 4; // for every heart on the quilt, when it is full for the first time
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
/** Calls f(square) for each square along the sides (and corners, if asked). -1 is the edge of the quilt. */
export function around(q, corners, f) {
  const see = (c, r) => f(c < 0 || r < 0 || c >= NX || r >= NZ ? -1 : at(c, r));
  for (let c = q.c; c < q.c + q.w; c++) {
    see(c, q.r - 1);
    see(c, q.r + q.h);
  }
  for (let r = q.r; r < q.r + q.h; r++) {
    see(q.c - 1, r);
    see(q.c + q.w, r);
  }
  if (corners)
    for (const c of [q.c - 1, q.c + q.w]) {
      see(c, q.r - 1);
      see(c, q.r + q.h);
    }
}
/** How a sleeper lies: who is beside it, who is near it, and how many of its sides are open. mine: squares to count as filled. */
export function lie(cells, q, mine) {
  const beside = new Set(),
    near = new Set();
  let open = 0,
    n = 0;
  around(q, false, k => {
    n++;
    if (k < 0 || mine?.has(k)) return;
    if (cells[k]) beside.add(cells[k]);
    else open++;
  });
  around(q, true, k => k >= 0 && cells[k] && near.add(cells[k]));
  return { beside, near, open, sides: n };
}
/** Who gives which heart: { friend, pillow, warm }, an id or 0 each. Of several, whoever lies nearest. */
export function givers(species, q, L, of) {
  const out = { friend: 0, pillow: 0, warm: 0 },
    best = { friend: 1e9, pillow: 1e9, warm: 1e9 };
  const see = (kind, id) => {
    const s = of(id).spot,
      d = Math.hypot(s.x - q.x, s.z - q.z);
    if (d >= best[kind]) return;
    best[kind] = d;
    out[kind] = id;
  };
  for (const id of L.beside) {
    const s = of(id).species;
    if (s === species) see('friend', id);
    else if (s === 'sheep') see('pillow', id);
  }
  for (const id of L.near) if (of(id).species === 'capybara') see('warm', id);
  return out;
}
/** The three hearts, each yes or no. L: from lie(). of(id): the guest. */
export function heartsFor(species, L, of) {
  let friend = false,
    pillow = false,
    warm = false;
  for (const id of L.beside) {
    const s = of(id).species;
    if (s === species) friend = true;
    else if (s === 'sheep') pillow = true;
  }
  for (const id of L.near) if (of(id).species === 'capybara') warm = true;
  return { friend, pillow, warm };
}
/** The same three as one number, for the screen: 1 friend, 2 pillow, 4 warm. */
export const kinds = f => (f.friend ? 1 : 0) + (f.pillow ? 2 : 0) + (f.warm ? 4 : 0);
export const count = f => (f.friend ? 1 : 0) + (f.pillow ? 1 : 0) + (f.warm ? 1 : 0);
/**
 * What tucking this species in at q would do.
 * own: hearts the newcomer gets, kinds: which ones. others: ids that win a heart, theirs: which one each of them wins. gold: ids that would be snug all round (0 is the newcomer). open: its open sides.
 */
export function tryOut(cells, species, q, of) {
  const L = lie(cells, q),
    mine = new Set(squares(q).map(([c, r]) => at(c, r))),
    mineToo = heartsFor(species, L, of),
    own = count(mineToo),
    others = [],
    theirs = [],
    gold = L.open ? [] : [0];
  for (const id of L.near) {
    const g = of(id),
      beside = L.beside.has(id);
    const win = (yes, kind) => {
      if (!yes) return;
      others.push(id);
      theirs.push(kind);
    };
    win(beside && !g.friend && g.species === species, 1);
    win(beside && !g.pillow && species === 'sheep' && g.species !== 'sheep', 2);
    win(!g.warm && species === 'capybara', 4);
    if (beside && !g.golden && !lie(cells, g.spot, mine).open) gold.push(id);
  }
  return { own, kinds: kinds(mineToo), others, theirs, gold, open: L.open, sides: L.sides, L };
}
