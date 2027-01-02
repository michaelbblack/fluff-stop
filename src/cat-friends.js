// Marmalade, Patches and Juniper. The same anatomy as Bee, PJ and Kiko (cat-sculpt.js), with a build, a face and a coat of their own.
import { sculpt, solid, lit } from './cat-sculpt.js';
import { col, ell, ss, mix } from './chars-species.js';
const { abs, max, min, sin, cos, hypot, PI } = Math,
  NO = -0.2;
/** Stripes across u: how far inside one, in metres. */
export const bands = (u, period, duty) => ((cos((u / period) * 2 * PI) - cos(duty * PI)) * period) / 6.3;
/** How far along the tail, 0..1. */
export const along = (o, c) => {
  const q = o.tail.pts;
  let b = 9,
    u = 0;
  for (let i = 0; i < q.length - 1; i++) {
    const [ax, ay, az] = q[i],
      d = [q[i + 1][0] - ax, q[i + 1][1] - ay, q[i + 1][2] - az],
      l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2,
      h = max(0, min(1, ((c.x - ax) * d[0] + (c.y - ay) * d[1] + (c.z - az) * d[2]) / l)),
      e = hypot(c.x - ax - d[0] * h, c.y - ay - d[1] * h, c.z - az - d[2] * h);
    if (e < b) {
      b = e;
      u = (i + h) / (q.length - 1);
    }
  }
  return u;
};
/** A patch with a soft wavy edge. */
const patch = (c, x, y, z, r) =>
  r - hypot(c.x - x, c.y - y, c.z - z) + 0.014 * sin(c.x * 31 + c.y * 23) * cos(c.z * 27 + c.y * 9);

/* ---------- Marmalade: round, slow and pleased ---------- */
const mo = {
  size: 1.02,
  build: 1.26,
  belly: 0.15,
  head: 1.16,
  jowl: 1.28,
  muz: 1.16,
  paw: 1.28,
  foot: 1.22,
  coat: 1.1,
  ear: { base: [0.142, 1.065, -0.03], tip: [0.262, 1.268, -0.04], r: 0.094, point: 0.019 },
  tail: {
    r: 0.052,
    fur: 0.034,
    pts: [
      [0, 0.28, -0.17],
      [0.04, 0.24, -0.28],
      [0.1, 0.25, -0.38],
      [0.18, 0.32, -0.44],
      [0.25, 0.43, -0.45],
      [0.28, 0.55, -0.42],
      [0.25, 0.65, -0.37],
    ],
  },
};
export const MARMALADE = sculpt(mo, {
  cell: 0.0175,
  mood: 'marmalade',
  eyes: { r: 0.077, up: 0.34, lo: 0.66, tilt: 0.06, slant: -0.05, pupil: 0.72 },
  mouth: {},
  whisk: { n: 9, len: 0.2, brow: 3, browLen: 0.12 },
  coats: [
    {
      name: 'orange tabby',
      iris: ['#c5cf6a', '#86a545', '#41561f'],
      nose: '#e88e88',
      noseDark: '#a8564f',
      lip: '#a5614e',
      hair: '#fffaf0',
      rim: '#5a2a1c',
      earHair: '#f7e2c8',
      A: '#eb9a3e',
      B: '#fff0da',
      C: '#c05f1c',
      skin: '#e0a08c',
      lidc: '#e29a4c',
      tip: '#ffd9a0',
      stray: 0,
    },
  ],
  coat(c, r) {
    const p = MARMALADE.coats[0],
      t = c.t,
      ax = abs(c.x),
      hd = t.head + t.muzzle + t.bridge;
    solid(p, r);
    const chin = hd > 0.4 && c.nz > -0.2 ? max(ell(c, 0, 0.832, 0.1, 0.05), 0.83 - c.y - ax * 0.1) : NO,
      bib = t.torso > 0.35 ? min(0.1 - ax + 0.02 * sin(c.y * 21), (c.nz + 0.1) * 0.1) : NO;
    r.f1 = max(chin, bib, t.foot + t.paw > 0.5 ? 0.03 : NO);
    // rings of pale fur round the eyes
    r.A = mix(
      r.A,
      col('#ffd79a'),
      0.7 * hd * ss(0.055, 0.02, abs(hypot(ax - 0.115, c.y - 0.93) - 0.075)) * ss(0, 0.5, c.nz),
    );
    let s = NO;
    if (hd > 0.5 && t.ear < 0.4) {
      const top = c.y - 1.01;
      if (c.z > -0.12) s = min(max(0.0125 - ax, 0.0115 - abs(ax - 0.046 - max(0, top) * 0.35)), top * 2);
      if (ax > 0.15) s = max(s, min(bands(c.y + ax * 0.25, 0.066, 0.4), ax - 0.155));
      if (c.z < -0.1) s = max(s, min(bands(c.y, 0.085, 0.42), -0.1 - c.z));
    }
    if (t.tail > 0.5) s = bands(along(mo, c) * 0.62, 0.09, 0.45);
    if (t.torso > 0.4 && c.nz < 0.4) s = bands(c.y + ax * 0.12, 0.085, 0.42);
    if (t.leg > 0.5) s = bands(c.y + 0.01, 0.07, 0.42);
    if (t.arm > 0.4) s = bands(ax + 0.03, 0.062, 0.42);
    r.f2 = min(s, -r.f1);
    if (t.tail > 0.5 && along(mo, c) > 0.9) r.f2 = 0.03;
    lit(r, c, mo, p);
  },
});
MARMALADE.coats[0].brush = '#c05f1c';

/* ---------- Patches: small, neat and quick with flowers ---------- */
const po = {
  size: 0.96,
  build: 0.92,
  head: 1.03,
  jowl: 1.04,
  muz: 0.94,
  paw: 1.06,
  foot: 1.04,
  ear: { base: [0.128, 1.07, -0.03], tip: [0.25, 1.308, -0.045], r: 0.094, point: 0.019 },
  tail: {
    r: 0.036,
    fur: 0.03,
    pts: [
      [0, 0.28, -0.13],
      [-0.02, 0.27, -0.24],
      [-0.06, 0.33, -0.33],
      [-0.1, 0.44, -0.38],
      [-0.11, 0.57, -0.38],
      [-0.07, 0.69, -0.35],
      [0, 0.77, -0.33],
    ],
  },
};
export const PATCHES = sculpt(po, {
  cell: 0.0175,
  mood: 'patches',
  sunny: 0.1,
  eyes: { r: 0.08, up: 0.72, lo: 0.74, tilt: 0.13, slant: 0.06, pupil: 0.74 },
  mouth: {},
  whisk: { n: 9, len: 0.19, brow: 4, browLen: 0.13 },
  coats: [
    {
      name: 'calico',
      iris: ['#f2c65c', '#cc8a2c', '#6d4212'],
      nose: '#eb9a9c',
      noseDark: '#a8606a',
      lip: '#96625c',
      hair: '#fffaf2',
      rim: '#3a2420',
      earHair: '#fff3e4',
      A: '#fff6ea',
      B: '#e88f35',
      C: '#3d3237',
      skin: '#e2a49c',
      lidc: '#f3dcc2',
      tip: '#fff0da',
      stray: 0,
    },
  ],
  coat(c, r) {
    const p = PATCHES.coats[0],
      t = c.t,
      hd = t.head + t.bridge + t.muzzle;
    solid(p, r);
    r.f1 = max(
      patch(c, 0.16, 1.02, 0.08, 0.185),
      patch(c, -0.2, 0.5, -0.1, 0.12),
      patch(c, 0.15, 0.24, -0.1, 0.11),
      patch(c, 0.33, 0.49, 0.03, 0.05),
      t.tail > 0.5 ? bands(along(po, c) * 0.6 - 0.05, 0.3, 0.5) : NO,
    );
    r.f2 = max(
      patch(c, -0.17, 1.1, 0.06, 0.165),
      patch(c, 0.1, 0.56, -0.17, 0.1),
      patch(c, -0.13, 0.14, 0, 0.06),
      t.tail > 0.5 ? bands(along(po, c) * 0.6 - 0.2, 0.3, 0.45) : NO,
    );
    if (hd > 0.4 && t.ear < 0.4) {
      // a clean white face below, and white between the two patches
      const face = min(c.y - 0.885 - abs(c.x) * 0.1, abs(c.x) - 0.028 + max(0, c.y - 1.04) * 0.4);
      r.f1 = min(r.f1, face);
      r.f2 = min(r.f2, face);
    }
    if (t.ear > 0.4) {
      r.f1 = c.x > 0 ? 0.05 : NO;
      r.f2 = NO;
      if (c.x < 0) r.A = col(p.C);
      lit(r, c, po, p);
    }
  },
});
PATCHES.coats[0].brush = '#e88f35';

/* ---------- Juniper: long, light and quiet ---------- */
const uo = {
  size: 1.03,
  build: 0.84,
  head: 0.94,
  jowl: 0.84,
  muz: 0.9,
  paw: 0.92,
  foot: 1.06,
  coat: 0.8,
  ear: { base: [0.128, 1.055, -0.03], tip: [0.3, 1.292, -0.045], r: 0.118, point: 0.014 },
  tail: {
    r: 0.03,
    fur: 0.022,
    pts: [
      [0, 0.28, -0.12],
      [0.04, 0.22, -0.24],
      [0.1, 0.21, -0.36],
      [0.17, 0.28, -0.45],
      [0.22, 0.42, -0.48],
      [0.23, 0.58, -0.46],
      [0.19, 0.72, -0.41],
    ],
  },
};
export const JUNIPER = sculpt(uo, {
  cell: 0.015,
  mood: 'juniper',
  eyes: { r: 0.077, up: 0.56, lo: 0.7, tilt: 0.2, slant: 0.12, pupil: 0.58 },
  mouth: {},
  whisk: { n: 9, len: 0.19, brow: 3, browLen: 0.12 },
  coats: [
    {
      name: 'siamese',
      iris: ['#9fd4ff', '#4a9be6', '#1d4c8f'],
      nose: '#5e4640',
      noseDark: '#2c1f1d',
      lip: '#3c2a27',
      hair: '#f6eee4',
      rim: '#241715',
      earHair: '#d9c5b0',
      A: '#f3e3ca',
      B: '#54392f',
      C: '#54392f',
      skin: '#a67a6c',
      lidc: '#5d4136',
      tip: '#ead2b0',
      stray: 0,
      brush: '#54392f',
    },
  ],
  coat(c, r) {
    const p = JUNIPER.coats[0],
      t = c.t,
      hd = t.head + t.muzzle + t.bridge,
      mask = hd * ss(0.16, 0.07, hypot(c.x * 0.92, (c.y - 0.885) * 0.95)) * ss(-0.05, 0.35, c.nz),
      points = max(
        mask,
        t.ear,
        t.paw + t.foot,
        t.tail * ss(0.05, 0.4, along(uo, c)),
        t.arm * ss(0.2, 0.32, abs(c.x)),
        t.leg * ss(0.24, 0.1, c.y),
      );
    solid(p, r);
    r.A = mix(mix(col(p.A), col('#dcbf9a'), 0.6 * t.torso * ss(0.2, -0.6, c.nz)), col(p.B), min(1, points * 0.96));
    lit(r, c, uo, p);
  },
});
