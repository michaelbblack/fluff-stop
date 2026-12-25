// The snow itself: a grid of how much lies where, the clouds that bring more, and the roads that open where it is gone.
import { DT, clamp, ev } from '../common.js';

export const CELL = 0.25,
  W = 72,
  H = 39,
  X0 = -9,
  Z0 = -4.75, // the corner of cell 0; its middle is half a cell further in
  TERRACE = { rx: 4.8, rz: 3.2 }, // never any snow in here
  GATE = 9;
export const WARN = 10, // seconds the shadow of a cloud lies there before it snows
  FALL = 8; // seconds it snows for
const WEST = [-9, 0],
  EAST = [0, 9],
  ALL = [-9, 9];
/** When the clouds come over, and which part of the garden they cover. */
export const cloudsFor = flip => {
  const [a, b] = flip ? [EAST, WEST] : [WEST, EAST];
  return [
    { at: 50, x: a },
    { at: 80, x: b },
    { at: 110, x: a },
    { at: 140, x: b },
    { at: 170, x: ALL },
  ];
};
export const midX = i => X0 + (i + 0.5) * CELL,
  midZ = j => Z0 + (j + 0.5) * CELL,
  colOf = x => Math.floor((x - X0) / CELL),
  rowOf = z => Math.floor((z - Z0) / CELL);
/**
 * How far the edge of a cloud bulges east at this z: billows, not a ruler. The picture draws the same line (BILLOW in the shader).
 */
export const billow = z => 0.8 * Math.sin(z * 1.15 + 0.7) + 0.4 * Math.sin(z * 2.9 + 2.1);
export const BILLOW = '(.8*sin((Z)*1.15+.7)+.4*sin((Z)*2.9+2.1))';
// where the edge down the middle runs, row by row, on a grid coarse enough to be the same in every browser
const EDGE = Array.from({ length: H }, (_, j) => Math.round(billow(Z0 + (j + 0.5) * CELL) * 64) / 64);
/** 1 where snow can lie at all, 0 on the terrace. */
export const BED = new Uint8Array(W * H);
for (let j = 0; j < H; j++)
  for (let i = 0; i < W; i++) BED[j * W + i] = (midX(i) / TERRACE.rx) ** 2 + (midZ(j) / TERRACE.rz) ** 2 > 1 ? 1 : 0;

export function newSnow() {
  const a = new Float32Array(W * H);
  for (let k = 0; k < a.length; k++) a[k] = BED[k];
  return { w: W, h: H, x0: X0, z0: Z0, cell: CELL, a };
}
/** Notes which cells changed. The stage reads S.snowV and calls snowSeen once it has uploaded them. */
function touch(S, i0, j0, i1, j1) {
  const V = S.snowV;
  V.v++;
  V.i0 = Math.min(V.i0, i0);
  V.j0 = Math.min(V.j0, j0);
  V.i1 = Math.max(V.i1, i1);
  V.j1 = Math.max(V.j1, j1);
}
export const freshV = () => ({ v: 1, i0: 0, j0: 0, i1: W - 1, j1: H - 1 });
export const snowSeen = S => Object.assign(S.snowV, { i0: W, j0: H, i1: -1, j1: -1 });

export const snowAt = (S, x, z) => {
  const i = colOf(x),
    j = rowOf(z);
  return i < 0 || j < 0 || i >= W || j >= H ? 0 : S.snow.a[j * W + i];
};
/** Square metres of snow within r of a point. */
export function snowNear(S, x, z, r) {
  let n = 0;
  each(x, z, r, k => (n += S.snow.a[k]));
  return n * CELL * CELL;
}
function each(x, z, r, f) {
  const i0 = Math.max(0, colOf(x - r - 0.13)),
    i1 = Math.min(W - 1, colOf(x + r + 0.13)),
    j0 = Math.max(0, rowOf(z - r - 0.13)),
    j1 = Math.min(H - 1, rowOf(z + r + 0.13));
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const c = clamp((r + CELL / 2 - Math.hypot(midX(i) - x, midZ(j) - z)) / CELL); // how much of this cell is under it
      if (c > 0) f(j * W + i, c);
    }
}
/** Takes up what lies within r, at most `most` square metres, and says how much that was. */
export function scoop(S, x, z, r, most = 1e9) {
  const a = S.snow.a;
  let got = 0;
  each(x, z, r, (k, c) => {
    const left = Math.min(a[k], 1 - c),
      take = Math.min(a[k] - left, (most - got) / (CELL * CELL));
    if (take <= 0) return;
    a[k] = Math.fround(a[k] - take);
    got += take * CELL * CELL;
  });
  if (got > 0) {
    touch(
      S,
      Math.max(0, colOf(x - r)),
      Math.max(0, rowOf(z - r)),
      Math.min(W - 1, colOf(x + r)),
      Math.min(H - 1, rowOf(z + r)),
    );
    S.roadCheck = true;
  }
  return got;
}
/** A ball falls back to snow: spread over the bare ground around it. */
export function spill(S, x, z, m) {
  const a = S.snow.a;
  for (let r = 0.4; m > 0.001 && r < 4; r += 0.3)
    each(x, z, r, k => {
      const put = Math.min(BED[k] - a[k], m / (CELL * CELL));
      if (put <= 0) return;
      a[k] = Math.fround(a[k] + put);
      m -= put * CELL * CELL;
    });
  touch(S, 0, 0, W - 1, H - 1);
  S.roadCheck = true;
}

/** The clouds: a shadow first, then snow, and only where the ground is bare. */
export function stepClouds(S) {
  const n = S.clouds.find(c => S.time < c.at + FALL);
  if (!n || S.time < n.at - WARN) {
    S.cloud = null;
    return;
  }
  if (!S.cloud) {
    S.cloud = { x0: n.x[0], x1: n.x[1], z0: Z0, z1: Z0 + H * CELL, t: 0, on: false };
    ev(S, 'cloud', { x: (n.x[0] + n.x[1]) / 2, z: 0 }, { all: n.x === ALL });
  }
  const C = S.cloud;
  if (!C.on && S.time >= n.at) {
    C.on = true;
    ev(S, 'snowfall', { x: (n.x[0] + n.x[1]) / 2, z: 0 }, { all: n.x === ALL });
  }
  C.t = C.on ? S.time - n.at : S.time - n.at + WARN; // seconds of shadow, then seconds of snow
  if (!C.on || S.tick % 6) return;
  const a = S.snow.a,
    i0 = Math.max(0, colOf(C.x0 - (C.x0 === 0 ? 1.7 : -0.01))),
    i1 = Math.min(W - 1, colOf(C.x1 + (C.x1 === 0 ? 1.7 : -0.01))),
    add = (DT * 6) / FALL;
  for (let j = 0; j < H; j++)
    for (let i = i0; i <= i1; i++) {
      const k = j * W + i,
        // towards the edge down the middle it thins out
        far = C.x0 === 0 ? midX(i) - EDGE[j] : C.x1 === 0 ? EDGE[j] - midX(i) : 9;
      if (far > -0.4 && a[k] < BED[k]) a[k] = Math.fround(Math.min(1, a[k] + add * clamp(far + 0.4)));
    }
  touch(S, i0, 0, i1, H - 1);
  S.roadCheck = true;
}

const from = new Int32Array(W * H);
/** Is there green all the way from this gate to the terrace? The cells of the way there, or null. Corners count. */
export function findRoad(S, side) {
  const a = S.snow.a,
    q = [],
    ends = side < 0 ? [0, 1] : [W - 1, W - 2]; // a hand's breadth of snow at the gate is no obstacle
  from.fill(-2);
  for (const i0 of ends)
    for (let j = 0; j < H; j++)
      if (Math.abs(midZ(j)) < 1 && a[j * W + i0] < 0.45) {
        q.push(j * W + i0);
        from[j * W + i0] = -1;
      }
  for (let n = 0; n < q.length; n++) {
    const k = q[n],
      i = k % W,
      j = (k / W) | 0;
    if (!BED[k]) {
      const way = [];
      for (let c = k; c >= 0; c = from[c]) way.push({ x: midX(c % W), z: midZ((c / W) | 0) });
      return way.reverse();
    }
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        const u = i + di,
          v = j + dj,
          c = v * W + u;
        if (u < 0 || v < 0 || u >= W || v >= H || from[c] !== -2 || a[c] >= 0.45) continue;
        from[c] = k;
        q.push(c);
      }
  }
  return null;
}
