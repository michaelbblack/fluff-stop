// What stands still: two porches with cushions, moon lanterns on posts, tassels along the quilt, and a corner of cosy clutter. One geometry.
import * as THREE from 'three';
import {
  Builder,
  CELL as C,
  M,
  TAU,
  ball,
  blob,
  getKit,
  lathe,
  petal,
  rbox,
  rng,
  tube,
  warp,
} from '../../props-kit.js';
import { CUSHIONS } from './guests.js';
import { BOUNDS } from './stage-quilt.js';

const CUSH = [
  [C.cush1, '#e8fbf8', '#1f7f86'],
  [C.cush3, '#fff0ff', '#5b3fa8'],
  [C.cush0, '#fff4ea', '#c04a4a'],
];
/** A stuffed square, fat in the middle and pinched at the corners. */
export function pillow(w, h, d) {
  return warp(new THREE.BoxGeometry(w, h, d, 10, 4, 10), v => {
    const x = (v.x / w) * 2,
      z = (v.z / d) * 2,
      k = Math.pow(Math.max(0, (1 - x * x) * (1 - z * z)), 0.32);
    v.y *= 0.16 + 0.95 * k;
    v.x *= 1 - 0.09 * (1 - z * z);
    v.z *= 1 - 0.09 * (1 - x * x);
  });
}
function lantern(b, x, y, z, s = 1) {
  // a paper lantern with a warm heart
  b.add(
    lathe(
      [
        [0.02, -0.2],
        [0.14, -0.18],
        [0.2, -0.06],
        [0.2, 0.06],
        [0.14, 0.18],
        [0.02, 0.2],
      ],
      16,
      2,
    ),
    ['#ffb45e', '#ffe3a6'],
    {
      m: M(x, y, z, 0, 0, 0, s),
      emis: 0.95,
      rough: 0.7,
    },
  );
  for (const k of [-1, 1])
    b.add(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 12), '#7a4630', { m: M(x, y + k * 0.21 * s, z, 0, 0, 0, s) });
  b.add(
    tube(
      [
        [0, -0.22, 0],
        [0.01, -0.33, 0],
        [0, -0.42, 0],
      ],
      0.016,
      4,
      5,
      false,
      2,
    ),
    '#c8475e',
    {
      m: M(x, y, z, 0, 0, 0, s),
      sway: (px, py) => (y - py) * 0.06,
    },
  );
}
function post(b, x, z, side) {
  b.add(new THREE.CylinderGeometry(0.065, 0.085, 2.3, 10), ['#7c4a30', '#b87a4c'], {
    m: M(x, 1.1, z),
    cell: C.wood,
    uv: 'long',
  });
  b.add(blob(0.2, 0.14, 3, x), '#9a8f8c', { m: M(x, 0.03, z, 0, 0, 0, [1.3, 0.8, 1.3]), cell: C.stone });
  b.add(
    tube(
      [
        [0, 2.1, 0],
        [side * 0.18, 2.34, 0],
        [side * 0.5, 2.36, 0],
        [side * 0.6, 2.24, 0],
      ],
      0.04,
      12,
      7,
    ),
    '#a5693f',
    {
      m: M(x, 0, z),
      cell: C.wood,
      uv: 'long',
    },
  );
  b.add(ball(0.09, 12, 8), '#e8a94c', { m: M(x, 2.28, z), rough: 0.4 });
  lantern(b, x + side * 0.6, 1.9, z, 1.15);
}
export function createProps(root, quality) {
  const b = new Builder(),
    R = rng(5),
    { MX, MZ, HX, HZ } = BOUNDS;
  for (const side of [-1, 1]) {
    // a straw runner with a cloth hem, and three cushions on it
    b.add(rbox(1.5, 0.05, 6.7, 0.02, 2), '#f2d79c', {
      m: M(side * 7.62, 0.045, -0.8),
      cell: C.straw,
      uv: 'xz',
      rough: 0.95,
    });
    for (const x of [-0.74, 0.74])
      b.add(rbox(0.13, 0.066, 6.76, 0.03, 2), '#a53f6c', { m: M(side * 7.62 + x, 0.045, -0.8), cell: C.linen });
    for (let i = 0; i < 26; i++)
      for (const e of [-1, 1])
        b.add(new THREE.ConeGeometry(0.022, 0.16, 5), '#f6e3b8', {
          m: M(side * 7.62 + (i / 25 - 0.5) * 1.44, 0.035, -0.8 + e * 3.42, (e * Math.PI) / 2, 0, 0),
        });
  }
  for (const P of CUSHIONS) {
    const [cell, c, rim] = CUSH[P.k],
      s = P.side ? 1 : -1;
    b.at(M(P.x, 0.12, P.z, 0, s * 0.09 * (P.k - 1), 0), b => {
      b.add(
        warp(pillow(1.24, 0.3, 1.24), v => {
          v.y -= v.y > 0 ? 0.12 * Math.exp(-(v.x * v.x + v.z * v.z) * 6) : 0;
        }),
        c,
        { cell, uv: 'xz', rough: 0.9, fuzz: 0.6 },
      );
      for (const [x, z] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        b.add(new THREE.ConeGeometry(0.06, 0.2, 7), rim, {
          m: M(x * 0.6, -0.02, z * 0.6, 0, Math.atan2(x, z), 0).multiply(M(0, 0, 0.06, -1.6, 0, 0)),
        });
    });
  }
  // tassels, tied along the short ends and at the corners
  for (const side of [-1, 1])
    for (let i = 0; i <= 26; i++) {
      const z = MZ + (i / 26 - 0.5) * (HZ * 2 - 0.3),
        m = M(MX + side * (HX + 0.0), 0.05, z, 0, (side * Math.PI) / 2 + (R() - 0.5) * 0.5, 0),
        col = i % 2 ? '#e9a0ae' : '#f6e6c8';
      b.at(m, b => {
        b.add(ball(0.06, 8, 6), col, { m: M(0, 0.02, 0.02) });
        b.add(new THREE.ConeGeometry(0.085, 0.24, 8), col, { m: M(0, 0, 0.14, -Math.PI / 2, 0, 0) });
      });
    }
  for (const side of [-1, 1]) {
    post(b, side * 6.75, -5.3, side > 0 ? -1 : 1);
    post(b, side * 9.45, 3.1, side > 0 ? -1 : 1);
  }
  // spare bedding along the back, out of everybody's way
  const heap = (x, z, n, seed) => {
    for (let i = 0; i < n; i++) {
      const [cell, c] = CUSH[(i + seed) % 3];
      b.add(pillow(0.95 - i * 0.07, 0.34, 0.75 - i * 0.04), c, {
        m: M(x + (R() - 0.5) * 0.1, 0.17 + i * 0.25, z, 0, (R() - 0.5) * 0.7, (R() - 0.5) * 0.12),
        cell,
        uv: 'xz',
        fuzz: 0.6,
      });
    }
  };
  heap(-4.0, -5.35, 3, 0);
  heap(4.4, -5.35, 4, 1);
  heap(-3.05, -5.42, 1, 2);
  // a basket of wool
  b.at(M(3.35, 0, -5.4), b => {
    b.add(
      lathe(
        [
          [0.02, 0.02],
          [0.3, 0.02],
          [0.4, 0.2],
          [0.42, 0.38],
          [0.37, 0.38],
          [0.3, 0.2],
        ],
        20,
        2,
      ),
      '#e2b06a',
      { cell: C.straw },
    );
    for (const [x, y, z, r, c] of [
      [-0.15, 0.4, 0.05, 0.19, '#a53f6c'],
      [0.16, 0.41, 0.06, 0.18, '#3f8f9c'],
      [0.02, 0.44, -0.15, 0.18, '#f0c56a'],
    ]) {
      b.add(ball(r, 14, 10), c, { m: M(x, y, z), fuzz: 0.7 });
      for (let k = 0; k < 4; k++)
        b.add(new THREE.TorusGeometry(r * 0.98, 0.013, 5, 18), c, { m: M(x, y, z, k * 0.8, k * 1.3, 0), fuzz: 0.7 });
    }
  });
  // leaves blown onto the boards and the runners
  const LEAF = ['#ff9d4d', '#e8632f', '#ffc75e', '#c8452a'],
    leaf = petal(0.24, 0.17, { tip: 2.4, base: 0.6, cup: 0.35, curl: 0.5, nu: 2, nv: 4, serr: 0.16 });
  for (let i = 0; i < [30, 60, 90, 130][quality]; i++) {
    const side = R() < 0.5 ? -1 : 1,
      low = R() < 0.55,
      x = low ? (R() - 0.5) * 14 : side * (6.5 + R() * 2.4),
      z = low ? 3.2 + R() * R() * 1.7 : -4.5 + R() * 8.4;
    b.add(leaf, LEAF[(R() * 4) | 0], { m: M(x, 0.075, z, 0, R() * TAU, 0, 0.7 + R() * 0.6), cell: C.leaf, vary: 0.2 });
  }
  const mesh = new THREE.Mesh(b.build(), getKit(quality).mat);
  mesh.castShadow = mesh.receiveShadow = true;
  root.add(mesh);
  return { dispose: () => mesh.geometry.dispose() };
}
