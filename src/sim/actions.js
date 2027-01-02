// What A and X do right now, and tossing.
import { FLOWER, LEVEL as L, SCENT, has } from '../level.js';
import { planHere } from '../plans/index.js';
import { ev, gave, guestById } from './events.js';
import { REST, cap, follow, followersOf, inviteable, needOf, parade, say } from './guests.js';
import { CS, GW, GX0, GZ0, cell, inPool, openCell, solid } from './paths.js';
import { askFriends, stepUp } from './friends.js';
import { brewRate, dryerRate, dryerTime, embers, knack, spared } from './gifts.js';
import { GIFT, RULES, SPECIES, timeOf } from './rules.js';
import { empty, filled } from './state.js';
import { snapTo } from './tick.js';
// a pool can be (re)scented unless someone still soaking in it wants something else
export function canPour(S, i, type) {
  const P = S.pools[i];
  return (
    P.scent !== type &&
    P.seats.every(id => {
      const o = guestById(S, id);
      return !o || o.soaked || !o.scent || o.scent === type;
    })
  );
}
export function poolAccepts(S, i, g) {
  if (g.soaked) return false;
  const P = S.pools[i];
  if (!P.seats.includes(null)) return false;
  if (!g.scent) return true;
  if (P.scent) return P.scent === g.scent;
  return !P.seats.some(id => {
    const o = guestById(S, id);
    return o && o.scent && o.scent !== g.scent && !o.soaked;
  });
}
export const isUp = g => g?.state === 'ready' && !g.asleep,
  asleepIn = (S, i) => S.pools[i].seats.some(id => guestById(S, id)?.asleep);
// Which of the guests behind you would get into this pool on one press: everyone who fits and can share the water.
export function whoEnters(S, p, i, forced = false) {
  const P = S.pools[i],
    seated = P.seats.map(id => guestById(S, id)),
    outs = seated.filter(g => g && comesOut(S, g, forced)),
    stay = seated.filter(g => g && !comesOut(S, g, forced)),
    free = P.seats.length - stay.length,
    fl = followersOf(S, p.i).filter(g => !g.soaked);
  const pick = scent => {
    let sc = scent || stay.find(g => g.scent && !g.soaked)?.scent || null;
    const list = [];
    for (const g of fl) {
      if (list.length >= free) break;
      if (sc && g.scent && g.scent !== sc) continue;
      sc ||= g.scent;
      list.push(g);
    }
    return list;
  };
  const same = pick(P.scent);
  if (same.length || !P.scent || stay.length || !outs.some(g => g.scent === P.scent)) return same;
  // everybody leaves and the used water runs clear, if there is room for all of them behind you
  const fresh = pick(null);
  return outs.length <= cap(p) - parade(S, p.i) + fresh.length ? fresh : same;
}
/** Ready, and coming out on this press. A plan can let somebody stay in on a tap; a held press brings everybody. */
const comesOut = (S, g, forced) => isUp(g) && (forced || !planHere().stays?.(S, g));
/** Who hops in on this press. A plan can let everybody wait at the edge on a tap (plans/: waits). */
const invited = (S, p, i, forced) => (forced || !planHere().waits?.(S, p, i) ? whoEnters(S, p, i, forced) : []);
function usePool(S, p, i, forced = false) {
  // bring rested guests out, let waiting ones in: one press
  const P = S.pools[i],
    D = L.pools[i].door;
  let did = false;
  const fl = followersOf(S, p.i);
  let room = cap(p) - parade(S, p.i);
  // guests coming in free up places in the parade, so do both sides together
  const outs = P.seats.map((id, s) => [guestById(S, id), s]).filter(([g]) => g && comesOut(S, g, forced));
  const entering = invited(S, p, i, forced);
  room += entering.length;
  let k = 0;
  for (const [g, s] of outs) {
    if (k >= room) break;
    k++;
    P.seats[s] = null;
    g.state = 'out';
    g.t = 0;
    g.fx = g.x;
    g.fz = g.z;
    {
      const e = P.seats.length > 1 ? (s ? 1 : -1) : p.x > D.x ? -1 : 1,
        bx = p.x + e * 0.74,
        bz = Math.max(p.z, D.z) + 0.06,
        ok = Math.abs(p.x - D.x) < 1 && !solid[cell(bx, bz)];
      g.tx = ok ? bx : D.x + (s - 0.5) * 0.7;
      g.tz = ok ? bz : D.z + 0.1;
    }
    g.leader = p.i;
    g.wet = 1;
    g.swift = p.trait === 'cocoa';
    g.log.out = S.time;
    g.order = S.tick + 5 + s * 0.1;
    did = true;
    p.stats.invites++;
    ev(S, 'out', g, { p: p.i, g: g.id, i, forced, species: g.species });
  }
  if (did && P.scent && P.seats.every(x => x === null) && outs.some(([g]) => g.scent === P.scent)) {
    /* used water runs clear again */ if (!(entering.length && entering.some(g => g.scent === P.scent || !g.scent))) {
      P.last = P.scent;
      P.scent = null;
      ev(S, 'clear', L.pools[i], { i });
    }
  }
  let nth = 0;
  for (const g of entering) {
    if (!poolAccepts(S, i, g)) {
      say(g, g.scent);
      continue;
    }
    const s = P.seats.indexOf(null);
    if (s < 0) break;
    P.seats[s] = g.id;
    g.state = 'in';
    g.t = 0;
    g.pool = i;
    g.spot = s;
    g.leader = -1;
    g.swift = p.trait === 'cocoa';
    did = true;
    g.fly = i === S.fly;
    ev(S, 'enter', g, { p: p.i, g: g.id, i, nth: nth++, forced, fly: g.fly });
    if (p.trait === 'cocoa') gave(S, p, L.pools[i]);
  }
  if (!did)
    for (const g of fl)
      if (!g.soaked && g.scent && P.scent && P.scent !== g.scent) {
        say(g, g.scent);
        ev(S, 'nope', g);
      }
  return did;
}
const near = (p, o) => {
  const fx = p.x + Math.sin(p.heading) * 0.4,
    fz = p.z + Math.cos(p.heading) * 0.4;
  return Math.hypot(o.x - fx, o.z - fz);
};
const poolDist = (p, P) => {
  const fx = p.x + Math.sin(p.heading) * 0.4,
    fz = p.z + Math.cos(p.heading) * 0.4;
  const a = (fx - P.x) / P.rx,
    b = (fz - P.z) / P.rz,
    r = Math.hypot(a, b);
  return Math.max(0, (r - 1) * Math.min(P.rx, P.rz));
};

/** Who of these is done, but has no place under the arch for now because it is full or kept for friends: they may sit down again. */
export function noPlace(S, fl, it = null) {
  const done = fl.filter(g => canPose(g, it)),
    up = stepUp(S, done);
  return done.filter(g => !up.includes(g));
}
/** Would the garden question this press? Its own plan first, then friends who came together: never two questions at once. */
export const asks = (S, p, t) =>
  planHere().early?.(S, p, t) ||
  askFriends(S, t, t.act === 'spot' ? followersOf(S, p.i).filter(g => canPose(g, p.item)) : null);
// The garden's plan has the last word on what a press would do: offer() may change or hide it, and early() may turn it
// into a question, which makes the press a one-second hold.
function lastWord(S, p, t) {
  const P = planHere();
  if (t && P.offer) t = P.offer(S, p, t);
  const ask = t && asks(S, p, t);
  if (t?.held && !ask) return null; // a tap would do nothing here
  return ask ? { ...t, ask } : t;
}
// Best "A" action for player p right now, or null. label is shown as the button prompt.
export function resolveA(S, p) {
  let best = null,
    bd = 1e9;
  const c = (d, o, bias = 0) => {
    if (d < RULES.reach && d + bias < bd) {
      bd = d + bias;
      best = o;
    }
  };
  const it = p.item,
    k = it?.kind;
  const fl = followersOf(S, p.i),
    R = (kind, i, o, act, label) => ({ kind, i, x: o.x, z: o.z, act, label });
  if (!it) {
    L.herbs.forEach((h, i) => c(near(p, h) - 0.3, R('herb', i, h, 'takeHerb', 'Pick ' + h.type)));
    L.flowers.forEach((h, i) => c(near(p, h) - 0.2, R('flower', i, h, 'takeFlower', 'Pick ' + h.type)));
    S.mortars.forEach((m, i) =>
      m.foam > 0
        ? c(near(p, L.mortars[i]), R('mortar', i, L.mortars[i], 'mop', 'Mop up'))
        : m.item &&
          (m.done || !has('kettle')) &&
          c(
            near(p, L.mortars[i]),
            R('mortar', i, L.mortars[i], m.done ? 'takeMortar' : 'work', m.done ? 'Take' : 'Grind'),
          ),
    );
    if (L.wood) c(near(p, L.wood) - 0.2, R('wood', 0, L.wood, 'takeLog', 'Log'));
    S.belts.forEach((B, i) =>
      B.forEach(q =>
        c(near(p, { x: q.x, z: L.belts[i].z }) - 0.1, {
          kind: 'belt',
          i,
          id: q.id,
          x: q.x,
          z: L.belts[i].z,
          act: 'takeBelt',
          label: 'Take',
        }),
      ),
    );
    for (const g of S.guests)
      if (g.poof && g.state === 'mat')
        c(near(p, g), { kind: 'guest', i: g.id, x: g.x, z: g.z, act: 'brush', label: 'Brush' }, -0.1);
    S.benches.forEach(
      (m, i) =>
        m.item &&
        c(near(p, L.benches[i]), R('bench', i, L.benches[i], m.done ? 'takeBench' : 'work', m.done ? 'Take' : 'Weave')),
    );
    S.tables.forEach((t, i) => t && c(near(p, L.tables[i]), R('table', i, L.tables[i], 'takeTable', 'Take')));
    S.pegs.forEach(
      (t, i) => t.state === 'dry' && c(near(p, L.pegs[i]) - 0.2, R('peg', i, L.pegs[i], 'takePeg', 'Take towel')),
    );
    S.floor.forEach((t, i) => c(near(p, t), R('floor', i, t, 'takeFloor', 'Take')));
    if (p.spare)
      S.pegs.forEach(
        (t, i) => t.state === 'empty' && c(near(p, L.pegs[i]) - 0.2, R('peg', i, L.pegs[i], 'putPeg', 'Hang towel')),
      );
  } else {
    if (k === 'herb') {
      S.mortars.forEach(
        (m, i) =>
          !m.item &&
          !m.foam &&
          !m.gone &&
          c(near(p, L.mortars[i]), R('mortar', i, L.mortars[i], 'putMortar', has('kettle') ? 'Brew' : 'Grind'), -0.3),
      );
      L.herbs.forEach((h, i) =>
        c(
          near(p, h) - 0.3,
          R('herb', i, h, it.type === h.type ? 'putBack' : 'swapHerb', it.type === h.type ? 'Put back' : 'Swap'),
          0.4,
        ),
      );
    }
    if (k === 'flower') {
      S.benches.forEach(
        (m, i) => !m.item && c(near(p, L.benches[i]), R('bench', i, L.benches[i], 'putBench', 'Weave'), -0.3),
      );
      L.flowers.forEach((h, i) =>
        c(
          near(p, h) - 0.2,
          R('flower', i, h, it.type === h.type ? 'putBack' : 'swapFlower', it.type === h.type ? 'Put back' : 'Swap'),
          0.4,
        ),
      );
    }
    if (k === 'fizz')
      S.pools.forEach(
        (P, i) =>
          canPour(S, i, it.type) &&
          c(
            poolDist(p, L.pools[i]),
            R('pool', i, L.pools[i], 'pour', P.scent ? 'Change scent' : 'Add fizz'),
            P.scent ? 0.5 : -0.5,
          ),
      );
    if (k === 'towel') {
      // a wet towel all but hangs itself: the line reaches out a little further for it
      const pull = it.type === 'damp' ? 0.75 : 0.2;
      S.pegs.forEach(
        (t, i) =>
          t.state === 'empty' && c(near(p, L.pegs[i]) - pull, R('peg', i, L.pegs[i], 'putPeg', 'Hang towel'), -0.2),
      );
    }
    if (it.pot != null) {
      // a kettle belongs on a stove, full or empty
      S.mortars.forEach(
        (m, i) =>
          m.gone &&
          c(
            near(p, L.mortars[i]) - 0.2,
            R('mortar', i, L.mortars[i], 'putPot', 'Kettle back'),
            k === 'pot' ? -0.3 : 0.2,
          ),
      );
      if (k === 'fizz') L.herbs.forEach((h, i) => c(near(p, h) - 0.2, R('herb', i, h, 'tip', 'Water the herbs'), 0.4));
    }
    if (k === 'log') {
      S.pools.forEach(
        (P, i) => P.warm < 0.9 && c(poolDist(p, L.pools[i]), R('pool', i, L.pools[i], 'stoke', 'Warm up'), -0.4),
      );
      c(near(p, L.wood) - 0.2, R('wood', 0, L.wood, 'putBack', 'Put back'), 0.4);
    }
    if (k === 'crown' && it.wilt)
      L.pools.forEach((P, i) => c(poolDist(p, P), R('pool', i, P, 'freshen', 'Freshen'), -0.5));
    S.belts.forEach((B, i) => {
      const q = beltSpot(B, L.belts[i], p);
      if (q !== null)
        c(
          near(p, { x: q, z: L.belts[i].z }) - 0.1,
          { kind: 'belt', i, x: q, z: L.belts[i].z, act: 'putBelt', label: 'Send across' },
          0.1,
        );
    });
    if (k === 'crown' && !it.wilt)
      for (const g of S.guests)
        if (g.wantCrown === it.type && !g.crown && g.soaked && g.wet === 0 && (REST[g.state] || g.state === 'follow'))
          c(near(p, g), { kind: 'guest', i: g.id, x: g.x, z: g.z, act: 'crown', label: 'Crown' }, -0.6);
    S.tables.forEach((t, i) => !t && c(near(p, L.tables[i]), R('table', i, L.tables[i], 'putTable', 'Put down')));
  }
  S.mats.forEach(id => {
    const g = guestById(S, id);
    if (canRub(S, p, g))
      c(
        near(p, g),
        { kind: 'guest', i: g.id, x: g.x, z: g.z, act: 'towel', label: rubbing(S, p, g) ? 'Help dry' : 'Dry' },
        -0.5,
      );
  });
  const full = parade(S, p.i) >= cap(p);
  if (!full)
    for (const g of S.guests)
      if (inviteable(g))
        c(near(p, g), { kind: 'guest', i: g.id, x: g.x, z: g.z, act: 'invite', label: 'Invite' }, it ? 0.3 : 0);
  S.pools.forEach((P, i) => {
    const d = poolDist(p, L.pools[i]);
    if (d > RULES.reach) return;
    const ready = P.seats.some(id => isUp(guestById(S, id))),
      now = invited(S, p, i, false),
      // a full parade at a pool where everybody is staying in, or a pool the plan would rather leave: only a held press gets them in
      held = !now.length && (ready ? full && !!(planHere().stays || planHere().waits) : !!planHere().waits),
      who = held ? whoEnters(S, p, i, true) : now,
      enter = who.length > 0,
      some = enter && fl.some(g => !g.soaked && !who.includes(g)); // not everyone: say who
    if (ready && (!full || enter))
      c(d, { ...R('pool', i, L.pools[i], 'pool', enter ? 'Swap' : 'Come out'), held: held && enter }, it ? 0.2 : -0.1);
    else if (enter)
      c(d, { ...R('pool', i, L.pools[i], 'pool', some ? who[0].name + ' hops in' : 'Hop in'), held }, it ? 0.2 : -0.1);
    else if (asleepIn(S, i)) c(d, R('pool', i, L.pools[i], 'wake', 'Wake gently'), it ? 0.3 : 0);
  });
  if (fl.some(g => needOf(g) === 'dry') && S.mats.includes(null))
    L.mats.forEach(
      (m, i) => S.mats[i] === null && c(near(p, m) - 0.15, R('mat', i, m, 'mat', 'Sit here'), it ? 0.1 : -0.1),
    );
  if (!fl.some(g => needOf(g) === 'dry') && noPlace(S, fl, it).length)
    L.mats.forEach(
      (m, i) => S.mats[i] === null && c(near(p, m) - 0.15, R('mat', i, m, 'mat', 'Rest here'), it ? 0.3 : 0.1),
    );
  if (fl.some(g => needOf(g) === 'dry') && !S.mats.includes(null))
    L.mats.forEach((m, i) => {
      const g = guestById(S, S.mats[i]);
      if (g?.state === 'mat' && g.wet === 0 && !g.poof)
        c(near(p, m) - 0.15, R('mat', i, m, 'matSwap', 'Swap'), it ? 0.1 : -0.1);
    });
  // under the arch people come first, whatever you are holding. A crown one of them wants goes on in the same press.
  const free = S.photo.spots.indexOf(null) < 0 ? -1 : nearestFree(S.photo.spots, L.photo.spots, p),
    posers = fl.filter(g => canPose(g, it));
  if (posers.length && free >= 0)
    c(
      stageDist(p) - 0.3,
      R(
        'photo',
        free,
        L.photo.spots[free],
        'spot',
        posers.some(g => needOf(g) === 'crown') ? 'Crown and pose' : 'Pose here',
      ),
      -0.1,
    );
  if (canShoot(S)) c(near(p, L.photo.camera), R('camera', 0, L.photo.camera, 'shutter', 'Take photo'), -0.2);
  planHere().actions?.(S, p, c, q => near(p, q), 'a');
  return lastWord(S, p, best);
}
const fits = (g, it) => it?.kind === 'crown' && !it.wilt && it.type === g.wantCrown,
  canPose = (g, it) => needOf(g) === 'photo' || (needOf(g) === 'crown' && fits(g, it)),
  stageDist = p => Math.min(...L.photo.spots.map(m => near(p, m)));
/** Somebody is posing, the camera is not counting already, and the garden's plan has not covered it up (plans/: shut). */
const canShoot = S =>
  S.photo.t === null && !planHere().shut?.(S) && S.photo.spots.some(id => guestById(S, id)?.state === 'spot');
// Leading somebody to a place that cannot take them yet: say what is missing.
export function whyNot(S, p) {
  const own = !p.target && planHere().sorry?.(S, p);
  if (own) return own;
  const fl = followersOf(S, p.i);
  if (!fl.length || p.target) return null;
  if (stageDist(p) < 1.3) {
    const g = fl[0],
      n = needOf(g);
    if (fl.some(g => canPose(g, p.item))) return 'Full: take the photo first';
    if (n === 'crown')
      return p.item?.wilt && p.item.type === g.wantCrown
        ? 'Dip the droopy crown first'
        : `${g.name} wants a ${FLOWER[g.wantCrown].name.toLowerCase()} crown first`;
    return `${g.name} needs ${n === 'soak' ? 'a bath' : n === 'dry' ? 'drying' : 'a brush'} first`;
  }
  const g = fl.find(g => !g.soaked),
    i = g ? L.pools.findIndex(P => poolDist(p, P) < 0.7) : -1;
  if (i < 0) return null;
  const P = S.pools[i];
  if (!P.seats.includes(null) && !P.seats.some(id => isUp(guestById(S, id)))) return 'This bath is full';
  return g.scent ? `${g.name} wants ${SCENT[g.scent].name.toLowerCase()}` : null;
}
const rubbing = (S, p, g) => {
  const w = S.players[1 - p.i].work;
  return w?.kind === 'towel' && w.g === g.id;
};
const canRub = (S, p, g) =>
  !!g &&
  g.state === 'mat' &&
  g.wet > 0 &&
  !has('dryer') &&
  !SPECIES[g.species].selfDry &&
  (p.item ? p.item.kind === 'towel' && p.item.type === 'dry' : rubbing(S, p, g) || p.spare?.type === 'dry');
export function resolveX(S, p) {
  let best = null,
    bd = 1e9;
  const c = (d, o, bias = 0) => {
    if (d < RULES.reach && d + bias < bd) {
      bd = d + bias;
      best = o;
    }
  };
  const it = p.item;
  S.mats.forEach(id => {
    const g = guestById(S, id);
    if (canRub(S, p, g))
      c(
        near(p, g),
        { kind: 'guest', i: g.id, x: g.x, z: g.z, act: 'towel', label: rubbing(S, p, g) ? 'Help dry' : 'Dry' },
        -0.4,
      );
  });
  if (!it) {
    S.mortars.forEach(
      (m, i) =>
        (m.foam > 0 || (m.item && !m.done && !has('kettle'))) &&
        c(
          near(p, L.mortars[i]),
          {
            kind: 'mortar',
            i,
            x: L.mortars[i].x,
            z: L.mortars[i].z,
            act: m.foam > 0 ? 'mop' : 'work',
            label: m.foam > 0 ? 'Mop up' : 'Grind',
          },
          -0.3,
        ),
    );
    L.pools.forEach(
      (P, i) =>
        asleepIn(S, i) &&
        c(poolDist(p, P), { kind: 'pool', i, x: P.x, z: P.z, act: 'wake', label: 'Wake gently' }, -0.2),
    );
    for (const g of S.guests)
      if (g.poof && g.state === 'mat')
        c(near(p, g), { kind: 'guest', i: g.id, x: g.x, z: g.z, act: 'brush', label: 'Brush' }, -0.4);
    S.benches.forEach(
      (m, i) =>
        m.item &&
        !m.done &&
        c(
          near(p, L.benches[i]),
          { kind: 'bench', i, x: L.benches[i].x, z: L.benches[i].z, act: 'work', label: 'Weave' },
          -0.3,
        ),
    );
    if (canShoot(S))
      c(
        near(p, L.photo.camera),
        { kind: 'camera', i: 0, x: L.photo.camera.x, z: L.photo.camera.z, act: 'shutter', label: 'Take photo' },
        -0.2,
      );
    for (const g of S.guests)
      if (REST[g.state])
        c(
          near(p, g),
          { kind: 'guest', i: g.id, x: g.x, z: g.z, act: 'pet', label: g.shy ? 'Say hello' : 'Pet' },
          g.shy ? -0.3 : g.hearts < 3 ? 0 : 0.3,
        );
  }
  planHere().actions?.(S, p, c, q => near(p, q), 'x');
  return lastWord(S, p, best);
}
function pour(S, i, type, who, item = null) {
  const P = S.pools[i];
  if (!canPour(S, i, type)) return false;
  if (P.scent) P.mix *= 0.3;
  P.scent = type;
  P.last = type;
  ev(S, 'pour', L.pools[i], { scent: type, i, p: who, item });
  return true;
}
// what is left in your paws once the fizz is out: a kettle, or nothing at all
const bare = it => (it.pot != null ? { kind: 'pot', type: 'pot', pot: it.pot } : null);
function standPot(S, i, it, who) {
  S.mortars[i] =
    it.kind === 'fizz'
      ? { ...filled(it.type, 1, it.pot), p: 1, done: true, late: it.late || 0 }
      : { ...empty(), pot: it.pot };
  ev(S, 'stand', L.mortars[i], { p: who, i });
}
function hang(S, i, it, p) {
  S.pegs[i] = { state: it.type, p: it.type === 'dry' ? 1 : 0, fast: p.trait === 'marmalade' };
  ev(S, 'hung', L.pegs[i], { p: p.i, i });
}
/** Kiko keeps a towel on his back. With empty paws it comes down for the pegs, or for a guest nobody is drying yet. */
function reachBack(S, p, t) {
  if (p.item || !p.spare || !(t.act === 'putPeg' || (t.act === 'towel' && !rubbing(S, p, { id: t.i })))) return;
  p.item = p.spare;
  p.spare = null;
}
/** He takes two while he is there, if there are two. Not in a lesson, where everybody learns the same steps. */
function takeSpare(S, p, from) {
  if (p.trait !== 'kiko' || p.spare || S.arriveIn > 1e6) return;
  const i = S.pegs
    .map((_, i) => i)
    .filter(i => S.pegs[i].state === 'dry')
    .sort((a, b) => Math.abs(a - from) - Math.abs(b - from))[0];
  if (i === undefined) return;
  S.pegs[i] = { state: 'empty', p: 0 };
  p.spare = { kind: 'towel', type: 'dry' };
}
export function doA(S, p, t) {
  reachBack(S, p, t);
  const it = p.item;
  let ok = true;
  switch (t.act) {
    case 'takeHerb':
    case 'swapHerb':
      p.item = { kind: 'herb', type: L.herbs[t.i].type };
      break;
    case 'takeFlower':
    case 'swapFlower':
      p.item = { kind: 'flower', type: L.flowers[t.i].type };
      break;
    case 'putBack':
      p.item = null;
      break;
    case 'takeMortar': {
      const m = S.mortars[t.i];
      p.item = { kind: 'fizz', type: m.item };
      if (m.pot !== null) Object.assign(p.item, { pot: m.pot, late: m.late }); // the kettle comes along
      S.mortars[t.i] = { ...empty(), gone: m.pot !== null };
      break;
    }
    case 'takeBench': {
      const m = S.benches[t.i];
      p.item = { kind: 'crown', type: m.item, age: m.late, wilt: m.late > RULES.wilt && has('wilt') };
      S.benches[t.i] = empty();
      break;
    }
    case 'takeLog':
      p.item = { kind: 'log', type: 'log' };
      break;
    case 'takeBelt': {
      const B = S.belts[t.i],
        k = B.findIndex(q => q.id === t.id);
      if (k < 0) return;
      const q = B[k];
      p.item = q.item;
      B.splice(k, 1);
      ev(S, 'offBelt', t, { p: p.i, by: q.by, i: t.i });
      break;
    }
    case 'putBelt':
      S.belts[t.i].push({ id: ++S.ids, item: it, x: t.x, by: p.i });
      p.item = null;
      ev(S, 'belt', t, { p: p.i });
      return;
    case 'stoke':
      S.pools[t.i].warm = 1;
      S.pools[t.i].embers = embers(p);
      p.item = null;
      ev(S, 'stoke', L.pools[t.i], { p: p.i, i: t.i });
      return;
    case 'freshen':
      p.item = { kind: 'crown', type: it.type, age: 0 };
      ev(S, 'freshen', p, { p: p.i });
      return;
    case 'mop':
      startWork(p, { kind: 'mop', i: t.i, x: t.x, z: t.z }, S.tick);
      return;
    case 'wake':
      startWork(p, { kind: 'wake', i: t.i, x: t.x, z: t.z }, S.tick);
      return;
    case 'brush':
      startWork(p, { kind: 'brush', g: t.i, x: t.x, z: t.z }, S.tick);
      return;
    case 'putPot':
      standPot(S, t.i, it, p.i);
      p.item = null;
      return;
    case 'tip':
      p.item = bare(it);
      ev(S, 'tip', t, { p: p.i, scent: it.type });
      return;
    case 'putMortar':
      S.mortars[t.i] = filled(it.type, brewRate(p), S.mortars[t.i].pot);
      p.item = null;
      if (has('kettle')) {
        p.stats.fizz++;
        if (knack(p, 'brew') > 1) gave(S, p, t, { sec: spared(p, 'brew', timeOf('brew'), p.role === 'herbalist') });
      }
      if (!has('kettle')) startWork(p, { kind: 'press', i: t.i, x: t.x, z: t.z }, S.tick);
      break;
    case 'putBench':
      S.benches[t.i] = filled(it.type);
      p.item = null;
      startWork(p, { kind: 'weave', i: t.i, x: t.x, z: t.z }, S.tick);
      break;
    case 'work':
      startWork(p, { kind: t.kind === 'mortar' ? 'press' : 'weave', i: t.i, x: t.x, z: t.z }, S.tick);
      return;
    case 'takeTable':
      p.item = S.tables[t.i];
      S.tables[t.i] = null;
      break;
    case 'putTable':
      S.tables[t.i] = it;
      p.item = null;
      break;
    case 'takePeg':
      S.pegs[t.i] = { state: 'empty', p: 0 };
      p.item = { kind: 'towel', type: 'dry' };
      takeSpare(S, p, t.i);
      break;
    case 'putPeg':
      hang(S, t.i, it, p);
      p.item = p.spare; // the one on his back is next
      p.spare = null;
      if (p.trait === 'marmalade' && it.type === 'damp')
        gave(S, p, L.pegs[t.i], { sec: timeOf('dampDry') * (1 - 1 / GIFT.peg) });
      return;
    case 'takeFloor':
      p.item = S.floor[t.i].item;
      S.floor.splice(t.i, 1);
      break;
    case 'pour':
      if (pour(S, t.i, it.type, p.i, it)) p.item = bare(it);
      return;
    case 'crown':
      crown(S, p, guestById(S, t.i));
      return;
    case 'invite': {
      const g = guestById(S, t.i);
      if (g?.aboard) planHere().act?.(S, p, t);
      else follow(S, p, g);
      return;
    }
    case 'towel':
      startWork(p, { kind: 'towel', g: t.i, x: t.x, z: t.z, main: !!it }, S.tick);
      return;
    case 'pool':
      usePool(S, p, t.i, !!t.forced);
      return;
    case 'mat': {
      let any = 0;
      const fl = followersOf(S, p.i),
        rest = !fl.some(g => needOf(g) === 'dry') ? noPlace(S, fl, p.item) : [];
      for (const g of fl)
        if (needOf(g) === 'dry' || rest.includes(g)) {
          let i = any ? -1 : t.i;
          if (i < 0 || S.mats[i] !== null) i = nearestFree(S.mats, L.mats, g);
          if (i < 0) break;
          if (g.wet === 0) g.poofed = true; // resting, not drying: a dryer leaves them as they are
          S.mats[i] = g.id;
          g.state = 'toMat';
          g.spot = i;
          g.leader = -1;
          seated(S, p, g);
          any++;
        }
      ev(S, 'place', t, { p: p.i });
      return;
    }
    case 'matSwap': {
      const a = guestById(S, S.mats[t.i]),
        b = followersOf(S, p.i).find(g => needOf(g) === 'dry');
      if (!a || !b || parade(S, p.i) > cap(p)) return;
      b.state = 'toMat';
      b.spot = t.i;
      b.leader = -1;
      seated(S, p, b);
      S.mats[t.i] = null;
      a.spot = t.i;
      follow(S, p, a);
      S.mats[t.i] = b.id;
      ev(S, 'place', t, { p: p.i });
      return;
    }
    case 'spot': {
      for (const g of stepUp(
        S,
        followersOf(S, p.i).filter(g => canPose(g, p.item)),
        t.forced,
      ))
        if (canPose(g, p.item)) {
          const i = nearestFree(S.photo.spots, L.photo.spots, g);
          if (i < 0) break;
          if (needOf(g) === 'crown') crown(S, p, g);
          S.photo.spots[i] = g.id;
          g.state = 'toSpot';
          g.spot = i;
          g.leader = -1;
        }
      ev(S, 'place', t, { p: p.i });
      return;
    }
    case 'shutter':
      S.photo.t = RULES.photo;
      S.photo.by = p.i;
      p.stats.photos++;
      ev(S, 'shutter', t, { p: p.i, forced: !!t.forced });
      return;
    default:
      if (planHere().act?.(S, p, t)) return;
      ok = false;
  }
  if (ok) ev(S, p.item ? 'pickup' : 'put', p, { p: p.i, item: p.item || it });
}
function crown(S, p, g) {
  const item = p.item;
  g.crown = item.type;
  p.item = null;
  g.log.crown = S.time;
  g.happy = 1;
  ev(S, 'crown', g, { p: p.i, g: g.id, flower: g.crown, item });
  if (p.trait !== 'patches') return;
  const up = g.hearts < 3;
  g.hearts = Math.min(3, g.hearts + 1);
  g.mood = 0;
  g.extra = (g.extra || 0) + GIFT.crown;
  ev(S, 'cheerup', g, { g: g.id, up });
  gave(S, p, g, { pts: GIFT.crown, hearts: up ? 1 : 0 });
}
// who sat them down decides how fast a dryer runs, and Marmalade brings the sunshine along
function seated(S, p, g) {
  g.dryK = dryerRate(p);
  g.sunny = p.trait === 'marmalade' && !has('dryer') && !SPECIES[g.species].selfDry;
  if (g.sunny) gave(S, p, g);
  else if (has('dryer') && knack(p, 'dryer') > 1)
    gave(S, p, g, { sec: spared(p, 'dryer', dryerTime(g), p.role === 'fluffer') });
}
function beltSpot(B, b, p) {
  // where on the belt this would land: right in front of you, if there is a gap. Nobody sends things off from where they come out
  const x = Math.max(Math.min(b.x0, b.x1) + 0.1, Math.min(Math.max(b.x0, b.x1) - 0.1, p.x + Math.sin(p.heading) * 0.3));
  return Math.abs(x - b.x1) < 1.2 || B.some(q => Math.abs(q.x - x) < 0.5) ? null : x;
}
function nearestFree(slots, pos, g) {
  let b = -1,
    bd = 1e9;
  slots.forEach((s, i) => {
    if (s === null) {
      const d = Math.hypot(pos[i].x - g.x, pos[i].z - g.z);
      if (d < bd) {
        bd = d;
        b = i;
      }
    }
  });
  return b;
}
export const ASIDE = new Set(['putTable', 'swapHerb', 'swapFlower', 'putBack', 'invite']); // with these in front of you, X still tosses
export const missed = (S, p, o) => {
  const k = p.item.kind,
    l =
      k === 'herb'
        ? L.mortars.filter((_, i) => !S.mortars[i].item && !S.mortars[i].gone)
        : k === 'flower'
          ? L.benches.filter((_, i) => !S.benches[i].item)
          : [];
  return (
    l.some(
      q =>
        Math.hypot(q.x - p.x, q.z - p.z) < 1.6 &&
        Math.sin(p.heading) * (q.x - p.x) + Math.cos(p.heading) * (q.z - p.z) > 0,
    ) &&
    (o.item || Math.hypot(o.x - p.x, o.z - p.z) > 6)
  );
}; // nobody means to throw a herb at the grinder
// Working means holding the button. Let go and the job waits, just as far along as you left it.
export function startWork(p, w, tick = 0) {
  p.work = w;
  w.from = tick;
  p.workP = 0;
  p.workFree = false;
  p.strain = 0;
}

/** Where a toss would go right now: the other player, the place this thing belongs, or null for just ahead. */
export function aim(S, p) {
  const it = p.item,
    o = S.players[1 - p.i],
    hx = Math.sin(p.heading),
    hz = Math.cos(p.heading),
    far = p.trait === 'sunny' ? GIFT.fetch : 1;
  let best = null,
    bk = 0;
  const see = (x, z, max, cos, r) => {
    const dx = x - p.x,
      dz = z - p.z,
      d = Math.hypot(dx, dz),
      k = (dx * hx + dz * hz) / d;
    if (d > 0.6 && d < max * far && k > cos && k > bk) {
      bk = k;
      best = { x, z, to: -1, ...r };
    }
  };
  const all = (kind, spots, list, f, label) =>
    list.forEach((q, i) => f(q, i) && see(spots[i].x, spots[i].z, 7.5, 0.86, { kind, i, label }));
  if (!o.item && !o.work && !o.dip) see(o.x, o.z, 9, 0.78, { to: o.i, label: 'Toss' });
  if (it.kind === 'fizz') all('pool', L.pools, S.pools, (P, i) => !P.scent && canPour(S, i, it.type), 'Toss in');
  if (it.kind === 'herb')
    all('mortar', L.mortars, S.mortars, m => !m.item && !m.foam && !m.gone, has('kettle') ? 'Toss in' : 'Toss there');
  if (it.kind === 'pot') all('mortar', L.mortars, S.mortars, m => m.gone, 'Toss to stove');
  if (it.kind === 'flower') all('bench', L.benches, S.benches, m => !m.item, 'Toss there');
  if (it.kind === 'towel') all('peg', L.pegs, S.pegs, m => m.state === 'empty', 'Toss to line');
  if (!best) all('table', L.tables, S.tables, m => !m, 'Toss');
  return best;
}
export function toss(S, p) {
  const it = p.item,
    o = S.players[1 - p.i],
    q = aim(S, p),
    to = q ? q.to : -1,
    far = p.trait === 'sunny' ? GIFT.fetch : 1;
  let tx = q ? q.x : p.x + Math.sin(p.heading) * 4.2 * far,
    tz = q ? q.z : p.z + Math.cos(p.heading) * 4.2 * far;
  if (to >= 0) {
    tx += o.vx * 0.35;
    tz += o.vz * 0.35;
  }
  tx = Math.max(L.bounds.x0 + 0.5, Math.min(L.bounds.x1 - 0.5, tx));
  tz = Math.max(L.bounds.z0 + 0.6, Math.min(L.bounds.z1 - 0.5, tz));
  const d = Math.hypot(tx - p.x, tz - p.z),
    T = snapTo(0.34 + d * 0.055);
  tx = snapTo(tx);
  tz = snapTo(tz);
  S.tosses.push({
    id: ++S.ids,
    item: it,
    x: p.x,
    y: 1,
    z: p.z,
    x0: p.x,
    z0: p.z,
    x1: tx,
    z1: tz,
    t: 0,
    T,
    spin: 0,
    to,
    by: p.i,
  });
  p.item = null;
  p.stats.tosses++;
  ev(S, 'toss', p, { p: p.i, item: it });
}
export function land(S, t) {
  const at = (o, r) => Math.hypot(o.x - t.x, o.z - t.z) < r,
    it = t.item,
    e = (type, x) => ev(S, type, t, x);
  if (it.kind === 'fizz')
    for (let i = 0; i < L.pools.length; i++)
      if (!S.pools[i].scent && inPool(L.pools[i], t.x, t.z, 0.1) && pour(S, i, it.type, t.by, it)) {
        // the kettle bobs over to the edge
        if (it.pot != null)
          S.floor.push({ id: t.id, item: bare(it), x: L.pools[i].door.x + 0.7, z: L.pools[i].door.z });
        return;
      }
  if (it.pot != null)
    for (let i = 0; i < S.mortars.length; i++)
      if (S.mortars[i].gone && at(L.mortars[i], 0.7)) return standPot(S, i, it, t.by);
  if (it.kind === 'herb')
    for (let i = 0; i < S.mortars.length; i++)
      if (!S.mortars[i].item && !S.mortars[i].foam && !S.mortars[i].gone && at(L.mortars[i], 0.6)) {
        S.mortars[i] = filled(it.type, brewRate(S.players[t.by]), S.mortars[i].pot);
        return e('put', { item: it });
      }
  if (it.kind === 'flower')
    for (let i = 0; i < S.benches.length; i++)
      if (!S.benches[i].item && at(L.benches[i], 0.6)) {
        S.benches[i] = filled(it.type);
        return e('put', { item: it });
      }
  if (it.kind === 'towel')
    for (let i = 0; i < S.pegs.length; i++)
      if (S.pegs[i].state === 'empty' && at(L.pegs[i], 0.6)) return hang(S, i, it, S.players[t.by]);
  if (it.kind === 'log')
    for (let i = 0; i < L.pools.length; i++)
      if (inPool(L.pools[i], t.x, t.z, 0.3) && has('stove')) {
        S.pools[i].warm = 1;
        S.pools[i].embers = embers(S.players[t.by]);
        return ev(S, 'stoke', L.pools[i], { p: t.by, i });
      }
  for (let i = 0; i < S.belts.length; i++) {
    const b = L.belts[i];
    if (
      Math.abs(t.z - b.z) < 0.4 &&
      t.x > Math.min(b.x0, b.x1) - 0.1 &&
      t.x < Math.max(b.x0, b.x1) + 0.1 &&
      !S.belts[i].some(q => Math.abs(q.x - t.x) < 0.45)
    ) {
      S.belts[i].push({ id: ++S.ids, item: it, x: t.x, by: t.by });
      return e('put', { item: it });
    }
  }
  for (let i = 0; i < S.tables.length; i++)
    if (!S.tables[i] && at(L.tables[i], 0.6)) {
      S.tables[i] = it;
      return e('put', { item: it });
    }
  let c = cell(t.x, t.z);
  if (solid[c]) {
    c = openCell(c);
    t.x = GX0 + (c % GW) * CS;
    t.z = GZ0 + ((c / GW) | 0) * CS;
  }
  S.floor.push({ id: t.id, item: it, x: t.x, z: t.z });
  e('drop', { item: it, p: t.by });
}
