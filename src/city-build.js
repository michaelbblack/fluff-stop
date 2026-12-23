// The three city levels: a roof terrace at sunset, a town square with a tram, a lantern alley by a canal.
import * as THREE from 'three';
import { LEVEL } from './level.js';
import { KIND, mat, rng, lerp } from './env-core.js';
import { photoArch } from './env-build.js';
import { ROOF } from './city-ground.js';
import { CELL } from './env-plants.js';
import { kit, POOLS, pools, bridge, doorway, WOOD, GOLD, CREAM } from './city-kit.js';

const PI = Math.PI,
  STEEL = '#5a5f73',
  HY = [
    ['#a9b6ff', '#6f78d8'],
    ['#ffc0d6', '#e07fa8'],
    ['#fff3ea', '#ffd0d8'],
    ['#ffd98a', '#f7b45a'],
    ['#e3a9ee', '#a568cc'],
    ['#ff9a86', '#e85f58'],
  ];
const PASTEL = ['#f4a28c', '#f7c98a', '#a8d8c4', '#b7b4e6', '#f3b6c4', '#9fcbe4', '#f6e2bd', '#e89a9a'];

export function buildCity(quality) {
  const k = kit(4321),
    th = LEVEL.theme;
  k.pal = POOLS[th];
  for (const [list, s, a] of [
    [LEVEL.cushions, 0.38, 0.45],
    [LEVEL.herbs, 0.55, 0.5],
    [LEVEL.mortars, 0.4, 0.5],
    [LEVEL.flowers, 0.5, 0.5],
    [LEVEL.benches, 0.45, 0.5],
    [LEVEL.tables, 0.4, 0.5],
    [LEVEL.mats, 0.55, 0.3],
    [LEVEL.pegs, 0.15, 0.25],
  ])
    for (const p of list) k.shade(p.x, p.z, s, a);
  k.shade(LEVEL.photo.camera.x, LEVEL.photo.camera.z, 0.25, 0.35);
  pools(k, LEVEL.pools, { rooftop: ['bath', 'cloud'], square: ['fish', 'bath'], neon: ['moon', 'bath'] }[th]);
  {
    const D = LEVEL.deck,
      c = { ...WOOD, c: th === 'neon' ? '#8a4a3c' : '#a9683f', c2: '#6f412c', r: 0.025 };
    for (const s of [-1, 1]) {
      k.box(D.x, 0.02, D.z + s * (D.hz - 0.03), D.hx * 2 - 0.02, 0.09, 0.12, c);
      k.box(D.x + s * (D.hx - 0.03), 0.02, D.z, 0.12, 0.09, D.hz * 2, c);
    }
  }
  k.L.keep = true;
  photoArch({ B: k.B, Cl: k.Cl, L: k.L, r: k.r, ao: k.ao, lamps: k.lamps, paper: k.paper });
  k.L.keep = false;
  ({ rooftop, square, neon })[th](k, quality);
  return {
    solid: k.B.build(),
    cloth: k.Cl.build(),
    leaves: k.L,
    ao: k.ao,
    lamps: k.lamps,
    paper: k.paper,
    neon: k.neon,
    glows: k.glows,
  };
}

// Friendly towers far off. rows: how far, how high, what colours. Taller ones get a hat: steps, a dome, cat ears.
function skyline(k, { n, near, far, x = 120, y0, h0, h1, cols, seed = 5, cs = 2.4, gap = 0, strip }) {
  const r = rng(seed),
    used = [];
  for (let i = 0, tries = 0; i < n && tries < n * 14; tries++) {
    const t = Math.sqrt(r()),
      z = -lerp(near, far, t),
      w = 6 + r() * 6 + t * 5,
      X = (r() * 2 - 1) * lerp(x * 0.42, x, t);
    if (Math.abs(X - gap) < w * 0.5 + 2.4 && gap) continue;
    if (used.some(q => Math.abs(q[0] - X) < (q[2] + w) * 0.5 && Math.abs(q[1] - z) < (q[2] + w) * 0.55)) continue;
    used.push([X, z, w]);
    i++;
    const c = cols[i % cols.length],
      top = lerp(h0, h1, Math.pow(r(), 1.5)) * lerp(0.75, 1.15, t),
      h = top - y0,
      kind = i % 5,
      s = cs * lerp(0.8, 1.3, r()),
      o = { cs: s, ch: s * (1 + r() * 0.4) },
      lid = new THREE.Color(c).multiplyScalar(0.8);
    if (kind === 0) {
      k.tower(X, y0, z, w, h, w, c, { ...o, round: true });
      k.ball(X, top, z, w * 0.5, { c: lid, sy: 0.5, noShadow: true });
      k.cyl(X, top + w * 0.22, z, 0.1, 0.2, 3.5, { c: '#fff1dc', seg: 6, noShadow: true });
      k.ball(X, top + w * 0.22 + 3.6, z, 0.35, { c: '#ff8a72', emis: 1.6, lo: true, noShadow: true });
    } else {
      k.tower(X, y0, z, w, h, w * 0.9, c, { ...o, r: w * 0.1 });
      if (kind === 1) {
        k.tower(X, top - 1, z, w * 0.7, 4.5, w * 0.62, c, o);
        k.tower(X, top + 3, z, w * 0.4, 4, w * 0.36, c, o);
        k.cyl(X, top + 6.8, z, 0.06, 0.16, 3, { c: '#fff1dc', seg: 6, noShadow: true });
      } else if (kind === 2) {
        for (const q of [-1, 1])
          k.add(new THREE.ConeGeometry(w * 0.17, w * 0.3, 4), mat(X + q * w * 0.31, top + w * 0.13, z, 0, PI / 4), {
            c,
            jitter: 0,
            noShadow: true,
          });
      } else if (kind === 3) {
        k.box(X, top + 0.2, z, w * 1.08, 0.8, w * 0.98, { c: lid, noShadow: true });
        k.cyl(X + w * 0.2, top + 0.5, z, w * 0.13, w * 0.13, 1.8, { c: '#d98a62', seg: 10, noShadow: true });
        k.add(new THREE.ConeGeometry(w * 0.16, 1, 10), mat(X + w * 0.2, top + 2.7, z), {
          c: '#8f5a52',
          noShadow: true,
        });
      } else k.box(X, top + 0.2, z, w * 0.7, 1.2, w * 0.6, { c: lid, noShadow: true });
      if (strip && i % 2)
        for (const q of [-1, 1])
          k.box(X + q * w * 0.46, y0 + h * 0.55, z + w * 0.46, 0.22, h * 0.8, 0.22, {
            kind: KIND.neon,
            c: strip[i % strip.length],
            jitter: 0,
            noShadow: true,
          });
    }
  }
}
const lampPost = (k, x, y, z, h, c, o = {}) => {
  k.cyl(x, y, z, 0.035, 0.05, h, { c, seg: 8 });
  k.cyl(x, y, z, 0.07, 0.11, 0.16, { c, seg: 10 });
  if (o.arm) {
    k.tube(
      [
        [x - o.arm, h - 0.02, z],
        [x - o.arm * 0.5, h + 0.1, z],
        [x, h, z],
        [x + o.arm * 0.5, h + 0.1, z],
        [x + o.arm, h - 0.02, z],
      ],
      0.022,
      0.022,
      { c, seg: 5, steps: 10 },
    );
    for (const s of [-1, 1]) globe(k, x + s * o.arm, y + h - 0.12, z, 0.13);
  }
  globe(k, x, y + h + 0.12, z, 0.16);
  if (!y) k.shade(x, z, 0.16, 0.45);
};
const globe = (k, x, y, z, s) => {
  k.ball(x, y, z, s, { c: '#fff0cc', emis: 1.25, jitter: 0, noShadow: true });
  k.lamp(x, y, z, 0.5, true);
};
// air-conditioning box with a sleepy face
const aircon = (k, x, y, z, s, c, ry = 0) =>
  k.in(mat(x, y, z, 0, ry, 0, s), () => {
    k.slab(0, 0, 0, 1.15, 0.86, 0.7, { c, r: 0.1 });
    k.slab(0, 0.86, 0, 1.0, 0.05, 0.56, { c: '#dcd6cc' });
    k.cyl(0, 0.45, 0.33, 0.32, 0.32, 0.05, { rx: PI / 2, c: '#4b5568', seg: 20 });
    for (let i = 0; i < 4; i++)
      k.box(0, 0.45, 0.385, 0.62, 0.03, 0.02, { c: '#dfe6ea', rz: (i * PI) / 4, noShadow: true });
    k.cyl(0, 0.45, 0.38, 0.15, 0.15, 0.03, { rx: PI / 2, c: '#fff6e6', seg: 14 });
    for (const q of [-1, 1]) {
      k.box(q * 0.055, 0.47, 0.42, 0.045, 0.018, 0.01, { c: '#4a3038', noShadow: true });
      k.ball(q * 0.09, 0.42, 0.41, 0.025, { c: '#ff9fb0', lo: true, noShadow: true });
    }
  });
const waterTank = (k, x, y, z, s, c, hat) => {
  for (const a of [0.8, 2.36, 3.93, 5.5])
    k.cyl(x + Math.cos(a) * 0.75 * s, y, z + Math.sin(a) * 0.75 * s, 0.06 * s, 0.07 * s, 1.1 * s, { ...WOOD, seg: 6 });
  k.cyl(x, y + 1.0 * s, z, 1.05 * s, 1.05 * s, 0.12 * s, { ...WOOD, seg: 20 });
  k.cyl(x, y + 1.1 * s, z, 0.92 * s, 0.98 * s, 1.5 * s, { ...WOOD, c, c2: c, seg: 22 });
  for (const q of [1.3, 1.8, 2.3])
    k.add(new THREE.TorusGeometry(0.97 * s, 0.025 * s, 5, 26), mat(x, y + q * s, z, PI / 2), {
      c: '#6d5560',
      noShadow: true,
    });
  k.add(new THREE.ConeGeometry(1.15 * s, 0.75 * s, 22), mat(x, y + 2.95 * s, z), { kind: KIND.roof, c: hat });
  k.ball(x, y + 3.36 * s, z, 0.09 * s, { c: GOLD });
};

function rooftop(k) {
  const R = ROOF,
    C0 = '#f3b49a',
    COPE = '#fbeedb';
  // ---- the building below our feet
  {
    const h = 30,
      tw = { cs: 1.5, ch: 1.9, c2: '#e59a86', seed: 0.1 };
    k.tower(0, -h - 0.32, (R.z0 + R.z1) / 2, R.x * 2 - 0.1, h, R.z1 - R.z0 - 0.2, C0, { ...tw, r: 0.25 });
    k.box(0, -0.36, (R.z0 + R.z1) / 2, R.x * 2 + 0.3, 0.34, R.z1 - R.z0 + 0.02, { c: COPE, r: 0.08 });
    for (const [x, z0, z1] of [
      [-1, R.lift[1], R.lift[2]],
      [1, R.out[1], R.out[2]],
    ]) {
      const X = x < 0 ? (R.lift[0] - R.x) / 2 : (R.out[0] + R.x) / 2;
      k.tower(X, -h - 0.32, (z0 + z1) / 2, 1.9, h, z1 - z0 - 0.1, '#f6c6a4', { ...tw, r: 0.2 });
      k.box(X, -0.3, (z0 + z1) / 2, 2.1, 0.3, z1 - z0 + 0.1, { c: COPE, r: 0.08 });
    }
  }
  // ---- parapet: a low wall with a rail; the front one stays below the view
  const wall = (x0, z0, x1, z1, h, rail) => {
    const al = z0 === z1,
      l = al ? x1 - x0 : z1 - z0,
      x = (x0 + x1) / 2,
      z = (z0 + z1) / 2;
    k.slab(x, -0.06, z, al ? l : 0.22, h, al ? 0.22 : l, { c: '#f7dcc2', c2: '#eeb79c', r: 0.03 });
    k.slab(x, h - 0.07, z, al ? l + 0.06 : 0.34, 0.08, al ? 0.34 : l + 0.06, { c: COPE, r: 0.03 });
    for (let i = 0; i <= Math.round(l); i++)
      k.shade(al ? x0 + (i * l) / Math.round(l) : x, al ? z : z0 + (i * l) / Math.round(l), 0.32, 0.35);
    if (!rail) return;
    const n = Math.round(l / 1.1);
    for (let i = 0; i <= n; i++)
      k.cyl(al ? lerp(x0, x1, i / n) : x, h, al ? z : lerp(z0, z1, i / n), 0.022, 0.022, rail - h, {
        c: STEEL,
        seg: 6,
      });
    for (const y of [rail, (rail + h) / 2 + 0.02])
      k.tube(
        [
          [x0, y, z0],
          [x, y, z],
          [x1, y, z1],
        ],
        y === rail ? 0.032 : 0.016,
        y === rail ? 0.032 : 0.016,
        { c: y === rail ? '#e8a24f' : STEEL, seg: 6, steps: 2 },
      );
  };
  wall(-10.6, 6.08, -0.72, 6.08, 0.26, 0.56);
  wall(0.72, 6.08, 10.6, 6.08, 0.26, 0.56);
  for (const s of [-1, 1]) {
    const q = s < 0 ? R.lift : R.out;
    wall(s * 10.6, -9.3, s * 10.6, q[1], 0.3, 0.8);
    wall(s * 10.6, q[2], s * 10.6, 6.1, 0.26, 0.56);
  }
  wall(-10.6, -9.3, 10.6, -9.3, 0.4, 0.95);
  // spout where the channel leaves the roof
  for (const s of [-1, 1]) k.slab(s * 0.7, -0.5, 6.0, 0.16, 0.62, 0.56, { c: COPE, r: 0.03 });
  k.slab(0, -0.75, 6.05, 1.5, 0.3, 0.5, { c: COPE, r: 0.05 });
  // ---- lift house (in) and stair house (home)
  k.in(mat(-9.72, 0, 2.5, 0, PI / 2), () => {
    doorway(k, {
      w: 2.9,
      h: 2.3,
      d: 2.5,
      c: '#fbe6cb',
      c2: '#f2b99c',
      tile: '#38b0ae',
      trim: '#2f7f86',
      lift: '#5fb9b4',
      lan: '#ffb59a',
    });
    k.slab(0, 2.3, -1.35, 3.2, 0.14, 2.9, { c: '#2f8f92', r: 0.05, noShadow: true });
    k.awning(0, 2.22, 0.02, 2.7, 0.62, 0.22, ['#ff8a72', '#fff4e2']);
    aircon(k, -0.7, 2.44, -1.2, 0.8, '#f3efe6');
    k.planter(0.75, -1.5, 1.1, 0.5, 0.3, '#d9774f', { y: 2.44, s: 0.26, fl: [HY[1], HY[2]] });
  });
  k.in(mat(10.55, 0, 2.9, 0, -PI / 2), () => {
    doorway(k, {
      w: 2.7,
      h: 2.2,
      d: 2.1,
      c: '#fbe6cb',
      c2: '#f2b99c',
      tile: '#38b0ae',
      trim: '#c4573f',
      noren: '#e8735f',
      pic: 'moon',
      lan: '#ffe2a8',
    });
    k.slab(0, 2.2, -1.1, 3, 0.14, 2.5, { c: '#d9694f', r: 0.05 });
    k.planter(0, -1.1, 2.3, 0.6, 0.3, '#f3e2c8', { y: 2.34, s: 0.28, fl: [HY[3], null] });
  });
  // ---- pavilion over the source: a tiled block the water comes out of, a pergola with wisteria, a glowing room behind
  for (const s of [-1, 1])
    k.slab(s * 1.0, 0, -7.3, 0.9, 2.25, 1.9, { kind: KIND.tile, c: '#2f9ea2', jitter: 0, r: 0.06 });
  k.slab(0, 0, -7.45, 1.2, 1.93, 2.0, { kind: KIND.tile, c: '#3fbdb8', jitter: 0, r: 0.04 });
  for (const s of [-1, 1]) k.slab(s * 1.0, 2.22, -7.3, 1.04, 0.1, 2.04, { c: COPE, r: 0.03 });
  k.shade(-1, -6.3, 0.6);
  k.shade(1, -6.3, 0.6);
  k.pic(-1.0, 1.35, -6.33, 0.27, 'paw', '#fff6e6', { paint: true, w: 0.035 });
  k.pic(1.0, 1.35, -6.33, 0.27, 'bath', '#fff6e6', { paint: true, w: 0.03 });
  for (const s of [-1, 1]) {
    const x = s * 3.35;
    k.slab(x, 0, -7.75, 3.3, 2.35, 2.3, { c: '#fdf0da', c2: '#f0c9a8', r: 0.06 });
    k.slab(x, 0, -6.58, 3.32, 0.5, 0.08, { kind: KIND.tile, c: '#ee8a6e', jitter: 0 });
    k.cyl(x, 1.36, -6.62, 0.72, 0.72, 0.06, { rx: PI / 2, c: '#ffe1ae', emis: 1, seg: 30 });
    k.add(new THREE.TorusGeometry(0.73, 0.065, 8, 34), mat(x, 1.36, -6.56), { c: '#2f7f86' });
    for (const q of [-0.36, 0, 0.36]) {
      const l = Math.sqrt(0.5 - q * q) * 2;
      k.box(x + q, 1.36, -6.55, 0.035, l, 0.04, { c: '#2f7f86' });
      k.box(x, 1.36 + q, -6.55, l, 0.035, 0.04, { c: '#2f7f86' });
    }
    k.shade(x, -6.5, 1.7, 0.45);
    k.planter(x, -6.15, 2.3, 0.42, 0.3, '#e8b45c', { s: 0.25, fl: [HY[s > 0 ? 4 : 0], HY[2], null] });
  }
  k.slab(0, 2.35, -7.75, 10.6, 0.16, 3.1, { c: '#fbeedb', r: 0.06 });
  k.slab(0, 2.5, -7.75, 10.2, 0.08, 2.7, { c: '#7fb36a', r: 0.03 });
  for (let i = 0; i < 9; i++)
    k.bush(-4.6 + i * 1.15, 2.5, -8.3 + (i % 2) * 0.9, 0.3 + 0.12 * k.r(), '#a5cf63', '#477f3e', {
      fl: i % 3 === 0 ? HY[i % 6] : null,
      dens: 18,
    });
  for (const x of [-5.0, -1.62, 1.62, 5.0]) k.cyl(x, 0, -5.72, 0.06, 0.07, 2.42, { ...WOOD, c: '#c98a58', seg: 10 });
  k.box(0, 2.42, -5.72, 10.5, 0.13, 0.12, { ...WOOD, c: '#c98a58' });
  for (let i = 0; i < 21; i++) k.box(-5 + i * 0.5, 2.52, -6.05, 0.07, 0.1, 1.35, { ...WOOD, c: '#d79a66' });
  for (let i = 0; i < 26; i++) {
    const x = -5 + k.r() * 10;
    k.L.strand(x, 2.5, -5.75 + (k.r() - 0.5) * 0.5, 0.35 + k.r() * 0.45, 0.34, {
      c: '#d9b8ff',
      c2: '#a884e4',
      out: 1.5,
    });
  }
  for (let i = 0; i < 14; i++)
    k.L.blob(-5 + i * 0.77, 2.6, -5.9, 0.34, 0.14, 0.3, {
      n: 11,
      cell: CELL.ivy,
      c: '#a5cf63',
      c2: '#4f8f48',
      size: 0.3,
      sway: 0.02,
    });
  for (const x of [-4.2, -2.5, 2.5, 4.2]) k.lantern(x, 2.36, -5.7, 0.3, 0, '#ffd9a0');
  k.lamp(0, 1, -5.5, 1.5);
  // ---- corners of the roof: water tower, warm boxes, big pots
  waterTank(k, -8.4, 0, -7.7, 0.92, '#ee8f74', '#2f8f92');
  k.shade(-8.4, -7.7, 1.2, 0.55);
  aircon(k, 7.1, 0, -7.2, 1.1, '#f6efe2');
  aircon(k, 8.8, 0, -7.35, 1.1, '#a9dcd2');
  aircon(k, 7.9, 0.92, -7.7, 0.85, '#ffd9b8');
  k.shade(7.9, -7.0, 1.3, 0.5);
  k.tree(-10.0, 0.3, -5.6, 1.15, { c: '#ffd3a0', c2: '#ee8a5e', cell: CELL.maple });
  k.cyl(-10.0, 0, -5.6, 0.42, 0.34, 0.5, { c: '#38b0ae', seg: 18 });
  k.shade(-10, -5.6, 0.5);
  k.tree(9.95, 0.3, -5.75, 1.1, { c: '#ffdbe6', c2: '#f090b0', cell: CELL.blossom });
  k.cyl(9.95, 0, -5.75, 0.42, 0.34, 0.5, { c: '#ee8a6e', seg: 18 });
  k.shade(9.95, -5.75, 0.5);
  k.planter(-7.0, -5.75, 2.2, 0.45, 0.34, '#38a7a4', { s: 0.25, fl: [HY[3], HY[5], null] });
  k.planter(7.0, -5.8, 2.6, 0.45, 0.34, '#ee8a6e', { s: 0.25, fl: [HY[0], HY[2], null] });
  for (const [x, z, w, c, f] of [
    [-8.6, 5.72, 1.7, '#e8b45c', 5],
    [-5.9, 5.75, 1.6, '#38a7a4', 1],
    [-3.2, 5.75, 1.6, '#e8b45c', 0],
    [2.6, 5.75, 1.6, '#38a7a4', 3],
    [5.4, 5.75, 1.7, '#ee8a6e', 4],
    [8.4, 5.72, 1.8, '#e8b45c', 1],
  ])
    k.planter(x, z, w, 0.34, 0.24, c, { s: 0.2, fl: [HY[f], null, HY[2]] });
  for (const s of [-1, 1])
    for (const [z, f] of [
      [-3.6, 0],
      [-0.9, 3],
    ])
      k.planter(s * 10.15, z, 0.4, 1.8, 0.34, s > 0 ? '#38a7a4' : '#ee8a6e', {
        s: 0.24,
        fl: [HY[(f + (s > 0 ? 1 : 0)) % 6], null],
      });
  for (const [x, z, s] of LEVEL.lamps) {
    k.cyl(x, 0, z, 0.13 * s, 0.17 * s, 0.14, { c: '#2f7f86', seg: 12 });
    k.cyl(x, 0.1, z, 0.035, 0.04, 0.5, { c: '#2f7f86', seg: 8 });
    globe(k, x, 0.72, z, 0.17);
    k.shade(x, z, 0.22, 0.5);
  }
  for (const s of LEVEL.streams)
    for (const b of s.bridges)
      bridge(k, s, b, { wood: ['#c98a58', '#dba06b', '#d29260'], beam: '#2f7f86', rail: '#e8a24f' });
  // ---- strings of bulbs all round
  {
    const P = [
      [-10.35, 2.9, -4.4],
      [-5.1, 2.55, -5.6],
      [5.1, 2.55, -5.6],
      [10.35, 2.9, -4.4],
      [10.35, 2.3, 0.9],
      [-10.35, 2.4, 0.7],
      [-10.3, 1.5, 5.7],
      [10.3, 1.5, 5.7],
    ];
    for (const i of [0, 3, 4, 5, 6, 7]) {
      k.cyl(P[i][0], 0, P[i][2], 0.04, 0.055, P[i][1] + 0.05, { c: STEEL, seg: 8 });
      k.ball(P[i][0], P[i][1] + 0.08, P[i][2], 0.07, { c: GOLD, lo: true });
    }
    k.bulbs(P[0], P[1], 0.45, 9);
    k.bulbs(P[2], P[3], 0.45, 9);
    k.bulbs(P[3], P[4], 0.35, 8);
    k.bulbs(P[5], P[0], 0.35, 8);
    k.bulbs([-10.3, 2.3, 4.2], P[6], 0.12, 3);
    k.bulbs([10.4, 2.2, 4.4], P[7], 0.12, 3);
  }
  // ---- roofs of the neighbours, a few floors down
  const nb = [
    [-15.6, -3.6, 7.4, 8, -3.4, 1],
    [-17.2, 6.6, 8, 8, -6, 4],
    [15.8, -4.2, 7.4, 8.4, -3, 5],
    [17.4, 6.4, 8, 8, -5.5, 2],
    [-9, -16.5, 8, 6.5, -6, 4],
    [0, -18, 8, 7, -9, 5],
    [9.5, -16.5, 8, 6.5, -5, 6],
    [-20, -17, 9, 9, -4.5, 7],
    [20, -18, 9, 9, -8, 0],
  ];
  nb.forEach(([x, z, w, d, y, c], i) => {
    const C = PASTEL[c];
    k.tower(x, -31, z, w, 31 + y, d, C, { cs: 1.4, ch: 1.8, r: 0.3 });
    k.box(x, y + 0.1, z, w + 0.3, 0.5, d + 0.3, { c: '#fff0dc', noShadow: true });
    k.box(x, y + 0.28, z, w - 0.3, 0.2, d - 0.3, {
      c: ['#f2b795', '#a9d48a', '#fbe6c4', '#a5dcd4'][i % 4],
      noShadow: true,
    });
    const o = { y: y + 0.38, s: 0.5, gap: 0.8, low: true };
    if (i % 3 === 0) waterTank(k, x - w * 0.22, y + 0.3, z, 1, PASTEL[(c + 3) % 8], '#a8574a');
    else if (i % 3 === 1) {
      k.box(x + w * 0.15, y + 0.42, z, w * 0.4, 0.14, d * 0.5, { c: '#fff6e6', noShadow: true });
      k.box(x + w * 0.15, y + 0.5, z, w * 0.34, 0.04, d * 0.42, { c: '#4fc3cf', emis: 0.25, noShadow: true });
    } else {
      k.slab(x + w * 0.2, y + 0.3, z - d * 0.15, w * 0.4, 2, d * 0.4, { c: '#fff0dc', noShadow: true });
      k.box(x + w * 0.2, y + 1.1, z + d * 0.055, w * 0.15, 1.4, 0.1, { c: '#ffd9a0', emis: 1, noShadow: true });
    }
    k.planter(x - w * 0.1, z + d * 0.34, w * 0.6, 0.8, 0.5, '#c9704f', { ...o, fl: i % 2 ? [HY[i % 6], null] : null });
  });
  for (const [x, z] of [
    [-13.5, -2],
    [13.8, 0],
    [0, 11],
  ])
    k.box(x, -31, z, x ? 6 : 60, 0.2, x ? 80 : 7, { c: '#c99aa0', noShadow: true });
  k.box(0, -31.3, -60, 420, 0.3, 420, { c: '#d79a94', noShadow: true });
  skyline(k, { n: 46, near: 34, far: 150, x: 150, y0: -31, h0: -6, h1: 27, cols: PASTEL, seed: 12 });
}

// ---- a town house with a shop below, facing +z in its own frame, centred on x
function shop(k, o) {
  const { w, fl = 2, c, trim = '#fff6e8', c2 = c, awn, tile = '#6aa0b8', pic, d = 3.4, side } = o,
    H1 = 2.55,
    FH = 1.75,
    H = H1 + fl * FH,
    glass = { c: '#fff4d8', c2: '#ffdca4', emis: 0.72, jitter: 0.05, r: 0.02 };
  k.slab(0, 0, -d / 2, w - 0.04, H, d, { c, c2, r: 0.05, noShadow: side });
  k.slab(0, 0, 0.02, w - 0.1, 0.42, 0.12, { kind: KIND.tile, c: tile, jitter: 0 });
  const dw = 0.82,
    dx = (o.door ?? 1) * (w / 2 - 0.72),
    ww = w - dw - 0.85,
    wx = -(o.door ?? 1) * (w / 2 - 0.3 - ww / 2);
  k.box(wx, 1.12, 0.03, ww + 0.16, 1.36, 0.1, { c: trim });
  k.box(wx, 1.12, 0.07, ww, 1.2, 0.06, glass);
  const m = Math.max(1, Math.round(ww / 0.55));
  for (let i = 1; i < m; i++) k.box(wx - ww / 2 + (i * ww) / m, 1.12, 0.1, 0.045, 1.2, 0.04, { c: trim });
  k.box(wx, 1.48, 0.1, ww, 0.045, 0.04, { c: trim });
  k.box(wx, 0.42, 0.14, ww + 0.24, 0.07, 0.24, { c: trim });
  for (let i = 0; i < m * 2; i++) {
    const x = wx - ww / 2 + ((i + 0.5) * ww) / m / 2,
      q = o.goods ?? ['#ff9fb0', '#8fd6cd', '#ffd36b', '#b79bf0'];
    k.ball(x, 0.56, 0.16, 0.085, { c: q[i % q.length], lo: true, sy: 0.9 + (i % 2) * 0.5, noShadow: true });
  }
  k.box(dx, 0.92, 0.03, dw + 0.16, 1.84, 0.1, { c: trim });
  k.box(dx, 0.9, 0.07, dw, 1.7, 0.06, { c: o.dc ?? '#c4573f', r: 0.03 });
  k.box(dx, 1.18, 0.1, dw * 0.66, 0.9, 0.04, glass);
  k.ball(dx + 0.27, 0.8, 0.13, 0.035, { c: GOLD, lo: true });
  k.slab(dx, 0, 0.22, dw + 0.3, 0.09, 0.4, { c: '#e8ddcc' });
  if (awn) k.awning(0, 2.36, 0.04, w - 0.3, o.out ?? 0.82, 0.42, awn);
  if (pic) {
    k.box(0, 2.66, 0.06, 1.15, 0.62, 0.1, { c: o.board ?? '#fff3dd', r: 0.05 });
    k.pic(0, 2.66, 0.13, 0.22, pic, o.pc ?? '#c4573f', { paint: true, w: 0.025 });
  }
  for (let f = 0; f < fl; f++) {
    const y = H1 + 0.98 + f * FH,
      n = Math.max(1, Math.round((w - 0.4) / 1.15));
    k.box(0, H1 + 0.1 + f * FH, 0.02, w, 0.1, 0.1, { c: trim, noShadow: true });
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * (w - 0.3) - (w - 0.3) / 2;
      k.box(x, y, 0.02, 0.62, 0.98, 0.08, { c: trim, noShadow: true });
      k.box(x, y, 0.05, 0.48, 0.84, 0.05, {
        ...glass,
        emis: k.r() < 0.7 ? 0.9 : 0.15,
        c: k.r() < 0.5 ? '#ffeec4' : '#dff0f4',
        c2: undefined,
        noShadow: true,
      });
      k.box(x, y, 0.08, 0.035, 0.84, 0.03, { c: trim, noShadow: true });
      for (const s of [-1, 1])
        k.box(x + s * 0.41, y, 0.04, 0.2, 0.98, 0.05, { c: o.shut ?? '#5b93a8', noShadow: true });
      if ((i + f) % 2 === 0) {
        k.box(x, y - 0.55, 0.16, 0.7, 0.16, 0.2, { c: '#b9654a', noShadow: true });
        const q = k.at(x, y - 0.38, 0.18);
        k.L.blob(q[0], q[1], q[2], side ? 0.14 : 0.36, 0.14, side ? 0.36 : 0.14, {
          n: 10,
          cell: CELL.hydra,
          c: HY[(i + f + (o.f ?? 0)) % 6][0],
          c2: HY[(i + f + (o.f ?? 0)) % 6][1],
          size: 0.26,
          sway: 0.01,
        });
      }
    }
  }
  k.box(0, H + 0.02, -d / 2, w + 0.1, 0.16, d + 0.16, { c: trim, noShadow: true });
  if (o.top === 'gable') {
    k.gable(0, H + 0.08, -d / 2, w, d, w * 0.46, c, o.rc ?? '#c4614a');
    k.cyl(0, H + w * 0.17, -0.1, 0.27, 0.27, 0.06, { rx: PI / 2, ...glass, seg: 18, noShadow: true });
  } else if (o.top === 'step') {
    for (let i = 0; i < 4; i++) {
      k.slab(0, H + i * 0.42, -0.25, w * (1 - i * 0.24), 0.44, 0.5, { c, noShadow: true });
      k.slab(0, H + 0.4 + i * 0.42, -0.25, w * (1 - i * 0.24) + 0.04, 0.07, 0.58, { c: trim, noShadow: true });
    }
    k.cyl(0, H + 0.75, 0.0, 0.26, 0.26, 0.05, { rx: PI / 2, ...glass, seg: 18, noShadow: true });
    k.gable(0, H + 0.08, -d / 2 - 0.25, w * 0.94, d - 0.3, 1.5, c, o.rc ?? '#b9654a');
  } else {
    k.hip(0, H + 0.1, -d / 2, w / 2 + 0.2, d / 2 + 0.25, w * 0.26, 1.5, o.rc ?? '#d9785a');
    k.in(mat(0, H + 0.32, -0.62), () => {
      k.slab(0, 0, 0, 0.8, 0.7, 1.0, { c: trim, noShadow: true });
      k.box(0, 0.36, 0.5, 0.5, 0.5, 0.05, { ...glass, noShadow: true });
      k.gable(0, 0.7, 0, 0.86, 1.1, 0.4, trim, o.rc ?? '#d9785a', 2);
    });
  }
  if (o.chim) {
    k.slab(w * 0.28, H + 0.3, -d * 0.4, 0.4, 1.4, 0.4, { c: '#d99a7a', noShadow: true });
    k.slab(w * 0.28, H + 1.68, -d * 0.4, 0.5, 0.1, 0.5, { c: trim, noShadow: true });
  }
  for (let i = 0; i < Math.ceil(w / 0.9); i++) k.shade(((i + 0.5) / Math.ceil(w / 0.9)) * w - w / 2, 0.05, 0.55, 0.5);
}

function square(k) {
  const X = LEVEL.streams[0].x,
    ZF = -6.45,
    RED = ['#e8604f', '#fff4e2'],
    TEAL = ['#2f9a9a', '#fff4e2'],
    YEL = ['#f2b33d', '#fff6e2'],
    BLU = ['#4f86d0', '#f6f4ea'],
    PNK = ['#f08aa6', '#fff4ee'],
    GRN = ['#5fa866', '#fff6e2'];
  // ---- back row, open where the tram comes through
  const back = [
    [-12.6, 3.5, { c: '#f7c46c', awn: BLU, pic: 'fish', fl: 2, shut: '#4f86b0', top: 'roof' }],
    [-9.15, 3.3, { c: '#f3a08a', awn: YEL, pic: 'leaf', fl: 1, shut: '#4e8f86', top: 'step', door: -1 }],
    [-5.75, 3.4, { c: '#9fd0dc', awn: RED, pic: 'cup', fl: 2, shut: '#3f7390', top: 'roof', rc: '#c9604e', chim: 1 }],
    [
      -2.35,
      3.3,
      {
        c: '#f8e3b6',
        awn: TEAL,
        pic: 'bath',
        fl: 1,
        shut: '#d9785a',
        top: 'gable',
        rc: '#4a8f96',
        dc: '#2f7f86',
        pc: '#2f7f86',
      },
    ],
    [3.75, 3.4, { c: '#f4b3c0', awn: GRN, pic: 'bow', fl: 1, shut: '#7a68a8', top: 'step', door: -1, dc: '#6a5aa0' }],
    [7.2, 3.4, { c: '#b5d9a6', awn: PNK, pic: 'moon', fl: 2, shut: '#4e8f76', top: 'roof', rc: '#7a6aa8' }],
    [10.65, 3.4, { c: '#f7c98a', awn: BLU, pic: 'paw', fl: 1, shut: '#c4573f', top: 'gable', rc: '#d9694f', chim: 1 }],
    [13.6, 2.6, { c: '#c3bfe8', awn: YEL, fl: 2, top: 'roof' }],
  ];
  back.forEach(([x, w, o], i) => k.in(mat(x, 0, ZF), () => shop(k, { w, f: i, ...o })));
  // ---- the sides: station (in) and pension (home), and a house either side of each
  const L0 = [
      [-3.9, 4.2, { c: '#f2a7a0', awn: TEAL, pic: 'cup', fl: 1, top: 'roof' }],
      [-0.55, 2.6, { c: '#f9deb0', awn: PNK, fl: 2, top: 'step' }],
    ],
    R0 = [
      [-3.6, 4.2, { c: '#a9d6cf', awn: YEL, pic: 'fish', fl: 1, top: 'roof', rc: '#d9785a' }],
      [0.0, 2.8, { c: '#f6bf9a', awn: BLU, fl: 2, top: 'step' }],
    ];
  for (const [z, w, o] of L0) k.in(mat(-10.55, 0, z, 0, PI / 2), () => shop(k, { w, side: true, ...o }));
  for (const [z, w, o] of R0) k.in(mat(10.75, 0, z, 0, -PI / 2), () => shop(k, { w, side: true, ...o }));
  k.in(mat(-9.72, 0, 2.5, 0, PI / 2), () => {
    doorway(k, {
      w: 3.1,
      h: 2.35,
      d: 2.6,
      c: '#fff1da',
      c2: '#f3d3ae',
      tile: '#5b9cc6',
      trim: '#2f6f8f',
      lift: '#7fb8d0',
      lan: '#ffd9a0',
    });
    k.slab(0, 2.35, -1.4, 3.4, 0.14, 3.1, { c: '#e8604f', r: 0.05, noShadow: true });
    k.slab(0, 2.49, -0.5, 1.5, 0.72, 0.3, { c: '#fff1da', r: 0.1, noShadow: true });
    clock(k, 0, 2.86, -0.32, 0.3);
    k.awning(0, 2.26, 0.02, 2.9, 0.62, 0.22, BLU);
  });
  k.in(mat(10.55, 0, 2.9, 0, -PI / 2), () => {
    doorway(k, {
      w: 2.8,
      h: 2.3,
      d: 2.3,
      c: '#f8c9b8',
      c2: '#efa690',
      tile: '#e8b45c',
      trim: '#8a4a52',
      noren: '#4f86d0',
      pic: 'moon',
      lan: '#fff0d2',
    });
    k.hip(0, 2.32, -1.2, 1.65, 1.45, 0.7, 0.95, '#4a9aa2', 5);
  });
  // ---- clock tower and the street the tram comes from
  k.in(mat(-4.6, 0, -15), () => {
    k.slab(0, 0, 0, 3, 9.4, 3, { c: '#fbe3bd', c2: '#f0b78e', r: 0.08, noShadow: true });
    for (const y of [6.4, 9.3]) k.slab(0, y, 0, 3.4, 0.22, 3.4, { c: '#fff6e8', noShadow: true });
    clock(k, 0, 7.9, 1.55, 1.05);
    for (const x of [-0.7, 0.7]) k.box(x, 4.8, 1.52, 0.5, 1.3, 0.08, { c: '#ffe2ae', emis: 0.8, noShadow: true });
    k.hip(0, 9.5, 0, 1.95, 1.95, 0.001, 3.4, '#3f9ba0', 10);
    k.cyl(0, 12.8, 0, 0.04, 0.06, 1.1, { c: GOLD, seg: 6, noShadow: true });
    k.ball(0, 13.95, 0, 0.18, { c: GOLD, lo: true, noShadow: true });
  });
  {
    const r = rng(61),
      C = ['#f3a08a', '#f7c98a', '#9fd0dc', '#f4b3c0', '#b5d9a6', '#c3bfe8', '#f8e3b6'];
    for (let i = 0; i < 7; i++)
      for (const s of [-1, 1]) {
        const w = 3.4,
          z = -12.5 - i * w,
          h = 4.6 + r() * 3.4;
        if (s < 0 && i === 0) continue;
        const x = X + s * (1.75 + 2.1),
          c = C[(i * 2 + (s > 0 ? 3 : 0)) % 7];
        k.tower(x, 0, z, 4.2, h, w - 0.06, c, { cs: 0.95, ch: 1.3, r: 0.06, seed: 0.61 + r() * 0.1 });
        k.hip(x, h, z, 2.3, w / 2 + 0.1, 0.9, 1.4, i % 2 ? '#d9785a' : '#5a93a4', 5);
        k.in(mat(x - s * 2.1, 0, z, 0, (-s * PI) / 2), () => {
          k.awning(0, 2.1, 0.02, w - 0.5, 0.6, 0.3, [RED, TEAL, YEL, BLU, PNK][i % 5], { sw: 0.42 });
          k.box(0, 0.9, 0.02, w - 0.8, 1.5, 0.06, { c: '#ffe2ae', emis: 0.7, noShadow: true });
        });
      }
    for (let i = 0; i < 5; i++)
      k.bun([X - 1.7, 4.4, -10.5 - i * 4.6], [X + 1.7, 4.4, -10.5 - i * 4.6], 0.35, 9, [
        '#ff8f7e',
        '#ffd36b',
        '#8fd6cd',
        '#ffb7cf',
        '#fff6e6',
        '#b79bf0',
      ]);
    for (let i = 0; i < 16; i++) {
      const x = (i < 8 ? -1 : 1) * (9 + (i % 8) * 4.4) + X,
        z = -14 - r() * 9,
        h = 5 + r() * 4;
      k.tower(x, 0, z, 4.2, h, 4.2, C[i % 7], { cs: 1, ch: 1.4, r: 0.08, seed: 0.61 + r() * 0.1 });
      k.hip(x, h, z, 2.35, 2.35, 0.6, 1.8, ['#d9785a', '#c9604e', '#5a93a4'][i % 3], 5);
    }
  }
  apron(k, '#c4b3a2');
  skyline(k, {
    n: 26,
    near: 46,
    far: 130,
    x: 130,
    y0: -1,
    h0: 9,
    h1: 25,
    cols: ['#c9d8ea', '#e9d6d6', '#d3e2d6', '#dcd3ea', '#f0e3cb'],
    seed: 31,
    gap: X,
  });
  for (const [x, z, s] of [
    [-18, -40, 9],
    [16, -44, 11],
    [34, -38, 8],
    [-40, -46, 12],
  ])
    k.ball(x, -1, z, s, { c: '#8fc08a', c2: '#6fa57c', sy: 0.55, noShadow: true });
  // ---- track: rails right through, a low hedge and rail on both sides, open at the crossings
  for (const s of [-1, 1]) {
    k.box(X + s * 0.46, -0.03, -26, 0.075, 0.07, 70, { c: '#c9ced8', c2: '#8d93a3', r: 0.01, jitter: 0 });
    k.box(X + s * 0.39, -0.042, -26, 0.05, 0.05, 70, { c: '#3a3640', r: 0.01, jitter: 0, noShadow: true });
  }
  {
    const br = LEVEL.streams[0].bridges,
      cuts = [-5.2, ...br.flatMap(b => [b.z - b.half - 0.12, b.z + b.half + 0.12]), 7.2];
    for (let i = 0; i < cuts.length; i += 2) {
      const a = cuts[i],
        b = cuts[i + 1];
      for (const s of [-1, 1]) {
        const x = X + s * 1.0;
        k.slab(x, 0, (a + b) / 2, 0.26, 0.16, b - a, { c: '#efe2cc', r: 0.03 });
        k.hedge(x - 0.1, x + 0.1, a + 0.06, b - 0.06, 0.36);
        for (const z of [a, b]) {
          k.cyl(x, 0, z, 0.055, 0.065, 0.5, { c: '#e8604f', seg: 10 });
          k.cyl(x, 0.28, z, 0.062, 0.062, 0.1, { c: '#fff4e2', seg: 10 });
          k.ball(x, 0.54, z, 0.075, { c: '#ffe2ac', emis: 1.1, jitter: 0, lo: true });
        }
      }
    }
  }
  // ---- street furniture
  for (const [x, z] of [
    [-1.45, -5.95],
    [2.55, -5.95],
  ])
    lampPost(k, x, 0, z, 2.5, '#2f5d6b', { arm: 0.42 });
  for (const s of [-1, 1]) lampPost(k, s * 9.95, 0, s < 0 ? 4.55 : 5.0, 1.75, '#2f5d6b');
  for (const [x, z, s, o] of [
    [-9.95, -5.75, 1.15, { c: '#c0e078', c2: '#5c9c4c' }],
    [9.95, -5.75, 1.15, { c: '#ffdbe6', c2: '#f290b2', cell: CELL.blossom }],
  ]) {
    k.tree(x, 0.25, z, s, o);
    k.slab(x, 0, z, 0.8, 0.42, 0.8, { c: '#efe2cc', c2: '#dcbf9c', r: 0.06 });
    k.shade(x, z, 0.7, 0.5);
  }
  for (const [x, w, c, f] of [
    [-7.3, 2, '#5b9cc6', 1],
    [7.0, 2, '#e8b45c', 0],
  ])
    k.planter(x, -5.8, w, 0.4, 0.32, c, { s: 0.23, fl: [HY[f], HY[2], null] });
  for (const [x, w, c, f] of [
    [-8.2, 2.2, '#e8b45c', 1],
    [-4.6, 2.2, '#5b9cc6', 3],
    [4.6, 2.4, '#e8705c', 0],
    [8.2, 2.2, '#e8b45c', 5],
  ])
    k.planter(x, 6.1, w, 0.38, 0.26, c, { s: 0.21, fl: [HY[f], null, HY[2]] });
  for (const x of [-9.8, -6.4, -2.7, 2.6, 6.4, 9.8]) {
    k.cyl(x, 0, 6.1, 0.07, 0.09, 0.42, { c: '#2f5d6b', seg: 10 });
    k.ball(x, 0.46, 6.1, 0.09, { c: GOLD, lo: true });
    k.shade(x, 6.1, 0.12, 0.4);
  }
  // cafe corner: tables with parasols beside the back row, off the walkway
  for (const [x, z, a, b] of [
    [-11.9, -4.9, '#ff8a72', '#fff4e2'],
    [12.2, -5.2, '#4fb3b0', '#fff4e2'],
  ]) {
    const n = 10;
    for (let i = 0; i < n; i++) {
      const A = (i / n) * 6.283,
        C = ((i + 1) / n) * 6.283;
      k.cloth(
        [
          x,
          2.3,
          z,
          x + Math.cos(A) * 1.05,
          1.92,
          z + Math.sin(A) * 1.05,
          x + Math.cos(C) * 1.05,
          1.92,
          z + Math.sin(C) * 1.05,
        ],
        [0, 2, 1],
        i % 2 ? a : b,
      );
    }
    k.cyl(x, 0, z, 0.03, 0.03, 2.3, { c: '#fff4e2', seg: 6 });
    k.cyl(x, 0.62, z, 0.42, 0.42, 0.05, { c: '#fff6e8', seg: 18 });
  }
  for (const [x, z, s] of LEVEL.lamps) {
    lampPost(k, x, 0, z, 0.72 * s, '#2f5d6b');
  }
  const cs = ['#ff8f7e', '#ffd36b', '#8fd6cd', '#ffb7cf', '#fff6e6', '#b79bf0'];
  k.bun([-10.2, 3.3, -6.3], [-1.45, 2.9, -5.9], 0.55, 26, cs);
  k.bun([2.55, 2.9, -5.9], [10.3, 3.3, -6.3], 0.5, 24, cs);
  k.bulbs([-10.4, 2.7, 1.0], [-10.2, 2.9, -5.6], 0.3, 9);
  k.bulbs([10.6, 2.7, 1.5], [10.3, 2.9, -5.6], 0.3, 9);
}
const clock = (k, x, y, z, s) => {
  k.cyl(x, y, z - 0.05, s, s, 0.1, { rx: PI / 2, c: '#fffaf0', emis: 0.55, seg: 32, jitter: 0, noShadow: true });
  k.add(new THREE.TorusGeometry(s, s * 0.1, 8, 32), mat(x, y, z + 0.05), { c: '#2f6f8f', noShadow: true });
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    k.box(x + Math.sin(a) * s * 0.8, y + Math.cos(a) * s * 0.8, z + 0.06, s * 0.05, s * (i % 3 ? 0.08 : 0.16), 0.02, {
      rz: -a,
      c: '#5a4a52',
      noShadow: true,
    });
  }
  for (const [a, l] of [
    [-1.05, 0.5],
    [0.35, 0.72],
  ])
    k.box(x + Math.sin(a) * s * l * 0.45, y + Math.cos(a) * s * l * 0.45, z + 0.08, s * 0.07, s * l, 0.02, {
      rz: -a,
      c: '#c4573f',
      noShadow: true,
    });
};

// the ground beyond the painted floor
const apron = (k, c) => {
  for (const [x, z, w, d] of [
    [0, -113.8, 300, 200],
    [0, 27.9, 300, 40],
    [-84.3, -3, 140, 22],
    [84.3, -3, 140, 22],
  ])
    k.box(x, -0.12, z, w, 0.16, d, { c, noShadow: true });
};
const NC = { pink: '#ff4fa0', cyan: '#2fe0f0', gold: '#ffb22e', violet: '#a46bff', green: '#45f0a0', red: '#ff5a48' };
// a narrow house of the alley: warm paper windows, door curtain, tiled eave, signs
function den(k, o) {
  const { w, h = 5, c, noren = '#e8506e', pic = 'paw', eave = '#3a4a86', neon = 'pink', d = 3, side } = o,
    wood = { ...WOOD, c: '#7a4a48', c2: '#4e2f3a', noShadow: side },
    warm = { c: '#ffd596', c2: '#ff9f58', emis: 1.05, jitter: 0.04, r: 0.02 };
  k.slab(0, 0, -d / 2, w - 0.04, h, d, { c, c2: o.c2 ?? c, r: 0.05, noShadow: side });
  k.slab(0, 0, 0.03, w - 0.06, 0.4, 0.12, { kind: KIND.tile, c: o.tile ?? '#4a5aa8', jitter: 0 });
  const dw = 0.98,
    dx = (o.door ?? 1) * (w / 2 - 0.68),
    ww = w - dw - 0.62,
    wx = -(o.door ?? 1) * (w / 2 - 0.22 - ww / 2);
  k.box(dx, 0.95, 0.04, dw, 1.86, 0.06, warm);
  k.noren(dx, 1.84, 0.16, dw + 0.1, 0.66, noren, o.np, { pc: '#fff3e0', n: 2 });
  k.box(wx, 1.14, 0.04, ww, 1.36, 0.06, warm);
  const m = Math.max(2, Math.round(ww / 0.26));
  for (let i = 0; i <= m; i++) k.box(wx - ww / 2 + (i * ww) / m, 1.14, 0.09, 0.04, 1.4, 0.04, wood);
  for (const y of [0.46, 0.92, 1.38, 1.83]) k.box(wx, y, 0.09, ww + 0.06, 0.045, 0.04, wood);
  for (const x of [-w / 2 + 0.08, w / 2 - 0.08, dx - (o.door ?? 1) * (dw / 2 + 0.07)])
    k.box(x, 1.1, 0.06, 0.13, 2.2, 0.14, wood);
  k.roof(0, 2.12, 0.18, {
    hw: w / 2 + 0.1,
    hd: 0.72,
    rw: w / 2 - 0.12,
    h: 0.42,
    lift: 0.07,
    tile: 0.26,
    th: 0.05,
    rows: 5,
    cheap: true,
    c: eave,
    c2: '#22295a',
  });
  const n = Math.max(1, Math.round((w - 0.3) / 1.0));
  for (let f = 0; f < Math.floor((h - 2.9) / 1.55); f++)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * (w - 0.3) - (w - 0.3) / 2,
        y = 3.5 + f * 1.55,
        on = k.r();
      k.box(x, y, 0.02, 0.72, 0.86, 0.08, { ...wood, noShadow: true });
      k.box(
        x,
        y,
        0.055,
        0.6,
        0.74,
        0.05,
        on < 0.72
          ? {
              ...warm,
              c: on < 0.2 ? '#ff9fc4' : on < 0.36 ? '#8fe0f0' : '#ffd596',
              c2: undefined,
              emis: 0.85,
              noShadow: true,
            }
          : { c: '#4a4f8e', noShadow: true },
      );
      k.box(x, y, 0.085, 0.03, 0.74, 0.03, { ...wood, noShadow: true });
      k.box(x, y, 0.085, 0.6, 0.03, 0.03, { ...wood, noShadow: true });
      if ((i + f) % 3 === 1) {
        k.box(x, y - 0.52, 0.3, 0.86, 0.05, 0.5, { c: '#4b4478', noShadow: true });
        for (const q of [-0.4, -0.2, 0, 0.2, 0.4])
          k.box(x + q, y - 0.34, 0.53, 0.025, 0.34, 0.025, { c: '#8f86c0', noShadow: true });
        k.box(x, y - 0.16, 0.53, 0.86, 0.035, 0.035, { c: '#8f86c0', noShadow: true });
      }
    }
  k.box(0, h + 0.05, -d / 2, w + 0.06, 0.14, d + 0.1, { c: '#3a3566', noShadow: true });
  k.frame(0, h - 0.12, 0.06, w / 2 - 0.08, 0.001, 0.02, NC[neon]);
  if (o.sign)
    k.sign(o.sx ?? -dx * 0.75, 2.98, 0.62, o.ss ?? 0.3, pic, NC[neon], { rim: NC[o.rim ?? 'gold'], power: 1.0 });
  if (o.tall)
    k.sign(o.tx ?? dx, 3.75, 0.3, 0.3, o.tall, NC[o.tc ?? 'cyan'], {
      tall: true,
      second: pic,
      rim: NC[o.rim ?? 'gold'],
      both: false,
    });
  for (const s of [-1, 1]) k.lantern(dx + s * 0.62, 1.98, 0.55, 0.28, 0, o.lan ?? '#ff8a66');
  for (let i = 0; i < Math.ceil(w / 0.9); i++) k.shade(((i + 0.5) / Math.ceil(w / 0.9)) * w - w / 2, 0.05, 0.55, 0.5);
  {
    const q = k.at(wx, 0, 0.5);
    k.neon.push([q[0], q[2], '#ffb066', 0.75, ww * 0.4, 1.7]);
    k.lamp(wx, 1, 0.6, 0.9);
  }
}
function neon(k) {
  const X = LEVEL.streams[0].x,
    ZF = -6.35,
    V = ['#6a5aa0', '#7a4f8e', '#4f6aa6', '#8a4f7c', '#5a5fae'];
  const back = [
    [-12.6, 3.1, { c: V[0], pic: 'fish', neon: 'cyan', sign: 1, h: 5.2 }],
    [-9.55, 2.9, { c: V[3], pic: 'bow', neon: 'pink', sign: 1, noren: '#4f7fe0', h: 6.6, door: -1, tall: 'moon' }],
    [-6.6, 2.9, { c: V[2], pic: 'bowl', neon: 'gold', rim: 'red', sign: 1, noren: '#e8506e', h: 5.0 }],
    [
      -3.6,
      2.9,
      {
        c: V[1],
        pic: 'cup',
        neon: 'green',
        rim: 'cyan',
        sign: 1,
        noren: '#f0a03c',
        h: 6.4,
        door: -1,
        tall: 'fish',
        tc: 'pink',
      },
    ],
    [
      9.0,
      3.0,
      { c: V[2], pic: 'moon', neon: 'violet', rim: 'cyan', sign: 1, noren: '#38a7a4', h: 6.4, tall: 'bow', tc: 'pink' },
    ],
    [12.0, 2.9, { c: V[3], pic: 'fish', neon: 'gold', sign: 1, h: 5.0, door: -1 }],
  ];
  back.forEach(([x, w, o]) => k.in(mat(x, 0, ZF), () => den(k, { w, ...o })));
  // ---- the bathhouse itself: wide, two eaves, a great steaming sign
  k.in(mat(LEVEL.house, 0, ZF), () => {
    const w = 5.6,
      wood = { ...WOOD, c: '#a8543f', c2: '#6e3436' },
      warm = { c: '#ffd596', c2: '#ff9f58', emis: 1.1, jitter: 0, r: 0.02 };
    k.slab(0, 0, -1.7, w, 4.4, 3.4, { c: '#e0a4ae', c2: '#a86a92', r: 0.06 });
    k.slab(0, 0, 0.02, w, 0.42, 0.12, { kind: KIND.tile, c: '#38a7b0', jitter: 0 });
    k.box(0, 1.0, 0.03, 1.9, 1.95, 0.08, warm);
    k.noren(0, 1.95, 0.2, 2.0, 0.8, '#d9405e', 'bath');
    for (const s of [-1, 1]) {
      const x = s * 1.85;
      k.cyl(x, 1.2, 0.0, 0.56, 0.56, 0.07, { rx: PI / 2, c: '#ffe0a8', emis: 1.1, seg: 26 });
      k.add(new THREE.TorusGeometry(0.57, 0.055, 8, 30), mat(x, 1.2, 0.08), wood);
      for (const q of [-0.25, 0, 0.25]) {
        const l = Math.sqrt(0.3 - q * q) * 2;
        k.box(x + q, 1.2, 0.09, 0.03, l, 0.03, wood);
        k.box(x, 1.2 + q, 0.09, l, 0.03, 0.03, wood);
      }
      k.box(s * 1.05, 1.1, 0.08, 0.15, 2.2, 0.16, wood);
      k.box(s * 2.7, 1.1, 0.08, 0.15, 2.2, 0.16, wood);
    }
    k.roof(0, 2.2, 0.1, {
      hw: 3.15,
      hd: 0.95,
      rw: 2.5,
      h: 0.6,
      lift: 0.25,
      tile: 0.27,
      cheap: true,
      c: '#2f8f98',
      c2: '#1f4f72',
    });
    for (const s of [-1.7, 1.7]) {
      k.box(s, 3.45, 0.03, 1.4, 0.8, 0.07, warm);
      for (const q of [-0.35, 0, 0.35]) k.box(s + q, 3.45, 0.08, 0.035, 0.8, 0.03, wood);
    }
    k.roof(0, 4.4, -1.6, {
      hw: 3.4,
      hd: 2.4,
      rw: 1.8,
      h: 1.6,
      lift: 0.4,
      tile: 0.3,
      cheap: true,
      c: '#2f8f98',
      c2: '#1f4f72',
    });
    k.sign(0, 3.6, 0.7, 0.52, 'bath', NC.pink, { rim: NC.gold, power: 1.3, len: 3.4 });
    for (const x of [-2.6, -1.25, 1.25, 2.6]) k.lantern(x, 2.12, 1.0, 0.36, 0, '#ff7a5c');
    k.shade(0, 0.1, 2.4, 0.5);
    k.lamp(0, 0.9, 0.8, 1.5);
    k.neon.push([4.6, ZF + 0.6, '#ffa860', 1.0, 1.5, 2.2]);
  });
  k.lamp(LEVEL.house, 0.9, -5.5, 1.0);
  // ---- sides, with the way in and the way home
  for (const [z, w, o] of [
    [-4.0, 2.9, { c: V[4], pic: 'cup', neon: 'pink', h: 4.6, tall: 'cup', tc: 'pink', tx: 1.0 }],
    [-1.0, 2.9, { c: V[1], noren: '#38a7a4', neon: 'cyan', h: 5.4, tall: 'paw', tc: 'gold', tx: -1.0, rim: 'cyan' }],
  ])
    k.in(mat(-10.5, 0, z, 0, PI / 2), () => den(k, { w, side: true, ...o }));
  for (const [z, w, o] of [
    [-3.6, 2.9, { c: V[0], noren: '#f0a03c', neon: 'green', h: 5.2, tall: 'leaf', tc: 'green', tx: -1.0 }],
    [-0.5, 2.9, { c: V[3], neon: 'violet', h: 4.6, tall: 'moon', tc: 'violet', tx: 1.0, rim: 'pink' }],
  ])
    k.in(mat(10.75, 0, z, 0, -PI / 2), () => den(k, { w, side: true, ...o }));
  k.in(mat(-9.72, 0, 2.5, 0, PI / 2), () => {
    doorway(k, {
      w: 2.8,
      h: 2.25,
      d: 2.6,
      c: '#7a5a9c',
      tile: '#4a5aa8',
      trim: '#a8543f',
      noren: '#e8506e',
      pic: 'paw',
      lan: '#ff7a5c',
    });
    k.roof(0, 2.2, -1.1, {
      hw: 1.75,
      hd: 1.75,
      rw: 1.0,
      h: 0.85,
      lift: 0.22,
      tile: 0.27,
      rows: 7,
      cheap: true,
      c: '#2f8f98',
      c2: '#1f4f72',
    });
    k.frame(0, 0.95, -0.03, 0.92, 1.0, 0.02, NC.gold);
    k.neon.push([-9.3, 2.0, NC.gold, 0.7, 0.9, 1.4]);
  });
  k.in(mat(10.55, 0, 2.9, 0, -PI / 2), () => {
    doorway(k, {
      w: 2.7,
      h: 2.25,
      d: 2.3,
      c: '#4f6aa6',
      tile: '#8a4f7c',
      trim: '#5a4a8c',
      noren: '#4f7fe0',
      pic: 'moon',
      lan: '#8fd6ff',
    });
    k.roof(0, 2.2, -1.0, {
      hw: 1.7,
      hd: 1.6,
      rw: 1.0,
      h: 0.8,
      lift: 0.2,
      tile: 0.27,
      rows: 7,
      cheap: true,
      c: '#7a4f9c',
      c2: '#3a2a66',
    });
    k.frame(0, 0.95, -0.03, 0.92, 1.0, 0.02, NC.cyan);
    k.neon.push([9.9, 2.4, NC.cyan, 0.7, 0.9, 1.4]);
  });
  // ---- canal: stone lip, a round bridge behind, lamps along the water
  for (const s of [-1, 1]) {
    const b = LEVEL.streams[0].bridges[0];
    for (const [a, c] of [
      [-14, b.z - b.half],
      [b.z + b.half, 7.6],
    ])
      k.slab(X + s * 0.64, -0.45, (a + c) / 2, 0.17, 0.52, c - a, { c: '#a99cc8', c2: '#5f568e', r: 0.03 });
    k.box(X + s * 0.57, -0.02, -3.6, 0.03, 0.035, 10.8, { kind: KIND.neon, c: NC.cyan, jitter: 0, noShadow: true });
    k.box(X + s * 0.57, -0.02, 5.8, 0.03, 0.035, 3.4, { kind: KIND.neon, c: NC.cyan, jitter: 0, noShadow: true });
  }
  k.neon.push([X, -5.4, NC.cyan, 0.35, 0.7, 9]);
  {
    const n = 11,
      Z = -7.4;
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1)) * PI;
      k.box(X + Math.cos(a) * 1.3, Math.sin(a) * 0.85, Z, 0.42, 0.3, 1.1, {
        c: '#b59ac0',
        c2: '#7a6a9c',
        rz: a + PI / 2,
        noShadow: true,
      });
    }
    for (const s of [-1, 1])
      k.tube(
        [
          [X - 1.7, 0.75, Z + s * 0.5],
          [X - 0.7, 1.55, Z + s * 0.5],
          [X, 1.72, Z + s * 0.5],
          [X + 0.7, 1.55, Z + s * 0.5],
          [X + 1.7, 0.75, Z + s * 0.5],
        ],
        0.05,
        0.05,
        { c: '#e8506e', seg: 6, steps: 14 },
      );
    for (const x of [-1, 0, 1]) k.lantern(X + x * 0.75, 1.42 - Math.abs(x) * 0.22, Z + 0.62, 0.3, 0, '#ff8a66');
  }
  bridge(k, LEVEL.streams[0], LEVEL.streams[0].bridges[0], {
    wood: ['#a8604c', '#bd7258', '#b06850'],
    beam: '#c23f52',
    rail: '#ff7a70',
    strip: NC.gold,
  });
  for (const [x, z, s] of LEVEL.lamps) {
    k.slab(x, 0, z, 0.3 * s, 0.1, 0.3 * s, { c: '#4e2f3a' });
    k.slab(x, 0.09, z, 0.24 * s, 0.5 * s, 0.24 * s, { c: '#ffd9a0', c2: '#ffb066', emis: 1.2, jitter: 0, r: 0.03 });
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        k.slab(x + a * 0.12 * s, 0.08, z + b * 0.12 * s, 0.035, 0.56 * s, 0.035, { c: '#6e3436' });
    k.slab(x, 0.09 + 0.52 * s, z, 0.34 * s, 0.06, 0.34 * s, { c: '#6e3436' });
    k.shade(x, z, 0.22, 0.5);
    k.lamp(x, 0.4, z, 0.8, true);
  }
  // ---- drinks machine, crates, pots, puddly front edge
  for (const [x, z, c, n] of [
    [1.05, -6.0, '#e8506e', NC.cyan],
    [-11.4, -5.6, '#38a7b0', NC.pink],
  ]) {
    k.slab(x, 0, z, 0.92, 1.75, 0.6, { c, r: 0.07 });
    k.box(x, 1.18, z + 0.3, 0.76, 0.86, 0.04, { c: '#fff4e0', emis: 0.8, jitter: 0 });
    for (let i = 0; i < 12; i++)
      k.cyl(x - 0.28 + (i % 4) * 0.187, 0.82 + ((i / 4) | 0) * 0.27, z + 0.34, 0.055, 0.055, 0.17, {
        c: ['#ff6f91', '#ffd36b', '#6fd6e0', '#9be07a', '#b79bf0'][(i * 2 + ((i / 4) | 0)) % 5],
        seg: 8,
        noShadow: true,
      });
    k.box(x, 0.4, z + 0.31, 0.5, 0.2, 0.04, { c: '#2c2350' });
    k.frame(x, 0.92, z + 0.32, 0.43, 0.84, 0.014, n);
    k.shade(x, z + 0.1, 0.6, 0.5);
    k.glow(x, 1.1, z + 0.5, 2.2, n);
    k.neon.push([x, z + 0.5, n, 0.8, 0.5, 1.8]);
  }
  for (const [x, w, c, f] of [
    [-8.0, 2.0, '#5a4a9c', 4],
    [-4.6, 2.0, '#38809c', 0],
    [-2.2, 1.0, '#9c4a7c', 1],
    [6.6, 2.2, '#5a4a9c', 1],
    [9.2, 1.4, '#38809c', 4],
  ])
    k.planter(x, 6.05, w, 0.36, 0.26, c, { s: 0.2, fl: [HY[f], null] });
  for (const [x, z, s, c, f] of [
    [-9.95, -5.55, 1.15, '#38809c', 4],
    [9.95, -5.5, 1.2, '#9c4a7c', 1],
    [7.55, -5.75, 0.9, '#5a4a9c', 0],
    [1.75, -5.75, 0.8, '#d9684f', 2],
    [-9.95, 4.7, 1, '#9c4a7c', 0],
    [10.0, 5.0, 1, '#38809c', 3],
    [-2.0, -5.85, 0.8, '#5a4a9c', 1],
  ])
    k.pot(x, 0, z, s, c, { fl: HY[f] });
  // ---- lanterns and cables across the back
  const st = (a, b, sag, n, c) => {
      const P = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)];
      k.tube([0, 0.25, 0.5, 0.75, 1].map(P), 0.012, 0.012, { c: '#2c2350', seg: 3, steps: 10, noShadow: true });
      for (let i = 0; i < n; i++) {
        const p = P((i + 0.5) / n);
        k.lantern(p[0], p[1] - 0.02, p[2], 0.27, 0, c[i % c.length]);
        k.lamp(p[0], p[1] - 0.5, p[2], 0.35);
      }
    },
    LC = ['#ff8a66', '#ffd9a0', '#ff9fc4'];
  st([-10.3, 3.0, -5.5], [-2.2, 2.9, -5.75], 0.35, 8, LC);
  st([-2.2, 2.9, -5.75], [1.9, 2.9, -5.75], 0.3, 4, LC);
  st([7.4, 3.0, -5.7], [10.5, 3.0, -4.6], 0.2, 3, LC);
  st([-10.3, 2.6, 0.5], [-10.3, 3.0, -5.5], 0.25, 5, LC);
  st([10.6, 2.6, 1.4], [10.5, 3.0, -4.6], 0.25, 5, LC);
  for (let i = 0; i < 7; i++)
    k.tube(
      [
        [-14, 6.4 + i * 0.22, -6.8 - i * 0.5],
        [-3, 5.2 + i * 0.28, -7 - i * 0.3],
        [7, 5.9 + i * 0.2, -7 - i * 0.4],
        [15, 6.8 + i * 0.15, -6.8],
      ],
      0.016,
      0.016,
      { c: '#221a44', seg: 3, steps: 16, noShadow: true },
    );
  // ---- the town behind: more houses with lit windows, then towers with a coloured edge
  apron(k, '#4a4270');
  {
    const r = rng(9);
    for (let i = 0; i < 20; i++) {
      const s = i % 2 ? 1 : -1,
        x = X + s * (3.6 + (i >> 1) * 3.6 + r()),
        z = -12.6 - r() * 4 - (i % 3) * 3,
        h = 6.5 + r() * 6;
      k.tower(x, 0, z, 3.4, h, 3.4, V[i % 5], { cs: 0.85, ch: 1.25, r: 0.1 });
      if (i % 3 === 0)
        k.sign(
          x,
          h - 1.6,
          z + 2.0,
          0.55,
          ['paw', 'moon', 'bowl', 'fish', 'bow', 'cloud', 'bath'][(i / 3) | 0],
          Object.values(NC)[i % 6],
          { rim: NC.gold, power: 0 },
        );
      else k.frame(x, h - 0.2, z + 1.74, 1.6, 0.001, 0.03, Object.values(NC)[i % 6]);
    }
  }
  skyline(k, {
    n: 34,
    near: 30,
    far: 130,
    x: 130,
    y0: -1,
    h0: 10,
    h1: 34,
    cols: ['#5a4f9c', '#6f4a94', '#46609c', '#83508c', '#4d5a9e'],
    seed: 22,
    strip: Object.values(NC),
    gap: X,
  });
}
