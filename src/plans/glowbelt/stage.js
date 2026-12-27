// Neon Lane: a neon teapot over the kitchen and a neon paw over the baths, slips with faces, and light on everything that came
// over by belt: while it rides, in the paws that pick it up, in the bath, and on whoever has had one, all the way to the photo.
import * as THREE from 'three';
import { groundY, WATER_Y } from '../../env.js';
import { kettleGeo, lidGeo, POTS } from '../../kettle.js';
import { FLOWER, LEVEL as L, SCENT } from '../../level.js';
import { ICON } from '../../icons.js';
import { getKit } from '../../props-kit.js';
import { GLOW, cooks, inKitchen } from './plan.js';
import { RING, SOFT, STAR, createLights, createPoolGlow } from './lights.js';
import { board, counter, glass, paw, print as pawPrint, teapot } from './shapes.js';
import { createSlips } from './slips.js';

const BELT_TOP = 0.62, // the middle of something on a belt
  HELLO = 6, // seconds the signs stay that say who has which side: at the start of a day, and when the helper changes over
  COUNTER = { x: -6.9, z: -3.2 },
  SIGNS = { kitchen: { x: -8.35, z: -1.75, turn: 0.2 }, baths: { x: 8.45, z: -1.35, turn: -0.2 } };
const colorOf = it => (SCENT[it.type] || FLOWER[it.type])?.color || '#ffd98a',
  bright = { daisy: '#ffe9a8' }, // white light says nothing
  lightOf = it => bright[it.type] || colorOf(it),
  ease = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt));

/** Left, right, left, right along the way in. */
function walk() {
  const way = [[-8.9, 2.5], [-6.4, 2.45], [-3.6, 2.85], [-1.5, 3.1], null, [0.55, 3.0], [2.0, 2.3], [2.15, 0.9]], // prettier-ignore
    out = [];
  let side = 1,
    left = 0.2;
  for (let k = 1; k < way.length; k++) {
    const [a, b] = [way[k - 1], way[k]];
    if (!a || !b) continue;
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      l = Math.hypot(dx, dz);
    for (; left < l; left += 0.52) {
      side = -side;
      out.push({ x: a[0] + (dx * left - dz * side * 0.13) / l, z: a[1] + (dz * left + dx * side * 0.13) / l, turn: Math.atan2(-dx, -dz) }); // prettier-ignore
    }
    left -= l;
  }
  return out;
}
export function createStage(scene, { quality, ctx }) {
  const { audio, fx, ui, hap, pan } = ctx,
    root = new THREE.Group(),
    kit = getKit(quality),
    uT = { value: 0 },
    made = [];
  root.name = 'glowbelt';
  scene.add(root);
  const mesh = (g, at, mat = kit.mat, shadow = true) => {
    const m = new THREE.Mesh(g, mat);
    made.push(g);
    m.position.set(at.x, groundY(at.x, at.z) + (at.y || 0), at.z);
    m.rotation.y = at.turn || 0;
    m.castShadow = m.receiveShadow = shadow;
    root.add(m);
    return m;
  };
  /* ---------- the two signs and the counter ---------- */
  const sign = (at, rim, tubes) => {
    mesh(board(rim), at);
    const m = mesh(tubes, at, glass(), true);
    made.push(m.material);
    m.position.y += 1.1;
    m.rotation.set(-0.22, at.turn, 0, 'YXZ');
    m.translateZ(0.13);
    return { tubes: m, u: m.material.uniforms.uB.value };
  };
  const pot = sign(SIGNS.kitchen, ['#b06a3c', '#eab07a'], teapot()),
    print = sign(SIGNS.baths, ['#2f8f98', '#7fe0dc'], paw());
  mesh(counter(), COUNTER);
  const kettle = { x: COUNTER.x + 0.1, z: COUNTER.z, y: 0.73, turn: 0.5 };
  mesh(kettleGeo(POTS[1]), kettle);
  mesh(lidGeo(POTS[1]), { ...kettle, y: 1.035 });

  /* ---------- paw prints in the paving, from the gate over the bridge to the cushions: they light up ahead of whoever comes in ---------- */
  const steps = walk(),
    prints = new THREE.InstancedMesh(pawPrint(), new THREE.MeshBasicMaterial({ color: '#ffffff' }), steps.length),
    dim = new THREE.Color('#574a86'),
    lit = new THREE.Color('#ffd98a'),
    tint = new THREE.Color(),
    glows = steps.map(() => 0);
  {
    const M = new THREE.Matrix4();
    steps.forEach((q, i) => {
      prints.setMatrixAt(i, M.makeRotationY(q.turn).setPosition(q.x, groundY(q.x, q.z) + 0.012, q.z));
      prints.setColorAt(i, dim);
    });
    made.push(prints.geometry, prints.material, prints);
    // Many small things at once cast a shadow, and then one plain thing with a single side does: from the first frame on, so that this pair of
    // shadow shaders is ready and none has to be made in the middle of a day (tools/late-shaders.mjs).
    prints.castShadow = true;
    root.add(prints, print.tubes);
  }
  const lights = createLights(root, uT),
    pools = createPoolGlow(root, L.pools, WATER_Y, uT),
    slips = createSlips(root, ctx);
  const empty = [0, 0], // seconds with nobody in the kitchen, and with nobody at the baths
    on = [1, 1]; // how bright the two signs are
  let t = 0,
    day = null,
    puff = 0,
    changed = -99; // when the helper last took the other side

  const born = new Map(), // things that have just begun to glow flare up
    flare = it => {
      const at = born.get(it);
      if (at === undefined) return 1;
      const u = (t - at) / 0.5;
      if (u > 1) born.delete(it);
      return 1 + 0.9 * Math.max(0, 1 - u);
    };
  function thing(it, x, y, z, k = 1) {
    if (!it?.lit && k >= 1) return;
    const f = it.lit ? flare(it) : 1,
      c = lightOf(it);
    lights.add(RING, x, y, z, 1.25 * f, c, k * (0.82 + 0.18 * Math.sin(t * 4 + x)), x);
    lights.add(SOFT, x, y, z, 2.1 * f, c, 0.62 * k, 0, 0.1);
  }
  function glowing(S, heights) {
    S.belts.forEach((B, i) => {
      const b = L.belts[i];
      for (const q of B) {
        // it lights up as it rides
        const u = Math.min(1, Math.max(0, (q.x - b.x0) / (b.x1 - b.x0) - 0.12) / 0.6);
        if (q.item.lit) thing(q.item, q.x, BELT_TOP, b.z);
        else if (u > 0) thing(q.item, q.x, BELT_TOP, b.z, 0.95 * u * (q.there ? 1 : 0.85));
      }
    });
    for (const p of S.players)
      if (p.item?.lit) thing(p.item, p.x + Math.sin(p.heading) * 0.42, groundY(p.x, p.z) + 0.95, p.z + Math.cos(p.heading) * 0.42); // prettier-ignore
    S.tables.forEach((q, i) => q?.lit && thing(q, L.tables[i].x, 0.85, L.tables[i].z));
    for (const f of S.floor) if (f.item.lit) thing(f.item, f.x, 0.35, f.z);
    for (const q of S.tosses) if (q.item.lit) thing(q.item, q.x, q.y + 0.15, q.z);
    for (const g of S.guests) {
      const top = heights?.get(g.id) ?? 1.2;
      if (g.litCrown) {
        const c = bright[g.crown] || FLOWER[g.crown].color;
        lights.add(RING, g.x, top - 0.24, g.z, 1.2, c, 0.95, g.id, -0.35); // a halo, behind the ears
        lights.add(SOFT, g.x, top - 0.24, g.z, 1.7, c, 0.5, 0, -0.3);
      }
      if (!g.lit) continue;
      // whoever had a glowing bath sparkles until they are home
      const c = SCENT[g.scent]?.color || '#9fe8ff';
      lights.add(SOFT, g.x, top * 0.45, g.z, 1.8, c, 0.42, 0, -0.35);
      for (let k = 0; k < 4; k++) {
        const a = t * 1.1 + k * 1.57 + g.id,
          s = 0.5 + 0.5 * Math.sin(t * 3 + k * 2.1 + g.id);
        lights.add(STAR, g.x + Math.cos(a) * 0.48, top * (0.25 + 0.18 * k), g.z + Math.sin(a) * 0.3, 0.2 + 0.14 * s, c, 0.5 + 0.5 * s); // prettier-ignore
      }
    }
  }
  return {
    update(dt, S, { heights, mode } = {}) {
      t += dt;
      uT.value = t;
      if (S !== day) {
        day = S;
        changed = -99;
        born.clear();
      }
      const G = S.glowbelt;
      lights.start();
      L.pools.forEach((_, i) => {
        const P = S.pools[i],
          on = !!(G?.pools[i] && P.scent);
        pools.set(i, on, SCENT[P.scent || P.last]?.color || '#fff', dt);
        if (on && Math.random() < dt * 5) {
          const a = Math.random() * 6.28,
            r = Math.sqrt(Math.random()) * 0.8,
            q = L.pools[i];
          fx.burst('sparkle', q.x + Math.cos(a) * q.rx * r, WATER_Y[i] + 0.1, q.z + Math.sin(a) * q.rz * r, { count: 1, color: SCENT[P.scent].color }); // prettier-ignore
        }
      });
      if (G) glowing(S, heights);
      // the teapot steams while there is something to make, the paw counts its toes while something waits at the end of a belt
      const busy = S.mortars.some(m => m.item) || S.benches.some(m => m.item) || S.players.some(p => p.work && ['press', 'weave'].includes(p.work.kind)), // prettier-ignore
        there = S.belts.reduce((a, B) => a + B.filter(q => q.there).length, 0),
        hum = 0.94 + 0.06 * Math.sin(t * 9) * Math.sin(t * 2.3);
      // a side with nobody on it blinks, half dark: somebody is wanted there
      [true, false].forEach((kitchen, k) => {
        empty[k] = S.players.some(p => inKitchen(p.x) === kitchen) ? 0 : empty[k] + dt;
        on[k] = ease(on[k], empty[k] < 3 ? hum : Math.sin(t * 3.4) > 0.1 ? 0.8 : 0.16, 9, dt);
      });
      pot.u[0] = on[0];
      print.u[0] = on[1];
      for (let k = 1; k < 5; k++) {
        const run = 0.5 + 0.5 * Math.sin(t * 5 - k * 1.25);
        if (k < 4) pot.u[k] = ease(pot.u[k], busy ? 0.12 + 0.95 * run : 0.35, 10, dt);
        print.u[k] = ease(print.u[k], there ? 0.1 + 1.1 * run : 0.7, 10, dt);
      }
      lights.add(SOFT, SIGNS.kitchen.x, 1.15, SIGNS.kitchen.z, 3.4, '#ff9a3d', 0.3 * on[0], 0, 0.05);
      lights.add(SOFT, SIGNS.baths.x, 1.15, SIGNS.baths.z, 3.4, '#3fd8ea', 0.3 * on[1], 0, 0.05);
      if ((puff -= dt) < 0) {
        puff = 0.55;
        fx.burst('puff', COUNTER.x - 1.14 + (Math.random() - 0.5) * 0.3, 1.45, COUNTER.z, {
          color: '#fff3e6',
          size: 0.3,
        });
      }
      steps.forEach((q, i) => {
        // a little light runs ahead of every guest on the way in
        let to = 0;
        for (const g of S.guests)
          if (g.state === 'arrive') to = Math.max(to, 1 - Math.abs(Math.hypot(q.x - g.x, q.z - g.z) - 0.9) / 1.3);
        glows[i] = ease(glows[i], to, 5, dt);
        prints.setColorAt(i, tint.lerpColors(dim, lit, glows[i]));
      });
      prints.instanceColor.needsUpdate = true;
      slips.update(dt, S, !!G && !S.over);
      lights.done();
      if (mode === 'play' && (S.time < HELLO || S.time - changed < HELLO) && S.arriveIn < 1e6)
        S.players.forEach(p => {
          const kitchen = ctx.human(p.i) ? !cooks(S, 1 - p.i) : cooks(S, p.i);
          ui.pin('side' + p.i, p.x, 0.05, p.z + 0.55, `<div class="half"><span class="i">${ICON[kitchen ? 'kettle' : 'heart']}</span>${kitchen ? 'Kitchen' : 'Guests'}</div>`); // prettier-ignore
        });
    },
    handle(e, S) {
      if (e.type === 'sides' && ctx.human(e.by) && !ctx.human(1 - e.by)) changed = S.time;
      if (e.type === 'aglow') {
        const it = e.item,
          c = lightOf(it);
        born.set(it, t);
        audio.play('aglow', { pan: pan(e.x), pitch: it.kind === 'crown' ? 1.122 : 1 });
        fx.burst('sparkle', e.x, 0.9, e.z, { count: 10, color: c });
        hap(e.p, 0.15, 0.35, 120);
        return true;
      }
      if (e.type === 'pour' && e.item?.lit) {
        audio.play('glowpool', { pan: pan(e.x) });
        fx.burst('fizz', e.x, 0.4, e.z, { color: SCENT[e.scent].color });
        fx.burst('sparkle', e.x, 0.7, e.z, { count: 16, color: SCENT[e.scent].color });
        const q = L.pools[e.i];
        ui.float(q.x, WATER_Y[e.i], q.z + q.rz * 0.55, `+${GLOW} each`, 'Glowing bath', 1.9);
        return false;
      }
      if (e.type === 'crown' && e.item?.lit) {
        audio.play('aglow', { pan: pan(e.x), pitch: 1.26 });
        fx.burst('sparkle', e.x, 1.3, e.z, { count: 14, color: bright[e.flower] || FLOWER[e.flower].color });
        ui.float(e.x, 2.1, e.z, `+${GLOW}`, 'Glowing crown', 1.7);
        return false;
      }
      if (e.type === 'photo' && S.photos[e.index]?.aglow)
        for (const dx of [-1.5, -0.5, 0.5, 1.5])
          fx.burst('sparkle', e.x + dx, 1.7, e.z, { count: 8, color: ['#ff5fae', '#4fe6f5', '#ffb347', '#a678f0'][Math.round(dx + 1.5)] }); // prettier-ignore
      return false;
    },
    dispose() {
      root.removeFromParent();
      for (const o of made) o.dispose();
      for (const o of [lights, pools, slips]) o.dispose();
    },
  };
}
