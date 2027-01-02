// Starfish Bay's plan: who sits where.
import { LEVEL as L } from '../../src/level.js';
import { nextAt } from '../../src/plans/tide/plan.js';
import { followersOf, guestById } from '../../src/sim.js';
/** Anybody at all: digs the nearest hollow, sits whoever is there in it, fetches whoever the sea has left. pick: which row they like */
const sand = ok => (S, p, i, add, J) => {
  if (!S.tide) return;
  const fl = followersOf(S, i),
    o = S.players[1 - i],
    bath = S.guests.filter(g => !g.soaked && ['wait', 'idle', 'follow', 'arrive'].includes(g.state)).length,
    open = L.sand.spots.filter((_, k) => S.tide.dug[k] >= 1 && S.tide.who[k] === null).length;
  L.sand.spots.forEach((q, k) => {
    const n = nextAt(S, q.r),
      at = { x: q.x, z: L.sand.rows[q.r - 1] };
    if (!n || n.in > 42 || S.tide.who[k] !== null || S.tide.sea <= at.z + 0.5 || !ok(n, q)) return;
    if (S.tide.dug[k] >= 1) {
      if (fl.some(g => !g.soaked)) add(91, J(at.x, at.z - 0.7, 'a', ['seat'], 0.35, at));
    } else if (open < bath && n.in > 7 && !(o.work?.kind === 'dig' && o.work.i === k))
      add(fl.some(g => !g.soaked) ? 80 : 58, J(at.x, at.z - 0.7, 'a', ['dig'], 0.35, at));
  });
  if (fl.length >= 2) return;
  for (const g of S.guests) {
    if (g.state === 'plot' && g.free && g.soaked && S.mats.some(m => m === null || guestById(S, m)?.wet === 0))
      add(74, J(g.x + 0.8, g.z, 'a', ['invite'], 0.35, g));
    if (open && ['wait', 'idle'].includes(g.state) && !g.soaked && fl.every(f => !f.soaked))
      add(50, J(g.x + 0.8, g.z, 'a', ['invite'], 0.3, g));
  }
};
export default {
  // elsewhere there is no sand: pools by kind is the nearest thing
  plan: () => ({ trio: 1 }),
  ordinary: () => ({ jobs: sand(() => true) }),
  // the row the starfish shows is good enough for everybody
  half: () => ({ trio: 1, jobs: sand(n => n.depth === 2) }),
};
