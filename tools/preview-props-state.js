import { LEVEL } from '../src/level.js';
export const fakeS = () => ({
  time: 0,
  t01: 0.3,
  players: [],
  guests: [],
  pools: [
    { scent: 'lavender', mix: 1, seats: [1, null] },
    { scent: 'mint', mix: 1, seats: [null, 1] },
    { scent: 'yuzu', mix: 1, seats: [null] },
  ],
  mortars: [
    { item: 'mint', p: 0.4, done: false },
    { item: 'lavender', p: 1, done: true },
  ],
  benches: [
    { item: 'poppy', p: 0.55, done: false },
    { item: 'peony', p: 1, done: true },
  ],
  pegs: [
    { state: 'dry', p: 1 },
    { state: 'damp', p: 0.05 },
    { state: 'damp', p: 0.6 },
    { state: 'empty', p: 0 },
  ],
  mats: [null, null, null],
  tables: [
    { kind: 'fizz', type: 'yuzu' },
    { kind: 'towel', type: 'dry' },
    { kind: 'crown', type: 'daisy' },
  ],
  photo: { spots: [null, null, null], t: 2.2 },
  tosses: [],
});
export function moss(scene, THREE, pools = true) {
  const g = scene.children.find(o => o.isMesh);
  if (g) g.material.color.set('#8fb865');
  if (pools)
    for (const p of LEVEL.pools) {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1, 0.12, 40),
        new THREE.MeshStandardMaterial({ color: '#4fc9c4', roughness: 0.2 }),
      );
      m.scale.set(p.rx, 1, p.rz);
      m.position.set(p.x, 0.06, p.z);
      m.receiveShadow = true;
      scene.add(m);
    }
}
