// The pile of sleepers: who has which hearts, and who has no gap left beside them and pays.
import { DT, closeDay, earn, ev } from '../common.js';
import { FULL, KINDS, PAY, at, count, gives, heartsFor, lie, squares } from './grid.js';
import { NAP, guest } from './guests.js';

/** Works out the hearts again of everybody who has not paid yet. A new heart is announced. */
export function feel(S) {
  S.free = S.cells.filter(k => !k).length;
  S.rev++;
  for (const g of S.guests) {
    if (g.at !== 'asleep' || g.paid) continue;
    const f = heartsFor(g.species, lie(S.cells, g.spot), id => S.byId[id]);
    for (const kind of KINDS) {
      f[kind] ||= !!g.kept[kind];
      if (f[kind] && !g[kind]) ev(S, 'heart', g, { g: g.id, kind });
      g[kind] = f[kind];
    }
    g.hearts = count(f);
    g.happy = 0.6 + g.hearts * 0.13;
  }
}
/** Lies a guest down at q. Also used by the lesson to set a scene. */
export function layDown(S, g, q, p) {
  const L = lie(S.cells, q);
  for (const [c, r] of squares(q)) S.cells[at(c, r)] = g.id;
  const P = S.porch.find(k => k.held === g.id);
  if (P) P.held = null;
  Object.assign(g, {
    at: 'asleep',
    leader: -1,
    spot: q,
    turn: q.turn,
    t: 0,
    fromX: g.x,
    fromZ: g.z,
    pose: 'doze',
    paid: false,
    restT: 0,
    kept: {},
  });
  // long ones lie along their squares, nose to the middle; the others face the camera
  const along = q.w > q.h;
  const side = g.id % 2 ? 1 : -1;
  // the big ones keep to the length of their squares, with just enough of a turn to show a face
  g.heading = along
    ? (q.x < 0 ? 1 : -1) * (q.h > 1 ? 1.27 : Math.PI / 2)
    : g.species === 'sheep'
      ? side * 1.2
      : g.species === 'capybara'
        ? side * 0.3
        : ((g.id % 3) - 1) * 0.22;
  feel(S);
  for (const id of L.beside) {
    const n = guest(S, id),
      d = Math.hypot(n.x - q.x, n.z - q.z) || 1;
    n.nudge = Math.max(n.nudge, 0.7);
    n.nudgeX = n.x < q.x ? 1 : -1;
    ev(S, 'snug', n, { g: id, by: g.id, dx: (n.x - q.x) / d, dz: (n.z - q.z) / d });
  }
  // no gap left: they pay, there and then. The newcomer comes last
  const pays = [...L.beside, g.id].map(id => guest(S, id)).filter(n => !n.paid && !lie(S.cells, n.spot).open);
  pays.forEach((n, k) => pay(S, n, k, p));
  // a tuck that somebody has paid for is not taken back
  if (p) p.last = pays.length ? null : { g: g.id, t: NAP.undo };
}
/** Nobody can take this guest's tuck back any more, whoever tucked them in. */
function settle(S, g) {
  for (const p of S.players) if (p.last?.g === g.id) p.last = null;
}
/** k: how many have paid for the same tuck before this one, so that the screen can show them one after another. */
function pay(S, g, k, p) {
  const pts = PAY[g.hearts];
  g.paid = true;
  settle(S, g);
  // the very first one gets up early, so that everybody soon sees that this leaves room
  g.restT = S.lesson ? NAP.lesson : S.pays.some(n => n) ? NAP.rest : NAP.first;
  S.pays[g.hearts]++;
  if (g.hearts === 2) S.missed[KINDS.find(kind => !g[kind])]++;
  S.earned.guests += pts;
  earn(S, pts, g, { show: false }); // the stage shows it, with its hearts
  // where they lie, not where they are still walking
  ev(S, 'paid', g.spot, { g: g.id, species: g.species, hearts: g.hearts, pts, k, p: p?.i ?? -1 });
}
/** Second thoughts straight after tucking somebody in: up they get again. */
export function undo(S, p) {
  const g = guest(S, p.last.g);
  p.last = null;
  if (g?.at !== 'asleep' || g.paid) return null;
  lift(S, g);
  feel(S);
  return g;
}
export function lift(S, g) {
  settle(S, g);
  for (const [c, r] of squares(g.spot)) S.cells[at(c, r)] = 0;
  Object.assign(g, {
    at: 'leaving',
    spot: null,
    pose: undefined,
    hearts: 0,
    friend: false,
    pillow: false,
    warm: false,
    paid: false,
    wake: 0,
    t: 0,
    y: 0,
  });
}
/** Whoever has paid sleeps on for a while, then gets up and leaves room. Hearts they gave stay with the others. */
export function stepRest(S, g) {
  if (g.at !== 'asleep' || !g.paid || S.stay || (g.restT -= DT) > 0) return;
  // not while a tuck is on its way: nobody opens a gap between the promise and the pay
  if (S.players.some(p => p.work?.kind === 'tuck')) return;
  for (const id of lie(S.cells, g.spot).beside) {
    const n = guest(S, id),
      gave = gives(g.species, n.species);
    for (const kind of KINDS) n.kept[kind] ||= gave[kind];
  }
  lift(S, g);
  feel(S);
  ev(S, 'gotUp', g, { g: g.id, species: g.species });
}
/** The quilt is full for the first time: one round thank-you. */
export function fullQuilt(S) {
  if (S.earned.full) return;
  S.earned.full = FULL;
  ev(S, 'fullQuilt', { x: 0, z: -0.8 }, { pts: FULL });
  earn(S, FULL, { x: 0, z: -0.8 }, { show: false });
}
export function goodnight(S) {
  for (const p of S.players) Object.assign(p, { pose: 'wave', speed: 0, lines: [], ghost: null, work: null });
  closeDay(S);
}
