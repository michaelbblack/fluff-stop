// Finding the way on foot, for helpers and guests: straight there, stepping round posts, stands and benches.
import { LEVEL as L } from '../../level.js';
import { len } from './lines.js';
const R = { posts: 0.5, stands: 0.66, rugs: 0.98 };
/** A direction to walk in, {x, z}, from a towards b. */
export function steer(S, a, b, room = 0) {
  const d = len(a, b) || 1,
    ux = (b.x - a.x) / d,
    uz = (b.z - a.z) / d;
  let best = null,
    near = 1.5;
  for (const k in R)
    for (const q of S[k]) {
      const r = R[k] + room;
      if (len(q, b) < r) continue; // that is where we are going
      const dx = q.x - a.x,
        dz = q.z - a.z,
        on = dx * ux + dz * uz,
        off = dx * uz - dz * ux;
      if (on <= 0 || on > d || on - r * 0.5 >= near || Math.abs(off) >= r) continue;
      near = on - r * 0.5;
      best = { q, r, off };
    }
  if (!best) return { x: ux, z: uz };
  const s = best.off > 0 ? -1 : 1;
  const spot = k => ({ x: best.q.x + uz * k * (best.r + 0.12), z: best.q.z - ux * k * (best.r + 0.12) });
  let to = spot(s);
  if (to.z < L.bounds.z0 + 0.3 || to.z > L.bounds.z1 - 0.3 || Math.abs(to.x) > L.bounds.x1 - 0.3) to = spot(-s);
  const l = len(a, to) || 1;
  return { x: (to.x - a.x) / l, z: (to.z - a.z) / l };
}
