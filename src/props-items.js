// Carryable items. Every item is ONE merged geometry + the shared material, so createItem is just `new Mesh`.
import * as THREE from 'three';
import { carriedPot } from './kettle.js';
import { SCENT, FLOWER } from './level.js';
import { WEARERS, across, scarf } from './scarf.js';
import {
  Builder,
  CELL,
  M,
  mul,
  TAU,
  rbox,
  ball,
  lathe,
  tube,
  warp,
  blob,
  petal,
  along,
  bow,
  getKit,
  smooth,
} from './props-kit.js';

// a flower head facing +y, radius r. lod 0 = tiny (crowns), 1 = beds, 2 = hero
export function blossom(b, type, r, m, lod = 1, o = {}) {
  const F = FLOWER[type],
    nu = [2, 3, 4][lod],
    nv = [3, 4, 6][lod];
  const O = { rough: 0.7, fuzz: 0.5, vary: 0.03, ...o };
  b.at(m, b => {
    if (type === 'daisy') {
      const n = [9, 12, 14][lod];
      const g = petal(r, r * (lod ? 0.42 : 0.56), { rise: 0.22, curl: -0.34, cup: 0.25, tip: 7, base: 0.4, nu: 2, nv });
      for (let k = 0; k < n; k++)
        b.add(g, along('#c9b6d8', '#fffaf2', 0.45), { m: M(0, r * 0.02 * (k % 2), 0, 0, (k / n) * TAU, 0), ...O });
      if (lod)
        for (let k = 0; k < n - 3; k++)
          b.add(g, along('#f0c98a', '#fffdf8', 0.4), {
            m: M(0, r * 0.08, 0, -0.18, (k / (n - 3)) * TAU + 0.2, 0, 0.72),
            ...O,
          });
      b.add(
        ball(r * 0.34, lod ? 12 : 8, lod ? 8 : 5),
        (x, y, z, u, v, c) => c.set('#ff9d1f').lerp(new THREE.Color('#ffdf4a'), smooth(0.0, r * 0.3, y)),
        { m: M(0, r * 0.07, 0, 0, 0, 0, [1, 0.62, 1]), rough: 0.9, emis: 0.12, vary: 0.16 },
      );
    } else if (type === 'peony') {
      const L = [
        [8, 1, 0.12, 0.3, 0.92],
        [7, 0.8, 0.34, 0.3, 0.92],
        [6, 0.59, 0.55, 0.3, 0.98],
        [5, 0.38, 0.75, 0.3, 1],
      ];
      L.forEach(([n, s, rise, curl, w], q) => {
        const g = petal(r * s, r * w, { rise, curl, cup: 0.5, tip: 9, base: 0.5, nu, nv, notch: 0.1 });
        const pale = ['#ffb3d0', '#ffa0c5', '#ff8ab8', '#ff78ac'][q];
        for (let k = 0; k < n; k++)
          b.add(g, along('#f0689f', pale, 0.6), { m: M(0, r * 0.055 * q, 0, 0, ((k + q * 0.5) / n) * TAU, 0), ...O });
      });
      b.add(ball(r * 0.15, lod ? 8 : 6, lod ? 6 : 4), '#ffd36b', {
        m: M(0, r * 0.3, 0, 0, 0, 0, [1, 0.7, 1]),
        emis: 0.1,
      });
    } else {
      const g = petal(r * 1.02, r * 1.25, {
        rise: 0.3,
        curl: 0.55,
        cup: 0.42,
        tip: 8,
        base: 0.6,
        nu: nu + 1,
        nv,
        ruffle: 0.035,
      });
      for (let k = 0; k < 5; k++)
        b.add(
          g,
          (x, y, z, u, v, c) =>
            c.set(v < 0.22 ? '#7a1f3a' : F.deep).lerp(new THREE.Color('#ff7a42'), smooth(0.15, 0.85, v)),
          { m: M(0, (k % 2) * r * 0.05, 0, 0, (k / 5) * TAU, 0), ...O },
        );
      b.add(ball(r * 0.22, lod ? 10 : 7, lod ? 7 : 5), ['#5b8a3c', '#cfe07a'], {
        m: M(0, r * 0.16, 0, 0, 0, 0, [1, 1.1, 1]),
      });
      const n = lod ? 11 : 7;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU;
        b.add(ball(r * 0.085, 5, 3), k % 2 ? '#ffd23f' : '#5a2140', {
          m: M(Math.cos(a) * r * 0.37, r * 0.25, Math.sin(a) * r * 0.37),
          emis: 0.1,
        });
      }
    }
  });
}
const LEAF = petal(1, 0.62, { rise: 0.15, curl: -0.25, tip: 2.2, base: 0.55, fold: 0.25, cup: 0.1, nu: 2, nv: 3 });
const LEAF_HI = petal(1, 0.62, { rise: 0.15, curl: -0.25, tip: 2.2, base: 0.55, fold: 0.25, cup: 0.1, nu: 4, nv: 8 });
export const leaf = (b, m, c0 = '#4d9a4a', c1 = '#9ed069', { hi = false, ...o } = {}) =>
  b.add(hi ? LEAF_HI : LEAF, along(c0, c1), { m, cell: CELL.leaf, rough: 0.6, fuzz: 0.4, ...o });
const MINT = petal(1, 0.66, {
  rise: 0.3,
  curl: -0.65,
  tip: 1.9,
  base: 0.45,
  fold: 0.22,
  cup: 0.05,
  nu: 4,
  nv: 8,
  serr: 0.09,
});
const MINT_LO = petal(1, 0.66, {
  rise: 0.3,
  curl: -0.65,
  tip: 1.9,
  base: 0.45,
  fold: 0.22,
  cup: 0.05,
  nu: 2,
  nv: 4,
  serr: 0.08,
});
export const mintLeaf = (b, m, tone = 0, lo = true, o = {}) =>
  b.add(lo ? MINT_LO : MINT, along(['#169a68', '#2bb37c', '#3cc78c'][tone], ['#58dba0', '#74ecb8', '#a6ffd8'][tone]), {
    m,
    cell: CELL.leaf,
    rough: 0.55,
    fuzz: 0.5,
    ...o,
  });
export function lavSpike(b, m, h, r, lo = true, o = {}) {
  const g = ball(1, lo ? 6 : 9, lo ? 4 : 6),
    n = lo ? 5 : 7;
  b.at(m, b => {
    b.add(
      tube(
        [
          [0, 0, 0],
          [0, h * 0.5, 0],
        ],
        r * 0.22,
        1,
        4,
      ),
      '#6fa45e',
      o,
    );
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1),
        q = r * (1 - 0.62 * t * t) * (k === 0 ? 0.78 : 1);
      b.add(
        g,
        (x, y, z, u, v, c) => c.set('#7a45d8').lerp(new THREE.Color('#cda6ff'), smooth(-0.6, 0.9, y) * 0.8 + t * 0.25),
        {
          m: M(0, h * (0.42 + t * 0.54), 0, 0, k * 1.1, 0, [q, h * 0.075, q]),
          rough: 0.8,
          fuzz: 0.6,
          vary: 0.12,
          ...o,
        },
      );
    }
  });
}
export function yuzuFruit(b, m, r, o = {}) {
  b.at(m, b => {
    b.add(blob(r, 0.035, 7, 2, 16, 12), ['#ffb01c', '#ffe04a'], {
      m: M(0, 0, 0, 0, 0, 0, [1, 0.92, 1]),
      cell: CELL.fizz,
      rough: 0.42,
      emis: 0.24,
      fuzz: 0.3,
      vary: 0.02,
      ...o,
    });
    b.add(ball(r * 0.13, 6, 5), '#5f9c3f', { m: M(0, r * 0.92, 0, 0, 0, 0, [1.3, 0.6, 1.3]) });
  });
}
function yuzuSlice(b, m, r) {
  b.at(m, b => {
    b.add(new THREE.CylinderGeometry(r, r, r * 0.22, 24, 1), '#ffb81f', { emis: 0.15, rough: 0.5 });
    b.add(new THREE.CircleGeometry(r * 0.9, 24).rotateX(-Math.PI / 2), '#fffbe0', {
      m: M(0, r * 0.115, 0),
      emis: 0.15,
    });
    const s = petal(r * 0.78, r * 0.5, { rise: 0, tip: 12, base: 1, cup: 0, nu: 2, nv: 4 });
    for (let k = 0; k < 8; k++)
      b.add(s, along('#ffe873', '#ffc21a'), { m: M(0, r * 0.13, 0, 0, (k / 8) * TAU, 0), emis: 0.25, rough: 0.3 });
  });
}

export function log(b, m) {
  b.at(m, b => {
    b.add(new THREE.CylinderGeometry(0.1, 0.105, 0.5, 14, 3).rotateZ(Math.PI / 2), ['#6e4027', '#a9683f'], {
      cell: CELL.wood,
      uv: 'long',
      rough: 0.95,
      fuzz: 0.5,
    });
    for (const s of [-1, 1])
      b.add(new THREE.CircleGeometry(0.092, 16).rotateY((s * Math.PI) / 2), '#f6d3a0', {
        m: M(s * 0.2505, 0, 0),
        cell: CELL.rings,
        rough: 0.85,
      });
    b.add(new THREE.CylinderGeometry(0.022, 0.03, 0.09, 8), '#8a5230', { m: M(0.09, 0.11, 0.02, 0.3, 0, 0) });
  });
}
const LILY = petal(1, 0.5, { rise: 0.1, curl: 0.5, cup: 0.5, tip: 3, base: 0.6 });
const BUILD = {
  'log:log'(b) {
    log(b, M(0, 0.11, 0));
    log(b, M(0.02, 0.29, 0.02, 0, 0.25, 0, 0.85));
  },
  'herb:lavender'(b) {
    // fanned bundle with a ribbon
    for (const [x, z, h, rz, rx] of [
      [0, -0.03, 0.66, 0, -0.05],
      [-0.03, 0, 0.6, 0.24, 0],
      [0.03, 0, 0.61, -0.24, 0],
      [-0.05, 0.03, 0.52, 0.47, 0.16],
      [0.05, 0.03, 0.52, -0.47, 0.16],
    ])
      lavSpike(b, M(x * 0.5, 0, z, rx, 0, rz), h, 0.062, false);
    for (const k of [-1, 1]) leaf(b, M(0, 0.1, 0.02, -0.75, k * 1.15, 0, 0.26), '#5f9a5c', '#a9cf8e', { hi: true });
    bow(b, M(0, 0.15, 0.06, 0.3, 0, 0), 0.15, '#ffe9f3', '#e9a6cf');
  },
  'herb:mint'(b) {
    // tall leafy stem: crossed pairs of toothed leaves, getting smaller and paler to the tip
    b.add(
      tube(
        [
          [0, 0, 0],
          [0.015, 0.25, 0],
          [0, 0.52, 0],
        ],
        0.022,
        5,
        6,
        false,
        0.6,
      ),
      '#2f9a63',
    );
    for (let q = 0; q < 4; q++)
      for (let k = 0; k < (q === 3 ? 3 : 4); k++)
        mintLeaf(
          b,
          M(
            0,
            0.11 + q * 0.13,
            0,
            [0.05, -0.1, -0.35, -0.95][q],
            q * 0.78 + (k / (q === 3 ? 3 : 4)) * TAU + 0.4,
            0,
            [0.33, 0.3, 0.24, 0.17][q],
          ),
          Math.min(2, q),
          false,
        );
  },
  'herb:yuzu'(b) {
    b.add(
      tube(
        [
          [-0.02, 0, 0.02],
          [0.02, 0.2, 0],
          [-0.03, 0.46, -0.02],
        ],
        0.024,
        6,
        6,
        false,
        0.6,
      ),
      '#8a5a34',
    );
    yuzuFruit(b, M(-0.14, 0.19, 0.05, 0, 0, 0.2), 0.155);
    yuzuFruit(b, M(0.16, 0.29, 0.03, 0, 0, -0.2), 0.135);
    for (const [y, a, s, p] of [
      [0.4, 1.3, 0.28, -0.1],
      [0.42, -1.4, 0.28, -0.1],
      [0.45, 0.1, 0.22, -0.5],
      [0.46, 3.1, 0.26, -0.4],
      [0.1, 1.9, 0.2, 0.1],
    ])
      leaf(b, M(0, y, 0, p, a, 0, s), '#2f8a45', '#7cc65a', { hi: true });
    blossomWhite(b, M(0.02, 0.47, 0.07, 0.4, 0, 0), 0.08);
  },
  'fizz:lavender': b => fizz(b, 'lavender'),
  'fizz:mint': b => fizz(b, 'mint'),
  'fizz:yuzu': b => fizz(b, 'yuzu'),
  'flower:peony': b => cut(b, 'peony', 0.245),
  'flower:daisy': b => cut(b, 'daisy', 0.265),
  'flower:poppy': b => cut(b, 'poppy', 0.235),
  'crown:peony': b => crown(b, 'peony'),
  'crown:daisy': b => crown(b, 'daisy'),
  'crown:poppy': b => crown(b, 'poppy'),
  // what a garden puts on every guest's head for free (plans/: wears). The origin is the top of the head, as with a crown
  'wear:leaf'(b) {
    // one big autumn leaf, leaning back so that its face shows from the front and from above
    const m = M(0.03, 0.06, 0.1, -0.85, Math.PI - 0.25, 0.1);
    b.at(m, b => {
      for (const [a, s] of [
        [0, 0.36],
        [0.85, 0.3],
        [-0.85, 0.3],
        [1.75, 0.21],
        [-1.75, 0.21],
      ])
        leaf(b, M(0, 0.012 * (3 - Math.abs(a)), 0, -0.12, a, 0, [s * 1.25, s, s]), '#d8582a', '#ffb347', { hi: true });
      b.add(
        tube(
          [
            [0, 0.03, 0.02],
            [0.01, 0.05, -0.07],
            [0.04, 0.1, -0.13],
          ],
          0.016,
          6,
          5,
        ),
        '#8a4a24',
      );
    });
  },
  'wear:cap'(b) {
    // a knitted cap with a turned-up brim and a bobble
    const rib = n => (x, y, z, u, v, c) => c.set(Math.sin(Math.atan2(z, x) * n) > 0 ? '#d9485f' : '#c43a52');
    b.add(
      lathe(
        [
          [0.235, 0],
          [0.232, 0.09],
          [0.19, 0.19],
          [0.1, 0.255],
          [0, 0.275],
        ],
        32,
      ),
      rib(16),
      { rough: 0.95, fuzz: 0.8 },
    );
    b.add(new THREE.TorusGeometry(0.232, 0.042, 8, 32).rotateX(Math.PI / 2), rib(16), {
      m: M(0, 0.03, 0, 0, 0, 0, [1, 1.35, 1]),
      rough: 0.95,
      fuzz: 0.8,
    });
    b.add(new THREE.TorusGeometry(0.226, 0.016, 6, 32).rotateX(Math.PI / 2), '#fff3dc', {
      m: M(0, 0.115, 0),
      rough: 0.95,
    });
    b.add(blob(0.085, 0.16, 9, 2, 14, 10), ['#f3e2c4', '#fffaf0'], { m: M(0, 0.315, 0), rough: 1, fuzz: 1 });
  },
  'wear:stamp'(b) {
    // a postage stamp stuck on at an angle: white teeth, a red picture with a cream paw
    b.at(M(0, 0.17, 0.06, -0.28, 0, 0.14), b => {
      const W = 0.34,
        H = 0.27;
      b.add(rbox(W, H, 0.02, 0.006), '#fffaf0', { rough: 0.9 });
      const tooth = new THREE.CylinderGeometry(0.017, 0.017, 0.02, 8).rotateX(Math.PI / 2);
      for (let i = 0; i < 8; i++)
        for (const y of [-H / 2, H / 2]) b.add(tooth, '#fffaf0', { m: M(-W / 2 + (W * (i + 0.5)) / 8, y, 0) });
      for (let i = 0; i < 6; i++)
        for (const x of [-W / 2, W / 2]) b.add(tooth, '#fffaf0', { m: M(x, -H / 2 + (H * (i + 0.5)) / 6, 0) });
      for (const side of [1, -1]) {
        b.add(rbox(W - 0.06, H - 0.06, 0.012, 0.005), '#d9503f', { m: M(0, 0, side * 0.009) });
        const dot = (x, y, r) => b.add(ball(r, 10, 6), '#fff1cf', { m: M(x, y, side * 0.015, 0, 0, 0, [1, 1, 0.3]) });
        dot(0, -0.028, 0.042);
        for (const [x, y] of [
          [-0.058, 0.02],
          [-0.021, 0.05],
          [0.021, 0.05],
          [0.058, 0.02],
        ])
          dot(x, y, 0.018);
      }
    });
  },
  'wear:flower'(b) {
    // a water lily that glows a little
    b.at(M(0.02, 0.03, 0.02, 0, 0.3, 0), b => {
      for (const [n, s, up, c0, c1] of [
        [8, 0.23, 0.15, '#7f6be0', '#cfe4ff'],
        [6, 0.18, 0.7, '#a58cf0', '#eef6ff'],
      ])
        for (let i = 0; i < n; i++)
          b.add(LILY, along(c0, c1), {
            m: M(0, 0.02, 0, -up, (i / n) * TAU + (n === 6 ? 0.4 : 0), 0, s),
            rough: 0.5,
            emis: 0.55,
          });
      b.add(ball(0.05, 12, 8), '#ffe28a', { m: M(0, 0.07, 0), emis: 0.9 });
      for (const a of [0.6, 2.7, 4.7]) leaf(b, M(0, 0, 0, 0.05, a, 0, 0.26), '#2f8a6a', '#7cc6a0', { hi: true });
    });
  },
  // three friends who came together: round the neck of each, and the end of it across a place they keep (scarf.js)
  ...Object.fromEntries(
    WEARERS.flatMap(k => [
      ['scarf:' + k, b => scarf(b, k)],
      ['scarf:' + k + '-dots', b => scarf(b, k, true)],
    ]),
  ),
  'scarf:place': b => across(b),
  'scarf:place-dots': b => across(b, true),
  'towel:dry'(b) {
    b.at(M(0, 0, 0, 0, 0.55, 0), dryRoll);
  },
  'towel:damp'(b) {
    // a heavy folded cloth, sagging, its hem slumped over the front and dripping
    const pad = new THREE.BoxGeometry(2, 2, 2, 14, 6, 12);
    warp(pad, v => {
      const n = 5,
        l = Math.pow(Math.pow(Math.abs(v.x), n) + Math.pow(Math.abs(v.y), n) + Math.pow(Math.abs(v.z), n), 1 / n) || 1;
      v.multiplyScalar(1 / l);
      const lay = 1 - 0.07 * Math.pow(Math.abs(Math.sin(v.y * 4.7)), 8);
      v.set(v.x * 0.29 * lay, 0.1 + v.y * 0.1, v.z * 0.2 * lay);
      v.y *= 1 - 0.2 * Math.pow(v.x / 0.29, 2);
    });
    b.add(pad, ['#4a7fc8', '#7db4ea'], { cell: CELL.linen, rough: 0.4, fuzz: 0.3 });
    const g = new THREE.BoxGeometry(0.6, 0.035, 0.74, 24, 1, 26);
    warp(g, v => {
      const x = v.x,
        k = Math.abs(x) / 0.3,
        z0 = v.z + 0.13;
      const top = v.y;
      let z = z0,
        y = 0.205 - 0.05 * Math.pow(k, 2.4) - 0.022 * Math.cos(x * 9) + 0.012 * Math.sin(x * 25 + z0 * 7);
      const e = 0.17;
      if (Math.abs(z0) > e) {
        const q = Math.abs(z0) - e,
          len = q * (z0 > 0 ? 0.72 + 0.16 * Math.sin(x * 11 + 1) : 0.3);
        const f = 0.024 * Math.sin(x * 34) * Math.min(1, q * 7);
        z = Math.sign(z0) * (e + 0.035 * Math.min(1, q * 14) + f + q * 0.16);
        y -= len;
        y += top * 0.2;
        z += Math.sign(z0) * top;
      } else y += top;
      v.set(x * (1 + 0.05 * k), Math.max(0.012, y), z);
    });
    b.add(
      g,
      (x, y, z, u, v, c) => {
        const f = z > 0.17 ? y : 9;
        c.set(f < 0.055 ? '#8cc6f2' : f < 0.115 ? '#eef6ff' : '#86bdf0').lerp(
          new THREE.Color('#5c95dc'),
          f < 9 ? 0.12 : 0,
        );
      },
      { cell: CELL.linen, rough: 0.36, fuzz: 0.35 },
    );
    const d = lathe(
      [
        [0, 0],
        [0.03, 0.012],
        [0.036, 0.035],
        [0.02, 0.068],
        [0, 0.1],
      ],
      10,
      2,
    );
    for (const [x, y, z, s] of [
      [-0.2, 0.0, 0.3, 0.85],
      [0.03, 0, 0.315, 1.05],
      [0.23, 0.0, 0.29, 0.8],
    ])
      b.add(d, ['#2f9be8', '#c6efff'], { m: M(x, y, z, 0, 0, 0, s), rough: 0.12, emis: 0.3 });
    for (const [x, y, z] of [
      [-0.12, 0.215, 0.02],
      [0.1, 0.21, -0.07],
      [0.17, 0.2, 0.08],
    ])
      b.add(ball(0.024, 8, 6), '#dff5ff', { m: M(x, y, z, 0, 0, 0, [1, 0.7, 1]), rough: 0.1, emis: 0.3 });
  },
};
function dryRoll(b) {
  // a plump roll with coral stripes, tied with a ribbon
  const L = 0.56,
    R = 0.165;
  const body = new THREE.CylinderGeometry(R, R, L, 22, 22, true).rotateZ(Math.PI / 2);
  warp(body, v => {
    const k = Math.abs(v.x) / (L / 2),
      f = 1 - 0.16 * Math.pow(k, 6),
      a = Math.atan2(v.z, v.y);
    v.y *= f * (1 + 0.02 * Math.sin(a * 6 + v.x * 20));
    v.z *= f * 1.06;
    if (v.y < 0) v.y *= 0.86;
  });
  b.add(
    body,
    (x, y, z, u, v, c) => {
      const q = Math.abs(x);
      c.set(q > 0.105 && q < 0.18 ? '#ff7a6b' : q > 0.2 && q < 0.222 ? '#ffab9e' : '#fff6e8');
    },
    { m: M(0, 0.145, 0), cell: CELL.linen, rough: 1, fuzz: 1, vary: 0.025, emis: 0.05 },
  );
  for (const s of [-1, 1]) {
    b.add(ball(R * 0.9, 18, 8), '#fff1de', {
      m: M(s * L * 0.47, 0.145, 0, 0, 0, 0, [0.16, 0.9, 0.98]),
      rough: 1,
      fuzz: 0.8,
    });
    const sp = [];
    for (let i = 0; i <= 26; i++) {
      const a = (i / 26) * TAU * 2.2,
        r = 0.018 + (0.118 * i) / 26;
      sp.push([0, Math.cos(a) * r * 0.92, Math.sin(a) * r]);
    }
    b.add(tube(sp, 0.013, 44, 5), '#ff9d8d', { m: M(s * (L * 0.47 + 0.022), 0.145, 0), rough: 1 });
  }
  // loose plush flap over the top
  const fl = rbox(L * 0.97, 0.05, 0.2, 0.024, 2);
  b.add(
    fl,
    (x, y, z, u, v, c) => {
      const q = Math.abs(x);
      c.set(q > 0.105 && q < 0.18 ? '#ff8a7b' : '#fffaf0');
    },
    { m: M(0, 0.29, 0.085, 0.5, 0, 0), rough: 1, fuzz: 1 },
  );
}
function blossomWhite(b, m, r) {
  b.at(m, b => {
    const g = petal(r, r * 0.7, { rise: 0.3, cup: 0.4, tip: 5, nu: 2, nv: 3 });
    for (let k = 0; k < 5; k++) b.add(g, '#fffaf0', { m: M(0, 0, 0, 0, (k / 5) * TAU, 0), emis: 0.1 });
    b.add(ball(r * 0.25, 6, 5), '#ffd23f', { m: M(0, r * 0.15, 0) });
  });
}
export { blossomWhite };
function cut(b, t, r) {
  // one big bloom looking up at the camera, on a short leafy stem
  b.add(
    tube(
      [
        [0.0, 0, -0.03],
        [0.03, 0.14, -0.05],
        [0, 0.3, 0],
      ],
      0.02,
      6,
      6,
    ),
    '#5aa04a',
  );
  for (const [y, a, s] of [
    [0.08, 1.25, 0.25],
    [0.13, -1.3, 0.25],
  ])
    leaf(b, M(0.01, y, -0.04, -0.15, a, 0, s), '#3f8f45', '#8fd06a', { hi: true });
  blossom(b, t, r, M(0, 0.31, 0.01, 0.5, 0, 0), 2);
}
function fizz(b, t) {
  const S = SCENT[t],
    A = new THREE.Color(S.color),
    D = new THREE.Color(S.deep),
    W = new THREE.Color('#fff8f0');
  const r = 0.22,
    cy = 0.235;
  b.add(
    ball(r, 40, 28),
    (x, y, z, u, v, c) => {
      const a = Math.atan2(z, x),
        h = y / r;
      const s = Math.sin(a * 2 + h * 4.6 + 2.2);
      const band = smooth(0.15, 0.6, s);
      c.copy(D)
        .lerp(A, 0.55 + 0.45 * smooth(-0.8, 0.6, h))
        .lerp(W, band * 0.8);
    },
    { m: M(0, cy, 0), cell: CELL.fizz, rough: 0.7, emis: 0.13, fuzz: 0.7, vary: 0.06 },
  );
  const cup = new THREE.CylinderGeometry(0.215, 0.13, 0.11, 36, 1, true);
  warp(cup, v => {
    const a = Math.atan2(v.z, v.x),
      k = v.y > 0 ? 1 : 0.5,
      q = 1 + 0.05 * k * Math.cos(a * 18);
    v.x *= q;
    v.z *= q;
  });
  b.add(cup, ['#f3d9c0', '#fffaf0'], { m: M(0, 0.055, 0), rough: 0.8 });
  b.add(new THREE.CircleGeometry(0.13, 18).rotateX(-Math.PI / 2), '#e8c9b0', { m: M(0, 0.012, 0) });
  const top = M(0, cy + r * 0.82, r * 0.42, 0.55, 0, 0); // emblem tips towards the camera
  b.at(top, b => {
    if (t !== 'yuzu')
      b.add(blob(0.125, 0.05, 4, 2, 24, 14), '#fff6ea', {
        m: M(0, -0.005, 0, 0, 0, 0, [1.05, 0.42, 1]),
        rough: 0.6,
        emis: 0.1,
      });
    if (t === 'lavender') {
      for (const [z, h] of [
        [0, 0.27],
        [1, 0.22],
        [-1, 0.22],
      ])
        lavSpike(b, mul(M(0, 0.045, 0.1, 0, z * 0.6, 0), M(0, 0, 0, -1.4, 0, 0)), h, 0.043, true, { emis: 0.12 });
    } else if (t === 'mint') {
      for (const [a, s] of [
        [2.15, 0.23],
        [-2.15, 0.23],
        [3.14, 0.2],
      ])
        mintLeaf(b, M(0, 0.045 + (a > 3 ? 0.03 : 0), 0.085, -0.12, a, 0, s), a > 3 ? 1 : 0, false);
    } else {
      yuzuSlice(b, M(0, 0.035, -0.01, 0.1, 0.2, 0), 0.14);
      leaf(b, M(0.08, 0.02, -0.09, -0.1, 2.3, 0, 0.17), '#2f8a45', '#7cc65a', { hi: true });
    }
  });
}
export const CROWN_R = 0.235,
  CROWN_N = 8;
export function crownBase(b) {
  // willow ring with leaves
  for (let k = 0; k < 3; k++) {
    const p = [];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU,
        q = a * 3 + (k * TAU) / 3;
      p.push([
        Math.cos(a) * (CROWN_R + Math.cos(q) * 0.021),
        0.045 + Math.sin(q) * 0.021,
        Math.sin(a) * (CROWN_R + Math.cos(q) * 0.021),
      ]);
    }
    b.add(tube(p, 0.018, 34, 4, true), ['#8a6a3c', '#7fb04e', '#a98a52'][k], { rough: 0.8 });
  }
}
export function crownSlot(k) {
  const a = ((k + 0.5) / CROWN_N) * TAU;
  return M(Math.sin(a) * CROWN_R, 0.075, Math.cos(a) * CROWN_R, 0.42, a, 0);
}
export const crownLeaves = (b, k) => {
  const a = (k / CROWN_N) * TAU;
  b.at(M(Math.sin(a) * CROWN_R, 0.06, Math.cos(a) * CROWN_R, 0, a, 0), b => {
    leaf(b, M(0, 0, 0.0, -0.35, 0.5, 0, 0.15), '#4f9d47', '#a6dc70');
    leaf(b, M(0, 0.01, 0, -0.5, 2.9, 0, 0.11), '#4f9d47', '#a6dc70');
  });
};
export const crownBloom = (b, t, m = M()) => blossom(b, t, 0.118, m, 0);
function crown(b, t) {
  crownBase(b);
  for (let k = 0; k < CROWN_N; k++) {
    crownLeaves(b, k);
    crownBloom(b, t, crownSlot(k));
  }
}

const cache = new Map();
function droop(g) {
  // a thirsty crown: colours fade and every petal hangs
  g = g.clone();
  const P = g.attributes.position,
    C = g.attributes.color,
    c = new THREE.Color(),
    h = {};
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i),
      r = Math.hypot(x, z),
      out = Math.max(0, r - CROWN_R * 0.9);
    P.setXYZ(
      i,
      x * (1 + out * 0.3),
      y * 0.55 - out * 0.75 - 0.012 * Math.sin(Math.atan2(z, x) * 5),
      z * (1 + out * 0.3),
    );
    c.setRGB(C.getX(i), C.getY(i), C.getZ(i));
    c.getHSL(h);
    c.setHSL(h.h * 0.75 + 0.02, h.s * 0.42, h.l * 0.62);
    C.setXYZ(i, c.r, c.g, c.b);
  }
  g.computeVertexNormals();
  return g;
}
export function itemGeometry(item) {
  if (item.wilt) {
    const k = 'wilt:' + item.type;
    let g = cache.get(k);
    if (!g) cache.set(k, (g = droop(itemGeometry({ kind: 'crown', type: item.type }))));
    return g;
  }
  if (item.pot != null) {
    const k = `pot:${item.pot % 2}:${item.type}`;
    let g = cache.get(k);
    if (!g) {
      const b = new Builder();
      carriedPot(b, item);
      cache.set(k, (g = b.build()));
    }
    return g;
  }
  const key = item.kind + ':' + item.type;
  let g = cache.get(key);
  if (!g) {
    const b = new Builder();
    BUILD[key](b);
    g = b.build();
    cache.set(key, g);
  }
  return g;
}
export const ITEM_KEYS = Object.keys(BUILD);
export function createItem(item) {
  const m = new THREE.Mesh(itemGeometry(item), getKit().mat);
  m.castShadow = true;
  m.receiveShadow = true;
  m.name = 'item:' + item.kind + ':' + item.type;
  return m;
}
