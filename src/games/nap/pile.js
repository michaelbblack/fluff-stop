// The pile of sleepers: who has which hearts, who turns golden, and what a good rest pays.
import { DT, closeDay, earn, ev, inspire } from '../common.js';
import { DREAMS, FULL, HEART, at, count, heartsFor, lie, squares } from './grid.js';
import { NAP, guest } from './guests.js';

const of = S => id => S.byId[id];
/** Works out everybody's hearts again. A new heart is announced. */
export function feel(S) {
  let free = 0;
  for (const k of S.cells) if (!k) free++;
  S.free = free;
  S.rev++;
  for (const g of S.guests) {
    if (g.at !== 'asleep') continue;
    const f = heartsFor(g.species, lie(S.cells, g.spot), of(S));
    for (const kind of ['friend', 'pillow', 'warm']) {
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
    golden: false,
    goldT: 0,
    goldAge: 0,
    paid: 0,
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
  const golds = [];
  for (const id of [g.id, ...L.beside]) {
    const n = guest(S, id);
    if (n.golden || lie(S.cells, n.spot).open) continue;
    n.golden = true;
    n.goldAge = 0;
    // the very first one wakes early, so that everybody soon sees what a golden sleep is for
    n.goldT = S.lesson ? 3.5 : S.golds++ ? NAP.sleep : NAP.first;
    golds.push(id);
    if (!S.lesson && !n.inspired) inspire(S, 0.2);
    n.inspired = true;
    ev(S, 'golden', n, { g: id, species: n.species, p: p?.i ?? -1 });
  }
  if (p) p.last = { g: g.id, golds, t: NAP.undo };
}
/** Second thoughts straight after tucking somebody in: up they get again, and whoever only just turned golden is not golden after all. */
export function undo(S, p) {
  const { g: id, golds } = p.last,
    g = guest(S, id);
  p.last = null;
  if (g?.at !== 'asleep') return null;
  lift(S, g);
  for (const k of golds) {
    const n = guest(S, k);
    if (n?.at === 'asleep' && lie(S.cells, n.spot).open) n.golden = false;
  }
  feel(S);
  return g;
}
export function lift(S, g) {
  for (const [c, r] of squares(g.spot)) S.cells[at(c, r)] = 0;
  Object.assign(g, {
    at: 'leaving',
    spot: null,
    pose: undefined,
    hearts: 0,
    friend: false,
    pillow: false,
    warm: false,
    golden: false,
    wake: 0,
    t: 0,
    y: 0,
  });
}
/** A good rest: next to nothing without hearts, and a feast for all three. */
const payFor = g => DREAMS[g.hearts],
  because = g => (g.hearts > 2 ? 'Sweetest dream!' : `${g.hearts} of 3 hearts`);
/** Which one heart was missing from an almost perfect sleep: the page at the end makes a tip of it. */
function missed(S, g, had) {
  if (g.species === 'sheep') return; // never another one's pillow, so two is all they can have
  if (had.friend + had.pillow + had.warm === 2) S.missed[!had.friend ? 'friend' : !had.pillow ? 'pillow' : 'warm']++;
}
export function stepGold(S, g) {
  if (g.at !== 'asleep' || !g.golden) return;
  g.goldAge += DT;
  if (S.stay) {
    // nobody gets up any more: they pay where they lie, once it is certain, and again if another heart comes along
    if (g.goldAge < NAP.sure) return;
    const pts = payFor(g) - g.paid;
    if (pts <= 0) return;
    g.paid += pts;
    S.earned.gold += pts;
    earn(S, pts, g, { sub: because(g), show: g.hearts > 1 });
    ev(S, 'dream', g, { g: g.id, species: g.species, pts, hearts: g.hearts });
    return;
  }
  if ((g.goldT -= DT) > 0) return;
  g.goldT = 0;
  const pts = payFor(g),
    hearts = g.hearts,
    sub = because(g);
  const had = { friend: g.friend, pillow: g.pillow, warm: g.warm };
  lift(S, g);
  S.rested[g.species]++;
  S.dreams[hearts]++;
  missed(S, g, had);
  S.earned.gold += pts;
  feel(S);
  // what an empty dream is worth is said twice; after that they slip away quietly
  earn(S, pts, g, { sub, show: hearts > 1 || S.dreams[0] + S.dreams[1] < 3 });
  ev(S, 'rested', g, { g: g.id, species: g.species, pts, hearts });
}
export const heartsNow = S => S.guests.reduce((a, g) => a + (g.at === 'asleep' ? g.hearts : 0), 0);
export function breathe(S) {
  const B = S.breath,
    hearts = heartsNow(S),
    pts = hearts * HEART;
  B.n++;
  B.t = 0;
  S.breaths.push(hearts);
  S.earned.breath += pts;
  ev(S, 'breath', { x: 0, z: -0.8 }, { n: B.n, hearts, pts });
  if (pts) earn(S, pts, { x: 0, z: -0.8 }, { show: false }); // the stage counts it up behind the quilt, out of everybody's way
}
/** The quilt is full for the first time: a thank-you for every heart on it, there and then. */
export function fullQuilt(S) {
  const hearts = heartsNow(S),
    pts = hearts * FULL;
  ev(S, 'fullQuilt', { x: 0, z: -0.8 }, { hearts, pts });
  if (!pts || S.earned.full) return;
  S.earned.full = pts;
  earn(S, pts, { x: 0, z: 1.2 }, { sub: 'full quilt' });
}
/** The last breath. No numbers now: the score counts up by itself and the picture stays clear. Golden sleepers have had their pay by now, except for those who only just dropped off. */
export function goodnight(S) {
  if (S.breath.n < 4) breathe(S);
  let pts = 0;
  for (const g of S.guests)
    if (g.at === 'asleep' && g.golden) {
      S.rested[g.species]++;
      S.dreams[g.hearts]++;
      missed(S, g, g);
      pts += Math.max(0, payFor(g) - g.paid);
    }
  S.earned.gold += pts;
  if (pts) earn(S, pts, { x: 0, z: 1.2 }, { show: false });
  for (const p of S.players) Object.assign(p, { pose: 'wave', speed: 0, lines: [], ghost: null, work: null });
  closeDay(S);
}
