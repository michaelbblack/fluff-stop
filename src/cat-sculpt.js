// Bee, PJ and Kiko: anatomy, grooming and markings, worked from photographs. Rest pose, metres, facing +Z, +X = the cat's left.
import { E, C } from './chars-bake.js';
import { col, ell, ss, mix } from './chars-species.js';
const { abs, max, min, sin, cos, hypot, sign } = Math, NO = -.2;

// o: head width, muzzle, cheek fullness, paws, feet, ears {base, tip, r}, tail {r, pts}, build
function anatomy(o) {
  const w = o.build, P = [], H = o.head, p = o.paw, f = o.foot, e = o.ear, t = o.tail, j = o.jowl;
  // trunk: a pear, a rib cage and a proper neck
  P.push(E('body', 'torso', [0, .335, -.005], [.178 * w, .165, .165 * w], { k: .08 }), E('body', 'torso', [0, .42, .0], [.158 * w, .16, .145 * w], { k: .08 }), E('chest', 'torso', [0, .565, .005], [.158 * w, .135, .135 * w], { k: .09 }),
    C('chest', 'torso', [0, .64, -.015], [0, .78, -.015], .118 * w, .112 * w, { k: .07 }));
  // arms: shoulder, forearm, wrist, palm and four toes (modelled held out, chars.js rests them)
  P.push(C('armL', 'arm', [.128, .612, .0], [.262, .528, .022], .066 * w, .05 * w, { m: 1, k: .05 }), C('foreL', 'arm', [.262, .528, .022], [.352, .472, .042], .052 * w, .043 * (.5 + p * .5), { m: 1, k: .03 }),
    E('foreL', 'paw', [.352 + .034 * p, .472 - .02 * p, .048], [.046 * p, .046 * p, .05 * p], { m: 1, k: .03 }));
  for (const [q, l] of [[-.042, .72], [-.0155, 1], [.0155, 1], [.042, .72]]) P.push(E('foreL', 'paw', [.352 + (.028 + .034 * l) * p, .472 - (.017 + .024 * l) * p, .048 + q * p], [.031 * p, .036 * p, .0186 * p], { m: 1, k: .005 * p, rot: [0, 0, -.5] }));
  // legs: thigh, hock, long foot and four toes
  P.push(C('legL', 'leg', [.098, .3, -.01], [.118, .175, .02], .1 * w, .074 * w, { m: 1, k: .05 }), C('legL', 'leg', [.118, .175, .02], [.12, .07, -.005], .072 * w, .05, { m: 1, k: .035 }), E('legL', 'foot', [.122 + .02 * (f - 1), .044, .045], [.05 * f, .042, .08 * f], { m: 1, k: .03 }));
  for (const [q, l] of [[-.043, .78], [-.0155, 1], [.0155, 1], [.043, .78]]) P.push(E('legL', 'foot', [.122 + .02 * (f - 1) + q * f, .036, .045 + (.05 + .042 * l) * f], [.0178 * f, .034, .034 * f], { m: 1, k: .007 * f }));
  // skull, brows, cheeks, long nose bridge, whisker pads, chin
  P.push(E('head', 'head', [0, .965, -.03], [.212 * H, .178, .2], { k: .06 }), E('head', 'head', [.118 * H, .872, .035], [.118 * j, .108, .125], { m: 1, k: .09 }), C('head', 'head', [.045, 1.012, .135], [.15 * H, .992, .098], .046, .04, { m: 1, k: .05 }),
    C('head', 'bridge', [0, 1.0, .125], [0, .892, .222], .056, .037 * o.muz, { k: .05 }), E('head', 'muzzle', [.036 * o.muz, .838, .205], [.05 * o.muz, .041 * o.muz, .05 * o.muz], { m: 1, k: .028 }), E('head', 'muzzle', [0, .794, .178], [.043 * o.muz, .034, .046], { k: .03 }),
    E('head', 'head', [.099 * H, .93, .2], [.05, .042, .05], { m: 1, k: .045, sub: 1 }));
  // ears: a leaning blade, hollowed from the front into a cup
  const [bx, by, bz] = e.base, [tx, ty, tz] = e.tip, L = (a, b, u) => a + (b - a) * u;
  P.push(C('earL', 'ear', [bx, by, bz], [L(bx, tx, .55), L(by, ty, .55), L(bz, tz, .55)], e.r, e.r * .58, { m: 1, k: .05, flat: .5 }), C('earL', 'ear', [L(bx, tx, .5), L(by, ty, .5), L(bz, tz, .5)], [tx, ty, tz], e.r * .63, .012, { m: 1, k: .02, flat: .5 }),
    C('earL', 'ear', [L(bx, tx, .16) + .004, L(by, ty, .16), bz + .052], [L(bx, tx, .8) + .004, L(by, ty, .8), L(bz, tz, .8) + .026], e.r * .66, .012, { m: 1, k: .014, flat: .62, sub: 1 }));
  // tail: one smooth curve through three bones
  const B3 = ['t1', 't1', 't2', 't2', 't3', 't3', 't3'], q = t.pts; for (let i = 0; i < q.length - 1; i++) { const r = u => t.r * (.72 + .42 * sin(min(1, u * 1.15) * 2.5)) * (1 - (t.bush ? .58 : .2) * ss(.45, 1.05, u)), n = q.length - 1; P.push(C(B3[min(i, 6)], 'tail', q[i], q[i + 1], i ? r(i / n) : .04, r((i + 1) / n), { k: .025 })); }
  if (o.beard) P.push(C('head', 'beard', [0, .785, .19], [0, .735, .218], .034, .014, { k: .03 }));
  return P;
}
const ear = (o, c) => { // [0..1 up the ear, signed distance inside the cup]
  const { base: a, tip: b, r } = o.ear, dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy), px = abs(c.x) - a[0], py = c.y - a[1], v = (px * dx + py * dy) / (l * l), u = (px * dy - py * dx) / l; const hw = r * .72 * (1 - max(0, min(1, v))) ** .9 + .001; return [v, c.nz < .05 || v < .02 || v > .94 ? NO : hw - abs(u - .004), min(1, max(0, (u - .004 + hw) / (2 * hw)))]; };
const EYE = o => [.099 * o.head, .93], eyeD = (o, c) => { const [x, y] = EYE(o); return hypot((abs(c.x) - x) / 1.12, c.y - y); };

const cat = (o, x) => {
  const q = o.tail.pts, sp = { kind: 'staff', real: 1, height: 1.36 * o.size, size: o.size, cell: .0155, cellLo: .029, groomFrom: [0, .86, .25], prims: anatomy(o), o,
    piv: { body: [0, .3, 0], chest: [0, .46, 0], head: [0, .74, -.01], earL: [o.ear.base[0], o.ear.base[1] - .01, o.ear.base[2]], armL: [.128, .612, 0], foreL: [.262, .528, .022], legL: [.1, .28, 0], t1: q[0], t2: q[2], t3: q[4] },
    fur(c, r) {
      const t = c.t, hd = t.head + t.bridge + t.muzzle, front = max(0, c.nz); let l = .04 * t.torso + .03 * t.arm * (.35 + .65 * ss(.35, .27, abs(c.x))) * (.4 + .6 * ss(.15, .25, abs(c.x))) + .034 * t.leg * (.3 + .7 * ss(.07, .2, c.y)) + .0095 * (t.paw + t.foot) + (o.tail.fur) * t.tail + (.0095 + .003 * !!o.beard) * t.ear + (t.beard || 0) * .03;
      l += hd * (.026 + .03 * ss(.1, .22, abs(c.x)) * ss(1.02, .9, c.y) - .013 * front * ss(.2, .05, abs(c.x)) * ss(1.06, .98, c.y)) + t.muzzle * -.004;
      const [v, ins, across] = ear(o, c); if (t.ear > .3) { l *= 1 - .45 * ss(.6, 1, v); if (ins > 0) l = .0006 + .06 * ss(0, .22, across) * (1 - across) ** 1.8 * (1 - .6 * v); }
      const ed = eyeD(o, c); if (hd > .3 && c.nz > 0) l *= .26 + .74 * ss(sp.eyes.r * .92, sp.eyes.r * 1.55, ed); const nd = hypot(c.x * 1.1, c.y - .885, c.z - .245); if (nd < .1) l *= .3 + .7 * ss(.03, .09, nd);
      if (hd > .3 && c.nz > .2) l *= .45 + .55 * ss(.008, .03, abs(c.y - .826) + max(0, abs(c.x) - .055) * 2); // short along the lips
      if (t.torso + t.arm > .4 && c.y < .71 && c.y > .2 && abs(c.x) < .2) l *= 1 - (o.waist ? ss(.58, .48, c.y) : ss(.71, .64, c.y)) * (c.nz > -.5 ? .74 : .4); // pressed flat by the apron
      if (t.tail > .3) { const n = q.length - 1, e = q[n], f = q[n - 1], dx = e[0] - f[0], dy = e[1] - f[1], dz = e[2] - f[2], L = hypot(dx, dy, dz), u = ((c.x - e[0]) * dx + (c.y - e[1]) * dy + (c.z - e[2]) * dz) / L, k = ss(-1.2, .05, u); l *= 1 - .3 * k; } // brush the tail to a point
      if (hd > .3 && c.nz > 0) l = l + (.0032 - l) * ss(1.25, .85, hypot(c.x / (.036 * o.muz), (c.y - .81) / .034)); // room for a smile
      r.len = l * (o.coat || 1) * (t.paw + t.foot > .5 ? .9 : 1); r.gain = .5 * (1 - t.torso); r.thin = t.ear * ss(0, .35, v);
    },
    comb(c, g) { // which way the coat lies
      const t = c.t, s = sign(c.x) || 1, hd = t.head + t.bridge + t.muzzle; g.set(0, -1, -.25).multiplyScalar(t.torso + .001);
      g.x += s * .85 * (t.arm + t.paw); g.y -= .5 * (t.arm + t.paw) + t.leg * 1 + t.foot * .15; g.z += t.foot * 1;
      if (t.tail > .2) { let b = 9, k = 0; for (let i = 0; i < q.length - 1; i++) { const d = hypot(c.x - (q[i][0] + q[i + 1][0]) / 2, c.y - (q[i][1] + q[i + 1][1]) / 2, c.z - (q[i][2] + q[i + 1][2]) / 2); if (d < b) { b = d; k = i; } } g.x += (q[k + 1][0] - q[k][0]) * 9 * t.tail; g.y += (q[k + 1][1] - q[k][1]) * 9 * t.tail; g.z += (q[k + 1][2] - q[k][2]) * 9 * t.tail; }
      if (hd > .02) { const up = ss(.86, .93, c.y), dx = c.x * (1.6 - .8 * up), dy = c.y - (up > .5 ? .86 : .87), dz = c.z - .25, l = hypot(dx, dy, dz) || 1; g.x += dx / l * hd; g.y += (dy / l - .22 * (1 - up)) * hd; g.z += dz / l * hd; }
      if (t.ear > .1) { g.x += s * (o.ear.tip[0] - o.ear.base[0]) * 4 * t.ear; g.y += (o.ear.tip[1] - o.ear.base[1]) * 4 * t.ear; } if (t.ear > .3) { const [v, ins, a] = ear(o, c); if (ins > 0) { g.x += s * 1.6 * (1 - a); g.y += .9; g.z += .8 * (1 - a); } } if (t.beard) { g.y -= 1.5 * t.beard; g.z += .3 * t.beard; }
    }, ...x };
  return sp;
};
const lit = (r, c, o, p) => { // shared colouring: skin inside the ears, paler lips
  if (c.t.ear > .2) { const [v, d, a] = ear(o, c); r.C = mix(col(p.skin), col(p.earHair), .85 * (1 - a) ** 1.6); r.f2 = d - .006; }
};

/* ---------- Bee ---------- */
const bo = { size: .9, build: .94, head: .97, jowl: .9, muz: .98, paw: 1.95, foot: 1.66, ear: { base: [.122, 1.075, -.03], tip: [.268, 1.345, -.045], r: .092 }, tail: { r: .034, fur: .026, pts: [[0, .27, -.13], [.03, .24, -.24], [.07, .26, -.34], [.12, .33, -.4], [.17, .44, -.41], [.19, .55, -.38], [.17, .63, -.33]] } };
export const BEE = cat(bo, {
  mood: 'bee', eyes: { r: .072, up: .46, lo: .7, tilt: .1, slant: .24, pupil: .62 }, mouth: { frown: 1 }, whisk: { n: 9, len: .2, brow: 4, browLen: .17 }, gloom: 1,
  coats: [{ name: 'Bee', iris: ['#c6c07e', '#97a062', '#4c5230'], nose: '#e39a9c', noseDark: '#a85f66', lip: '#8d5a5e', hair: '#fffaf0', rim: '#2a2024', earHair: '#cdbfba', A: '#1d1b1f', B: '#f7efe4', C: '#c48f8c', skin: '#c08c88', lidc: '#1f1b1e', tip: '#4f4d56', stray: 0 }],
  coat(c, r) {
    const p = BEE.coats[0], t = c.t, ax = abs(c.x), hd = t.head + t.muzzle + t.bridge; r.A = col(p.A); r.B = col(p.B); r.C = col(p.C); r.f2 = NO;
    const edge = .905 - .03 * ss(.05, .13, ax) - .022 * ss(.12, .22, ax), blaze = (c.y > .93 ? .05 * max(0, (1.055 - c.y) / .125) ** .75 - .03 * ss(1.04, 1.06, c.y) : .05 + (.93 - c.y) * .3) - ax;
    const face = hd > .45 && c.nz > -.35 && t.ear < .3 ? min(max(edge - c.y, blaze), (c.nz + .3) * .12) : NO;
    const bib = t.torso > .35 ? min((c.x > 0 ? .115 : .15) - ax + .02 * sin(c.y * 21), (c.nz + .15) * .1) : NO;
    const arm = t.arm > .4 ? ax - (c.x > 0 ? .285 : .175) + .03 * c.nz : NO, leg = t.leg > .4 ? max(.2 - c.y, c.nz * .06 - .02) : NO; r.f1 = max(face, bib, arm, leg, t.paw + t.foot > .4 ? .04 : NO);
    if (t.muzzle > .4 || (hd > .4 && c.y < .8 && c.nz > -.1)) r.f1 = max(r.f1, .03); lit(r, c, bo, p);
  },
});
/* ---------- PJ ---------- */
const jo = { waist: 1, size: 1.04, build: 1.12, head: 1.07, jowl: 1.1, muz: 1.06, paw: 1.08, foot: 1.08, ear: { base: [.138, 1.07, -.03], tip: [.288, 1.32, -.04], r: .092 }, tail: { r: .038, fur: .03, pts: [[0, .28, -.14], [.03, .25, -.26], [.08, .28, -.36], [.14, .37, -.42], [.18, .49, -.43], [.19, .61, -.4], [.16, .7, -.35]] } };
const solid = (p, r) => { r.A = col(p.A); r.B = col(p.B); r.C = col(p.C); r.f1 = r.f2 = NO; };
export const PJ = cat(jo, {
  mood: 'pj', waistApron: true, eyes: { r: .077, up: .58, lo: .7, tilt: .12, slant: .06, pupil: .66 }, mouth: {}, whisk: { n: 9, len: .22, brow: 4, browLen: .15 },
  coats: [{ name: 'PJ', iris: ['#bfbd72', '#84985c', '#3a472b'], nose: '#3c3034', noseDark: '#120d10', lip: '#4a383c', hair: '#e8e2dc', rim: '#0f0c0e', earHair: '#6b5f62', A: '#1b1b20', B: '#f7f0e6', C: '#5a4448', skin: '#5e474a', lidc: '#1b1a1f', tip: '#4c4d57', stray: 0 }],
  coat(c, r) { const p = PJ.coats[0]; solid(p, r); if (c.nz > .1 && c.t.torso > .4) r.f1 = max(ell(c, .01, .56, .04, .036), ell(c, -.012, .545, .022, .03)); lit(r, c, jo, p); },
});
/* ---------- Kiko ---------- */
const ko = { size: 1.1, build: 1.05, head: 1.03, jowl: 1.02, muz: 1.14, paw: 1.2, foot: 1.18, coat: 1.45, beard: 1, ear: { base: [.126, 1.08, -.03], tip: [.246, 1.385, -.04], r: .104 }, tail: { r: .078, fur: .08, bush: 1, pts: [[0, .28, -.14], [.05, .27, -.27], [.14, .31, -.37], [.25, .42, -.42], [.34, .57, -.42], [.39, .73, -.39], [.38, .87, -.34]] } };
export const KIKO = cat(ko, {
  mood: 'kiko', sunny: .25, eyes: { r: .081, up: .74, lo: .74, tilt: .1, slant: 0, pupil: .68 }, mouth: {}, whisk: { n: 11, len: .31, brow: 5, browLen: .2 }, tufts: 1,
  coats: [{ name: 'Kiko', iris: ['#dcc276', '#b7a75c', '#5c5230'], nose: '#3a2f2e', noseDark: '#120d0c', lip: '#4a3a38', hair: '#efe9e0', rim: '#100d0c', earHair: '#8d8280', A: '#1e1b1b', B: '#f7f0e6', C: '#6b524e', skin: '#705652', lidc: '#1f1b1b', tip: '#544d4a', stray: 0 }],
  coat(c, r) { const p = KIKO.coats[0]; solid(p, r); if (c.t.beard > .1) r.A = mix(r.A, col('#352c29'), c.t.beard * ss(.79, .75, c.y)); lit(r, c, ko, p); },
});
export const CATS = { bee: BEE, pj: PJ, kiko: KIKO };
