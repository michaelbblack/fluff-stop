// Finding the way: distances for a ball or a pair of paws round the pond, and the best line over fresh snow. Used by the helper and the hints.
import { LEVEL as L } from '../../level.js';
import { clamp } from '../common.js';
import { NEED, RING, TUNE, angle, pace, radius, strip, swing } from './balls.js';
import { CELL, H, W, X0, Z0, colOf, midX, midZ, rowOf } from './snow.js';

const G = 0.5,
  GW = 37,
  GH = 21,
  GX = -9,
  GZ = -4.8;
const gx = i => GX + i * G,
  gz = j => GZ + j * G,
  at = (x, z) => clamp(Math.round((z - GZ) / G), 0, GH - 1) * GW + clamp(Math.round((x - GX) / G), 0, GW - 1);
const NB = [
  [1, 0, G],
  [-1, 0, G],
  [0, 1, G],
  [0, -1, G],
  [1, 1, G * 1.414],
  [1, -1, G * 1.414],
  [-1, 1, G * 1.414],
  [-1, -1, G * 1.414],
];
const near = (o, x, z, r) => (o.x - x) * (o.x - x) + (o.z - z) * (o.z - z) < r * r,
  cost = new Float32Array(GW * GH); // scratch, filled anew by every field()
/**
 * Metres to a place from everywhere, as an array to look things up in with far().
 * ball: its radius, or 0 for somebody on foot. waste: how many extra metres a metre of snow counts for. skip: a ball to look through.
 */
export function field(S, to, { ball = 0, waste = 0, skip = null } = {}) {
  const D = new Float32Array(GW * GH).fill(1e6),
    r = ball || 0.3,
    B = L.bounds;
  for (let j = 0; j < GH; j++)
    for (let i = 0; i < GW; i++) {
      const x = gx(i),
        z = gz(j);
      let c = 1;
      const e = ball
        ? Math.hypot(x / (RING.rx - 0.2), z / (RING.rz - 0.2))
        : Math.hypot(x / (2.6 + 0.25), z / (1 + 0.25));
      if (e < 1) c = 40;
      if (x < B.x0 + r - 0.3 || x > B.x1 - r + 0.3 || z < B.z0 + r - 0.3 || z > B.z1 - r + 0.3) c = 8;
      for (const f of S.friends)
        if (f.r && f !== to && near(f, x, z, (ball ? f.r : Math.min(f.r, 0.42)) + r)) c = Math.max(c, 25);
      for (const b of S.balls) if (b !== skip && b !== to && near(b, x, z, b.r + r)) c = Math.max(c, ball ? 3 : 8);
      if (waste) c += waste * S.snow.a[clamp(rowOf(z), 0, H - 1) * W + clamp(colOf(x), 0, W - 1)];
      cost[j * GW + i] = c;
    }
  // buckets instead of a heap: the steps are small and all alike
  const step = 0.25,
    Q = [[at(to.x, to.z)]];
  D[Q[0][0]] = 0;
  for (let q = 0; q < Q.length && q < 4000; q++) {
    const now = Q[q];
    if (!now) continue;
    for (const k of now) {
      if (Math.floor(D[k] / step) !== q) continue;
      const i = k % GW,
        j = (k / GW) | 0;
      for (let e = 0; e < 8; e++) {
        const nb = NB[e],
          u = i + nb[0],
          v = j + nb[1];
        if (u < 0 || v < 0 || u >= GW || v >= GH) continue;
        const n = v * GW + u,
          d = D[k] + (nb[2] * (cost[k] + cost[n])) / 2;
        if (d < D[n] - 1e-4) {
          D[n] = d;
          (Q[Math.floor(d / step)] ||= []).push(n);
        }
      }
    }
  }
  D.to = to;
  return D;
}
export const far = (D, x, z) => D[at(x, z)];
/** Where to head for from here to get closer: a point about a metre on. */
export function onward(D, x, z, steps = 3) {
  const to = D.to;
  let k = at(x, z);
  if (D[k] < 1.1) return to;
  for (let n = 0; n < steps; n++) {
    let best = k;
    const i = k % GW,
      j = (k / GW) | 0;
    for (const [di, dj] of NB) {
      const u = i + di,
        v = j + dj;
      if (u >= 0 && v >= 0 && u < GW && v < GH && D[v * GW + u] < D[best]) best = v * GW + u;
    }
    if (best === k) return to;
    k = best;
  }
  return { x: gx(k % GW), z: gz((k / GW) | 0) };
}

/** How white it is round about, 0..1, on the coarse grid. cool(x, z): 0..1 to look away from a place. */
export function whiteness(S, cool) {
  const a = S.snow.a,
    V = new Float32Array(GW * GH),
    one = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++)
    for (let i = 0; i < GW; i++) {
      const c = clamp(colOf(gx(i)), 0, W - 2),
        r = clamp(rowOf(gz(j)), 0, H - 2),
        k = r * W + c;
      one[j * GW + i] = ((a[k] + a[k + 1] + a[k + W] + a[k + W + 1]) / 4) * (cool ? cool(gx(i), gz(j)) : 1);
    }
  for (let j = 0; j < GH; j++)
    for (let i = 0; i < GW; i++) {
      let n = 0,
        m = 0;
      for (let dj = -2; dj <= 2; dj++)
        for (let di = -2; di <= 2; di++) {
          m++;
          const u = i + di,
            v = j + dj;
          if (u >= 0 && v >= 0 && u < GW && v < GH) n += one[v * GW + u];
        }
      V[j * GW + i] = n / m;
    }
  return V;
}
export const white = (V, x, z) => V[at(x, z)];

const mark = new Int32Array(W * H).fill(-1);
let stamp = 0;
/** What a ball would take up here, without taking it. been() first: it marks what this line has already cleared. */
function been(chain) {
  stamp++;
  for (let c = chain; c; c = c.up) for (const k of c.cells) mark[k] = stamp;
}
function take(S, x, z, r, chain) {
  const i0 = Math.max(0, colOf(x - r)),
    i1 = Math.min(W - 1, colOf(x + r)),
    j0 = Math.max(0, rowOf(z - r)),
    j1 = Math.min(H - 1, rowOf(z + r)),
    cells = [];
  let got = 0;
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const k = j * W + i;
      if (mark[k] === stamp || S.snow.a[k] < 0.05 || (midX(i) - x) ** 2 + (midZ(j) - z) ** 2 > r * r) continue;
      cells.push(k);
      got += S.snow.a[k];
    }
  return { got: got * CELL * CELL, cells, up: chain };
}
function blocked(S, ball, x, z, r) {
  if ((x / RING.rx) ** 2 + (z / RING.rz) ** 2 < 1.02 * 1.02) return true;
  for (const b of S.balls) if (b !== ball && near(b, x, z, b.r + r)) return true;
  for (const f of S.friends) if (f.r && near(f, x, z, f.r + r)) return true;
  return false;
}
const same = (beam, u) => {
  for (const q of beam) if (near(q, u.x, u.z, 0.18) && Math.abs(angle(q.h - u.h)) < 0.3) return true;
  return false;
};
/**
 * The best line for a ball from here until it holds `need`: { t, way: [{x, z}], m }. D: distances to where it has to go afterwards.
 * It keeps the few most hopeful lines at every half metre.
 */
export function line(S, from, need, D, V, { two = false, keep = 8, longest = 44, turns = 5, clear = 0 } = {}) {
  const B = L.bounds,
    speed = m => pace(m, two, true),
    home = pace(need, two, false);
  let beam = [{ x: from.x, z: from.z, h: from.heading, m: from.m, t: 0, chain: null, up: null, f: 0 }],
    best = null;
  for (let n = 0; n < longest && beam.length; n++) {
    const next = [];
    for (const s of beam) {
      const v = speed(s.m),
        ds = 0.45,
        w = strip(s.m) * (two ? TUNE.wide : 1),
        most = Math.min(1.3, (swing(s.m, two) * ds) / v) * 0.8;
      // it can swing right round where it stands, so the first step may go anywhere
      const ways = n ? turns : 12;
      been(s.chain);
      for (let q = 0; q < ways; q++) {
        const off = n ? most * ((2 * q) / (turns - 1) - 1) : ((q - 5.5) * Math.PI) / 6,
          h = s.h + off,
          r = radius(s.m),
          x = s.x + Math.sin(h) * ds,
          z = s.z + Math.cos(h) * ds;
        if (x < B.x0 + r || x > B.x1 - r || z < B.z0 + r || z > B.z1 - r) continue;
        if (blocked(S, from, x, z, r)) continue;
        const c = take(S, x, z, w, s.chain),
          m = s.m + c.got,
          t = s.t + ds / v + (n ? 0 : Math.abs(off) / swing(s.m, two)),
          left = need - m,
          u = { x, z, h, m, t, chain: c, up: s, f: 0 };
        if (left <= 0) {
          u.f = t + (far(D, x, z) + clear) / home;
          if (!best || u.f < best.f) best = u;
          continue;
        }
        const g = Math.max(0.12, white(V, x, z)) * 2 * w * v * 0.8;
        u.f = t + left / g + far(D, x, z) / home;
        next.push(u);
      }
    }
    next.sort((a, b) => a.f - b.f);
    // lines that have come to the same place are as good as one
    beam = [];
    for (const u of next) {
      if (best && u.f > best.f + 1.5) break;
      if (same(beam, u)) continue;
      beam.push(u);
      if (beam.length >= keep) break;
    }
    if (best && n > 4 && !beam.length) break;
  }
  const end = best || beam[0];
  if (!end) return null;
  const way = [];
  for (let s = end; s; s = s.up) way.push({ x: s.x, z: s.z });
  way.reverse();
  return { t: best ? best.f : end.f + 8, full: !!best, way, m: end.m };
}
/** A few promising places to start a new ball that has to come to hold `need`. */
export function starts(S, p, need, D, V, W0, { n = 6, bias } = {}) {
  const out = [];
  const size = NEED.indexOf(need);
  for (let j = 1; j < GH - 1; j += 1)
    for (let i = 0; i < GW; i += 1) {
      const x = gx(i),
        z = gz(j),
        w = V[j * GW + i];
      const a = S.snow.a[clamp(rowOf(z), 0, H - 1) * W + clamp(colOf(x), 0, W - 1)];
      if (a < 0.6 || w < 0.12) continue;
      const v = pace(need * 0.6, false, true),
        g = Math.min(1, w * 1.35) * 2 * strip(need * 0.5) * v * 0.85;
      const f =
        far(W0, x, z) / 4.4 + need / g + (Math.max(0, far(D, x, z) - need * 0.3) / pace(need, false, false)) * 1;
      out.push({ x, z, f: f - (bias ? bias(x, z) : 0), size });
    }
  out.sort((a, b) => a.f - b.f);
  const few = [];
  for (const q of out) {
    if (few.some(k => Math.hypot(k.x - q.x, k.z - q.z) < 1.1)) continue;
    few.push(q);
    if (few.length >= n) break;
  }
  return few;
}
/** Out to the gate and straight back in: the line that opens a road. */
export const lane = side => [
  { x: side * 6.9, z: -0.35 },
  { x: side * 7.9, z: -0.35 },
  { x: side * 8.8, z: -0.3 },
  { x: side * 8.7, z: 0.35 },
  { x: side * 7.7, z: 0.35 },
  { x: side * 6.6, z: 0.35 },
  { x: side * 5.5, z: 0.35 },
  { x: side * 4.5, z: 0.5 },
];
export { X0, Z0 };
/** The best patch of snow for somebody standing here. */
export function whitest(S, from) {
  const V = whiteness(S);
  let best = from,
    k = -1;
  for (let x = -8.5; x <= 8.5; x += 1)
    for (let z = -4.2; z <= 4.6; z += 1) {
      const q = white(V, x, z) - Math.hypot(x - from.x, z - from.z) * 0.12;
      if (q > k) {
        k = q;
        best = { x, z };
      }
    }
  return best;
}
