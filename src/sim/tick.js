// One tick of the whole garden.
import { LEVEL as L, has } from '../level.js';
import { land } from './actions.js';
import { PR, SEAT, WIDE, bump } from './bumps.js';
import { ev, gave, guestById } from './events.js';
import { due, friendsHere, picture, roomForAll } from './friends.js';
import { spawn, spawnFriends, stepGuest } from './guests.js';
import { markCrowd, still } from './paths.js';
import { stepPlayer } from './players.js';
import { payFor, planHere } from '../plans/index.js';
import { DT, GIFT, PACE, RULES, gapNow, roomFor, timeOf } from './rules.js';
import { keepOff, stepStations, stepTram } from './stations.js';
/* ---------- one tick ---------- */
// inputs[i] = {mx, mz, a, x, b, y}; mx,mz in -1..1
// Browsers disagree about the last digit of some maths. Snapping to a fine grid keeps a day identical everywhere.
export const snapTo = v => Math.round(v * 1048576) / 1048576;
function settle(o) {
  o.x = snapTo(o.x);
  o.z = snapTo(o.z);
  o.heading = snapTo(o.heading);
  if (o.vx !== undefined) {
    o.vx = snapTo(o.vx);
    o.vz = snapTo(o.vz);
  }
}
// How busy the garden feels right now, 0..1: how much is waiting on the two of you. Drives the music.
export function bustle(S) {
  let b = 0;
  for (const g of S.guests) {
    const s = g.state;
    b +=
      s === 'wait' || s === 'arrive'
        ? 0.55
        : s === 'idle'
          ? 1
          : s === 'ready'
            ? g.zen || planHere().stays?.(S, g) // nobody has to hurry over to them
              ? 0.7
              : 1.2
            : s === 'mat'
              ? 1
              : s === 'follow'
                ? 0.7
                : s === 'spot'
                  ? 0.6
                  : s === 'soak'
                    ? 0.35
                    : 0;
    if (s !== 'wave' && s !== 'leave') b += (3 - g.hearts) * 0.22;
    if (g.asleep || g.poof) b += 0.5;
  }
  for (const m of S.mortars) b += m.foam ? 0.6 : m.done ? 0.5 : 0;
  for (const P of S.pools) if (P.warm < 0.2 && has('stove')) b += 0.4;
  return Math.min(1, Math.max(0, (b - 1) / 8));
}
// How far things have slipped, 0..1: only what has gone wrong through waiting, never plain busyness. The music tells of it.
export function neglect(S) {
  let n = 0;
  for (const g of S.guests) {
    if (g.state === 'wave' || g.state === 'leave') continue;
    if (g.asleep || g.poof) n += 1;
    else if (g.state === 'ready' && g.late > RULES.doze * 0.5) n += 0.4;
    n += g.hearts < 2 ? 0.8 : g.hearts < 3 ? 0.3 : 0;
  }
  for (const m of S.mortars) if (m.foam) n += 0.8;
  if (has('stove')) for (const P of S.pools) if (P.warm <= 0) n += 0.6;
  for (const p of S.players) if (p.item?.wilt) n += 0.4;
  for (const t of S.tables) if (t?.wilt) n += 0.4;
  return Math.min(1, Math.max(0, (n - 0.9) / 3));
}
// A golden butterfly drifts through now and then. It keeps just out of a walker's reach: only a dash or a leap gets there.
const HAUNTS = () => [L.pools[0].door, L.mats[1], L.photo.camera, L.pools[1].door, L.tables[0]].filter(Boolean);
function stepFlit(S) {
  const f = S.flit;
  if (!f) {
    if ((S.flitIn -= DT) > 0) return;
    const spots = HAUNTS(),
      at = spots[S.flits++ % spots.length];
    S.flit = { t: 0, x0: at.x, z0: at.z + 0.7, x: at.x, z: at.z };
    ev(S, 'flitIn', S.flit);
    return;
  }
  f.t += DT;
  f.x = snapTo(Math.max(-8.4, Math.min(8.4, f.x0 + 1.5 * Math.sin(f.t * 0.8))));
  f.z = snapTo(Math.max(-4, Math.min(4.6, f.z0 + 0.6 * Math.sin(f.t * 1.7))));
  const p = S.players.find(p => (p.dash > 0 || p.leap) && !p.dip && Math.hypot(p.x - f.x, p.z - f.z) < RULES.flitReach);
  if (p) {
    const full = S.spirit >= 1;
    p.stats.flits++;
    p.cheer = 0.6;
    if (full) for (const q of S.players) q.buff = Math.max(q.buff, 4.5);
    ev(S, 'flit', f, { p: p.i, full });
    inspire(S, 1);
  }
  if (p || f.t > RULES.flitStay) {
    S.flit = null;
    S.flitIn = RULES.flitEvery;
  }
}
// n guests' worth of team spirit
function inspire(S, n) {
  const was = S.spirit;
  S.spirit = Math.min(1, was + n / RULES.pawEvery + 1e-9);
  if (S.spirit < 1 || was >= 1) return;
  S.golden = !S.plain;
  ev(S, 'spirit', L.photo.camera, { gold: S.golden });
}
// Where somebody had got to when the day ran out
const stageOf = g =>
  g.state === 'arrive'
    ? 'late'
    : g.state === 'plot' && !g.soaked
      ? 'bath'
      : g.asleep
        ? 'asleep'
        : ['in', 'soak', 'ready'].includes(g.state)
          ? 'bath'
          : !g.soaked
            ? 'waiting'
            : g.wet > 0
              ? 'wet'
              : g.poof
                ? 'poof'
                : g.wantCrown && !g.crown
                  ? 'crown'
                  : 'photo';
export function step(S, inputs) {
  if (S.over) return;
  S.tick++;
  S.time += DT;
  S.t01 = Math.min(1, S.time / S.dayLength);
  const bodies = S.tram ? [...S.players, ...S.guests] : null;
  if (bodies) {
    stepTram(S);
    for (const o of bodies) o.gx = o.x;
  }
  still.length = 0;
  for (const p of S.players) if (p.work || p.speed < 0.2) still.push({ x: p.x, z: p.z, r: PR, o: p, soft: !p.work });
  for (const g of S.guests)
    if (SEAT[g.state] || (g.state === 'idle' && g.speed < 0.1))
      still.push({ x: g.x, z: g.z, r: WIDE[g.species], o: g, soft: g.state === 'idle' });
  markCrowd();
  for (const p of S.players) stepPlayer(S, p, inputs[p.i] || {});
  for (const m of S.pegs)
    if (m.state === 'damp') {
      m.p += (DT * (m.fast ? GIFT.peg : 1)) / timeOf('dampDry');
      if (m.p >= 1) {
        m.state = 'dry';
        m.p = 1;
        ev(S, 'towelDry', L.pegs[S.pegs.indexOf(m)]);
      }
    }
  // the old clock. A plan that sends the fireflies about sets S.fly itself and says fireflies: true
  if (has('fireflies')) {
    const f = S.hold ?? L.order[Math.floor(S.time / L.every) % 3];
    if (f !== S.fly) {
      S.fly = f;
      ev(S, 'fly', L.pools[f], { i: f });
    }
  }
  for (let i = 0; i < S.piles.length; i++)
    if (S.piles[i] < 1) S.piles[i] = Math.min(1, S.piles[i] + DT / RULES.leafBack);
    else
      for (const p of S.players)
        if (Math.hypot(p.x - L.piles[i].x, p.z - L.piles[i].z) < 0.7 && p.speed > 1.5 && !p.dip) {
          S.piles[i] = 0;
          p.buff = Math.max(p.buff, RULES.leaf);
          ev(S, 'leaves', L.piles[i], { p: p.i });
          break;
        }
  S.pools.forEach((P, i) => {
    P.mix += ((P.scent ? 1 : 0) - P.mix) * Math.min(1, DT * 2.2);
    for (const s of P.seats) if (s !== null) S.use.pool += DT;
  });
  for (let i = S.guests.length - 1; i >= 0; i--) {
    stepGuest(S, S.guests[i]);
    if (S.guests[i].state === 'gone') S.guests.splice(i, 1);
  }
  bump(S);
  if (bodies && S.tram.shut) for (const o of bodies) keepOff(o);
  stepStations(S);
  S.players.forEach(settle);
  S.guests.forEach(settle);
  for (let i = S.tosses.length - 1; i >= 0; i--) {
    const t = S.tosses[i];
    t.t += DT;
    const o = S.players[t.to];
    if (o && !o.item && t.t < t.T * 0.9) {
      t.x1 += (o.x - t.x1) * 0.12;
      t.z1 += (o.z - t.z1) * 0.12;
    }
    const u = Math.min(1, t.t / t.T);
    t.x = t.x0 + (t.x1 - t.x0) * u;
    t.z = t.z0 + (t.z1 - t.z0) * u;
    t.y = 1 - u * (t.to >= 0 ? 0.1 : 0.9) + Math.sin(u * Math.PI) * (0.7 + t.T);
    t.spin = t.t * 9;
    const c = S.players.find(
      q => q.i !== t.by && !q.item && !q.work && !q.dip && Math.hypot(q.x - t.x, q.z - t.z) < 0.75 && u > 0.35,
    );
    if (c && u > 0.75) {
      c.item = t.item;
      c.stats.catches++;
      const pup = c.trait === 'sunny' ? c : S.players[t.by]?.trait === 'sunny' ? S.players[t.by] : null;
      if (pup) {
        for (const q of S.players) {
          q.buff = Math.max(q.buff, 4.5);
          ev(S, 'zoom', q, { p: q.i });
        }
        gave(S, pup, c);
      }
      S.tosses.splice(i, 1);
      ev(S, 'catch', c, { p: c.i, item: t.item });
    } else if (u >= 1) {
      S.tosses.splice(i, 1);
      land(S, t);
    }
  }
  planHere().tick?.(S);
  if (!planHere().arrive) arrivals(S);
  else if (S.arriveIn < 1e6) planHere().arrive(S); // 1e9 keeps the gate shut: lessons, and behind the menus
  if (has('flit')) stepFlit(S);
  if (S.hipawCd > 0) S.hipawCd -= DT;
  if (S.photo.t !== null) {
    const was = Math.ceil(S.photo.t);
    S.photo.t -= DT;
    if (S.photo.t <= 0) snap(S);
    else if (Math.ceil(S.photo.t) !== was) ev(S, 'countdown', L.photo.camera, { n: Math.ceil(S.photo.t) });
  }
  if (S.time >= S.dayLength) {
    S.over = true;
    if (S.photo.spots.some(id => guestById(S, id)?.state === 'spot')) snap(S, true);
    S.photo.t = null;
    S.leftovers = S.guests
      .filter(g => !g.aboard && !['wave', 'leave', 'gone'].includes(g.state))
      .map(g => ({
        id: g.id,
        name: g.name,
        species: g.species,
        variant: g.variant,
        friends: g.friends,
        soak: g.log.soak,
        stage: stageOf(g),
      }));
    ev(S, 'closing');
  }
}
// somebody new at the gate: when there is room, and sooner when nobody is waiting. A plan with an arrive() of its own does this instead
function arrivals(S) {
  S.arriveIn -= DT;
  const waiting = S.guests.filter(g => g.state === 'wait' || g.state === 'arrive').length;
  const here = S.guests.filter(g => !['wave', 'leave', 'gone'].includes(g.state)).length;
  S.sinceArrival = (S.sinceArrival ?? 0) + DT;
  if (
    (S.arriveIn <= 0 || (waiting === 0 && S.arriveIn < 1e6 && S.sinceArrival > (S.next < 2 ? 5 : PACE.quick))) &&
    here < roomFor(S) &&
    S.time < S.dayLength - 6
  ) {
    const k = due(S);
    let came = false;
    if (k >= 0 && S.time <= friendsHere().until) {
      if (roomForAll(S, here, roomFor(S))) {
        came = spawnFriends(S, k + 1);
        S.shifted = 0;
      } else if (S.shifted < friendsHere().skip) {
        // no room for three: whoever is next after them goes first
        S.book.splice(S.next, 0, ...S.book.splice(S.next + 3, 1));
        S.shifted++;
      } else return;
    }
    if (came || spawn(S)) {
      S.arriveIn = gapNow(S);
      S.sinceArrival = 0;
    }
  }
}
function snap(S, last = false) {
  const gs = S.photo.spots.map(id => guestById(S, id)).filter(g => g && g.state === 'spot');
  S.photo.t = null;
  if (!gs.length) return;
  const A = L.photo.arch,
    staff = S.players.filter(p => Math.abs(p.x - A.x) < 2.3 && p.z > A.z - 0.5 && p.z < A.z + 2.3).map(p => p.i),
    n = gs.length;
  let total = 0;
  for (const g of gs) {
    const parts = {
      ...payFor(S, g, n),
      gift: (g.extra || 0) + (S.players[S.photo.by]?.trait === 'ranger' ? GIFT.photo : 0),
    };
    const pts = Object.values(parts).reduce((a, b) => a + b, 0);
    total += pts;
    Object.assign(g.log, {
      photo: S.time,
      name: g.name,
      species: g.species,
      variant: g.variant,
      scent: g.scent,
      wantCrown: g.wantCrown,
      hearts: g.hearts,
      group: n,
      parts,
      pts,
    });
    S.served.push(g.log);
    S.photo.spots[g.spot] = null;
    g.state = 'wave';
    g.t = 0;
    g.happy = 1;
    ev(S, 'score', g, { g: g.id, pts, parts });
  }
  {
    const by = S.players[S.photo.by];
    if (by?.trait === 'ranger') gave(S, by, L.photo.camera, { pts: GIFT.photo * n });
  }
  // both of you in the picture: worth something once a day, and a cheer every time
  const bonus = staff.length > 1 && !S.duo ? RULES.both : 0;
  if (bonus) S.duo = true;
  const more = { ...planHere().after?.(S, gs, last) }, // what the picture itself pays: { key: points }
    pals = picture(S, gs);
  if (pals) more.friends = pals;
  total += bonus + Object.values(more).reduce((a, b) => a + b, 0);
  S.score += total;
  // only the guests it still takes to fill the paw count, and the happiest count first
  const room = Math.round((1 - S.spirit) * RULES.pawEvery);
  if (gs.filter(g => g.hearts >= 3).length < Math.min(room, n)) S.plain = true;
  inspire(S, n);
  for (const i of staff) S.players[i].cheer = 1.2;
  const ph = {
    time: S.time,
    guests: gs.map(g => ({ name: g.name, species: g.species, variant: g.variant, crown: g.crown })),
    staff,
    n,
    total,
    bonus,
    more,
    full: n === S.photo.spots.length,
  };
  S.photos.push(ph);
  ev(
    S,
    'photo',
    { x: A.x, z: A.z + 1 },
    { n, total, staff, last, bonus, more, full: ph.full, index: S.photos.length - 1 },
  );
}
