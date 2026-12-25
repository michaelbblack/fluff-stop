// Balls rolling, balls hopping on, friends waking up and being alive.
import * as THREE from 'three';
import { DT, clamp, dist } from '../common.js';
import { growing } from './balls.js';
import { HIGH, SCARVES, sculptAll } from './stage-figures.js';
import { POOL, RING, SHELL } from './stage-marks.js';
import { crowd, lump } from './stage-stuff.js';

const WHITE = new THREE.Color('#fff');
const HOP = 0.42; // seconds a ball is in the air
const ss = (a, b, x) => {
  x = clamp((x - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const wrap = d => Math.atan2(Math.sin(d), Math.cos(d));
/** Down, up and home again: how tall somebody is, t seconds after they were set wobbling. */
const spring = (t, a) => (t < 0 || t > 1.6 ? 0 : -a * Math.exp(-t * 4.2) * Math.cos(t * 15));
const wakeTall = t =>
  t > 1.7
    ? 1
    : t < 0.16
      ? 1 - 0.3 * ss(0, 0.16, t)
      : 1 + 0.36 * Math.exp(-(t - 0.16) * 3.4) * Math.sin((t - 0.16) * 13 - 0.95);

export function createFigures(scene, quality, mat) {
  const balls = crowd(scene, lump([5, 6, 8, 10][quality]), mat, 24),
    kinds = {};
  for (const [k, g] of Object.entries(sculptAll(quality))) {
    kinds[k] = crowd(scene, g, mat, 12);
    kinds[k].mesh.receiveShadow = false; // the shade of fruit and ears would lie across the face like dirt
  }
  const m = new THREE.Matrix4(),
    p = new THREE.Vector3(),
    q = new THREE.Quaternion(),
    dq = new THREE.Quaternion(),
    s = new THREE.Vector3(),
    e = new THREE.Euler(0, 0, 0, 'YXZ'),
    ax = new THREE.Vector3(),
    bv = new Map(),
    fv = new Map();
  let T = 0;
  const viewOf = f => {
    let v = fv.get(f.id);
    if (!v) fv.set(f.id, (v = { yaw: 0, pitch: -0.25, face: f.heading, hop: 9, pulse: 0, ring: 0, gold: 0, size: 0 }));
    return v;
  };
  function rollBalls(dt, S, al, end) {
    for (const b of S.balls) {
      let v = bv.get(b.id);
      if (!v) {
        v = {
          q: new THREE.Quaternion(),
          x: b.x,
          z: b.z,
          lx: b.x,
          lz: b.z,
          vx: 0,
          vz: 0,
          tick: S.tick,
          born: 0,
          glow: 0,
          seen: 0,
        };
        v.q.setFromEuler(e.set(b.id, b.id * 2, 0));
        bv.set(b.id, v);
      }
      v.seen = T;
      const n = S.tick - v.tick;
      if (n > 0) {
        v.vx = (b.x - v.lx) / n;
        v.vz = (b.z - v.lz) / n;
        v.lx = b.x;
        v.lz = b.z;
        v.tick = S.tick;
      }
      const x = b.x - v.vx * (1 - al),
        z = b.z - v.vz * (1 - al),
        dx = x - v.x,
        dz = z - v.z,
        d = Math.hypot(dx, dz);
      v.x = x;
      v.z = z;
      if (d > 1e-5) v.q.premultiply(dq.setFromAxisAngle(ax.set(dz / d, 0, -dx / d), d / b.r));
      v.born = Math.min(1, v.born + dt * 5);
      if (end) v.melt = Math.min(1, (v.melt || 0) + dt * 0.8); // what nobody needed is gone before the last picture
      if (v.melt >= 1) continue;
      const fits = b.near?.fits && !growing(b);
      v.glow += ((fits ? 0.75 + 0.2 * Math.sin(T * 6) : 0) - v.glow) * Math.min(1, dt * 8);
      const r = b.r * (0.5 + 0.5 * ss(0, 1, v.born)) * (1 - ss(0, 1, v.melt || 0));
      balls.add(m.compose(p.set(x, r * 0.97, z), v.q, s.set(r, r, r)), 0, 0, v.glow);
    }
    for (const [id, v] of bv) if (v.seen !== T) bv.delete(id);
  }
  /** Rings of neighbours never cross: next to another open spot each keeps to its half. */
  const room = (S, f) => {
    let r = 9;
    for (const o of S.friends) if (o !== f && !o.done) r = Math.min(r, dist(o, f) * 0.54);
    return r;
  };
  function stack(dt, S, f, v, marks, al, show) {
    const Y = HIGH[f.species],
      last = f.slots[f.n - 1],
      lt = last ? last.t + (al - 1) * DT - HOP : 9,
      tall = 1 + spring(lt, 0.2),
      wide = 1 / Math.sqrt(tall),
      warm = f.wakeIn > 0 ? ss(0.35, 0, f.wakeIn) : 0,
      shake = warm * Math.sin(T * 50) * 0.02;
    f.slots.forEach((o, k) => {
      if (!o.on) return;
      const t = o.t + (al - 1) * DT;
      q.setFromEuler(e.set(k * 1.3 + f.id, f.id * 2 + k, 0));
      if (o.from && t < HOP) {
        const u = t / HOP,
          up = Y[k] - o.r;
        p.set(
          o.from.x + (f.x - o.from.x) * u,
          o.r + up * u + Math.sin(u * Math.PI) * (0.55 + up * 0.35),
          o.from.z + (f.z - o.from.z) * u,
        );
        dq.setFromAxisAngle(ax.set(f.z - o.from.z, 0, o.from.x - f.x).normalize(), (u - 1) * 3);
        balls.add(m.compose(p, q.premultiply(dq), s.set(o.r, o.r, o.r)), 0, 0, 0.75 * (1 - u));
      } else
        balls.add(
          m.compose(p.set(f.x + shake, Y[k] * tall, f.z), q, s.set(o.r * wide, o.r * tall, o.r * wide)),
          0,
          0,
          warm * 0.9,
        );
    });
    // the ring, and ghosts of what is still to come: the next one clear, the rest a breath
    const want = f.n < f.slots.length && show ? 1 : 0;
    let fit = 0;
    for (const b of S.balls) if (b.near?.id === f.id && b.near.fits && !growing(b)) fit = 1;
    v.gold += (fit - v.gold) * Math.min(1, dt * 7);
    v.ring += (want - v.ring) * Math.min(1, dt * 5);
    const next = f.slots[f.n],
      size = Math.min(f.r ? f.r + 0.42 : (next?.r || 0.5) + 0.32, room(S, f));
    v.size = v.size ? v.size + (size - v.size) * Math.min(1, dt * 6) : size;
    marks.add(RING, f.x, 0.075, f.z, v.size * (1 + 0.05 * v.gold * Math.sin(T * 6)), v.ring * 0.95, v.gold);
    const ghosts = lt > 0 ? v.ring : 0;
    for (let k = f.n; k < f.slots.length; k++)
      marks.add(
        SHELL,
        f.x,
        Y[k] + 0.03 * Math.sin(T * 2.2 + f.id),
        f.z,
        f.slots[k].r,
        ghosts * (k === f.n ? 0.85 : 0.3),
        k === f.n ? v.gold : 0,
      );
  }
  function alive(dt, S, f, v, marks, al, night, end) {
    const t = f.t + (al - 1) * DT;
    let look = null,
      best = 4.5;
    for (const c of S.players) {
      const d = dist(c, f);
      if (d < best) {
        best = d;
        look = c;
      }
    }
    // at the end of the day everybody turns to you and looks up
    const face = end ? clamp(-f.x * 0.09, -0.4, 0.4) : f.heading,
      yaw = end
        ? 0
        : look
          ? clamp(wrap(Math.atan2(look.x - f.x, look.z - f.z) - v.face), -0.75, 0.75)
          : 0.22 * Math.sin(T * 0.4 + f.id),
      ease = 1 - Math.exp(-dt * 3.2);
    v.face += wrap(face - v.face) * ease;
    v.yaw += (yaw - v.yaw) * ease;
    v.pitch += ((end ? -0.6 : -0.3) - v.pitch) * ease;
    v.hop += dt;
    v.pulse = Math.max(0, v.pulse - dt * 0.8);
    const u = v.hop / 0.46,
      jump = u > 0 && u < 1 ? Math.sin(u * Math.PI) * 0.24 : 0,
      tall = wakeTall(t) * (1 + spring(v.hop - 0.46, 0.13)) * (1 + 0.012 * Math.sin(T * 2 + f.id)) * (1 + jump * 0.3),
      wide = 1 / Math.sqrt(tall),
      big = f.species === 'cat' ? 1 + 0.3 * ss(0.1, 0.5, t) : 1, // it stretches: the biggest of them all
      blink = (T + f.id * 1.7) % 4.6 < 0.13 ? 0 : 1,
      open = ss(0.42, 0.6, t) * blink * (end ? 1 : 1 - 0.85 * ss(0.3, 0.9, v.pulse)),
      glow = 0.05 + 0.62 * night + (end ? 0.15 : 0) + 0.9 * Math.exp(-t * 1.5) + 0.4 * v.pulse;
    e.set(0, v.face, 0.035 * Math.sin(T * (end ? 1.9 : 1.1) + f.x * 0.5) * (end ? 1.8 : 1));
    kinds[f.species].add(
      m.compose(p.set(f.x, jump, f.z), q.setFromEuler(e), s.set(wide * big, tall * big, wide * big)),
      v.yaw,
      v.pitch,
      glow,
      open,
      f.species === 'cat' ? WHITE : SCARVES[f.variant % 3],
    );
    marks.add(POOL, f.x, 0.09, f.z + 0.1, 0.85 + f.r * 1.2, Math.max(0.5 * night, 0.6 * Math.exp(-t * 1.5)));
  }
  return {
    viewOf,
    ballAt: id => bv.get(id),
    /** Everybody awake hops for joy, the nearest first. */
    cheer(S, at) {
      for (const f of S.friends) if (f.done) viewOf(f).hop = -0.25 - dist(f, at) * 0.09;
    },
    clear() {
      bv.clear();
      fv.clear();
    },
    update(dt, S, marks, { al, night, end, signs }) {
      T += dt;
      rollBalls(dt, S, al, end);
      for (const f of S.friends) {
        const v = viewOf(f);
        if (f.done) alive(dt, S, f, v, marks, al, night, end);
        else stack(dt, S, f, v, marks, al, signs);
      }
      balls.done();
      for (const k in kinds) kinds[k].done();
    },
    dispose() {
      balls.dispose();
      for (const k in kinds) kinds[k].dispose();
    },
  };
}
export { HOP };
