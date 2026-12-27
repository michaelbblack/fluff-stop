// Moonlight Lagoon, one small go at it: a bath where the fireflies are, then the next one with its fizz poured in good time.
import { LEVEL as L } from '../../level.js';
import { guestById } from '../../sim.js';

const POOL = ['left pool', 'right pool', 'tub'],
  FIZZ = { kind: 'fizz', type: 'yuzu' },
  isFizz = q => q?.kind === 'fizz' && q.type === 'yuzu',
  READ = 60 * 6; // time for the last few words
export default {
  trail({ S, m, st, wait, holder, hands, guest, lead, near, admit }) {
    const next = L.pools[S.fly],
      arrive = (who, k) => admit(S, who, { ...L.cushions[k], state: 'wait', cushion: k }).id;
    if (!m.g) {
      m.from = S.trail.steps;
      m.g = arrive(['bunny', 0, 'Mochi', null, null], 1);
    }
    if (S.trail.steps === m.from)
      return ['in', 'soak'].includes(guest().state)
        ? wait('hop', 'In you hop…')
        : lead(
            'trail',
            'pool',
            next,
            `Fireflies wait over the pool that is next. Bring Mochi there and press {a}. A bath on their trail lights a lantern.`,
          );
    // they have flown on: somebody who wants yuzu, and a finished yuzu fizz close by
    m.p ??= arrive(['duck', 0, 'Waffles', 'yuzu', null], 0);
    const g = guestById(S, m.p);
    if (!g || g.lit !== undefined)
      return (m.t = (m.t || 0) + 1) > READ
        ? null
        : wait(
            'glow',
            'Lovely. Every lantern makes the next baths worth more. So look ahead: what will the next pool need?',
          );
    const sits = ['in', 'soak'].includes(g.state),
      k = sits ? g.pool : S.fly;
    if (S.pools[k].scent !== 'yuzu') {
      if (holder(isFizz))
        return st(
          'pour',
          'pour',
          'a',
          L.pools[k],
          sits
            ? 'Waffles is waiting for yuzu. Pour it in {a}.'
            : `Pour it in the ${POOL[k]} {a}, before Waffles gets there.`,
        );
      const lies = S.tables.findIndex(isFizz),
        floor = S.floor.find(f => isFizz(f.item));
      if (lies < 0 && !floor) {
        const free = near(L.tables.filter((_, i) => !S.tables[i])) || L.tables[0];
        S.tables[L.tables.indexOf(free)] = { ...FIZZ };
        return wait('look', 'There they go, to the next pool…');
      }
      return (
        hands(isFizz) ||
        st(
          'fizz',
          lies < 0 ? 'takeFloor' : 'takeTable',
          'a',
          lies < 0 ? floor : L.tables[lies],
          `A lantern glows, and they fly on: right pool, tub, left pool. Waffles is next and wants yuzu. Pick up this fizz {a}.`,
        )
      );
    }
    if (g.state === 'follow') return st('second', 'pool', 'a', next, `Now bring Waffles to the ${POOL[S.fly]} {a}.`);
    if (['wait', 'idle'].includes(g.state))
      return st('invite2', 'invite', 'a', g, 'The bath is ready. Press {a} beside Waffles.');
    return wait('hop', 'In you hop…');
  },
};
