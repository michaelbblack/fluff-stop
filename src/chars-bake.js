// SDF -> seamless plush mesh. Species are lists of primitives (rest pose, metres, facing +Z).
import * as THREE from 'three';

export const BONES = [
  'body',
  'chest',
  'head',
  'earL',
  'earR',
  'armL',
  'armR',
  'foreL',
  'foreR',
  'legL',
  'legR',
  't1',
  't2',
  't3',
];
export const B = Object.fromEntries(BONES.map((n, i) => [n, i]));
export const NB = BONES.length;
const PARENT = [-1, 0, 1, 2, 2, 1, 1, 5, 6, 0, 0, 0, 11, 12];
export { PARENT };
const flip = { earL: 'earR', armL: 'armR', foreL: 'foreR', legL: 'legR' };

// ellipsoid / rounded cone. o: {k: blend radius, rot:[x,y,z], flat: z squash for cones, m: mirror in x, sub: carve}
export const E = (bone, tag, c, r, o = {}) => ({ t: 0, bone, tag, c, r, ...o });
export const C = (bone, tag, a, b, ra, rb, o = {}) => ({ t: 1, bone, tag, a, b, ra, rb, ...o });

function compile(prims) {
  const out = [];
  const add = (p, s) => {
    const q = {
      t: p.t,
      bone: B[s < 0 ? flip[p.bone] || p.bone : p.bone],
      tag: p.tag,
      k: p.k ?? 0.05,
      sub: !!p.sub,
      side: s,
    };
    if (p.t === 0) {
      q.cx = p.c[0] * s;
      q.cy = p.c[1];
      q.cz = p.c[2];
      q.rx = p.r[0];
      q.ry = p.r[1];
      q.rz = p.r[2];
      q.R = Math.max(...p.r);
      const e = p.rot || [0, 0, 0];
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(e[0], e[1] * s, e[2] * s)).transpose();
      q.m = p.rot ? m.elements : null;
    } else {
      q.ax = p.a[0] * s;
      q.ay = p.a[1];
      q.az = p.a[2];
      q.dx = p.b[0] * s - q.ax;
      q.dy = p.b[1] - q.ay;
      q.dz = p.b[2] - q.az;
      q.ra = p.ra;
      q.rb = p.rb;
      q.f = p.flat || 1;
      q.cx = q.ax + q.dx / 2;
      q.cy = q.ay + q.dy / 2;
      q.cz = q.az + q.dz / 2;
      q.R = Math.hypot(q.dx, q.dy, q.dz) / 2 + Math.max(q.ra, q.rb);
    }
    out.push(q);
  };
  for (const p of prims) {
    add(p, 1);
    if (p.m) add(p, -1);
  }
  return out;
}
function dist(q, x, y, z) {
  x -= q.t ? q.ax : q.cx;
  y -= q.t ? q.ay : q.cy;
  z -= q.t ? q.az : q.cz;
  if (q.t === 0) {
    if (q.m) {
      const e = q.m,
        a = e[0] * x + e[4] * y + e[8] * z,
        b = e[1] * x + e[5] * y + e[9] * z;
      z = e[2] * x + e[6] * y + e[10] * z;
      x = a;
      y = b;
    }
    x /= q.rx;
    y /= q.ry;
    z /= q.rz;
    const k0 = Math.sqrt(x * x + y * y + z * z);
    x /= q.rx;
    y /= q.ry;
    z /= q.rz;
    const k1 = Math.sqrt(x * x + y * y + z * z);
    return k1 < 1e-6 ? -Math.min(q.rx, q.ry, q.rz) : (k0 * (k0 - 1)) / k1;
  }
  // flattened cones squash space along z around the axis
  const l2 = q.dx * q.dx + q.dy * q.dy + q.dz * q.dz;
  let h = (x * q.dx + y * q.dy + z * q.dz) / l2;
  h = h < 0 ? 0 : h > 1 ? 1 : h;
  const F = q.f + (1 - q.f) * h * h * 0.9;
  x -= q.dx * h;
  y -= q.dy * h;
  z = (z - q.dz * h) / F;
  const l = Math.sqrt(x * x + y * y + z * z),
    r = q.ra + (q.rb - q.ra) * h;
  return (l - r) * (q.f < 1 ? F + (1 - F) * (l > 1e-5 ? Math.sqrt(x * x + y * y) / l : 0) : 1);
}
function field(P) {
  const at = (A, x, y, z) => {
    let d = 10;
    for (let i = 0; i < A.length; i++) {
      const q = A[i],
        bx = x - q.cx,
        by = y - q.cy,
        bz = z - q.cz,
        k = q.k;
      if (!q.sub) {
        const b2 = bx * bx + by * by + bz * bz,
          lim = d + k + q.R;
        if (lim > 0 && b2 > lim * lim) continue;
      }
      const e = dist(q, x, y, z);
      if (q.sub) {
        const h = Math.max(k - Math.abs(-d - e), 0) / k;
        d = Math.max(d, -e) + h * h * k * 0.25;
      } else {
        const h = Math.max(k - Math.abs(d - e), 0) / k;
        d = Math.min(d, e) - h * h * k * 0.25;
      }
    }
    return d;
  };
  // Only the parts close by have a say, so space is cut into cubes that each remember theirs, worked out the first time one is asked
  const near = new Map(),
    here = (X, Y, Z) => {
      const x = (X + 0.5) * CUBE,
        y = (Y + 0.5) * CUBE,
        z = (Z + 0.5) * CUBE,
        reach = Math.max(0, at(P, x, y, z)) + 1.8 * CUBE;
      return P.filter(q => q.sub || Math.hypot(x - q.cx, y - q.cy, z - q.cz) - q.R - 1.5 * q.k < reach);
    };
  return (x, y, z) => {
    const X = Math.floor(x / CUBE),
      Y = Math.floor(y / CUBE),
      Z = Math.floor(z / CUBE),
      key = ((X + 512) * 1024 + Y + 512) * 1024 + Z + 512;
    let A = near.get(key);
    if (!A) near.set(key, (A = here(X, Y, Z)));
    return at(A, x, y, z);
  };
}
const CUBE = 0.08;

// fine = [y, k]: rows above y are k times as tall, so ears get more detail for few triangles
function surfaceNets(f, lo, hi, s, fine) {
  const nx = Math.ceil((hi[0] - lo[0]) / s) + 1,
    nz = Math.ceil((hi[2] - lo[2]) / s) + 1;
  const ys = [lo[1]];
  while (ys[ys.length - 1] < hi[1]) {
    const y = ys[ys.length - 1];
    ys.push(y + s * (fine && y > fine[0] ? fine[1] : 1));
  }
  const ny = ys.length;
  const g = new Float32Array(nx * ny * nz);
  let i = 0;
  // keep a grid column exactly on x=0 so meshes stay symmetric
  const x0 = -Math.floor(nx / 2) * s;
  if (fine)
    for (let z = 0; z < nz; z++)
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) g[i++] = f(x0 + x * s, ys[y], lo[2] + z * s);
  else
    for (let z = 0; z < nz; z += 4)
      for (let y = 0; y < ny; y += 4)
        for (let x = 0; x < nx; x += 4) {
          // blocks well away from the skin need only their sign
          const d = f(x0 + (x + 1.5) * s, ys[0] + (y + 1.5) * s, lo[2] + (z + 1.5) * s),
            far = Math.abs(d) > s * 5.5,
            z1 = Math.min(nz, z + 4),
            y1 = Math.min(ny, y + 4),
            x1 = Math.min(nx, x + 4);
          for (let c = z; c < z1; c++)
            for (let b = y; b < y1; b++)
              for (let a = x; a < x1; a++) g[a + b * nx + c * nx * ny] = far ? d : f(x0 + a * s, ys[b], lo[2] + c * s);
        }
  const id = new Int32Array(g.length).fill(-1),
    pos = [],
    idx = [],
    sy = nx,
    sz = nx * ny,
    c = new Float32Array(8);
  for (let z = 0; z < nz - 1; z++)
    for (let y = 0; y < ny - 1; y++)
      for (let x = 0; x < nx - 1; x++) {
        const o = x + y * sy + z * sz;
        let m = 0;
        for (let k = 0; k < 8; k++) {
          c[k] = g[o + (k & 1) + ((k >> 1) & 1) * sy + (k >> 2) * sz];
          if (c[k] < 0) m |= 1 << k;
        }
        if (m === 0 || m === 255) continue;
        let n = 0,
          px = 0,
          py = 0,
          pz = 0;
        for (let k = 0; k < 8; k++)
          for (let a = 1; a < 8; a <<= 1) {
            if (k & a) continue;
            const j = k | a;
            if (c[k] < 0 === c[j] < 0) continue;
            const t = c[k] / (c[k] - c[j]);
            px += (k & 1) + (a === 1 ? t : 0);
            py += ((k >> 1) & 1) + (a === 2 ? t : 0);
            pz += (k >> 2) + (a === 4 ? t : 0);
            n++;
          }
        id[o] = pos.length / 3;
        pos.push(x0 + (x + px / n) * s, ys[y] + ((ys[y + 1] - ys[y]) * py) / n, lo[2] + (z + pz / n) * s);
      }
  const quad = (a, b, c2, d, fl) => {
    const D = (p, q) =>
      (pos[p * 3] - pos[q * 3]) ** 2 + (pos[p * 3 + 1] - pos[q * 3 + 1]) ** 2 + (pos[p * 3 + 2] - pos[q * 3 + 2]) ** 2;
    if (fl) {
      const t = b;
      b = d;
      d = t;
    }
    if (D(a, c2) < D(b, d)) idx.push(a, b, c2, a, c2, d);
    else idx.push(a, b, d, b, c2, d);
  };
  for (let z = 1; z < nz - 1; z++)
    for (let y = 1; y < ny - 1; y++)
      for (let x = 1; x < nx - 1; x++) {
        const o = x + y * sy + z * sz,
          v = g[o] < 0;
        if (v !== g[o + 1] < 0) quad(id[o - sy - sz], id[o - sz], id[o], id[o - sy], !v);
        if (v !== g[o + sy] < 0) quad(id[o - 1 - sz], id[o - 1], id[o], id[o - sz], !v);
        if (v !== g[o + sz] < 0) quad(id[o - 1 - sy], id[o - sy], id[o], id[o - 1], !v);
      }
  return { pos: new Float32Array(pos), idx: new Uint16Array(idx) };
}

export function bakeSpecies(sp, cellScale = 1) {
  const P = compile(sp.prims),
    f = field(P);
  const lo = [9, 9, 9],
    hi = [-9, -9, -9];
  for (const q of P) {
    if (q.sub) continue;
    const c = [q.cx, q.cy, q.cz],
      r = q.t ? [q.R, q.R, q.R] : q.m ? [q.R, q.R, q.R] : [q.rx, q.ry, q.rz];
    for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i], c[i] - r[i] - 0.08);
      hi[i] = Math.max(hi[i], c[i] + r[i] + 0.08);
    }
  }
  hi[0] = Math.max(hi[0], -lo[0]);
  lo[0] = -hi[0];
  lo[1] = Math.max(lo[1], -0.12);
  const { pos, idx } = surfaceNets(f, lo, hi, (sp.cell || 0.032) * cellScale, sp.fine);
  const n = pos.length / 3,
    nor = new Float32Array(n * 3),
    G = [0, 0, 0];
  const grad = (x, y, z) => {
    const e = 0.004;
    const a = f(x + e, y - e, z - e),
      b = f(x - e, y - e, z + e),
      c = f(x - e, y + e, z - e),
      d = f(x + e, y + e, z + e);
    G[0] = a - b - c + d;
    G[1] = -a - b + c + d;
    G[2] = -a + b - c + d;
    const l = Math.hypot(...G) || 1;
    G[0] /= l;
    G[1] /= l;
    G[2] /= l;
    return l / (4 * e);
  };
  // adjacency-lite smoothing, then snap to the surface
  const acc = new Float32Array(n * 3),
    cnt = new Float32Array(n);
  const smooth = (A, dim, w) => {
    const S = dim === 3 ? acc : new Float32Array(n * dim);
    S.fill(0);
    cnt.fill(0);
    for (let i = 0; i < idx.length; i += 3)
      for (let e = 0; e < 3; e++) {
        const a = idx[i + e],
          b = idx[i + ((e + 1) % 3)];
        for (let d = 0; d < dim; d++) {
          S[a * dim + d] += A[b * dim + d];
          S[b * dim + d] += A[a * dim + d];
        }
        cnt[a]++;
        cnt[b]++;
      }
    for (let v = 0; v < n; v++)
      for (let d = 0; d < dim; d++) A[v * dim + d] += (S[v * dim + d] / cnt[v] - A[v * dim + d]) * w;
  };
  for (let it = 0; it < 3; it++) {
    if (it < 2) smooth(pos, 3, 0.5);
    for (let v = 0; v < n; v++) {
      const o = v * 3,
        d = f(pos[o], pos[o + 1], pos[o + 2]),
        g = grad(pos[o], pos[o + 1], pos[o + 2]),
        s = Math.max(-0.02, Math.min(0.02, d / Math.max(g, 0.4)));
      for (let i = 0; i < 3; i++) {
        pos[o + i] -= G[i] * s;
        nor[o + i] = G[i];
      }
    }
  }
  // weights
  const W = new Float32Array(n * NB),
    tags = [...new Set(P.filter(q => !q.sub).map(q => q.tag))],
    T = new Float32Array(n * tags.length),
    ds = new Float32Array(P.length),
    ao = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    const x = pos[v * 3],
      y = pos[v * 3 + 1],
      z = pos[v * 3 + 2];
    let mn = 9;
    for (let i = 0; i < P.length; i++) {
      if (P[i].sub) continue;
      ds[i] = dist(P[i], x, y, z);
      if (ds[i] < mn) mn = ds[i];
    }
    let ws = 0,
      ts = 0;
    for (let i = 0; i < P.length; i++) {
      if (P[i].sub) continue;
      const d = ds[i] - mn,
        w = Math.exp(-d / (sp.kind === 'quad' ? 0.019 : 0.024)),
        t = Math.exp(-d / 0.014);
      W[v * NB + P[i].bone] = Math.max(W[v * NB + P[i].bone], w);
      const ti = v * tags.length + tags.indexOf(P[i].tag);
      T[ti] = Math.max(T[ti], t);
    }
    for (let b = 0; b < NB; b++) {
      if (W[v * NB + b] < 0.06) W[v * NB + b] = 0;
      ws += W[v * NB + b];
    }
    for (let b = 0; b < NB; b++) W[v * NB + b] /= ws;
    for (let t = 0; t < tags.length; t++) ts += T[v * tags.length + t];
    for (let t = 0; t < tags.length; t++) T[v * tags.length + t] /= ts;
    const nx = nor[v * 3],
      ny = nor[v * 3 + 1],
      nz = nor[v * 3 + 2];
    let a = 0;
    a += Math.min(1, Math.max(0, f(x + nx * 0.06, y + ny * 0.06, z + nz * 0.06) / 0.06));
    a += Math.min(1, Math.max(0, f(x + nx * 0.16, y + ny * 0.16, z + nz * 0.16) / 0.16));
    ao[v] = (a / 2) * (0.72 + 0.28 * Math.min(1, y / 0.22 + 0.2) * (ny < -0.3 ? 0.75 + 0.25 * (1 + ny) : 1));
  }
  smooth(W, NB, 0.5);
  smooth(W, NB, 0.4);
  smooth(ao, 1, 0.5);
  const bi = new Uint8Array(n * 4),
    bw = new Uint8Array(n * 4),
    ord = [];
  for (let v = 0; v < n; v++) {
    ord.length = 0;
    for (let b = 0; b < NB; b++) if (W[v * NB + b] > 0.004) ord.push(b);
    ord.sort((a, b) => W[v * NB + b] - W[v * NB + a]);
    let s = 0;
    for (let i = 0; i < 4; i++) if (i < ord.length) s += W[v * NB + ord[i]];
    let r = 255;
    for (let i = 3; i >= 0; i--) {
      if (i < ord.length) {
        bi[v * 4 + i] = ord[i];
        bw[v * 4 + i] = i ? Math.round((W[v * NB + ord[i]] / s) * 255) : r;
        r -= bw[v * 4 + i];
      }
    }
  }
  // front surface lookup used by faces and aprons
  const ray = (ox, oy, oz, dx, dy, dz, max = 3) => {
    let t = 0;
    for (let i = 0; i < 90 && t < max; i++) {
      const d = f(ox + dx * t, oy + dy * t, oz + dz * t);
      if (d < 0.0006) break;
      t += d * 0.8;
    }
    return t;
  };
  const front = (x, y) => {
    const z = 1.6 - ray(x, y, 1.6, 0, 0, -1);
    grad(x, y, z);
    return { p: new THREE.Vector3(x, y, z), n: new THREE.Vector3(...G) };
  };
  const partial = pred => field(P.filter(q => pred(q)));
  return { sp, n, pos, nor, idx, bi, bw, T, tags, ao, f, front, ray, partial, tri: idx.length / 3 };
}
