// Hotel Waterlily: a lily of stained glass for every bath. Its stem climbs from the water to the balcony and along the rail, with a bud
// for every bit of steam the bath has. The buds go dark one by one while the flower behind the sofa opens.
import * as THREE from 'three';
import { LEVEL as L, SCENT, floorAt } from '../../level.js';
import { guestById } from '../../sim/events.js';
import { createBoards } from '../boards.js';
import { BUDS, NEEDS, left, over } from './plan.js';

const TOP = 1.5,
  MOST = 7,
  RAIL = { y: TOP + 0.6, z: -1.96 },
  PETALS = 9,
  PALE = new THREE.Color('#e9f2dc'),
  WAIT = new THREE.Color('#f4a9c4'),
  DARK = new THREE.Color('#5f7f78'),
  STEM = new THREE.Color('#7fb9a0');
const BUD = 0,
  DROP = 1,
  DONE = 2,
  CLOUD = 3;
const INK = '#4a2c22';
// a lily bud: what a bath gives. The same shape with a drop in it: what a coat still needs
const bud = x => {
  x.beginPath();
  x.moveTo(0, -0.95);
  x.bezierCurveTo(0.75, -0.3, 0.72, 0.62, 0, 0.9);
  x.bezierCurveTo(-0.72, 0.62, -0.75, -0.3, 0, -0.95);
  x.closePath();
};
const PAINT = [
  x => {
    bud(x);
    x.fillStyle = '#ffd6e4';
    x.fill();
    x.lineWidth = 0.22;
    x.strokeStyle = INK;
    x.stroke();
    x.lineWidth = 0.1;
    x.strokeStyle = '#f07fa8';
    x.beginPath();
    x.moveTo(-0.22, 0.5);
    x.quadraticCurveTo(-0.3, -0.1, 0, -0.55);
    x.quadraticCurveTo(0.3, -0.1, 0.22, 0.5);
    x.stroke();
  },
  x => {
    bud(x);
    x.fillStyle = '#bfe6fb';
    x.fill();
    x.lineWidth = 0.22;
    x.strokeStyle = '#1f4a6e';
    x.stroke();
    x.fillStyle = 'rgba(255,255,255,.85)';
    x.beginPath();
    x.ellipse(-0.2, 0.3, 0.13, 0.22, 0.4, 0, 7);
    x.fill();
  },
  x => {
    bud(x);
    x.fillStyle = '#ffd65a';
    x.fill();
    x.lineWidth = 0.22;
    x.strokeStyle = INK;
    x.stroke();
  },
  x => {
    for (const [a, b, r] of [
      [-0.35, 0.1, 0.5],
      [0.3, 0.15, 0.48],
      [0, -0.25, 0.52],
    ]) {
      const g = x.createRadialGradient(a, b, 0, a, b, r);
      g.addColorStop(0, 'rgba(255,255,255,.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(-1, -1, 2, 2);
    }
  },
];
/** A bud as the signs show it: round below, a point on top. */
const budShape = () =>
  new THREE.LatheGeometry(
    [
      [0, -0.13],
      [0.08, -0.11],
      [0.125, -0.04],
      [0.12, 0.04],
      [0.075, 0.13],
      [0.02, 0.21],
      [0, 0.23],
    ].map(q => new THREE.Vector2(...q)),
    16,
  );
/** One petal, its foot at the origin, pointing up. */
function petal() {
  const g = new THREE.SphereGeometry(0.5, 12, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) + 0.5,
      w = 0.62 * Math.sin(Math.min(1, t * 1.02) * Math.PI) ** 0.75 + 0.03;
    p.setXYZ(
      i,
      (p.getX(i) / Math.max(0.05, Math.sqrt(Math.max(0, 0.25 - p.getY(i) ** 2)))) * w * 0.3,
      t,
      p.getZ(i) * 0.1 + 0.16 * t * t,
    );
  }
  g.computeVertexNormals();
  return g;
}

export function createStage(scene, { ctx }) {
  const { fx, audio, ui, pan } = ctx,
    root = new THREE.Group(),
    boards = createBoards(scene, PAINT, { room: 110 }),
    clouds = createBoards(scene, PAINT, { room: 60, front: false, order: 5 }),
    glass = { roughness: 0.25, metalness: 0, emissive: '#ffffff', emissiveIntensity: 0 },
    buds = new THREE.InstancedMesh(budShape(), new THREE.MeshStandardMaterial({ ...glass }), 3 * MOST),
    cups = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.1, 0.13, 8).rotateX(Math.PI),
      new THREE.MeshStandardMaterial({ color: '#3f7d66', roughness: 0.5 }),
      3 * MOST,
    ),
    petals = new THREE.InstancedMesh(
      petal(),
      new THREE.MeshStandardMaterial({ roughness: 0.35, side: THREE.DoubleSide }),
      3 * PETALS * 2,
    ),
    hearts = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.13, 14, 10),
      new THREE.MeshBasicMaterial({ color: '#ffd35a' }),
      3,
    ),
    leaves = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.34, 16, 6).scale(1, 0.1, 0.7),
      new THREE.MeshStandardMaterial({ color: '#4f9a78', roughness: 0.45 }),
      6,
    );
  root.name = 'steam';
  // buds light up: the colour goes into the glow as well
  buds.material.onBeforeCompile = petals.material.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      'totalEmissiveRadiance+=diffuseColor.rgb*dot(diffuseColor.rgb,diffuseColor.rgb)*.3;',
    );
  };
  const stems = L.pools.map(p => {
    const c = new THREE.CatmullRomCurve3(
      [
        [p.x - 1.22, 0.25, -1.72],
        [p.x - 1.42, 0.85, -1.8],
        [p.x - 1.36, 1.5, -1.86],
        [p.x - 1.18, RAIL.y - 0.17, RAIL.z],
        [p.x - 0.5, RAIL.y - 0.22, RAIL.z],
        [p.x + 0.5, RAIL.y - 0.18, RAIL.z],
        [p.x + 1.16, RAIL.y - 0.17, RAIL.z],
        [p.x + 1.46, RAIL.y - 0.1, -2.5],
        [p.x + 1.42, TOP + 0.5, -3.6],
        [p.x + 1.25, TOP + 0.75, -4.6],
        [p.x + 0.6, TOP + 1.05, -4.85],
        [p.x, TOP + 1.12, -4.85],
      ].map(q => new THREE.Vector3(...q)),
    );
    const u = { uT: { value: 0 }, uC: { value: new THREE.Color() } },
      mat = new THREE.MeshStandardMaterial({ color: STEM, roughness: 0.3 });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vT;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=uv.x;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vT; uniform float uT; uniform vec3 uC;')
        .replace(
          '#include <emissivemap_fragment>',
          'float on=smoothstep(uT,uT-.05,vT)*step(.001,uT); diffuseColor.rgb=mix(diffuseColor.rgb,uC,on); totalEmissiveRadiance+=uC*on*.75;',
        );
    };
    const m = new THREE.Mesh(new THREE.TubeGeometry(c, 90, 0.062, 8), mat);
    m.castShadow = true;
    return Object.assign(m, { u });
  });
  for (const m of [buds, cups, petals, hearts, leaves]) {
    m.frustumCulled = false;
    m.castShadow = true;
  }
  leaves.castShadow = false;
  root.add(buds, cups, petals, hearts, leaves, ...stems);
  scene.add(root);
  const o3 = new THREE.Object3D(),
    col = new THREE.Color(),
    v = L.pools.map(() => ({ rise: 0, open: 0.1, n: 0, c: new THREE.Color('#8fd8ff'), cloud: 0, last: 0 }));
  const put = (m, i, x, y, z, s, rx = 0, ry = 0, rz = 0) => {
    o3.position.set(x, y, z);
    o3.rotation.set(rx, ry, rz, 'YXZ');
    o3.scale.setScalar(Math.max(0.0001, s));
    o3.updateMatrix();
    m.setMatrixAt(i, o3.matrix);
  };
  const budX = (p, k, n) => p.x + (k - (n - 1) / 2) * 0.335;
  let T = 0;
  /** So many buds in a row over somebody's head: k of them done. Seven go in two rows. */
  function row(x, y, z, n, kind, done = 0, a = 1) {
    const gap = 0.235;
    for (let k = 0; k < n; k++)
      boards.add(k < Math.floor(done + 1e-6) ? DONE : kind, x + (k - (n - 1) / 2) * gap, y, z, 0.155, { a });
  }
  return {
    update(dt, S, { mode, heights } = {}) {
      T += dt;
      const live = !['title', 'choose', 'garden'].includes(mode) && S.steam;
      L.pools.forEach((p, i) => {
        const q = v[i],
          s = live ? S.steam[i] : null,
          b =
            live &&
            S.pools[i].seats
              .map(id => guestById(S, id))
              .find(g => g && !g.soaked && (g.state === 'soak' || g.state === 'in')),
          on = !!s && s.t > 0,
          n = on ? s.n : b ? BUDS[b.species] : live ? 0 : 5, // somebody sits there already: this is what the bath will give
          lit = on ? Math.ceil(left(S, i) - 0.55) : 0,
          scent = S.pools?.[i]?.scent;
        if (scent) q.c.lerp(col.set(SCENT[scent].color).lerp(PALE, 0.08), Math.min(1, dt * 6));
        q.rise += ((on ? 1 : 0) - q.rise) * Math.min(1, dt * (on ? 2.2 : 1.5));
        stems[i].u.uT.value = on || q.rise > 0.02 ? q.rise * 1.06 : 0;
        stems[i].u.uC.value.copy(q.c).multiplyScalar(0.55);
        // as far open as the steam has been put to use
        const busy = on && guestById(S, s.g),
          used = s?.n ? (s.used + (busy ? NEEDS[busy.species] * busy.dryP : 0)) / s.n : 0,
          want = live ? (on ? 0.12 + 0.88 * Math.min(1, used) : q.last > 0 ? q.last : 0.08) : 0.75;
        if (on) ((q.last = 0.12 + 0.88 * Math.min(1, used)), (q.hold = 3));
        else if ((q.hold = (q.hold || 0) - dt) <= 0) q.last = 0;
        q.open += (want - q.open) * Math.min(1, dt * 3);
        for (let k = 0; k < MOST; k++) {
          const show = k < n ? 1 : 0,
            j = i * MOST + k,
            glow = k < lit,
            x = budX(p, k, n || 1);
          put(
            buds,
            j,
            x,
            RAIL.y + 0.05 + (glow ? 0.015 * Math.sin(T * 4 + k) : 0),
            RAIL.z + 0.04,
            show * (glow ? 1.12 : on ? 0.72 : 1),
          );
          put(cups, j, x, RAIL.y - 0.1, RAIL.z + 0.03, show);
          buds.setColorAt(j, glow ? col.copy(q.c).multiplyScalar(1.5) : on ? DARK : WAIT);
        }
        // the flower behind the sofa: outer petals lie down as it opens, inner ones follow
        const y = TOP + 1.42,
          z = -4.86,
          k0 = 0.9 + 0.1 * q.open;
        for (let r = 0; r < 2; r++)
          for (let k = 0; k < PETALS; k++) {
            const a = ((k + r * 0.5) / PETALS) * Math.PI * 2,
              lean = 0.16 + (r ? 0.75 : 1.28) * q.open;
            o3.position.set(p.x, y, z);
            o3.rotation.set(0.62, 0, 0);
            o3.scale.setScalar(1);
            o3.updateMatrix();
            m0.copy(o3.matrix);
            m0.multiply(m1.makeRotationY(a)).multiply(m1.makeRotationX(lean));
            m0.scale(s0.setScalar((r ? 0.95 : 1.25) * k0));
            petals.setMatrixAt((i * 2 + r) * PETALS + k, m0);
            petals.setColorAt(
              (i * 2 + r) * PETALS + k,
              col
                .copy(q.c)
                .lerp(PALE, r ? 0.62 : 0.3)
                .multiplyScalar(0.72 + 0.28 * q.open),
            );
          }
        put(hearts, i, p.x, y + 0.1, z + 0.08, q.open * 1.25);
        for (const s1 of [-1, 1])
          put(leaves, i * 2 + (s1 + 1) / 2, p.x + s1 * 0.62, TOP + 0.98, -4.95, 1, 0.9, 0, s1 * 0.4);
        // vapour: low over the bath and round the sofa, never over a face
        if (on && mode !== 'plan') {
          for (let k = 0; k < 9; k++) {
            const t = (T * 0.16 + k / 9) % 1,
              side = k % 2 ? 1 : -1;
            clouds.add(
              CLOUD,
              p.x + side * (0.95 + 0.35 * Math.sin(k * 2.4)) + 0.1 * Math.sin(T + k),
              0.5 + t * 1.5,
              -1.5 - t * 2.4,
              0.42 + 0.3 * t,
              { a: 0.75 * Math.sin(t * Math.PI) },
            );
          }
        }
      });
      if (live && mode !== 'plan')
        for (const g of S.guests) {
          if (['leave', 'gone', 'wave', 'spot', 'in'].includes(g.state)) continue;
          const y = floorAt(g.x, g.z) + (heights?.get(g.id) ?? 1.2);
          if (g.soaked && g.wet > 0 && g.state !== 'soak') {
            const i = over(g.spot),
              busy = g.state === 'mat' && i >= 0 && S.steam[i].g === g.id;
            row(
              g.x,
              y + 0.2,
              g.z,
              NEEDS[g.species],
              DROP,
              g.state === 'mat' && (busy || i < 0) ? g.dryP * NEEDS[g.species] : 0,
            );
          } else if (!g.soaked && ['wait', 'idle', 'arrive', 'follow'].includes(g.state))
            row(g.x, y + 0.2, g.z, BUDS[g.species], BUD);
        }
      for (const m of [buds, petals]) m.instanceColor.needsUpdate = true;
      for (const m of [buds, cups, petals, hearts, leaves]) m.instanceMatrix.needsUpdate = true;
      boards.done();
      clouds.done();
      audio.loop('fire', !!live);
    },
    handle(e) {
      const o = { pan: pan(e.x) };
      if (e.type === 'steam') {
        audio.play('ring', { ...o, pitch: 0.84, gain: 0.7 });
        for (let k = 0; k < 4; k++) fx.burst('puff', e.x + (k - 1.5) * 0.5, 0.5, e.z, { size: 0.5 });
        return true;
      }
      if (e.type === 'pressed') {
        audio.play(e.bloom ? 'crystal' : 'ring', { ...o, pitch: e.bloom ? 1 : 1.5, gain: 0.8 });
        const x = L.pools[e.i].x;
        fx.burst('sparkle', x, 1.3, -4.7, { count: e.bloom ? 12 : 5, color: '#ffe9a0' });
        if (e.bloom) fx.burst('petals', x, 1.4, -4.7, { color: '#ffd0e0', count: 12 });
        ui.float(x, 1.9, -4.7, e.bloom ? 'In full bloom!' : 'Warm and dry', '', e.bloom ? 2 : 1.5);
        return true;
      }
      return false;
    },
    dispose() {
      audio.loop('fire', false);
      boards.dispose();
      clouds.dispose();
      root.removeFromParent();
      root.traverse(o => {
        o.geometry?.dispose();
        o.material?.dispose();
        if (o.isInstancedMesh) o.dispose();
      });
    },
  };
}
const m0 = new THREE.Matrix4(),
  m1 = new THREE.Matrix4(),
  s0 = new THREE.Vector3();
