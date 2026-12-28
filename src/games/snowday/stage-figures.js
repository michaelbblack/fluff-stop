// The four snow friends as they look awake, each one a sculpture in the shape of its stack of balls. Facing +z, feet at 0.
import * as THREE from 'three';
import { B, C, E, bakeSpecies } from '../../chars-bake.js';
import { M } from '../../props-kit.js';
import { STACK } from './friends.js';
import { RAD } from './balls.js';
import { Clay } from './stage-stuff.js';

/** Heights of the middles of the balls, from the ground up. */
export const HIGH = Object.fromEntries(
  Object.entries(STACK).map(([k, sizes]) => {
    const y = [];
    sizes.forEach((s, i) => y.push(i ? y[i - 1] + (RAD[sizes[i - 1]] + RAD[s]) * 0.8 : RAD[s] * 0.93));
    return [k, y];
  }),
);
export const TOP = Object.fromEntries(
  Object.entries(HIGH).map(([k, y]) => [k, y[y.length - 1] + RAD[STACK[k].at(-1)]]),
);

const b = (tag, c, r, o) => E('body', tag, c, r, { k: 0.1, ...o }),
  h = (tag, c, r, o) => E('head', tag, c, r, { k: 0.08, ...o }),
  bc = (tag, p, q, ra, rb, o) => C('body', tag, p, q, ra, rb, { k: 0.08, ...o }),
  hc = (tag, p, q, ra, rb, o) => C('head', tag, p, q, ra, rb, { k: 0.05, ...o });
const [, by1] = HIGH.bunny,
  [, dy1] = HIGH.duck,
  [, cy1] = HIGH.capybara,
  [, py1, py2] = HIGH.panda,
  [, ty1] = HIGH.cat;

const SHAPES = {
  duck: {
    neck: 0.6,
    prims: [
      b('snow', [0, 0.32, 0], [0.38, 0.32, 0.4]),
      b('snow', [0, 0.5, -0.4], [0.13, 0.09, 0.2], { rot: [0.7, 0, 0] }),
      b('wing', [0.33, 0.38, -0.04], [0.1, 0.17, 0.27], { m: 1, k: 0.04, rot: [0.25, 0, 0.2] }),
      h('snow', [0, dy1, 0.03], [0.35, 0.33, 0.34]),
      h('blush', [0.2, dy1 - 0.08, 0.22], [0.1, 0.08, 0.08], { m: 1 }),
      hc('tuft', [0, dy1 + 0.28, 0], [0.02, dy1 + 0.46, 0.06], 0.07, 0.035),
      hc('tuft', [0, dy1 + 0.28, -0.03], [-0.07, dy1 + 0.4, -0.08], 0.06, 0.03),
    ],
    tint: { wing: '#fff0bf', blush: '#ffd9bd', tuft: '#ffe28a', snow: '#fdf9ec' },
  },
  bunny: {
    neck: 0.82,
    prims: [
      b('snow', [0, 0.45, 0], [0.5, 0.45, 0.48]),
      b('snow', [0, 0.32, -0.48], [0.17, 0.17, 0.16], { k: 0.04 }),
      b('snow', [0.23, 0.1, 0.4], [0.14, 0.1, 0.22], { m: 1, k: 0.04 }),
      b('snow', [0.2, 0.6, 0.42], [0.1, 0.09, 0.11], { m: 1, k: 0.04 }),
      h('snow', [0, by1, 0.03], [0.39, 0.35, 0.36]),
      h('blush', [0.17, by1 - 0.1, 0.25], [0.14, 0.11, 0.12], { m: 1 }),
      hc('ear', [0.14, by1 + 0.26, -0.02], [0.23, by1 + 0.86, -0.06], 0.1, 0.09, { m: 1, flat: 0.55 }),
    ],
    tint: { snow: '#f8f7fc', blush: '#ffdfe8', ear: '#fbeef5' },
  },
  capybara: {
    neck: 1.02,
    prims: [
      b('snow', [0, 0.6, 0], [0.66, 0.6, 0.66], { k: 0.14 }),
      b('back', [0, 0.62, -0.3], [0.58, 0.56, 0.5], { k: 0.14 }),
      b('paw', [0.3, 0.13, 0.55], [0.16, 0.13, 0.22], { m: 1, k: 0.05 }),
      b('paw', [0.36, 0.72, 0.54], [0.14, 0.11, 0.15], { m: 1, k: 0.05 }),
      h('back', [0, cy1 + 0.03, -0.02], [0.49, 0.46, 0.46], { k: 0.12 }),
      h('snout', [0, cy1 - 0.1, 0.36], [0.34, 0.27, 0.32], { k: 0.12 }),
      h('snout', [0, cy1 - 0.02, 0.5], [0.27, 0.2, 0.2], { k: 0.1 }),
      h('ear', [0.36, cy1 + 0.42, -0.1], [0.11, 0.13, 0.08], { m: 1, k: 0.03 }),
    ],
    tint: { snow: '#fbf3ea', back: '#edd3b6', paw: '#d9b08c', snout: '#e2bd98', ear: '#c99a76' },
  },
  panda: {
    neck: py1 + 0.38,
    prims: [
      b('snow', [0, 0.6, 0], [0.65, 0.6, 0.64], { k: 0.12 }),
      b('paw', [0.3, 0.12, 0.52], [0.17, 0.12, 0.24], { m: 1, k: 0.04 }),
      b('fur', [0, py1, 0], [0.5, 0.48, 0.48], { k: 0.12 }),
      bc('paw', [0.42, py1 + 0.12, 0.14], [0.27, py1 - 0.22, 0.5], 0.13, 0.12, { m: 1, k: 0.04 }),
      bc('tail', [0.2, 0.3, -0.5], [0.82, 0.42, -0.42], 0.19, 0.24, { k: 0.06 }),
      bc('tail', [0.82, 0.42, -0.42], [1.08, 0.92, -0.22], 0.24, 0.15, { k: 0.1 }),
      h('fur', [0, py2 + 0.03, 0], [0.44, 0.37, 0.38]),
      h('mask', [0.25, py2 - 0.07, 0.18], [0.18, 0.16, 0.16], { m: 1 }),
      h('mask', [0, py2 - 0.08, 0.33], [0.15, 0.11, 0.13], { k: 0.06 }),
      h('ear', [0.33, py2 + 0.33, -0.03], [0.15, 0.17, 0.08], { m: 1, k: 0.03, rot: [0, 0, -0.35] }),
    ],
    tint: { snow: '#fbf5f0', paw: '#b87460', fur: '#f3b596', tail: '#f0a785', mask: '#fffaf5', ear: '#fffaf5' },
  },
  cat: {
    neck: 0.84,
    prims: [
      b('snow', [0, 0.46, 0], [0.49, 0.46, 0.47], { k: 0.12 }),
      b('paw', [0.21, 0.1, 0.42], [0.14, 0.1, 0.2], { m: 1, k: 0.04 }),
      bc('snow', [0.22, 0.62, 0.36], [0.17, 0.36, 0.5], 0.1, 0.105, { m: 1, k: 0.04 }),
      bc('tail', [0.12, 0.2, -0.42], [0.62, 0.26, -0.34], 0.12, 0.13, { k: 0.06 }),
      bc('tail', [0.62, 0.26, -0.34], [0.8, 0.74, -0.2], 0.13, 0.11, { k: 0.1 }),
      bc('tail', [0.8, 0.74, -0.2], [0.64, 0.98, -0.12], 0.11, 0.1, { k: 0.08 }),
      h('snow', [0, ty1, 0], [0.5, 0.42, 0.43], { k: 0.1 }),
      h('snow', [0.2, ty1 - 0.12, 0.16], [0.24, 0.2, 0.22], { m: 1, k: 0.1 }),
      h('muzzle', [0.075, ty1 - 0.13, 0.36], [0.12, 0.09, 0.1], { m: 1, k: 0.05 }),
      hc('ear', [0.3, ty1 + 0.26, -0.02], [0.39, ty1 + 0.62, -0.03], 0.19, 0.035, { m: 1, flat: 0.55 }),
    ],
    tint: { snow: '#fbf9fb', paw: '#ffffff', tail: '#f3eef8', muzzle: '#ffffff', ear: '#f6f0f8' },
  },
};

const ball = (n = 10) => new THREE.SphereGeometry(1, n, Math.ceil(n * 0.75));
/** Lays a small shape on the sculpture, facing out of it. */
function on(K, x, y, s, out = 0) {
  const f = K.front(x, y),
    q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), f.n);
  return new THREE.Matrix4().compose(f.p.addScaledVector(f.n, out), q, new THREE.Vector3(...s));
}
function eyes(cl, K, x, y, r) {
  const g = ball(14);
  for (const s of [-1, 1]) {
    const c = K.front(x * s, y).p.y;
    cl.add(g, '#2b1c22', { m: on(K, x * s, y, [r, r * 1.16, r * 0.62], r * 0.1), eye: c });
    cl.add(g, '#ffffff', {
      m: on(K, x * s + r * 0.28, y + r * 0.42, [r * 0.34, r * 0.34, r * 0.22], r * 0.62),
      emis: 0.5,
      eye: c,
    });
  }
}
/** A knitted scarf: a thick ring with stripes and an end that hangs down in front. */
function scarf(cl, y, r, rz, th, side = 1, two = null) {
  const g = new THREE.TorusGeometry(1, th / r, 10, 40).rotateX(Math.PI / 2),
    part = (x, z) => Math.floor((Math.atan2(x, z) + 9) / 0.262),
    dyeRing = (k, x, yy, z, c) => c.set(two ? two[part(x, z) & 1] : part(x, z) % 3 === 0 ? '#fff4e2' : '#ffffff');
  cl.add(g, dyeRing, { m: M(0, y, 0, 0.1, 0, 0, [r, r * 1.15, rz]), dye: 1, head: 0.35 });
  const e = new THREE.CapsuleGeometry(th * 1.05, th * 3.2, 4, 10);
  for (const [dx, a, l] of [
    [0, 0.22, 1],
    [th * 1.5, 0.55, 0.8],
  ])
    cl.add(e, (k, x, yy, z, c) => c.set(two ? two[dx ? 1 : 0] : yy < y - th * 3 * l ? '#fff0d8' : '#ffffff'), {
      m: M((r * 0.42 + dx) * side, y - th * 1.9 * l, rz * 0.98, -0.3, 0, a * side, [1, l, 0.55]),
      dye: 1,
      head: 0.2,
    });
  cl.add(ball(10), two ? two[0] : '#ffffff', {
    m: M(r * 0.42 * side, y, rz * 0.98, 0, 0, 0, [th * 1.35, th * 1.25, th]),
    dye: 1,
    head: 0.3,
  });
}

const EXTRA = {
  duck(cl, K, knit) {
    eyes(cl, K, 0.155, dy1 + 0.09, 0.062);
    const beak = ball(14);
    cl.add(beak, '#ff9a2e', { m: M(0, dy1 - 0.05, 0.42, -0.12, 0, 0, [0.16, 0.055, 0.17]) });
    cl.add(beak, '#f07f1e', { m: M(0, dy1 - 0.09, 0.39, 0.1, 0, 0, [0.12, 0.035, 0.13]) });
    for (const s of [-1, 1])
      cl.add(beak, '#ff9a2e', { m: M(0.17 * s, 0.1, 0.42, -0.25, 0.25 * s, 0, [0.13, 0.075, 0.17]), head: 0 });
    knit(cl, 0.6, 0.31, 0.32, 0.065);
  },
  bunny(cl, K, knit) {
    eyes(cl, K, 0.16, by1 + 0.05, 0.068);
    const g = ball(12);
    cl.add(g, '#ff7f9e', { m: on(K, 0, by1 - 0.06, [0.05, 0.038, 0.035], 0.012) });
    for (const s of [-1, 1])
      cl.add(g, '#ffb3c9', { m: M(0.192 * s, by1 + 0.58, 0.012, -0.05, 0, -0.15 * s, [0.05, 0.24, 0.02]) });
    knit(cl, 0.83, 0.33, 0.34, 0.075, -1);
  },
  capybara(cl, K, knit) {
    eyes(cl, K, 0.31, cy1 + 0.17, 0.07);
    const g = ball(12);
    for (const s of [-1, 1]) cl.add(g, '#5a3a34', { m: on(K, 0.09 * s, cy1 + 0.06, [0.04, 0.028, 0.02], 0.004) });
    // the fruit that belongs on every bathing capybara
    cl.add(ball(18), '#ff9d1e', { m: M(0, cy1 + 0.6, -0.04, 0, 0, 0.08, [0.17, 0.145, 0.17]) });
    cl.add(g, '#5f9a4a', { m: M(0.06, cy1 + 0.75, -0.04, 0, 0.4, 0.35, [0.1, 0.016, 0.05]) });
    cl.add(g, '#7a5230', { m: M(0, cy1 + 0.745, -0.04, 0, 0, 0, [0.018, 0.03, 0.018]) });
    knit(cl, cy1 - 0.46, 0.5, 0.5, 0.095);
  },
  panda(cl, K, knit) {
    eyes(cl, K, 0.17, py2 + 0.07, 0.07);
    const g = ball(12);
    cl.add(g, '#3a2226', { m: on(K, 0, py2 - 0.02, [0.055, 0.042, 0.035], 0.012) });
    for (const s of [-1, 1])
      cl.add(g, '#8d4636', { m: M(0.335 * s, py2 + 0.34, 0.045, 0, 0, -0.35 * s, [0.08, 0.1, 0.02]) });
    knit(cl, py1 + 0.4, 0.39, 0.38, 0.085, -1);
  },
  cat(cl, K, knit) {
    const g = ball(14),
      whisker = new THREE.CapsuleGeometry(0.009, 0.26, 3, 6);
    for (const s of [-1, 1]) {
      // green eyes with a tall pupil, like the two who built it
      const e = ty1 + 0.05,
        eye = K.front(0.19 * s, e).p.y;
      cl.add(g, '#2b1c22', { m: on(K, 0.19 * s, e, [0.108, 0.118, 0.05], 0.004), eye });
      cl.add(g, '#a8d94e', { m: on(K, 0.19 * s, e, [0.09, 0.1, 0.055], 0.01), emis: 0.18, eye });
      cl.add(g, '#2b1c22', { m: on(K, 0.19 * s, e, [0.042, 0.082, 0.05], 0.025), eye });
      cl.add(g, '#ffffff', { m: on(K, 0.19 * s + 0.03, e + 0.045, [0.026, 0.026, 0.02], 0.07), emis: 0.5, eye });
      cl.add(g, '#ffb3c9', { m: M(0.335 * s, ty1 + 0.4, 0.075, -0.08, 0, -0.24 * s, [0.075, 0.15, 0.02]) });
      for (const k of [-1, 1])
        cl.add(whisker, '#7d6a78', {
          m: M(0.36 * s, ty1 - 0.115 + k * 0.045, 0.36, 0, 0.5 * s, Math.PI / 2 + k * s * 0.16),
        });
    }
    cl.add(g, '#ff7f9e', { m: on(K, 0, ty1 - 0.07, [0.052, 0.036, 0.035], 0.014) });
    knit(cl, 0.85, 0.35, 0.36, 0.085, -1, ['#ff8f6b', '#4fc3ff']); // one half each
  },
};

const W0 = new THREE.Color(),
  W1 = new THREE.Color();
/** dressed: with the scarf, as they are built on a snow day. */
export function sculpt(species, quality, dressed = true) {
  const S = SHAPES[species],
    big = species === 'capybara' || species === 'panda',
    K = bakeSpecies({ prims: S.prims, cell: (big ? 0.062 : 0.048) * [1.6, 1.45, 1.35, 1.25][quality] }),
    n = K.tags.length;
  // on a coarse mesh a few corners belong to no triangle and come out as 0/0: harmless to look at, but not to measure
  for (const a of [K.pos, K.nor, K.T, K.ao]) for (let k = 0; k < a.length; k++) if (!Number.isFinite(a[k])) a[k] = 0;
  const SNOW = new THREE.Color('#f6f8fd'),
    tints = K.tags.map(t => new THREE.Color(S.tint[t]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(K.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(K.nor, 3));
  g.setIndex(new THREE.BufferAttribute(K.idx, 1));
  const cl = new Clay(S.neck);
  const headOf = k => {
    let w = 0;
    for (let q = 0; q < 4; q++) if (K.bi[k * 4 + q] === B.head) w += K.bw[k * 4 + q] / 255;
    return w;
  };
  cl.add(
    g,
    (k, x, y, z, c) => {
      c.setRGB(0, 0, 0);
      for (let t = 0; t < n; t++) c.add(W0.copy(tints[t]).multiplyScalar(K.T[k * n + t]));
      if (species === 'panda') {
        // rings round the tail, and a dark line from the eyes down the cheeks
        const t = K.T[k * n + K.tags.indexOf('tail')];
        if (t > 0.5 && Math.sin((x * 0.8 + y) * 15) > 0.1) c.lerp(W1.set('#fbe3cf'), 0.85);
        const u = Math.exp(-(((Math.abs(x) - 0.2) / 0.05) ** 2) - ((y - (py2 - 0.08)) / 0.12) ** 2) * (z > 0.1 ? 1 : 0);
        c.lerp(W1.set('#c4694a'), u * 0.7);
      }
      // fresh frost lies on whatever faces the sky
      const up = K.nor[k * 3 + 1] + 0.1 * Math.sin(x * 13 + z * 9) * Math.sin(z * 11 - x * 7);
      c.lerp(SNOW, 0.6 * Math.min(1, Math.max(0, (up - 0.78) / 0.2)));
      // creases hold blue shade
      const a = Math.min(1, K.ao[k] * 1.1);
      c.multiply(W1.setRGB(0.6 + 0.4 * a, 0.68 + 0.32 * a, 0.84 + 0.16 * a));
    },
    { snow: 1, head: headOf },
  );
  g.dispose();
  EXTRA[species](cl, K, dressed ? scarf : () => {});
  return cl.build();
}
export const sculptAll = quality => Object.fromEntries(Object.keys(SHAPES).map(k => [k, sculpt(k, quality)]));

export const SCARVES = ['#e8503f', '#2fa39c', '#f3a934'].map(c => new THREE.Color(c));

/** A paper lantern on a crook, stuck in the snow beside an open path. */
export function lantern() {
  const cl = new Clay(),
    post = new THREE.CylinderGeometry(0.022, 0.03, 0.78, 6),
    knob = ball(10);
  cl.add(post, '#8a5234', { m: M(0, 0.39, 0), head: 0 });
  cl.add(new THREE.TorusGeometry(0.1, 0.02, 6, 10, Math.PI), '#8a5234', { m: M(0.1, 0.78, 0), head: 0 });
  cl.add(ball(14), '#ffc56e', { m: M(0.2, 0.62, 0, 0, 0, 0, [0.125, 0.135, 0.125]), emis: 1, head: 0 });
  for (const y of [0.745, 0.495])
    cl.add(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 10), '#7a3f2c', { m: M(0.2, y, 0), head: 0 });
  cl.add(knob, '#f4f8fd', { m: M(0.2, 0.775, 0, 0, 0, 0, [0.085, 0.045, 0.085]), snow: 1, head: 0 });
  cl.add(knob, '#f4f8fd', { m: M(0, 0.03, 0, 0, 0, 0, [0.13, 0.07, 0.13]), snow: 1, head: 0 });
  return cl.build();
}
