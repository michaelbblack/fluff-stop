// Anatomy and grooming for everyone who works here, and Bee, PJ and Kiko themselves, worked from photographs. The other cats are in
// cat-friends.js, the dogs in dog-sculpt.js. Rest pose, metres, facing +Z, +X = the animal's left.
import { E, C } from './chars-bake.js';
import { col, ell, ss, mix } from './chars-species.js';
const { abs, max, min, sin, hypot, sign } = Math,
  NO = -0.2;

// skull, brows, cheeks, long nose bridge, whisker pads, chin
const catHead = (H, j, m) => [
  E('head', 'head', [0, 0.965, -0.03], [0.212 * H, 0.178, 0.2], { k: 0.06 }),
  E('head', 'head', [0.118 * H, 0.872, 0.035], [0.118 * j, 0.108, 0.125], { m: 1, k: 0.09 }),
  C('head', 'head', [0.045, 1.012, 0.135], [0.15 * H, 0.992, 0.098], 0.046, 0.04, { m: 1, k: 0.05 }),
  C('head', 'bridge', [0, 1.0, 0.125], [0, 0.892, 0.222], 0.056, 0.037 * m, { k: 0.05 }),
  E('head', 'muzzle', [0.036 * m, 0.838, 0.205], [0.05 * m, 0.041 * m, 0.05 * m], { m: 1, k: 0.028 }),
  E('head', 'muzzle', [0, 0.794, 0.178], [0.043 * m, 0.034, 0.046], { k: 0.03 }),
  E('head', 'head', [0.099 * H, 0.93, 0.2], [0.05, 0.042, 0.05], { m: 1, k: 0.045, sub: 1 }),
];
function cup(e) {
  const [bx, by, bz] = e.base,
    [tx, ty, tz] = e.tip,
    L = (a, b, u) => a + (b - a) * u;
  return [
    C('earL', 'ear', [bx, by, bz], [L(bx, tx, 0.55), L(by, ty, 0.55), L(bz, tz, 0.55)], e.r, e.r * 0.58, {
      m: 1,
      k: 0.05,
      flat: 0.5,
    }),
    C('earL', 'ear', [L(bx, tx, 0.5), L(by, ty, 0.5), L(bz, tz, 0.5)], [tx, ty, tz], e.r * 0.63, e.point || 0.012, {
      m: 1,
      k: 0.02,
      flat: 0.5,
    }),
    C(
      'earL',
      'ear',
      [L(bx, tx, 0.16) + 0.004, L(by, ty, 0.16), bz + 0.052],
      [L(bx, tx, 0.8) + 0.004, L(by, ty, 0.8), L(bz, tz, 0.8) + 0.026],
      e.r * 0.66,
      0.012,
      { m: 1, k: 0.014, flat: 0.62, sub: 1 },
    ),
  ];
}

// o: head width, muzzle, cheek fullness, paws, feet, ears {base, tip, r}, tail {r, pts}, build, belly (hangs low between short legs),
// skull (the primitives of a head that is not a cat's), noseAt [y, z], lips (y), eyeAt [x, y]
function anatomy(o) {
  const w = o.build,
    P = [],
    H = o.head,
    p = o.paw,
    f = o.foot,
    e = o.ear,
    t = o.tail,
    j = o.jowl,
    u = o.rump;
  // trunk: a pear, a rib cage and a proper neck
  P.push(
    E('body', 'torso', [0, 0.335, -0.005], [0.178 * w, 0.165, 0.165 * w], { k: 0.08 }),
    E('body', 'torso', [0, 0.42, 0.0], [0.158 * w, 0.16, 0.145 * w], { k: 0.08 }),
    E('chest', 'torso', [0, 0.565, 0.005], [0.158 * w, 0.135, 0.135 * w], { k: 0.09 }),
    C('chest', 'torso', [0, 0.64, -0.015], [0, 0.78, -0.015], 0.118 * w, 0.112 * w, { k: 0.07 }),
  );
  // a proud rump: two round haunches and the seat between them
  if (u)
    P.push(
      E('body', 'torso', [0.104 * u, 0.31, -0.085 * u], [0.15 * u, 0.146, 0.158 * u], { m: 1, k: 0.03 }),
      E('body', 'torso', [0, 0.35, -0.1 * u], [0.15 * u, 0.13, 0.14 * u], { k: 0.08 }),
    );
  if (o.belly) P.push(E('body', 'torso', [0, 0.25, 0.01], [0.17 * w, o.belly, 0.165 * w], { k: 0.07 }));
  // arms: shoulder, forearm, wrist, palm and four toes (modelled held out, chars.js rests them)
  P.push(
    C('armL', 'arm', [0.128, 0.612, 0.0], [0.262, 0.528, 0.022], 0.066 * w, 0.05 * w, { m: 1, k: 0.05 }),
    C('foreL', 'arm', [0.262, 0.528, 0.022], [0.352, 0.472, 0.042], 0.052 * w, 0.043 * (0.5 + p * 0.5), {
      m: 1,
      k: 0.03,
    }),
    E('foreL', 'paw', [0.352 + 0.034 * p, 0.472 - 0.02 * p, 0.048], [0.046 * p, 0.046 * p, 0.05 * p], {
      m: 1,
      k: 0.03,
    }),
  );
  for (const [q, l] of [
    [-0.042, 0.72],
    [-0.0155, 1],
    [0.0155, 1],
    [0.042, 0.72],
  ])
    P.push(
      E(
        'foreL',
        'paw',
        [0.352 + (0.028 + 0.034 * l) * p, 0.472 - (0.017 + 0.024 * l) * p, 0.048 + q * p],
        [0.031 * p, 0.036 * p, 0.0186 * p],
        { m: 1, k: 0.005 * p, rot: [0, 0, -0.5] },
      ),
    );
  // legs: thigh, hock, long foot and four toes
  P.push(
    u
      ? C('legL', 'leg', [0.116 * u, 0.26, -0.035 * u], [0.128, 0.165, 0.008], 0.1 * u, 0.08 * w, { m: 1, k: 0.07 })
      : C('legL', 'leg', [0.098, 0.3, -0.01], [0.118, 0.175, 0.02], 0.1 * w, 0.074 * w, { m: 1, k: 0.05 }),
    C('legL', 'leg', [0.118, 0.175, 0.02], [0.12, 0.07, -0.005], 0.072 * w, 0.05, { m: 1, k: 0.035 }),
    E('legL', 'foot', [0.122 + 0.02 * (f - 1), 0.044, 0.045], [0.05 * f, 0.042, 0.08 * f], { m: 1, k: 0.03 }),
  );
  for (const [q, l] of [
    [-0.043, 0.78],
    [-0.0155, 1],
    [0.0155, 1],
    [0.043, 0.78],
  ])
    P.push(
      E(
        'legL',
        'foot',
        [0.122 + 0.02 * (f - 1) + q * f, 0.036, 0.045 + (0.05 + 0.042 * l) * f],
        [0.0178 * f, 0.034, 0.034 * f],
        { m: 1, k: 0.007 * f },
      ),
    );
  if (o.skull) P.push(...o.skull);
  else P.push(...catHead(H, j, o.muz));
  // ears: a leaning blade, hollowed from the front into a cup
  if (!e.drop) P.push(...cup(e));
  else P.push(...e.drop);
  // tail: one smooth curve through three bones
  const B3 = ['t1', 't1', 't2', 't2', 't3', 't3', 't3'],
    q = t.pts;
  for (let i = 0; i < q.length - 1; i++) {
    const r = u => t.r * (0.72 + 0.42 * sin(min(1, u * 1.15) * 2.5)) * (1 - (t.bush ? 0.58 : 0.2) * ss(0.45, 1.05, u)),
      n = q.length - 1;
    P.push(C(B3[min(i, 6)], 'tail', q[i], q[i + 1], i ? r(i / n) : 0.04, r((i + 1) / n), { k: 0.025 }));
  }
  if (o.beard) P.push(C('head', 'beard', [0, 0.785, 0.19], [0, 0.735, 0.218], 0.034, 0.014, { k: 0.03 }));
  return P;
}
const ear = (o, c) => {
  // [0..1 up the ear, signed distance inside the cup]. An ear that hangs down shows none of it
  if (o.ear.drop) return [0, NO, 0];
  const { base: a, tip: b, r } = o.ear,
    dx = b[0] - a[0],
    dy = b[1] - a[1],
    l = hypot(dx, dy),
    px = abs(c.x) - a[0],
    py = c.y - a[1],
    v = (px * dx + py * dy) / (l * l),
    u = (px * dy - py * dx) / l;
  const hw = r * 0.72 * (1 - max(0, min(1, v))) ** 0.9 + 0.001;
  return [
    v,
    c.nz < 0.05 || v < 0.02 || v > 0.94 ? NO : hw - abs(u - 0.004),
    min(1, max(0, (u - 0.004 + hw) / (2 * hw))),
  ];
};
const EYE = o => o.eyeAt || [0.099 * o.head, 0.93],
  eyeD = (o, c) => {
    const [x, y] = EYE(o);
    return hypot((abs(c.x) - x) / 1.12, c.y - y);
  };

/** Somebody who works here: the numbers of their anatomy, and what else makes them who they are. */
export const sculpt = (o, x) => {
  const q = o.tail.pts,
    [ny, nz] = o.noseAt || [0.885, 0.245],
    ly = o.lips || 0.826,
    sp = {
      kind: 'staff',
      real: 1,
      height: 1.36 * o.size,
      size: o.size,
      cell: 0.0155,
      cellLo: 0.029,
      groomFrom: [0, 0.86, 0.25],
      prims: anatomy(o),
      o,
      piv: {
        body: [0, 0.3, 0],
        chest: [0, 0.46, 0],
        head: [0, 0.74, -0.01],
        earL: o.ear.hinge || [o.ear.base[0], o.ear.base[1] - 0.01, o.ear.base[2]],
        armL: [0.128, 0.612, 0],
        foreL: [0.262, 0.528, 0.022],
        legL: [0.1, 0.28, 0],
        t1: q[0],
        t2: q[2],
        t3: q[4],
      },
      fur(c, r) {
        const t = c.t,
          hd = t.head + t.bridge + t.muzzle,
          front = max(0, c.nz);
        let l =
          0.04 * t.torso +
          0.03 * t.arm * (0.35 + 0.65 * ss(0.35, 0.27, abs(c.x))) * (0.4 + 0.6 * ss(0.15, 0.25, abs(c.x))) +
          0.034 * t.leg * (0.3 + 0.7 * ss(0.07, 0.2, c.y)) +
          0.0095 * (t.paw + t.foot) +
          o.tail.fur * t.tail +
          (0.0095 + 0.003 * !!o.beard) * t.ear +
          (t.beard || 0) * 0.03;
        l +=
          hd *
            (0.026 +
              0.03 * (o.ruff || 1) * ss(0.1, 0.22, abs(c.x)) * ss(1.02, 0.9, c.y) -
              0.013 * front * ss(0.2, 0.05, abs(c.x)) * ss(1.06, 0.98, c.y)) +
          t.muzzle * -0.004;
        if (o.ear.drop) l += t.ear * (o.ear.fur || 0.006);
        const [v, ins, across] = ear(o, c);
        if (t.ear > 0.3) {
          l *= 1 - 0.45 * ss(0.6, 1, v);
          if (ins > 0) l = 0.0006 + 0.06 * ss(0, 0.22, across) * (1 - across) ** 1.8 * (1 - 0.6 * v);
        }
        const ed = eyeD(o, c);
        if (hd > 0.3 && c.nz > 0) l *= 0.26 + 0.74 * ss(sp.eyes.r * 0.92, sp.eyes.r * 1.55, ed);
        const nd = hypot(c.x * 1.1, c.y - ny, c.z - nz);
        if (nd < 0.1) l *= 0.3 + 0.7 * ss(0.03, 0.09, nd);
        if (hd > 0.3 && c.nz > 0.2) l *= 0.45 + 0.55 * ss(0.008, 0.03, abs(c.y - ly) + max(0, abs(c.x) - 0.055) * 2); // short along the lips
        const behind = o.rump ? ss(0.0, -0.1, c.z) * ss(0.47, 0.4, c.y) * (t.torso + t.leg) : 0;
        if (t.torso + t.arm > 0.4 && c.y < 0.71 && c.y > 0.2 && abs(c.x) < 0.2)
          l *= 1 - (1 - behind) * (o.waist ? ss(0.58, 0.48, c.y) : ss(0.71, 0.64, c.y)) * (c.nz > -0.5 ? 0.74 : 0.4); // pressed flat by the apron
        l += 0.05 * behind * ss(0.42, 0.26, c.y); // long soft breeches
        if (t.tail > 0.3) {
          const n = q.length - 1,
            e = q[n],
            f = q[n - 1],
            dx = e[0] - f[0],
            dy = e[1] - f[1],
            dz = e[2] - f[2],
            L = hypot(dx, dy, dz),
            u = ((c.x - e[0]) * dx + (c.y - e[1]) * dy + (c.z - e[2]) * dz) / L,
            k = ss(-1.2, 0.05, u);
          l *= 1 - 0.3 * k;
          if (o.rump) l *= 0.4 + 0.6 * ss(0.06, 0.3, hypot(c.x - q[0][0], c.y - q[0][1], c.z - q[0][2])); // slim where it leaves the rump
        } // brush the tail to a point
        if (hd > 0.3 && c.nz > 0)
          l = l + (0.0032 - l) * ss(1.25, 0.85, hypot(c.x / (0.036 * o.muz), (c.y - ly + 0.016) / 0.034)); // room for a smile
        r.len = l * (o.coat || 1) * (t.paw + t.foot > 0.5 ? 0.9 : 1);
        r.gain = 0.5 * (1 - t.torso);
        r.thin = t.ear * ss(0, 0.35, v);
      },
      comb(c, g) {
        // which way the coat lies
        const t = c.t,
          s = sign(c.x) || 1,
          hd = t.head + t.bridge + t.muzzle;
        g.set(0, -1, -0.25).multiplyScalar(t.torso + 0.001);
        g.x += s * 0.85 * (t.arm + t.paw);
        g.y -= 0.5 * (t.arm + t.paw) + t.leg * 1 + t.foot * 0.15;
        g.z += t.foot * 1;
        if (t.tail > 0.2) {
          let b = 9,
            k = 0;
          for (let i = 0; i < q.length - 1; i++) {
            const d = hypot(
              c.x - (q[i][0] + q[i + 1][0]) / 2,
              c.y - (q[i][1] + q[i + 1][1]) / 2,
              c.z - (q[i][2] + q[i + 1][2]) / 2,
            );
            if (d < b) {
              b = d;
              k = i;
            }
          }
          g.x += (q[k + 1][0] - q[k][0]) * 9 * t.tail;
          g.y += (q[k + 1][1] - q[k][1]) * 9 * t.tail;
          g.z += (q[k + 1][2] - q[k][2]) * 9 * t.tail;
        }
        if (hd > 0.02) {
          const up = ss(0.86, 0.93, c.y),
            dx = c.x * (1.6 - 0.8 * up),
            dy = c.y - (up > 0.5 ? 0.86 : 0.87) - ny + 0.885,
            dz = c.z - nz - 0.005,
            l = hypot(dx, dy, dz) || 1;
          g.x += (dx / l) * hd;
          g.y += (dy / l - 0.22 * (1 - up)) * hd;
          g.z += (dz / l) * hd;
        }
        if (o.ear.drop) g.y -= 2.4 * t.ear;
        else if (t.ear > 0.1) {
          g.x += s * (o.ear.tip[0] - o.ear.base[0]) * 4 * t.ear;
          g.y += (o.ear.tip[1] - o.ear.base[1]) * 4 * t.ear;
        }
        if (t.ear > 0.3 && !o.ear.drop) {
          const [, ins, a] = ear(o, c);
          if (ins > 0) {
            g.x += s * 1.6 * (1 - a);
            g.y += 0.9;
            g.z += 0.8 * (1 - a);
          }
        }
        if (t.beard) {
          g.y -= 1.5 * t.beard;
          g.z += 0.3 * t.beard;
        }
      },
      ...x,
    };
  return sp;
};
/** Shared colouring: skin inside the ears. */
export const lit = (r, c, o, p) => {
  if (c.t.ear > 0.2 && !o.ear.drop) {
    const [, d, a] = ear(o, c);
    r.C = mix(col(p.skin), col(p.earHair), 0.85 * (1 - a) ** 1.6);
    r.f2 = d - 0.006;
  }
};

/* ---------- Bee ---------- */
const bo = {
  size: 0.9,
  build: 0.94,
  head: 0.97,
  jowl: 0.9,
  muz: 0.98,
  paw: 1.95,
  foot: 1.66,
  ear: { base: [0.122, 1.075, -0.03], tip: [0.268, 1.345, -0.045], r: 0.092 },
  tail: {
    r: 0.034,
    fur: 0.026,
    pts: [
      [0, 0.27, -0.13],
      [0.03, 0.24, -0.24],
      [0.07, 0.26, -0.34],
      [0.12, 0.33, -0.4],
      [0.17, 0.44, -0.41],
      [0.19, 0.55, -0.38],
      [0.17, 0.63, -0.33],
    ],
  },
};
export const BEE = sculpt(bo, {
  mood: 'bee',
  eyes: { r: 0.072, up: 0.46, lo: 0.7, tilt: 0.1, slant: 0.24, pupil: 0.62 },
  mouth: { frown: 1 },
  whisk: { n: 9, len: 0.2, brow: 4, browLen: 0.17 },
  gloom: 1,
  coats: [
    {
      name: 'Bee',
      iris: ['#c6c07e', '#97a062', '#4c5230'],
      nose: '#e39a9c',
      noseDark: '#a85f66',
      lip: '#8d5a5e',
      hair: '#fffaf0',
      rim: '#2a2024',
      earHair: '#cdbfba',
      A: '#1d1b1f',
      B: '#f7efe4',
      C: '#c48f8c',
      skin: '#c08c88',
      lidc: '#1f1b1e',
      tip: '#4f4d56',
      stray: 0,
    },
  ],
  coat(c, r) {
    const p = BEE.coats[0],
      t = c.t,
      ax = abs(c.x),
      hd = t.head + t.muzzle + t.bridge;
    r.A = col(p.A);
    r.B = col(p.B);
    r.C = col(p.C);
    r.f2 = NO;
    const edge = 0.905 - 0.03 * ss(0.05, 0.13, ax) - 0.022 * ss(0.12, 0.22, ax),
      blaze =
        (c.y > 0.93
          ? 0.05 * max(0, (1.055 - c.y) / 0.125) ** 0.75 - 0.03 * ss(1.04, 1.06, c.y)
          : 0.05 + (0.93 - c.y) * 0.3) - ax;
    const face = hd > 0.45 && c.nz > -0.35 && t.ear < 0.3 ? min(max(edge - c.y, blaze), (c.nz + 0.3) * 0.12) : NO;
    const bib = t.torso > 0.35 ? min((c.x > 0 ? 0.115 : 0.15) - ax + 0.02 * sin(c.y * 21), (c.nz + 0.15) * 0.1) : NO;
    const arm = t.arm > 0.4 ? ax - (c.x > 0 ? 0.285 : 0.175) + 0.03 * c.nz : NO,
      leg = t.leg > 0.4 ? max(0.2 - c.y, c.nz * 0.06 - 0.02) : NO;
    r.f1 = max(face, bib, arm, leg, t.paw + t.foot > 0.4 ? 0.04 : NO);
    if (t.muzzle > 0.4 || (hd > 0.4 && c.y < 0.8 && c.nz > -0.1)) r.f1 = max(r.f1, 0.03);
    lit(r, c, bo, p);
  },
});
/* ---------- PJ ---------- */
const jo = {
  waist: 1,
  size: 1.04,
  build: 1.12,
  head: 1.07,
  jowl: 1.1,
  muz: 1.06,
  paw: 1.08,
  foot: 1.08,
  ear: { base: [0.138, 1.07, -0.03], tip: [0.288, 1.32, -0.04], r: 0.092 },
  tail: {
    r: 0.038,
    fur: 0.03,
    pts: [
      [0, 0.28, -0.14],
      [0.03, 0.25, -0.26],
      [0.08, 0.28, -0.36],
      [0.14, 0.37, -0.42],
      [0.18, 0.49, -0.43],
      [0.19, 0.61, -0.4],
      [0.16, 0.7, -0.35],
    ],
  },
};
export const solid = (p, r) => {
  r.A = col(p.A);
  r.B = col(p.B);
  r.C = col(p.C);
  r.f1 = r.f2 = NO;
};
export const PJ = sculpt(jo, {
  mood: 'pj',
  waistApron: true,
  eyes: { r: 0.077, up: 0.58, lo: 0.7, tilt: 0.12, slant: 0.06, pupil: 0.66 },
  mouth: {},
  whisk: { n: 9, len: 0.22, brow: 4, browLen: 0.15 },
  coats: [
    {
      name: 'PJ',
      iris: ['#bfbd72', '#84985c', '#3a472b'],
      nose: '#3c3034',
      noseDark: '#120d10',
      lip: '#4a383c',
      hair: '#e8e2dc',
      rim: '#0f0c0e',
      earHair: '#6b5f62',
      A: '#1b1b20',
      B: '#f7f0e6',
      C: '#5a4448',
      skin: '#5e474a',
      lidc: '#1b1a1f',
      tip: '#4c4d57',
      stray: 0,
    },
  ],
  coat(c, r) {
    const p = PJ.coats[0];
    solid(p, r);
    if (c.nz > 0.1 && c.t.torso > 0.4) r.f1 = max(ell(c, 0.01, 0.56, 0.04, 0.036), ell(c, -0.012, 0.545, 0.022, 0.03));
    lit(r, c, jo, p);
  },
});
/* ---------- Kiko ---------- */
const ko = {
  rump: 1.24, // big, round and fluffy: he is proud of it
  size: 1.1,
  build: 1.05,
  head: 1.03,
  jowl: 1.02,
  muz: 1.14,
  paw: 1.2,
  foot: 1.18,
  coat: 1.45,
  beard: 1,
  ear: { base: [0.126, 1.08, -0.03], tip: [0.246, 1.385, -0.04], r: 0.104 },
  tail: {
    r: 0.078,
    fur: 0.08,
    bush: 1,
    pts: [
      [0, 0.41, -0.2],
      [0.045, 0.455, -0.35],
      [0.13, 0.545, -0.43],
      [0.23, 0.665, -0.46],
      [0.31, 0.8, -0.44],
      [0.36, 0.935, -0.39],
      [0.36, 1.05, -0.32],
    ],
  },
};
export const KIKO = sculpt(ko, {
  mood: 'kiko',
  sunny: 0.25,
  eyes: { r: 0.081, up: 0.74, lo: 0.74, tilt: 0.1, slant: 0, pupil: 0.68 },
  mouth: {},
  whisk: { n: 11, len: 0.31, brow: 5, browLen: 0.2 },
  tufts: 1,
  coats: [
    {
      name: 'Kiko',
      iris: ['#dcc276', '#b7a75c', '#5c5230'],
      nose: '#3a2f2e',
      noseDark: '#120d0c',
      lip: '#4a3a38',
      hair: '#efe9e0',
      rim: '#100d0c',
      earHair: '#8d8280',
      A: '#1e1b1b',
      B: '#f7f0e6',
      C: '#6b524e',
      skin: '#705652',
      lidc: '#1f1b1b',
      tip: '#544d4a',
      stray: 0,
    },
  ],
  coat(c, r) {
    const p = KIKO.coats[0];
    solid(p, r);
    if (c.t.beard > 0.1) r.A = mix(r.A, col('#352c29'), c.t.beard * ss(0.79, 0.75, c.y));
    lit(r, c, ko, p);
  },
});
