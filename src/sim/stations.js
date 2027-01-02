// Kettles, dryers, pools, belts and the tram: what carries on by itself.
import { LEVEL as L, has } from '../level.js';
import { ev } from './events.js';
import { DT, RULES, timeOf } from './rules.js';
import { empty } from './state.js';
import { snapTo } from './tick.js';
/* ---------- things that carry on by themselves, and what happens when nobody comes back for them ---------- */
// every place an item can be, with a way to swap it for another
function eachItem(S, f) {
  for (const p of S.players) if (p.item) f(p.item, v => (p.item = v), p);
  S.tables.forEach((t, i) => t && f(t, v => (S.tables[i] = v), L.tables[i]));
  for (const q of S.floor) f(q.item, v => (q.item = v), q);
  S.belts.forEach((B, i) => {
    for (const q of B) f(q.item, v => (q.item = v), { x: q.x, z: L.belts[i].z });
  });
}
export function stepStations(S) {
  if (has('kettle'))
    S.mortars.forEach((m, i) => {
      const q = L.mortars[i];
      if (!m.item) return;
      if (!m.done) {
        m.p += (DT * m.k) / timeOf('brew');
        if (m.p >= 1) {
          m.p = 1;
          m.done = true;
          ev(S, 'whistle', q, { i });
        }
      } else if ((m.late += DT) > RULES.boil) {
        S.mortars[i] = { ...empty(), foam: 1, pot: m.pot };
        S.late.kettle++;
        ev(S, 'boilOver', q, { i });
      }
    });
  if (has('wilt')) {
    S.benches.forEach(m => {
      if (m.done) m.late += DT;
    });
    eachItem(S, (it, set, at) => {
      if (it.kind !== 'crown' || it.wilt) return;
      it.age = (it.age || 0) + DT;
      if (it.age > RULES.wilt) {
        set({ ...it, wilt: true });
        S.late.wilt++;
        ev(S, 'wilt', at);
      }
    });
  }
  if (has('stove'))
    S.pools.forEach((P, i) => {
      const was = P.warm;
      P.warm = Math.max(0, was - DT / (timeOf('cool') * (P.embers || 1)));
      if (P.warm === 0 && was > 0) {
        S.late.stove++;
        ev(S, 'cool', L.pools[i], { i });
      }
    });
  S.belts.forEach((B, i) => {
    const b = L.belts[i],
      d = Math.sign(b.x1 - b.x0);
    B.sort((a, c) => (c.x - a.x) * d);
    B.forEach((q, k) => {
      const lim = k ? B[k - 1].x - d * 0.55 : b.x1;
      const nx = q.x + d * timeOf('belt') * DT;
      if ((nx - lim) * d < 0) q.x = snapTo(nx);
      else if (!k && !q.there) {
        q.x = b.x1;
        q.there = true;
        ev(S, 'beltEnd', { x: b.x1, z: b.z });
      }
    });
  });
}
// the tram: a bell, the gates come down, and it waits at the edge of the square until the track is clear
const onTrack = (x, pad = 0.2) => Math.abs(x - L.streams[0].x) < L.streams[0].half + pad;
export function stepTram(S) {
  const T = S.tram,
    R = L.tram;
  T.t -= DT;
  T.shut = T.phase === 'shut' || (T.phase === 'bell' && T.t < 0.9);
  if (T.t > 0) return;
  if (T.phase === 'open') {
    if (S.dayLength - S.time < 9) return;
    T.phase = 'bell';
    T.t = R.bell;
    ev(S, 'bell', { x: L.streams[0].x, z: 0 });
  } else if (T.phase === 'bell') {
    if ([...S.players, ...S.guests].some(o => onTrack(o.x))) return;
    T.phase = 'shut';
    T.t = R.pass;
    ev(S, 'tram', { x: L.streams[0].x, z: 0 });
  } else {
    T.phase = 'open';
    T.t = R.every - R.bell - R.pass;
    T.n++;
    ev(S, 'gates', { x: L.streams[0].x, z: 0 });
  }
}
export function keepOff(o) {
  if (onTrack(o.gx) || !onTrack(o.x) || o.leap) return;
  const s = L.streams[0];
  o.x = s.x + Math.sign(o.gx - s.x) * (s.half + 0.22);
  if (o.vx !== undefined) o.vx = 0;
  else o.speed = 0;
}
