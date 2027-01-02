// Building blocks for the city: everything goes into the environment's own bags, placed through a movable frame of reference.
import * as THREE from 'three';
import { LEVEL } from './level.js';
import { Bag, KIND, cyl, rbox, mat, rng, clamp, lerp, limb } from './env-core.js';

import { Leaves, CELL } from './env-plants.js';
import { roof as roofGeo } from './env-build.js';

export const WOOD = { kind: KIND.wood, c: '#b9764a', c2: '#8a5232' },
  GOLD = '#e9b45a',
  CREAM = '#f7ead2';
// Signs are pictures drawn with strokes, in a box from -1 to 1. Nothing here is a letter in any language.
const arc = (cx, cy, rx, ry, a = 0, b = 6.2832, n = 14) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = a + ((b - a) * i) / n;
    return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry];
  });
const wave = (x, y0, y1) =>
  Array.from({ length: 9 }, (_, i) => [x + Math.sin((i / 8) * 6.283) * 0.11, lerp(y0, y1, i / 8)]);
export const PIC = {
  paw: [
    arc(0, -0.38, 0.5, 0.4),
    arc(-0.66, 0.12, 0.17, 0.23, 0, 6.2832, 10),
    arc(-0.25, 0.56, 0.18, 0.25, 0, 6.2832, 10),
    arc(0.25, 0.56, 0.18, 0.25, 0, 6.2832, 10),
    arc(0.66, 0.12, 0.17, 0.23, 0, 6.2832, 10),
  ],
  fish: [
    [...arc(-0.2, 0, 0.62, 0.4, 0.5, 5.78, 16), [0.72, 0.42], [0.6, 0], [0.72, -0.42], [0.34, -0.19]],
    arc(-0.5, 0.1, 0.06, 0.06, 0, 6.2832, 6),
    arc(-0.3, 0, 0.16, 0.26, -1.1, 1.1, 6),
  ],
  bath: [
    arc(0, -0.15, 0.82, 0.6, 3.1416, 6.2832),
    [
      [-0.95, -0.15],
      [0.95, -0.15],
    ],
    wave(-0.38, 0.05, 0.8),
    wave(0, 0.1, 0.95),
    wave(0.38, 0.05, 0.8),
  ],
  bowl: [
    arc(0, 0.05, 0.8, 0.8, 3.1416, 6.2832),
    [
      [-0.98, 0.05],
      [0.98, 0.05],
    ],
    [
      [-0.05, 0.12],
      [0.75, 0.85],
    ],
    [
      [0.2, 0.12],
      [0.92, 0.7],
    ],
    arc(-0.35, 0.1, 0.3, 0.3, 0, 3.1416, 8),
  ],
  moon: [
    [...arc(0, 0, 0.8, 0.8, 0.9, 5.38, 16), ...arc(0.32, 0, 0.62, 0.62, 5.0, 1.28, 12)],
    arc(0.5, 0.3, 0.09, 0.09, 0, 6.2832, 6),
  ],
  bow: [
    [
      [0, 0],
      [-0.45, 0.5],
      [-0.95, 0.42],
      [-0.95, -0.42],
      [-0.45, -0.5],
      [0, 0],
      [0.45, 0.5],
      [0.95, 0.42],
      [0.95, -0.42],
      [0.45, -0.5],
      [0, 0],
    ],
    arc(0, 0, 0.17, 0.2, 0, 6.2832, 8),
    [
      [-0.08, -0.2],
      [-0.3, -0.85],
    ],
    [
      [0.08, -0.2],
      [0.3, -0.85],
    ],
  ],
  cup: [
    [
      [-0.6, 0.35],
      [-0.5, -0.6],
      [0.3, -0.6],
      [0.4, 0.35],
      [-0.6, 0.35],
    ],
    arc(0.45, -0.05, 0.28, 0.26, -1.5, 1.6, 8),
    wave(-0.28, 0.5, 1),
    wave(0.08, 0.5, 1),
  ],
  leaf: [
    [...arc(0, 0, 0.5, 0.85, -1.57, 1.57, 10), ...arc(0, 0, 0.5, 0.85, 1.57, 4.712, 10)],
    [
      [0, -1],
      [0, 0.55],
    ],
    [
      [0, -0.2],
      [0.26, 0.15],
    ],
    [
      [0, -0.4],
      [-0.26, -0.05],
    ],
  ],
  cloud: [
    [
      ...arc(-0.45, -0.1, 0.35, 0.3, 1.6, 4.7, 8),
      ...arc(0.5, -0.1, 0.35, 0.3, -1.57, 1.4, 8),
      ...arc(0.05, 0.2, 0.42, 0.4, 0.4, 2.7, 8),
      [-0.45, 0.2],
    ],
  ],
};
const M4 = THREE.Matrix4,
  IQ = new THREE.Vector3();
export function kit(seed = 7) {
  const B = new Bag(),
    Cl = new Bag(),
    L = new Leaves(),
    r = rng(seed),
    ao = [],
    lamps = [],
    paper = [],
    neon = [],
    glows = [];
  let T = null;
  const W = m => (T ? new M4().multiplyMatrices(T, m) : m),
    at = (x, y, z) => {
      IQ.set(x, y, z);
      if (T) IQ.applyMatrix4(T);
      return [IQ.x, IQ.y, IQ.z];
    };
  const k = {
    B,
    Cl,
    L,
    r,
    ao,
    lamps,
    paper,
    neon,
    glows,
    at,
    in(m, f) {
      const old = T;
      T = W(m);
      f();
      T = old;
    },
    add: (g, m, o) => B.add(g, W(m || mat(0, 0, 0)), o),
    box: (x, y, z, w, h, d, o = {}) => B.add(rbox(w, h, d, o.r), W(mat(x, y, z, o.rx, o.ry, o.rz)), o), // centre
    slab: (x, y, z, w, h, d, o = {}) => k.box(x, y + h / 2, z, w, h, d, o), // standing on y
    cyl: (x, y, z, r0, r1, h, o = {}) => B.add(cyl(r0, r1, h, o.seg), W(mat(x, y, z, o.rx, o.ry, o.rz)), o),
    ball: (x, y, z, s, o = {}) =>
      B.add(o.lo ? SM : SP, W(mat(x, y, z, 0, 0, 0, s, s * (o.sy ?? 1), s * (o.sz ?? 1))), o),
    tube: (p, a, b, o = {}) => B.add(limb(p, a, b, o.seg || 6, o.steps || 8), W(mat(0, 0, 0)), o),
    shade: (x, z, s, a = 0.5) => {
      const q = at(x, 0, z);
      ao.push([q[0], q[2], s, a]);
    },
    lamp: (x, y, z, p = 1, halo) => {
      const q = at(x, y, z);
      lamps.push({ x: q[0], y: q[1], z: q[2], p, halo: halo ? q[1] : undefined });
    },
    lantern: (x, y, z, s, i = 0, c) => {
      const q = at(x, y, z);
      paper.push([q[0], q[1], q[2], s, i, c]);
    },
    glow: (x, y, z, s, c) => {
      const q = at(x, y, z);
      glows.push([q[0], q[1], q[2], s, c]);
    },
    // a tower with rows of windows; cs = size of one bay
    tower(x, y0, z, w, h, d, c, o = {}) {
      const cw = o.cs ?? 1.3,
        ch = o.ch ?? cw * 1.15,
        sd = o.seed ?? 0.02 + r() * 0.96,
        nx = Math.max(1, Math.round((w * 0.92) / cw)),
        nz = Math.max(1, Math.round((d * 0.92) / cw)),
        ny = h / ch,
        side = (l, s, n) => [(l / (s * 0.92)) * n + n / 2, (l + 0) * 0, n];
      const op = { kind: KIND.win, c, c2: o.c2 ?? c, emis: sd, jitter: 0.03, noShadow: true, ...o.o };
      if (o.round) {
        const n = Math.max(6, Math.round((w * 3.1416) / cw));
        B.add(cyl(w / 2, w / 2, h, 22), W(mat(x, y0, z)), {
          ...op,
          sway: -1,
          g: (l, a, b, u) => [u * n, ny - (h - l[1]) / ch - 0.35, n],
        });
      } else
        B.add(rbox(w, h, d, o.r ?? Math.min(w, d) * 0.12), W(mat(x, y0 + h / 2, z, 0, o.ry ?? 0)), {
          ...op,
          g: (l, a, b) => {
            const q = Math.abs(b) >= Math.abs(a) ? side(l[0], w, nx) : side(l[2], d, nz);
            q[1] = ny - (h / 2 - l[1]) / ch - 0.35;
            return q;
          },
        });
    },
    roof: (x, y, z, o) => {
      const q = at(x, y, z),
        e = new THREE.Euler().setFromRotationMatrix(T || new M4(), 'YXZ');
      roofGeo(B, q[0], q[1], q[2], { ...o, ry: (o.ry || 0) + e.y });
    },
    // shingled roofs with straight eaves: every row sits a little proud of the next. slope: ridge a-b, eave c-d below b and a
    slope(a, b, c, d, rows, col) {
      const p = [],
        ix = [],
        P = (u, v) => [0, 1, 2].map(i => lerp(lerp(a[i], b[i], u), lerp(d[i], c[i], u), v));
      for (let j = 0; j < rows; j++) {
        const q = p.length / 3,
          v0 = j / rows,
          v1 = (j + 1) / rows,
          A = P(0, v0),
          D = P(1, v0),
          E = P(0, v1),
          F = P(1, v1);
        E[1] += 0.06;
        F[1] += 0.06;
        p.push(...A, ...D, ...E, ...F, ...E, ...F, E[0], E[1] - 0.09, E[2], F[0], F[1] - 0.09, F[2]);
        ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3, q + 4, q + 6, q + 5, q + 5, q + 6, q + 7);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      k.add(g, null, { kind: KIND.roof, c: col, jitter: 0.05, noShadow: true });
    },
    hip(x, y, z, hw, hd, rw, h, col, rows = 7) {
      const l = [x - rw, y + h, z],
        q = [x + rw, y + h, z],
        A = [x - hw, y, z + hd],
        C = [x + hw, y, z + hd],
        D = [x + hw, y, z - hd],
        E = [x - hw, y, z - hd];
      k.slope(l, q, C, A, rows, col);
      k.slope(q, l, E, D, rows, col);
      k.slope(q, q, D, C, rows, col);
      k.slope(l, l, A, E, rows, col);
      if (rw > 0.05) k.box(x, y + h + 0.04, z, rw * 2 + 0.2, 0.13, 0.18, { c: '#fff1dc', noShadow: true });
      k.box(x, y - 0.03, z, hw * 2, 0.1, hd * 2, { c: '#fff1dc', noShadow: true });
    },
    gable(x, y, z, w, d, h, wall, col, rows = 7) {
      const f = z + d / 2,
        b = z - d / 2,
        g = new THREE.BufferGeometry();
      g.setAttribute(
        'position',
        new THREE.Float32BufferAttribute([x - w / 2, y, f - 0.15, x + w / 2, y, f - 0.15, x, y + h, f - 0.15], 3),
      );
      g.setIndex([0, 1, 2]);
      g.computeVertexNormals();
      k.add(g, null, { c: wall, noShadow: true });
      const s = 0.22,
        e = y - (s * h) / (w / 2);
      k.slope([x, y + h, f + 0.12], [x, y + h, b], [x + w / 2 + s, e, b], [x + w / 2 + s, e, f + 0.12], rows, col);
      k.slope([x, y + h, b], [x, y + h, f + 0.12], [x - w / 2 - s, e, f + 0.12], [x - w / 2 - s, e, b], rows, col);
      const l = Math.hypot(w / 2 + s, h + y - e),
        an = Math.atan2(h + y - e, w / 2 + s);
      for (const q of [-1, 1])
        k.box(x + q * (w / 4 + s / 2), (y + h + e) / 2 - 0.04, f + 0.12, l, 0.14, 0.1, {
          c: '#fff6e8',
          rz: -q * an,
          noShadow: true,
        });
    },
    // a picture in strokes: glowing glass tube, or matt paint with { paint: true }
    pic(x, y, z, s, name, c, o = {}) {
      for (const p of PIC[name]) {
        const g = limb(
          p.map(q => [q[0] * s, q[1] * s, 0]),
          o.w ?? s * 0.075,
          o.w ?? s * 0.075,
          5,
          o.steps ?? Math.max(3, Math.round(p.length * 1.2)),
        );
        B.add(g, W(mat(x, y, z, 0, o.ry ?? 0)), {
          c,
          kind: o.paint ? KIND.paint : KIND.neon,
          jitter: 0,
          noShadow: true,
        });
      }
    },
    // a sign: dark plate, glowing rim, picture; it also throws its colour on the wet ground
    sign(x, y, z, s, name, c, o = {}) {
      k.in(mat(x, y, z, 0, o.ry ?? 0), () => {
        const w = s * 2.7,
          h = o.tall ? s * 4.4 : s * 2.7;
        k.box(0, 0, 0, w, h, 0.12, { c: o.back ?? '#2c2350', c2: '#1d1740', jitter: 0, r: 0.05 });
        const rim = o.rim ?? c,
          a = w / 2 - 0.05,
          b = h / 2 - 0.05;
        k.frame(0, 0, 0.07, a, b, 0.022, rim);
        k.pic(0, o.tall ? s * 0.85 : 0, 0.09, s, name, c);
        if (o.tall) k.pic(0, -s * 1.15, 0.09, s * 0.62, o.second ?? 'paw', rim);
        if (o.both)
          k.in(mat(0, 0, 0, 0, Math.PI), () => {
            k.frame(0, 0, 0.07, a, b, 0.022, rim);
            k.pic(0, o.tall ? s * 0.85 : 0, 0.09, s, name, c);
            if (o.tall) k.pic(0, -s * 1.15, 0.09, s * 0.62, o.second ?? 'paw', rim);
          });
        k.glow(0, 0, 0.3, Math.max(w, h) * 2.1, c);
      });
      const q = at(x, y, z);
      neon.push([q[0], q[2] + 0.4, c, o.power ?? 1, 0.32 + s * 0.5, o.len ?? 3.6]);
    },
    frame(x, y, z, a, b, w, c, o = {}) {
      const n = { kind: KIND.neon, c, jitter: 0, noShadow: true, ...o };
      for (const q of [-1, 1]) {
        k.box(x + q * a, y, z, w * 1.6, b * 2, w * 1.6, n);
        k.box(x, y + q * b, z, a * 2, w * 1.6, w * 1.6, n);
      }
    },
    // striped awning with a scalloped edge, sloping out from z=0
    awning(x, y, z, w, out, drop, cs, o = {}) {
      const n = Math.max(4, Math.round(w / (o.sw ?? 0.27))),
        sw = w / n;
      for (let i = 0; i < n; i++) {
        const x0 = x - w / 2 + i * sw,
          p = [],
          ix = [],
          m = 6;
        for (let j = 0; j <= 4; j++) {
          const t = j / 4;
          for (const s of [0, 1]) p.push(x0 + s * sw, y - drop * (t * 0.8 + 0.2 * t * t), z + out * t);
        }
        for (let j = 0; j < 4; j++) {
          const a = j * 2;
          ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
        const b = p.length / 3,
          yy = y - drop,
          v = o.val ?? 0.17;
        for (let j = 0; j <= m; j++) {
          const t = j / m;
          p.push(
            x0 + t * sw,
            yy,
            z + out,
            x0 + t * sw,
            yy - v * (0.45 + 0.55 * Math.sin(t * Math.PI)),
            z + out + 0.015,
          );
        }
        for (let j = 0; j < m; j++) {
          const a = b + j * 2;
          ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
        }
        k.cloth(p, ix, cs[i % cs.length]);
      }
      for (const s of [-1, 1])
        k.tube(
          [
            [x + s * (w / 2 - 0.05), y - 0.02, z],
            [x + s * (w / 2 - 0.05), y - drop + 0.01, z + out - 0.03],
          ],
          0.014,
          0.014,
          { c: '#5b4a4a', seg: 4, steps: 1, noShadow: true },
        );
      k.shade(x, z + out * 0.5, Math.min(1.2, w * 0.4), 0.35);
    },
    cloth(p, ix, c, sway) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      g.setAttribute(
        'uv',
        new THREE.Float32BufferAttribute(
          new Float32Array((p.length / 3) * 2).map((_, i) => (i % 2 ? 0.1 : 0.9)),
          2,
        ),
      );
      Cl.add(g, W(mat(0, 0, 0)), { kind: KIND.cloth, c, jitter: 0, sway });
    },
    // door curtain in panels, with a painted picture
    noren(x, y, z, w, h, c, name, o = {}) {
      const n = o.n ?? 3;
      for (let i = 0; i < n; i++) {
        const a = x - w / 2 + (i * w) / n + 0.015,
          b = a + w / n - 0.03,
          p = [],
          ix = [],
          R = 3;
        for (let j = 0; j <= R; j++)
          for (let q = 0; q <= 3; q++)
            p.push(lerp(a, b, q / 3), y - (h * j) / R, z + (0.03 * Math.sin(q * 2.1 + i) * j) / R);
        for (let j = 0; j < R; j++)
          for (let q = 0; q < 3; q++) {
            const v = j * 4 + q;
            ix.push(v, v + 4, v + 1, v + 1, v + 4, v + 5);
          }
        k.cloth(p, ix, c, (P, t) => (1 - t) * 0.045);
      }
      k.box(x, y + 0.02, z, w + 0.16, 0.045, 0.045, { ...WOOD, noShadow: true });
      if (name) k.pic(x, y - h * 0.5, z + 0.05, h * 0.3, name, o.pc ?? '#fff3e0', { paint: true, w: h * 0.032 });
    },
    bun(a, b, sag, n, cs) {
      const P = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)];
      k.tube([0, 0.25, 0.5, 0.75, 1].map(P), 0.01, 0.01, { c: '#fff4e2', seg: 3, steps: 10, noShadow: true });
      const dx = b[0] - a[0],
        dz = b[2] - a[2],
        l = Math.hypot(dx, dz) || 1;
      for (let i = 0; i < n; i++) {
        const p = P((i + 0.5) / n),
          u = (dx / l) * 0.11,
          v = (dz / l) * 0.11;
        k.cloth(
          [p[0] - u, p[1], p[2] - v, p[0] + u, p[1], p[2] + v, p[0], p[1] - 0.25, p[2]],
          [0, 2, 1],
          cs[i % cs.length],
          (_, t) => (1 - t) * 0.03,
        );
      }
    },
    bulbs(a, b, sag, n, o = {}) {
      const P = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)];
      k.tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(P), 0.012, 0.012, { c: '#4a3a3e', seg: 3, steps: 12, noShadow: true });
      for (let i = 0; i < n; i++) {
        const p = P((i + 0.5) / n);
        k.ball(p[0], p[1] - 0.07, p[2], 0.062, { c: '#ffe3ae', emis: 1.9, jitter: 0, lo: true, noShadow: true });
        if (o.glow !== false && i % 2 === 0) {
          const q = at(p[0], p[1] - 0.07, p[2]);
          lamps.push({ x: q[0], y: q[1] - 0.5, z: q[2], p: 0.3, halo: q[1] });
        }
      }
    },
    // plants
    bush(x, y, z, s, c, c2, o = {}) {
      const q = at(x, y, z);
      B.add(SM, mat(q[0], q[1] + s * 0.5, q[2], 0, 0, 0, s * 0.76, s * 0.6, s * 0.76), {
        c: c2,
        jitter: 0,
        noShadow: true,
        leaf: true,
      });
      L.blob(q[0], q[1] + s * 0.5, q[2], s, s * 0.85, s, {
        cell: CELL.box,
        c,
        c2,
        size: 0.26,
        dens: 22,
        sway: 0.012,
        rough: 0.05,
        ...o,
      });
      if (o.fl)
        L.blob(q[0], q[1] + s * 0.62, q[2], s * 0.98, s * 0.86, s * 0.98, {
          n: Math.round(14 + s * 44),
          cell: CELL.hydra,
          c: o.fl[0],
          c2: o.fl[1],
          size: 0.25,
          cut: 1.15,
          sway: 0.015,
          rough: 0.04,
        });
    },
    planter(x, z, w, d, h, c, o = {}) {
      const y = o.y ?? 0;
      k.slab(x, y, z, w, h, d, { c, c2: o.c2, kind: o.kind ?? 0, r: 0.04, noShadow: o.low });
      k.box(x, y + h, z, w - 0.08, 0.05, d - 0.08, { c: '#5b4034', noShadow: true });
      if (!y) {
        const n = Math.max(1, Math.round(w / 0.8));
        for (let i = 0; i < n; i++) k.shade(x + ((i + 0.5) / n) * w - w / 2, z, Math.max(d, w / n) * 0.6, 0.45);
      }
      const n = Math.max(1, Math.round(Math.max(w, d) / (o.gap ?? 0.36))),
        al = w >= d;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n - 0.5,
          f = o.fl && (o.fl.length ? o.fl[i % o.fl.length] : null);
        k.bush(
          x + (al ? t * w : 0),
          y + h - 0.05,
          z + (al ? 0 : t * d),
          (o.s ?? 0.22) * (0.88 + r() * 0.25),
          o.g?.[0] ?? '#9ccb62',
          o.g?.[1] ?? '#477f3e',
          { fl: f, dens: 18, size: 0.24 },
        );
      }
    },
    pot(x, y, z, s, c, o = {}) {
      k.cyl(x, y, z, 0.2 * s, 0.14 * s, 0.3 * s, { c, c2: o.c2 ?? c, seg: 12 });
      k.cyl(x, y + 0.27 * s, z, 0.225 * s, 0.225 * s, 0.06 * s, { c, seg: 12, noShadow: true });
      if (!y) k.shade(x, z, 0.24 * s, 0.45);
      k.bush(x, y + 0.26 * s, z, 0.27 * s, o.g?.[0] ?? '#9ccb62', o.g?.[1] ?? '#3f7a3c', {
        fl: o.fl,
        dens: 26 / s,
        size: 0.22,
      });
    },
    tree(x, y, z, s, o = {}) {
      const q = at(x, y, z),
        th = (o.trunk ?? 1.5) * s,
        bk = { kind: KIND.wood, c: '#8a6655', c2: '#5f474a', seg: 7 },
        cr = o.crown ?? [
          [0, 2.15, 0, 0.85],
          [-0.62, 1.8, 0.2, 0.6],
          [0.66, 1.85, 0.1, 0.62],
          [0.1, 1.75, 0.6, 0.55],
          [-0.1, 1.85, -0.6, 0.55],
        ];
      B.tube(
        [
          [q[0], q[1] - 0.1, q[2]],
          [q[0] + 0.05 * s, q[1] + th * 0.5, q[2]],
          [q[0], q[1] + th, q[2]],
        ],
        0.1 * s,
        0.06 * s,
        { ...bk, steps: 5 },
      );
      for (const b of cr) {
        const X = q[0] + b[0] * s,
          Y = q[1] + b[1] * s,
          Z = q[2] + b[2] * s,
          R = b[3] * s;
        B.tube(
          [
            [q[0], q[1] + th * 0.75, q[2]],
            [(q[0] + X) / 2, q[1] + th, (q[2] + Z) / 2],
            [X, Y - 0.1, Z],
          ],
          0.045 * s,
          0.02 * s,
          { ...bk, seg: 5, steps: 3 },
        );
        B.add(SM, mat(X, Y, Z, 0, 0, 0, R * 0.72, R * 0.55, R * 0.72), {
          c: o.c2 ?? '#4a8548',
          jitter: 0.05,
          noShadow: true,
          leaf: true,
        });
        L.blob(X, Y, Z, R, R * 0.8, R, {
          cell: o.cell ?? CELL.leaf,
          c: o.c ?? '#b5da70',
          c2: o.c2 ?? '#4a8548',
          c3: o.c3,
          size: 0.46 * Math.sqrt(s),
          dens: (o.dens ?? 11) / s,
          sway: 0.045,
          cut: 1.85,
          rough: 0.14,
        });
      }
    },
    hedge(x0, x1, z0, z1, h, c = '#9ccb62', c2 = '#3f7a3c') {
      const w = Math.abs(x1 - x0),
        d = Math.abs(z1 - z0),
        x = (x0 + x1) / 2,
        z = (z0 + z1) / 2;
      k.slab(x, 0, z, w * 0.84, h * 0.9, d * 0.97, { c: c2, r: 0.05, leaf: true });
      const n = Math.round((w * d + (w + d) * h) * 62);
      for (let i = 0; i < n; i++) {
        const top = r() < 0.5,
          sd = r() * (w + d) * 2,
          q = at(x + (r() - 0.5) * w, h, z + (r() - 0.5) * d);
        let nx = 0,
          ny = 1,
          nz = 0;
        if (!top) {
          q[1] = r() * h;
          ny = 0.3;
          if (sd < 2 * d) {
            nx = sd < d ? 1 : -1;
            q[0] = x + (nx * w) / 2;
          } else {
            nz = r() < 0.75 ? 1 : -1;
            q[2] = z + (nz * d) / 2;
          }
        }
        L.card(
          q[0],
          q[1],
          q[2],
          nx,
          ny,
          nz,
          0.15,
          0.15,
          CELL.box,
          new THREE.Color(c2).lerp(new THREE.Color(c), clamp(0.25 + 0.75 * r() * (top ? 1 : 0.7))),
          0.008,
        );
      }
      k.shade(x, z, Math.min(w, d) * 0.7, 0.4);
    },
  };
  return k;
}
const SP = new THREE.SphereGeometry(1, 12, 8),
  SM = new THREE.SphereGeometry(1, 8, 6);

// ---- what every city level shares: tiled pools, the smooth tub, bridges, lamps and doors
export const POOLS = {
  rooftop: { cope: ['#f6ead6', '#eadbc2'], tile: '#38b0ae', tub: ['#fbf4e8', '#ee7d62', '#f2c24e'] },
  square: { cope: ['#efe4d2', '#e2cfb8'], tile: '#5b9cc6', tub: ['#f2f0e8', '#4d8fb8', '#f0b84e'] },
  hotel: { cope: ['#fff1d6', '#e9c8a4'], tile: '#3f8f7a', tub: ['#fff6e6', '#c9688f', '#f0c26a'] },
  neon: { cope: ['#cbbede', '#a99cc8'], tile: '#5a62b8', tub: ['#3a5f8c', '#ff86b8', '#7fe6e0'] },
};
export function pools(k, P, pics) {
  P.forEach((p, i) => {
    if (p.kind !== 'rock' || p.off || !k.pal) return; // no palette: the garden sets its own stones
    const pal = k.pal,
      n = 30;
    for (let s = 0; s < n; s++) {
      const a0 = (s / n) * 6.28318 + 0.005,
        a1 = ((s + 1) / n) * 6.28318 - 0.005,
        pr = [
          [-0.03, -0.35],
          [-0.03, 0.125],
          [0.02, 0.175],
          [0.25, 0.175],
          [0.3, 0.125],
          [0.3, -0.05],
        ],
        v = [],
        ix = [],
        m = 3;
      for (let j = 0; j <= m; j++) {
        const a = lerp(a0, a1, j / m),
          c = Math.cos(a),
          q = Math.sin(a),
          nx = c / p.rx,
          nz = q / p.rz,
          l = Math.hypot(nx, nz);
        for (const [o, y] of pr) v.push(p.x + c * p.rx * 1.03 + (nx / l) * o, y, p.z + q * p.rz * 1.03 + (nz / l) * o);
      }
      for (let j = 0; j < m; j++)
        for (let u = 0; u < 5; u++) {
          const a = j * 6 + u;
          ix.push(a, a + 6, a + 1, a + 1, a + 6, a + 7);
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      k.add(g, null, { c: pal.cope[s % 2], jitter: 0.06 });
      if (s % 2) k.shade(p.x + Math.cos(a0) * p.rx * 1.2, p.z + Math.sin(a0) * p.rz * 1.24, 0.16, 0.3);
    }
    // a low tiled wall behind, with a brass spout
    if (LEVEL.floors) return; // a house has walls of its own
    const z = p.z - 1.72,
      sx = p.x + (i ? 0.55 : -0.55);
    k.slab(p.x, -0.05, z, 2.5, 1.12, 0.3, { kind: KIND.tile, c: pal.tile, r: 0.03, jitter: 0 });
    k.slab(p.x, 1.06, z, 2.64, 0.09, 0.42, { c: pal.cope[0], r: 0.03 });
    for (let q = -1; q < 2; q++) k.shade(p.x + q * 0.85, z, 0.5, 0.5);
    k.tube(
      [
        [sx, 0.93, z + 0.1],
        [sx, 0.95, z + 0.3],
        [sx, 0.9, z + 0.54],
      ],
      0.06,
      0.05,
      { c: '#f0c26a', c2: '#c98f3c', seg: 8, steps: 5 },
    );
    k.cyl(sx, 0.93, z + 0.15, 0.11, 0.11, 0.05, { rx: 1.5708, c: '#f0c26a', seg: 12 });
    k.pic(p.x - (i ? 0.5 : -0.5), 0.58, z + 0.165, 0.3, pics?.[i] ?? 'bath', '#fff6e6', { paint: true, w: 0.03 });
    for (const s of [-1, 1])
      k.pot(p.x + s * 1.05, 1.13, z, 0.5, s > 0 ? '#ee8a6e' : '#f2c867', { fl: s > 0 ? ['#ffd0de', '#f290b4'] : null });
  });
  if (!P[2].off) {
    const p = P[2],
      [c, b, g] = k.pal.tub,
      pr = [
        [0.66, 0],
        [0.8, 0.02],
        [0.9, 0.1],
        [0.965, 0.28],
        [0.975, 0.5],
        [0.95, 0.585],
        [0.89, 0.615],
        [0.83, 0.585],
        [0.8, 0.5],
        [0.79, 0.1],
      ],
      q = new THREE.LatheGeometry(
        pr.map(a => new THREE.Vector2(...a)),
        40,
      );
    const A = new THREE.Color(c);
    k.add(q, mat(p.x, 0, p.z), { jitter: 0, fn: (P, N, C) => C.copy(A) });
    k.add(new THREE.CylinderGeometry(0.982, 0.972, 0.13, 40, 1, true), mat(p.x, 0.4, p.z), {
      c: b,
      jitter: 0,
      noShadow: true,
    });
    k.add(new THREE.CylinderGeometry(0.968, 0.945, 0.05, 40, 1, true), mat(p.x, 0.27, p.z), {
      c: g,
      jitter: 0,
      noShadow: true,
    });
    k.shade(p.x, p.z, 0.98, 0.6);
    k.slab(p.x, 0, p.z + 1.12, 0.74, 0.2, 0.32, { ...WOOD, c: '#cf9160' });
    k.shade(p.x, p.z + 1.12, 0.32, 0.4);
    k.tube(
      [
        [p.x, 0, p.z - 1.04],
        [p.x, 0.8, p.z - 1.04],
        [p.x, 1.18, p.z - 1.0],
        [p.x, 1.22, p.z - 0.75],
        [p.x, 1.08, p.z - 0.52],
      ],
      0.05,
      0.045,
      { c: '#f0c26a', c2: '#c98f3c', seg: 8, steps: 14 },
    );
    k.cyl(p.x, 0, p.z - 1.04, 0.1, 0.12, 0.1, { c: '#e0b058', seg: 12 });
    k.shade(p.x, p.z - 1.04, 0.14, 0.4);
  }
}
export function bridge(k, st, b, o) {
  const X0 = st.x,
    top = x => {
      const u = (x - X0) / 0.98;
      return 0.165 * (1 - u * u);
    },
    n = 13;
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n) * 2 - 1,
      x = X0 + u * 0.98;
    k.box(x, top(x) - 0.035, b.z, 0.142, 0.07, b.half * 2 - 0.06, {
      ...WOOD,
      c: o.wood[i % o.wood.length],
      c2: o.wood[0],
      rz: -0.33 * u,
      r: 0.018,
      jitter: 0.1,
    });
  }
  for (const s of [-1, 1]) {
    const Z = b.z + s * (b.half - 0.06),
      hh = s > 0 ? 0.3 : 0.4,
      L = y => [
        [X0 - 0.98, y - 0.1, Z],
        [X0 - 0.47, y + 0.05, Z],
        [X0, y + 0.1, Z],
        [X0 + 0.47, y + 0.05, Z],
        [X0 + 0.98, y - 0.1, Z],
      ];
    k.tube(L(0.01), 0.06, 0.06, { c: o.beam, seg: 6, steps: 12 });
    if (o.strip)
      k.tube(
        L(0.1).map(p => [p[0], p[1] - 0.02, p[2] + s * 0.05]),
        0.022,
        0.022,
        { kind: KIND.neon, c: o.strip, seg: 5, steps: 12, noShadow: true },
      );
    k.tube(L(hh), 0.026, 0.026, { c: o.rail, seg: 6, steps: 14 });
    for (const x of [-0.9, -0.45, 0, 0.45, 0.9])
      k.cyl(X0 + x, -0.05, Z, 0.018, 0.018, hh + 0.06 + 0.1 * (1 - x * x), { c: o.rail, seg: 6 });
    for (const x of [-0.96, 0.96]) {
      k.cyl(X0 + x, -0.05, Z, 0.045, 0.05, hh + 0.02, { c: o.beam, seg: 8 });
      k.ball(X0 + x, hh + 0.04, Z, 0.075, { c: '#ffe2ac', emis: 1.2, jitter: 0 });
    }
  }
  k.shade(X0 - 0.98, b.z, 0.3, 0.2);
  k.shade(X0 + 0.98, b.z, 0.3, 0.2);
}
// little house at either end of the way through: guests step out of one and go home by the other. Opens towards +z in its own frame.
export function doorway(k, o) {
  const w = o.w ?? 2.6,
    h = o.h ?? 2.25,
    d = o.d ?? 1.9;
  k.slab(0, 0, -d / 2 - 0.12, w, h, d, { c: o.c, c2: o.c2 ?? o.c, r: 0.08, noShadow: true });
  /* a long morning shadow would lie on the cushions */ k.slab(0, 0, -0.12, w + 0.06, 0.34, 0.1, {
    kind: KIND.tile,
    c: o.tile,
    jitter: 0,
  });
  k.box(0, 0.93, -0.1, 1.72, 1.9, 0.1, { c: o.trim, r: 0.05 });
  k.box(0, 0.9, -0.055, 1.44, 1.74, 0.06, { c: '#ffd9a0', c2: '#f0a860', emis: 0.85, r: 0.02 });
  if (o.lift) {
    k.box(0, 0.9, -0.02, 0.03, 1.74, 0.03, { c: o.trim });
    for (const s of [-1, 1]) {
      k.box(s * 0.36, 0.9, -0.03, 0.5, 1.5, 0.03, { c: o.lift, c2: o.lift, emis: 0.1, jitter: 0 });
      k.box(s * 0.36, 1.15, -0.012, 0.26, 0.7, 0.02, { c: '#fff0cf', emis: 0.9, jitter: 0 });
    }
  }
  if (o.noren) k.noren(0, 1.82, 0.06, 1.6, 0.72, o.noren, o.pic, { pc: o.pc });
  for (const s of [-1, 1]) {
    k.shade(s * 1.0, 0.05, 0.3, 0.5);
    k.lantern(s * (w / 2 - 0.22), 1.62, 0.16, 0.24, s > 0 ? 0 : 1, o.lan);
  }
  k.lamp(0, 1, 0.4, 1.2);
}
