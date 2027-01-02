// What the finished ribbons are worth: lanterns lit, stars where two colours cross, and pairs asleep under the right star.
import { snap } from '../common.js';
import { crossing, len, touching } from './lines.js';
/** What the sky is worth is counted in small numbers, for the planners; the score shows it UNIT times as much. */
export const UNIT = 6;
export const PTS = { lantern: 10, star: 20, pair: 60, early: 10 }, // early: for every ten seconds left when the bell rings,
  EARLY = { pairs: 4, most: 60 }, // but only over a garden that is mostly asleep, and never so much that a mend is not worth more
  ROOM = 0.8, // a star needs this much clear sky around it
  RUG = 1.3, // how far from the middle of a rug its star may be
  FIRST = 1.8; // the first pair of the night drops off a little more easily
export const emptySky = () => ({ stars: [], buds: [], lit: [], asleep: [], pts: 0 });
const matches = (rug, a, b) => (rug.c1 === a && rug.c2 === b) || (rug.c1 === b && rug.c2 === a);
/** Adds one more ribbon {id, color, path, reach} to a sky, giving a new sky. Stars already open are never pushed out by a newcomer. */
export function addRibbon(posts, rugs, sky, before, r) {
  const stars = sky.stars.slice(),
    buds = sky.buds.slice(),
    lit = sky.lit.slice(),
    asleep = sky.asleep.slice();
  for (const id of touching(posts, r.path)) if (!lit.includes(id)) lit.push(id);
  for (const o of before) {
    if (o.color === r.color) continue;
    for (let i = 1; i < r.path.length; i++)
      for (let j = 1; j < o.path.length; j++) {
        const at = crossing(r.path[i - 1], r.path[i], o.path[j - 1], o.path[j]);
        if (!at) continue;
        at.x = snap(at.x);
        at.z = snap(at.z);
        // no room: a closed bud that leans towards whatever is in its way
        const by = posts.find(q => len(q, at) < ROOM) || stars.find(q => len(q, at) < ROOM);
        if (by) {
          buds.push({ x: at.x, z: at.z, c1: o.color, c2: r.color, r1: o.id, r2: r.id, by: { x: by.x, z: by.z } });
          continue;
        }
        let near = (asleep.length ? RUG : FIRST) + Math.max(o.reach || 0, r.reach || 0),
          k = -1;
        rugs.forEach((q, i) => {
          if (!matches(q, o.color, r.color) || len(q, at) > near) return;
          near = len(q, at);
          k = i;
        });
        stars.push({ x: at.x, z: at.z, c1: o.color, c2: r.color, r1: o.id, r2: r.id, pair: k });
        if (k >= 0 && !asleep.includes(k)) asleep.push(k);
      }
  }
  return {
    stars,
    buds,
    lit,
    asleep,
    pts: lit.length * PTS.lantern + stars.length * PTS.star + asleep.length * PTS.pair,
  };
}
/** The whole sky. list is in the order the ribbons were finished. */
export function skyOf(posts, rugs, list) {
  let s = emptySky();
  list.forEach((r, i) => (s = addRibbon(posts, rugs, s, list.slice(0, i), r)));
  return s;
}
