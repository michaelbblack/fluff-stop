// The scarves of three friends who came together (sim/friends.js): the same thick scarf on all three and on nobody else.
// The first trio of the day has broad stripes and fringed ends, the second big dots and pompoms, for one of the first may still be
// about when they arrive. The pattern says who belongs together; the colors only have to look nice.
import * as THREE from 'three';
import { CELL, M, ball, tube } from './props-kit.js';

const LIGHT = new THREE.Color('#ffdf6b'),
  DARK = new THREE.Color('#1f5597'),
  RED = new THREE.Color('#c4304f'),
  CREAM = '#fff3d6',
  WOOL = { cell: CELL.linen, rough: 0.95, fuzz: 0.8, vary: 0.04, emis: 0.24 };
const stripe = (at, c) => c.copy(((at % 1) + 1) % 1 < 0.5 ? LIGHT : DARK),
  cloth = (dots, at, c) => (dots ? c.copy(RED) : stripe(at, c));
/** Which scarf a group wears, by its number in the book: '' for stripes, '-dots' for dots. */
export const patternOf = id => (id % 2 ? '' : '-dots');
const Y = new THREE.Vector3(0, 1, 0);
/** A flat knitted dot of this size on the cloth, facing out. deep: how far it stands out. */
const dot = (b, p, out, size, deep) =>
  b.add(ball(1, 9, 5), CREAM, {
    ...WOOL,
    m: new THREE.Matrix4().compose(
      p,
      new THREE.Quaternion().setFromUnitVectors(Y, out),
      new THREE.Vector3(size, deep, size),
    ),
  });

/* How it sits on each body, measured from the joint of the head, where chars.js hangs it. ring: how thick the neck is from the front
   to the back, every 22.5 degrees. y, tilt: where that was measured, front down. back: over the shoulders, height by distance.
   fall: how far the end in front stands out; on four legs it leans back, because sitting down turns it forward. */
const BODY = {
  bunny: {
    fall: 0.2,
    y: 0,
    tilt: 0.4,
    ring: [0.146, 0.152, 0.168, 0.18, 0.182, 0.186, 0.204, 0.225, 0.235],
    back: [0.11, 0.1, 0.07, 0.0],
  },
  duck: {
    fall: 0.4,
    y: 0.03,
    tilt: 0.1,
    ring: [0.172, 0.174, 0.178, 0.178, 0.17, 0.162, 0.162, 0.17, 0.178],
    back: [0.05, -0.01, -0.09, -0.17],
  },
  sheep: {
    fall: -0.7,
    y: -0.03,
    tilt: 0.5,
    ring: [0.18, 0.184, 0.192, 0.196, 0.214, 0.244, 0.278, 0.3, 0.308],
    back: [0.12, 0.1, 0.06, 0.02],
  },
  capybara: {
    fall: -0.6,
    y: 0.02,
    tilt: 0.55,
    ring: [0.156, 0.162, 0.168, 0.166, 0.16, 0.156, 0.158, 0.162, 0.164],
    back: [0.09, 0.085, 0.08, 0.08],
  },
  panda: {
    fall: -0.7,
    y: 0,
    tilt: 0.4,
    ring: [0.14, 0.15, 0.174, 0.196, 0.188, 0.164, 0.152, 0.156, 0.158],
    back: [0.05, 0.043, 0.035, 0.02],
  },
};
export const WEARERS = Object.keys(BODY);

const X = new THREE.Vector3(1, 0, 0);
/** A flat piece of scarf along a line, with a fringe or pompoms at the far end, or at both. wide, side: across it. stripes: how many pairs. */
function piece(b, points, { dots = false, wide = 0.19, thick = 0.042, stripes = 3, side = X, both = false } = {}) {
  const line = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))),
    N = stripes * 8,
    g = new THREE.BoxGeometry(1, 1, 1, 4, 1, N),
    P = g.attributes.position,
    v = new THREE.Vector3(),
    t = new THREE.Vector3(),
    s = new THREE.Vector3(),
    up = new THREE.Vector3(),
    frame = k => {
      line.getPoint(k, v);
      line.getTangent(k, t);
      s.copy(side).addScaledVector(t, -side.dot(t)).normalize();
      up.crossVectors(t, s);
    };
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      k = P.getZ(i) + 0.5;
    frame(k);
    // plump in the middle, thin at the hem
    v.addScaledVector(s, x * wide).addScaledVector(up, y * thick * (1.5 - 3.4 * x * x));
    P.setXYZ(i, v.x, v.y, v.z);
  }
  // every ring of corners belongs to one stripe, so the edges between them stay short
  const at = new Float32Array(P.count),
    Z = new THREE.BoxGeometry(1, 1, 1, 4, 1, N).attributes.position;
  for (let i = 0; i < P.count; i++) at[i] = Z.getZ(i) + 0.5;
  g.computeVertexNormals();
  const uv = g.attributes.uv;
  for (let i = 0; i < P.count; i++) uv.setXY(i, uv.getX(i), at[i]);
  b.add(g, (x, y, z, u, w, c) => cloth(dots, w * stripes + 0.02, c), WOOL);
  if (dots) {
    // one in the middle, two at the sides, and so on; they show on both faces
    const rows = 5,
      size = wide * 0.15;
    for (let r = 0; r < rows; r++)
      for (const x of r % 2 ? [-0.27, 0.27] : [0]) {
        frame((r + 0.6) / rows);
        dot(b, v.addScaledVector(s, x * wide).clone(), up.normalize().clone(), size, thick * 0.75 + 0.009);
      }
    for (const k of both ? [0, 1] : [1])
      for (const x of [-0.34, 0, 0.34]) {
        frame(k);
        const m = new THREE.Matrix4().makeScale(wide * 0.2, wide * 0.2, wide * 0.2);
        m.setPosition(v.addScaledVector(s, x * wide).addScaledVector(t, (k ? 1 : -1) * wide * 0.12));
        b.add(ball(1, 9, 6), CREAM, { ...WOOL, m });
      }
    return;
  }
  const strand = new THREE.CapsuleGeometry(0.0135, 0.045, 2, 6);
  for (const k of both ? [0, 1] : [1])
    for (let i = 0; i < 6; i++) {
      frame(k);
      const e = k ? 1 : -1,
        m = new THREE.Matrix4().makeBasis(s, t, up.negate());
      m.setPosition(v.addScaledVector(s, ((i + 0.5) / 6 - 0.5) * wide * 0.94).addScaledVector(t, e * 0.028));
      b.add(strand, '#ffdf6b', { ...WOOL, m });
    }
}
/** Round the neck of one of them: a thick roll, a knot at the side of the chin, one end over the chest and one over the shoulder. */
export function scarf(b, species, dots = false) {
  const Q = BODY[species],
    R = 0.074,
    round = (a, out) => {
      const f = (Math.abs(a) / Math.PI) * 8,
        i = Math.min(7, Math.floor(f)),
        r = Q.ring[i] + (Q.ring[i + 1] - Q.ring[i]) * (f - i) + out,
        z = Math.cos(a) * r;
      return [Math.sin(a) * r, Q.y - z * Math.sin(Q.tilt), z * Math.cos(Q.tilt)];
    },
    pts = [];
  for (let i = 0; i < 16; i++) {
    const a = ((i / 16) * 2 - 1) * Math.PI;
    pts.push(round(a, 0.056));
  }
  b.add(tube(pts, R, 64, 8, true), (x, y, z, u, v, c) => cloth(dots, u * 7, c), WOOL);
  if (dots)
    for (let i = 0; i < 26; i++) {
      // two rows of them round the outside, one a little above the other
      const a = (i / 26) * 2 * Math.PI,
        p = new THREE.Vector3(...round(a > Math.PI ? a - 2 * Math.PI : a, 0.056)),
        rise = i % 2 ? 0.95 : -0.1,
        out = new THREE.Vector3(Math.sin(a) * Math.cos(rise), Math.sin(rise), Math.cos(a) * Math.cos(rise));
      dot(b, p.addScaledVector(out, R), out, 0.03, 0.014);
    }
  const K = 0.72,
    [kx, ky, kz] = round(K, 0.085);
  b.add(ball(0.08, 12, 9), dots ? '#a82542' : '#1f5597', { ...WOOL, m: M(kx, ky - 0.01, kz, 0, K, 0, [1.05, 1, 0.8]) });
  // the end in front stands out a little, or nobody could see it from above
  const ox = Math.sin(K),
    oz = Math.cos(K);
  piece(
    b,
    [
      [kx, ky, kz],
      [kx + ox * 0.07, ky - 0.07, kz + oz * 0.07 * Q.fall],
      [kx + ox * 0.1, ky - 0.16, kz + oz * 0.09 * Q.fall],
      [kx + ox * 0.14, ky - 0.27, kz + oz * 0.12 * Q.fall],
    ],
    { dots, side: new THREE.Vector3(oz, 0, -ox) },
  );
  const [bx, by, bz] = round(Math.PI - 0.35, 0.05);
  piece(
    b,
    [[bx, by + 0.02, bz], ...Q.back.map((y, i) => [bx + 0.01 * i, y + 0.05, Math.min(bz - 0.07, -0.2) - i * 0.085])],
    { dots },
  );
}
/** The end of a scarf across a place under the arch: it is being kept for a friend. */
export function across(b, dots = false) {
  piece(
    b,
    [
      [-0.34, 0.03, 0.05],
      [-0.18, 0.055, 0],
      [0, 0.035, -0.03],
      [0.18, 0.06, 0.01],
      [0.34, 0.03, 0.04],
    ],
    { dots, wide: 0.38, thick: 0.06, side: new THREE.Vector3(0, 0, 1), both: true },
  );
}
