// ?v=lineup | port&s=cat&c=0 | states&s=.. | poses&s=.. | game | coats   optional: yaw, pose
import { rig } from './preview-rig.js';
import { initChars, createGuest, createStaff, _debug } from '../src/chars.js';
import { placeGameCamera } from '../src/render.js';
const q = new URLSearchParams(location.search),
  v = q.get('v') || 'lineup',
  num = (k, d) => (q.has(k) ? +q.get(k) : d),
  STAFF = ['cat', 'dog', 'bee', 'pj', 'kiko'],
  AP = ['#ff7a6b', '#5fbf7a', '#5aa9f0', '#ffc845'];
const mk = (s, c, ap) => (STAFF.includes(s) ? createStaff(s, c, AP[ap ?? c % 4]) : createGuest(s, c));
const views = {
  trio: { cam: [0, 1.35, 7.2], look: [0, 0.72, 0], fov: 17 },
  lineup: { cam: [0, 1.7, 9.6], look: [0, 0.62, 0], fov: 15 },
  port: { cam: [0, 0.95, 4], look: [0, 0.6, 0], fov: 24 },
  states: { cam: [0, 1.7, 6.4], look: [0, 0.52, 0], fov: 15 },
  poses: { cam: [0, 7, 12], look: [0, 0.5, 0.1], fov: 16 },
  coats: { cam: [0, 1.5, 6.4], look: [0, 0.6, 0], fov: 24 },
  all: { cam: [0, 7, 13], look: [0, 0.4, 0], fov: 26 },
  walk: { cam: [0, 1.6, 8], look: [0, 0.5, 0], fov: 26 },
  game: { cam: [0, 18, 16], look: [0, 0, 0] },
};
const o = views[v];
if (v === 'port') {
  const S = {
    cat: [0.72, 3.4],
    bee: [0.72, 3.4],
    pj: [0.72, 3.4],
    kiko: [0.82, 4],
    dog: [0.72, 3.4],
    bunny: [0.55, 2.8],
    duck: [0.4, 2.3],
    sheep: [0.52, 2.9],
    capybara: [0.45, 2.8],
    panda: [0.45, 2.6],
  }[q.get('s') || 'cat'];
  o.look = [num('lx', 0), S[0] * num('ly', 1), 0];
  o.cam = [0, S[0] + num('cy', 0.35), S[1] * num('z', 1)];
}
const r = rig({ ...o, quality: num('ql', 2), bg: '#bfe3df' });
if (v === 'game') {
  placeGameCamera(r.camera);
}
const list = [];
const add = (ch, x, z, yaw, st) => {
  ch.group.position.set(x, 0, z);
  ch.group.rotation.y = yaw;
  r.scene.add(ch.group);
  list.push([
    ch,
    { speed: 0, pose: 'stand', wet: 0, fluff: 0, happy: 0.5, t: list.length * 0.7, look: null, workPhase: 0, ...st },
  ]);
};
const ALL = ['cat', 'dog', 'bunny', 'duck', 'sheep', 'capybara', 'panda'];
addEventListener('unhandledrejection', () => {
  window.__ready = true;
});
(async () => {
  const t0 = performance.now();
  await initChars({ quality: num('ql', 2) });
  console.log('bake ms', Math.round(performance.now() - t0), JSON.stringify(_debug()));
  const s = q.get('s') || 'cat',
    c = num('c', 0),
    yaw = num('yaw', 0.45),
    pose = q.get('pose') || 'stand';
  if (v === 'lineup')
    ALL.forEach((k, i) =>
      add(mk(k, num('c', 0)), (i - 3) * 1.08, 0, 0.35 * (i < 3 ? 1 : i > 3 ? -1 : 0.6), {
        pose: i < 2 && q.get('acc') ? 'carry' : pose,
        fluff: num('fluff', 0),
        look: q.get('look') ? { x: 0, y: 1, z: 3 } : null,
      }),
    );
  if (v === 'trio')
    ['bee', 'pj', 'kiko'].forEach((k, i) =>
      add(mk(k, 0, i), (i - 1) * 1.15, 0, yaw * (1 - i), { pose, fluff: 0, speed: 0, excited: num('x', 0) }),
    );
  if (v === 'port')
    add(mk(s, c), 0, 0, yaw, { pose, wet: num('wet', 0), fluff: num('fluff', 0), speed: num('speed', 0) });
  if (v === 'states')
    [
      [1, 0],
      [0, 0],
      [0, 1],
    ].forEach(([w, f], i) => add(mk(s, c), (i - 1) * 1.4, 0, yaw, { wet: w, fluff: f, pose }));
  if (v === 'coats') {
    const n = STAFF.includes(s) ? 4 : 3;
    for (let i = 0; i < n; i++)
      add(mk(s, i), (i - (n - 1) / 2) * 1.08, 0, i % 2 ? -yaw : yaw, { pose, speed: num('speed', 0) });
  }
  if (v === 'walk')
    for (let i = 0; i < 6; i++) {
      add(mk(s, c), (i - 2.5) * 1.25, 0, 1.2, { speed: s === 'cat' || s === 'dog' ? 3 : 1.4 });
    }
  if (v === 'poses') {
    const P = STAFF.includes(s)
      ? ['stand', 'carry', 'work', 'towel', 'pet', 'cheer', 'wave', 'dash']
      : ['stand', 'sit', 'soak', 'doze', 'towel', 'pose', 'wave', 'pet'];
    P.forEach((p, i) =>
      add(mk(s, i % 3), ((i % 4) - 1.5) * 1.6, i < 4 ? -1.35 : 1.25, 0.35, {
        pose: p,
        speed: p === 'dash' ? 6 : 0,
        fluff: num('fluff', 0),
      }),
    );
  }
  if (v === 'all')
    ALL.forEach((k, i) => {
      const n = i < 2 ? 4 : 3;
      for (let j = 0; j < n; j++) add(mk(k, j), (i - 3) * 1.2, (j - 1) * 1.5, 0.3, {});
    });
  if (v === 'game') {
    ALL.forEach((k, i) => add(mk(k, i % 3), (i - 3) * 2.2, -1.5, (0.3 * (3 - i)) / 3, { pose: 'stand' }));
    ['bunny', 'duck', 'sheep', 'capybara', 'panda'].forEach((k, i) =>
      add(mk(k, (i + 1) % 3), (i - 2) * 2.4, 2, 0, { fluff: 1, pose: 'sit' }),
    );
  }
  if (q.get('acc'))
    for (const [ch] of list) {
      const T = r.THREE,
        rr = ch.head.userData.radius,
        m = new T.Mesh(
          new T.TorusGeometry(rr, 0.035, 8, 24).rotateX(Math.PI / 2),
          new T.MeshStandardMaterial({ color: '#ff7fb0' }),
        );
      ch.head.add(m);
      if (ch.hands) {
        const b = new T.Mesh(
          new T.SphereGeometry(0.2, 20, 16).translate(0, 0.2, 0),
          new T.MeshStandardMaterial({ color: '#a678f0' }),
        );
        ch.hands.add(b);
      }
      console.log('waterline', ch.group.name, ch.waterline, 'crown r', rr.toFixed(3));
    }
  {
    const t = performance.now();
    for (let i = 0; i < 300; i++) for (const [ch, st] of list) ch.update(1 / 600, st);
    console.log('update ms/char', ((performance.now() - t) / 300 / list.length).toFixed(4));
  }
  if (v === 'game' || v === 'poses') r.R.render();
  if (v === 'walk') {
    list.forEach(([ch, st], i) => {
      for (let k = 0; k < 60 + i * 3; k++) {
        st.t += 1 / 60;
        ch.update(1 / 60, st);
      }
    });
    r.run(() => {}, 0);
  } else
    r.run(
      dt => {
        for (const [ch, st] of list) {
          st.t += dt;
          ch.update(dt, st);
        }
      },
      num('warm', 1.2),
    );
})();
