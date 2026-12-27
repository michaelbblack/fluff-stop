import { LEVEL as L } from '../../src/level.js';
import { HOOKS, legs } from '../../src/plans/garland/plan.js';
import { act, shutter } from './common.mjs';
/** Weaving and hanging, worth v to this player: between other things, or before anything else. */
const dress = v => (S, p, i, add, J, at) => {
  const G = S.garland,
    it = p.item;
  if (G.open) return;
  if (it?.kind === 'crown' && G.n < HOOKS) for (const q of legs()) add(120, { ...at(q), acts: ['hang'] });
  if (it) return;
  S.benches.forEach((m, k) => m.done && add(v + 10, { ...at(L.benches[k], -0.85), acts: ['takeBench'] }));
  const out =
    G.n +
    S.benches.filter(m => m.item).length +
    S.players.filter(q => ['flower', 'crown'].includes(q.item?.kind)).length;
  if (out < HOOKS && S.time < 126 && S.benches.some(m => !m.item))
    add(v, { ...at(L.flowers[Math.floor(out / 3) % 3], -0.85), acts: ['takeFlower'] });
};
export default {
  // in another garden: get everything ready first, and open late
  plan: () => ({ trio: 1, job: (S, p, i, v, j) => (shutter(j) && !S.photos.length && S.time < 75 ? null : v) }),
  // at home: garlands when there is a moment, and the fair opens after the first full row
  half: () => ({
    trio: 1,
    job: (S, p, i, v, j) => (act(j) === 'shutter' && S.garland.n < 3 && S.time < 140 ? null : v),
    jobs: dress(50),
  }),
  // anybody at all hangs a garland when there is nothing better to do
  ordinary: () => ({ jobs: dress(40) }),
};
