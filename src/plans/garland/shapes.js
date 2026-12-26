// What the fair in Maple Hollow is built from: the shapes only, in the same painted material as every other prop.
import * as THREE from 'three';
import { Builder, CELL, M, TAU, ball, blob, bow, petal, rbox, tube } from '../../props-kit.js';
import { blossom } from '../../props-items.js';

const wood = { cell: CELL.wood, uv: 'long', rough: 0.9 };
/** One flower head, facing up, about 1 across. */
export const flowerHead = (type, lod) => {
  const b = new Builder();
  blossom(b, type, 0.5, M(), lod);
  return b.build();
};
/** A maple leaf lying flat, tip along +z, 1 long. Tinted leaf by leaf. */
export function mapleLeaf() {
  const pts = [],
    ix = [];
  // half an outline, mirrored: stalk, lower lobe, side lobe, tip
  const half = [
    [0.03, 0],
    [0.27, -0.04],
    [0.24, 0.13],
    [0.5, 0.3],
    [0.36, 0.42],
    [0.42, 0.62],
    [0.2, 0.56],
    [0.16, 0.74],
  ];
  const ring = [...half, [0, 1], ...half.map(([x, z]) => [-x, z]).reverse()];
  const lift = (x, z) => 0.1 * Math.abs(x) - 0.12 * z * z + 0.02;
  pts.push(0, 0.02, 0.34);
  for (const [x, z] of ring) pts.push(x, lift(x, z), z);
  for (let i = 1; i < ring.length; i++) ix.push(0, i + 1, i);
  ix.push(0, 1, ring.length);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pts.length / 3) * 2), 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  const b = new Builder();
  b.add(g, (x, y, z, u, v, c) => c.setScalar(0.72 + 0.28 * Math.min(1, Math.hypot(x, z - 0.34) * 2.2)), {
    rough: 0.7,
    fuzz: 0.5,
  });
  return b.build();
}
/** A paper lantern hanging from its origin, 1 tall. White: each is lit in its own colour. */
export function lantern() {
  const b = new Builder(),
    pts = [];
  for (let i = 0; i <= 12; i++) {
    const a = 0.32 + (i / 12) * (Math.PI - 0.64);
    pts.push(new THREE.Vector2(0.46 * Math.sin(a) * (i % 2 ? 1 : 0.94), -0.56 + 0.36 * Math.cos(a)));
  }
  b.add(new THREE.LatheGeometry(pts, 16), '#ffffff', { emis: 0.62, rough: 0.7, vary: 0 });
  for (const y of [-0.21, -0.92])
    b.add(new THREE.CylinderGeometry(0.13, 0.15, 0.06, 10), '#8a5a3a', { m: M(0, y, 0), vary: 0 });
  b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 5), '#6b4030', { m: M(0, -0.09, 0), vary: 0 });
  b.add(new THREE.CylinderGeometry(0.03, 0.07, 0.22, 6), '#ffd36b', { m: M(0, -1.05, 0), vary: 0, emis: 0.1 });
  return b.build();
}
/** Bare twigs winding round the arch, a few leaves left on them. at(a, along, front) gives a point beside the rim. */
export function twigs(at) {
  const b = new Builder();
  for (const [turns, shift, r] of [
    [7, 0, 0.028],
    [6, 2.1, 0.022],
    [8, 4.2, 0.018],
  ]) {
    const p = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60,
        w = t * turns * TAU + shift;
      p.push(at(-0.24 + t * 3.62, Math.cos(w) * 0.13, Math.sin(w) * 0.15));
    }
    b.add(tube(p, r, 150, 5), ['#7a4a2c', '#9c6a40'], wood);
  }
  for (let i = 0; i < 16; i++) {
    const a = 0.02 + (i / 15) * 3.1,
      s = i % 2 ? 1 : -1,
      p = at(a, 0.12, s * 0.12),
      q = at(a + 0.05, 0.3 + 0.06 * (i % 3), s * 0.24);
    b.add(tube([p, at(a + 0.04, 0.22, s * 0.16), q], 0.011, 4, 4, false, 0.4), '#8a5a38', wood);
  }
  return b.build();
}
/** A satin ribbon from a leg to the middle, hanging a little. dir: which way it runs from its own leg. */
export function ribbon(len, dir) {
  const g = new THREE.PlaneGeometry(len, 0.17, 24, 2),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const t = P.getX(i) / len + 0.5;
    P.setXYZ(
      i,
      dir * t * len,
      P.getY(i) - 0.2 * Math.sin((t * Math.PI) / 2) + 0.012 * Math.sin(t * 14),
      0.035 * Math.sin(t * 9) + 0.03,
    );
  }
  g.computeVertexNormals();
  const b = new Builder();
  b.add(g, (x, y, z, u, v, c) => c.set(Math.abs(v - 0.5) > 0.36 ? '#ffe9c4' : '#f2543d'), { rough: 0.45, fuzz: 0.6 });
  return b.build();
}
export function ribbonBow() {
  const b = new Builder();
  bow(b, M(), 0.36, '#ff6a4d', '#d63a2c');
  return b.build();
}
const pumpkin = (b, x, y, z, r, c0 = '#d9641e', c1 = '#ffa03c') => {
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * TAU;
    b.add(ball(r * 0.62, 9, 7), [c0, c1], {
      m: M(x + Math.cos(a) * r * 0.42, y + r * 0.6, z + Math.sin(a) * r * 0.42, 0, -a, 0, [1, 0.96, 0.72]),
      rough: 0.6,
    });
  }
  b.add(tube([[x, y + r * 0.95, z], [x + r * 0.05, y + r * 1.3, z], [x + r * 0.25, y + r * 1.45, z]], r * 0.11, 4, 5), '#6f8a3c'); // prettier-ignore
};
const apples = (b, x, y, z, w, d, seed) => {
  for (let i = 0; i < 14; i++) {
    const u = ((i * 0.618 + seed) % 1) - 0.5,
      v = ((i * 0.382 + seed * 1.7) % 1) - 0.5;
    b.add(ball(0.07, 8, 6), i % 4 ? ['#b8261f', '#f0563d'] : ['#9a9a2c', '#dcd257'], {
      m: M(x + u * w, y + 0.03 + 0.03 * (i % 3), z + v * d),
      rough: 0.4,
      fuzz: 0.4,
    });
  }
};
export const STALL = { w: 1.86, d: 1.0, post: 1.62, back: 2.02 };
/** A market stall as it stands all day: counter, posts, and what it sells. kind 0: apples and cider. 1: pies and pumpkins. */
export function stall(kind) {
  const b = new Builder(),
    { w, d, post, back } = STALL;
  b.add(rbox(w, 0.1, d * 0.72, 0.03), ['#a9683f', '#d29a63'], { ...wood, m: M(0, 0.72, 0.1) });
  for (let k = 0; k < 9; k++)
    b.add(rbox(w / 9 + 0.004, 0.62, 0.05, 0.015), k % 2 ? '#fff3dc' : kind ? '#e9a23b' : '#d9543f', {
      m: M(-w / 2 + ((k + 0.5) * w) / 9, 0.38, d * 0.42),
      cell: CELL.linen,
      rough: 0.95,
    });
  for (const x of [-1, 1]) {
    b.add(rbox(0.05, 0.62, d * 0.6, 0.015), '#c98d58', { ...wood, m: M(x * (w / 2 - 0.03), 0.38, 0.08) });
    b.add(new THREE.CylinderGeometry(0.04, 0.045, post, 8), ['#8a5434', '#b97d4c'], { m: M((x * w) / 2, post / 2, d * 0.45), ...wood }); // prettier-ignore
    b.add(new THREE.CylinderGeometry(0.04, 0.045, back, 8), ['#8a5434', '#b97d4c'], { m: M((x * w) / 2, back / 2, -d * 0.4), ...wood }); // prettier-ignore
  }
  b.add(new THREE.CylinderGeometry(0.03, 0.03, w + 0.12, 6), '#b97d4c', { m: M(0, back, -d * 0.4, 0, 0, Math.PI / 2) });
  b.add(new THREE.CylinderGeometry(0.03, 0.03, w + 0.12, 6), '#b97d4c', { m: M(0, post, d * 0.45, 0, 0, Math.PI / 2) });
  if (!kind) {
    for (const x of [-0.62, -0.1]) {
      b.add(rbox(0.46, 0.13, 0.42, 0.02), '#c98d58', { ...wood, m: M(x, 0.83, 0.2, 0.2) });
      apples(b, x, 0.9, 0.2, 0.34, 0.28, x + 1);
    }
    b.add(new THREE.CylinderGeometry(0.17, 0.17, 0.34, 14), ['#8a4f2c', '#c5824c'], { m: M(0.55, 0.95, 0.12, 0, 0, 0), ...wood }); // prettier-ignore
    for (const y of [0.85, 1.05]) b.add(new THREE.TorusGeometry(0.175, 0.016, 5, 18).rotateX(Math.PI / 2), '#6f6f78', { m: M(0.55, y, 0.12) }); // prettier-ignore
    for (const x of [0.36, 0.74]) b.add(new THREE.CylinderGeometry(0.055, 0.045, 0.11, 10), '#fff0d8', { m: M(x, 0.83, 0.38) }); // prettier-ignore
  } else {
    for (const [x, z] of [
      [-0.66, 0.28],
      [-0.28, 0.16],
      [0.1, 0.3],
    ]) {
      b.add(new THREE.CylinderGeometry(0.17, 0.13, 0.07, 16), '#d9a05c', { m: M(x, 0.81, z) });
      b.add(ball(0.155, 14, 7), ['#a8421f', '#e88a35'], { m: M(x, 0.84, z, 0, 0, 0, [1, 0.32, 1]), rough: 0.5 });
      for (const a of [0, 0.7, -0.7, 1.4])
        b.add(rbox(0.3 * Math.cos(a * 0.6), 0.018, 0.028, 0.006, 1), '#f3cd8a', { m: M(x, 0.893, z, 0, a) });
    }
    pumpkin(b, 0.62, 0.76, 0.2, 0.19);
  }
  // round the foot of it, where nobody walks
  const s = kind ? 1 : -1;
  pumpkin(b, s * 1.12, 0, 0.12, 0.25);
  pumpkin(b, s * 1.2, 0, 0.55, 0.16, '#e9b36a', '#ffe2a8');
  if (kind) pumpkin(b, s * 0.98, 0, 0.62, 0.13, '#c94a1c', '#ff8a34');
  return b.build();
}
/** The roof of a stall, hinged along its back rail: rolled up before the fair (scaled flat), let down over the counter after. */
export function awning(kind) {
  const b = new Builder(),
    { w, d, post, back } = STALL,
    n = 9,
    L = Math.hypot(d * 0.95, back - post) + 0.22,
    drop = Math.atan2(back - post, d * 0.95);
  for (let k = 0; k < n; k++) {
    const g = new THREE.PlaneGeometry((w + 0.2) / n, L, 1, 4).rotateX(-Math.PI / 2);
    const c = k % 2 ? '#fff5e2' : kind ? '#f0a531' : '#e2523c',
      x = -(w + 0.2) / 2 + ((k + 0.5) * (w + 0.2)) / n;
    b.add(g, c, { m: M(x, -Math.sin(drop) * (L / 2), Math.cos(drop) * (L / 2), drop), cell: CELL.linen, rough: 0.9 });
    // a scalloped hem
    const h = new THREE.CircleGeometry((w + 0.2) / n / 2, 10, Math.PI, Math.PI);
    b.add(h, c, { m: M(x, -Math.sin(drop) * L, Math.cos(drop) * L + 0.004), cell: CELL.linen, rough: 0.9 });
  }
  return b.build();
}
/** The cloth over a stall that is still closed. */
export function dustSheet() {
  const b = new Builder(),
    { w, d } = STALL;
  const g = new THREE.PlaneGeometry(w + 0.24, d + 0.5, 16, 14).rotateX(-Math.PI / 2),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      z = P.getZ(i),
      ex = Math.max(0, Math.abs(x) - w / 2 + 0.02),
      ez = Math.max(0, z - d * 0.36),
      e = Math.max(ex, ez);
    const bump = 0.1 * Math.exp(-((x + 0.4) ** 2 + z * z) * 9) + 0.13 * Math.exp(-((x - 0.5) ** 2 + z * z) * 12);
    P.setXYZ(
      i,
      x - Math.sign(x) * ex * 0.6 + 0.02 * Math.sin(z * 14) * (ex > 0),
      1.17 + bump * 0.7 - Math.min(0.5, e * 1.7) + 0.012 * Math.sin(x * 11 + z * 5),
      z - ez * 0.75 + 0.025 * Math.sin(x * 15) * (ez > 0),
    );
  }
  g.computeVertexNormals();
  b.add(g, '#efe2c8', { cell: CELL.gingham, uv: 'xz', rough: 0.95 });
  return b.build();
}
export const COVER = 1.74; // where the top of the cloth lies, in metres
/** The cloth over the camera until the fair opens, tied with a bow. Its origin is the top. */
export function cover() {
  const b = new Builder(),
    g = new THREE.CylinderGeometry(0.3, 0.52, 0.8, 32, 6, true),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      z = P.getZ(i),
      a = Math.atan2(z, x),
      down = 0.4 - P.getY(i),
      k = 1 + (down / 0.8) * 0.12 * Math.sin(a * 7);
    P.setXYZ(i, x * k, -0.03 - down * (1 + 0.1 * Math.sin(a * 4)), z * k + 0.02);
  }
  g.computeVertexNormals();
  const cloth = (x, y, z, u, v, c) => c.set((Math.floor(u * 22) + Math.floor(v * 6)) % 2 ? '#fff3dc' : '#e8654a');
  b.add(g, cloth, { rough: 0.9 });
  b.add(ball(0.305, 20, 6), '#e8654a', { m: M(0, -0.05, 0.02, 0, 0, 0, [1, 0.3, 1]), rough: 0.9 });
  bow(b, M(0, 0.05, 0.08, -0.7), 0.32, '#ffd36b', '#e39a34');
  return b.build();
}
/** Hay, a barrel and a heap of pumpkins for the back corners. */
export function corner(at) {
  const b = new Builder();
  for (const [x, y, z, a, s] of at.hay) {
    b.add(rbox(0.86, 0.42, 0.46, 0.07), ['#cf9b42', '#f3cf74'], { m: M(x, y + 0.21, z, 0, a, 0, s), cell: CELL.straw });
    for (const k of [-0.22, 0.22])
      b.add(rbox(0.035, 0.44, 0.48, 0.01, 1), '#b5503a', { m: M(x + Math.cos(a) * k * s, y + 0.21, z - Math.sin(a) * k * s, 0, a, 0, s) }); // prettier-ignore
  }
  for (const [x, y, z, r, pale] of at.pumpkins)
    pale ? pumpkin(b, x, y, z, r, '#e9b36a', '#ffe6b4') : pumpkin(b, x, y, z, r);
  return b.build();
}
export function bulb() {
  const b = new Builder();
  b.add(blob(0.5, 0, 1, 0, 8, 6), '#ffffff', { emis: 0.9, vary: 0, rough: 0.4 });
  return b.build();
}
/** One pennant hanging from its origin, 1 wide. */
export function pennant() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0, -1.15, 0.05], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0.5, 0], 2));
  g.setIndex([0, 2, 1]);
  g.computeVertexNormals();
  const b = new Builder();
  b.add(g, '#ffffff', { cell: CELL.linen, rough: 0.9, vary: 0 });
  return b.build();
}
/** A little brass hook with a loop of string: a garland goes here. */
export function hook() {
  const b = new Builder();
  b.add(new THREE.TorusGeometry(0.5, 0.13, 8, 20), '#ffffff', { emis: 0.35, rough: 0.35, vary: 0 });
  return b.build();
}
export { petal };
