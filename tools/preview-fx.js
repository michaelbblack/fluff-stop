// ?v=game|dusk|sheet&t=<sec>
import { rig } from './preview-rig.js';
import { placeGameCamera } from '../src/render.js';
import { createProps } from '../src/props.js';
import { createFx } from '../src/fx.js';
import { fakeS, moss } from './preview-props-state.js';
let s0 = 5;
Math.random = () => {
  s0 = (s0 * 16807) % 2147483647;
  return s0 / 2147483647;
};
const q = new URLSearchParams(location.search),
  v = q.get('v') || 'game',
  dusk = v === 'dusk',
  sheet = v === 'sheet',
  cl = v === 'pool';
const r = rig({ cam: [0, 6.2, 8.4], look: [0, 0.4, -0.2], bg: dusk ? '#3b3a78' : '#bfe3df' });
const { THREE, scene, camera, run } = r;
moss(scene, THREE, !sheet);
scene.traverse(o => {
  if (o.isDirectionalLight) {
    const s = o.shadow.camera;
    s.left = s.bottom = -12;
    s.right = s.top = 12;
    if (dusk) {
      o.color.set('#ff9fb0');
      o.intensity = 0.8;
    }
  }
  if (o.isHemisphereLight && dusk) {
    o.color.set('#7a78d0');
    o.intensity = 1;
  }
});
const S = fakeS();
S.t01 = dusk ? 0.95 : 0.3;
const fx = createFx(scene, { quality: 2 });
let P = null;
if (!sheet) {
  P = createProps(scene, {});
  if (cl) {
    camera.position.set(-1, 3.6, 2.4);
    camera.lookAt(-1, 0.5, -3.3);
  } else placeGameCamera(camera);
}
const at = +(q.get('t') || 0.32);
let n = 0;
const warm = sheet || cl ? 2 : 4,
  fire = Math.round((warm - at) * 60);
run(dt => {
  S.time += dt;
  if (++n === fire) {
    if (sheet) {
      [
        ['splash', { color: '#5fe0a8' }],
        ['bubbles'],
        ['sparkle'],
        ['hearts'],
        ['floof'],
        ['petals'],
        ['fizz', { color: '#a678f0' }],
        ['dash', { heading: 1.5 }],
        ['flash'],
        ['notes'],
        ['confetti'],
      ].forEach(([k, o], i) => {
        const row = i < 4 ? 0 : i < 8 ? 1 : 2,
          c = i - row * 4;
        fx.burst(
          k,
          (c - (row === 2 ? 1 : 1.5)) * 1.55,
          k === 'dash' ? 0 : k === 'floof' ? 0.45 : 0.15,
          -2.1 + row * 1.7,
          o,
        );
      });
    } else {
      fx.burst('floof', 6.7, 0.5, -1.7);
      fx.burst('fizz', -2.6, 0.16, -3.3, { color: '#a678f0' });
      fx.burst('splash', -2.7, 0.16, 1.5, { color: '#ffd23f' });
      fx.burst('hearts', 5, 0.8, -1.7);
      fx.burst('confetti', 6.9, 1.4, 2.1);
      fx.burst('flash', 6.9, 1.4, 3.9);
      fx.burst('notes', -5, 1, 2);
      fx.burst('dash', -4.4, 0, 1.6, { heading: 1.5 });
      fx.burst('sparkle', -5.9, 0.8, -1.9, { color: '#a678f0' });
      fx.burst('petals', 1.9, 0.7, 4.6);
    }
  }
  if (P) P.update(dt, S);
  fx.update(dt, S, S.t01);
}, warm);
