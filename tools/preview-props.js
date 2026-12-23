// ?v=game|items|<station>   renders props over plain moss
import { rig } from './preview-rig.js';
import { placeGameCamera } from '../src/render.js';
import { createProps, createItem } from '../src/props.js';
import { fakeS, moss } from './preview-props-state.js';
import { LEVEL as L } from '../src/level.js';
const q = new URLSearchParams(location.search),
  v = q.get('v') || 'game';
const V = {
  herbs: [
    [-6.7, 3.4, -0.6],
    [-6.7, 0.5, -4.5],
  ],
  herb0: [
    [-7.7, 2.1, -2.6],
    [-7.5, 0.55, -4.5],
  ],
  herb2: [
    [-5.3, 2.2, -2],
    [-5.4, 0.75, -4.5],
  ],
  mortars: [
    [-6.6, 2.1, 0.5],
    [-6.65, 0.5, -1.9],
  ],
  cushions: [
    [-5.0, 3.2, 5.2],
    [-7.7, 0.1, 2.5],
  ],
  flowers: [
    [-2.1, 2.1, 7.6],
    [-2.1, 0.25, 4.7],
  ],
  benches: [
    [1.3, 2.1, 7.0],
    [1.3, 0.55, 4.6],
  ],
  tables: [
    [-4.7, 1.9, 1.8],
    [-4.7, 0.5, -0.3],
  ],
  line: [
    [6.55, 2.6, 0.8],
    [6.55, 1, -4.4],
  ],
  mats: [
    [6.7, 3.6, 2.2],
    [6.7, 0, -1.7],
  ],
  camera: [
    [8.1, 2.1, 6.8],
    [6.9, 0.95, 4.4],
  ],
  camera2: [
    [5.6, 1.7, 2.4],
    [6.9, 1.0, 4.4],
  ],
};
const items = v === 'items' || v === 'sheet';
const r = rig({ cam: items ? [0, 3.7, 3.4] : [0, 5, 5], look: [0, 0.1, 0.1], fov: 30 });
const { THREE, scene, camera, run } = r;
moss(scene, THREE, !items);
scene.traverse(o => {
  if (o.isDirectionalLight) {
    const s = o.shadow.camera;
    const k = v === 'game' ? 12 : items ? 3 : 8;
    s.left = -k;
    s.right = k;
    s.top = k;
    s.bottom = -k;
    s.updateProjectionMatrix();
    if (V[v]) {
      o.position.x += V[v][1][0];
      o.position.z += V[v][1][2];
      o.target.position.set(...V[v][1]);
      scene.add(o.target);
    }
  }
});
if (items) {
  const T = [
    'herb:lavender',
    'herb:mint',
    'herb:yuzu',
    'towel:dry',
    'towel:damp',
    'fizz:lavender',
    'fizz:mint',
    'fizz:yuzu',
    'flower:peony',
    'flower:daisy',
    'flower:poppy',
    'crown:peony',
    'crown:daisy',
    'crown:poppy',
  ];
  T.forEach((k, i) => {
    const [kind, type] = k.split(':');
    const m = createItem({ kind, type });
    const row = i < 5 ? 0 : i < 8 ? 1 : i < 11 ? 1 : 2;
    const c = row === 0 ? i - 2 : row === 1 ? i - 5 - 2.5 : i - 12;
    m.position.set(c * (row === 1 ? 0.62 : 0.78), 0, [-0.72, 0.05, 0.85][row]);
    scene.add(m);
  });
  if (v === 'sheet') {
    placeGameCamera(camera);
  }
  run(() => {}, 0.1);
} else {
  const S = fakeS(),
    P = createProps(scene, { quality: 2 });
  if (v === 'game') placeGameCamera(camera);
  else {
    camera.position.set(...V[v][0]);
    camera.lookAt(...V[v][1]);
  }
  P.setHighlight(0, { kind: 'mortar', i: 0 });
  P.setHighlight(1, { kind: v === 'game' ? 'pool' : 'mat', i: 1 });
  if (q.get('hl')) {
    P.setHighlight(0, { kind: 'flower', i: 1 });
    P.setHighlight(1, { kind: 'flower', i: 1 });
  }
  if (q.get('cam') === '0') P.setCameraVisible(false);
  run(dt => {
    S.time += dt;
    S.mortars[0].p = 0.3 + S.time * 0.15;
    P.update(dt, S);
  }, 1.2);
  window.__info = { ...window.__info };
  r.R.renderer.info.reset();
  const tri = [];
  P.root.traverse(o => {
    if (o.isMesh && o.visible) tri.push((o.geometry.index.count / 3) * (o.count || 1));
  });
  console.log(
    'visible meshes',
    tri.length,
    'tris',
    tri.reduce((a, b) => a + b, 0),
  );
}
