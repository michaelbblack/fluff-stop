// The sleepyheads: they come in pairs, sit down on their own rug and drop off under the right star.
import { DT, ev } from '../common.js';
import { len } from './lines.js';
import { steer } from './steer.js';
const SEAT = 0.36;
/** A pair comes along. now: they are there already. */
export function arrive(S, rug, now = false) {
  const c = S.cast[rug.id],
    side = Math.sign(rug.x) || 1;
  rug.guests = [0, 1].map(k => {
    const s = k ? 1 : -1,
      seat = { x: rug.x + s * SEAT + rug.lean, z: rug.z + 0.05 };
    S.guests.push({
      id: ++S.ids,
      species: c[k * 3],
      variant: c[k * 3 + 1],
      name: c[k * 3 + 2],
      x: now ? seat.x : side * (9.3 + k * 0.8),
      z: now ? seat.z : Math.max(-4.4, Math.min(4.6, rug.z + 1.6)),
      y: 0,
      heading: now ? -s * 0.25 : 0,
      speed: 0,
      state: 'idle',
      pose: null,
      tilt: 0,
      size: 0.92,
      wet: 0,
      fluff: 0.6,
      hearts: 2,
      happy: 0.7,
      petT: 0,
      asleep: false,
      rug: rug.id,
      side: s,
      seat,
      sat: now,
    });
    return S.ids;
  });
  rug.here = now;
  if (!now) ev(S, 'pairComes', { x: side * 9, z: rug.z }, { rug: rug.id });
}
export function stepGuests(S) {
  for (const g of S.guests) {
    const rug = S.rugs[g.rug];
    if (!g.sat) {
      const d = len(g, g.seat),
        v = 2.1 * Math.min(1, 0.35 + d);
      if (d < 0.06) {
        Object.assign(g, { sat: true, speed: 0, x: g.seat.x, z: g.seat.z });
        if (rug.guests.every(id => S.guests.find(o => o.id === id).sat)) rug.here = true;
      } else {
        // the last steps lead onto their own rug, round the outside of everything else
        const u = steer(S, g, g.seat, -0.1);
        g.x += u.x * v * DT;
        g.z += u.z * v * DT;
        g.heading = Math.atan2(u.x, u.z);
        g.speed = v;
      }
      continue;
    }
    const sleep = rug.asleep && rug.here;
    if (sleep !== g.asleep) g.asleep = sleep;
    if (g.petT > 0) g.petT -= DT;
    g.pose = sleep ? 'doze' : null;
    // asleep they lean on one another
    g.tilt += ((sleep ? g.side * 0.13 : 0) - g.tilt) * Math.min(1, DT * 2.5);
    // a star in the wrong colors: both of them look up and shake their heads
    const no = !sleep && rug.missT > 0 && rug.missT < 2.6;
    // their own star, but too far off: both of them look up at that
    const up = !sleep && rug.closeT > 0.4 && rug.closeT < 2.9,
      to = up ? Math.max(-1.25, Math.min(1.25, Math.atan2(rug.close.x - g.x, rug.close.z - g.z))) : 0;
    g.heading +=
      ((up ? to : -g.side * (sleep ? 0.55 : 0.25)) + (no ? 0.75 * Math.sin(rug.missT * 9.5) : 0) - g.heading) *
      Math.min(1, DT * (no ? 14 : up ? 7 : 3));
    g.happy += ((sleep ? 1 : 0.7) - g.happy) * Math.min(1, DT * 2);
  }
}
