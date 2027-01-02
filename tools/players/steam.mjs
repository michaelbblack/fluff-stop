// Hotel Waterlily's plan: who goes under whom.
import { LEVEL as L } from '../../src/level.js';
import { over } from '../../src/plans/steam/plan.js';
import { guestById } from '../../src/sim.js';
const someone = (S, k) => [k, k + 3].some(m => guestById(S, S.mats[m])?.wet > 0);
export default {
  plan: () => ({ trio: 1 }),
  // at home: somebody on the sofa, then pour, and never mind who
  half: () => ({
    trio: 1,
    job(S, p, i, v, j) {
      if (j.acts?.[0] === 'mat') return over(L.mats.findIndex(q => q.x === j.fx && q.z === j.fz)) < 0 ? v - 40 : v;
      if (j.acts?.[0] !== 'pour') return v;
      const k = L.pools.findIndex(q => q.x === j.fx && q.z === j.fz);
      return someone(S, k) ? v : v - 25;
    },
  }),
};
