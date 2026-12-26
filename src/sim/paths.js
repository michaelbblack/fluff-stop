// Where anyone can stand, and how to walk there. Rebuilt for each garden.
import { LEVEL as L, hearthOf, onLevel } from '../level.js';
import { WIDE } from './bumps.js';
import { DT } from './rules.js';
/* ---------- collision + navigation (rebuilt for each garden) ---------- */
export const circles = [],
  rects = [];
export const under = (st, z, pad = 0) => st.bridges.find(b => Math.abs(z - b.z) < b.half + pad);
export const streamAt = (x, pad = 0) => L.streams.find(s => Math.abs(x - s.x) < s.half + pad);
export const onIce = x => L.water === 'ice' && !!streamAt(x);
export const inStream = (x, z, pad = 0) =>
  L.water !== 'ice' &&
  L.streams.some(s => Math.abs(x - s.x) < s.half + pad && !s.bridges.some(b => Math.abs(z - b.z) < b.half - pad * 0.6));
export const inPool = (p, x, z, pad) => {
  const a = (x - p.x) / (p.rx + pad),
    b = (z - p.z) / (p.rz + pad);
  return a * a + b * b < 1;
};
function blocked(x, z, r) {
  if (z < L.bounds.z0 + r || z > L.bounds.z1 - r) return true;
  for (const c of circles) {
    const dx = x - c[0],
      dz = z - c[1],
      q = c[2] + r;
    if (dx * dx + dz * dz < q * q) return true;
  }
  for (const c of rects) if (Math.abs(x - c[0]) < c[2] + r && Math.abs(z - c[1]) < c[3] + r) return true;
  for (const p of L.pools) if (inPool(p, x, z, r)) return true;
  return inStream(x, z, r * 0.8);
}
export const CS = 0.3,
  GX0 = -10.5,
  GZ0 = -5.1,
  GW = 71,
  GH = 36,
  solid = new Uint8Array(GW * GH);
const FILL = new Uint8Array(GW * GH);
export const cell = (x, z) =>
  Math.min(GH - 1, Math.max(0, Math.round((z - GZ0) / CS))) * GW +
  Math.min(GW - 1, Math.max(0, Math.round((x - GX0) / CS)));
onLevel(() => {
  circles.length = rects.length = 0;
  L.herbs.forEach(h => rects.push([h.x, h.z - 0.15, 0.62, 0.38]));
  L.flowers.forEach(h => rects.push([h.x, h.z + 0.1, 0.58, 0.3]));
  if (L.wood) {
    circles.push([L.wood.x, L.wood.z, 0.5]);
    for (const q of L.pools.map(hearthOf)) circles.push([q.x, q.z, 0.36]); // nobody walks through a fire
  }
  (L.belts || []).forEach(b => rects.push([(b.x0 + b.x1) / 2, b.z, Math.abs(b.x1 - b.x0) / 2 + 0.15, 0.3]));
  L.mortars.forEach(m => circles.push([m.x, m.z, 0.42]));
  L.benches.forEach(m => circles.push([m.x, m.z, 0.45]));
  L.tables.forEach(m => circles.push([m.x, m.z, 0.4]));
  for (const q of L.posts || []) circles.push([q.x, q.z, q.r]); // whatever a garden stands about for looks
  const A = L.photo.arch,
    C = L.photo.camera;
  if (L.pegs.length)
    rects.push([(L.pegs[0].x + L.pegs[3].x) / 2, L.pegs[0].z - 0.25, (L.pegs[3].x - L.pegs[0].x) / 2 + 0.65, 0.12]);
  circles.push([A.x - 1.95, A.z, 0.2], [A.x + 1.95, A.z, 0.2], [C.x, C.z, 0.3]);
  rects.push(...L.walls); // walls: the rocks behind the pools
  for (let j = 0; j < GH; j++)
    for (let i = 0; i < GW; i++) solid[j * GW + i] = blocked(GX0 + i * CS, GZ0 + j * CS, 0.24) ? 1 : 0;
  // pockets nobody can walk to count as solid, so nothing is ever sent or dropped there
  FILL.fill(0);
  const q = [openCell(cell(L.starts[0].x, L.starts[0].z))];
  FILL[q[0]] = 1;
  while (q.length) {
    const c = q.pop(),
      x = c % GW,
      z = (c / GW) | 0;
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const i = x + dx,
        j = z + dz;
      if (i < 0 || j < 0 || i >= GW || j >= GH) continue;
      const n = j * GW + i;
      if (!FILL[n] && !solid[n]) {
        FILL[n] = 1;
        q.push(n);
      }
    }
  }
  for (let i = 0; i < solid.length; i++) if (!FILL[i]) solid[i] = 1;
});
export const canLeap = (st, z, dir) => !solid[cell(st.x + dir * (st.half + 0.54), z)];
export function openCell(c) {
  if (!solid[c]) return c;
  const cx = c % GW,
    cz = (c / GW) | 0;
  for (let r = 1; r < 12; r++) {
    let best = -1,
      bd = 1e9;
    for (let dz = -r; dz <= r; dz++)
      for (let dx = -r; dx <= r; dx++) {
        const x = cx + dx,
          z = cz + dz;
        if (x < 0 || z < 0 || x >= GW || z >= GH || solid[z * GW + x]) continue;
        const d = dx * dx + dz * dz;
        if (d < bd) {
          bd = d;
          best = z * GW + x;
        }
      }
    if (best >= 0) return best;
  }
  return c;
}
// cells where somebody is sitting, working or just standing. Walkers plan their way round them, except right where they set off and where they are headed.
const crowd = new Uint8Array(GW * GH),
  marked = [];
export const still = []; // still: who is holding still this tick, {x, z, r, o}
export function markCrowd() {
  // 3: a seated guest or somebody at work, 1: somebody who would make way
  for (const c of marked) crowd[c] = 0;
  marked.length = 0;
  for (const q of still) {
    const R = q.r + 0.31,
      n = Math.ceil(R / CS),
      cx = Math.round((q.x - GX0) / CS),
      cz = Math.round((q.z - GZ0) / CS);
    for (let j = cz - n; j <= cz + n; j++)
      for (let i = cx - n; i <= cx + n; i++) {
        if (i < 0 || j < 0 || i >= GW || j >= GH || Math.hypot(GX0 + i * CS - q.x, GZ0 + j * CS - q.z) > R) continue;
        const c = j * GW + i;
        if (!crowd[c]) marked.push(c);
        crowd[c] |= q.soft ? 1 : 3;
      }
  }
}
export function clearLine(x0, z0, x1, z1, people = true) {
  const d = Math.hypot(x1 - x0, z1 - z0),
    n = Math.ceil(d / 0.15);
  for (let i = 1; i <= n; i++) {
    const c = cell(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n);
    if (solid[c] || (people && crowd[c] && (d * i) / n > 0.5 && d - (d * i) / n > 0.5)) return false;
  }
  return true;
}
const gs = new Float32Array(GW * GH),
  from = new Int32Array(GW * GH),
  fs = new Float32Array(GW * GH),
  heap = [];
export function findPath(x0, z0, x1, z1, people = true, wide = 99, mask = 1) {
  const s = openCell(cell(x0, z0)),
    e = openCell(cell(x1, z1)),
    ex = e % GW,
    ez = (e / GW) | 0;
  gs.fill(1e9);
  from.fill(-1);
  heap.length = 0;
  gs[s] = 0;
  fs[s] = 0;
  heap.push(s);
  const up = i => {
    while (i) {
      const p = (i - 1) >> 1;
      if (fs[heap[p]] <= fs[heap[i]]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const r = heap[0],
      l = heap.pop();
    if (heap.length) {
      heap[0] = l;
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= heap.length) break;
        if (c + 1 < heap.length && fs[heap[c + 1]] < fs[heap[c]]) c++;
        if (fs[heap[i]] <= fs[heap[c]]) break;
        [heap[c], heap[i]] = [heap[i], heap[c]];
        i = c;
      }
    }
    return r;
  };
  while (heap.length) {
    const c = pop();
    if (c === e) break;
    const cx = c % GW,
      cz = (c / GW) | 0;
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue;
        const x = cx + dx,
          z = cz + dz;
        if (x < 0 || z < 0 || x >= GW || z >= GH) continue;
        const n = z * GW + x;
        if (
          solid[n] ||
          Math.abs(GX0 + x * CS) > wide ||
          (people &&
            crowd[n] & mask &&
            (x - (s % GW)) ** 2 + (z - ((s / GW) | 0)) ** 2 > 3 &&
            (x - ex) ** 2 + (z - ez) ** 2 > 3)
        )
          continue;
        if (dx && dz && (solid[cz * GW + x] || solid[z * GW + cx])) continue;
        const g = gs[c] + (dx && dz ? 1.4142 : 1);
        if (g < gs[n] - 1e-4) {
          gs[n] = g;
          from[n] = c;
          fs[n] = g + Math.hypot(x - ex, z - ez);
          heap.push(n);
          up(heap.length - 1);
        }
      }
  }
  const out = [];
  let c = e;
  if (from[e] < 0 && e !== s) return people ? findPath(x0, z0, x1, z1, mask === 1, wide, 2) : [{ x: x1, z: z1 }];
  while (c !== s && c >= 0) {
    out.push({ x: GX0 + (c % GW) * CS, z: GZ0 + ((c / GW) | 0) * CS });
    c = from[c];
  }
  out.reverse();
  if (clearLine(x1, z1, x1, z1)) out.push({ x: x1, z: z1 });
  return out;
}
// People and seated guests are in the way too. Given a direction to walk in, bend it just enough to pass whoever stands there.
export function around(o, r, dx, dz, dist) {
  let best = null,
    bd = 0.75;
  for (const q of still) {
    if (q.o === o) continue;
    const ex = q.x - o.x,
      ez = q.z - o.z,
      R = r + q.r + 0.05,
      along = ex * dx + ez * dz,
      side = ex * dz - ez * dx,
      d = Math.hypot(ex, ez) - R;
    if (along <= 0 || along > dist + 0.1 || Math.abs(side) > R || d > bd) continue;
    bd = d;
    best = { ex, ez, side, R };
  }
  if (!best) return [dx, dz];
  const l = Math.hypot(best.ex, best.ez) || 1,
    nx = best.ex / l,
    nz = best.ez / l,
    k = Math.min(1, Math.max(0, (l - best.R) / 0.75)),
    way = s => {
      let tx = nz * s,
        tz = -nx * s;
      const q = 1 - k * 0.6;
      tx = dx * (1 - q) + tx * q;
      tz = dz * (1 - q) + tz * q;
      const m = Math.hypot(tx, tz) || 1;
      return [tx / m, tz / m];
    };
  const first = o.side2 && o.sideT > 0 ? o.side2 : best.side > 0 ? -1 : 1;
  for (const s of [first, -first]) {
    const w = way(s);
    if (!solid[cell(o.x + w[0] * 0.5, o.z + w[1] * 0.5)]) {
      o.side2 = s;
      o.sideT = 0.8;
      return w;
    }
  }
  return [dx, dz];
}
// steer an agent (with .path cache) towards a point; returns true when there
export function steer(o, tx, tz, spd, stop = 0.12) {
  if (solid[cell(tx, tz)]) {
    const c = openCell(cell(tx, tz));
    tx = GX0 + (c % GW) * CS;
    tz = GZ0 + ((c / GW) | 0) * CS;
    stop = Math.max(stop, 0.2);
  }
  const d = Math.hypot(tx - o.x, tz - o.z);
  if (d < stop) {
    o.speed = 0;
    o.path = null;
    return true;
  }
  // dithering in front of somebody? After two seconds of getting nowhere, walk straight on: whoever is only standing there gets nudged aside
  if ((o.wt = (o.wt || 0) + DT) > 2) {
    if (Math.hypot(o.x - o.wx, o.z - o.wz) < 0.7 && d > 0.7) {
      o.shove = 1.6;
      o.path = null;
    }
    o.wt = 0;
    o.wx = o.x;
    o.wz = o.z;
  }
  if (o.wx === undefined) {
    o.wx = o.x + 9;
    o.wz = o.z;
  }
  if (o.shove > 0) o.shove -= DT;
  const mind = !(o.shove > 0);
  let gx = tx,
    gz = tz;
  if (!clearLine(o.x, o.z, tx, tz, mind)) {
    if (!o.path || !o.path.length || Math.hypot(o.px - tx, o.pz - tz) > 0.6 || (o.pt -= DT) < 0) {
      o.path = findPath(o.x, o.z, tx, tz, mind);
      o.px = tx;
      o.pz = tz;
      o.pt = 0.8;
    }
    while (
      o.path.length > 1 &&
      (Math.hypot(o.path[0].x - o.x, o.path[0].z - o.z) < 0.25 || clearLine(o.x, o.z, o.path[1].x, o.path[1].z, mind))
    )
      o.path.shift();
    if (o.path.length) {
      gx = o.path[0].x;
      gz = o.path[0].z;
    }
  } else o.path = null;
  const ex = gx - o.x,
    ez = gz - o.z,
    e = Math.hypot(ex, ez) || 1,
    step = Math.min(e, spd * DT);
  if (o.sideT > 0) o.sideT -= DT;
  let ux = ex / e,
    uz = ez / e;
  if (mind && Math.hypot(tx - o.x, tz - o.z) > 0.9) [ux, uz] = around(o, WIDE[o.species], ux, uz, e);
  if (solid[cell(o.x + ux * step, o.z + uz * step)]) {
    ux = ex / e;
    uz = ez / e;
  }
  o.x += ux * step;
  o.z += uz * step;
  o.speed = step / DT;
  turn(o, Math.atan2(ux, uz), 10);
  return false;
}
export function turn(o, h, k) {
  let d = (h - o.heading) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  o.heading += d * Math.min(1, k * DT);
}
