// Starfish Bay: a wide, flat beach at noon. Beach huts and dunes behind, the sea in front (plans/tide/stage.js draws whatever moves).
import * as THREE from 'three';
import { LEVEL as L, floorAt } from './level.js';
import { KIND, lerp, mat, rng } from './env-core.js';
import { CELL } from './env-plants.js';

const WOOD = { kind: KIND.wood, c: '#e6d3b6', c2: '#b79f84' },
  WHITE = '#fffaf0',
  HUTS = [
    ['#ff9f8c', '#e8735f'],
    ['#8fd6cf', '#3ba59f'],
    ['#ffd98a', '#eda93e'],
    ['#a9c6f2', '#5f8fd6'],
    ['#f7b6cb', '#e27a9f'],
    ['#b9e0a5', '#6fae62'],
  ];
/** A hut on stilts, its door to the sea, in vertical stripes of paint. */
function hut(k, x, z, [c, roof], o = {}) {
  const w = 1.75,
    d = 1.7,
    h = 1.75,
    y = 0.32;
  k.in(mat(x, 0, z, 0, o.ry || 0), () => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(sx * 0.75, 0.15, sz * 0.7, 0.16, 0.4, 0.16, WOOD);
    k.slab(0, y - 0.08, 0.15, w + 0.2, 0.1, d + 0.5, WOOD);
    k.slab(0, y, 0, w, h, d, { c, c2: c, r: 0.04 });
    for (let i = 0; i < 5; i++)
      if (i % 2)
        k.slab(-w / 2 + ((i + 0.5) * w) / 5, y + 0.01, d / 2 + 0.005, w / 5, h - 0.02, 0.03, {
          c: WHITE,
          jitter: 0.02,
        });
    k.box(0, y + 0.72, d / 2 + 0.035, 0.66, 1.4, 0.05, { c: WHITE, r: 0.02 });
    k.box(0, y + 0.69, d / 2 + 0.06, 0.52, 1.28, 0.04, { c: roof, c2: roof, r: 0.02 });
    k.ball(0.18, y + 0.66, d / 2 + 0.1, 0.035, { c: '#f2c25a', lo: true });
    k.cyl(0, y + 1.72, d / 2 + 0.02, 0.17, 0.17, 0.05, { rx: Math.PI / 2, c: WHITE, seg: 16 });
    k.cyl(0, y + 1.72, d / 2 + 0.04, 0.11, 0.11, 0.05, { rx: Math.PI / 2, c: '#7cc6dc', seg: 16 });
    k.gable(0, y + h, 0, w, d, 0.72, c, roof, 5);
    for (let i = 0; i < 2; i++) k.slab(0, 0.02 + i * 0.13, d / 2 + 0.62 - i * 0.18, 0.8, 0.09, 0.2, WOOD);
  });
  k.shade(x, z + 0.6, 1.3, 0.5);
}
/** A palm: a leaning trunk and a crown of leaves cut from cloth. */
function palm(k, x, z, h, lean, seed) {
  const r = rng(seed),
    top = [x + lean, h, z + 0.2];
  k.tube([[x, -0.1, z], [x + lean * 0.25, h * 0.45, z], [x + lean * 0.7, h * 0.85, z + 0.1], top], 0.17, 0.1, {
    c: '#c9a37a',
    c2: '#9a7656',
    kind: KIND.wood,
    seg: 8,
    steps: 12,
    wob: 0.15,
  });
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 6.283 + r() * 0.3,
      l = 1.5 + r() * 0.5,
      up = 0.35 + r() * 0.35,
      p = [],
      ix = [],
      n = 9;
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        R = l * t,
        y = top[1] + up * Math.sin(t * 2.2) - 1.25 * t * t,
        w = 0.34 * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI) ** 0.7 * (j % 2 ? 1 : 0.66),
        cx = top[0] + Math.cos(a) * R,
        cz = top[2] + Math.sin(a) * R,
        nx = -Math.sin(a) * w,
        nz = Math.cos(a) * w;
      p.push(cx - nx, y - 0.13 * (j % 2 ? 1 : 0.3), cz - nz, cx, y, cz, cx + nx, y - 0.13 * (j % 2 ? 1 : 0.3), cz + nz);
      if (j) {
        const q = (j - 1) * 3;
        ix.push(q, q + 3, q + 1, q + 1, q + 3, q + 4, q + 1, q + 4, q + 2, q + 2, q + 4, q + 5);
      }
    }
    k.cloth(p, ix, i % 2 ? '#6fbf5a' : '#4fa651', (_, t) => 0.05 * (1 - t));
  }
  for (let i = 0; i < 3; i++)
    k.ball(top[0] + Math.cos(i * 2.1) * 0.15, top[1] - 0.14, top[2] + Math.sin(i * 2.1) * 0.15, 0.1, { c: '#8a5a3a' });
  k.shade(x, z, 0.6, 0.5);
}
/** A dune with a tuft of grass on it. */
function dune(k, x, z, s, grass = true) {
  const g = new THREE.SphereGeometry(1, 20, 12);
  k.add(g, mat(x, -0.28 * s, z, 0, 0, 0, 1.9 * s, 0.75 * s, 1.1 * s), { c: '#f6e4b9', c2: '#e4c896', jitter: 0.03 });
  k.shade(x, z + 0.3, 1.4 * s, 0.25);
  if (!grass) return;
  for (let i = 0; i < 5; i++)
    k.L.blob(x + (k.r() - 0.5) * 1.8 * s, 0.42 * s, z + (k.r() - 0.5) * 0.9 * s, 0.3, 0.3, 0.3, {
      n: 12,
      cell: CELL.fern,
      c: '#b9cf78',
      c2: '#7f9f55',
      size: 0.42,
      sway: 0.03,
    });
}
function parasol(k, x, z, c, tilt = 0.2, h = 2.1) {
  const y0 = floorAt(x, z);
  k.in(mat(x, y0, z, tilt * 0.5, 0, tilt), () => {
    k.cyl(0, 0, 0, 0.03, 0.035, h, { c: WHITE, seg: 8 });
    const n = 10;
    for (let i = 0; i < n; i++) {
      const p = [0, h + 0.1, 0],
        ix = [],
        m = 3;
      for (let q = 0; q <= m; q++) {
        const a = ((i + q / m) / n) * 6.283;
        p.push(Math.cos(a) * 0.62, h - 0.06, Math.sin(a) * 0.62, Math.cos(a) * 1.05, h - 0.36, Math.sin(a) * 1.05);
      }
      for (let q = 0; q < m; q++) {
        const a = 1 + q * 2;
        ix.push(0, a + 2, a, a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
      k.cloth(p, ix, i % 2 ? WHITE : c);
    }
    k.ball(0, h + 0.13, 0, 0.05, { c, lo: true });
  });
  k.shade(x, z, 0.9, 0.3);
}
function fence(k, pts) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1],
      [bx, bz] = pts[i],
      n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.34));
    for (let j = 0; j < n; j++) {
      const t = j / n,
        x = lerp(ax, bx, t),
        z = lerp(az, bz, t);
      k.slab(x, -0.05 + floorAt(x, z), z, 0.09, 0.62 + 0.1 * k.r(), 0.06, { ...WOOD, rz: (k.r() - 0.5) * 0.12 });
    }
    for (const y of [0.24, 0.46])
      k.tube(
        [
          [ax, y + floorAt(ax, az), az + 0.04],
          [bx, y + floorAt(bx, bz), bz + 0.04],
        ],
        0.02,
        0.02,
        { ...WOOD, seg: 5, steps: 1 },
      );
  }
}
export function beach(k) {
  const r = k.r;
  // more sand than the painted ground has, out of reach on both sides and behind
  for (const s of [-1, 1]) k.box(s * 29.3, -0.16, -12, 30, 0.3, 23.4, { c: '#f2dfb4', noShadow: true });
  k.box(0, -0.16, -26, 30, 0.3, 23, { c: '#f2dfb4', noShadow: true });
  // the rock pool: boulders in a ring, no masonry
  const P = L.pools[0];
  for (let i = 0; i < 17; i++) {
    const a = (i / 17) * 6.283 + 0.15;
    if (Math.abs(a - 1.571) < 0.35) continue; // the step in
    const s = 0.24 + r() * 0.13 + (Math.sin(a) < -0.3 ? 0.14 : 0);
    k.B.rock(P.x + Math.cos(a) * (P.rx + 0.16), 0.05, P.z + Math.sin(a) * (P.rz + 0.16), s * 1.25, s, s, {
      c: '#d9c4ae',
      c2: '#a08c86',
    });
    k.shade(P.x + Math.cos(a) * (P.rx + 0.2), P.z + Math.sin(a) * (P.rz + 0.2), 0.34, 0.35);
  }
  for (const [x, z, s] of [
    [-4.5, -4.5, 0.3],
    [-1.5, -4.6, 0.26],
  ])
    k.B.rock(x, 0.02, z, s * 1.4, s, s, { c: '#d9c4ae', c2: '#a08c86' });
  // huts along the back
  [-10.2, -7.4, -4.6, -1.8, 1.0, 3.8].forEach((x, i) => hut(k, x, -8.1 - 0.18 * (i % 2), HUTS[i]));
  hut(k, 11.2, -8.2, HUTS[1]);
  for (const [x, z, s] of [
    [-12.6, -4.3, 1],
    [-12.8, 0.6, 0.9],
    [12.6, -4.4, 1],
    [12.9, 0.8, 0.9],
    [7.6, -8.8, 1.5],
    [-13.4, -9.8, 1.4],
    [-5.8, -11.4, 1.6],
    [0.4, -11.6, 1.7],
    [5.4, -11.2, 1.5],
    [14, -11, 1.6],
  ])
    dune(k, x, z, s);
  palm(k, -11.8, -5.9, 4.4, 0.9, 3);
  palm(k, 9.6, -6.9, 4.2, -0.7, 5);
  palm(k, 7.3, -9.6, 5, 0.6, 8);
  palm(k, -12.9, -7.4, 5.2, 0.5, 11);
  palm(k, 13.2, -5.2, 4.6, -0.6, 14);
  parasol(k, -9.9, -4.7, '#ff8f7c', -0.15);
  parasol(k, 4.15, -4.75, '#39b3ae', 0.14);
  fence(k, [
    [-11.2, -5.3],
    [-10.3, -4.9],
  ]);
  fence(k, [
    [-10.2, 0.3],
    [-10.4, 2.3],
    [-10.9, 4],
  ]);
  fence(k, [
    [10.5, 0.2],
    [10.4, 2.2],
    [10.9, 4],
  ]);
  // the way in and the way home: two posts and a board with a shell
  for (const [q, s] of [
    [L.gate, -1],
    [L.exit, 1],
  ]) {
    const x = q.x - s * 0.3;
    for (const d of [-1, 1]) {
      k.cyl(x, 0, q.z + d * 1.05, 0.08, 0.1, 1.95, { ...WOOD, seg: 8 });
      k.shade(x, q.z + d * 1.05, 0.26, 0.5);
      k.ball(x, 2, q.z + d * 1.05, 0.12, { c: s < 0 ? '#ff8f7c' : '#39b3ae' });
    }
    k.tube(
      [
        [x, 1.75, q.z - 1.05],
        [x, 1.52, q.z],
        [x, 1.75, q.z + 1.05],
      ],
      0.035,
      0.035,
      { c: WHITE, seg: 6, steps: 10 },
    );
    for (let i = 0; i < 5; i++)
      k.ball(x, 1.5 + 0.055 * (i - 2) ** 2 - 0.06, q.z + (i - 2) * 0.4, 0.085, {
        c: ['#ff8f7c', '#ffd98a', '#8fd6cf', '#f7b6cb', '#a9c6f2'][i],
        lo: true,
      });
  }
  // the things people leave on a beach
  for (const [x, z, c] of [
    [-9.7, 1.9, '#ff8f7c'],
    [9.5, -4.6, '#ffc94f'],
  ]) {
    const y = floorAt(x, z);
    k.cyl(x, y, z, 0.17, 0.12, 0.26, { c, seg: 14 });
    k.add(new THREE.TorusGeometry(0.15, 0.014, 6, 16, 3.14), mat(x, y + 0.26, z), { c: WHITE });
    k.shade(x, z, 0.24, 0.45);
  }
  for (let i = 0; i < 34; i++) {
    const x = (r() - 0.5) * 21,
      z = -5 + r() * 10.6,
      y = floorAt(x, z);
    k.add(new THREE.SphereGeometry(1, 8, 6), mat(x, y, z, 0, r() * 6, 0, 0.05 + r() * 0.03, 0.022, 0.045), {
      c: ['#fff6ea', '#ffd3c4', '#f7c6d6', '#e9dcc8'][i % 4],
    });
  }
  for (const [x, z, s] of [
    [-11.9, 3.2, 0.62],
    [-12.7, 4.9, 0.8],
    [12, 3, 0.6],
    [12.8, 4.7, 0.85],
    [13.6, 2, 0.5],
  ])
    k.B.rock(x, floorAt(x, z), z, s * 1.3, s, s, { c: '#cdb8a6', c2: '#8f7f80' });
  // far behind: pine hills and a lighthouse
  for (const [x, z, a, b, c] of [
    [-42, -62, 30, 9, '#8fc08a'],
    [-8, -76, 38, 12, '#9dc9a0'],
    [38, -64, 30, 10, '#8abf95'],
    [70, -50, 24, 8, '#9dcaa6'],
    [-76, -48, 26, 7, '#a5cfac'],
  ])
    k.add(new THREE.SphereGeometry(1, 28, 14), mat(x, -1, z, 0, 0, 0, a, b, 14), { c, c2: '#cfe3bf', noShadow: true });
  k.cyl(-22, -2, -46, 1.1, 1.9, 16, { c: WHITE, seg: 18, noShadow: true });
  for (const y of [5, 9]) k.cyl(-22, y, -46, 1.42, 1.56, 1.6, { c: '#ff7a6b', seg: 18, noShadow: true });
  k.cyl(-22, 14, -46, 0.9, 0.9, 1.6, { c: '#ffe7a8', emis: 0.7, seg: 14, noShadow: true });
  k.cyl(-22, 15.6, -46, 0.1, 1.2, 1, { c: '#e8735f', seg: 14, noShadow: true });
}
