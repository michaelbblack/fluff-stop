// Starfish Bay, one small go at it: the starfish stands on the second row, Mochi likes wet toes, and the sea waits for both of you.
import { LEVEL as L } from '../../level.js';
import { guestById } from '../../sim.js';
import { LOW, rowZ } from './plan.js';

const ROW = 2,
  NEVER = 1e8;
export default {
  tide({ S, m, st, wait, lead, near, hands, admit }) {
    const T = S.tide,
      cushion = L.cushions[2];
    if (!m.set) {
      m.set = true;
      T.tops = [ROW];
      T.high = [NEVER];
      T.sea = LOW;
      T.dug.fill(0);
      T.who.fill(null);
    }
    let g = guestById(S, m.g);
    if (!g || g.state === 'leave' || g.state === 'gone') {
      S.guests.length = 0;
      S.cushions?.fill?.(null);
      const q = { x: cushion.x, z: cushion.z, state: 'wait', cushion: 2 };
      g = admit(S, ['bunny', 0, 'Mochi', null, null], q);
      m.g = g.id;
    }
    const spots = L.sand.spots.map((q, i) => ({ ...q, i, z: rowZ(q.r) })),
      mine = spots.filter(q => q.r === ROW);
    if (g.state === 'plot') {
      if (g.soaked) {
        if (g.right) return null;
        // another row: lovely too, and then once more
        g.state = 'leave';
        m.set = false;
        return wait('again', 'A lovely wave, but Mochi wanted only wet toes. Let’s try the row beside the starfish.');
      }
      if (T.high[0] === NEVER) T.high = [S.time + 9];
      return wait(
        'wave',
        g.bath
          ? 'There it is! Nobody has to hold them: the sea does the washing.'
          : 'Now look out to sea. The water comes up to the starfish and no further.',
      );
    }
    if (g.soaked || !['wait', 'idle', 'arrive', 'follow', 'toPlot'].includes(g.state)) {
      // the warm pool, or a towel already: nice as well, but there is the sea
      for (const q of S.pools) q.seats.fill(null);
      S.mats.fill(null);
      S.photo.spots.fill(null);
      g.state = 'leave';
      m.set = false;
      return wait('again', 'That is a nice place too, but the sea is what this beach is for. Here comes Mochi again.');
    }
    // led away again before the water came: the sea waits once more
    if (T.high[0] !== NEVER && T.sea >= LOW) T.high = [NEVER];
    if (g.state === 'toPlot') return wait('move', 'On the way…');
    if (T.sea < LOW) return wait('out', 'The sea goes out again in a moment.');
    const open = mine.filter(q => T.dug[q.i] >= 1 && T.who[q.i] === null);
    if (!open.length)
      return (
        hands(() => false) ||
        st(
          'dig',
          'dig',
          'a',
          near(mine.filter(q => T.who[q.i] === null)),
          'The starfish shows how far the next wave comes. Mochi likes only wet toes, so the row right there is best. Hold {a} to dig a hollow.',
        )
      );
    return lead(
      'seat',
      'seat',
      near(open),
      'Bring Mochi to the hollow and press {a}. One row further down it would be tummy deep: sheep and red pandas like that. Ducks and capybaras want to be chin deep.',
    );
  },
};
