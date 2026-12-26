// Snowdrop Ridge, one small go at it: Mochi's bath is done and two rings are up. Pet for the third, wait for the fifth, then a tap.
import { LEVEL as L } from '../../level.js';
import { guestById } from '../../sim.js';
import { FULL, ringsOf } from './plan.js';

const POOL = 0,
  WORDS = ['none', 'one', 'two', 'three', 'four', 'five'];
export default {
  rings({ S, m, seat, st, wait, hands }) {
    const P = L.pools[POOL];
    let g = guestById(S, m.g);
    if (m.set && g?.state !== 'ready') {
      if (ringsOf(g) >= FULL) return null;
      m.set = false; // out too early: another go
      if (g) g.state = 'leave';
      return wait('again', 'Out already? The best rings were still to come. Let’s try that once more.');
    }
    if (!m.set) {
      m.set = true;
      S.pools[POOL].seats.fill(null);
      S.pools[POOL].warm = 1;
      const q = P.seats[1];
      g = seat(S.pools[POOL].seats, 1, {
        x: q.x,
        z: q.z,
        state: 'ready',
        pool: POOL,
        spot: 1,
        soaked: true,
        wet: 1,
        sink: 1,
        soakP: 1,
        steam: 2.5,
      });
    }
    const n = ringsOf(g);
    if (n >= FULL) return st('out', 'pool', 'a', P, 'All five rings, and a snow crystal. Tap {a} and Mochi comes out.');
    if (!g.ringPet)
      return (
        hands(() => false) ||
        st(
          'pet',
          'pet',
          'x',
          g,
          'Mochi’s bath is done, but it is lovely in there: rings of steam rise. Hold {x} to pet Mochi for the next ring. It works once for each guest.',
        )
      );
    return wait(
      'rise',
      `${WORDS[n][0].toUpperCase()}${WORDS[n].slice(1)} rings so far. In warm water one more comes every 5 seconds, and the fifth is worth the most. Let Mochi be.`,
    );
  },
};
