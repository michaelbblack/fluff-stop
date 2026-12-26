// Willow Springs: four paw-print stones under the arch. An empty one shines a little while friends are waiting there.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { groundY } from '../../env.js';
import { LEVEL as L } from '../../level.js';
import { posing } from './plan.js';

const STONE = new THREE.Color('#d9c9b4'),
  DARK = new THREE.Color('#8a5232'),
  WARM = new THREE.Color('#ffb43a');
/** A round, slightly domed stone, and the paw print pressed into it. */
function shapes() {
  const stone = new THREE.CylinderGeometry(0.33, 0.37, 0.05, 22);
  stone.translate(0, 0.025, 0);
  const dot = (x, z, a, b, turn = 0) => {
    const g = new THREE.CircleGeometry(1, 18);
    g.scale(a, b, 1);
    g.rotateX(-Math.PI / 2);
    g.rotateY(turn);
    g.translate(x, 0.054, z);
    return g;
  };
  const paw = mergeGeometries([
    dot(0, 0.08, 0.125, 0.1),
    dot(-0.16, -0.03, 0.045, 0.062, 0.45),
    dot(-0.06, -0.12, 0.05, 0.07, 0.12),
    dot(0.06, -0.12, 0.05, 0.07, -0.12),
    dot(0.16, -0.03, 0.045, 0.062, -0.45),
  ]);
  return { stone, paw };
}
export function createStage(scene, { ctx }) {
  const spots = L.photo.spots,
    { stone, paw } = shapes(),
    root = new THREE.Group(),
    stones = new THREE.InstancedMesh(
      stone,
      new THREE.MeshStandardMaterial({ color: STONE, roughness: 0.95 }),
      spots.length,
    ),
    paws = new THREE.InstancedMesh(paw, new THREE.MeshBasicMaterial({ color: '#ffffff' }), spots.length),
    glow = spots.map(() => 0),
    m = new THREE.Matrix4(),
    c = new THREE.Color();
  root.name = 'fullhouse';
  stones.receiveShadow = true;
  spots.forEach((s, i) => {
    m.makeTranslation(s.x, groundY(s.x, s.z), s.z);
    stones.setMatrixAt(i, m);
    paws.setMatrixAt(i, m);
    paws.setColorAt(i, DARK);
  });
  root.add(stones, paws);
  scene.add(root);
  let t = 0;
  return {
    update(dt, S) {
      t += dt;
      const n = S.kind ? 0 : posing(S);
      spots.forEach((_, i) => {
        const to = n && S.photo.t === null && S.photo.spots[i] === null ? 0.72 + 0.28 * Math.sin(t * 4) : 0;
        glow[i] += (to - glow[i]) * Math.min(1, dt * 8);
        paws.setColorAt(i, c.lerpColors(DARK, WARM, glow[i]));
      });
      paws.instanceColor.needsUpdate = true;
    },
    handle(e) {
      if (e.type === 'score') return true; // four numbers in a row would lie across each other: the total says it
      if (e.type !== 'photo' || !e.full) return false;
      // a full picture: petals from both sides of the arch, and hearts over everybody
      for (const dx of [-1.6, -0.55, 0.55, 1.6])
        for (const color of ['#ff7fb0', '#fff3df', '#ff9d6b'])
          ctx.fx.burst('petals', e.x + dx, 2.1 + 0.3 * Math.abs(dx), e.z, { color, count: 12 });
      for (const s of spots) ctx.fx.burst('hearts', s.x, 1.5, s.z, { count: 4 });
      return false;
    },
    dispose() {
      root.removeFromParent();
      for (const o of [stones, paws]) {
        o.geometry.dispose();
        o.material.dispose();
        o.dispose();
      }
    },
  };
}
