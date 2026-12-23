// The cast. Rest pose, metres, facing +Z, +X = the animal's left. Every coat is: colour A, B over it where f1>0, C over that where f2>0
// (f1/f2 are approximate signed distances in metres, thresholded per pixel so markings stay crisp on a light mesh).
import * as THREE from 'three';
import { E, C } from './chars-bake.js';
const cache = {}; export const col = h => cache[h] || (cache[h] = new THREE.Color(h).toArray());
const { abs, sin, cos, hypot, max, min, PI } = Math, NO = -.2;
const ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const blob = (c, x, y, z, r, w = 1) => r - hypot(c.x - x, c.y - y, (c.z - z) * w) + .018 * sin(c.x * 31 + c.y * 23) * cos(c.z * 27 + c.y * 9);
const ell = (c, x, y, rx, ry) => (1 - hypot((c.x - x) / rx, (c.y - y) / ry)) * min(rx, ry); // projected from the front
const bands = (u, period, duty) => (cos(u / period * 2 * PI) - cos(duty * PI)) * period / 6.3;
// inner ear: a tilted ellipse seen from the front, leaving a furry rim
const earIn = (c, x, y, rx, ry, a) => { if (c.t.ear < .35) return NO; const dx = abs(c.x) - x, dy = c.y - y, ca = cos(a), sa = sin(a), u = dx * ca - dy * sa, v = dx * sa + dy * ca; return min((1 - hypot(u / (rx * (1 - .45 * v / ry)), v / ry)) * rx, c.nz * .1, (c.t.ear - .5) * .1); };
const catEar = c => earIn(c, .208, 1.135, .062, .11, .3), pupEar = c => earIn(c, .2, 1.15, .055, .105, .28);

// ---------------------------------------------------------------- staff
const staffBody = o => [
  E('body', 'torso', [0, .34, 0], [.205, .19, .185], { k: .08 }),
  E('chest', 'torso', [0, .53, 0], [.17, .17, .15], { k: .12 }),
  // arms are modelled held out (clean armpits), chars.js rests them at the sides
  C('armL', 'arm', [.135, .6, .01], [.265, .525, .025], .062, .06, { m: 1, k: .045 }),
  C('foreL', 'arm', [.265, .525, .025], [.36, .468, .045], .06, .065, { m: 1, k: .03 }),
  E('foreL', 'paw', [.38, .455, .05], [.074, .072, .078], { m: 1, k: .03 }),
  C('legL', 'leg', [.105, .27, 0], [.115, .1, .012], .1, .09, { m: 1, k: .05 }),
  E('legL', 'foot', [.12, .058, .058], [.088, .06, .128], { m: 1, k: .04 }),
];
const staffPiv = { body: [0, .3, 0], chest: [0, .44, 0], head: [0, .68, 0], earL: [.2, 1.08, 0], armL: [.135, .6, .01], foreL: [.265, .525, .025], legL: [.1, .27, 0], t1: [0, .27, -.16], t2: [0, .3, -.33], t3: [0, .43, -.43] };
const staffFur = (c, o) => {
  let l = .03; const t = c.t;
  l = l * (1 - t.head) + .036 * t.head; l += t.tail * .018 + t.ear * -.018 - (t.paw + t.foot) * .012;
  if (catEar(c) > 0) l *= .4;
  if (t.torso > .4) l = .014; // under the apron
  if (t.head > .3 && c.y < .98 && c.nz < .75) l += .02 * ss(.12, .24, abs(c.x)) * t.head; // cheek ruff
  o.len = l; o.gain = .5 * (1 - t.torso) * (1 - .7 * t.arm) * (1 - .6 * t.leg);
};

const CATCOAT = [
  { name: 'orange tabby', eye: '#6fae3f', nose: '#f08a8f', line: '#6b3320', blush: '#ff7d62', A: '#f7a545', B: '#fff1dc', C: '#d9661c' },
  { name: 'tuxedo', eye: '#b8d84a', nose: '#f59aa4', line: '#33272e', blush: '#ff9aa8', A: '#4a4552', B: '#fffaf2', C: '#4a4552', arc: '#ffe9c4' },
  { name: 'calico', eye: '#d99a2e', nose: '#f59aa4', line: '#4a2f2a', blush: '#ff9a9a', A: '#fff6ea', B: '#f29a3e', C: '#54434a' },
  { name: 'siamese', eye: '#4fa8f0', nose: '#8a6660', line: '#33211f', blush: '#f2a08c', A: '#fbedd6', B: '#7d5a4c', C: '#7d5a4c' },
];
const cat = {
  kind: 'staff', height: 1.33, cell: .035, fine: [1.12, .55], groomFrom: [0, .8, .3],
  prims: [...staffBody(),
    E('head', 'head', [0, .92, .01], [.315, .255, .265], { k: .06 }), E('head', 'head', [.15, .835, .07], [.17, .145, .165], { m: 1, k: .1 }),
    E('head', 'muzzle', [.046, .8, .245], [.072, .052, .058], { m: 1, k: .05 }), E('head', 'muzzle', [0, .765, .215], [.06, .04, .06], { k: .05 }),
    C('earL', 'ear', [.172, 1.075, 0], [.24, 1.252, -.01], .128, .032, { m: 1, k: .06, flat: .56 }), E('earL', 'ear', [.207, 1.13, .082], [.055, .085, .04], { m: 1, k: .03, sub: 1, rot: [0, 0, -.3] }),
    C('t1', 'tail', [0, .28, -.15], [0, .3, -.33], .05, .048, { k: .05 }), C('t2', 'tail', [0, .3, -.33], [0, .43, -.43], .048, .05, { k: .02 }), C('t3', 'tail', [0, .43, -.43], [0, .63, -.4], .05, .056, { k: .02 }),
  ],
  piv: staffPiv, fur: staffFur,
  face: { eye: { x: .142, y: .893, r: .066, ry: 1.14 }, nose: { y: .826, w: .025, h: .017, type: 'tri' }, mouth: { y: .806, w: .044, type: 'w' }, cheek: [.215, .815, .06], whisk: .8 },
  coats: CATCOAT,
  coat(c, o, i) {
    const p = CATCOAT[i], t = c.t, back = c.z < 0 ? 1 : 0; o.A = col(p.A); o.B = col(p.B); o.C = col(p.C);
    const muz = max(ell(c, 0, .795, .125, .078), ell(c, 0, .75, .19, .055)) - (c.nz < .1 ? .1 : 0), belly = c.nz > 0 && t.torso > .3 ? .11 - abs(c.x) : NO, pink = catEar(c);
    if (i === 0) {
      o.f1 = max(muz, belly, abs(c.x) - .345, t.foot > .4 ? .02 : NO, t.tail > .5 && c.y > .58 ? (c.y - .6) : NO);
      if (t.ear > .5 && pink > 0) { o.B = col('#ffc3b0'); o.f1 = pink; }
      let s = NO;
      if (t.head > .5) { const top = c.y - .955; if (c.z > -.1) s = min(max(.019 - abs(c.x), .019 - abs(abs(c.x) - .072 - max(0, top) * .1)), top * 3 - .02); if (c.nz < .7) s = max(s, min(bands(c.y, .092, .42), max(abs(c.x) - .225, -.1 - c.z))); }
      if (t.tail > .5) s = bands(c.z < -.38 ? c.y : -c.z, .1, .45);
      if (t.torso > .4 && c.nz < .35) s = bands(c.y, .1, .42);
      if (t.leg > .5) s = bands(c.y + .01, .095, .4); if (t.arm > .4) s = bands(abs(c.x) + .035, .085, .42);
      o.f2 = min(s, -o.f1);
    } else if (i === 1) {
      const blaze = min(.03 + max(0, .9 - c.y) * .35 - abs(c.x), 1.06 - c.y); // white between the eyes, widening to the muzzle
      o.f1 = max(muz + .012, c.nz > .2 && t.head > .5 ? blaze : NO, belly + .01, t.paw > .4 ? .02 : NO, t.foot > .4 ? .02 : NO, t.tail > .5 ? c.y - .57 : NO); o.f2 = NO;
      if (t.ear > .5 && pink > 0) { o.B = col('#d58f98'); o.f1 = pink; }
    } else if (i === 2) {
      o.f1 = max(blob(c, .23, 1.06, .06, .185), blob(c, -.2, .5, -.1, .13), blob(c, .17, .28, -.12, .13), t.tail > .5 ? bands(c.y - .1, .34, .5) : NO);
      o.f2 = max(blob(c, -.235, 1.08, .02, .185), blob(c, .1, .56, -.17, .11), t.tail > .5 ? bands(c.y - .27, .34, .45) : NO);
      if (c.nz > .4 && t.head > .4) { o.f1 = min(o.f1, c.y - .935 + abs(c.x) * .15); o.f2 = min(o.f2, c.y - .935 + abs(c.x) * .15); }
      if (t.ear > .4) { if (c.x > 0) o.f1 = .05; else o.f2 = .05; }
      if (t.ear > .5 && pink > 0) { o.f1 = o.f2 = pink; o.B = o.C = col('#ffbcb4'); }
    } else {
      const m = ss(.17, .02, hypot(c.x * .8, (c.y - .83) * 1.05)) * ss(.05, .5, c.nz) * t.head + t.muzzle; o.f1 = o.f2 = NO;
      const e = max(t.ear, (t.paw + t.foot) * 1.0, t.tail * ss(-.15, -.4, c.z), t.arm * ss(.24, .34, abs(c.x)), t.leg * ss(.24, .1, c.y)); o.A = mix(col(p.A), col(p.B), min(1, max(m * .8, e * .95)));
      if (pink > 0) { o.f1 = pink; o.B = col('#d9a392'); }
    }
  },
};

const DOGCOAT = [
  { name: 'golden', eye: '#7a4420', nose: '#3a2622', line: '#5a3020', blush: '#ff8a68', A: '#f3bf7a', B: '#ffefd0', C: '#dd9c56' },
  { name: 'corgi', eye: '#7a4420', nose: '#33262a', line: '#5a3020', blush: '#ff8f74', A: '#efa04c', B: '#fff7ea', C: '#efa04c' },
  { name: 'husky', eye: '#58b8f5', nose: '#2e2a33', line: '#3b3644', blush: '#ff9fa6', A: '#8390a6', B: '#fdfaf6', C: '#66738c' },
  { name: 'chocolate', eye: '#a8682e', nose: '#4a2a24', line: '#3a1d16', blush: '#f08a6c', A: '#8f5a3c', B: '#c08a62', C: '#7a4630' },
  { name: 'german shepherd', eye: '#6b3d18', nose: '#1f1a1e', line: '#2a1e20', blush: '#e88a60', A: '#cf9a62', B: '#2f272b', C: '#f0d3a4' },
];
const dogPrims = floppy => [...staffBody(),
  E('head', 'head', [0, .93, 0], [.29, .255, .255], { k: .06 }), E('head', 'head', [.13, .84, .06], [.16, .14, .16], { m: 1, k: .1 }),
  E('head', 'muzzle', [0, .815, .27], [.108, .078, .105], { k: .07 }), E('head', 'muzzle', [.046, .79, .315], [.066, .056, .06], { m: 1, k: .04 }), E('head', 'muzzle', [0, .752, .265], [.062, .042, .075], { k: .04 }),
  ...(floppy ? [E('earL', 'ear', [.272, 1.03, -.01], [.085, .07, .09], { m: 1, k: .06 }), C('earL', 'ear', [.305, 1.01, .005], [.365, .79, .04], .07, .088, { m: 1, k: .05, flat: .85 })]
    : [C('earL', 'ear', [.175, 1.1, 0], [.228, 1.28, -.005], .1, .042, { m: 1, k: .06, flat: .6 }), E('earL', 'ear', [.195, 1.15, .072], [.045, .08, .036], { m: 1, k: .03, sub: 1, rot: [0, 0, -.3] })]),
  C('t1', 'tail', [0, .29, -.14], [0, .37, -.29], .058, .066, { k: .05 }), C('t2', 'tail', [0, .37, -.29], [0, .5, -.35], .066, .07, { k: .02 }), C('t3', 'tail', [0, .5, -.35], [0, .61, -.29], .07, .056, { k: .02 }),
];
const dogBase = {
  kind: 'staff', cell: .037, groomFrom: [0, .84, .36], fur: staffFur, coats: DOGCOAT,
  face: { eye: { x: .127, y: .925, r: .06, ry: 1.12 }, nose: { y: .857, w: .043, h: .03, type: 'dog' }, mouth: { y: .792, w: .056, type: 'w', tongue: 1 }, cheek: [.2, .835, .056], brow: 1 },
  coat(c, o, i) {
    const p = DOGCOAT[i], t = c.t; o.A = col(p.A); o.B = col(p.B); o.C = col(p.C); o.f1 = o.f2 = NO;
    const muz = t.muzzle > .2 ? .02 : ell(c, 0, .79, .2, .095) - (c.nz < .1 ? .1 : 0), belly = c.nz > 0 && t.torso > .3 ? .12 - abs(c.x) : NO, feet = max(t.paw > .4 ? .02 : NO, t.foot > .4 ? .02 : NO), pink = pupEar(c);
    const blaze = c.nz > .1 && t.head > .3 ? min(.026 + max(0, c.y - .98) * .12 + max(0, .92 - c.y) * .5 - abs(c.x), 1.12 - c.y) : NO;
    if (i === 0) { o.A = mix(col(p.A), col(p.B), max(ss(-.02, .05, muz) * .8, ss(0, .06, belly) * .8, t.tail * .5 * ss(.1, -.5, c.ny))); o.A = mix(o.A, col(p.C), t.ear * .75); }
    if (i === 1) { o.f1 = max(muz, blaze, belly, feet, t.tail > .5 ? c.y - .56 : NO, t.arm > .4 ? abs(c.x) - .3 : NO); if (pink > 0) { o.f1 = pink; o.B = col('#ffc9b4'); } }
    if (i === 2) {
      const mask = c.nz > -.1 && t.head + t.muzzle > .3 ? max(muz, .895 - c.y + .02, ell(c, .125, .925, .1, .1), ell(c, -.125, .925, .1, .1), ell(c, .1, 1.03, .042, .036), ell(c, -.1, 1.03, .042, .036)) : NO;
      o.f1 = max(mask, t.head + t.muzzle > .3 ? .85 - c.y : NO, belly, feet, t.arm > .4 ? abs(c.x) - .28 : NO, t.leg > .4 ? .17 - c.y : NO, t.tail > .5 ? c.ny < -.2 ? .02 : c.y - .58 : NO); if (pink > 0) { o.f1 = pink; o.B = col('#f0c3c0'); }
    }
    if (i === 4) { // tan, with the black saddle, mask, ears and tail tip of a shepherd
      const back = t.torso > .3 ? max(.05 - c.nz * .22 + (c.y - .42) * .12, NO) : NO, tan = max(ss(-.02, .05, ell(c, .112, 1.015, .042, .034)), ss(-.02, .05, ell(c, -.112, 1.015, .042, .034))) * t.head;
      const muzzle = c.nz > -.1 && t.head + t.muzzle > .3 ? max(t.muzzle > .2 ? .03 : NO, ell(c, 0, .815, .155, .10), min(.05 - abs(c.x), .98 - c.y)) : NO, cap = t.head > .3 ? max(c.y - 1.12 - c.nz * .1, c.nz < .1 ? c.y - .9 - c.nz * .5 : NO, min(.045 - abs(c.x) + (c.y - 1.02) * .25, c.y - .97)) : NO;
      o.A = mix(mix(col(p.A), col(p.C), max(ss(-.01, .06, belly) * .8, ss(0, .05, feet) * .5, ss(.02, .12, abs(c.x) - .1) * (t.head > .3 && c.y < .86 ? .55 : 0))), col(p.C), tan * .9);
      o.f1 = max(back, muzzle, cap, t.tail > .5 ? max(-.05 - c.ny * .1 + (c.y - .47) * .4, c.y - .55) : NO, t.arm > .4 ? .05 - abs(c.x) + .16 : NO); if (t.ear > .4) o.f1 = .05; if (pink > 0) { o.f1 = pink; o.B = col('#a9786a'); }
    }
    if (i === 3) { o.A = mix(col(p.A), col(p.B), max(ss(-.02, .06, muz) * .75, ss(0, .06, belly) * .5, max(ss(-.01, .03, ell(c, .115, 1.01, .05, .035)), ss(-.01, .03, ell(c, -.115, 1.01, .05, .035))) * t.head * .7)); o.A = mix(o.A, col(p.C), t.ear * .8); }
  },
};
const dogF = { ...dogBase, height: 1.24, prims: dogPrims(true), piv: { ...staffPiv, earL: [.25, 1.05, 0], t1: [0, .28, -.14], t2: [0, .37, -.29], t3: [0, .5, -.35] } };
const dogP = { ...dogBase, height: 1.34, fine: [1.13, .55], prims: dogPrims(false), piv: { ...staffPiv, earL: [.18, 1.09, 0], t1: [0, .28, -.14], t2: [0, .37, -.29], t3: [0, .5, -.35] } };

// ---------------------------------------------------------------- guests
const BUN = [
  { name: 'cream', eye: '#5a3424', nose: '#f58f9c', line: '#7a4a42', blush: '#ff8f96', A: '#fff3e2', B: '#ffffff', C: '#ffbdbd' },
  { name: 'cinnamon', eye: '#4a2818', nose: '#e88a88', line: '#5a3020', blush: '#ff8a70', A: '#d2a27a', B: '#fff1de', C: '#f7b9a4' },
  { name: 'dutch blue', eye: '#4a2c34', nose: '#f08f9c', line: '#4a3a44', blush: '#ff9aa8', A: '#9f9aaa', B: '#fffaf5', C: '#f3b6c0' },
];
const bunny = {
  kind: 'quad', gait: 'hop', height: .8, cell: .033, groomFrom: [0, .5, .42],
  prims: [
    E('body', 'torso', [0, .27, -.13], [.235, .235, .27], { k: .08 }), E('chest', 'torso', [0, .3, .06], [.175, .19, .16], { k: .12 }),
    E('legL', 'leg', [.165, .19, -.16], [.115, .15, .17], { m: 1, k: .06 }), E('legL', 'foot', [.165, .05, -.04], [.066, .05, .15], { m: 1, k: .04 }),
    C('armL', 'arm', [.085, .24, .13], [.088, .06, .17], .062, .056, { m: 1, k: .05 }), E('armL', 'paw', [.09, .046, .185], [.058, .046, .075], { m: 1, k: .03 }),
    E('head', 'head', [0, .555, .14], [.225, .195, .2], { k: .06 }), E('head', 'head', [.105, .5, .19], [.13, .115, .13], { m: 1, k: .08 }), E('head', 'muzzle', [.034, .492, .315], [.054, .04, .045], { m: 1, k: .045 }),
    C('earL', 'ear', [.085, .7, .1], [.15, 1.07, .03], .056, .06, { m: 1, k: .05, flat: .6 }), E('earL', 'ear', [.122, .92, .112], [.034, .19, .036], { m: 1, k: .03, sub: 1, rot: [-.18, 0, -.17] }),
    E('t1', 'tail', [0, .3, -.41], [.085, .085, .085], { k: .03 }),
  ],
  piv: { body: [0, .2, -.12], chest: [0, .28, 0], head: [0, .4, .1], earL: [.085, .7, .09], armL: [.085, .26, .12], legL: [.16, .16, -.17], t1: [0, .3, -.36] },
  pose: { sitP: -.42, sitY: -.02, soakY: -.02, dozeY: -.085, foreHang: .0 },
  fur(c, o) { const t = c.t; o.len = .038 + t.tail * .03 + t.torso * .008 - t.ear * .024 - (t.paw + t.foot) * .016; if (earIn(c, .123, .9, .04, .2, .17) > 0) o.len *= .4; o.gain = 1 - t.ear * .8 - (t.paw + t.foot) * .5; },
  face: { eye: { x: .12, y: .565, r: .052, ry: 1.16 }, nose: { y: .522, w: .019, h: .013, type: 'tri' }, mouth: { y: .505, w: .031, type: 'w' }, cheek: [.165, .495, .048], whisk: .6 },
  coats: BUN,
  coat(c, o, i) {
    const p = BUN[i], t = c.t; o.A = col(p.A); o.B = col(p.B); o.C = col(p.C); o.f2 = earIn(c, .123, .9, .036, .2, .17); o.f1 = NO;
    if (i === 0) o.f1 = t.tail > .3 ? .03 : NO;
    if (i === 1) o.f1 = max(t.tail > .4 ? (c.ny < .4 ? .03 : -.02) : NO, t.torso > .3 ? min(.13 - c.y, .1) + (c.nz > .3 ? .16 : 0) - abs(c.x) * .5 : NO, t.muzzle > .3 ? .02 : ell(c, 0, .465, .1, .05) - (c.nz < .1 ? .1 : 0), t.paw + t.foot > .5 ? .015 : NO, c.nz > .2 ? max(ell(c, .12, .565, .072, .078), ell(c, -.12, .565, .072, .078)) : NO);
    if (i === 2) o.f1 = max(t.torso + t.leg + t.arm > .5 ? c.z + .1 + .02 * sin(c.y * 20) : NO, t.arm + t.paw > .4 ? .03 : NO, t.foot > .3 ? c.z + .1 : NO, t.head + t.muzzle > .4 && c.nz > -.2 ? min(.032 + max(0, .57 - c.y) * .75 - abs(c.x), .74 - c.y) : NO, t.muzzle > .3 ? .02 : NO, t.head > .3 ? .44 - c.y : NO);
  },
};

const DUCK = [
  { name: 'duckling yellow', eye: '#4a2a18', nose: '#ff9a35', line: '#8a4a1c', blush: '#ff8a4a', A: '#ffdc66', B: '#fff0a8', C: '#f7b93c', bill: '#ff9430' },
  { name: 'white', eye: '#4a2a28', nose: '#ffab3d', line: '#9a5a24', blush: '#ffa28f', A: '#fffaf0', B: '#ffffff', C: '#fff0d8', bill: '#ffa22e' },
  { name: 'mallard', eye: '#3a2418', nose: '#f2c13e', line: '#7a5a1c', arc: '#0b2a22', blush: '#4fd0a0', A: '#c9b49c', B: '#8a5a44', C: '#2f9a72', bill: '#f5c53a' },
];
const duck = {
  kind: 'duck', gait: 'waddle', height: .75, cell: .03, groomFrom: [0, .55, .35],
  prims: [
    E('body', 'torso', [0, .285, -.04], [.215, .185, .255], { k: .07 }), E('chest', 'torso', [0, .31, .09], [.185, .185, .165], { k: .12 }),
    C('head', 'neck', [0, .4, .09], [0, .5, .09], .125, .12, { k: .07 }), E('head', 'head', [0, .585, .095], [.182, .168, .172], { k: .06 }), E('head', 'head', [.075, .545, .125], [.115, .1, .115], { m: 1, k: .07 }),
    C('head', 'tuft', [0, .745, .06], [0, .8, .01], .03, .014, { k: .05 }),
    E('armL', 'wing', [.212, .32, -.06], [.052, .118, .195], { m: 1, k: .03, rot: [-.22, .1, -.12] }), C('armL', 'wing', [.222, .32, -.17], [.215, .365, -.285], .045, .02, { m: 1, k: .05 }),
    C('t1', 'tail', [0, .345, -.24], [0, .465, -.35], .075, .028, { k: .07 }),
    C('legL', 'shin', [.09, .15, 0], [.095, .04, 0], .03, .028, { m: 1, k: .03 }), E('legL', 'web', [.1, .022, .045], [.075, .022, .095], { m: 1, k: .02 }),
  ],
  piv: { body: [0, .2, -.02], chest: [0, .28, .02], head: [0, .42, .07], armL: [.2, .39, .02], legL: [.09, .17, 0], t1: [0, .33, -.24] },
  pose: { sitP: -.08, sitY: -.12, soakY: -.1, dozeY: -.13 },
  fur(c, o) { const t = c.t; o.len = .034 + t.torso * .012 + t.tail * .012 + t.tuft * .02 - t.wing * .008; const f = max(t.shin, t.web); o.len *= 1 - ss(.2, .6, f); o.gain = 1 - (t.head + t.tuft) * (.35 + .55 * ss(.1, .24, c.z)); },
  face: { eye: { x: .098, y: .605, r: .047, ry: 1.14 }, bill: { y: .53, w: .078, l: .098, h: .034 }, mouth: null, cheek: [.142, .548, .042] },
  coats: DUCK,
  coat(c, o, i) {
    const p = DUCK[i], t = c.t; o.A = col(p.A); o.B = col(p.B); o.C = col(p.C); o.f1 = o.f2 = NO;
    if (i === 0) { o.A = mix(o.A, o.B, max(ss(.32, .16, c.y) * t.torso, ss(.2, .7, c.nz) * t.head * .6)); o.A = mix(o.A, col(p.C), t.wing * .55); }
    if (i === 1) o.A = mix(o.A, o.C, t.wing * .8);
    if (i === 2) { const hd = t.head + t.neck + t.tuft > .5; o.A = mix(col(p.A), col('#e9dcc8'), ss(.3, .16, c.y)); o.f2 = hd ? c.y - .475 : NO; o.f1 = t.torso > .4 ? min(c.z - .02 + .05 * ss(.2, .4, c.y), c.y - .2) : NO; if (hd && c.y < .5 && c.y > .3) { const ring = .02 - abs(c.y - .455); if (ring > -.02) { o.B = col('#fffaf0'); o.f1 = ring; } } if (t.wing > .5) { o.B = col('#4f74d8'); o.f1 = min(.03 - abs(c.z + .15), .06); } if (t.tail > .5) o.A = col('#fff6ea'); }
    if (t.shin + t.web > .4) { o.A = col('#ff9a3c'); o.f1 = o.f2 = NO; }
  },
};

const SHEEP = [
  { name: 'cream', eye: '#5a3424', nose: '#e58a86', line: '#7a4a3c', blush: '#ff8f86', A: '#fff4e0', B: '#fbd9b8', C: '#f7b9a4' },
  { name: 'charcoal face', eye: '#c98a3a', nose: '#d58a90', line: '#241c22', arc: '#ffdcd0', blush: '#ff8f98', A: '#fffaf4', B: '#655a68', C: '#c98f98' },
  { name: 'mocha', eye: '#5a3424', nose: '#d98078', line: '#5a3426', blush: '#ff9478', A: '#c49a78', B: '#ffe9cf', C: '#f2b49c' },
];
const sheep = {
  kind: 'quad', gait: 'trot', height: 1.0, cell: .037, wool: 1, groomFrom: [0, .6, .6],
  prims: [
    E('body', 'wool', [0, .47, -.14], [.285, .255, .3], { k: .08 }), E('chest', 'wool', [0, .5, .08], [.25, .24, .22], { k: .1 }),
    C('armL', 'leg', [.125, .3, .13], [.13, .06, .145], .062, .056, { m: 1, k: .04 }), E('armL', 'foot', [.13, .04, .155], [.06, .042, .068], { m: 1, k: .02 }),
    C('legL', 'leg', [.135, .3, -.25], [.14, .06, -.24], .066, .056, { m: 1, k: .04 }), E('legL', 'foot', [.14, .04, -.23], [.06, .042, .068], { m: 1, k: .02 }),
    E('head', 'head', [0, .71, .26], [.175, .18, .175], { k: .06 }), E('head', 'head', [.08, .665, .29], [.11, .1, .12], { m: 1, k: .07 }), E('head', 'muzzle', [0, .64, .4], [.085, .066, .06], { k: .07 }),
    E('head', 'cap', [0, .855, .19], [.165, .105, .145], { k: .03 }), E('head', 'cap', [.1, .83, .17], [.1, .095, .12], { m: 1, k: .04 }), E('head', 'cap', [0, .72, .1], [.18, .18, .13], { k: .06 }),
    C('earL', 'ear', [.165, .775, .21], [.315, .715, .22], .045, .046, { m: 1, k: .03, flat: .6 }),
    E('t1', 'wool', [0, .5, -.45], [.08, .08, .08], { k: .05 }),
  ],
  piv: { body: [0, .4, -.15], chest: [0, .5, .02], head: [0, .62, .16], earL: [.17, .775, .2], armL: [.125, .32, .13], legL: [.135, .32, -.25], t1: [0, .5, -.4] },
  pose: { sitP: -.5, sitY: -.15, soakY: -.1, dozeY: -.2, lift: .085 },
  fur(c, o) { const t = c.t, w = min(1, (t.wool || 0) + (t.cap || 0)); o.len = .014 + ss(.3, .7, w) * (.05 - .014 * t.cap); o.gain = .1 + ss(.3, .7, w) * (1. - .45 * t.cap) * (1 - .6 * t.wool * ss(-.02, .22, c.z) * ss(.42, .62, c.y)); },
  face: { eye: { x: .098, y: .722, r: .05, ry: 1.14 }, nose: { y: .662, w: .024, h: .015, type: 'tri' }, mouth: { y: .642, w: .036, type: 'w' }, cheek: [.14, .655, .045] },
  coats: SHEEP,
  coat(c, o, i) { const p = SHEEP[i], t = c.t; o.A = col(p.A); o.B = col(p.B); o.C = col(p.C); const w = t.wool + t.cap; o.f1 = (.5 - w) * .06; o.f2 = t.ear > .5 && c.nz > .3 ? (c.nz - .5) * .06 : NO; if (t.foot > .5) { o.f1 = .05; o.B = mix(col(p.B), col('#5a4038'), .55); } },
};

const CAPY = [
  { name: 'russet', eye: '#4a2818', nose: '#5a3a30', line: '#4a2a1e', blush: '#ff8a68', A: '#a87a56', B: '#d2ab84', C: '#7d5440' },
  { name: 'honey', eye: '#4a2818', nose: '#6a463a', line: '#5a3422', blush: '#ff8f70', A: '#d0a678', B: '#edd3a8', C: '#9a6e50' },
  { name: 'cocoa', eye: '#8a5528', nose: '#3f2a28', line: '#2e1a16', blush: '#f08570', A: '#8a5c46', B: '#b98a6c', C: '#573630' },
];
const capybara = {
  kind: 'quad', gait: 'plod', height: .9, crownUp: .035, cell: .039, groomFrom: [0, .62, .66],
  prims: [
    E('body', 'torso', [0, .4, -.24], [.25, .25, .31], { k: .08 }), E('chest', 'torso', [0, .42, .06], [.235, .235, .24], { k: .14 }),
    C('armL', 'leg', [.135, .27, .13], [.14, .07, .15], .08, .066, { m: 1, k: .06 }), E('armL', 'foot', [.142, .045, .175], [.07, .046, .088], { m: 1, k: .03 }),
    C('legL', 'leg', [.145, .27, -.36], [.15, .07, -.35], .092, .068, { m: 1, k: .06 }), E('legL', 'foot', [.152, .045, -.32], [.07, .046, .09], { m: 1, k: .03 }),
    E('head', 'head', [0, .69, .27], [.185, .165, .2], { k: .08 }), E('head', 'head', [.08, .655, .3], [.12, .115, .14], { m: 1, k: .07 }),
    E('head', 'muzzle', [0, .65, .46], [.13, .12, .13], { k: .09 }), E('head', 'muzzle', [.062, .6, .505], [.088, .078, .088], { m: 1, k: .06 }), E('head', 'muzzle', [.045, .71, .52], [.075, .055, .07], { m: 1, k: .05 }),
    E('earL', 'ear', [.132, .845, .13], [.045, .052, .036], { m: 1, k: .045, rot: [0, 0, -.35] }),
    E('t1', 'torso', [0, .42, -.54], [.05, .05, .04], { k: .05 }),
  ],
  piv: { body: [0, .32, -.26], chest: [0, .42, -.02], head: [0, .56, .17], earL: [.14, .81, .16], armL: [.135, .3, .13], legL: [.145, .28, -.36], t1: [0, .42, -.5] },
  pose: { sitP: -.5, sitY: -.13, soakY: -.08, dozeY: -.185 },
  fur(c, o) { const t = c.t; o.len = .034 + t.torso * .016 - t.muzzle * .018 - t.ear * .022 - t.foot * .022 - t.leg * .006; o.gain = 1 - t.muzzle * .7; },
  face: { eye: { x: .142, y: .755, r: .051, ry: 1.08 }, nose: { y: .705, w: .072, h: .034, type: 'capy' }, mouth: { y: .6, w: .062, type: 'w' }, cheek: [.17, .665, .046], lid: .27 },
  coats: CAPY,
  coat(c, o, i) { const p = CAPY[i], t = c.t; o.f1 = o.f2 = NO; const b = max(ss(.36, .2, c.y) * t.torso * .8, ss(.1, .7, c.nz) * t.head * .45); o.A = mix(col(p.A), col(p.B), min(1, b + (c.nz > .2 ? ss(-.015, .03, max(ell(c, .142, .752, .08, .07), ell(c, -.142, .752, .08, .07))) * .6 : 0))); o.B = o.C = col(p.C); o.A = mix(o.A, col(p.C), max(t.foot * .8, t.leg * ss(.2, .06, c.y) * .7, t.ear * .6, t.muzzle * ss(.42, .56, c.z) * .55)); },
};

const PANDA = [
  { name: 'classic', eye: '#4a2414', nose: '#33211f', line: '#33211f', blush: '#ff8a70', A: '#d9622b', B: '#fff4e4', C: '#4a2c2c', R: '#f2a765' },
  { name: 'mahogany', eye: '#5a2c18', nose: '#2e1c1e', line: '#2e1c1e', blush: '#ff8a78', A: '#b04a2e', B: '#ffeedd', C: '#3f2629', R: '#d98f62' },
  { name: 'honey', eye: '#4a2414', nose: '#4a2e28', line: '#4a2e28', blush: '#ff9478', A: '#eda04e', B: '#fffaf0', C: '#7a4c3a', R: '#ffdca0' },
];
const panda = {
  kind: 'quad', gait: 'trot', height: .85, cell: .037, fine: [.77, .6], groomFrom: [0, .57, .5],
  prims: [
    E('body', 'torso', [0, .33, -.17], [.205, .2, .235], { k: .08 }), E('chest', 'torso', [0, .35, .04], [.185, .18, .175], { k: .12 }),
    C('armL', 'leg', [.11, .26, .1], [.118, .07, .12], .07, .064, { m: 1, k: .05 }), E('armL', 'foot', [.12, .046, .145], [.066, .047, .084], { m: 1, k: .03 }),
    C('legL', 'leg', [.12, .26, -.24], [.128, .07, -.23], .082, .066, { m: 1, k: .05 }), E('legL', 'foot', [.13, .046, -.2], [.066, .047, .084], { m: 1, k: .03 }),
    E('head', 'head', [0, .62, .17], [.245, .195, .195], { k: .06 }), E('head', 'head', [.13, .57, .2], [.135, .115, .13], { m: 1, k: .08 }),
    E('head', 'muzzle', [0, .555, .355], [.075, .055, .055], { k: .06 }),
    C('earL', 'ear', [.175, .755, .13], [.235, .84, .12], .078, .054, { m: 1, k: .04, flat: .58 }), E('earL', 'ear', [.205, .8, .182], [.045, .06, .032], { m: 1, k: .03, sub: 1, rot: [0, 0, -.5] }),
    C('t1', 'tail', [0, .35, -.36], [0, .38, -.52], .075, .1, { k: .05 }), C('t2', 'tail', [0, .38, -.52], [0, .5, -.68], .1, .108, { k: .02 }), C('t3', 'tail', [0, .5, -.68], [0, .7, -.74], .108, .078, { k: .02 }),
  ],
  piv: { body: [0, .27, -.18], chest: [0, .35, -.02], head: [0, .48, .1], earL: [.18, .76, .13], armL: [.11, .28, .1], legL: [.12, .27, -.25], t1: [0, .35, -.36], t2: [0, .38, -.52], t3: [0, .5, -.68] },
  pose: { sitP: -.6, sitY: -.12, soakY: -.07, dozeY: -.14 },
  fur(c, o) { const t = c.t; o.len = .038 + t.tail * .018 + t.torso * .008 - t.muzzle * .02 - t.foot * .016; if (t.ear > .5) o.len = earIn(c, .207, .8, .048, .07, .5) > 0 ? .012 : .022; if (t.head > .4) o.len += .016 * ss(.13, .22, abs(c.x)); o.gain = 1 - .9 * t.ear; },
  face: { eye: { x: .124, y: .617, r: .052, ry: 1.12 }, nose: { y: .586, w: .031, h: .022, type: 'dog' }, mouth: { y: .55, w: .036, type: 'w' }, cheek: [.185, .553, .048] },
  coats: PANDA,
  coat(c, o, i) {
    const p = PANDA[i], t = c.t, ax = abs(c.x); o.A = col(p.A); o.B = col(p.B); o.C = col(p.C); o.f1 = o.f2 = NO;
    if (t.tail > .4) { const u = c.z > -.6 ? -c.z : .6 + (c.y - .44) * .95; o.B = col(p.R); o.f1 = bands(u - .02, .125, .46); if (c.y > .74) o.f2 = c.y - .76; return; }
    if (t.torso + t.leg + t.foot > .4) { const lg = t.leg + t.foot; o.f2 = max(.235 - c.y + .1 * ss(.1, .7, c.nz) - .05 * ss(.0, .14, abs(c.x)) * (1 - lg), (lg - .45) * .12, .13 - c.y); return; }
    if (t.ear > .4) { o.f1 = (c.nz + .45) * .05; o.f2 = earIn(c, .207, .8, .044, .066, .5); return; }
    if (c.nz > -.15) {
      const cheek = ell(c, .2 * Math.sign(c.x), .575, .1, .085), brow = ell(c, .115 * Math.sign(c.x), .715, .062, .036), muz = max(ell(c, 0, .55, .1, .075), t.muzzle > .3 ? .02 : NO);
      o.f1 = max(cheek, brow, muz);
      // warm "tear" stripe running from the eye down past the mouth
      const s = .023 - abs(ax - .118 - (.6 - c.y) * .12); if (c.y < .62 && s > -.03 && muz < .012) o.f1 = min(o.f1, -s);
    }
  },
};

export const SPECIES = { cat, dogF, dogP, bunny, duck, sheep, capybara, panda };
export { ss, mix, ell, earIn, staffFur, staffPiv };
