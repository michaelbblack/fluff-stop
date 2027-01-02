// Sunny, Crumpet, Koda, Cocoa and Ranger. Bodies and coats work as the cats' do (cat-sculpt.js); the heads, ears and noses are dogs'.
import { E, C } from './chars-bake.js';
import { sculpt, solid, lit } from './cat-sculpt.js';
import { along } from './cat-friends.js';
import { col, ell, ss, mix } from './chars-species.js';
const { abs, max, min, hypot } = Math,
  NO = -0.2;

/** A dog's skull. len: how far the muzzle stands out, wide: how broad it is, j: cheeks. */
const skull = ({ H, j = 1, len, wide, stop = 1 }) => [
  E('head', 'head', [0, 0.985, -0.03], [0.205 * H, 0.172, 0.195], { k: 0.06 }),
  E('head', 'head', [0.112 * H, 0.89, 0.025], [0.115 * j, 0.108, 0.125], { m: 1, k: 0.09 }),
  C('head', 'head', [0.045, 1.035, 0.125 * stop], [0.13 * H, 1.02, 0.088], 0.044, 0.038, { m: 1, k: 0.05 }),
  C('head', 'bridge', [0, 0.94, 0.125], [0, 0.908, 0.196 + len], 0.058 * wide, 0.047 * wide, { k: 0.04 }),
  E('head', 'muzzle', [0.03 * wide, 0.868, 0.17 + len * 0.72], [0.05 * wide, 0.046, 0.072 + len * 0.42], {
    m: 1,
    k: 0.03,
  }),
  E('head', 'muzzle', [0, 0.822, 0.16 + len * 0.6], [0.045 * wide, 0.032, 0.06 + len * 0.36], { k: 0.03 }),
  E('head', 'head', [0.086 * H, 0.966, 0.2], [0.046, 0.04, 0.05], { m: 1, k: 0.045, sub: 1 }),
];
const tipZ = len => 0.235 + len * 1.1;
/** What every dog's head has in common, for the anatomy and for the face. */
const dogHead = q => ({
  skull: skull(q),
  head: q.H,
  jowl: q.j || 1,
  muz: q.wide,
  noseAt: [0.9, tipZ(q.len)],
  lips: 0.846,
  eyeAt: [0.086 * q.H, 0.966],
});
const dogFace = (q, n = 1) => ({
  cell: 0.0175,
  dog: 1,
  nose: { y: 0.902, w: 0.034 * q.wide ** 0.6 * n, h: 0.0255 * n, d: 0.021 },
  mouth: { y: 0.858, w: 0.046 * q.wide },
});

/* ---------- Sunny: feathers everywhere, and a smile ---------- */
const sq = { H: 1.06, len: 0.1, wide: 1.28, j: 1.08 },
  so = {
    size: 1.06,
    build: 1.06,
    ...dogHead(sq),
    paw: 1.22,
    foot: 1.18,
    coat: 1.15,
    ruff: 1.25,
    ear: {
      hinge: [0.17, 1.09, -0.02],
      fur: 0.026,
      drop: [
        C('earL', 'ear', [0.17, 1.085, -0.03], [0.236, 1.045, -0.015], 0.045, 0.045, { m: 1, k: 0.04 }),
        E('earL', 'ear', [0.264, 0.925, 0.012], [0.034, 0.15, 0.088], { m: 1, k: 0.035, rot: [0.08, 0, 0.13] }),
      ],
    },
    tail: {
      r: 0.05,
      fur: 0.085,
      bush: 1,
      tip: 0.11,
      pts: [
        [0, 0.33, -0.16],
        [0.02, 0.34, -0.28],
        [0.06, 0.39, -0.39],
        [0.11, 0.47, -0.47],
        [0.16, 0.57, -0.51],
        [0.2, 0.68, -0.51],
        [0.22, 0.78, -0.48],
      ],
    },
  };
export const SUNNY = sculpt(so, {
  ...dogFace(sq),
  mood: 'sunny',
  sunny: 0.35,
  eyes: { r: 0.064, up: 0.5, lo: 0.6, tilt: -0.04, slant: -0.16, pupil: 0.72, z: 0.112 },
  whisk: { n: 0, brow: 0 },
  coats: [
    {
      name: 'golden',
      iris: ['#c98544', '#95582a', '#4a2611'],
      nose: '#3a2a28',
      noseDark: '#120b0b',
      lip: '#4a2c24',
      hair: '#fff6e6',
      rim: '#3a2016',
      earHair: '#ffe6c0',
      A: '#e8b06a',
      B: '#ffefd2',
      C: '#c98742',
      skin: '#d9a080',
      lidc: '#dba662',
      tip: '#ffe2ae',
      stray: 0,
      brush: '#ffe9c4',
    },
  ],
  coat(c, r) {
    const p = SUNNY.coats[0],
      t = c.t,
      hd = t.head + t.muzzle + t.bridge;
    solid(p, r);
    const pale = max(
      0.85 * hd * ss(0.9, 0.84, c.y) * ss(-0.1, 0.3, c.nz + 0.3),
      0.75 * t.torso * ss(0.16, 0.05, abs(c.x)) * ss(-0.1, 0.4, c.nz),
      0.55 * t.tail * ss(0.3, 1, along(so, c)),
      0.5 * (t.paw + t.foot),
      0.6 * hd * ss(0.05, 0.02, hypot(abs(c.x) - 0.06, c.y - 1.03)) * ss(0, 0.5, c.nz),
    );
    r.A = mix(mix(col(p.A), col(p.B), pale), col(p.C), 0.8 * t.ear);
  },
});

/* ---------- Crumpet: little legs, low tummy, enormous ears ---------- */
const cq = { H: 1.12, len: 0.065, wide: 1.08, j: 1.14 },
  co = {
    size: 0.9,
    build: 1.22,
    belly: 0.2,
    ...dogHead(cq),
    paw: 1.12,
    foot: 1.16,
    ruff: 1.3,
    ear: { base: [0.145, 1.085, -0.03], tip: [0.268, 1.392, -0.035], r: 0.116, point: 0.019 },
    tail: {
      r: 0.056,
      fur: 0.05,
      pts: [
        [0, 0.31, -0.17],
        [0, 0.325, -0.2],
        [0, 0.34, -0.225],
        [0, 0.355, -0.245],
        [0, 0.37, -0.262],
        [0, 0.385, -0.276],
        [0, 0.4, -0.286],
      ],
    },
  };
export const CRUMPET = sculpt(co, {
  ...dogFace(cq, 0.94),
  mood: 'crumpet',
  sunny: 0.25,
  eyes: { r: 0.066, up: 0.56, lo: 0.64, tilt: 0.02, slant: 0, pupil: 0.74, z: 0.11 },
  whisk: { n: 0, brow: 0 },
  coats: [
    {
      name: 'corgi',
      iris: ['#bd7a3e', '#8a4f26', '#452410'],
      nose: '#2f2528',
      noseDark: '#0f0a0c',
      lip: '#46292a',
      hair: '#fffaf0',
      rim: '#33201a',
      earHair: '#fff0dc',
      A: '#dd8b3c',
      B: '#fff7ea',
      C: '#e0a894',
      skin: '#e0a492',
      lidc: '#d98f48',
      tip: '#ffd8a4',
      stray: 0,
      brush: '#fff7ea',
    },
  ],
  coat(c, r) {
    const p = CRUMPET.coats[0],
      t = c.t,
      ax = abs(c.x),
      hd = t.head + t.muzzle + t.bridge;
    solid(p, r);
    const blaze =
      hd > 0.4 && c.nz > 0 ? min(0.014 + max(0, c.y - 1.02) * 0.1 + max(0, 0.96 - c.y) * 0.55 - ax, 1.13 - c.y) : NO;
    r.f1 = max(
      hd > 0.4 && t.ear < 0.3 ? max(blaze, 0.868 - c.y + ax * 0.12 + min(0, c.nz) * 0.1, t.muzzle - 0.45) : NO,
      t.torso > 0.35 ? max(min(0.15 - ax, (c.nz + 0.25) * 0.15), 0.19 - c.y, c.y - 0.68) : NO,
      t.arm > 0.4 ? ax - 0.26 : NO,
      t.leg > 0.4 ? 0.2 - c.y : NO,
      t.paw + t.foot > 0.4 ? 0.03 : NO,
      t.tail > 0.4 ? (c.nz + 0.3) * -0.08 : NO,
    );
    lit(r, c, co, p);
  },
});

/* ---------- Koda: a ruff like a cloud, and the tail over his back ---------- */
const kq = { H: 1.06, len: 0.085, wide: 1.1, j: 1.14 },
  kd = {
    size: 1.05,
    build: 1.1,
    ...dogHead(kq),
    paw: 1.24,
    foot: 1.2,
    coat: 1.22,
    ruff: 2.1,
    ear: { base: [0.122, 1.1, -0.03], tip: [0.2, 1.318, -0.035], r: 0.09, point: 0.019 },
    tail: {
      r: 0.06,
      fur: 0.07,
      bush: 1,
      tip: 0.1,
      pts: [
        [0, 0.4, -0.17],
        [0.01, 0.49, -0.27],
        [0.02, 0.61, -0.345],
        [0.05, 0.74, -0.35],
        [0.1, 0.83, -0.29],
        [0.14, 0.845, -0.2],
        [0.16, 0.79, -0.135],
      ],
    },
  };
export const KODA = sculpt(kd, {
  ...dogFace(kq, 0.96),
  mood: 'koda',
  eyes: { r: 0.064, up: 0.46, lo: 0.6, tilt: 0.16, slant: 0.02, pupil: 0.5, z: 0.112 },
  whisk: { n: 0, brow: 0 },
  coats: [
    {
      name: 'husky',
      iris: ['#bfe6ff', '#62b4ee', '#24588f'],
      nose: '#2b272d',
      noseDark: '#0d0b0e',
      lip: '#35303a',
      hair: '#ffffff',
      rim: '#1d1a20',
      earHair: '#f4f1ee',
      A: '#66738a',
      B: '#fdfaf6',
      C: '#e0b3ae',
      skin: '#d8aaa6',
      lidc: '#dfe2e8',
      tip: '#cdd8e8',
      stray: 0,
      brush: '#e9ecf2',
    },
  ],
  coat(c, r) {
    const p = KODA.coats[0],
      t = c.t,
      ax = abs(c.x),
      hd = t.head + t.muzzle + t.bridge;
    solid(p, r);
    // darker along the spine and round the mask
    r.A = mix(
      col(p.A),
      col('#3d4658'),
      0.75 * max(t.ear, hd * ss(1.0, 1.1, c.y), t.torso * ss(0.1, 0.02, ax) * ss(-0.3, -0.8, c.nz)),
    );
    const mask =
      hd > 0.4 && c.z > 0.02 && t.ear < 0.3
        ? max(
            0.93 - c.y + ax * 0.12 + min(0, c.nz - 0.2) * 0.2,
            ell(c, 0.088, 0.966, 0.086, 0.08),
            ell(c, -0.088, 0.966, 0.086, 0.08),
            ell(c, 0.072, 1.045, 0.034, 0.032),
            ell(c, -0.072, 1.045, 0.034, 0.032),
          ) - (c.y > 0.93 && ax < 0.022 ? 0.03 : 0)
        : NO;
    r.f1 = max(
      mask,
      t.torso > 0.35
        ? max(min(0.16 - ax, (c.nz + 0.3) * 0.12), (c.y - 0.66) * (c.nz > -0.3 ? 1 : 0) + NO * (c.nz <= -0.3))
        : NO,
      t.arm > 0.4 ? ax - 0.24 : NO,
      t.leg > 0.4 ? 0.19 - c.y : NO,
      t.paw + t.foot > 0.4 ? 0.03 : NO,
      t.tail > 0.4 ? max(along(kd, c) - 0.82, -0.02 + 0.05 * c.nz) * 0.3 : NO,
    );
    lit(r, c, kd, p);
  },
});

/* ---------- Cocoa: broad, sleek and made for water ---------- */
const oq = { H: 1.1, len: 0.09, wide: 1.42, j: 1.14 },
  oo = {
    size: 1.08,
    build: 1.24,
    ...dogHead(oq),
    paw: 1.3,
    foot: 1.28,
    coat: 0.72,
    ear: {
      hinge: [0.17, 1.095, -0.02],
      fur: 0.004,
      drop: [
        C('earL', 'ear', [0.168, 1.1, -0.025], [0.232, 1.07, -0.005], 0.048, 0.044, { m: 1, k: 0.035 }),
        E('earL', 'ear', [0.262, 0.968, 0.026], [0.03, 0.122, 0.09], { m: 1, k: 0.03, rot: [-0.18, 0, 0.1] }),
      ],
    },
    tail: {
      r: 0.056,
      fur: 0.018,
      pts: [
        [0, 0.33, -0.17],
        [0, 0.32, -0.29],
        [0.01, 0.33, -0.39],
        [0.03, 0.37, -0.48],
        [0.05, 0.43, -0.55],
        [0.07, 0.5, -0.6],
        [0.08, 0.57, -0.63],
      ],
    },
  };
export const COCOA = sculpt(oo, {
  ...dogFace(oq, 1.06),
  mood: 'cocoa',
  sunny: 0.15,
  eyes: { r: 0.064, up: 0.42, lo: 0.58, tilt: -0.08, slant: -0.18, pupil: 0.6, z: 0.112 },
  whisk: { n: 0, brow: 0 },
  coats: [
    {
      name: 'chocolate',
      iris: ['#dca45a', '#a8682e', '#532c12'],
      nose: '#5a3428',
      noseDark: '#26130f',
      lip: '#3a1d16',
      hair: '#e9d2bd',
      rim: '#2c1510',
      earHair: '#c08a62',
      A: '#7d4a2e',
      B: '#a5704a',
      C: '#5f3520',
      skin: '#8a5a48',
      lidc: '#7a482e',
      tip: '#c08a5c',
      stray: 0,
    },
  ],
  coat(c, r) {
    const p = COCOA.coats[0],
      t = c.t,
      hd = t.head + t.muzzle + t.bridge;
    solid(p, r);
    const warm = max(
      0.75 * hd * ss(0.9, 0.84, c.y) * ss(0, 0.4, c.nz),
      0.7 * hd * ss(0.045, 0.02, hypot(abs(c.x) - 0.06, c.y - 1.035)) * ss(0, 0.5, c.nz),
      0.5 * t.torso * ss(0.15, 0.04, abs(c.x)) * ss(0, 0.4, c.nz),
      0.4 * (t.paw + t.foot),
    );
    r.A = mix(mix(col(p.A), col(p.B), warm), col(p.C), 0.85 * t.ear);
  },
});

/* ---------- Ranger: tall, all ears, and looking after everybody ---------- */
const rq = { H: 1.02, len: 0.135, wide: 1.14, j: 1 },
  ro = {
    size: 1.14,
    build: 1.06,
    ...dogHead(rq),
    paw: 1.16,
    foot: 1.14,
    coat: 1.05,
    ruff: 1.4,
    ear: { base: [0.112, 1.1, -0.03], tip: [0.186, 1.43, -0.02], r: 0.1, point: 0.019 },
    tail: {
      r: 0.052,
      fur: 0.06,
      bush: 1,
      tip: 0.12,
      pts: [
        [0, 0.31, -0.16],
        [0.01, 0.25, -0.26],
        [0.03, 0.2, -0.36],
        [0.05, 0.18, -0.46],
        [0.07, 0.2, -0.55],
        [0.09, 0.26, -0.62],
        [0.1, 0.34, -0.66],
      ],
    },
  };
export const RANGER = sculpt(ro, {
  ...dogFace(rq, 1.02),
  mood: 'ranger',
  eyes: { r: 0.063, up: 0.46, lo: 0.6, tilt: 0.1, slant: -0.04, pupil: 0.66, z: 0.11 },
  whisk: { n: 0, brow: 0 },
  coats: [
    {
      name: 'german shepherd',
      iris: ['#b87838', '#7c481c', '#38200c'],
      nose: '#232024',
      noseDark: '#0a090a',
      lip: '#241c1d',
      hair: '#d8c8b4',
      rim: '#140f10',
      earHair: '#d9b184',
      A: '#c48a4e',
      B: '#2a2325',
      C: '#a9786a',
      skin: '#9a6c60',
      lidc: '#4a372c',
      tip: '#d8b27e',
      stray: 0,
      brush: '#2a2325',
    },
  ],
  coat(c, r) {
    const p = RANGER.coats[0],
      t = c.t,
      ax = abs(c.x),
      hd = t.head + t.muzzle + t.bridge;
    solid(p, r);
    const pale = max(
      0.7 * hd * ss(0.1, 0.17, ax) * ss(0.95, 0.86, c.y),
      0.95 * hd * ss(0.032, 0.014, hypot(ax - 0.062, (c.y - 1.042) * 1.2)) * ss(0, 0.5, c.nz),
      0.6 * t.torso * ss(-0.1, 0.5, c.nz),
      0.45 * (t.paw + t.foot),
    );
    r.A = mix(col(p.A), col('#f0cf9c'), pale);
    r.f1 = max(
      hd > 0.4 && t.ear < 0.3
        ? max(
            c.nz > -0.5 ? max(ell(c, 0, 0.87, 0.118, 0.09), c.z - 0.225 + (c.y > 0.95 ? 0.95 - c.y : 0)) : NO,
            min(0.03 - ax + (c.y - 1.0) * 0.1, c.y - 0.92),
            min(c.y - 1.062 + ax * 0.25, 0.06),
            c.nz < -0.2 ? c.y - 0.9 : NO,
          ) * 0.6
        : NO,
      t.torso > 0.35 ? (-0.25 - c.nz) * 0.15 + (c.y - 0.4) * 0.1 : NO,
      t.arm > 0.4 ? 0.19 - ax : NO,
      t.tail > 0.4 ? max(c.ny * 0.06 - 0.01, (along(ro, c) - 0.72) * 0.4) : NO,
    );
    if (t.ear > 0.4) r.f1 = 0.05;
    lit(r, c, ro, p);
  },
});
