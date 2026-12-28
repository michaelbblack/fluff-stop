// Where the herbs and flowers would be: snow friends with somewhere to look, and lanterns built of snowballs. Nothing here to press.
import * as THREE from 'three';
import { groundY } from '../../env.js';
import { sculpt } from '../../games/snowday/stage-figures.js';
import { crowd, stuff } from '../../games/snowday/stage-stuff.js';
import { LEVEL as L } from '../../level.js';
import { Builder, M, TAU, ball, getKit } from '../../props-kit.js';

/** Snowballs in a ring, a smaller ring on them and one on top. One is left out in front, and there the candle shows. */
function lantern(b, x, z, turn, s) {
  const snow = ball(0.13, 14, 10),
    white = (px, py, pz, u, v, c) => c.set('#c9d9ef').lerp(TOP, Math.min(1, Math.max(0, 0.55 + py * 4)));
  b.at(M(x, groundY(x, z), z, 0, turn, 0, s), b => {
    [
      [8, 0.33, 0.1, 1, 1],
      [7, 0.28, 0.29, 0.95, 1],
      [4, 0.16, 0.47, 0.95, 0],
    ].forEach(([n, r, y, k, door]) => {
      for (let i = door; i < n; i++) {
        const a = Math.PI / 2 + ((i + (door ? 0 : 0.5)) / n) * TAU;
        b.add(snow, white, {
          m: M(Math.cos(a) * r, y, Math.sin(a) * r, 0, 0, 0, k),
          rough: 0.95,
          fuzz: 0.6,
          vary: 0.02,
        });
      }
    });
    b.add(snow, white, { m: M(0, 0.62, 0, 0, 0, 0, 0.95), rough: 0.95, fuzz: 0.6, vary: 0.02 });
    b.add(ball(0.21, 16, 12), ['#ff9a3a', '#ffcf70'], {
      m: M(0, 0.26, -0.05, 0, 0, 0, [1, 1.3, 1]),
      emis: 0.8,
      vary: 0,
    });
    b.add(ball(0.07, 12, 10), '#fff3c0', { m: M(0, 0.24, 0.16, 0, 0, 0, [0.8, 1.6, 0.8]), emis: 1.4, vary: 0 });
  });
}
const TOP = new THREE.Color('#ffffff');

export function createFriends(scene, quality) {
  const posts = L.posts || [],
    lamps = posts.filter(q => q.what === 'lantern'),
    who = posts.filter(q => q.what === 'friend').map((q, i) => ({ ...q, i, yaw: 0, pitch: -0.2, hop: 9, late: 0 })),
    b = new Builder();
  lamps.forEach((q, i) => lantern(b, q.x, q.z, q.turn ?? 0.25 * Math.sin(i * 2.4), q.s || 1));
  const geo = b.build(),
    lights = new THREE.Mesh(geo, getKit(quality).mat),
    mat = stuff(),
    kinds = {},
    m = new THREE.Matrix4(),
    p = new THREE.Vector3(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(0, 0, 0, 'YXZ'),
    s = new THREE.Vector3();
  lights.castShadow = lights.receiveShadow = true;
  scene.add(lights);
  // without the scarves they have on a snow day: here only three friends who came together wear one (sim/friends.js)
  for (const f of who)
    if (!kinds[f.kind]) {
      kinds[f.kind] = crowd(scene, sculpt(f.kind, quality, false), mat, who.filter(o => o.kind === f.kind).length);
      kinds[f.kind].mesh.receiveShadow = false; // the shade of ears would lie across the face like dirt
    }
  let T = 0;
  return {
    lamps,
    /** Something lovely happened over there: everybody hops, the nearest first. */
    cheer(at) {
      for (const f of who) f.late = 0.15 + Math.hypot(f.x - at.x, f.z - at.z) * 0.05;
    },
    update(dt, S, night) {
      T += dt;
      for (const f of who) {
        if (f.late > 0 && (f.late -= dt) <= 0) f.hop = 0;
        f.hop += dt;
        // they follow whoever comes by, and otherwise look about
        let near = null,
          best = 5;
        for (const o of S.players || []) {
          const d = Math.hypot(o.x - f.x, o.z - f.z);
          if (d < best) {
            best = d;
            near = o;
          }
        }
        const want = near
            ? Math.max(-0.9, Math.min(0.9, wrap(Math.atan2(near.x - f.x, near.z - f.z) - f.turn)))
            : 0.35 * Math.sin(T * 0.35 + f.i * 2),
          ease = 1 - Math.exp(-dt * 3);
        f.yaw += (want - f.yaw) * ease;
        const u = f.hop / 0.45,
          jump = u < 1 ? Math.sin(u * Math.PI) : 0,
          land =
            f.hop > 0.45 && f.hop < 1.6 ? -0.12 * Math.exp(-(f.hop - 0.45) * 4) * Math.cos((f.hop - 0.45) * 15) : 0,
          tall = 1 + 0.012 * Math.sin(T * 1.8 + f.i) + land + jump * 0.08,
          wide = 1 / Math.sqrt(tall),
          blink = (T + f.i * 1.9) % 4.7 < 0.13 ? 0 : 1;
        e.set(0, f.turn, 0.025 * Math.sin(T * 0.9 + f.i));
        kinds[f.kind].add(
          m.compose(
            p.set(f.x, groundY(f.x, f.z) + jump * 0.22, f.z),
            q.setFromEuler(e),
            s.set(f.s * wide, f.s * tall, f.s * wide),
          ),
          f.yaw,
          f.pitch,
          0.05 + 0.4 * night,
          f.hop < 1 ? 0.2 : blink,
        );
      }
      for (const k in kinds) kinds[k].done();
    },
    dispose() {
      lights.removeFromParent();
      geo.dispose();
      for (const k in kinds) kinds[k].dispose();
      mat.dispose();
    },
  };
}
const wrap = d => Math.atan2(Math.sin(d), Math.cos(d));
