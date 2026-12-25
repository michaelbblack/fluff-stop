// Who comes to nap, where they wait, and how they come and go.
import { REGULARS } from '../../sim/rules.js';
import { DT, clamp, dice, ev } from '../common.js';
import { SHAPES, fitsSomewhere } from './grid.js';
export const NAP = {
  sleep: 10, // seconds a golden guest sleeps on
  stay: 200, // from here on golden guests stay put, so that the quilt can fill
  refill: 0.7, // before the next one comes out to an empty cushion
  stuck: 3.5, // nobody waiting fits anywhere for this long: somebody the right size steps forward
  stuckLate: 6, // the same once golden guests stay
  first: 5, // the first golden sleep of the day
  sure: 2, // a golden sleep pays this long after it began, once golden guests stay
  undo: 1.5, // how long a tuck can be taken back
};
const KIND = { B: 'bunny', D: 'duck', S: 'sheep', C: 'capybara' };
// West is nearly all small, east nearly all large, so the best spots need somebody from both ends.
// REGULAR: when a list ends it begins again. HANDS: a drop-in day shuffles hands of eight, so every hand is a fair mix.
const QUEUE = {
  REGULAR: ['BBDBDBBSDBBDBDBS', 'SDCSBSCSDSCSBSDC'],
  HANDS: [
    ['BBBBBDDS', 'BBBBDDDS'],
    ['SSSSCCDB', 'SSSSCCDD'],
  ],
};
function shuffled(roll, s) {
  const a = [...s];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(roll() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.join('');
}
export function linesFor(seed) {
  if (!seed) return QUEUE.REGULAR;
  const roll = dice(seed);
  return QUEUE.HANDS.map(h => {
    let s = '';
    for (let k = 0; k < 6; k++) s += shuffled(roll, h[Math.floor(roll() * h.length)]);
    return s;
  });
}
const NAMES = Object.fromEntries(
  Object.values(KIND).map(s => [s, REGULARS.filter(r => r[0] === s).map(r => [r[2], r[1]])]),
);
/** Three cushions beside each end of the quilt. */
export const CUSHIONS = [-1, 1].flatMap(side =>
  [-3, -0.8, 1.4].map((z, k) => ({ side: (side + 1) / 2, k, x: side * 7.6, z })),
);

export const guest = (S, id) => S.byId[id];
/** A new guest in the picture. at: arrive | porch | led | asleep | leaving */
export function makeGuest(S, species, o = {}) {
  const n = (S.met[species] = (S.met[species] || 0) + 1) - 1,
    all = NAMES[species],
    turn = all.map((_, k) => all[(n + k) % all.length]),
    // two of the same name at once would be confusing: only when a kind runs out of names
    [name, variant] =
      turn.find(q => !S.guests.some(g => g.species === species && g.name === q[0])) ||
      turn.find(q => !S.guests.some(g => g.species === species && g.name === q[0] && g.at !== 'asleep')) ||
      turn[0];
  const g = {
    id: ++S.ids,
    species,
    variant,
    name,
    x: 0,
    z: 0,
    y: 0,
    heading: 0,
    speed: 0,
    state: 'idle',
    pose: undefined,
    at: 'arrive',
    leader: -1,
    turn: 0,
    spot: null, // { c, r, w, h, turn, x, z } while asleep
    friend: false,
    pillow: false,
    warm: false,
    hearts: 0,
    golden: false,
    goldT: 0, // seconds left of the golden sleep
    goldAge: 0, // seconds since turning golden
    paid: 0, // points a golden sleep has brought in so far (from 3:20 on)
    inspired: false,
    t: 0, // seconds in this state
    wake: 0, // 0..1 stretching before getting up
    nudge: 0, // 1 just after somebody tiptoed past or lay down beside, fading to 0
    nudgeX: 0,
    size: 1,
    tilt: 0,
    wet: 0,
    fluff: 0.35,
    happy: 0.6,
    ...o,
  };
  S.guests.push(g);
  S.byId[g.id] = g;
  return g;
}
export function dropGuest(S, g) {
  S.guests.splice(S.guests.indexOf(g), 1);
  delete S.byId[g.id];
}
const faceIn = P => (P.side ? -Math.PI / 2 : Math.PI / 2);
/** The next in line comes out to this cushion. species: somebody in particular. */
export function callNext(S, P, species) {
  const line = S.queues[P.side];
  species ||= KIND[line[S.nextUp[P.side]++ % line.length]];
  const g = makeGuest(S, species, { x: P.x < 0 ? -10.4 : 10.4, z: P.z, heading: faceIn(P) });
  P.id = g.id;
  return g;
}
/** Sits a guest down on a cushion. */
export function seat(S, g, P) {
  P.id = g.id;
  P.held = null;
  g.at = 'arrive';
  g.leader = -1;
  g.t = 0;
  g.y = 0;
}
function trot(g, x, z, v) {
  const dx = x - g.x,
    dz = z - g.z,
    d = Math.hypot(dx, dz);
  if (d < v * DT) {
    g.x = x;
    g.z = z;
    g.speed = 0;
    return true;
  }
  g.x += (dx / d) * v * DT;
  g.z += (dz / d) * v * DT;
  g.heading = Math.atan2(dx, dz);
  g.speed = v;
  return false;
}
/** Off home, with a wave. */
export function sendHome(g) {
  Object.assign(g, { at: 'leaving', leader: -1, t: 0, y: 0, spot: null, pose: undefined });
}
const ease = (a, b, k) => a + (b - a) * Math.min(1, DT * k);
const BACK = { bunny: 0.62, duck: 0.66, sheep: 0.85, capybara: 0.95 };
export function stepGuest(S, g) {
  g.t += DT;
  if (g.nudge > 0) g.nudge = Math.max(0, g.nudge - DT * 1.6);
  g.tilt = g.nudge > 0 ? Math.sin(g.nudge * 14) * 0.07 * g.nudge * (g.nudgeX || 1) : 0;
  if (g.at === 'arrive') {
    const P = S.porch.find(q => q.id === g.id);
    g.size = ease(g.size, 1, 8);
    if (trot(g, P.x, P.z, 5.5)) {
      g.at = 'porch';
      g.t = 0;
      g.heading = faceIn(P);
    }
  } else if (g.at === 'led') {
    const p = S.players[g.leader],
      back = BACK[g.species] + p.lead.indexOf(g.id) * 1.05,
      x = p.x - Math.sin(p.heading) * back - Math.cos(p.heading) * 0.28,
      z = p.z - Math.cos(p.heading) * back + Math.sin(p.heading) * 0.28,
      ox = g.x,
      oz = g.z;
    g.x = ease(g.x, x, 13);
    g.z = ease(g.z, z, 13);
    g.speed = Math.hypot(g.x - ox, g.z - oz) / DT;
    g.hop = g.speed > 0.6 ? (g.hop || 0) + DT * 11 : 0;
    g.y = Math.abs(Math.sin(g.hop)) * 0.2;
    g.size = ease(g.size, 1, 10);
    if (g.speed > 0.6) g.heading = p.heading;
  } else if (g.at === 'asleep') {
    // over in one soft hop, then growing into its squares
    const k = clamp(g.t / 0.28);
    g.x = g.fromX + (g.spot.x - g.fromX) * k;
    g.z = g.fromZ + (g.spot.z - g.fromZ) * k;
    g.y = Math.sin(k * Math.PI) * 0.45;
    g.speed = 0;
    g.size = ease(g.size, SHAPES[g.species].size, 9);
    g.wake = g.golden && !S.stay ? clamp(1 - g.goldT / 1.6) : 0;
  } else if (g.at === 'leaving') {
    g.size = ease(g.size, 1, 6);
    g.pose = g.t < 0.9 ? 'wave' : undefined;
    if (g.t < 0.9) g.speed = 0;
    else {
      g.hop = (g.hop || 0) + DT * 11;
      g.y = Math.abs(Math.sin(g.hop)) * 0.3;
      if (trot(g, g.x < 0 ? -10.8 : 10.8, clamp(g.z + (g.z > -0.8 ? 0.01 : -0.01), -4.6, 4.9), 5)) dropGuest(S, g);
    }
  }
}
/** Empty cushions fill up again, and nobody is ever stuck: if nobody waiting fits, one the right size steps forward at each end. */
export function stepPorch(S) {
  for (const P of S.porch) {
    if (P.id || P.held) {
      P.t = 0;
      continue;
    }
    P.t += DT;
    if (P.t > NAP.refill) callNext(S, P);
  }
  if (S.tick % 12) return;
  const waiting = S.porch.map(P => guest(S, P.id)).filter(g => g?.at === 'porch'),
    fit = g => fitsSomewhere(S.cells, g.species),
    none = S.free > 0 && !waiting.some(fit),
    // somebody has nothing to do, everybody has arrived, and no golden guest is about to make room
    dead =
      none &&
      waiting.length > 0 &&
      waiting.length + S.porch.filter(P => P.held).length === 6 &&
      S.players.some(p => !p.lead.some(id => fit(guest(S, id)))) &&
      (S.stay || !S.guests.some(g => g.golden && g.goldT < 1.5));
  S.noneT = none || !S.free ? S.noneT + 0.2 : 0;
  if (!none) S.stuckT = 0;
  else if (dead) S.stuckT += 0.2;
  if (S.stuckT < (S.stay ? NAP.stuckLate : NAP.stuck)) return;
  S.stuckT = 0;
  const species = ['capybara', 'sheep', 'duck', 'bunny'].find(s => fitsSomewhere(S.cells, s));
  // whoever has sat there longest trots off for now, one at each end
  for (const side of [0, 1]) {
    const old = waiting
      .filter(g => S.porch.some(P => P.id === g.id && P.side === side))
      .sort((a, b) => b.t - a.t || a.id - b.id)[0];
    if (!old) continue;
    const P = S.porch.find(q => q.id === old.id);
    old.at = 'leaving';
    old.t = 0.9;
    callNext(S, P, species);
    ev(S, 'stepUp', P, { species });
  }
}
