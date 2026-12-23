// The cast. Rest pose, metres, facing +Z, +X = the animal's left. Every coat is: colour A, B over it where f1>0, C over that where f2>0
// (f1/f2 are approximate signed distances in metres, thresholded per pixel so markings stay crisp on a light mesh).
import * as THREE from 'three';
import { E, C } from './chars-bake.js';
const cache = {};
export const col = h => cache[h] || (cache[h] = new THREE.Color(h).toArray());
const { abs, sin, cos, hypot, max, min, PI } = Math,
  NO = -0.2;
const ss = (a, b, x) => {
  x = min(1, max(0, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const blob = (c, x, y, z, r, w = 1) =>
  r - hypot(c.x - x, c.y - y, (c.z - z) * w) + 0.018 * sin(c.x * 31 + c.y * 23) * cos(c.z * 27 + c.y * 9);
const ell = (c, x, y, rx, ry) => (1 - hypot((c.x - x) / rx, (c.y - y) / ry)) * min(rx, ry); // projected from the front
const bands = (u, period, duty) => ((cos((u / period) * 2 * PI) - cos(duty * PI)) * period) / 6.3;
// inner ear: a tilted ellipse seen from the front, leaving a furry rim
const earIn = (c, x, y, rx, ry, a) => {
  if (c.t.ear < 0.35) return NO;
  const dx = abs(c.x) - x,
    dy = c.y - y,
    ca = cos(a),
    sa = sin(a),
    u = dx * ca - dy * sa,
    v = dx * sa + dy * ca;
  return min((1 - hypot(u / (rx * (1 - (0.45 * v) / ry)), v / ry)) * rx, c.nz * 0.1, (c.t.ear - 0.5) * 0.1);
};
const catEar = c => earIn(c, 0.208, 1.135, 0.062, 0.11, 0.3),
  pupEar = c => earIn(c, 0.2, 1.15, 0.055, 0.105, 0.28);

// ---------------------------------------------------------------- staff
const staffBody = o => [
  E('body', 'torso', [0, 0.34, 0], [0.205, 0.19, 0.185], { k: 0.08 }),
  E('chest', 'torso', [0, 0.53, 0], [0.17, 0.17, 0.15], { k: 0.12 }),
  // arms are modelled held out (clean armpits), chars.js rests them at the sides
  C('armL', 'arm', [0.135, 0.6, 0.01], [0.265, 0.525, 0.025], 0.062, 0.06, { m: 1, k: 0.045 }),
  C('foreL', 'arm', [0.265, 0.525, 0.025], [0.36, 0.468, 0.045], 0.06, 0.065, { m: 1, k: 0.03 }),
  E('foreL', 'paw', [0.38, 0.455, 0.05], [0.074, 0.072, 0.078], { m: 1, k: 0.03 }),
  C('legL', 'leg', [0.105, 0.27, 0], [0.115, 0.1, 0.012], 0.1, 0.09, { m: 1, k: 0.05 }),
  E('legL', 'foot', [0.12, 0.058, 0.058], [0.088, 0.06, 0.128], { m: 1, k: 0.04 }),
];
const staffPiv = {
  body: [0, 0.3, 0],
  chest: [0, 0.44, 0],
  head: [0, 0.68, 0],
  earL: [0.2, 1.08, 0],
  armL: [0.135, 0.6, 0.01],
  foreL: [0.265, 0.525, 0.025],
  legL: [0.1, 0.27, 0],
  t1: [0, 0.27, -0.16],
  t2: [0, 0.3, -0.33],
  t3: [0, 0.43, -0.43],
};
const staffFur = (c, o) => {
  let l = 0.03;
  const t = c.t;
  l = l * (1 - t.head) + 0.036 * t.head;
  l += t.tail * 0.018 + t.ear * -0.018 - (t.paw + t.foot) * 0.012;
  if (catEar(c) > 0) l *= 0.4;
  if (t.torso > 0.4) l = 0.014; // under the apron
  if (t.head > 0.3 && c.y < 0.98 && c.nz < 0.75) l += 0.02 * ss(0.12, 0.24, abs(c.x)) * t.head; // cheek ruff
  o.len = l;
  o.gain = 0.5 * (1 - t.torso) * (1 - 0.7 * t.arm) * (1 - 0.6 * t.leg);
};

const CATCOAT = [
  {
    name: 'orange tabby',
    eye: '#6fae3f',
    nose: '#f08a8f',
    line: '#6b3320',
    blush: '#ff7d62',
    A: '#f7a545',
    B: '#fff1dc',
    C: '#d9661c',
  },
  {
    name: 'tuxedo',
    eye: '#b8d84a',
    nose: '#f59aa4',
    line: '#33272e',
    blush: '#ff9aa8',
    A: '#4a4552',
    B: '#fffaf2',
    C: '#4a4552',
    arc: '#ffe9c4',
  },
  {
    name: 'calico',
    eye: '#d99a2e',
    nose: '#f59aa4',
    line: '#4a2f2a',
    blush: '#ff9a9a',
    A: '#fff6ea',
    B: '#f29a3e',
    C: '#54434a',
  },
  {
    name: 'siamese',
    eye: '#4fa8f0',
    nose: '#8a6660',
    line: '#33211f',
    blush: '#f2a08c',
    A: '#fbedd6',
    B: '#7d5a4c',
    C: '#7d5a4c',
  },
];
const cat = {
  kind: 'staff',
  height: 1.33,
  cell: 0.035,
  fine: [1.12, 0.55],
  groomFrom: [0, 0.8, 0.3],
  prims: [
    ...staffBody(),
    E('head', 'head', [0, 0.92, 0.01], [0.315, 0.255, 0.265], { k: 0.06 }),
    E('head', 'head', [0.15, 0.835, 0.07], [0.17, 0.145, 0.165], { m: 1, k: 0.1 }),
    E('head', 'muzzle', [0.046, 0.8, 0.245], [0.072, 0.052, 0.058], { m: 1, k: 0.05 }),
    E('head', 'muzzle', [0, 0.765, 0.215], [0.06, 0.04, 0.06], { k: 0.05 }),
    C('earL', 'ear', [0.172, 1.075, 0], [0.24, 1.252, -0.01], 0.128, 0.032, { m: 1, k: 0.06, flat: 0.56 }),
    E('earL', 'ear', [0.207, 1.13, 0.082], [0.055, 0.085, 0.04], { m: 1, k: 0.03, sub: 1, rot: [0, 0, -0.3] }),
    C('t1', 'tail', [0, 0.28, -0.15], [0, 0.3, -0.33], 0.05, 0.048, { k: 0.05 }),
    C('t2', 'tail', [0, 0.3, -0.33], [0, 0.43, -0.43], 0.048, 0.05, { k: 0.02 }),
    C('t3', 'tail', [0, 0.43, -0.43], [0, 0.63, -0.4], 0.05, 0.056, { k: 0.02 }),
  ],
  piv: staffPiv,
  fur: staffFur,
  face: {
    eye: { x: 0.142, y: 0.893, r: 0.066, ry: 1.14 },
    nose: { y: 0.826, w: 0.025, h: 0.017, type: 'tri' },
    mouth: { y: 0.806, w: 0.044, type: 'w' },
    cheek: [0.215, 0.815, 0.06],
    whisk: 0.8,
  },
  coats: CATCOAT,
  coat(c, o, i) {
    const p = CATCOAT[i],
      t = c.t,
      back = c.z < 0 ? 1 : 0;
    o.A = col(p.A);
    o.B = col(p.B);
    o.C = col(p.C);
    const muz = max(ell(c, 0, 0.795, 0.125, 0.078), ell(c, 0, 0.75, 0.19, 0.055)) - (c.nz < 0.1 ? 0.1 : 0),
      belly = c.nz > 0 && t.torso > 0.3 ? 0.11 - abs(c.x) : NO,
      pink = catEar(c);
    if (i === 0) {
      o.f1 = max(muz, belly, abs(c.x) - 0.345, t.foot > 0.4 ? 0.02 : NO, t.tail > 0.5 && c.y > 0.58 ? c.y - 0.6 : NO);
      if (t.ear > 0.5 && pink > 0) {
        o.B = col('#ffc3b0');
        o.f1 = pink;
      }
      let s = NO;
      if (t.head > 0.5) {
        const top = c.y - 0.955;
        if (c.z > -0.1)
          s = min(max(0.019 - abs(c.x), 0.019 - abs(abs(c.x) - 0.072 - max(0, top) * 0.1)), top * 3 - 0.02);
        if (c.nz < 0.7) s = max(s, min(bands(c.y, 0.092, 0.42), max(abs(c.x) - 0.225, -0.1 - c.z)));
      }
      if (t.tail > 0.5) s = bands(c.z < -0.38 ? c.y : -c.z, 0.1, 0.45);
      if (t.torso > 0.4 && c.nz < 0.35) s = bands(c.y, 0.1, 0.42);
      if (t.leg > 0.5) s = bands(c.y + 0.01, 0.095, 0.4);
      if (t.arm > 0.4) s = bands(abs(c.x) + 0.035, 0.085, 0.42);
      o.f2 = min(s, -o.f1);
    } else if (i === 1) {
      const blaze = min(0.03 + max(0, 0.9 - c.y) * 0.35 - abs(c.x), 1.06 - c.y); // white between the eyes, widening to the muzzle
      o.f1 = max(
        muz + 0.012,
        c.nz > 0.2 && t.head > 0.5 ? blaze : NO,
        belly + 0.01,
        t.paw > 0.4 ? 0.02 : NO,
        t.foot > 0.4 ? 0.02 : NO,
        t.tail > 0.5 ? c.y - 0.57 : NO,
      );
      o.f2 = NO;
      if (t.ear > 0.5 && pink > 0) {
        o.B = col('#d58f98');
        o.f1 = pink;
      }
    } else if (i === 2) {
      o.f1 = max(
        blob(c, 0.23, 1.06, 0.06, 0.185),
        blob(c, -0.2, 0.5, -0.1, 0.13),
        blob(c, 0.17, 0.28, -0.12, 0.13),
        t.tail > 0.5 ? bands(c.y - 0.1, 0.34, 0.5) : NO,
      );
      o.f2 = max(
        blob(c, -0.235, 1.08, 0.02, 0.185),
        blob(c, 0.1, 0.56, -0.17, 0.11),
        t.tail > 0.5 ? bands(c.y - 0.27, 0.34, 0.45) : NO,
      );
      if (c.nz > 0.4 && t.head > 0.4) {
        o.f1 = min(o.f1, c.y - 0.935 + abs(c.x) * 0.15);
        o.f2 = min(o.f2, c.y - 0.935 + abs(c.x) * 0.15);
      }
      if (t.ear > 0.4) {
        if (c.x > 0) o.f1 = 0.05;
        else o.f2 = 0.05;
      }
      if (t.ear > 0.5 && pink > 0) {
        o.f1 = o.f2 = pink;
        o.B = o.C = col('#ffbcb4');
      }
    } else {
      const m = ss(0.17, 0.02, hypot(c.x * 0.8, (c.y - 0.83) * 1.05)) * ss(0.05, 0.5, c.nz) * t.head + t.muzzle;
      o.f1 = o.f2 = NO;
      const e = max(
        t.ear,
        (t.paw + t.foot) * 1.0,
        t.tail * ss(-0.15, -0.4, c.z),
        t.arm * ss(0.24, 0.34, abs(c.x)),
        t.leg * ss(0.24, 0.1, c.y),
      );
      o.A = mix(col(p.A), col(p.B), min(1, max(m * 0.8, e * 0.95)));
      if (pink > 0) {
        o.f1 = pink;
        o.B = col('#d9a392');
      }
    }
  },
};

const DOGCOAT = [
  {
    name: 'golden',
    eye: '#7a4420',
    nose: '#3a2622',
    line: '#5a3020',
    blush: '#ff8a68',
    A: '#f3bf7a',
    B: '#ffefd0',
    C: '#dd9c56',
  },
  {
    name: 'corgi',
    eye: '#7a4420',
    nose: '#33262a',
    line: '#5a3020',
    blush: '#ff8f74',
    A: '#efa04c',
    B: '#fff7ea',
    C: '#efa04c',
  },
  {
    name: 'husky',
    eye: '#58b8f5',
    nose: '#2e2a33',
    line: '#3b3644',
    blush: '#ff9fa6',
    A: '#8390a6',
    B: '#fdfaf6',
    C: '#66738c',
  },
  {
    name: 'chocolate',
    eye: '#a8682e',
    nose: '#4a2a24',
    line: '#3a1d16',
    blush: '#f08a6c',
    A: '#8f5a3c',
    B: '#c08a62',
    C: '#7a4630',
  },
  {
    name: 'german shepherd',
    eye: '#6b3d18',
    nose: '#1f1a1e',
    line: '#2a1e20',
    blush: '#e88a60',
    A: '#cf9a62',
    B: '#2f272b',
    C: '#f0d3a4',
  },
];
const dogPrims = floppy => [
  ...staffBody(),
  E('head', 'head', [0, 0.93, 0], [0.29, 0.255, 0.255], { k: 0.06 }),
  E('head', 'head', [0.13, 0.84, 0.06], [0.16, 0.14, 0.16], { m: 1, k: 0.1 }),
  E('head', 'muzzle', [0, 0.815, 0.27], [0.108, 0.078, 0.105], { k: 0.07 }),
  E('head', 'muzzle', [0.046, 0.79, 0.315], [0.066, 0.056, 0.06], { m: 1, k: 0.04 }),
  E('head', 'muzzle', [0, 0.752, 0.265], [0.062, 0.042, 0.075], { k: 0.04 }),
  ...(floppy
    ? [
        E('earL', 'ear', [0.272, 1.03, -0.01], [0.085, 0.07, 0.09], { m: 1, k: 0.06 }),
        C('earL', 'ear', [0.305, 1.01, 0.005], [0.365, 0.79, 0.04], 0.07, 0.088, { m: 1, k: 0.05, flat: 0.85 }),
      ]
    : [
        C('earL', 'ear', [0.175, 1.1, 0], [0.228, 1.28, -0.005], 0.1, 0.042, { m: 1, k: 0.06, flat: 0.6 }),
        E('earL', 'ear', [0.195, 1.15, 0.072], [0.045, 0.08, 0.036], { m: 1, k: 0.03, sub: 1, rot: [0, 0, -0.3] }),
      ]),
  C('t1', 'tail', [0, 0.29, -0.14], [0, 0.37, -0.29], 0.058, 0.066, { k: 0.05 }),
  C('t2', 'tail', [0, 0.37, -0.29], [0, 0.5, -0.35], 0.066, 0.07, { k: 0.02 }),
  C('t3', 'tail', [0, 0.5, -0.35], [0, 0.61, -0.29], 0.07, 0.056, { k: 0.02 }),
];
const dogBase = {
  kind: 'staff',
  cell: 0.037,
  groomFrom: [0, 0.84, 0.36],
  fur: staffFur,
  coats: DOGCOAT,
  face: {
    eye: { x: 0.127, y: 0.925, r: 0.06, ry: 1.12 },
    nose: { y: 0.857, w: 0.043, h: 0.03, type: 'dog' },
    mouth: { y: 0.792, w: 0.056, type: 'w', tongue: 1 },
    cheek: [0.2, 0.835, 0.056],
    brow: 1,
  },
  coat(c, o, i) {
    const p = DOGCOAT[i],
      t = c.t;
    o.A = col(p.A);
    o.B = col(p.B);
    o.C = col(p.C);
    o.f1 = o.f2 = NO;
    const muz = t.muzzle > 0.2 ? 0.02 : ell(c, 0, 0.79, 0.2, 0.095) - (c.nz < 0.1 ? 0.1 : 0),
      belly = c.nz > 0 && t.torso > 0.3 ? 0.12 - abs(c.x) : NO,
      feet = max(t.paw > 0.4 ? 0.02 : NO, t.foot > 0.4 ? 0.02 : NO),
      pink = pupEar(c);
    const blaze =
      c.nz > 0.1 && t.head > 0.3
        ? min(0.026 + max(0, c.y - 0.98) * 0.12 + max(0, 0.92 - c.y) * 0.5 - abs(c.x), 1.12 - c.y)
        : NO;
    if (i === 0) {
      o.A = mix(
        col(p.A),
        col(p.B),
        max(ss(-0.02, 0.05, muz) * 0.8, ss(0, 0.06, belly) * 0.8, t.tail * 0.5 * ss(0.1, -0.5, c.ny)),
      );
      o.A = mix(o.A, col(p.C), t.ear * 0.75);
    }
    if (i === 1) {
      o.f1 = max(muz, blaze, belly, feet, t.tail > 0.5 ? c.y - 0.56 : NO, t.arm > 0.4 ? abs(c.x) - 0.3 : NO);
      if (pink > 0) {
        o.f1 = pink;
        o.B = col('#ffc9b4');
      }
    }
    if (i === 2) {
      const mask =
        c.nz > -0.1 && t.head + t.muzzle > 0.3
          ? max(
              muz,
              0.895 - c.y + 0.02,
              ell(c, 0.125, 0.925, 0.1, 0.1),
              ell(c, -0.125, 0.925, 0.1, 0.1),
              ell(c, 0.1, 1.03, 0.042, 0.036),
              ell(c, -0.1, 1.03, 0.042, 0.036),
            )
          : NO;
      o.f1 = max(
        mask,
        t.head + t.muzzle > 0.3 ? 0.85 - c.y : NO,
        belly,
        feet,
        t.arm > 0.4 ? abs(c.x) - 0.28 : NO,
        t.leg > 0.4 ? 0.17 - c.y : NO,
        t.tail > 0.5 ? (c.ny < -0.2 ? 0.02 : c.y - 0.58) : NO,
      );
      if (pink > 0) {
        o.f1 = pink;
        o.B = col('#f0c3c0');
      }
    }
    if (i === 4) {
      // tan, with the black saddle, mask, ears and tail tip of a shepherd
      const back = t.torso > 0.3 ? max(0.05 - c.nz * 0.22 + (c.y - 0.42) * 0.12, NO) : NO,
        tan =
          max(
            ss(-0.02, 0.05, ell(c, 0.112, 1.015, 0.042, 0.034)),
            ss(-0.02, 0.05, ell(c, -0.112, 1.015, 0.042, 0.034)),
          ) * t.head;
      const muzzle =
          c.nz > -0.1 && t.head + t.muzzle > 0.3
            ? max(t.muzzle > 0.2 ? 0.03 : NO, ell(c, 0, 0.815, 0.155, 0.1), min(0.05 - abs(c.x), 0.98 - c.y))
            : NO,
        cap =
          t.head > 0.3
            ? max(
                c.y - 1.12 - c.nz * 0.1,
                c.nz < 0.1 ? c.y - 0.9 - c.nz * 0.5 : NO,
                min(0.045 - abs(c.x) + (c.y - 1.02) * 0.25, c.y - 0.97),
              )
            : NO;
      o.A = mix(
        mix(
          col(p.A),
          col(p.C),
          max(
            ss(-0.01, 0.06, belly) * 0.8,
            ss(0, 0.05, feet) * 0.5,
            ss(0.02, 0.12, abs(c.x) - 0.1) * (t.head > 0.3 && c.y < 0.86 ? 0.55 : 0),
          ),
        ),
        col(p.C),
        tan * 0.9,
      );
      o.f1 = max(
        back,
        muzzle,
        cap,
        t.tail > 0.5 ? max(-0.05 - c.ny * 0.1 + (c.y - 0.47) * 0.4, c.y - 0.55) : NO,
        t.arm > 0.4 ? 0.05 - abs(c.x) + 0.16 : NO,
      );
      if (t.ear > 0.4) o.f1 = 0.05;
      if (pink > 0) {
        o.f1 = pink;
        o.B = col('#a9786a');
      }
    }
    if (i === 3) {
      o.A = mix(
        col(p.A),
        col(p.B),
        max(
          ss(-0.02, 0.06, muz) * 0.75,
          ss(0, 0.06, belly) * 0.5,
          max(ss(-0.01, 0.03, ell(c, 0.115, 1.01, 0.05, 0.035)), ss(-0.01, 0.03, ell(c, -0.115, 1.01, 0.05, 0.035))) *
            t.head *
            0.7,
        ),
      );
      o.A = mix(o.A, col(p.C), t.ear * 0.8);
    }
  },
};
const dogF = {
  ...dogBase,
  height: 1.24,
  prims: dogPrims(true),
  piv: { ...staffPiv, earL: [0.25, 1.05, 0], t1: [0, 0.28, -0.14], t2: [0, 0.37, -0.29], t3: [0, 0.5, -0.35] },
};
const dogP = {
  ...dogBase,
  height: 1.34,
  fine: [1.13, 0.55],
  prims: dogPrims(false),
  piv: { ...staffPiv, earL: [0.18, 1.09, 0], t1: [0, 0.28, -0.14], t2: [0, 0.37, -0.29], t3: [0, 0.5, -0.35] },
};

// ---------------------------------------------------------------- guests
const BUN = [
  {
    name: 'cream',
    eye: '#5a3424',
    nose: '#f58f9c',
    line: '#7a4a42',
    blush: '#ff8f96',
    A: '#fff3e2',
    B: '#ffffff',
    C: '#ffbdbd',
  },
  {
    name: 'cinnamon',
    eye: '#4a2818',
    nose: '#e88a88',
    line: '#5a3020',
    blush: '#ff8a70',
    A: '#d2a27a',
    B: '#fff1de',
    C: '#f7b9a4',
  },
  {
    name: 'dutch blue',
    eye: '#4a2c34',
    nose: '#f08f9c',
    line: '#4a3a44',
    blush: '#ff9aa8',
    A: '#9f9aaa',
    B: '#fffaf5',
    C: '#f3b6c0',
  },
];
const bunny = {
  kind: 'quad',
  gait: 'hop',
  height: 0.8,
  cell: 0.033,
  groomFrom: [0, 0.5, 0.42],
  prims: [
    E('body', 'torso', [0, 0.27, -0.13], [0.235, 0.235, 0.27], { k: 0.08 }),
    E('chest', 'torso', [0, 0.3, 0.06], [0.175, 0.19, 0.16], { k: 0.12 }),
    E('legL', 'leg', [0.165, 0.19, -0.16], [0.115, 0.15, 0.17], { m: 1, k: 0.06 }),
    E('legL', 'foot', [0.165, 0.05, -0.04], [0.066, 0.05, 0.15], { m: 1, k: 0.04 }),
    C('armL', 'arm', [0.085, 0.24, 0.13], [0.088, 0.06, 0.17], 0.062, 0.056, { m: 1, k: 0.05 }),
    E('armL', 'paw', [0.09, 0.046, 0.185], [0.058, 0.046, 0.075], { m: 1, k: 0.03 }),
    E('head', 'head', [0, 0.555, 0.14], [0.225, 0.195, 0.2], { k: 0.06 }),
    E('head', 'head', [0.105, 0.5, 0.19], [0.13, 0.115, 0.13], { m: 1, k: 0.08 }),
    E('head', 'muzzle', [0.034, 0.492, 0.315], [0.054, 0.04, 0.045], { m: 1, k: 0.045 }),
    C('earL', 'ear', [0.085, 0.7, 0.1], [0.15, 1.07, 0.03], 0.056, 0.06, { m: 1, k: 0.05, flat: 0.6 }),
    E('earL', 'ear', [0.122, 0.92, 0.112], [0.034, 0.19, 0.036], { m: 1, k: 0.03, sub: 1, rot: [-0.18, 0, -0.17] }),
    E('t1', 'tail', [0, 0.3, -0.41], [0.085, 0.085, 0.085], { k: 0.03 }),
  ],
  piv: {
    body: [0, 0.2, -0.12],
    chest: [0, 0.28, 0],
    head: [0, 0.4, 0.1],
    earL: [0.085, 0.7, 0.09],
    armL: [0.085, 0.26, 0.12],
    legL: [0.16, 0.16, -0.17],
    t1: [0, 0.3, -0.36],
  },
  pose: { sitP: -0.42, sitY: -0.02, soakY: -0.02, dozeY: -0.085, foreHang: 0.0 },
  fur(c, o) {
    const t = c.t;
    o.len = 0.038 + t.tail * 0.03 + t.torso * 0.008 - t.ear * 0.024 - (t.paw + t.foot) * 0.016;
    if (earIn(c, 0.123, 0.9, 0.04, 0.2, 0.17) > 0) o.len *= 0.4;
    o.gain = 1 - t.ear * 0.8 - (t.paw + t.foot) * 0.5;
  },
  face: {
    eye: { x: 0.12, y: 0.565, r: 0.052, ry: 1.16 },
    nose: { y: 0.522, w: 0.019, h: 0.013, type: 'tri' },
    mouth: { y: 0.505, w: 0.031, type: 'w' },
    cheek: [0.165, 0.495, 0.048],
    whisk: 0.6,
  },
  coats: BUN,
  coat(c, o, i) {
    const p = BUN[i],
      t = c.t;
    o.A = col(p.A);
    o.B = col(p.B);
    o.C = col(p.C);
    o.f2 = earIn(c, 0.123, 0.9, 0.036, 0.2, 0.17);
    o.f1 = NO;
    if (i === 0) o.f1 = t.tail > 0.3 ? 0.03 : NO;
    if (i === 1)
      o.f1 = max(
        t.tail > 0.4 ? (c.ny < 0.4 ? 0.03 : -0.02) : NO,
        t.torso > 0.3 ? min(0.13 - c.y, 0.1) + (c.nz > 0.3 ? 0.16 : 0) - abs(c.x) * 0.5 : NO,
        t.muzzle > 0.3 ? 0.02 : ell(c, 0, 0.465, 0.1, 0.05) - (c.nz < 0.1 ? 0.1 : 0),
        t.paw + t.foot > 0.5 ? 0.015 : NO,
        c.nz > 0.2 ? max(ell(c, 0.12, 0.565, 0.072, 0.078), ell(c, -0.12, 0.565, 0.072, 0.078)) : NO,
      );
    if (i === 2)
      o.f1 = max(
        t.torso + t.leg + t.arm > 0.5 ? c.z + 0.1 + 0.02 * sin(c.y * 20) : NO,
        t.arm + t.paw > 0.4 ? 0.03 : NO,
        t.foot > 0.3 ? c.z + 0.1 : NO,
        t.head + t.muzzle > 0.4 && c.nz > -0.2 ? min(0.032 + max(0, 0.57 - c.y) * 0.75 - abs(c.x), 0.74 - c.y) : NO,
        t.muzzle > 0.3 ? 0.02 : NO,
        t.head > 0.3 ? 0.44 - c.y : NO,
      );
  },
};

const DUCK = [
  {
    name: 'duckling yellow',
    eye: '#4a2a18',
    nose: '#ff9a35',
    line: '#8a4a1c',
    blush: '#ff8a4a',
    A: '#ffdc66',
    B: '#fff0a8',
    C: '#f7b93c',
    bill: '#ff9430',
  },
  {
    name: 'white',
    eye: '#4a2a28',
    nose: '#ffab3d',
    line: '#9a5a24',
    blush: '#ffa28f',
    A: '#fffaf0',
    B: '#ffffff',
    C: '#fff0d8',
    bill: '#ffa22e',
  },
  {
    name: 'mallard',
    eye: '#3a2418',
    nose: '#f2c13e',
    line: '#7a5a1c',
    arc: '#0b2a22',
    blush: '#4fd0a0',
    A: '#c9b49c',
    B: '#8a5a44',
    C: '#2f9a72',
    bill: '#f5c53a',
  },
];
const duck = {
  kind: 'duck',
  gait: 'waddle',
  height: 0.75,
  cell: 0.03,
  groomFrom: [0, 0.55, 0.35],
  prims: [
    E('body', 'torso', [0, 0.285, -0.04], [0.215, 0.185, 0.255], { k: 0.07 }),
    E('chest', 'torso', [0, 0.31, 0.09], [0.185, 0.185, 0.165], { k: 0.12 }),
    C('head', 'neck', [0, 0.4, 0.09], [0, 0.5, 0.09], 0.125, 0.12, { k: 0.07 }),
    E('head', 'head', [0, 0.585, 0.095], [0.182, 0.168, 0.172], { k: 0.06 }),
    E('head', 'head', [0.075, 0.545, 0.125], [0.115, 0.1, 0.115], { m: 1, k: 0.07 }),
    C('head', 'tuft', [0, 0.745, 0.06], [0, 0.8, 0.01], 0.03, 0.014, { k: 0.05 }),
    E('armL', 'wing', [0.212, 0.32, -0.06], [0.052, 0.118, 0.195], { m: 1, k: 0.03, rot: [-0.22, 0.1, -0.12] }),
    C('armL', 'wing', [0.222, 0.32, -0.17], [0.215, 0.365, -0.285], 0.045, 0.02, { m: 1, k: 0.05 }),
    C('t1', 'tail', [0, 0.345, -0.24], [0, 0.465, -0.35], 0.075, 0.028, { k: 0.07 }),
    C('legL', 'shin', [0.09, 0.15, 0], [0.095, 0.04, 0], 0.03, 0.028, { m: 1, k: 0.03 }),
    E('legL', 'web', [0.1, 0.022, 0.045], [0.075, 0.022, 0.095], { m: 1, k: 0.02 }),
  ],
  piv: {
    body: [0, 0.2, -0.02],
    chest: [0, 0.28, 0.02],
    head: [0, 0.42, 0.07],
    armL: [0.2, 0.39, 0.02],
    legL: [0.09, 0.17, 0],
    t1: [0, 0.33, -0.24],
  },
  pose: { sitP: -0.08, sitY: -0.12, soakY: -0.1, dozeY: -0.13 },
  fur(c, o) {
    const t = c.t;
    o.len = 0.034 + t.torso * 0.012 + t.tail * 0.012 + t.tuft * 0.02 - t.wing * 0.008;
    const f = max(t.shin, t.web);
    o.len *= 1 - ss(0.2, 0.6, f);
    o.gain = 1 - (t.head + t.tuft) * (0.35 + 0.55 * ss(0.1, 0.24, c.z));
  },
  face: {
    eye: { x: 0.098, y: 0.605, r: 0.047, ry: 1.14 },
    bill: { y: 0.53, w: 0.078, l: 0.098, h: 0.034 },
    mouth: null,
    cheek: [0.142, 0.548, 0.042],
  },
  coats: DUCK,
  coat(c, o, i) {
    const p = DUCK[i],
      t = c.t;
    o.A = col(p.A);
    o.B = col(p.B);
    o.C = col(p.C);
    o.f1 = o.f2 = NO;
    if (i === 0) {
      o.A = mix(o.A, o.B, max(ss(0.32, 0.16, c.y) * t.torso, ss(0.2, 0.7, c.nz) * t.head * 0.6));
      o.A = mix(o.A, col(p.C), t.wing * 0.55);
    }
    if (i === 1) o.A = mix(o.A, o.C, t.wing * 0.8);
    if (i === 2) {
      const hd = t.head + t.neck + t.tuft > 0.5;
      o.A = mix(col(p.A), col('#e9dcc8'), ss(0.3, 0.16, c.y));
      o.f2 = hd ? c.y - 0.475 : NO;
      o.f1 = t.torso > 0.4 ? min(c.z - 0.02 + 0.05 * ss(0.2, 0.4, c.y), c.y - 0.2) : NO;
      if (hd && c.y < 0.5 && c.y > 0.3) {
        const ring = 0.02 - abs(c.y - 0.455);
        if (ring > -0.02) {
          o.B = col('#fffaf0');
          o.f1 = ring;
        }
      }
      if (t.wing > 0.5) {
        o.B = col('#4f74d8');
        o.f1 = min(0.03 - abs(c.z + 0.15), 0.06);
      }
      if (t.tail > 0.5) o.A = col('#fff6ea');
    }
    if (t.shin + t.web > 0.4) {
      o.A = col('#ff9a3c');
      o.f1 = o.f2 = NO;
    }
  },
};

const SHEEP = [
  {
    name: 'cream',
    eye: '#5a3424',
    nose: '#e58a86',
    line: '#7a4a3c',
    blush: '#ff8f86',
    A: '#fff4e0',
    B: '#fbd9b8',
    C: '#f7b9a4',
  },
  {
    name: 'charcoal face',
    eye: '#c98a3a',
    nose: '#d58a90',
    line: '#241c22',
    arc: '#ffdcd0',
    blush: '#ff8f98',
    A: '#fffaf4',
    B: '#655a68',
    C: '#c98f98',
  },
  {
    name: 'mocha',
    eye: '#5a3424',
    nose: '#d98078',
    line: '#5a3426',
    blush: '#ff9478',
    A: '#c49a78',
    B: '#ffe9cf',
    C: '#f2b49c',
  },
];
const sheep = {
  kind: 'quad',
  gait: 'trot',
  height: 1.0,
  cell: 0.037,
  wool: 1,
  groomFrom: [0, 0.6, 0.6],
  prims: [
    E('body', 'wool', [0, 0.47, -0.14], [0.285, 0.255, 0.3], { k: 0.08 }),
    E('chest', 'wool', [0, 0.5, 0.08], [0.25, 0.24, 0.22], { k: 0.1 }),
    C('armL', 'leg', [0.125, 0.3, 0.13], [0.13, 0.06, 0.145], 0.062, 0.056, { m: 1, k: 0.04 }),
    E('armL', 'foot', [0.13, 0.04, 0.155], [0.06, 0.042, 0.068], { m: 1, k: 0.02 }),
    C('legL', 'leg', [0.135, 0.3, -0.25], [0.14, 0.06, -0.24], 0.066, 0.056, { m: 1, k: 0.04 }),
    E('legL', 'foot', [0.14, 0.04, -0.23], [0.06, 0.042, 0.068], { m: 1, k: 0.02 }),
    E('head', 'head', [0, 0.71, 0.26], [0.175, 0.18, 0.175], { k: 0.06 }),
    E('head', 'head', [0.08, 0.665, 0.29], [0.11, 0.1, 0.12], { m: 1, k: 0.07 }),
    E('head', 'muzzle', [0, 0.64, 0.4], [0.085, 0.066, 0.06], { k: 0.07 }),
    E('head', 'cap', [0, 0.855, 0.19], [0.165, 0.105, 0.145], { k: 0.03 }),
    E('head', 'cap', [0.1, 0.83, 0.17], [0.1, 0.095, 0.12], { m: 1, k: 0.04 }),
    E('head', 'cap', [0, 0.72, 0.1], [0.18, 0.18, 0.13], { k: 0.06 }),
    C('earL', 'ear', [0.165, 0.775, 0.21], [0.315, 0.715, 0.22], 0.045, 0.046, { m: 1, k: 0.03, flat: 0.6 }),
    E('t1', 'wool', [0, 0.5, -0.45], [0.08, 0.08, 0.08], { k: 0.05 }),
  ],
  piv: {
    body: [0, 0.4, -0.15],
    chest: [0, 0.5, 0.02],
    head: [0, 0.62, 0.16],
    earL: [0.17, 0.775, 0.2],
    armL: [0.125, 0.32, 0.13],
    legL: [0.135, 0.32, -0.25],
    t1: [0, 0.5, -0.4],
  },
  pose: { sitP: -0.5, sitY: -0.15, soakY: -0.1, dozeY: -0.2, lift: 0.085 },
  fur(c, o) {
    const t = c.t,
      w = min(1, (t.wool || 0) + (t.cap || 0));
    o.len = 0.014 + ss(0.3, 0.7, w) * (0.05 - 0.014 * t.cap);
    o.gain =
      0.1 + ss(0.3, 0.7, w) * (1 - 0.45 * t.cap) * (1 - 0.6 * t.wool * ss(-0.02, 0.22, c.z) * ss(0.42, 0.62, c.y));
  },
  face: {
    eye: { x: 0.098, y: 0.722, r: 0.05, ry: 1.14 },
    nose: { y: 0.662, w: 0.024, h: 0.015, type: 'tri' },
    mouth: { y: 0.642, w: 0.036, type: 'w' },
    cheek: [0.14, 0.655, 0.045],
  },
  coats: SHEEP,
  coat(c, o, i) {
    const p = SHEEP[i],
      t = c.t;
    o.A = col(p.A);
    o.B = col(p.B);
    o.C = col(p.C);
    const w = t.wool + t.cap;
    o.f1 = (0.5 - w) * 0.06;
    o.f2 = t.ear > 0.5 && c.nz > 0.3 ? (c.nz - 0.5) * 0.06 : NO;
    if (t.foot > 0.5) {
      o.f1 = 0.05;
      o.B = mix(col(p.B), col('#5a4038'), 0.55);
    }
  },
};

const CAPY = [
  {
    name: 'russet',
    eye: '#4a2818',
    nose: '#5a3a30',
    line: '#4a2a1e',
    blush: '#ff8a68',
    A: '#a87a56',
    B: '#d2ab84',
    C: '#7d5440',
  },
  {
    name: 'honey',
    eye: '#4a2818',
    nose: '#6a463a',
    line: '#5a3422',
    blush: '#ff8f70',
    A: '#d0a678',
    B: '#edd3a8',
    C: '#9a6e50',
  },
  {
    name: 'cocoa',
    eye: '#8a5528',
    nose: '#3f2a28',
    line: '#2e1a16',
    blush: '#f08570',
    A: '#8a5c46',
    B: '#b98a6c',
    C: '#573630',
  },
];
const capybara = {
  kind: 'quad',
  gait: 'plod',
  height: 0.9,
  crownUp: 0.035,
  cell: 0.039,
  groomFrom: [0, 0.62, 0.66],
  prims: [
    E('body', 'torso', [0, 0.4, -0.24], [0.25, 0.25, 0.31], { k: 0.08 }),
    E('chest', 'torso', [0, 0.42, 0.06], [0.235, 0.235, 0.24], { k: 0.14 }),
    C('armL', 'leg', [0.135, 0.27, 0.13], [0.14, 0.07, 0.15], 0.08, 0.066, { m: 1, k: 0.06 }),
    E('armL', 'foot', [0.142, 0.045, 0.175], [0.07, 0.046, 0.088], { m: 1, k: 0.03 }),
    C('legL', 'leg', [0.145, 0.27, -0.36], [0.15, 0.07, -0.35], 0.092, 0.068, { m: 1, k: 0.06 }),
    E('legL', 'foot', [0.152, 0.045, -0.32], [0.07, 0.046, 0.09], { m: 1, k: 0.03 }),
    E('head', 'head', [0, 0.69, 0.27], [0.185, 0.165, 0.2], { k: 0.08 }),
    E('head', 'head', [0.08, 0.655, 0.3], [0.12, 0.115, 0.14], { m: 1, k: 0.07 }),
    E('head', 'muzzle', [0, 0.65, 0.46], [0.13, 0.12, 0.13], { k: 0.09 }),
    E('head', 'muzzle', [0.062, 0.6, 0.505], [0.088, 0.078, 0.088], { m: 1, k: 0.06 }),
    E('head', 'muzzle', [0.045, 0.71, 0.52], [0.075, 0.055, 0.07], { m: 1, k: 0.05 }),
    E('earL', 'ear', [0.132, 0.845, 0.13], [0.045, 0.052, 0.036], { m: 1, k: 0.045, rot: [0, 0, -0.35] }),
    E('t1', 'torso', [0, 0.42, -0.54], [0.05, 0.05, 0.04], { k: 0.05 }),
  ],
  piv: {
    body: [0, 0.32, -0.26],
    chest: [0, 0.42, -0.02],
    head: [0, 0.56, 0.17],
    earL: [0.14, 0.81, 0.16],
    armL: [0.135, 0.3, 0.13],
    legL: [0.145, 0.28, -0.36],
    t1: [0, 0.42, -0.5],
  },
  pose: { sitP: -0.5, sitY: -0.13, soakY: -0.08, dozeY: -0.185 },
  fur(c, o) {
    const t = c.t;
    o.len = 0.034 + t.torso * 0.016 - t.muzzle * 0.018 - t.ear * 0.022 - t.foot * 0.022 - t.leg * 0.006;
    o.gain = 1 - t.muzzle * 0.7;
  },
  face: {
    eye: { x: 0.142, y: 0.755, r: 0.051, ry: 1.08 },
    nose: { y: 0.705, w: 0.072, h: 0.034, type: 'capy' },
    mouth: { y: 0.6, w: 0.062, type: 'w' },
    cheek: [0.17, 0.665, 0.046],
    lid: 0.27,
  },
  coats: CAPY,
  coat(c, o, i) {
    const p = CAPY[i],
      t = c.t;
    o.f1 = o.f2 = NO;
    const b = max(ss(0.36, 0.2, c.y) * t.torso * 0.8, ss(0.1, 0.7, c.nz) * t.head * 0.45);
    o.A = mix(
      col(p.A),
      col(p.B),
      min(
        1,
        b +
          (c.nz > 0.2
            ? ss(-0.015, 0.03, max(ell(c, 0.142, 0.752, 0.08, 0.07), ell(c, -0.142, 0.752, 0.08, 0.07))) * 0.6
            : 0),
      ),
    );
    o.B = o.C = col(p.C);
    o.A = mix(
      o.A,
      col(p.C),
      max(t.foot * 0.8, t.leg * ss(0.2, 0.06, c.y) * 0.7, t.ear * 0.6, t.muzzle * ss(0.42, 0.56, c.z) * 0.55),
    );
  },
};

const PANDA = [
  {
    name: 'classic',
    eye: '#4a2414',
    nose: '#33211f',
    line: '#33211f',
    blush: '#ff8a70',
    A: '#d9622b',
    B: '#fff4e4',
    C: '#4a2c2c',
    R: '#f2a765',
  },
  {
    name: 'mahogany',
    eye: '#5a2c18',
    nose: '#2e1c1e',
    line: '#2e1c1e',
    blush: '#ff8a78',
    A: '#b04a2e',
    B: '#ffeedd',
    C: '#3f2629',
    R: '#d98f62',
  },
  {
    name: 'honey',
    eye: '#4a2414',
    nose: '#4a2e28',
    line: '#4a2e28',
    blush: '#ff9478',
    A: '#eda04e',
    B: '#fffaf0',
    C: '#7a4c3a',
    R: '#ffdca0',
  },
];
const panda = {
  kind: 'quad',
  gait: 'trot',
  height: 0.85,
  cell: 0.037,
  fine: [0.77, 0.6],
  groomFrom: [0, 0.57, 0.5],
  prims: [
    E('body', 'torso', [0, 0.33, -0.17], [0.205, 0.2, 0.235], { k: 0.08 }),
    E('chest', 'torso', [0, 0.35, 0.04], [0.185, 0.18, 0.175], { k: 0.12 }),
    C('armL', 'leg', [0.11, 0.26, 0.1], [0.118, 0.07, 0.12], 0.07, 0.064, { m: 1, k: 0.05 }),
    E('armL', 'foot', [0.12, 0.046, 0.145], [0.066, 0.047, 0.084], { m: 1, k: 0.03 }),
    C('legL', 'leg', [0.12, 0.26, -0.24], [0.128, 0.07, -0.23], 0.082, 0.066, { m: 1, k: 0.05 }),
    E('legL', 'foot', [0.13, 0.046, -0.2], [0.066, 0.047, 0.084], { m: 1, k: 0.03 }),
    E('head', 'head', [0, 0.62, 0.17], [0.245, 0.195, 0.195], { k: 0.06 }),
    E('head', 'head', [0.13, 0.57, 0.2], [0.135, 0.115, 0.13], { m: 1, k: 0.08 }),
    E('head', 'muzzle', [0, 0.555, 0.355], [0.075, 0.055, 0.055], { k: 0.06 }),
    C('earL', 'ear', [0.175, 0.755, 0.13], [0.235, 0.84, 0.12], 0.078, 0.054, { m: 1, k: 0.04, flat: 0.58 }),
    E('earL', 'ear', [0.205, 0.8, 0.182], [0.045, 0.06, 0.032], { m: 1, k: 0.03, sub: 1, rot: [0, 0, -0.5] }),
    C('t1', 'tail', [0, 0.35, -0.36], [0, 0.38, -0.52], 0.075, 0.1, { k: 0.05 }),
    C('t2', 'tail', [0, 0.38, -0.52], [0, 0.5, -0.68], 0.1, 0.108, { k: 0.02 }),
    C('t3', 'tail', [0, 0.5, -0.68], [0, 0.7, -0.74], 0.108, 0.078, { k: 0.02 }),
  ],
  piv: {
    body: [0, 0.27, -0.18],
    chest: [0, 0.35, -0.02],
    head: [0, 0.48, 0.1],
    earL: [0.18, 0.76, 0.13],
    armL: [0.11, 0.28, 0.1],
    legL: [0.12, 0.27, -0.25],
    t1: [0, 0.35, -0.36],
    t2: [0, 0.38, -0.52],
    t3: [0, 0.5, -0.68],
  },
  pose: { sitP: -0.6, sitY: -0.12, soakY: -0.07, dozeY: -0.14 },
  fur(c, o) {
    const t = c.t;
    o.len = 0.038 + t.tail * 0.018 + t.torso * 0.008 - t.muzzle * 0.02 - t.foot * 0.016;
    if (t.ear > 0.5) o.len = earIn(c, 0.207, 0.8, 0.048, 0.07, 0.5) > 0 ? 0.012 : 0.022;
    if (t.head > 0.4) o.len += 0.016 * ss(0.13, 0.22, abs(c.x));
    o.gain = 1 - 0.9 * t.ear;
  },
  face: {
    eye: { x: 0.124, y: 0.617, r: 0.052, ry: 1.12 },
    nose: { y: 0.586, w: 0.031, h: 0.022, type: 'dog' },
    mouth: { y: 0.55, w: 0.036, type: 'w' },
    cheek: [0.185, 0.553, 0.048],
  },
  coats: PANDA,
  coat(c, o, i) {
    const p = PANDA[i],
      t = c.t,
      ax = abs(c.x);
    o.A = col(p.A);
    o.B = col(p.B);
    o.C = col(p.C);
    o.f1 = o.f2 = NO;
    if (t.tail > 0.4) {
      const u = c.z > -0.6 ? -c.z : 0.6 + (c.y - 0.44) * 0.95;
      o.B = col(p.R);
      o.f1 = bands(u - 0.02, 0.125, 0.46);
      if (c.y > 0.74) o.f2 = c.y - 0.76;
      return;
    }
    if (t.torso + t.leg + t.foot > 0.4) {
      const lg = t.leg + t.foot;
      o.f2 = max(
        0.235 - c.y + 0.1 * ss(0.1, 0.7, c.nz) - 0.05 * ss(0.0, 0.14, abs(c.x)) * (1 - lg),
        (lg - 0.45) * 0.12,
        0.13 - c.y,
      );
      return;
    }
    if (t.ear > 0.4) {
      o.f1 = (c.nz + 0.45) * 0.05;
      o.f2 = earIn(c, 0.207, 0.8, 0.044, 0.066, 0.5);
      return;
    }
    if (c.nz > -0.15) {
      const cheek = ell(c, 0.2 * Math.sign(c.x), 0.575, 0.1, 0.085),
        brow = ell(c, 0.115 * Math.sign(c.x), 0.715, 0.062, 0.036),
        muz = max(ell(c, 0, 0.55, 0.1, 0.075), t.muzzle > 0.3 ? 0.02 : NO);
      o.f1 = max(cheek, brow, muz);
      // warm "tear" stripe running from the eye down past the mouth
      const s = 0.023 - abs(ax - 0.118 - (0.6 - c.y) * 0.12);
      if (c.y < 0.62 && s > -0.03 && muz < 0.012) o.f1 = min(o.f1, -s);
    }
  },
};

export const SPECIES = { cat, dogF, dogP, bunny, duck, sheep, capybara, panda };
export { ss, mix, ell, earIn, staffFur, staffPiv };
