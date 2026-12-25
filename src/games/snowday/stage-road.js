// Lantern posts, in pairs along the way from a gate to the pond. Each pair is out while snow lies between them and lights up
// when its stretch is green, so the path can be seen before it is there.
import * as THREE from 'three';
import { TERRACE, snowAt } from './snow.js';
import { lantern } from './stage-figures.js';
import { POOL } from './stage-marks.js';
import { crowd } from './stage-stuff.js';

const MOST = 20, // too thin to throw a shadow worth drawing them twice for
  WIDE = 0.68; // from the middle of the path to a post
const green = (S, x, z) => snowAt(S, x, z) < 0.45,
  clear = (S, a, b) => {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.12);
    for (let i = 0; i <= n; i++)
      if (!green(S, a.x + ((b.x - a.x) * i) / (n || 1), a.z + ((b.z - a.z) * i) / (n || 1))) return false;
    return true;
  };
/** The way there as somebody would walk it: straight on wherever the ground is green. */
function straight(S, way) {
  const out = [way[0]];
  for (let i = 0; i < way.length - 1;) {
    let j = way.length - 1;
    while (j > i + 1 && !clear(S, way[i], way[j])) j--;
    out.push(way[(i = j)]);
  }
  return out;
}
/** Pairs of posts at even steps along a line. */
function posts(line) {
  const len = line.slice(1).map((q, i) => Math.hypot(q.x - line[i].x, q.z - line[i].z)),
    all = len.reduce((a, b) => a + b, 0),
    n = Math.max(3, Math.min(5, Math.round(all / 1.5))),
    out = [];
  for (let k = 0; k < n; k++) {
    let d = ((k + 0.5) / n) * all,
      i = 0;
    while (i < len.length - 1 && d > len[i]) d -= len[i++];
    const a = line[i],
      dx = (line[i + 1].x - a.x) / (len[i] || 1),
      dz = (line[i + 1].z - a.z) / (len[i] || 1),
      cx = a.x + dx * d,
      cz = a.z + dz * d;
    for (const s of [-1, 1]) {
      const x = cx - dz * WIDE * s,
        z = cz + dx * WIDE * s;
      if (Math.abs(z) > 4.9 || Math.hypot(x / TERRACE.rx, z / TERRACE.rz) < 0.98) continue;
      out.push({ x, z, cx, cz, turn: x > cx + 0.05 ? Math.PI : 0, wait: 0.12 + out.length * 0.07, s: 0, v: 0, lit: 0 });
    }
  }
  return out;
}
/** ping(post, k) is called when a pair lights up while the path as a whole is not there yet. */
export function createRoads(scene, mat, ping) {
  const all = crowd(scene, lantern(), mat, MOST, false),
    rows = [[], []],
    next = [null, null], // where the posts go once the old ones have sunk
    seen = [null, null],
    m = new THREE.Matrix4(),
    p = new THREE.Vector3(),
    q = new THREE.Quaternion(),
    s = new THREE.Vector3(),
    e = new THREE.Euler();
  const lineOf = (S, R) => {
    if (!R.open || R.way.length < 2) return [8.7, 5].map(x => ({ x: x * R.side, z: 0 }));
    const w = R.way.filter(c => Math.hypot(c.x / TERRACE.rx, c.z / TERRACE.rz) > 1);
    return straight(S, w.length > 1 ? w : R.way);
  };
  /** Do the posts that stand there still mark a way through? */
  const holds = (S, row) => row.every((o, i) => green(S, o.cx, o.cz) && (!i || clear(S, row[i - 1], o)));
  const fit = (S, n) => {
    const R = S.roads[n],
      row = rows[n].map(o => ({ x: o.cx, z: o.cz, cx: o.cx, cz: o.cz }));
    seen[n] = R.way;
    if (!rows[n].length) rows[n] = posts(lineOf(S, R));
    else if (R.open && !holds(S, row)) next[n] = posts(lineOf(S, R));
    else next[n] = null;
  };
  let T = 0;
  return {
    clear() {
      for (const n of [0, 1]) {
        rows[n] = [];
        next[n] = seen[n] = null;
      }
    },
    /** The posts on this side, for the notes that go with them. */
    line(S, side) {
      const n = side < 0 ? 0 : 1;
      fit(S, n);
      return (next[n] || rows[n]).filter((_, k) => k % 2 === 0);
    },
    update(dt, S, marks, night, end) {
      T += dt;
      dt = Math.min(dt, 0.033);
      S.roads.forEach((R, n) => {
        if ((R.ever || R.hope) && (!rows[n].length || (R.open && R.way !== seen[n]))) fit(S, n);
        if (next[n] && rows[n].every(o => o.s < 0.02)) {
          rows[n] = next[n];
          next[n] = null;
        }
        rows[n].forEach((o, k) => {
          if ((o.wait -= dt) > 0) return;
          const lit = green(S, o.cx, o.cz);
          let to = next[n] || (end && !(lit && R.open)) ? 0 : 1;
          for (const b of S.balls) if (!end && Math.hypot(b.x - o.x, b.z - o.z) < b.r + 0.35) to = 0; // out of the way of a ball
          o.v += ((to - o.s) * 190 - o.v * 17) * dt;
          o.s = Math.max(0, o.s + o.v * dt);
          if (lit && !o.was && k % 2 === 0 && !R.open && o.s > 0.5) ping(o, k / 2);
          if (o.s > 0.5) o.was = lit;
          o.lit += ((lit ? 1 : 0) - o.lit) * Math.min(1, dt * 7);
          if (o.s < 0.02) return;
          e.set(0, o.turn, 0.05 * Math.sin(T * 1.3 + o.x));
          all.add(m.compose(p.set(o.x, 0, o.z), q.setFromEuler(e), s.setScalar(o.s)), 0, 0, 0.1 * o.lit, o.lit);
          marks.add(POOL, o.x + (o.turn ? -0.2 : 0.2), 0.24, o.z, 0.9, o.s * o.lit * (0.18 + 0.45 * night));
        });
      });
      all.done();
    },
    dispose: () => all.dispose(),
  };
}
