import { inviting } from '../../src/plans/postcards/plan.js';
import { KINDS, act, guestAt } from './common.mjs';
const slow = { capybara: 8, panda: 6, sheep: 3, duck: 1, bunny: 0 };
/** How many more of this animal there are, done or on the way, than of the one there are fewest of. */
const need = (S, sp) => {
  const n = s =>
    S.served.filter(q => q.species === s).length +
    S.guests.filter(
      g => g.species === s && !g.aboard && (g.soaked || !['wait', 'arrive', 'idle'].includes(g.state) || g.log.invite),
    ).length;
  return n(sp) - Math.min(...KINDS.map(n));
};
export default {
  // whoever comes near the tram invites whoever sits nearest
  ordinary: () => ({ jobs: (S, p, i, add, J) => inviting(S, p, i, add, J) }),
  plan: () => ({
    trio: 1,
    job(S, p, i, v, j) {
      const g = act(j) === 'invite' && guestAt(S, j);
      if (!g || g.soaked) return v;
      const d = need(S, g.species);
      if (d <= 0) return v + 22 + slow[g.species];
      return d <= 1 && !S.guests.some(q => q.state === 'wait' && need(S, q.species) <= 0) ? v - 20 : null;
    },
  }),
  // at home: a small liking for whoever is missing
  half: () => ({
    trio: 1,
    job(S, p, i, v, j) {
      const g = act(j) === 'invite' && guestAt(S, j);
      return g && !g.soaked && need(S, g.species) <= 0 ? v + 12 : v;
    },
  }),
};
