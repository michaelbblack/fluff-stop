// Portraits of the whole cast on a neutral stage: node tools/shot.mjs tools/cast.js out.png --q='q=3&who=cat:0,bee,sheep:1&view=near|high|game'
// scarf=1 puts the striped scarf of the first trio on every guest, scarf=2 the dotted one of the second
// ride=1 puts every guest on the back of whoever stands before them, with a towel underneath
// turn=0,90,180 (degrees, one or one each), pose=work, speed=4 (walking), t=1.5 (seconds in), hip=1 (mid-bump), k=v for anything else update() takes
import { rig } from './preview-rig.js';
import { initChars, createStaff, createGuest } from '../src/chars.js';
import { createItem } from '../src/props.js';
import { patternOf } from '../src/scarf.js';
import { GIFT } from '../src/sim/rules.js';
const Q = new URLSearchParams(location.search),
  q = +(Q.get('q') || 2),
  who = (Q.get('who') || 'cat:0,cat:2,cat:3,dog:0,dog:1,dog:2,dog:3,dog:4').split(','),
  high = Q.get('view') === 'high',
  far = Q.get('view') === 'game', // as steep and as small as in the garden
  each = (k, i) => {
    const a = Q.get(k)?.split(',');
    return a && a[Math.min(i, a.length - 1)];
  },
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
    gap = +(Q.get('gap') || 0.92);
  const { scene, run } = rig({
    cam: far ? [0, 13.4, 11.6] : high ? [0, 6.2, 5.6] : [0, 1.35, 1.2 + n * 0.95],
    look: [0, 0.66, 0],
    fov: far ? 30 : high ? 8 + n * 4.5 : 30,
    quality: q,
  });
  const up = i => Q.has('ride') && !cast[i].hands && cast[i - 1]?.back;
  cast.forEach((c, i) => {
    c.group.position.x = (i - (n - 1) / 2) * gap;
    c.group.rotation.y = each('turn', i) ? (each('turn', i) * Math.PI) / 180 : 0.3 * Math.sin(i * 2.1);
    if (Q.has('scarf')) c.neck?.add(createItem({ kind: 'scarf', type: c.group.name + patternOf(+Q.get('scarf')) }));
    scene.add(c.group);
    if (!up(i)) return;
    const k = cast[i - 1];
    k.back.add(createItem({ kind: 'towel', type: i % 4 > 1 ? 'damp' : 'dry' }));
    k.load = 1;
    c.group.rotation.y = k.group.rotation.y;
    const { y, behind } = GIFT.back;
    c.group.position.set(
      k.group.position.x - Math.sin(c.group.rotation.y) * behind,
      y,
      -Math.cos(c.group.rotation.y) * behind,
    );
  });
  let t = 0;
  run(
    dt => {
      t += dt;
      cast.forEach((c, i) =>
        c.update(dt, {
          pose: up(i) ? 'sit' : each('pose', i) || 'stand',
          load: c.load || 0,
          speed: up(i) ? 0 : +(each('speed', i) || 0),
          t: t + i,
          happy: 0.8,
          look: null,
          workPhase: +(each('phase', i) || 0),
          wet: +(each('wet', i) || 0),
          fluff: +(each('fluff', i) || 0),
          excited: +(each('excited', i) || 0),
        }),
      );
    },
    +(Q.get('t') || 0.5),
  );
})();
