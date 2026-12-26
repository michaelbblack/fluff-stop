import { guestById } from '../../src/sim.js';
import { leading, poolOf } from './common.mjs';
const ROUND = [1, 2, 0], // right pool, tub, left pool
  days = new WeakMap();
/** Which pool is next in the round, worked out from who has hopped in so far. -1 before the first. */
function next(S) {
  const D = days.get(S) || { seen: new Set(), at: -1 };
  days.set(S, D);
  for (const g of S.guests)
    if (g.state === 'in' && !D.seen.has(g.id)) {
      D.seen.add(g.id);
      const friend = S.pools[g.pool].seats.some(id => id !== null && id !== g.id && !guestById(S, id)?.soaked);
      if (!friend) D.at = ROUND[(ROUND.indexOf(g.pool) + 1) % 3];
    }
  return D.at;
}
export default {
  // pools in turn; joining a friend is fine
  plan: () => ({
    trio: 1,
    job(S, p, i, v, j) {
      const k = poolOf(j),
        n = next(S);
      if (k < 0) return v;
      if (!leading(S, i)) return v + (k === n ? 15 : 0);
      const P = S.pools[k],
        friend =
          P.seats.includes(null) &&
          P.seats.some(id => {
            const g = guestById(S, id);
            return g && !g.soaked;
          });
      return k === n || n < 0 || friend ? v + 20 : null;
    },
  }),
  half: () => ({ trio: 1, job: (S, p, i, v, j) => (poolOf(j) >= 0 && poolOf(j) === next(S) ? v + 15 : v) }),
};
