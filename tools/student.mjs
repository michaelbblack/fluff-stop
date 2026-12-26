// A pupil who does what the practice coach points at. Shared by practice.mjs (rules only) and lesson.mjs (the real game).
import * as SIM from '../src/sim.js';
const { DT } = SIM;
const nav = () => globalThis.__game?.nav || SIM,
  findPath = (...a) => nav().findPath(...a),
  clearLine = (...a) => nav().clearLine(...a);
export { setLevel } from '../src/level.js';
export function student(i, think, r) {
  let path = null,
    re = 0,
    wait = 0,
    tick = 0;
  return C => {
    const S = C.S,
      p = S.players[i],
      I = { mx: 0, mz: 0 };
    tick++;
    if (p.work) I.a = 1; // hold until it is done
    if (p.work || !C.now) return I;
    if (wait > 0) {
      wait--;
      return I;
    }
    const press = b => {
      I[b] = 1;
      wait = 12 + think * 60 * (0.5 + r());
      return I;
    };
    let ms = C.now.marks.filter(m => m.p < 0 || m.p === i);
    if (!ms.length) {
      if (C.now.btn === 'a' && p.item && (C.now.who ?? i) === i) {
        if (p.target) {
          I.mx = Math.sin(tick * 0.01);
          I.mz = Math.cos(tick * 0.01);
        }
        if (tick % 60 === 0) return press('a');
      }
      return I;
    }
    let m = ms[i % ms.length];
    const o = S.players[1 - i],
      dist = (x, z) => Math.hypot(x - p.x, z - p.z);
    const walk = (x, z, stop) => {
      if (dist(x, z) < stop) return true;
      if (!path || (re -= DT) < 0 || path.x !== x) {
        path = findPath(p.x, p.z, x, z, true, 9);
        path.x = x;
        re = 0.4;
      }
      while (path.length > 1 && (dist(path[0].x, path[0].z) < 0.3 || clearLine(p.x, p.z, path[1].x, path[1].z)))
        path.shift();
      const q = path.length > 1 ? path[0] : dist(path[0].x, path[0].z) > 0.25 ? path[0] : { x, z },
        l = dist(q.x, q.z) || 1;
      I.mx = (q.x - p.x) / l;
      I.mz = (q.z - p.z) / l;
      return false;
    };
    const face = (x, z) => {
      const h = Math.atan2(x - p.x, z - p.z);
      let d = Math.abs((h - p.heading) % 6.2832);
      if (d > Math.PI) d = 6.2832 - d;
      if (d < 0.35) return true;
      I.mx = Math.sin(h) * 0.25;
      I.mz = Math.cos(h) * 0.25;
      return false;
    };
    if (C.now.key === 'walk') {
      walk(m.x, m.z, 0.3);
      return I;
    }
    if (C.now.key === 'leap') {
      const d = p.x < m.x ? 1 : -1;
      if (walk(m.x - d * 1.1, m.z, 0.3)) {
        I.mx = d;
        I.b = tick % 3 ? 0 : 1;
      }
      return I;
    }
    if (C.now.key === 'toss') {
      if (!p.item) return I;
      if (
        dist(o.x, o.z) > 4
          ? walk(o.x, o.z, 4)
          : dist(o.x, o.z) < 1
            ? walk(p.x + (((tick / 240) | 0) % 2 ? -1 : 1) * Math.sign(p.x - o.x || 1), p.z, 0.2)
            : face(o.x, o.z)
      )
        return press('x');
      return I;
    }
    if (C.now.key === 'flit') {
      if (dist(m.x, m.z) < 1.6 ? face(m.x, m.z) : walk(m.x, m.z, 0.2)) I.b = tick % 3 ? 0 : 1;
      return I;
    }
    if (C.now.key === 'hipaw') {
      if (walk(o.x, o.z, 1.1)) I.y = tick % 20 < 2 ? 1 : 0;
      return I;
    }
    if (m.act === 'paw') {
      // a high paw at a place: both go there, paw up
      if (walk(m.x, m.z, 0.7)) I.y = tick % 20 < 2 ? 1 : 0;
      return I;
    }
    if (m.btn === 'y') {
      if (dist(o.x, o.z) < 2.2) walk(p.x > -5 ? p.x - 1 : p.x + 1, p.z, 0.1);
      else return press('y');
      return I;
    }
    for (const q of ms) {
      const t = q.btn === 'x' ? p.xtarget : p.target;
      if (
        t &&
        (t.act === q.act || t.act === q.act.replace('take', 'swap')) &&
        (q.act === 'pour' || Math.hypot(t.x - q.x, t.z - q.z) < 0.3)
      )
        return press(q.btn);
    }
    if (walk(m.x, m.z, 0.5) || (dist(m.x, m.z) < 1.15 && !clearLine(p.x, p.z, m.x, m.z))) {
      if (face(m.x, m.z)) {
        if (!p.target && p.item && m.act === 'putTable') return press('a');
        const a = tick * 0.02 + i;
        walk(m.x + Math.sin(a) * 1.1, m.z + Math.cos(a) * 1.1, 0.1);
      }
    }
    return I;
  };
}
