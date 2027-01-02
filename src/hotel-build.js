// Hotel Waterlily: an art nouveau house cut open. Three baths on the ground floor, sofas on the balcony above them, a fire on the
// left, a roof garden in the right-hand corner. The glass lilies, their buds and the steam are in plans/steam/stage.js.
import { LEVEL as L } from './level.js';
import { KIND, lerp, mat } from './env-core.js';
import { CELL } from './env-plants.js';

const PI = Math.PI,
  TOP = 1.5, // the balcony
  ROOF = 2.1,
  IRON = '#2f5a4c',
  BRASS = { c: '#f0c26a', c2: '#c98f3c' },
  CREAM = '#fff1d6',
  PLUM = '#7a3f62',
  GREEN = '#3f7d66',
  WALNUT = { kind: KIND.wood, c: '#9a5f43', c2: '#6c3c2e' };
/** A line that swings out like a whip and curls up at the end. */
const whip = (x, y, z, s, h) => [
  [x, y, z],
  [x + s * 0.02, y + h * 0.35, z],
  [x + s * 0.22, y + h * 0.7, z],
  [x + s * 0.5, y + h * 0.92, z],
  [x + s * 0.72, y + h * 0.84, z],
  [x + s * 0.7, y + h * 0.66, z],
  [x + s * 0.56, y + h * 0.68, z],
];
/** A rail of iron stems between two places, each with a curl and a bud of brass. */
function rail(k, a, b, h = 0.62) {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]),
    n = Math.max(1, Math.round(l / 0.5)),
    at = t => [0, 1, 2].map(i => lerp(a[i], b[i], t)),
    ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  for (const [y, r] of [
    [h, 0.035],
    [0.08, 0.02],
  ])
    k.tube(
      [a, at(0.5), b].map(p => [p[0], p[1] + y, p[2]]),
      r,
      r,
      { c: y === h ? '#c98f3c' : IRON, seg: 6, steps: 3 },
    );
  for (let i = 0; i <= n; i++) {
    const p = at(i / n);
    k.cyl(p[0], p[1], p[2], 0.018, 0.022, h, { c: IRON, seg: 6 });
    if (i < n)
      k.in(mat(p[0], p[1], p[2], 0, ry), () => {
        k.tube(whip(0.04, 0.06, 0, 0.58, h * 0.8), 0.018, 0.011, { c: IRON, seg: 5, steps: 12 });
        k.ball(0.36, h * 0.56, 0, 0.045, { ...BRASS, lo: true });
      });
  }
}
function lamp(k, x, y, z, s = 1) {
  k.tube(
    [
      [x, y, z],
      [x - 0.05 * s, y + 0.5 * s, z],
      [x + 0.06 * s, y + 0.95 * s, z],
      [x + 0.22 * s, y + 1.05 * s, z],
    ],
    0.045 * s,
    0.025 * s,
    { ...BRASS, seg: 7, steps: 12 },
  );
  k.cyl(x, y, z, 0.1 * s, 0.17 * s, 0.07, { ...BRASS, seg: 14 });
  // a glass flower hanging its head
  k.cyl(x + 0.24 * s, y + 0.8 * s, z, 0.07 * s, 0.2 * s, 0.24 * s, { c: '#ffe2b0', c2: '#ffae6e', emis: 1.1, seg: 14 });
  k.lamp(x + 0.24 * s, y + 0.8 * s, z, 0.9);
}
/** A sofa for two over a bath: its back a lily leaf, arms that curl. */
function sofa(k, x0, x1, z, c, c2) {
  const x = (x0 + x1) / 2,
    w = x1 - x0 + 1.02;
  k.slab(x, TOP + 0.06, z + 0.02, w, 0.28, 0.82, { c, c2, r: 0.12 });
  for (const q of [x0, x1]) k.slab(q, TOP + 0.26, z + 0.06, w / 2 - 0.1, 0.12, 0.72, { c, r: 0.055, jitter: 0.04 });
  const n = 9,
    back = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    back.push([x - w / 2 + w * t, TOP + 0.52 + 0.36 * Math.sin(t * PI), z - 0.42]);
  }
  k.tube(back, 0.05, 0.05, { ...WALNUT, seg: 7, steps: 26 });
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      h = 0.5 + 0.34 * Math.sin(t * PI);
    k.slab(x - w / 2 + w * t, TOP + 0.1, z - 0.4, w / n + 0.01, h, 0.13, { c, c2, r: 0.03, jitter: 0.05 });
  }
  for (const s of [-1, 1])
    k.tube(
      [
        [x + (s * w) / 2, TOP + 0.04, z + 0.4],
        [x + (s * w) / 2, TOP + 0.46, z + 0.34],
        [x + s * (w / 2 + 0.06), TOP + 0.6, z],
        [x + (s * w) / 2, TOP + 0.66, z - 0.4],
      ],
      0.06,
      0.045,
      { ...WALNUT, seg: 7, steps: 14 },
    );
}
function armchair(k, x, z, c, c2) {
  k.slab(x, TOP + 0.05, z + 0.02, 0.86, 0.3, 0.78, { c, c2, r: 0.13 });
  k.slab(x, TOP + 0.1, z - 0.36, 0.84, 0.78, 0.18, { c, c2, r: 0.09 });
  for (const s of [-1, 1]) k.slab(x + s * 0.42, TOP + 0.08, z, 0.17, 0.48, 0.74, { c, c2, r: 0.08 });
}
/** A pointed arch of stained glass: water lilies under an evening sky. */
function glassArch(k, x, y, z, w, h) {
  const pane = (px, py, pw, ph, c, e = 0.62) =>
    k.box(px, py, z, pw, ph, 0.05, { c, c2: c, emis: e, r: 0.01, jitter: 0.12, noShadow: true });
  const cols = 6,
    rows = 7,
    SKY = ['#3f5f9c', '#5f6fb4', '#9a7ec0', '#e39ab0', '#ffc08a', '#7fc7b4', '#3f9a8c'];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const u = (i + 0.5) / cols - 0.5,
        top = 1 - (2 * u) ** 2 * 0.3,
        v = 1 - (j + 0.5) / rows;
      if (v > top + 0.06) continue;
      pane(x + u * w, y + v * h, w / cols - 0.03, h / rows - 0.03, SKY[j]);
    }
  const arch = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14 - 0.5;
    arch.push([x + u * (w + 0.1), y + h * (1.03 - (2 * u) ** 2 * 0.33), z + 0.05]);
  }
  k.tube([[x - w / 2 - 0.05, y, z + 0.05], ...arch, [x + w / 2 + 0.05, y, z + 0.05]], 0.07, 0.07, {
    c: IRON,
    seg: 7,
    steps: 44,
  });
  for (const s of [-1, 1]) {
    k.tube(whip(x, y, z + 0.07, s * w * 0.62, h * 0.92), 0.035, 0.018, { c: IRON, seg: 6, steps: 18 });
    k.ball(x + s * w * 0.33, y + h * 0.55, z + 0.09, 0.07, { ...BRASS, lo: true });
  }
  k.slab(x, y - 0.12, z + 0.06, w + 0.3, 0.13, 0.26, { c: CREAM, r: 0.03 });
}
function stairs(k, x0, x1) {
  const n = 8;
  for (let i = 0; i < n; i++) {
    const z = 0.6 - ((i + 0.5) / n) * 2.6,
      y = ((i + 0.62) / n) * TOP;
    k.slab((x0 + x1) / 2, 0, z, x1 - x0, y, 2.6 / n + 0.02, { c: CREAM, c2: '#d9b89a', r: 0.02, jitter: 0.03 });
    k.slab((x0 + x1) / 2, y - 0.005, z, (x1 - x0) * 0.6, 0.02, 2.6 / n + 0.015, { c: PLUM, c2: PLUM, jitter: 0.03 });
  }
  for (const x of [x0 + 0.02, x1 - 0.02]) {
    rail(k, [x, 0.05, 0.6], [x, TOP, -2], 0.6);
    k.cyl(x, 0, 0.64, 0.07, 0.1, 0.84, { ...BRASS, seg: 10 });
    k.ball(x, 0.95, 0.64, 0.13, { c: '#ffe2b0', emis: 1.2 });
  }
  k.shade((x0 + x1) / 2, 0.5, 0.9, 0.35);
}
export function hotel(k) {
  const r = k.r;
  // ---- the balcony: a green tiled front with a niche behind every bath, parquet on top
  k.slab(-2.55, 0, -4.15, 14.9, TOP - 0.02, 4.26, { c: CREAM, c2: '#e9c8a4', r: 0.03 });
  k.slab(-2.55, TOP - 0.1, -4.1, 15.0, 0.1, 4.3, { ...WALNUT, r: 0.03 });
  for (let i = 0; i < 50; i++)
    for (let j = 0; j < 2; j++)
      k.box(-9.84 + i * 0.3, TOP - 0.004, -3.02 - j * 2.1, 0.285, 0.012, 2.07, {
        kind: KIND.wood,
        c: ['#b9774e', '#c98a5c', '#a9673f'][(i * 7 + j * 3) % 3],
        jitter: 0.1,
        noShadow: true,
      });
  for (const p of L.pools) {
    k.slab(p.x, 0, -1.99, 2.5, 1.32, 0.06, { kind: KIND.tile, c: '#3f8f7a', jitter: 0 });
    const a = [];
    for (let i = 0; i <= 12; i++) {
      const t = (i / 12) * PI;
      a.push([p.x - Math.cos(t) * 1.3, 0.7 + Math.sin(t) * 0.66, -1.94]);
    }
    k.tube([[p.x - 1.3, 0, -1.94], ...a, [p.x + 1.3, 0, -1.94]], 0.055, 0.055, { ...BRASS, seg: 7, steps: 40 });
    k.shade(p.x, -1.7, 1.2, 0.35);
  }
  // the edge of the balcony: rails everywhere but at the stairs, low enough to see whoever sits behind
  rail(k, [-7.4, TOP, -2.02], [3.7, TOP, -2.02], 0.46);
  rail(k, [-9.9, TOP, -2.02], [-9.2, TOP, -2.02], 0.46);
  stairs(k, -9.1, -7.5);
  stairs(k, 3.8, 5.4);
  // ---- back wall: plum paper with gold stems, three great windows
  k.slab(-2.55, TOP, -6.3, 14.9, 3.4, 0.3, { c: '#8a4a6c', c2: PLUM, r: 0.02 });
  k.slab(-2.55, TOP, -6.12, 14.9, 0.5, 0.1, WALNUT);
  for (let i = 0; i < 3; i++) glassArch(k, -4.6 + i * 3.3, TOP + 0.62, -6.1, 2.4, 2.1);
  for (const x of [-6.25, -2.95, 0.35, 3.75])
    for (const s of [-1, 1])
      k.tube(whip(x, TOP + 0.5, -6.1, s * 0.34, 1.9), 0.03, 0.014, { c: '#e0b058', seg: 5, steps: 14 });
  // ---- the fire, with two armchairs in front of it
  k.slab(-8.3 + 0.6, TOP, -6.02, 2.5, 1.55, 0.5, { kind: KIND.tile, c: '#4f9a86', jitter: 0 });
  k.slab(-7.7, TOP + 1.52, -5.98, 2.8, 0.12, 0.66, { c: CREAM, r: 0.03 });
  k.box(-7.7, TOP + 0.55, -5.79, 1.25, 1.0, 0.08, { c: '#2b1a22', r: 0.02 });
  k.box(-7.7, TOP + 0.24, -5.75, 0.9, 0.34, 0.08, { c: '#ffb45a', c2: '#ff6a3a', emis: 1.6, r: 0.03 });
  for (const s of [-1, 1])
    k.tube(whip(-7.7, TOP + 0.02, -5.72, s * 1.05, 1.3), 0.045, 0.02, { ...BRASS, seg: 6, steps: 16 });
  k.lamp(-7.7, TOP + 0.4, -5.2, 1.6);
  L.mats.forEach((m, i) => i > 5 && armchair(k, m.x, m.z, '#e8a05a', '#b86a3c'));
  const SOFA = [
    ['#5f9a86', '#3a6a5c'],
    ['#c9688f', '#8f3f66'],
    ['#6f86c9', '#43569a'],
  ];
  for (let i = 0; i < 3; i++) sofa(k, L.mats[i].x, L.mats[i + 3].x, L.mats[i].z, ...SOFA[i]);
  lamp(k, -3.0, TOP, -5.3);
  lamp(k, 0.4, TOP, -5.3);
  // ---- roof garden in the corner, under an iron pergola
  k.slab(8.9, 0, -4.15, 6.2, ROOF - 0.01, 4.26, { c: CREAM, c2: '#e9c8a4', r: 0.03 });
  k.slab(8.9, ROOF - 0.12, -4.1, 6.3, 0.12, 4.34, { c: '#4f8a72', r: 0.03 });
  for (let i = 0; i < 20; i++)
    for (let j = 0; j < 14; j++)
      k.box(5.96 + i * 0.3, ROOF - 0.002, -2.16 - j * 0.3, 0.285, 0.012, 0.285, {
        c: (i + j) % 2 ? '#f3dfc0' : '#8fbfa4',
        jitter: 0.08,
        noShadow: true,
      });
  for (let i = 0; i < 3; i++)
    k.slab(5.0 + (i + 0.5) * 0.3, TOP - 0.02, -4, 0.31, ((i + 0.7) / 3) * 0.6, 3.9, {
      c: CREAM,
      c2: '#d9b89a',
      r: 0.02,
    });
  rail(k, [6.0, ROOF, -2.02], [9.6, ROOF, -2.02], 0.46);
  for (let i = 0; i < 6; i++)
    k.slab(6.6 + i * 1.0, 0, -1.95, 0.5, 1.5, 0.08, { kind: KIND.tile, c: '#3f8f7a', jitter: 0 });
  k.planter(6.8, -5.95, 2, 0.4, 0.4, GREEN, { y: ROOF, s: 0.28, fl: [['#ffd0de', '#f290b4'], null] });
  k.planter(10.2, -5.95, 2, 0.4, 0.4, GREEN, { y: ROOF, s: 0.28, fl: [['#fff3ea', '#ffd0d8'], null] });
  for (const x of [6.0, 11.4]) k.tree(x, ROOF, -5.7, 0.72, { c: '#b9d68a', c2: '#5f9a6a', cell: CELL.leaf });
  // ---- the hall: entrance on the left, columns like tree trunks, palms in pots
  k.slab(-10.25, 0, 1.0, 0.3, 4.2, 10.6, { c: '#8a4a6c', c2: PLUM, r: 0.03, noShadow: true });
  k.slab(-10.05, 0, 3.9, 0.12, 0.7, 4.4, WALNUT);
  k.in(mat(-10.05, 0, 2.5, 0, PI / 2), () => {
    k.box(0, 1.05, 0, 1.9, 2.15, 0.14, { c: IRON, r: 0.05 });
    k.box(0, 1.0, 0.05, 1.6, 1.95, 0.08, { c: '#ffe0b0', c2: '#ffb37a', emis: 0.9, r: 0.02 });
    for (const s of [-1, 1]) k.tube(whip(0, 0.05, 0.12, s * 1.0, 1.9), 0.04, 0.02, { c: IRON, seg: 6, steps: 18 });
  });
  k.lamp(-9.4, 1, 2.5, 1.2);
  for (const [x, z] of [
    [-9.4, 5.2],
    [9.2, 5],
    [6.4, 0.5],
    [9.3, -0.9],
  ]) {
    k.pot(x, 0, z, 1.7, z > 4 ? '#c9688f' : '#3f8f7a');
    for (let i = 0; i < 7; i++)
      k.L.strand(x + (r() - 0.5) * 0.4, 1.25 + r() * 0.3, z + (r() - 0.5) * 0.4, 0.5, 0.3, {
        c: '#8fc27a',
        c2: '#3f7f5c',
        out: 1.6,
      });
  }
  k.slab(3.15, 0, 5.75, 26.5, 0.16, 0.4, { c: CREAM, r: 0.04 });
  lamp(k, 7.9, 0, 5.1, 1.15);
  lamp(k, -6.8, 0, 1.4, 1.1);
  for (const q of [
    [7.9, 5.1],
    [-6.8, 1.4],
  ])
    k.shade(q[0], q[1], 0.35, 0.5);
  // the front desk on the right, where nobody has to go
  k.slab(8.0, 0, 2.3, 2.6, 0.95, 0.8, { ...WALNUT, r: 0.06 });
  k.slab(8.0, 0.95, 2.3, 2.8, 0.09, 0.95, { c: CREAM, r: 0.03 });
  for (const s of [-1, 1]) k.tube(whip(8.0, 0.06, 2.73, s * 1.2, 0.85), 0.035, 0.016, { ...BRASS, seg: 6, steps: 16 });
  k.ball(7.3, 1.1, 2.35, 0.08, { ...BRASS });
  k.pot(8.9, 1.04, 2.25, 0.8, '#c9688f', { fl: ['#ffd0de', '#f290b4'] });
  for (let i = 0; i < 4; i++) k.shade(7 + i * 0.66, 2.5, 0.6, 0.5);
  // ---- outside: lawn, dark trees and a lake with the last of the light
  k.box(0, -0.75, -30, 180, 0.3, 90, { c: '#3f6a66', noShadow: true });
  k.box(0, -0.75, 20, 180, 0.3, 30, { c: '#3f6a66', noShadow: true });
  for (const [x, z, s] of [
    [14.6, -6, 2.2],
    [15.4, -1, 1.9],
    [14.8, 4, 1.7],
    [-13.6, -5, 2.3],
    [-13.9, 1, 2],
    [-13.4, 6, 1.6],
    [-8, -12, 2.6],
    [0, -13.5, 2.8],
    [8, -12, 2.6],
    [16, -13, 2.9],
    [-17, -12, 2.8],
  ])
    k.tree(x, -0.6, z, s, { c: '#7fae8a', c2: '#35645c', cell: CELL.leaf });
}
