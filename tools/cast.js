// Portraits of the whole cast on a neutral stage: node tools/shot.mjs tools/cast.js out.png --q='q=3&who=cat:0,bee,sheep:1&view=near|high'
import { rig } from './preview-rig.js';
import { initChars, createStaff, createGuest } from '../src/chars.js';
const Q = new URLSearchParams(location.search),
  q = +(Q.get('q') || 2),
  who = (Q.get('who') || 'cat:0,cat:2,cat:3,dog:0,dog:1,dog:2,dog:3,dog:4').split(','),
  high = Q.get('view') === 'high',
  APRONS = ['#ff7a6b', '#5ab88a', '#5b9de0', '#f0b040'];
(async () => {
  await initChars({ quality: q });
  const cast = who.map((w, i) => {
      const [k, c] = w.split(':');
      return ['cat', 'dog', 'bee', 'pj', 'kiko'].includes(k)
        ? createStaff(k, +c || 0, APRONS[i % 4])
        : createGuest(k, +c || 0);
    }),
    n = cast.length,
    gap = 0.92;
  const { scene, run } = rig({
    cam: high ? [0, 6.2, 5.6] : [0, 1.35, 1.2 + n * 0.95],
    look: [0, 0.66, 0],
    fov: high ? 8 + n * 4.5 : 30,
    quality: q,
  });
  cast.forEach((c, i) => {
    c.group.position.x = (i - (n - 1) / 2) * gap;
    c.group.rotation.y = 0.3 * Math.sin(i * 2.1);
    scene.add(c.group);
  });
  let t = 0;
  run(dt => {
    t += dt;
    cast.forEach((c, i) =>
      c.update(dt, { pose: 'stand', speed: 0, t: t + i, happy: 0.8, look: null, workPhase: 0, wet: 0, fluff: 0 }),
    );
  }, 0.5);
})();
