// Friends: three guests in matching scarves who came together and would like to be in one picture. Each of them has a visit like
// anybody else's, but what the best of them earned counts once more when all of them are in the same picture.
// A garden has them when its level says so: friends: { at, ... } (SETTINGS below).
import { LEVEL as L } from '../level.js';
import { planHere } from '../plans/index.js';
import { guestById } from './events.js';
import { SPECIES } from './numbers.js';

export const SIZE = 3;
const SETTINGS = {
  at: [4, 9], // where on the guest list the first of the three stands, counted from 0
  from: 45, // seconds: nobody comes as a group before that
  until: 150, // or after that, for it could not be finished: then the same guests come one by one
  slack: 2, // how many guests more than usual the garden may hold for a moment when they arrive
  skip: 2, // how many others may go first while there is no room for three
};
const NEARLY = 15, // seconds: the camera only asks about somebody who is this close to the arch
  HELD = 45; // and nobody's place is kept for longer than this
const LAST_CALL = 8; // seconds before closing when any picture is a good one
/** The settings of this garden, or null where nobody comes in a group. */
export const friendsHere = () => (L.friends ? { ...SETTINGS, ...L.friends } : null);
/** What the book calls the group a guest at place k belongs to, or null. */
export const groupAt = k => friendsHere()?.at.findIndex(a => k >= a && k < a + SIZE) ?? -1;

/** The guest list with the friends in it: they agree on a scent, are of different kinds, and only one of them wants a crown. */
export function friendly(book) {
  const F = friendsHere();
  if (!F) return book;
  const out = book.map(g => [...g]);
  for (const a of F.at) {
    if (a + SIZE > out.length) continue;
    for (let k = a + 1; k < a + SIZE; k++) {
      const kinds = out.slice(a, k).map(g => g[0]);
      if (!kinds.includes(out[k][0])) continue;
      const q = out.findIndex(
        (g, i) => i >= a + SIZE && !kinds.includes(g[0]) && !F.at.some(b => i >= b && i < b + SIZE),
      );
      if (q > 0) [out[k][0], out[k][1], out[q][0], out[q][1]] = [out[q][0], out[q][1], out[k][0], out[k][1]];
    }
    const three = out.slice(a, a + SIZE),
      scent = three.find(g => g[3])?.[3] ?? null;
    let crowns = 0;
    for (const g of three) {
      g[3] = scent;
      if (g[4] && crowns++) g[4] = null;
    }
  }
  return out;
}
const gone = g => g.state === 'wave' || g.state === 'leave' || g.state === 'gone';
/** The friends of a group who are in the garden, or null when they have been in different pictures. */
export const together = (S, id) => {
  const q = id && S.friends[id];
  return !q || q.split || q.done ? null : S.guests.filter(g => g.friends === id && !gone(g));
};
/** One of a group that can still have its picture. */
export const isFriend = (S, g) => !!g?.friends && (together(S, g.friends)?.length || 0) > 1;
const groups = S =>
    S.friends
      ? Object.keys(S.friends)
          .map(Number)
          .map(id => together(S, id))
          .filter(q => q?.length > 1)
      : [],
  at = g => g.state === 'spot' || g.state === 'toSpot',
  free = S => S.photo.spots.filter(q => q === null).length,
  closing = S => S.dayLength - S.time < LAST_CALL;

/** Whom the friends under the arch are waiting for, while there is a place for each of them, all can come before closing, and nobody
 *  has been posing for too long: a partner who has put the pad down must not keep the arch to themselves. The last to come first. */
export function awaited(S) {
  for (const all of groups(S)) {
    if (!all.some(at)) continue;
    const out = all.filter(g => g.state !== 'spot').sort((a, b) => eta(S, b) - eta(S, a));
    if (!out.length || out.filter(g => !at(g)).length > free(S)) continue;
    if (eta(S, out[0]) > S.dayLength - S.time || all.some(g => g.state === 'spot' && g.t > HELD)) continue;
    return out;
  }
  return [];
}
/** Places under the arch that friends of somebody posing there still need. */
export const kept = S => awaited(S).filter(g => !at(g)).length;
/** Who steps up from this parade on one press: friends first, and on a tap nobody takes a place that is being kept. */
export function stepUp(S, list, forced = false) {
  if (!S.friends) return list.slice(0, free(S));
  const mine = list.filter(g => isFriend(S, g)),
    rest = list.filter(g => !mine.includes(g)),
    // a friend who steps up now keeps a place for the others as well, if they all fit
    wait = mine.length ? together(S, mine[0].friends).filter(g => !at(g)) : awaited(S).filter(g => !at(g)),
    keep = forced || closing(S) || wait.length > free(S) ? 0 : wait.filter(g => !mine.includes(g)).length;
  return [...mine.slice(0, free(S)), ...rest.slice(0, Math.max(0, free(S) - mine.length - keep))];
}
/** What a press would do to a group, as a question, or null. */
export function askFriends(S, t, list) {
  if (!S.friends || closing(S)) return null;
  const out = awaited(S);
  if (!out.length) return null;
  if (t.act === 'shutter')
    return eta(S, out[0]) > Math.min(NEARLY, planHere().until?.(S) ?? NEARLY)
      ? null
      : `${out.length > 1 ? 'Two friends are' : `${out[0].name} is`} nearly here. Take it now?`;
  if (t.act === 'spot' && list.length && !stepUp(S, list).length)
    return `That is ${out.find(g => !at(g)).name}’s place. Pose here instead?`;
  return null;
}

/** Everybody in this picture who came with all of their friends: what that adds, by group. Also notes who has been parted. */
export function picture(S, gs) {
  let more = 0;
  if (!S.friends) return more;
  for (const id of new Set(gs.map(g => g.friends).filter(Boolean))) {
    const Q = S.friends[id],
      here = gs.filter(g => g.friends === id);
    if (Q.split || Q.done) continue;
    if (here.length < Q.n || Q.n < 2) {
      Q.split = true;
      continue;
    }
    Q.done = S.time;
    more += Math.max(...here.map(g => g.log.pts));
  }
  return more;
}

/** For the hints: what the friends under the arch are waiting for. */
export function whyWait(S) {
  const g = awaited(S)[0];
  if (!g) return null;
  if (at(g)) return `${g.name} is on the way. The scarf trio wants one picture`;
  if (g.soaked && g.wet === 0) return `Bring ${g.name} to the arch. The scarf trio wants one picture`;
  return `${g.name} is still ${g.soaked ? 'wet' : g.state === 'soak' ? 'in the bath' : started(g) ? 'waiting for a bath' : 'on a cushion'}. The scarf trio wants one picture`;
}
/** How long an animal takes, bath and drying together. A crown can be woven meanwhile, so it does not count. */
export const secsOf = g => SPECIES[g.species].soak + SPECIES[g.species].dry;
/** And whom of three it is best to start with, as long as nobody has. */
export const slowest = (S, g) => {
  const all = (isFriend(S, g) && together(S, g.friends)) || [];
  return all.length === SIZE && !all.some(started) && all.every(q => secsOf(q) <= secsOf(g));
};

/** The slowest of a group nobody has started with, when this one is a quicker friend of theirs. */
export const slower = (S, g) =>
  (isFriend(S, g) && !slowest(S, g) && together(S, g.friends).find(q => slowest(S, q))) || null;

/* ---- the gate ---- */
/** Which group is at the front of the queue, or -1. The guest list itself may be shuffled up by one or two while they wait. */
export function due(S) {
  const F = friendsHere();
  if (!F) return -1;
  return F.at.findIndex((a, k) => !S.friends[k + 1] && S.next === a + S.shifted && a + SIZE <= S.book.length);
}
/** Is there room for all three: a cushion for each, and hardly more guests than usual? */
export function roomForAll(S, here, room) {
  const F = friendsHere();
  return (
    S.time >= F.from &&
    here + SIZE <= room + F.slack &&
    L.cushions.length - S.guests.filter(g => g.cushion >= 0).length >= SIZE &&
    !groups(S).length
  );
}

/* ---- for whoever plays by itself (bot.js) ---- */
const WALK = 5;
/** Seconds until this guest could stand under the arch, if somebody looks after them. */
export function eta(S, g) {
  const sp = SPECIES[g.species],
    dry = sp.dry * (1 - (g.dryP || 0)),
    crown = g.wantCrown && !g.crown ? 8 : 0;
  if (at(g)) return 1;
  if (g.soaked && g.wet === 0) return WALK + crown + (g.state === 'follow' ? 0 : 3);
  if (g.state === 'mat' || g.state === 'toMat') return dry + 2 * WALK + crown;
  if (g.soaked) return dry + 3 * WALK + crown + (planHere().stays?.(S, g) ? (5 - (g.steam || 0)) * 5 : 0);
  const soak = sp.soak * (1 - g.soakP) + (planHere().stays ? 22 : 0) + dry + 3 * WALK + crown;
  return g.state === 'soak' || g.state === 'in' ? soak : soak + 2 * WALK;
}
const started = g => !['wait', 'arrive'].includes(g.state),
  AHEAD = 60;
/** What somebody who has the friends in mind makes of a job: a new value, or null to leave it for now. may: could the camera be used? */
export function mindful(S, p, v, j, { trio, may }) {
  const act = j.acts?.[0],
    left = S.dayLength - S.time - LAST_CALL;
  if (act === 'shutter') {
    const out = awaited(S);
    if (!out.length) return v;
    const secs = Math.max(...out.map(g => eta(S, g)));
    return out.every(started) && secs < Math.min(HELD, left, planHere().until?.(S) ?? 1e9) ? null : v;
  }
  if (act === 'spot' || act === 'invite') {
    const mine =
      act === 'spot'
        ? S.guests.filter(g => g.state === 'follow' && g.leader === p.i && g.soaked && g.wet === 0)
        : S.guests.filter(g => g.x === j.fx && g.z === j.fz);
    const g = mine.find(g => isFriend(S, g)) || mine[0];
    if (!g) return v;
    const ready = g.soaked && g.wet === 0;
    if (isFriend(S, g)) {
      const all = together(S, g.friends),
        out = all.filter(q => !at(q));
      if (ready) {
        // nobody steps up before there is a place for all of them, as long as that can still be arranged
        if (
          out.length > free(S) &&
          (may || trio < 2) &&
          left > 0 &&
          S.photo.spots.some(q => guestById(S, q)?.state === 'spot')
        )
          return null;
        if (out.length > free(S) && trio > 1 && left > 30) {
          const others = S.guests.filter(q => !at(q) && !gone(q) && !all.includes(q) && started(q) && eta(S, q) < 25);
          if (others.length >= free(S)) return null;
        }
        // but whoever is wet behind you finds a mat first: that is the same press at the same place
        if (S.guests.some(q => q.state === 'follow' && q.leader === p.i && q.wet > 0)) return v;
        return v + (all.some(at) ? 34 : 14);
      }
      if (act !== 'invite') return v;
      if (eta(S, g) > left) return v;
      const slow = all.filter(q => !started(q)).sort((a, b) => eta(S, b) - eta(S, a))[0];
      return v + (all.some(started) ? 14 : 2) + (slow === g ? 5 : 0);
    }
    if (!ready) return v;
    const more = act === 'spot' ? mine.length : 1;
    // a stranger keeps out of the places that friends are about to need
    for (const all of groups(S)) {
      const out = all.filter(q => !at(q)),
        secs = Math.max(0, ...out.map(q => eta(S, q)));
      if (!out.length || secs > left) continue;
      if (secs < (all.some(at) ? HELD : !all.every(started) ? 0 : may ? (trio > 1 ? 14 : 0) : AHEAD))
        if (free(S) - more < out.length && free(S) >= out.length) return null;
    }
    return v;
  }
  // somebody is waiting under the arch, or done: hurry their friends along
  for (const all of groups(S)) {
    if (!all.some(q => at(q) || (q.soaked && q.wet === 0))) continue;
    const g = all.find(g => !at(g) && Math.hypot(g.x - j.fx, g.z - j.fz) < 0.05);
    if (g) return v + 12;
    if (
      act === 'pool' &&
      all.some(g => g.state === 'ready' && L.pools[g.pool].x === j.fx && L.pools[g.pool].z === j.fz)
    )
      return v + 12;
  }
  return v;
}
