// Who lies on the quilt, seen from the outside: they breathe together, squash up for a newcomer, stretch before getting up,
// and each has something soft under the chin. Whoever has paid gets a blanket pulled up over the back: that is how you tell them apart.
import * as THREE from 'three';
import { Builder, CELL as C, getKit } from '../../props-kit.js';
import { gv } from '../../app/views.js';
import { pillow } from './stage-props.js';
import { liftAt } from './stage-quilt.js';

const CAP = 40,
  // blanket: half width, height, half length, how far along the body. pillow: how far in front, width, height. All at size 1
  FIT = {
    bunny: { b: [0.33, 0.6, 0.42, -0.12], p: [0.34, 0.62, 0.0] },
    duck: { b: [0.36, 0.5, 0.42, -0.23], p: [0.4, 0.5, 0.0] },
    sheep: { b: [0.44, 0.84, 0.54, -0.2], p: [0.42, 0.62, 0.0] },
    capybara: { b: [0.36, 0.74, 0.58, -0.28], p: [0.5, 0.6, 0.0] },
  },
  // lying down: wider, flatter, longer, and rolled a little to one side. The big ones sink in most
  LIE = {
    bunny: [1.06, 0.94, 1, 0],
    duck: [1.06, 0.9, 1, 0],
    sheep: [1.24, 0.72, 1.1, 0.16],
    capybara: [1.22, 0.74, 1.06, 0.14],
  },
  FLAT = [1, 1, 1, 0],
  // the points of a player that count as seen or not: ears, face, sides, belly
  LOOK = [
    [0, 0.92],
    [-0.16, 0.72],
    [0.16, 0.72],
    [0, 0.5],
    [0, 0.25],
  ];
export const TINTS = ['#ffd9c8', '#cfe6ff', '#ffe9ad', '#e2d2ff', '#cdeed2', '#ffc9da'].map(c => new THREE.Color(c));
/** Which of them a guest's blanket has, over and under. */
export const tintOf = g => (g.id * 5 + g.variant) % TINTS.length;
/** A loaf rather than a dome: nearly as wide at the shoulders as in the middle. */
const full = a => Math.pow(Math.cos(a), 0.55);
function blanketShape(nu, nv) {
  // laid over a back: closed behind, open at the neck, the hem a little loose and wavy
  const g = new THREE.PlaneGeometry(2, -2, nu, nv),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i),
      v = P.getY(i),
      a = u * 1.5,
      along = -0.36 + v * 0.98, // from low behind to just before the shoulders
      r = full(along),
      hem = Math.max(0, Math.abs(u) - 0.55) / 0.45,
      wave = 1 + hem * (0.1 + 0.05 * Math.sin(v * 8 + u * 2));
    P.setXYZ(i, Math.sin(a) * r * wave, Math.cos(a) * r, Math.sin(along) * wave * (1 + 0.04 * Math.cos(u * 7)));
  }
  g.computeVertexNormals();
  return g;
}
/** The turned-down edge at the neck: a soft roll that hides where cloth meets fur. */
function hem(n) {
  const along = -0.36 + 0.95,
    r = full(along),
    pts = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1,
      a = u * 1.5,
      out = 1 + (Math.max(0, Math.abs(u) - 0.55) / 0.45) * 0.1;
    pts.push(new THREE.Vector3(Math.sin(a) * r * out, Math.cos(a) * r * 1.01, Math.sin(along)));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, 0.085, 7);
}
export function createBeds(root, { quality }) {
  const mat = getKit(quality).mat,
    geos = [
      new Builder()
        .add(blanketShape(quality > 1 ? 18 : 10, 8), '#ffffff', { cell: C.gingham, fuzz: 0.7, rough: 0.95 })
        .add(hem(quality > 1 ? 22 : 12), '#fff4e2', { cell: C.linen, fuzz: 0.7, rough: 0.95 })
        .build(),
      new Builder().add(pillow(1, 0.26, 0.62), '#ffffff', { cell: C.linen, uv: 'xz', fuzz: 0.7, rough: 0.95 }).build(),
    ],
    [quilts, pillows] = geos.map(g => {
      const m = new THREE.InstancedMesh(g, mat, CAP);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.setColorAt(0, TINTS[0]);
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      m.count = 0;
      root.add(m);
      return m;
    });
  const views = new Map(), // guest id -> springs
    q = new THREE.Quaternion(),
    flat = new THREE.Quaternion(),
    UP = new THREE.Vector3(0, 1, 0),
    e = new THREE.Euler(0, 0, 0, 'YXZ'),
    p = new THREE.Vector3(),
    s = new THREE.Vector3(),
    mx = new THREE.Matrix4();
  let clock = 0;
  const of = id => {
    let v = views.get(id);
    if (!v) views.set(id, (v = { sq: 0, vel: 0, pop: 0, cover: 0, tuck: 0, wait: 0, lie: 0, seen: 0 }));
    return v;
  };
  let round = 0;
  /** How high somebody's back is here: paws go over the sleepers, never through them. */
  function hill(S, x, z, not) {
    let top = 0;
    for (const g of S.guests) {
      if (g.at !== 'asleep' || g.id === not) continue;
      const v = views.get(g.id),
        G = gv.get(g.id)?.ch.group;
      if (!v || !G || !v.cover) continue;
      const dx = x - G.position.x,
        dz = z - G.position.z,
        sn = Math.sin(G.rotation.y),
        cs = Math.cos(G.rotation.y),
        a = (dx * cs - dz * sn) / (G.scale.x * 0.42),
        b = (dx * sn + dz * cs) / (G.scale.z * 0.6),
        k = 1 - a * a - b * b;
      if (k > 0) top = Math.max(top, FIT[g.species].b[1] * G.scale.y * 0.97 * Math.sqrt(k) * v.cover);
    }
    return top;
  }
  /** How much of a player is behind sleepers, seen from the camera: 0..1. */
  function hidden(S, P, cam) {
    let n = 0;
    for (const [ox, oy] of LOOK) {
      const x = P.x + ox,
        y = P.y + oy,
        z = P.z,
        ux = cam.x - x,
        uy = cam.y - y,
        uz = cam.z - z;
      for (const g of S.guests) {
        const v = g.at === 'asleep' && views.get(g.id),
          G = v && gv.get(g.id)?.ch.group;
        if (!G || v.cover < 0.5) continue;
        // the sleeper as an egg; does the line to the camera pass through it?
        const sn = Math.sin(G.rotation.y),
          cs = Math.cos(G.rotation.y),
          ra = G.scale.x * 0.42,
          rb = FIT[g.species].b[1] * G.scale.y,
          rc = G.scale.z * 0.58,
          dx = x - G.position.x,
          dz = z - G.position.z,
          a0 = (dx * cs - dz * sn) / ra,
          b0 = (y - G.position.y) / rb,
          c0 = (dx * sn + dz * cs) / rc,
          a1 = (ux * cs - uz * sn) / ra,
          b1 = uy / rb,
          c1 = (ux * sn + uz * cs) / rc,
          t = -(a0 * a1 + b0 * b1 + c0 * c1) / (a1 * a1 + b1 * b1 + c1 * c1);
        if (t > 0 && (a0 + a1 * t) ** 2 + (b0 + b1 * t) ** 2 + (c0 + c1 * t) ** 2 < 1) {
          n++;
          break;
        }
      }
    }
    return n / LOOK.length;
  }
  return {
    of,
    hill,
    hidden,
    reset: () => views.clear(),
    /** breath: 0..1, how far the quilt is lifted. */
    update(dt, S, breath) {
      clock += dt;
      round++;
      let n = 0,
        m = 0;
      for (const g of S.guests) {
        const v = of(g.id),
          look = gv.get(g.id);
        v.seen = round;
        const h = Math.min(dt, 0.033);
        v.vel += (-v.sq * 190 - v.vel * 11) * h;
        v.sq += v.vel * h;
        if (v.pop > 0) v.pop = Math.max(0, v.pop - dt);
        const bed = g.at === 'asleep';
        v.cover += ((bed && g.t > 0.3 && g.wake < 0.05 ? 1 : 0) - v.cover) * Math.min(1, dt * 7);
        // the blanket comes with the number, not before
        if (v.wait > 0) v.wait -= dt;
        v.tuck += ((g.paid && !(v.wait > 0) && g.wake < 0.05 ? 1 : 0) - v.tuck) * Math.min(1, dt * 9);
        v.lie += ((bed && g.wake < 0.05 ? 1 : 0) - v.lie) * Math.min(1, dt * 8);
        if (!look) continue;
        const G = look.ch.group,
          b = bed ? Math.sin(clock * 1.5) * 0.022 + breath * 0.07 : 0,
          up = Math.sin(Math.min(1, g.wake) * Math.PI) * 0.16,
          y = 1 + b - v.sq + up,
          x = 1 + v.sq * 0.55 - up * 0.4 + b * 0.4;
        if (bed) {
          look.st.t = clock; // everybody breathes in time
          G.position.y += liftAt(breath, g.x, g.z) + 0.02;
        }
        const [lx, ly, lz, roll] = LIE[g.species] || FLAT,
          r = G.scale.x * (g.at === 'porch' ? 1.16 : 1);
        G.scale.set(r * x * (1 + (lx - 1) * v.lie), r * y * (1 + (ly - 1) * v.lie), r * x * (1 + (lz - 1) * v.lie));
        G.rotation.z += (Math.sin(G.rotation.y) > 0 ? -1 : 1) * roll * v.lie;
        const F = FIT[g.species];
        if (g.at === 'led') G.position.y += hill(S, G.position.x, G.position.z, g.id);
        if (!F || v.cover < 0.03 || n >= CAP) continue;
        const k = r * x,
          c = v.cover,
          sn = Math.sin(G.rotation.y),
          cs = Math.cos(G.rotation.y);
        e.set(0, G.rotation.y, G.rotation.z);
        q.setFromEuler(e);
        flat.setFromAxisAngle(UP, G.rotation.y);
        const [bw, bh, bl, bz] = F.b,
          [pz, pw, py] = F.p;
        p.set(
          G.position.x + sn * pz * G.scale.z,
          liftAt(breath, g.x, g.z) + 0.14 + py * k,
          G.position.z + cs * pz * G.scale.z,
        );
        s.set(pw * k * c, k * 0.75 * c, pw * k * c);
        pillows.setMatrixAt(n, mx.compose(p, flat, s));
        pillows.setColorAt(n++, TINTS[(g.id * 5 + g.variant + 3) % TINTS.length]);
        const on = v.tuck;
        if (on < 0.03) continue;
        // pulled up from the tail to the shoulders
        const at = bz - (1 - on) * bl;
        p.set(G.position.x + sn * at * G.scale.z, G.position.y + 0.02, G.position.z + cs * at * G.scale.z);
        s.set(bw * G.scale.x, bh * G.scale.y * (0.6 + 0.4 * on), bl * G.scale.z * on);
        quilts.setMatrixAt(m, mx.compose(p, q, s));
        quilts.setColorAt(m++, TINTS[tintOf(g)]);
      }
      if (round % 120 === 0) for (const [id, v] of views) if (v.seen !== round) views.delete(id);
      for (const [o, k] of [
        [quilts, m],
        [pillows, n],
      ]) {
        o.count = k;
        for (const a of [o.instanceMatrix, o.instanceColor]) {
          a.clearUpdateRanges();
          a.addUpdateRange(0, k * a.itemSize);
          a.needsUpdate = k > 0;
        }
      }
    },
    dispose() {
      geos.forEach(g => g.dispose());
      quilts.dispose();
      pillows.dispose();
    },
  };
}
