// Guests: what they need, following, and what they do each tick.
import { LEVEL as L, has } from '../level.js';
import { nudge, wet } from './bumps.js';
import { ev, gave, guestById } from './events.js';
import { CS, GW, GX0, GZ0, cell, openCell, solid, steer, turn } from './paths.js';
import { SIZE } from './friends.js';
import { DT, GIFT, RULES, SPECIES, shyAt, timeOf } from './rules.js';
import { finishDry } from './work.js';
import { planHere } from '../plans/index.js';
export const parade = (S, i) => {
  let n = 0;
  for (const g of S.guests) if ((g.state === 'follow' || g.state === 'out') && g.leader === i) n++;
  return n;
};
export const cap = p => (p.role === 'host' ? 3 : RULES.cap) + (p.trait === 'crumpet' ? 1 : 0);
export const followersOf = (S, i) =>
  S.guests.filter(g => g.state === 'follow' && g.leader === i).sort((a, b) => a.order - b.order);
// what this guest needs next: 'soak' | 'dry' | 'crown' | 'photo'
export const needOf = g =>
  !g.soaked ? 'soak' : g.wet > 0 ? 'dry' : g.poof ? 'brush' : g.wantCrown && !g.crown ? 'crown' : 'photo';
export const REST = { wait: 1, idle: 1, mat: 1, spot: 1 }; // resting on land; can be petted
export const inviteable = g =>
  !g.shy &&
  !g.aboard &&
  (g.state === 'wait' ||
    (g.state === 'plot' && g.free) ||
    g.state === 'idle' ||
    (g.state === 'mat' && g.wet === 0 && !g.poof));

function guestOf(S, [species, variant, name, scent, crown], slot) {
  return {
    id: ++S.ids,
    species,
    variant,
    name,
    scent,
    wantCrown: crown,
    crown: null,
    x: L.gate.x - 0.6,
    z: L.gate.z,
    y: 0,
    heading: Math.PI / 2,
    speed: 0,
    state: 'arrive',
    cushion: slot,
    leader: -1,
    order: 0,
    wet: 0,
    fluff: 0,
    soaked: false,
    soakP: 0,
    soakNeed: SPECIES[species].soak,
    dryP: 0,
    dryBy: 0,
    hearts: 3,
    mood: 0,
    happy: 0.5,
    t: 0,
    emote: null,
    emoteT: 0,
    petT: 0,
    log: { arrive: S.time },
  };
}
// put somebody straight into the garden, already part way through a visit (lessons)
export function admit(S, who, patch) {
  const g = Object.assign(guestOf(S, who, 0), { cushion: -1 }, patch);
  S.guests.push(g);
  return g;
}
/** Puts a guest who is all done under the arch, posing in place i. For lessons, practice and tests. who as in a guest list. */
export function pose(S, i, who) {
  const { x, z } = L.photo.spots[i],
    g = admit(S, who, { x, z, state: 'spot', spot: i, soaked: true, fluff: 1, dryP: 1 });
  S.photo.spots[i] = g.id;
  return g;
}
/** Three friends stroll in side by side, and each finds a cushion. id: their group. */
export function spawnFriends(S, id) {
  S.friends[id] = { n: SIZE, t: S.time };
  for (let k = 0; k < SIZE; k++) {
    if (!spawn(S)) continue;
    const g = S.guests.at(-1);
    g.friends = g.log.friends = id;
    g.z += (k - 1) * 0.55;
  }
  return true;
}
export function spawn(S) {
  const slot = L.cushions.findIndex((_, i) => !S.guests.some(g => g.cushion === i));
  if (slot < 0) return false;
  const g = guestOf(S, S.book[S.next % S.book.length], slot);
  g.shy = has('shy') && shyAt(S.next);
  S.next++;
  if (S.next === 1) {
    g.x = L.cushions[slot].x;
    g.z = L.cushions[slot].z;
    g.state = 'wait';
  }
  S.guests.push(g);
  ev(S, 'arrive', g, { g: g.id, species: g.species });
  return true;
}
export function follow(S, p, g) {
  const n = parade(S, p.i);
  if (n >= cap(p) || g.aboard) return false; // one press of Y asks several: the last invitation may have gone a moment ago
  if (g.state === 'mat') S.mats[g.spot] = null;
  g.state = 'follow';
  g.leader = p.i;
  g.order = S.tick + n * 0.1;
  g.cushion = -1;
  g.log.invite ??= S.time;
  g.path = null;
  g.t = 0;
  p.stats.invites++;
  ev(S, 'invite', g, { p: p.i, g: g.id, species: g.species });
  if (p.trait === 'crumpet') gave(S, p, g);
  return true;
}
const soother = (S, g) =>
  S.players.find(p => p.trait === 'juniper' && Math.hypot(p.x - g.x, p.z - g.z) < GIFT.calmReach);
/** How much faster a bath or a towel goes with Juniper close by. Call it only while something is getting done. */
export function soothe(S, g) {
  const j = soother(S, g);
  if (!j) return 1;
  if (!g.calm || !j.gift) gave(S, j, g);
  g.calm = 1.5;
  j.gift.sec += DT * (GIFT.soothe - 1);
  return GIFT.soothe;
}
export const say = (g, e) => {
  g.emote = e;
  g.emoteT = 1.6;
};

/* ---------- a ride on Kiko's back ---------- */
const riderOf = (S, p) => S.guests.find(g => g.ride && g.leader === p.i);
/** Whose back this guest is on, or is about to hop onto. The first small one behind him gets the ride. */
function mount(S, g) {
  const p = g.state === 'follow' ? S.players[g.leader] : null;
  if (p?.trait !== 'kiko' || !GIFT.rides[g.species] || p.dip) return null;
  if (g.ride) return p;
  if (p.leap || riderOf(S, p) || Math.hypot(p.x - g.x, p.z - g.z) > 1.25) return null;
  Object.assign(g, { ride: 0.001, porter: p.i, fx: g.x, fz: g.z, fy: g.y, path: null });
  if (!g.rode) gave(S, p, g, { rides: 1 });
  g.rode = true;
  return p;
}
function rideAlong(g, p) {
  const B = GIFT.back,
    u = (g.ride = Math.min(1, g.ride + DT / B.hop)),
    h = (turn(g, p.heading, 14), g.heading), // he may turn in a blink, they come round after him
    x = p.x - Math.sin(h) * B.behind,
    z = p.z - Math.cos(h) * B.behind;
  g.x = g.fx + (x - g.fx) * u;
  g.z = g.fz + (z - g.fz) * u;
  g.y = g.fy + (B.y + p.y - g.fy) * u + Math.sin(u * Math.PI) * 0.35;
  g.speed = 0;
}
/** Down again: straight into the water from the edge of a pool, and anywhere else with a small hop. */
function hopDown(S, g) {
  const p = S.players[g.porter];
  g.ride = 0;
  if (solid[cell(g.x, g.z)]) {
    g.x = p.dip ? p.dip.x0 : p.x;
    g.z = p.dip ? p.dip.z0 : p.z;
  }
  if (g.state === 'in') {
    Object.assign(g, { stage: 1, t: DT, fx: g.x, fz: g.z, fy: g.y });
    ev(S, 'hopIn', g);
  } else g.down = true;
}

export function stepGuest(S, g) {
  const sp = SPECIES[g.species];
  g.t += DT;
  const on = mount(S, g);
  if (g.ride && !on) hopDown(S, g);
  if (g.down) {
    g.y = Math.max(0, g.y - DT * 2.4);
    g.down = g.y > 0;
  }
  g.happy += (0.5 - g.happy) * DT * 0.25;
  if (g.emoteT > 0 && (g.emoteT -= DT) <= 0) g.emote = null;
  if (g.petT > 0) g.petT -= DT;
  if (g.dryBy > 0) g.dryBy--;
  if (g.calm > 0) g.calm = Math.max(0, g.calm - DT);
  if (g.scoot) {
    const q = g.scoot;
    q.t -= DT;
    nudge(g, q.x * DT, q.z * DT);
    if (q.t <= 0) g.scoot = null;
  }
  // Waiting your turn on a cushion, a mat or under the arch is a rest. Only being left standing about costs a heart:
  // called over and let go again, in a pool with the wrong scent, or sitting there wet.
  const patient = () => {
    if (g.petT > 0) return;
    g.mood += DT * (soother(S, g) ? GIFT.calm : 1);
    if (g.mood > RULES.heartEvery) {
      g.mood = 0;
      if (g.hearts > 1) {
        g.hearts--;
        ev(S, 'heartDown', g);
      }
    }
  };
  const face = (h = 0) => turn(g, h, 6);
  switch (g.state) {
    case 'arrive': {
      const c = L.cushions[g.cushion];
      if (steer(g, c.x, c.z, sp.walk * 0.8)) {
        g.state = 'wait';
        g.t = 0;
      }
      break;
    }
    case 'wait':
    case 'idle':
      g.speed = 0;
      if (g.state === 'idle') patient();
      if (g.state === 'idle' && wet(g.x, g.z)) {
        const c = openCell(cell(g.x, g.z)),
          x = GX0 + (c % GW) * CS - g.x,
          z = GZ0 + ((c / GW) | 0) * CS - g.z,
          l = Math.hypot(x, z) || 1;
        g.x += (x / l) * DT * 2.4;
        g.z += (z / l) * DT * 2.4;
        break;
      }
      face(g.state === 'wait' ? 0.5 : 0);
      break;
    case 'follow': {
      if (on) {
        rideAlong(g, on);
        break;
      }
      if (wet(g.x, g.z)) {
        const c = openCell(cell(g.x, g.z)),
          x = GX0 + (c % GW) * CS - g.x,
          z = GZ0 + ((c / GW) | 0) * CS - g.z,
          l = Math.hypot(x, z) || 1;
        g.x += (x / l) * DT * 2.4;
        g.z += (z / l) * DT * 2.4;
        g.speed = 2.4;
        turn(g, Math.atan2(x, z), 10);
        break;
      } // jostled over an edge: hop straight back out
      const p = S.players[g.leader],
        mine = followersOf(S, p.i).filter(q => !q.ride),
        k = mine.indexOf(g);
      const want = 1.05 + k * 0.95;
      let acc = 0,
        tx = p.x,
        tz = p.z,
        px = p.x,
        pz = p.z;
      for (const q of p.trail) {
        acc += Math.hypot(q.x - px, q.z - pz);
        px = q.x;
        pz = q.z;
        tx = q.x;
        tz = q.z;
        if (acc >= want) break;
      }
      const d = Math.hypot(tx - g.x, tz - g.z),
        w = (p.role === 'host' ? 1.25 : 1) * (p.trait === 'crumpet' ? GIFT.herd : 1) * sp.walk;
      if (Math.hypot(p.x - g.x, p.z - g.z) < want && d < 1.2) {
        g.speed *= 0.7;
        if (g.speed < 0.2) {
          g.speed = 0;
          turn(g, Math.atan2(p.x - g.x, p.z - g.z), 5);
        }
      } else steer(g, tx, tz, w * (d > 1.5 ? 1.15 : 1), 0.15);
      break;
    }
    case 'in': {
      if (g.t < 0.01) {
        g.fx = g.x;
        g.fz = g.z;
      }
      const P = L.pools[g.pool],
        s = P.seats[g.spot];
      if (g.stage !== 1) {
        if (
          steer(
            g,
            P.door.x + (g.spot - (P.seats.length - 1) / 2) * 0.6,
            P.door.z,
            sp.walk * (g.swift ? 1.5 : 1.1),
            0.15,
          )
        ) {
          g.stage = 1;
          g.t = 0;
          g.fx = g.x;
          g.fz = g.z;
          ev(S, 'hopIn', g);
        }
        break;
      }
      const u = Math.min(1, g.t / (0.55 * (g.swift ? GIFT.hop : 1)));
      g.x = g.fx + (s.x - g.fx) * u;
      g.z = g.fz + (s.z - g.fz) * u;
      g.y = Math.sin(u * Math.PI) * 0.75 + (g.fy || 0) * (1 - u);
      g.sink = u;
      g.speed = 0;
      face(u > 0.6 ? 0 : Math.atan2(s.x - g.fx, s.z - g.fz));
      if (u >= 1) {
        g.state = 'soak';
        g.stage = 0;
        g.y = g.fy = 0;
        g.t = 0;
        g.log.soak = S.time;
        g.log.pool = g.pool;
        g.log.seat = g.spot;
        g.wetting = true;
        ev(S, 'splash', g, { g: g.id });
      }
      break;
    }
    case 'soak': {
      face(0);
      const P = S.pools[g.pool];
      g.wet = Math.min(1, g.wet + DT * 1.5);
      if ((!g.scent || P.scent === g.scent) && !(P.warm === 0)) {
        g.soakP += (DT * soothe(S, g) * (g.swift ? GIFT.water : 1)) / g.soakNeed;
        g.happy = 0.9;
        if (g.soakP >= 1) {
          g.soaked = true;
          g.state = 'ready';
          g.t = 0;
          g.log.ready = S.time;
          ev(S, 'ready', g, { g: g.id });
        }
      } else patient();
      break;
    }
    case 'ready': {
      face(0);
      g.happy = 1;
      const mates = S.pools[g.pool].seats;
      g.zen = sp.zen || mates.some(id => id !== g.id && SPECIES[guestById(S, id)?.species]?.zen);
      if (
        !g.zen &&
        !g.asleep &&
        has('doze') &&
        !(g.soothed = soother(S, g)) &&
        (g.late = (g.late || 0) + DT) > RULES.doze
      ) {
        g.asleep = true;
        S.late.doze++;
        ev(S, 'nodOff', g, { g: g.id });
      }
      break;
    }
    case 'out': {
      const u = Math.min(1, g.t / (0.5 * (g.swift ? GIFT.hop : 1)));
      g.x = g.fx + (g.tx - g.fx) * u;
      g.z = g.fz + (g.tz - g.fz) * u;
      g.y = Math.sin(u * Math.PI) * 0.8 + (g.fy || 0) * (1 - u);
      g.sink = g.wet > 0 ? 1 - u : 0; // somebody dry hops down from something and not out of a bath
      if (u >= 1) {
        g.y = 0;
        g.state = 'follow';
        g.t = g.fy = 0;
        if (g.wet > 0) ev(S, 'shake', g, { g: g.id });
      }
      break;
    }
    case 'toMat': {
      const m = L.mats[g.spot];
      if (steer(g, m.x, m.z, sp.walk)) {
        g.state = 'mat';
        g.t = 0;
        ev(S, 'settle', g);
      }
      break;
    }
    case 'mat':
      face(0);
      g.speed = 0;
      S.use.mat += DT;
      if (g.wet > 0 && planHere().dries) {
        // a plan can say how fast somebody dries where they sit, 0 for not at all (plans/: dries)
        const k = planHere().dries(S, g);
        g.dryP += DT * k;
        if (k) g.log.dry0 ??= S.time;
        if (g.dryP >= 1 - 1e-9) finishDry(S, g);
      } else if (g.wet > 0 && has('dryer')) {
        g.dryP += (DT * (g.dryK || 1) * soothe(S, g)) / (sp.dry * timeOf('dryer'));
        g.log.dry0 ??= S.time;
        if (g.dryP >= 1) {
          g.late = 0;
          finishDry(S, g);
        }
      } else if (g.wet > 0) {
        if (sp.selfDry) {
          g.dryP += (DT * soothe(S, g)) / sp.dry;
          g.log.dry0 ??= S.time;
          if (g.dryP >= 1) finishDry(S, g);
        } else {
          if (g.sunny) {
            // Marmalade's spot in the sun: slower than a towel, but it needs nobody
            g.dryP += (DT * GIFT.sun * soothe(S, g)) / sp.dry;
            g.log.dry0 ??= S.time;
            if (g.dryP >= 1) {
              finishDry(S, g);
              break;
            }
          }
          if (!g.dryBy) patient();
        }
      } else {
        if (has('poof') && !g.poofed && !(g.petT > 0) && (g.late += DT) > RULES.poof) {
          g.poof = 1;
          g.poofed = true;
          g.happy = 1;
          S.late.dryer++;
          ev(S, 'poof', g, { g: g.id, species: g.species });
        }
      }
      break;
    // a place the plan owns, out in the open (plans/: plot). Whoever sits there is the plan's to look after
    case 'toPlot':
      if (steer(g, g.plot.x, g.plot.z, sp.walk, 0.1)) {
        g.state = 'plot';
        g.t = 0;
        ev(S, 'settle', g);
      }
      break;
    case 'plot':
      face(0);
      g.speed = 0;
      break;
    case 'toSpot': {
      const m = L.photo.spots[g.spot];
      if (steer(g, m.x, m.z, sp.walk)) {
        g.state = 'spot';
        g.t = 0;
        ev(S, 'settle', g);
      }
      break;
    }
    case 'spot':
      {
        const m = L.photo.spots[g.spot],
          x = g.x - m.x,
          z = g.z - m.z,
          d = Math.hypot(x, z),
          k = d > 0.46 ? 0.46 / d : 1 - DT * 2.5;
        g.x = m.x + x * k;
        g.z = m.z + z * k;
      } // posing guests shuffle up to let somebody through, then settle back
      face(0);
      g.speed = 0;
      break;
    case 'wave':
      face(0);
      if (g.t > 1.3) g.state = 'leave';
      break;
    case 'leave':
      if (steer(g, L.exit.x, L.exit.z + ((g.id % 3) - 1) * 0.5, sp.walk * 0.85, 0.3)) {
        g.state = 'gone';
        ev(S, 'leave', g);
      }
      break;
  }
}
