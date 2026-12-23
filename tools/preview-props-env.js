// props + fx inside the real environment. ?t=0..1
import { rig } from './preview-rig.js';
import { placeGameCamera } from '../src/render.js';
import { createProps } from '../src/props.js';
import { createFx } from '../src/fx.js';
import { createEnv } from '../src/env.js';
import { fakeS } from './preview-props-state.js';
const q = new URLSearchParams(location.search);
const { scene, camera, run, R } = rig({ ground: false, lights: false });
placeGameCamera(camera);
const S = fakeS();
S.t01 = +(q.get('t') || 0.3);
S.tables[1] = { kind: 'towel', type: 'damp' };
S.benches[0].item = 'daisy';
const env = createEnv(scene, { quality: 2, renderer: R.renderer }),
  P = createProps(scene, { quality: 2 }),
  fx = createFx(scene, { quality: 2 });
env.setTime && env.setTime(S.t01);
P.setHighlight(0, { kind: 'pool', i: 1 });
P.setHighlight(1, { kind: 'pool', i: 1 });
if (q.get('cam')) {
  const c = q.get('cam').split(',').map(Number);
  camera.position.set(c[0], c[1], c[2]);
  camera.lookAt(c[3], c[4], c[5]);
}
let n = 0;
run(dt => {
  S.time += dt;
  if (++n === 105) {
    fx.burst('floof', 6.7, 0.5, -1.7);
    fx.burst('hearts', 5, 0.8, -1.7);
  }
  env.update(dt, S, camera);
  P.update(dt, S);
  const t0 = performance.now();
  fx.update(dt, S, S.t01);
  window.fxms = (window.fxms || 0) + performance.now() - t0;
}, 2);
console.log('fx cpu ms/frame', (window.fxms / 120).toFixed(3));
