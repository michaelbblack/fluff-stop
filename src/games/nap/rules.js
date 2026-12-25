// The Great Nap Pile: a packing puzzle with sleepy animals. Fetch a guest from a cushion, choose where they lie, hold A.
// Hearts (0-3 each): Friend, beside its own kind. Pillow, beside a sheep. Warm, a capybara next door, corners included.
// Snug on every side turns a sleeper golden: ten seconds later it gets up rested, pays and leaves a space.
//
// For whoever draws it. The quilt: S.cells[r * 10 + c] = guest id or 0 (grid.js: midX(c), midZ(r), spot, squares).
//   S.porch[6]    { side 0 west | 1 east, k, x, z, id: who sits there, held: who was led from there }
//   S.guests[]    at: arrive | porch | led | asleep | leaving. leader. spot { c, r, w, h, turn, x, z }. friend, pillow, warm, hearts 0-3.
//                 golden, goldT (seconds left), wake 0..1 (stretching), nudge 1..0, size (grows to fill its squares), t (seconds in this state)
//   S.players[i]  lead: [ids], lead[0] is next to be tucked in. ghost: null or
//                 { ok, cells: [[c, r]..], spot, turn, x, z, hearts, kinds (1 friend + 2 pillow + 4 warm), theirs: [kind each of the others wins], others: [ids that win a heart], gold: [ids that would turn golden] }
//                 (ok false: nothing fits near here, show those squares in red). pick: the cushion A would act on. calm: id X would wake.
//                 last: { g, t } while a tap of X still takes the last tuck back. took: just fetched somebody. taken > 0: the other one was quicker.
//                 tip: true while tiptoeing among sleepers. work: { kind: 'tuck' | 'cuddle', x, z, spot?, g, help? }, workP 0..1
//   S.breath      { n: breaths done, next: seconds to go, dim: 0..1 over the last 8 s (show all hearts), t: seconds since the last one }
//   S.stay        true from 3:20: golden guests stay. S.free: empty squares. S.goodnight 0..1: both holding A on a full quilt. S.noneT: seconds that nobody waiting has fitted.
// Events of its own: pick {p,g,species}, putBack {p,g}, swap {p,g,other}, turn {p}, tucked {p,g,species,hearts}, snug {g,by,dx,dz},
//   heart {g,kind}, golden {g,species}, rested {g,species,pts,hearts}, nudge {p,g}, cuddled {p,g}, breath {n,hearts,pts} (the stage shows the points), stay, stepUp {species}, fullQuilt {hearts,pts},
//   dream {g,species,pts,hearts} (from 3:20: a golden guest pays and sleeps on), taken {p}, undo {p,g}, handOver {p,from,g}, home {p,g}
// Worth counting: S.tucks, S.dreams[0..3], S.missed, S.rested, S.breaths.
import { DT, buttons, bumpPaws, clamp, ev, newDay, tickEnd, tickStart, walk } from '../common.js';
import { gave } from '../../sim/events.js';
import { cellAt } from './grid.js';
import { CUSHIONS, NAP, guest, linesFor, makeGuest, stepGuest, stepPorch } from './guests.js';
import { stepPaws } from './paws.js';
import { breathe, fullQuilt, goodnight, stepGold } from './pile.js';
export { createBot } from './bot.js';
export { lesson } from './lesson.js';
export { layDown } from './pile.js';
export { hint, tally } from './words.js';

const BREATH = 60;

export function create(o = {}) {
  const S = newDay('nap', o, {
    lesson: !!o.lesson,
    cells: new Array(60).fill(0),
    byId: {},
    met: {},
    queues: linesFor(o.seed || 0),
    nextUp: [0, 0],
    porch: CUSHIONS.map(P => ({ ...P, id: null, held: null, t: 0 })),
    breath: { n: 0, next: BREATH, dim: 0, t: 99 },
    breaths: [],
    stay: false,
    free: 60,
    goodnight: 0,
    stuckT: 0,
    rev: 0,
    steps: 0,
    tucks: 0,
    dreams: [0, 0, 0, 0], // golden sleeps by how many hearts they had
    missed: { friend: 0, pillow: 0, warm: 0 }, // the one heart that sleeps with two of them lacked
    earned: { breath: 0, gold: 0, full: 0 },
    golds: 0, // golden sleeps begun
    noneT: 0, // seconds that nobody waiting has fitted anywhere
    rested: { bunny: 0, duck: 0, sheep: 0, capybara: 0 },
    sinceTuck: 0,
  });
  for (const p of S.players)
    Object.assign(p, {
      lead: [],
      ghost: null,
      turn: 0,
      turnAt: null,
      pick: null,
      calm: null,
      tip: false,
      tucks: 0,
      still: 0, // seconds without walking
      steady: 0, // seconds the ghost has lain in one spot
      taken: 0, // above 0: the other one was quicker
      took: null, // just fetched somebody: no putting back yet
      last: null, // the last tuck, while X can still take it back
      kept: null, // a tuck let go of too soon
      free: true,
      sinceA: 9,
      pickT: 0,
      lineT: 9,
      side: 0, // where the words stand: -1 left of them, 1 right, 0 wherever
      aim: null, // which way they look, smoothed
      sway: 0,
      lines: [],
      busy: false,
      over: 0,
    });
  for (const P of S.porch) {
    const line = S.queues[P.side],
      species = { B: 'bunny', D: 'duck', S: 'sheep', C: 'capybara' }[line[S.nextUp[P.side]++ % line.length]];
    P.id = makeGuest(S, species, { at: 'porch', x: P.x, z: P.z, heading: P.side ? -Math.PI / 2 : Math.PI / 2 }).id;
  }
  return S;
}

/** Soft paws among sleepers: slower, and whoever is brushed past wriggles a little. Nobody ever wakes. */
function tiptoe(S, p) {
  const k = cellAt(p.x, p.z),
    id = k >= 0 ? S.cells[k] : 0;
  p.tip = !!id;
  if (id && id !== p.over && p.speed > 0.5) {
    const g = guest(S, id);
    if (g.nudge < 0.3) ev(S, 'nudge', g, { p: p.i, g: id });
    g.nudge = 1;
    g.nudgeX = p.vx < 0 ? 1 : -1;
  }
  p.over = id;
}
const besideCushions = S => p => {
  for (const P of S.porch) {
    if (!P.id) continue;
    const dx = p.x - P.x,
      dz = p.z - P.z,
      d = Math.hypot(dx, dz) || 0.01;
    if (d < 0.75) {
      p.x += (dx / d) * (0.75 - d);
      p.z += (dz / d) * (0.75 - d);
    }
  }
};

export function step(S, I) {
  if (!tickStart(S)) return;
  S.sinceTuck += DT;
  const solid = besideCushions(S);
  S.players.forEach((p, i) => {
    const b = buttons(p, I?.[i] || {}),
      free = p.trait === 'kiko' || p.power > 0,
      x = p.x;
    stepPaws(S, p, b);
    if (p.cheer > 0.45) p.vx = p.vz = 0;
    walk(S, p, b, { speed: 4.4 * (p.tip && !free ? 0.6 : 1), dash: !p.tip || free, still: !!p.work, solid });
    if (p.tip && !free && p.dash > 0) p.dash = 0;
    // Kiko: a dash across the middle, and off he goes
    if (p.trait === 'kiko' && p.dash > 0 && x * p.x <= 0 && x !== p.x && !(p.buff > 4)) {
      p.buff = 7;
      ev(S, 'zoom', p, { p: i });
      gave(S, p, p);
    }
    tiptoe(S, p);
  });
  bumpPaws(S, p => !p.work);
  for (const g of [...S.guests]) {
    stepGold(S, g);
    stepGuest(S, g);
  }
  stepPorch(S);
  tickEnd(S);
  if (S.lesson) return;
  const B = S.breath;
  B.t += DT;
  B.next = (B.n + 1) * BREATH - S.time;
  B.dim = clamp(1 - B.next / 8);
  if (B.next <= 0 && B.n < 3) breathe(S);
  if (!S.stay && S.time >= NAP.stay) {
    S.stay = true;
    ev(S, 'stay');
  }
  if (S.stay && !S.free) {
    if (!S.full) fullQuilt(S);
    S.full = true;
    S.goodnight = S.players.every(p => p.aHeld && !p.work) ? S.goodnight + DT / 0.8 : 0;
  } else {
    S.full = false;
    S.goodnight = 0;
  }
  if (S.time >= S.dayLength || S.goodnight >= 1) goodnight(S);
}
/** For the music: lively while guests are going to bed quickly, sleepy when nothing has happened for a while. */
export function energy(S) {
  const pace = clamp(1 - S.sinceTuck / 14),
    gold = S.guests.reduce((a, g) => a + (g.golden ? 1 : 0), 0);
  return clamp(0.12 + pace * 0.28 + Math.min(6, gold) * 0.05 + S.breath.dim * 0.1 + (S.stay ? 0.15 : 0));
}
