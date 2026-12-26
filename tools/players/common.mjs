// What the plan players share. A player is what somebody does who has a plan in mind, as a rule for the job list in src/bot.js:
//   { trio, job(S, p, i, v, j) → a new value or null, jobs(S, p, i, add, J, at) }
import { LEVEL as L } from '../../src/level.js';
import { guestById } from '../../src/sim.js';
export const act = j => j.acts?.[0],
  shutter = j => act(j) === 'shutter',
  poolOf = j => (act(j) === 'pool' ? L.pools.findIndex(q => q.x === j.fx && q.z === j.fz) : -1),
  guestAt = (S, j) => S.guests.find(g => g.x === j.fx && g.z === j.fz),
  readyIn = (S, k) => S.pools[k].seats.map(id => guestById(S, id)).filter(g => g?.state === 'ready'),
  leading = (S, i) => S.guests.some(g => g.state === 'follow' && g.leader === i && !g.soaked),
  full = S => !S.photo.spots.includes(null);
export const KINDS = ['bunny', 'duck', 'sheep', 'capybara', 'panda'];
