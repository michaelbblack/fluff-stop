// q: t=0..1 & cam=game|title|x,y,z,lx,ly,lz,fov & all=1 (contact sheet saved by preview-env.mjs) & q=quality
import { rig } from './preview-rig.js';
import { createEnv, TITLE_CAM, WATER_Y, groundY } from '../src/env.js';
import { placeGameCamera } from '../src/render.js';
import { LEVEL } from '../src/level.js';
const P = new URLSearchParams(location.search),
  quality = +(P.get('q') ?? 2);
const { THREE, scene, camera, R, run } = rig({ ground: false, lights: false, quality });
createEnv.debug = true;
let t0 = performance.now();
const env = createEnv(scene, { quality, renderer: R.renderer });
console.log('createEnv ms', Math.round(performance.now() - t0));
const S = {
  time: 0,
  t01: 0,
  players: [],
  guests: [],
  pools: [
    { scent: 'lavender', mix: 1, seats: [1, null] },
    { scent: null, mix: 0, seats: [null, null] },
    { scent: 'yuzu', mix: 1, seats: [3] },
  ],
};
if (P.get('mint')) {
  S.pools[1] = { scent: 'mint', mix: 1, seats: [2, null] };
}
// dummies: plush-ish stand-ins to judge light and readability
const std = c => new THREE.MeshStandardMaterial({ color: c, roughness: 1 });
const dummy = (x, z, c, y = groundY(x, z)) => {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.33, 24, 18), std(c));
  b.position.y = 0.33;
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.27, 24, 18), std(c));
  h.position.set(0, 0.78, 0.04);
  for (const m of [b, h]) {
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }
  g.position.set(x, y, z);
  scene.add(g);
};
if (!P.get('nodummy')) {
  dummy(-5.2, 1.6, '#f4a259');
  dummy(-4.4, 2.6, '#ffffff');
  LEVEL.cushions.forEach((c, i) => dummy(c.x, c.z, ['#fff', '#ffe27a', '#b98a62', '#d9764a'][i]));
  dummy(-3.25, -3.3, '#ffffff', -0.42);
  dummy(-2.7, 1.5, '#b98a62', -0.05);
  LEVEL.photo.spots.forEach((c, i) => dummy(c.x, c.z, ['#fff', '#ffe27a', '#d9764a'][i]));
  dummy(6.7, -1.7, '#fffaf0');
  dummy(3.2, 3.3, '#9a9aa8');
  dummy(0.9, -1.5, '#c9a27a');
}
const cam = P.get('cam') || 'game';
function place() {
  if (cam === 'game') placeGameCamera(camera);
  else {
    const T = cam === 'title' ? [...TITLE_CAM.pos, ...TITLE_CAM.look, TITLE_CAM.fov] : cam.split(',').map(Number);
    camera.position.set(T[0], T[1], T[2]);
    camera.fov = T[6] || 35;
    camera.near = 0.3;
    camera.far = 260;
    camera.lookAt(T[3], T[4], T[5]);
    camera.updateProjectionMatrix();
    R.grade.tilt.value = 0.35;
  }
}
if (P.get('tris'))
  scene.traverse(o => {
    if (o.isMesh && o.parent && !o.geometry.type.startsWith('Sphere')) {
      const g = o.geometry,
        n =
          ((g.index ? g.index.count : g.attributes.position.count) / 3) *
          (o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? g.instanceCount : 1);
      console.log('tris', o.material.type, Math.round(n), o.castShadow ? 'x2' : '');
    }
  });
place();
env.setTime(+(P.get('t') ?? 0.35));
window.__setT = t => {
  env.setTime(t);
  R.render();
};
window.__cam = T => {
  camera.position.set(T[0], T[1], T[2]);
  camera.fov = T[6];
  camera.near = 0.3;
  camera.far = 260;
  camera.lookAt(T[3], T[4], T[5]);
  camera.updateProjectionMatrix();
  R.render();
};
run(dt => env.update(dt, S, camera), 4);
