import { LEVEL as L } from '../../src/level.js';
import { poolOf, readyIn } from './common.mjs';
const stay = (secs, some) => () => ({
  trio: 1,
  job(S, p, i, v, j) {
    const k = poolOf(j);
    if (k < 0 || S.time >= 218) return v;
    const up = readyIn(S, k);
    return up.length && up[some ? 'some' : 'every'](g => S.time - g.log.ready < secs) ? null : v;
  },
});
export default {
  // in another garden: leave them in for as long as five rings would take
  plan: stay(30),
  /** Anybody at all pets a guest in the water when there is nothing better to do: the button says so. */
  ordinary: () => ({
    jobs(S, p, i, add, J) {
      if (p.item) return;
      for (const g of S.guests)
        if (g.state === 'ready' && !g.ringPet) {
          const D = L.pools[g.pool].door;
          add(24, J(g.x + (D.x - g.x) * 0.3, D.z, 'x', ['pet'], 0.35, g));
        }
    },
  }),
  // at home: three rings will do
  half: stay(15, true),
};
