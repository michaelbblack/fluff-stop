// Maple Hollow: a bare arch that fills with the flowers you pick, a lantern for every full row, and a fair in the corner
// that unpacks itself when the two of you open it.
import * as THREE from 'three';
import { groundY } from '../../env.js';
import { FLOWER, LEVEL as L } from '../../level.js';
import { getKit, rng } from '../../props-kit.js';
import { ICON } from '../../icons.js';
import plan, { HOOKS, ROW, ROWS, WORTH, opensIn, wouldOpen } from './plan.js';
import * as shape from './shapes.js';

const RX = 1.92,
  RY = 1.5,
  Y0 = 0.42, // the arch as photoArch() in env-build.js draws it
  HEADS = 15, // flower heads in a garland
  LEAVES = 9,
  UNROLL = 1.15, // seconds a garland takes to unroll
  TYPES = Object.keys(FLOWER),
  LEAF = Object.fromEntries(
    // whatever sets the flowers off: green and gold round the red ones, autumn round the pale ones
    Object.entries({
      poppy: ['#7f9a3c', '#a8b04a', '#ffc04a', '#6f8f40'],
      peony: ['#e8703a', '#ffc04a', '#8f9a3a', '#d9542f'],
      daisy: ['#e8542b', '#f58a32', '#ffb63f', '#8f9a3a'],
    }).map(([k, list]) => [k, list.map(c => new THREE.Color(c))]),
  ),
  GLOW = ['#ff8f6b', '#ffd36b', '#ff9fc4', '#ffb347'].map(c => new THREE.Color(c)),
  PAPER = new THREE.Color('#d8c3a2'),
  DARK = new THREE.Color('#6d6258'),
  WARM = new THREE.Color('#ffd98a'),
  FLAGS = ['#ff8f7e', '#ffd36b', '#8fd6cd', '#ffb7cf', '#fff6e6', '#f2703d'].map(c => new THREE.Color(c)),
  // the triads of the four rows, climbing through F major: every garland is the next note
  NOTES = [0, 4, 7, 2, 5, 9, 4, 7, 11, 5, 9, 12],
  up = new THREE.Vector3(0, 1, 0);
export const STALLS = [
  { x: 5.95, z: -3.75 },
  { x: 8.1, z: -3.75 },
];
const pop = u => {
  // out a little too far and back again
  const k = Math.min(1, Math.max(0, u)) - 1;
  return 1 + 2.4 * k * k * k + 1.4 * k * k;
};
const semi = n => 2 ** (n / 12),
  first = n => Math.floor(n / ROW) * ROW; // the first hook of the row that n is in

export function createStage(scene, { quality = 2, ctx }) {
  const A = L.photo.arch,
    kit = getKit(quality),
    root = new THREE.Group(),
    made = [], // geometries to clear away
    r = rng(77),
    o = new THREE.Object3D(),
    c = new THREE.Color(),
    v = new THREE.Vector3();
  root.name = 'garland';
  scene.add(root);
  /** A point beside the rim: out along its normal, and towards the front. */
  const at = (a, out = 0, front = 0) => {
    const nx = Math.cos(a) / RX,
      ny = Math.sin(a) / RY,
      l = Math.hypot(nx, ny);
    return new THREE.Vector3(
      A.x + Math.cos(a) * RX + (nx / l) * out,
      Y0 + Math.sin(a) * RY + (ny / l) * out,
      A.z + front,
    );
  };
  const mesh = (g, shadow = true) => {
    const m = new THREE.Mesh(g, kit.mat);
    made.push(g);
    m.castShadow = shadow;
    m.receiveShadow = true;
    root.add(m);
    return m;
  };
  const many = (g, n, { shadow = true, tint = null } = {}) => {
    const m = new THREE.InstancedMesh(g, kit.mat, n);
    made.push(g);
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.frustumCulled = false;
    o.position.set(A.x, 0.3, A.z);
    o.quaternion.identity();
    o.scale.setScalar(0);
    o.updateMatrix();
    for (let i = 0; i < n; i++) {
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, tint || c.set('#ffffff'));
    }
    root.add(m);
    return m;
  };
  const place = (m, i, p, q, s) => {
    o.position.copy(p);
    q ? o.quaternion.copy(q) : o.quaternion.identity();
    typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  };

  /* ---------- the arch ---------- */
  const twigs = mesh(shape.twigs(at));
  // where each garland goes. A row runs all the way round: up the left leg, over the top, down the right leg
  const SPAN = [
      [3.4, 2.24],
      [2.24, 0.9],
      [0.9, -0.26],
    ],
    // how a row sits on the rim: how far out, how far to the front, how big the flowers. Side by side as the camera sees them
    ROWAT = [
      { out: 0.08, front: 0.2, size: 0.33 },
      { out: 0.27, front: 0.05, size: 0.33 },
      { out: -0.1, front: 0.33, size: 0.31 },
      { out: 0.47, front: -0.06, size: 0.4, loops: 0.13 },
    ];
  const facing = (a, out, front) => {
    const p = at(a, 1, 0)
      .sub(at(a))
      .multiplyScalar(out * 1.6);
    p.z += front;
    return p.add(v.set(0, 0.5, 0.5)).normalize(); // turned to whoever is looking
  };
  const slots = Array.from({ length: HOOKS }, (_, i) => {
    const row = ROWAT[Math.floor(i / ROW)],
      [a0, a1] = SPAN[i % ROW],
      heads = [],
      leaves = [];
    const spot = (t, wide, list, size, back = 0) => {
      const a = a0 + (a1 - a0) * t,
        loop = (row.loops || 0) * Math.cos(t * Math.PI * 6), // the last row hangs in loops
        out = row.out + loop + (r() - 0.5) * wide,
        front = row.front - back + (r() - 0.5) * wide * (back ? 0.3 : 1),
        p = at(a, out, front);
      if (p.y < 0.1) p.y = 0.1;
      const q = new THREE.Quaternion().setFromUnitVectors(up, facing(a, out, front));
      q.multiply(new THREE.Quaternion().setFromAxisAngle(up, r() * 6.28));
      list.push({ t, p, q, s: size });
    };
    for (let k = 0; k < HEADS; k++) spot((k + 0.5) / HEADS, 0.06, heads, row.size * (k % 3 === 1 ? 0.76 : 1) * (0.92 + r() * 0.2)); // prettier-ignore
    for (let k = 0; k < LEAVES; k++) {
      spot((k + 0.5) / LEAVES, 0.34, leaves, 0.25 + r() * 0.1, 0.09); // tucked in behind, so that the flowers show
      leaves[k].tone = Math.floor(r() * 4);
    }
    return { heads, leaves, mid: at((a0 + a1) / 2, 0, 0.16) };
  });
  const flowers = Object.fromEntries(
      TYPES.map(k => [k, many(shape.flowerHead(k, quality > 1 ? 1 : 0), HOOKS * HEADS + 1)]),
    ),
    leaves = many(shape.mapleLeaf(), HOOKS * LEAVES + 1),
    hooks = many(shape.hook(), HOOKS, { shadow: false }),
    bright = slots.map(() => 0),
    used = { leaves: 1 }; // one of each is always there, too small to see, so that nothing is drawn for the first time mid-day
  let growing = [];
  /** Puts garland i on the arch: at once, or unrolling from the leg it was hung on. */
  function dress(i, type, from = -1) {
    const m = flowers[type],
      side = i % ROW,
      back = from === 1 && side === 1; // over the top from the right leg
    const g = { i, m, t: from < 0 ? 99 : 0, h0: used[type], l0: used.leaves, order: q => (side === 2 || back ? 1 - q.t : q.t) }; // prettier-ignore
    used[type] += HEADS;
    used.leaves += LEAVES;
    slots[i].leaves.forEach((q, k) => leaves.setColorAt(g.l0 + k, LEAF[type][q.tone]));
    leaves.instanceColor.needsUpdate = true;
    count();
    growing.push(g);
  }
  const count = () => {
    for (const k of TYPES) flowers[k].count = used[k];
    leaves.count = used.leaves;
  };
  function undress() {
    growing = [];
    for (const k of TYPES) used[k] = 1;
    used.leaves = 1;
    count();
  }
  undress();
  function grow(dt) {
    for (const g of growing) {
      g.t += dt;
      const s = slots[g.i],
        size = q => pop((g.t / UNROLL - g.order(q) * 0.72) / 0.28);
      s.heads.forEach((q, k) => place(g.m, g.h0 + k, q.p, q.q, Math.max(0, q.s * size(q))));
      s.leaves.forEach((q, k) => place(leaves, g.l0 + k, q.p, q.q, Math.max(0, q.s * size(q))));
      g.m.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = true;
    }
    growing = growing.filter(g => g.t < UNROLL);
  }

  /* ---------- lanterns: one for each row ---------- */
  const lamps = [2.18, 1.78, 1.36, 0.96].map(a => at(a, -0.2, 0.34)),
    paper = many(shape.lantern(), ROWS),
    lit = lamps.map(() => 0),
    swing = lamps.map(() => 0);

  /* ---------- the fair ---------- */
  const fair = new THREE.Group();
  root.add(fair);
  const stalls = STALLS.map((q, i) => {
    const put = (g, y = 0, dz = 0) => {
      const m = mesh(g);
      m.position.set(q.x, y, q.z + dz);
      return m;
    };
    put(shape.stall(i));
    return { ...q, roof: put(shape.awning(i), shape.STALL.back + 0.03, -shape.STALL.d * 0.4), sheet: put(shape.dustSheet()) }; // prettier-ignore
  });
  mesh(
    shape.corner({
      hay: [
        [9.05, 0, -2.75, 1.45, 1],
        [8.98, 0, -2.0, 1.7, 0.9],
        [9.05, 0.4, -2.4, 1.6, 0.82],
      ],
      pumpkins: [
        [8.62, 0, -1.5, 0.2, 0],
        [9.0, 0, -1.3, 0.16, 1],
        [4.88, 0, -4.35, 0.17, 1],
      ],
    }),
  );
  // strings from the shoulders of the arch to the stalls: bulbs all day, pennants once the fair is open
  const post = (i, side) =>
    new THREE.Vector3(STALLS[i].x + (side * shape.STALL.w) / 2, shape.STALL.post + 0.05, STALLS[i].z + 0.45);
  const LINES = [
    [at(2.3, 0.1), post(0, -1), 0.5],
    [post(0, 1), post(1, -1), 0.12],
    [at(0.84, 0.1), post(1, 1), 0.5],
  ];
  const along = ([a, b, sag], t) => new THREE.Vector3().lerpVectors(a, b, t).setY(a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t)); // prettier-ignore
  const wires = new THREE.BufferGeometry().setFromPoints(
      LINES.flatMap(q => Array.from({ length: 16 }, (_, i) => [along(q, i / 16), along(q, (i + 1) / 16)]).flat()),
    ),
    wire = new THREE.LineSegments(wires, new THREE.LineBasicMaterial({ color: '#7a5236' }));
  made.push(wires);
  root.add(wire);
  const bulbs = [],
    flags = [];
  LINES.forEach((q, k) => {
    const n = [11, 3, 11][k];
    for (let i = 0; i < n; i++) bulbs.push(along(q, (i + 0.5) / n).add(v.set(0, -0.05, 0)));
    for (let i = 1; i < n; i++) flags.push({ p: along(q, i / n), k: Math.abs(i / n - (k === 1 ? 0.5 : 0)) });
  });
  const bulbM = many(shape.bulb(), bulbs.length, { shadow: false, tint: DARK }),
    flagM = many(shape.pennant(), flags.length);
  flags.forEach((_, i) => flagM.setColorAt(i, FLAGS[i % FLAGS.length]));
  bulbs.forEach((p, i) => place(bulbM, i, p, null, 0.13));

  // soft light round every lantern and on the stones below
  const glowTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const g = cv.getContext('2d'),
      q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, 'rgba(255,255,255,1)');
    q.addColorStop(0.35, 'rgba(255,255,255,.42)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(cv);
  })();
  const haloG = new THREE.PlaneGeometry(1, 1),
    haloM = new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
    halo = new THREE.InstancedMesh(haloG, haloM, ROWS * 2);
  made.push(haloG);
  halo.frustumCulled = false;
  halo.renderOrder = 6;
  for (let i = 0; i < ROWS * 2; i++) halo.setColorAt(i, GLOW[i % ROWS]);
  root.add(halo);
  const toEye = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.82),
    flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

  // the ribbon that says "not yet"
  const RIB = { y: 0.98, half: RX - 0.02 },
    ribbons = [-1, 1].map(s => {
      const m = mesh(shape.ribbon(RIB.half, -s));
      m.position.set(A.x + s * RIB.half, RIB.y, A.z);
      return m;
    }),
    knot = mesh(shape.ribbonBow());

  // and the cloth over the camera
  const cloth = mesh(shape.cover());
  cloth.position.set(L.photo.camera.x, shape.COVER, L.photo.camera.z);
  // Last in line, and there all day. With the cloth gone the last shadow would be that of many small things at once, and the
  // scenery, first in line, would then need a shadow shader nobody has prepared.
  root.add(twigs);

  /* ---------- the day ---------- */
  let day = null,
    shown = 0, // garlands on the arch in the world
    open = 0, // 0 to 1 and beyond: seconds since the fair opened
    t = 0,
    rain = 0,
    warned = false,
    armed = 0;
  const fresh = S => {
    // another day, a lesson that starts over, or the garden behind a menu: put everything where it belongs at once
    undress();
    day = S;
    const G = S.garland;
    shown = 0;
    G?.hung.forEach((type, i) => {
      if (!type) return;
      dress(i, type);
      shown++;
    });
    grow(0);
    open = G?.open ? 99 : 0;
    lit.forEach((_, i) => (lit[i] = G && Math.floor(G.n / ROW) > i ? 1 : 0));
    warned = armed = 0;
  };
  const petalsFrom = (n, type) => {
    const a = 0.2 + r() * 2.8,
      p = at(a, 0.2, 0.25);
    ctx.fx.burst('petals', p.x, p.y, p.z, { color: FLOWER[type].color, count: n });
  };

  function onHang(e, S) {
    const s = slots[e.slot],
      pan = ctx.pan(e.x);
    if (S !== day) return true;
    dress(e.slot, e.flower, e.i);
    shown++;
    // the row so far, from its first note up to this one
    for (let k = first(e.n - 1), i = 0; k < e.n; k++, i++)
      ctx.audio.play('garland', { pitch: semi(NOTES[k]), pan, at: i * 0.12, gain: k === e.n - 1 ? 1 : 0.6 });
    ctx.fx.burst('petals', e.x, 1.1, e.z + 0.3, { color: FLOWER[e.flower].color, count: 9 });
    ctx.fx.burst('petals', s.mid.x, s.mid.y + 0.2, s.mid.z, { color: FLOWER[e.flower].color, count: 12 });
    ctx.fx.burst('sparkle', s.mid.x, s.mid.y, s.mid.z, { count: 6 });
    ctx.hap(e.p, 0.2, 0.45, 110);
    if (e.last) return true; // hung in the very moment of opening: the fair has the word
    if (!e.full) {
      const left = ROW - (e.n % ROW);
      ctx.ui.float(e.x, 2.1, e.z, 'Lovely!', left === 1 ? 'One more for this row' : 'Two more for this row', 1.6);
      return true;
    }
    // a full row: its lantern lights, the whole arch answers, and it says what the row is worth
    const i = e.rows - 1,
      p = lamps[i];
    swing[i] = 1;
    ctx.audio.play('row', { pitch: semi([0, 2, 4, 5][i]), at: 0.5 });
    ctx.fx.burst('wave', A.x, 0.2, A.z + 0.6, { r: 2.6 + e.rows * 0.4, color: '#ffcf70', life: 1.5 });
    ctx.fx.burst('sparkle', p.x, p.y - 0.2, p.z + 0.1, { count: 16, color: '#ffe27a' });
    for (let k = 0; k < 5; k++) petalsFrom(7, S.garland.hung[(e.rows - 1) * ROW + (k % ROW)]);
    ctx.ui.float(A.x, 2.75, A.z, `+${e.worth} for every guest`, e.rows === ROWS ? 'The arch is full!' : `${['One row', 'Two rows', 'Three rows'][i]} up`, 2.8); // prettier-ignore
    for (const g of S.guests)
      if (['wait', 'idle', 'mat', 'spot'].includes(g.state)) ctx.fx.burst('notes', g.x, 1.3, g.z, { count: 1 });
    return true;
  }
  function onFair(e, S) {
    open = 1e-3;
    ctx.audio.play('fair');
    ctx.ui.calledOff('garland'); // "opens in 20 seconds" is old news now
    ctx.hap(0, 0.4, 0.7, 260);
    ctx.hap(1, 0.4, 0.7, 260);
    ctx.fx.burst('wave', A.x, 0.2, A.z + 1, { r: 5.5, color: '#ffcf8a', life: 1.4 });
    for (const dx of [-1.5, 0, 1.5]) ctx.fx.burst('confetti', A.x + dx, 2.2, A.z + 0.4);
    for (const q of STALLS) {
      ctx.fx.burst('confetti', q.x, 1.8, q.z + 0.5);
      ctx.fx.burst('puff', q.x, 1.1, q.z + 0.4, { color: '#fff3dc', size: 0.5 });
    }
    for (const type of new Set(S.garland.hung.filter(Boolean))) for (let k = 0; k < 4; k++) petalsFrom(9, type);
    // whatever was still in somebody's paws goes up in the air with the rest
    for (const q of e.spare) ctx.fx.burst('petals', q.x, 1.2, q.z, { color: FLOWER[q.type].color, count: 14 });
    ctx.ui.float(
      A.x,
      2.95,
      A.z,
      'The fair is open!',
      e.worth ? `+${e.worth} for every guest` : 'Time for pictures',
      3.2,
    );
    return true;
  }

  return {
    update(dt, S) {
      t += dt;
      const G = S.garland;
      if (S !== day || !G || G.n < shown || (G.open ? 0 : open)) fresh(S);
      if (!G) return;
      if (G.n > shown && !growing.length) fresh(S); // hung while nobody was watching: the fast demo
      grow(dt);
      if (G.open) open += dt;

      // the hooks of the row in hand. They shine while somebody carries a garland
      const near = S.players.some(p => p.item?.kind === 'crown'),
        from = first(G.n);
      armed += ((near && !G.open ? 1 : 0) - armed) * Math.min(1, dt * 6);
      slots.forEach((s, i) => {
        const free = !G.hung[i] && !G.open && i >= from && i < from + ROW,
          to = free ? 0.16 + armed * (0.17 + 0.05 * Math.sin(t * 5 - (i % ROW) * 0.9)) : 0;
        bright[i] += (to - bright[i]) * Math.min(1, dt * 9);
        place(hooks, i, s.mid, null, bright[i]);
        hooks.setColorAt(i, c.lerpColors(DARK, WARM, 0.35 + armed * 0.65));
      });
      hooks.instanceMatrix.needsUpdate = hooks.instanceColor.needsUpdate = true;

      const rows = G.open ? G.rows : Math.floor(G.n / ROW);
      lamps.forEach((p, i) => {
        lit[i] += ((rows > i ? 1 : 0) - lit[i]) * Math.min(1, dt * 3.2);
        swing[i] = Math.max(0, swing[i] - dt * 0.5);
        const k = lit[i],
          beat = k * (0.93 + 0.07 * Math.sin(t * 2.3 + i * 1.7));
        o.rotation.set(0, i, 0.05 * Math.sin(t * 1.4 + i) + swing[i] * 0.5 * Math.sin(t * 9));
        o.position.copy(p);
        // folded flat until its row is full, and then it drops open
        const w = 0.42 + 0.12 * k + 0.12 * swing[i];
        o.scale.set(w, 0.13 + 0.41 * k + 0.12 * swing[i], w);
        o.updateMatrix();
        paper.setMatrixAt(i, o.matrix);
        paper.setColorAt(i, c.lerpColors(PAPER, GLOW[i], k).multiplyScalar(1 + 0.25 * k));
        v.set(p.x, p.y - 0.2, p.z + 0.12);
        place(halo, i, v, toEye, 1.5 * beat);
        v.set(p.x * 1 + (p.x - A.x) * 0.5, groundY(p.x, A.z + 0.7) + 0.05, A.z + 0.75);
        place(halo, ROWS + i, v, flat, 2.1 * beat);
      });
      paper.instanceMatrix.needsUpdate = paper.instanceColor.needsUpdate = halo.instanceMatrix.needsUpdate = true;
      haloM.opacity = 0.42 + 0.4 * Math.max(0, Math.min(1, ((S.t01 ?? S.time / S.dayLength) - 0.7) / 0.25));
      // the strings light up quarter by quarter, one for each full row, and all of them twinkle at the fair
      bulbs.forEach((_, i) => {
        const on = open > 0.4 + (i % 9) * 0.07 ? 1 : lit[i % ROWS],
          tw = on * (0.86 + 0.14 * Math.sin(t * (open ? 5 : 2) + i * 2.1));
        bulbM.setColorAt(i, c.lerpColors(DARK, i % 3 ? WARM : GLOW[i % 4], tw));
      });
      bulbM.instanceColor.needsUpdate = true;

      // the ribbon falls, the sheets come off, the roofs roll down and the pennants drop open one after another
      const f = open ? Math.min(1, open / 0.7) : 0,
        fall = f * f;
      ribbons.forEach((m, i) => {
        m.visible = f < 1;
        m.rotation.z = (i ? 1 : -1) * fall * 1.5;
        m.scale.set(1 - 0.35 * fall, 1, 1);
      });
      knot.visible = f < 1;
      knot.position.set(A.x, RIB.y - 0.2 - fall * 0.9 + Math.sin(f * 3.14) * 0.25, A.z + 0.1);
      knot.rotation.z = fall * 2;
      knot.scale.setScalar(1 + 0.025 * Math.sin(t * 2.4));
      cloth.visible = open < 0.9;
      cloth.position.y = shape.COVER + 1.5 * f * (2 - f);
      cloth.rotation.y = f * 2.4;
      cloth.scale.setScalar(Math.max(0.01, open > 0.5 ? 1 - (open - 0.5) / 0.4 : 1 + 0.25 * f));
      stalls.forEach((q, i) => {
        const u = open ? (open - 0.25 - i * 0.22) / 0.6 : 0,
          s = Math.max(0.07, pop(u) * (u > 0 ? 1 : 0));
        q.roof.scale.set(1, s, s);
        q.sheet.visible = u < 1;
        q.sheet.position.y = Math.max(0, u) * 1.1;
        q.sheet.scale.setScalar(Math.max(0.01, 1 - Math.max(0, u)));
      });
      if (open < 4 || !G.open)
        flags.forEach((q, i) => {
          const s = open ? Math.max(0, pop((open - 0.35 - q.k * 0.9) / 0.4)) : 0;
          place(flagM, i, q.p, null, [0.34 * Math.min(1, s), 0.36 * s, 0.34]);
        });
      flagM.instanceMatrix.needsUpdate = true;

      // now and then the arch lets a few petals go: the fuller, the more
      if (rows && ctx.fx && (rain -= dt) < 0) {
        rain = 2.6 / rows;
        const worn = G.hung.filter(Boolean);
        petalsFrom(1, worn[Math.floor(r() * worn.length)]);
      }
      // a paw up at the arch: what it would mean, over the head of whoever holds it, to be seen from across the garden (a lesson has words of its own)
      const asks = !G.open && S.arriveIn < 1e6 && S.players.find(p => p.raise > 0 && plan.paw(S, p)),
        n = wouldOpen(S),
        mate = asks && S.players[1 - asks.i];
      // side by side with all three rows up there is nothing left to say, and nobody to say it to when the title screen plays by itself
      if (asks && !ctx.ui.showing && (n < 3 || Math.hypot(mate.x - asks.x, mate.z - asks.z) > 2.2)) {
        ctx.ui.pin(
          'openfair',
          asks.x,
          2.25,
          asks.z,
          `<div class="paper" style="display:flex;align-items:center;gap:.5em;padding:.4em 1.1em .4em .7em;border-radius:1.4em;line-height:1.25"><span class="i" style="font-size:1.9em">${ICON.paw}</span><div><b style="font-size:1.2em">Open the fair?</b><br>${['No rows', 'One row', 'Two rows', 'Three rows', 'Four rows'][n]}: +${WORTH[n]} a guest${n < 3 ? `. With three: +${WORTH[3]}` : ''}</div></div>`,
        );
      }
      // the last bit before it opens by itself
      const left = opensIn(S);
      if (!G.open && !warned && left < 20 && left > 1 && S.arriveIn < 1e6 && !S.over) {
        warned = true;
        ctx.ui.callout('garland', 'The fair opens in 20 seconds', 'By itself, with the rows that are up. A high paw at the arch opens it now.', 7); // prettier-ignore
      }
    },
    handle(e, S) {
      if (e.type === 'hang') return onHang(e, S);
      if (e.type === 'fair') return onFair(e, S);
      if (e.type === 'hipaw' && e.plan) {
        ctx.audio.play('hipaw');
        ctx.fx.burst('sparkle', e.x, 1.4, e.z);
        return !e.full; // "The fair is open" is all there is to say, unless the paw was a full one as well
      }
      return false;
    },
    dispose() {
      root.removeFromParent();
      root.traverse(q => q.isInstancedMesh && q.dispose());
      for (const g of made) g.dispose();
      wire.material.dispose();
      haloM.dispose();
      glowTex.dispose();
    },
  };
}
