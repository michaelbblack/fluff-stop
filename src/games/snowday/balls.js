// Snowballs: patting one, pushing it alone or together, and never getting stuck with it.
// The ball is the pivot. It rolls where it faces and turns towards the stick at a capped rate; whoever pushes stays behind it.
import { DT, TAU, clamp, dist, ev } from '../common.js';
import { knack } from '../../sim/gifts.js';
import { LEVEL as L } from '../../level.js';
import { collide } from '../../sim/players.js';
import { gave } from '../../sim/events.js';
import { CELL, scoop, snowNear, spill } from './snow.js';

export const SIZES = ['small', 'medium', 'large'],
  NEED = [4.5, 11, 21], // square metres of snow in a ball of each size
  RAD = [0.35, 0.5, 0.65],
  RING = { rx: 3.6, rz: 2 }, // the friends stand on this oval
  MOST = 5, // loose balls about at once
  PAT = 0.6,
  REACH = 0.75; // from paws to the side of a ball
const HOLD = 0.3, // from the side of a ball to the middle of whoever pushes it
  SOFT = 0.12; // the ring as balls feel it lies this far inside, so a ball can reach the middle of a spot

export const TUNE = {
  deep: [0.6, 0.6, 0.6, 0.4], // how much of its pace a finished ball loses in untouched snow: the green trails are the quick way home
  plough: 0.3, // how much of that is left with two pushing
  wide: 1.35, // two pushers clear a wider strip
  duo: [2.8, 2.8, 3.3, 3.1], // and are quicker about it
};
const AT = [0, ...NEED],
  mix = (m, T) => {
    // T: value for a new ball, a small, a medium and a large one
    for (let i = 1; i < 4; i++)
      if (m <= AT[i]) return T[i - 1] + ((T[i] - T[i - 1]) * (m - AT[i - 1])) / (AT[i] - AT[i - 1]);
    return T[3];
  };
const WIDTH = [0.18, ...RAD],
  STRIP = [0.24, 0.27, 0.39, 0.52],
  // metres a second for finished balls, by two and by one, and for a growing one pushed alone
  HOME2 = [2.8, 2.8, 2.7, 2.5],
  GROW1 = [2.4, 2.4, 1.9, 1.3],
  HOME1 = [2.6, 2.6, 2.05, 1],
  SWING2 = [6.4, 5.6, 4.2, 3],
  SWING1 = [6, 5.2, 3.6, 2.1];
export const radius = m => mix(m, WIDTH),
  strip = m => mix(m, STRIP), // half the width it clears
  sizeOf = m => (m >= NEED[2] ? 2 : m >= NEED[1] ? 1 : m >= NEED[0] ? 0 : -1),
  /** Growing: it still takes up what it rolls over. */
  growing = b => b.size < b.goal;
/** Metres a second. */
export const pace = (m, two, grows) => (two ? mix(m, grows ? TUNE.duo : HOME2) : mix(m, grows ? GROW1 : HOME1)),
  /** Radians a second. */
  swing = (m, two) => mix(m, two ? SWING2 : SWING1);

export const angle = d => {
  d %= TAU;
  return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d;
};
const pushers = (S, b) => b.by.map(i => S.players[i]);
export const ballOf = (S, p) => (p.ball ? S.balls.find(b => b.id === p.ball) || null : null);

function newBall(S, p) {
  const h = p.heading,
    m0 = 0.02;
  const b = {
    id: ++S.ids,
    x: p.x + Math.sin(h) * (HOLD + 0.18),
    z: p.z + Math.cos(h) * (HOLD + 0.18),
    r: radius(m0),
    m: m0,
    size: -1,
    goal: 0,
    heading: h,
    v: 0,
    roll: 0, // metres rolled so far: turns the picture
    by: [],
    at: [-99, -99], // the tick each of the two last pushed it
    last: [p.i], // who pushed it last
    drop: false, // let go of inside its glow
    idle: 0,
    near: null, // the friend whose ring it is in: { id, fits, wants }
    side: 0, // which side the second pusher keeps to
    moved: 0, // metres a second, as it really went
    jam: 0, // seconds of pushing without getting anywhere
    rim: 0, // which way round the pond it is gliding: -1, 1, or 0
    rimT: 0, // seconds it goes on gliding after the last touch
    solo: 0, // seconds in which only the first one steers
  };
  // make room: the one left alone longest falls back to snow
  const loose = S.balls.filter(q => !q.by.length).sort((a, c) => a.size - c.size || c.idle - a.idle);
  if (S.balls.length >= MOST && loose.length) crumble(S, loose[0]);
  S.balls.push(b);
  b.m += scoop(S, b.x, b.z, 0.3);
  S.rolled++;
  return b;
}
export function crumble(S, b) {
  S.balls.splice(S.balls.indexOf(b), 1);
  spill(S, b.x, b.z, b.m);
  for (const p of S.players) if (p.ball === b.id) p.ball = null;
  ev(S, 'crumble', b, { r: b.r });
}
/** The ball these paws would take hold of. */
export function reachable(S, p) {
  let best = null,
    bd = 1e9;
  for (const b of S.balls) {
    if (b.by.length > 1 || b.by.includes(p.i)) continue;
    const d = dist(p, b) - b.r - HOLD,
      face = Math.cos(angle(Math.atan2(b.x - p.x, b.z - p.z) - p.heading)),
      k = d - face * 0.35;
    if (d < REACH && k < bd) {
      best = b;
      bd = k;
    }
  }
  return best;
}
export const patSpot = p => ({
  // never beyond the fence: with your nose against it there is still snow at your feet
  x: clamp(p.x + Math.sin(p.heading) * 0.5, -8.7, 8.7),
  z: clamp(p.z + Math.cos(p.heading) * 0.5, -4.5, 4.7),
});
/** Enough snow in front of these paws to start a ball with? */
export const canPat = (S, p) => {
  const q = patSpot(p);
  return snowNear(S, q.x, q.z, 0.35) > 0.06;
};
export function grab(S, p, b) {
  p.ball = b.id;
  p.grip = 0;
  if (!b.by.length) b.heading = Math.atan2(b.x - p.x, b.z - p.z);
  b.by.push(p.i);
  b.idle = 0;
  ev(S, 'grab', b, { p: p.i, r: b.r, two: b.by.length > 1 });
  if (b.by.length > 1 && !b.shared) {
    b.shared = true;
    ev(S, 'together', b, { p: p.i });
    const c = pushers(S, b).find(q => q.trait === 'crumpet');
    if (c) gave(S, c, b);
  }
}
export function letGo(S, p) {
  const b = ballOf(S, p);
  p.ball = null;
  p.vx = p.vz = 0;
  if (!b) return null;
  b.by = b.by.filter(i => i !== p.i);
  if (!b.by.length) b.v = 0;
  if (b.near?.fits) b.drop = true; // one of two is enough
  ev(S, 'letgo', b, { p: p.i, r: b.r });
  return b;
}
/** Down and up again on A: pat a ball together, take hold of one, let go of it. Gives back a ball that was just let go. */
export function paws(S, p, k) {
  if (p.ball || p.work || !k.held.a) p.free = 0;
  if (p.ball) {
    const b = ballOf(S, p);
    if (!b || !k.held.a) return letGo(S, p);
    if (k.hit.b && b.goal < 2) {
      if (b.goal <= b.size + (b.size < 0 ? 1 : 0)) {
        b.goal++;
        p.grew = true;
        S.steps++;
        ev(S, 'bigger', b, { p: p.i, goal: b.goal });
      }
    }
    return null;
  }
  if (p.work) {
    if (!k.held.a) {
      ev(S, 'pause', p.work, { p: p.i, kind: 'pat', early: true });
      p.work = null;
      return null;
    }
    const w = p.work;
    w.p = p.workP = Math.min(1, w.p + DT / (PAT / (knack(p, 'hands') * (p.power > 0 ? 4 : 1))));
    if (w.p >= 1) {
      p.work = null;
      const b = newBall(S, p);
      ev(S, 'patted', b, { p: p.i });
      S.steps++;
      grab(S, p, b);
      p.pats++;
      if (p.trait === 'bee') gave(S, p, p, { sec: 0.2 });
    }
    return null;
  }
  if (k.held.a) p.free += DT;
  if (k.hit.a || (k.held.a && (p.want > 0 || (p.free > 0.6 && k.m > 0)))) {
    // a press a moment too early still counts, and so does A kept down while walking on to the next patch of snow
    if (k.hit.a) p.want = 0.35;
    const b = reachable(S, p);
    if (b) grab(S, p, b);
    else if (canPat(S, p)) {
      const q = patSpot(p);
      p.work = { kind: 'pat', x: q.x, z: q.z, y: 1.5, icon: 'snow', color: '#ffffff', p: 0 };
      p.workP = 0;
    }
    if (p.ball || p.work) p.want = 0;
  }
  if (p.want > 0 && (p.want -= DT) <= 0 && k.held.a) p.sorry = 1.6;
  return null;
}

/** Keeps a ball inside the fence and outside the ring of friends. */
export function fence(b) {
  const B = L.bounds,
    x = b.x,
    z = b.z;
  const e = Math.hypot(b.x / (RING.rx - SOFT), b.z / (RING.rz - SOFT));
  if (e < 1) {
    // straight out along the slope of the oval; two goes is plenty for steps this small
    if (e < 0.01) b.z = RING.rz;
    else
      for (let k = 0; k < 3; k++) {
        const q = Math.hypot(b.x / (RING.rx - SOFT), b.z / (RING.rz - SOFT)),
          nx = b.x / (RING.rx - SOFT) ** 2,
          nz = b.z / (RING.rz - SOFT) ** 2,
          g = Math.hypot(nx, nz) || 1;
        if (q >= 1) break;
        const s = Math.min(1, ((1 - q) * q) / g);
        b.x += (nx / g) * s;
        b.z += (nz / g) * s;
      }
  }
  b.x = clamp(b.x, B.x0 + b.r, B.x1 - b.r);
  b.z = clamp(b.z, B.z0 + b.r, B.z1 - b.r);
  return x !== b.x || z !== b.z;
}
const apart = (b, o, gap, share = 1) => {
  // moves b away from o until they are gap apart
  let dx = b.x - o.x,
    dz = b.z - o.z,
    d = Math.hypot(dx, dz);
  if (d >= gap) return false;
  if (d < 0.001) {
    dx = 0;
    dz = d = 1;
  }
  const q = ((gap - d) / d) * share;
  b.x += dx * q;
  b.z += dz * q;
  return true;
};
function settle(S, b) {
  for (const f of S.friends) if (f.r) apart(b, f, f.r + b.r);
  fence(b);
  // caught between two friends too close together for it: it is squeezed out, away from the pond
  if (!S.friends.some(f => f.r && dist(f, b) < f.r + b.r - 0.01)) return;
  const ox = b.x / RING.rx ** 2,
    oz = b.z / RING.rz ** 2,
    o = Math.hypot(ox, oz) || 1;
  b.x += (ox / o) * DT * 2;
  b.z += (oz / o) * DT * 2;
}
/** Where the k-th of n pushers stands, right behind the ball or side by side. */
function stand(b, k, n) {
  const d = b.r + HOLD,
    side = n > 1 ? Math.asin(Math.min(1, 0.36 / d)) * (k ? 1 : -1) * b.side : 0,
    h = b.heading + Math.PI + side;
  return { x: b.x + Math.sin(h) * d, z: b.z + Math.cos(h) * d };
}
/** Friends, balls and the fence, for somebody on foot. */
export function solid(S, p) {
  for (const f of S.friends) if (f.r) apart(p, f, Math.min(f.r, 0.42) + 0.3);
  for (const b of S.balls) if (b.id !== p.ball) apart(p, b, b.r + 0.26);
}
/** 0 on green ground .. 1 in deep snow: what lies just ahead of a ball. */
function depth(S, b) {
  const r = strip(b.m),
    d = b.r * 0.6;
  return clamp(
    snowNear(S, b.x + Math.sin(b.heading) * d, b.z + Math.cos(b.heading) * d, r) /
      (Math.PI * (r + CELL / 2) ** 2) /
      0.8,
  );
}
/** Pushed up against a friend, a ball slips round the side away from the pond, so the corner between friend and ring never keeps it. */
function past(S, b) {
  const hx = Math.sin(b.heading),
    hz = Math.cos(b.heading);
  let f = null,
    most = 0.2;
  for (const q of S.friends) {
    if (!q.r || (b.near?.fits && b.near.id === q.id)) continue;
    const d = dist(q, b),
      c = ((q.x - b.x) * hx + (q.z - b.z) * hz) / (d || 1);
    if (d < q.r + b.r + 0.06 && c > most) {
      most = c;
      f = q;
    }
  }
  if (!f) return null;
  const ox = f.x / RING.rx ** 2,
    oz = f.z / RING.rz ** 2,
    o = Math.hypot(ox, oz),
    d = dist(f, b) || 1;
  if (-(hx * ox + hz * oz) / o > 0.9) return null; // straight at the pond: nowhere to slip to
  let tx = -(f.z - b.z) / d,
    tz = (f.x - b.x) / d;
  const along = tx * hx + tz * hz;
  const k = along + (tx * ox + tz * oz) / o >= 0 ? 1 : -1;
  tx *= k;
  tz *= k;
  return along * k > 0.75 ? null : { x: tx * 0.75, z: tz * 0.75 };
}
/**
 * Pushed at the pond or at the friends around it, a ball never stops dead: it goes round the outside, the way the stick leans,
 * and carries on when the way is clear. Gives back where to steer it instead, or null.
 */
function rim(S, b, mx, mz, m) {
  const x = b.x / (RING.rx - SOFT) ** 2,
    z = b.z / (RING.rz - SOFT) ** 2,
    o = Math.hypot(x, z) || 1,
    nx = x / o,
    nz = z / o,
    along = (nx * mz - nz * mx) / (m || 1);
  if (m < 0.3 || mx * nx + mz * nz > -0.02 * m || (b.near?.fits && !growing(b))) {
    b.rim = b.rimT = 0;
    return null;
  }
  const at = Math.hypot(b.x / (RING.rx - SOFT), b.z / (RING.rz - SOFT)) < 1.03,
    shut = S.friends.some(
      f => f.r && dist(f, b) < f.r + b.r + 0.06 && (f.x - b.x) * mx + (f.z - b.z) * mz > 0.3 * m * dist(f, b),
    );
  if (at || shut) b.rimT = 0.5;
  else if ((b.rimT = (b.rimT || 0) - DT) <= 0) {
    b.rim = b.rimT = 0;
    return null;
  }
  if (!b.rim || along * b.rim < -0.35)
    b.rim = Math.abs(along) > 0.02 ? Math.sign(along) : nx * Math.cos(b.heading) >= nz * Math.sin(b.heading) ? 1 : -1;
  const k = b.rim * (0.65 + 0.35 * Math.abs(along)) * m;
  return { x: -nz * k, z: nx * k };
}
export function stepBall(S, b) {
  const by = pushers(S, b),
    [lead, mate] = by;
  if (!lead) {
    b.idle += DT;
    b.v = b.moved = 0;
    settle(S, b); // a friend may have come to stand here
    return;
  }
  if (mate && !b.side)
    // whoever joins keeps the side they came from
    b.side = angle(Math.atan2(mate.x - b.x, mate.z - b.z) - b.heading - Math.PI) >= 0 ? 1 : -1;
  if (!mate) b.side = 0;
  for (const i of b.by) b.at[i] = S.tick;
  b.last = [0, 1].filter(i => S.tick - b.at[i] < 50);
  // the first one steers and the second leans in a little; if the first is only leaning on it, the second steers
  let mx = lead.stick.mx,
    mz = lead.stick.mz;
  if (mate) {
    // two who pull different ways and get nowhere: for a moment only the first one counts
    if (b.jam > 1.5) b.solo = 2;
    else if (b.solo > 0) b.solo -= DT;
    const k = !lead.stick.m ? 1 : b.solo > 0 ? 0 : 0.3;
    mx += mate.stick.mx * k;
    mz += mate.stick.mz * k;
  }
  const round = rim(S, b, mx, mz, Math.hypot(mx, mz));
  if (round) {
    mx = round.x;
    mz = round.z;
  }
  let aim = 0;
  const m = Math.min(1, Math.hypot(mx, mz)),
    two = !!mate,
    grows = growing(b);
  let v = 0;
  if (m > 0.01) {
    const off = angle(Math.atan2(mx, mz) - b.heading),
      most = swing(b.m, two) * DT;
    b.heading = angle(b.heading + clamp(off, -most, most));
    const c = (aim = Math.cos(off));
    v = pace(b.m, two, grows) * m * (c > 0.9 ? 1 : c > 0 ? 0.35 + 0.72 * c : 0.12);
    if (!grows && !by.some(p => p.trait === 'marmalade'))
      v *= 1 - mix(b.m, TUNE.deep) * (two ? TUNE.plough : 1) * depth(S, b);
    if (round && !two) v *= 1 + 0.45 * clamp((b.m - NEED[1]) / (NEED[2] - NEED[1])); // the long way round shall not feel long
    if (by.some(p => p.buff > 0)) v *= 1.2;
    if (two && by.some(p => p.trait === 'crumpet')) v *= 1.1;
    const bee = by.find(p => p.trait === 'bee');
    if (bee && b.m > NEED[1]) {
      v *= two ? 1.05 : 1.25;
      if (b.m > NEED[1] && (bee.beeT = (bee.beeT || 0) + DT) > 4) {
        bee.beeT = 0;
        gave(S, bee, bee, { sec: 1 });
      }
    }
  }
  b.v += (v - b.v) * Math.min(1, DT * 9);
  const ox = b.x,
    oz = b.z;
  const way = (m > 0.3 && past(S, b)) || { x: Math.sin(b.heading), z: Math.cos(b.heading) };
  b.x += way.x * b.v * DT;
  b.z += way.z * b.v * DT;
  settle(S, b);
  // the ones lying about are nudged out of the way, and so is anybody dawdling in front
  for (const o of S.balls)
    if (o !== b && dist(o, b) < o.r + b.r) {
      if (o.by.length) apart(b, o, o.r + b.r);
      else {
        apart(o, b, o.r + b.r);
        settle(S, o);
        for (const q of S.balls) if (q !== o && q !== b && !q.by.length && apart(q, o, q.r + o.r)) settle(S, q);
        apart(b, o, o.r + b.r);
      }
    }
  for (const p of S.players)
    if (p.ball !== b.id && dist(p, b) < b.r + 0.28) {
      apart(p, b, b.r + 0.3);
      collide(p, 0.3);
      apart(b, p, b.r + 0.24);
    }
  // room to stand behind it: with a fence at their back they pull the ball out instead
  by.forEach((p, k) => {
    const q = stand(b, k, by.length),
      x = q.x,
      z = q.z,
      was = { x: q.x, z: q.z, y: 0, i: p.i, ball: b.id };
    solid(S, was);
    collide(was, 0.3);
    const dx = was.x - x,
      dz = was.z - z,
      d = Math.hypot(dx, dz);
    if (d > 0.001) {
      const c = Math.min(1, (4 * DT) / d);
      b.x += dx * c;
      b.z += dz * c;
    }
  });
  settle(S, b);
  const d = Math.hypot(b.x - ox, b.z - oz);
  b.roll += d;
  b.moved = d / DT;
  b.jam = m > 0.3 && aim > 0.5 && b.moved < 0.3 ? b.jam + DT : 0;
  if (d > 0.0005) sweep(S, b);
  by.forEach((p, k) => {
    const q = stand(b, k, by.length),
      x = p.x,
      z = p.z;
    p.grip = Math.min(1, p.grip + DT / 0.16);
    const g = p.grip >= 1 ? (two ? 0.4 : 1) : p.grip * 0.5;
    p.x += (q.x - p.x) * g;
    p.z += (q.z - p.z) * g;
    solid(S, p);
    collide(p, 0.3);
    p.heading = Math.atan2(b.x - p.x, b.z - p.z);
    p.speed = Math.hypot(p.x - x, p.z - z) / DT;
    p.stats.dist += p.speed * DT;
  });
}
/** Clears the ground under it and grows by exactly what it took. */
function sweep(S, b) {
  const grows = growing(b),
    next = grows ? NEED[b.size + 1] : 0,
    r = strip(b.m) * (b.by.length > 1 ? TUNE.wide : 1);
  if (!grows) {
    S.waste += scoop(S, b.x, b.z, r);
    return;
  }
  b.m += scoop(S, b.x, b.z, r, next - b.m + 0.0001);
  b.r = radius(b.m);
  if (b.m >= next - 0.001) {
    b.m = next;
    b.size++;
    b.goal = Math.max(b.goal, b.size);
    b.r = RAD[b.size];
    S.steps++;
    ev(S, 'chime', b, { p: b.by[0], size: b.size, more: b.goal > b.size, r: b.r });
  }
}
/** Crumbs nobody came back for melt into the snow again, so they never pile up. */
export function tidy(S) {
  for (const b of [...S.balls]) if (!b.by.length && b.size < 0 && b.idle > (b.m < 1 ? 6 : 25)) crumble(S, b);
}
