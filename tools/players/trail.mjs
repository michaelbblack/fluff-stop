import { guestById, poolAccepts } from '../../src/sim.js';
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
  // at home, following loosely: the fireflies' pool if somebody can get in there now, or else any other rather than wait
  half: () => ({
    trio: 1,
    job(S, p, i, v, j) {
      const k = poolOf(j);
      if (k < 0) return v;
      const mine = S.guests.filter(g => g.state === 'follow' && g.leader === i && !g.soaked);
      if (!mine.length) return v + (k === S.fly ? 15 : 0);
      if (k === S.fly || S.pools[k].seats.some(id => guestById(S, id)?.soaked === false)) return v + 20;
      return mine.some(g => poolAccepts(S, S.fly, g)) ? null : v;
    },
  }),
};
