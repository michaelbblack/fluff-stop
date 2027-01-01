// Announcing what happened, for sound, sparkle and the tallies.
import { planHere } from '../plans/index.js';

// A gift at work: said out loud, and counted for the end of the day. n = times, sec = seconds saved, pts = points, hearts; hips, rides and spares for Kiko.
export const gave = (S, p, at, o = {}) => {
  const G = (p.gift ||= { n: 0, sec: 0, pts: 0, hearts: 0 });
  G.n++;
  for (const k of ['sec', 'pts', 'hearts']) G[k] += o[k] || 0;
  for (const k of ['hips', 'rides', 'spares']) if (o[k]) G[k] = (G[k] || 0) + 1;
  ev(S, 'gift', at, { p: p.i, trait: p.trait, ...o });
};
export const ev = (S, type, o, x) => {
  const e = { type, x: o?.x ?? 0, z: o?.z ?? 0, ...x };
  S.events.push(e);
  planHere().on?.(S, e); // the garden's own rules hear about it at once
};
export const guestById = (S, id) => (id == null ? null : S.guests.find(g => g.id === id) || null);
