// What the days off share: a day without a spa in it, walking about, the high paw, closing time and the lesson card.
// Pure and deterministic, like the rest of the rules: no three.js, no Date, no Math.random.
import { LEVEL as L } from '../level.js';
import { ev, gave } from '../sim/events.js';
import { knack } from '../sim/gifts.js';
import { turn } from '../sim/paths.js';
import { collide } from '../sim/players.js';
import { DT, GIFT, RULES } from '../sim/rules.js';
import { createSim as spaDay } from '../sim/state.js';
export { ev, DT };
const DRYLAND = 1.12; // Cocoa has nobody to bathe today, and runs about instead
export const TAU = Math.PI * 2,
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  snap = v => Math.round(v * 1048576) / 1048576;

/** A seeded dice. The same seed always rolls the same numbers. */
export function dice(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** The usual day object, with the game's own state on top. seed 0 is the regular day. */
export function newDay(kind, { roles, traits, dayLength, seed = 0 } = {}, own = {}) {
  const S = spaDay({ roles, traits, dayLength: dayLength ?? L.dayLength });
  return Object.assign(S, { kind, seed, arriveIn: 1e9, tally: null, ...own });
}
/** Reads the buttons. hit: pressed this tick. held: still down. let go: gone this tick. */
export function buttons(p, I) {
  let mx = I.mx || 0,
    mz = I.mz || 0,
    m = Math.hypot(mx, mz);
  if (m > 1) {
    mx /= m;
    mz /= m;
    m = 1;
  }
  if (m < 0.18) mx = mz = m = 0;
  const bits = (I.a ? 1 : 0) | (I.x ? 2 : 0) | (I.b ? 4 : 0) | (I.y ? 8 : 0),
    hit = bits & ~p.prev,
    gone = p.prev & ~bits;
  p.prev = bits;
  const of = b => ({ a: !!(b & 1), x: !!(b & 2), b: !!(b & 4), y: !!(b & 8) });
  return { mx, mz, m, hit: of(hit), held: of(bits), gone: of(gone) };
}
/**
 * One tick on foot: walk, dash, slide along whatever is in the way.
 * b: from buttons(). o.speed: metres a second. o.dash: false where dashing is off. o.still: hold still. o.solid(p): push p out of the game's own things.
 */
export function walk(S, p, b, { speed = 4.4, dash = true, still = false, solid } = {}) {
  for (const k of ['dashCd', 'call', 'buff', 'cheer', 'boop', 'raise', 'power', 'hips']) if (p[k] > 0) p[k] -= DT;
  if (p.knock && (p.knock.t -= DT) <= 0) p.knock = null;
  let { mx, mz, m } = b;
  if (still || p.knock) mx = mz = m = 0;
  const max = speed * (p.buff > 0 ? 1.22 : 1) * knack(p, 'walk') * (p.trait === 'cocoa' ? DRYLAND : 1);
  if (dash && b.hit.b && p.dashCd <= 0 && !still && !p.knock) {
    p.dash = 0.2;
    p.dashCd = 0.7 / knack(p, 'dash');
    if (m) p.heading = Math.atan2(mx, mz);
    ev(S, 'dash', p, { p: p.i });
  }
  if (p.dash > 0 && !still) {
    p.dash -= DT;
    p.vx = Math.sin(p.heading) * 10.5;
    p.vz = Math.cos(p.heading) * 10.5;
  } else if (p.knock) {
    const k = p.knock.t / 0.26;
    p.vx = p.knock.x * k;
    p.vz = p.knock.z * k;
  } else {
    p.dash = 0;
    const k = Math.min(1, DT * 16);
    p.vx += (mx * max - p.vx) * k;
    p.vz += (mz * max - p.vz) * k;
  }
  if (m && p.dash <= 0) turn(p, Math.atan2(mx, mz), 16);
  const ox = p.x,
    oz = p.z;
  p.x += p.vx * DT;
  p.z += p.vz * DT;
  solid?.(p);
  collide(p, 0.3);
  p.speed = Math.hypot(p.x - ox, p.z - oz) / DT;
  p.stats.dist += p.speed * DT;
}
/** The two of them never walk through each other; a dash gives a proper boing. free(p): false for somebody who must not be moved. */
export function bumpPaws(S, free = () => true) {
  const [a, b] = S.players,
    R = 0.64;
  if (S.bumpCd > 0) S.bumpCd -= DT;
  let dx = b.x - a.x,
    dz = b.z - a.z,
    d = Math.hypot(dx, dz);
  if (d >= R) return;
  if (d < 0.001) {
    dx = 1;
    dz = 0;
    d = 1;
  }
  const nx = dx / d,
    nz = dz / d,
    over = R - Math.hypot(b.x - a.x, b.z - a.z),
    fa = free(a),
    fb = free(b);
  const dash = a.dash > 0 || b.dash > 0,
    v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
  if (v > 2 && !(S.bumpCd > 0)) {
    S.bumpCd = dash ? 0.5 : 0.8;
    ev(S, 'bump', { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, { dash, by: a.dash > 0 ? 0 : 1 });
    const k = S.players.find(p => p.trait === 'kiko');
    if (dash && k && !(k.hips > 0)) {
      k.hips = GIFT.hipRest;
      for (const q of S.players) q.buff = Math.max(q.buff, GIFT.zoom);
      gave(S, k, k, { hips: 1 });
    }
    for (const [q, k, f] of [
      [a, -1, fa],
      [b, 1, fb],
    ]) {
      const hit = q.dash > 0;
      q.boop = dash ? 0.55 : 0.25;
      if (!dash || !f) continue;
      q.dash = 0;
      q.knock = { x: nx * k * (hit ? 3.6 : 7.5), z: nz * k * (hit ? 3.6 : 7.5), t: 0.26 };
    }
  }
  const wa = fa ? (fb ? 0.5 : 1) : 0,
    wb = fb ? (fa ? 0.5 : 1) : 0;
  // a little to one side as well, so two who meet head on slip past each other
  a.x -= (nx - nz * 0.12) * over * wa;
  a.z -= (nz + nx * 0.12) * over * wa;
  b.x += (nx - nz * 0.12) * over * wb;
  b.z += (nz + nx * 0.12) * over * wb;
  if (wa) collide(a, 0.3);
  if (wb) collide(b, 0.3);
}
/** n: how many thirds of a high paw something was worth. */
export function inspire(S, n) {
  const was = S.spirit;
  S.spirit = Math.min(1, was + n / RULES.pawEvery + 1e-9);
  if (S.spirit >= 1 && was < 1) ev(S, 'spirit', S.players[0]);
}
/** Call it when p presses Y. A full meter gives both quick feet for a while. True when paws met. */
export function highPaw(S, p, secs = 10) {
  const o = S.players[1 - p.i],
    full = S.spirit >= 1;
  p.call = 0.9;
  ev(S, 'call', p, { p: p.i });
  if (!(dist(p, o) < 1.8 && (o.call > 0 || o.raise > 0) && S.hipawCd <= 0)) {
    if (full) p.raise = RULES.raise;
    return false;
  }
  S.hipawCd = 4;
  if (full) {
    S.spirit = 0;
    S.hipaws++;
    for (const q of S.players) q.buff = q.power = secs;
  }
  p.raise = o.raise = 0;
  p.cheer = o.cheer = 0.7;
  p.heading = Math.atan2(o.x - p.x, o.z - p.z);
  o.heading = p.heading + Math.PI;
  ev(S, 'hipaw', { x: (p.x + o.x) / 2, z: (p.z + o.z) / 2 }, { full });
  return true;
}
/** Points, shown where they were earned. */
export function earn(S, pts, at, o = {}) {
  S.score += pts;
  ev(S, 'earn', at, { pts, ...o });
}
/** Start of a tick. False once the day is over. */
export function tickStart(S) {
  if (S.over) return false;
  S.tick++;
  S.time += DT;
  S.t01 = Math.min(1, S.time / S.dayLength);
  if (S.hipawCd > 0) S.hipawCd -= DT;
  return true;
}
/** End of a tick: rounds everything to a fine grid, so a day is the same in every browser. Time up is the game's own business: call closeDay. */
export function tickEnd(S) {
  for (const o of [...S.players, ...S.guests]) {
    o.x = snap(o.x);
    o.z = snap(o.z);
    o.heading = snap(o.heading);
    if (o.vx !== undefined) {
      o.vx = snap(o.vx);
      o.vz = snap(o.vz);
    }
  }
}
/** Time to go home. The last picture of the day is taken by the screen that follows. */
export function closeDay(S) {
  if (S.over) return;
  S.over = true;
  S.photos = [{ time: S.time, guests: [], staff: [0, 1], n: 0, total: 0, bonus: 0 }];
  ev(S, 'closing');
}
/**
 * The coach for a new kind of day: a few steps on the real thing, no clock.
 * steps: [{ key, title?, text, target?(S, C), who?(S, C), setup?(S, C), done(S, seen, C), when?(C) }]
 * text may hold {a} {x} {b} {y} for the buttons and {m} for the stick. seen counts events by type since the step began.
 */
export function makeLesson(S, { trick, title, steps, people = [0], before }) {
  S.dayLength = 1e6;
  let seen = {};
  const C = {
    S,
    people,
    lesson: true,
    get duo() {
      return C.people.length > 1;
    },
    stage: 0,
    count: 0,
    now: null,
    done: false,
    total: () => steps.length,
    index: () => C.stage,
  };
  const enter = () => {
    seen = {};
    while (steps[C.stage]?.when && !steps[C.stage].when(C)) C.stage++;
    steps[C.stage]?.setup?.(S, C);
  };
  C.look = () => {
    while (steps[C.stage]?.done(S, seen, C)) next();
    const q = steps[C.stage];
    if (!q) {
      if (!C.done) C.learnt?.(trick);
      C.done = true;
      C.now = null;
      return;
    }
    const t = q.target?.(S, C),
      who = q.who?.(S, C);
    C.now = {
      key: q.key,
      title: q.title || title,
      text: typeof q.text === 'function' ? q.text(S, C, seen) : q.text,
      who,
      marks: t ? [{ x: t.x, z: t.z, p: t.p ?? -1, act: t.act || 'floor' }] : [],
    };
  };
  const next = () => {
    C.stage++;
    C.count++;
    enter();
  };
  C.before = () => before?.(S, C);
  C.after = events => {
    for (const e of events) seen[e.type] = (seen[e.type] || 0) + 1;
    C.look();
  };
  C.skip = () => {
    next();
    C.look();
  };
  enter();
  C.look();
  return C;
}
