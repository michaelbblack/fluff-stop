// Ribbon Night: two paws, one ribbon, and a sky drawn in light. The rules only; no drawing here.
//
// The day itself is here; what a ribbon goes through is in ends.js, the geometry in lines.js, the points in sky.js, the layout in night.js.
// S.guests sit at y 0 on their rug (0.36 m either side of its middle), so a bench or cushion must be low or the stage lifts them.
//
// What S holds, on top of the usual day (common.js):
//   waiting      true until somebody first takes an end; the clock stands at 0 till then
//   posts        [{x, z, lit, glow}]           lit: a finished ribbon lies against it. glow: a loose one would light it
//   stands       [{x, z, ribbon, queue}]       west and east. ribbon: id of the spool on it now, or -1. queue: ids still to come
//   nextIn       seconds until the next spool comes to an empty stand, or 0 when none is on its way
//   bell         {x, z, open, pts}             open: everything is tied, so it may be rung. pts: what ringing now would pay
//   rugs         [{x, z, c1, c2, here, asleep, warm, wanted, reach, guests}]  here: the pair has arrived. warm: a loose ribbon would send them to sleep
//                wanted: somebody holds a ribbon in one of their colours (a gentle glow, so people see where to aim). reach: how near a star must be
//                miss, missT: a star just opened over them in the wrong colors; the color they still wait for, and seconds left to say so
//   ribbons      [{id, color, state, stand, max, ends, bends, path, length, set, lifted}]
//                state: later | ready (on its stand, untouched) | loose | done. color: red | gold | blue
//                ends: [{at: stand|paw|post, x, z, post, p}]  post: id of a post, or -1/-2 for a stand. p: who holds it
//                path: the taut line now, [{x, z}...], first end to second. bends: [{post, side}] in between. Tied at both ends, slight bends slip off
//                lifted: was finished, and has an end off its post just now. set: how it lay when last finished (that still counts)
//   sky          {stars: [{x, z, c1, c2, r1, r2, pair}], buds: [{x, z, c1, c2, by}], lit: [post], asleep: [rug], pts}
//                pair: the rug under it, or -1. buds: crossings with no room for a star; by: what is in the way
//                close, closeT: a star in their own colors just too far off, {x, z, r1, r2}, and seconds left to look up at it
//   nearly       in the last minute: {rug, r, e}, a pair that would drop off if only that one tied end moved; or null
//   previews     one for each loose ribbon: {ribbon, path, posts, stars, buds, gain, sleeps, wakes, lost}
//                exactly what would count if it were tied as it is. An end beside a post is drawn at that post.
//                posts: all it touches. gain: points up or down. sleeps/wakes: rugs. lost: [{x, z}] stars that would go out
//   preview      the first of those, or null
//   players[i]   end: {r, e} while holding one. spot: post id an A would tie to. pick: {r, e} the end an A would lift. taut 0..1: how nearly out the ribbon is
//                aim: post id a helper is taking its end to, or null
// Events: take {p, r, color}, catch {p, post, color}, free {p, post}, tied {p, r, post, color}, lift {p, r, post, color}, back {p, r},
//   laid {r, color} (the coach laid it),
//   finished {r, color, gain}, star {c1, c2, pair, n}, starOut, lantern {post, n}, lanternOut {post}, asleep {rug}, stir {rug} (woke up again),
//   close {rug} (their star, but too far off),
//   miss {rug, color} (a star over them, but not theirs), spool {r, stand, color}, pairComes {rug}, petted {p, rug}, limit {p}, rung {p, pts}, knack {p, trait, say} (a gift at work); and earn, less {pts}, spirit, hipaw... from the shell.
import {
  bumpPaws,
  buttons,
  clamp,
  closeDay,
  dist,
  DT,
  earn,
  ev,
  highPaw,
  inspire,
  newDay,
  snap,
  tickEnd,
  tickStart,
  walk,
} from '../common.js';
import { gave } from '../../sim/events.js';
import { rate } from '../../sim/gifts.js';
import {
  follow,
  fresh,
  GIFTS,
  grab,
  homeFree,
  letGo,
  LONG,
  look,
  REACH,
  roll,
  solid,
  spotAt,
  TIE,
  tidy,
  tie,
} from './ends.js';
import { arrive, stepGuests } from './guests.js';
import { len } from './lines.js';
import { mender } from './plan.js';
import { BELL, POSTS, RUGS, STANDS, nightOf } from './night.js';
import { EARLY, emptySky, FIRST, PTS, UNIT } from './sky.js';
export { createBot } from './bot.js';
export { lesson } from './lesson.js';
export { hint, tally } from './words.js';
export function create(o = {}) {
  const night = o.night || nightOf(o.seed || 0),
    S = newDay('ribbon', o, {
      waiting: true,
      steps: 0,
      posts: POSTS.map(q => ({ ...q, lit: false, glow: false })),
      stands: STANDS.map(q => ({ ...q, ribbon: -1, queue: [], t: 0 })),
      bell: { ...BELL, open: false, pts: 0 },
      rugs: RUGS.map((q, k) => ({
        ...q,
        id: k,
        c1: night.blankets[k][0],
        c2: night.blankets[k][1],
        come: night.come[k],
        here: false,
        asleep: false,
        warm: false,
        wanted: false,
        reach: FIRST,
        miss: null,
        missT: 0,
        close: null,
        closeT: 0,
        slept: false,
        petted: false,
        guests: [],
      })),
      ribbons: night.colors.map((color, id) => fresh(id, color, night.out?.[id])),
      cast: night.cast,
      sky: emptySky(),
      previews: [],
      preview: null,
      nearly: null,
      finished: 0, // counts up each time a ribbon is finished for the first time
      nextIn: 0,
      early: 0,
      lifts: 0,
      bends: 0,
    });
  S.ribbons.forEach(r => S.stands[r.stand].queue.push(r.id));
  roll(S, 0);
  for (const p of S.players)
    Object.assign(p, {
      end: null,
      spot: null,
      pick: null,
      aim: null,
      lines: [],
      busy: false,
      taut: 0,
      rest: 0, // no lifting for a moment after a knot
      held: 0, // how long they have had this end
      stood: 0, // how long they have stood still
      linger: 0, // how long A has been down beside a spool
      nag: 0,
      knots: 0, // how many they tied tonight
    });
  for (const q of S.rugs) if (!q.come) arrive(S, q, true);
  return S;
}
// ---- what is within reach
const reachOf = p => (p.trait === 'sunny' ? GIFTS.throw : TIE);
/** The post (or stand) this player's end would be tied to, or null. */
export function spotFor(S, p) {
  if (!p.end) return null;
  const r = S.ribbons[p.end.r],
    o = r.ends[1 - p.end.e];
  let best = null,
    bd = reachOf(p);
  for (let id = -S.stands.length; id < S.posts.length; id++) {
    const d = dist(p, spotAt(S, id));
    // the two ends need a post each; an end still on its spool counts as being there
    if (id === o.post || d >= bd || (id < 0 && d >= REACH)) continue;
    best = id;
    bd = d;
  }
  return best;
}
/** The tied end an empty-pawed player would lift: the ribbon that leaves the post on their side. */
function pickFor(S, p) {
  let best = null,
    bv = 9;
  for (const r of S.ribbons)
    r.ends.forEach((E, e) => {
      if (E.at !== 'post' || dist(p, E) >= REACH || r.path.length < 2) return;
      const n = e ? r.path[r.path.length - 2] : r.path[1],
        a = Math.atan2(n.x - E.x, n.z - E.z) - Math.atan2(p.x - E.x, p.z - E.z),
        v = dist(p, E) * 2 + Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / Math.PI;
      if (v < bv) {
        bv = v;
        best = { r: r.id, e };
      }
    });
  return best;
}
/** The loose end waiting on a stand beside this player. */
export function endFor(S, p) {
  for (const q of S.stands) {
    const r = S.ribbons[q.ribbon];
    if (!r || dist(p, q) >= REACH + 0.2) continue;
    const e = r.ends.findIndex(E => E.at === 'stand');
    if (e >= 0) return { r: r.id, e };
  }
  return null;
}
const HOG = 20;
/** Everything tied; or all but an end somebody has been carrying about for ages, which must not keep the other one waiting. */
const bellOpen = S =>
  S.ribbons.every(
    r =>
      r.state === 'done' ||
      (r.state === 'loose' && r.ends.every(E => E.at === 'post' || (E.at === 'paw' && S.players[E.p].held > HOG))),
  );
/** What an early night is worth right now. */
const earlyPts = S =>
  S.sky.asleep.length < EARLY.pairs
    ? 0
    : Math.min(EARLY.most, Math.floor(Math.max(0, S.dayLength - S.time) / 10 + 1e-6) * PTS.early) * UNIT;
const atHome = (S, q) => S.ribbons[q.ribbon]?.ends.some(E => E.at === 'stand');
const rugFor = (S, p) => S.rugs.find(q => q.here && !q.asleep && dist(p, q) < 1.7);

// ---- a job that needs the button held
function start(p, act, at, need, o) {
  p.work = { kind: 'tie', icon: 'ribbon', act, x: at.x, z: at.z, p: 0, need, ...o };
  p.workP = 0;
}
const DONE = {
  tie(S, p, w) {
    // the other two paws may have got to this post first
    if (spotFor(S, p) === w.post) tie(S, p, w.post);
    else ev(S, 'hint', p, { text: 'The other end is here. Try the next post' });
  },
  lift(S, p, { r, e }) {
    const R = S.ribbons[r],
      E = R.ends[e];
    if (E.at !== 'post') return;
    const at = E.post;
    R.lifted = !!R.set;
    S.lifts++;
    grab(S, p, R, e);
    ev(S, 'lift', spotAt(S, at), { p: p.i, r, post: at, color: R.color });
  },
  bell: (S, p) => bellOpen(S) && ring(S, p),
  pet(S, p, { rug }) {
    const q = S.rugs[rug];
    ev(S, 'petted', q, { p: p.i, rug });
    if (!q.petted) inspire(S, p.trait === 'pj' ? 1 : 0.5);
    if (p.trait === 'pj' && !q.petted) gave(S, p, q);
    q.petted = true;
    for (const g of S.guests)
      if (g.rug === rug) Object.assign(g, { hearts: Math.min(3, g.hearts + 1), happy: 1, petT: 1.2 });
  },
};
function doWork(S, p, b) {
  const w = p.work,
    btn = w.act === 'pet' ? 'x' : 'a',
    pull = b.m > 0.45;
  if (!pull) w.eased = true;
  p.strain = pull ? Math.min(1, p.strain + DT) : 0;
  if ((S.tapWork ? pull && w.eased : !b.held[btn]) || b.hit.b || (w.act === 'bell' && !bellOpen(S))) {
    ev(S, 'pause', w, { p: p.i, kind: w.kind, early: !S.tapWork && !b.hit.b && w.p < w.need * 0.8 });
    p.work = null;
    return;
  }
  w.p += DT * rate(p, w.act === 'pet' ? 'pet' : 'weave') * (w.act !== 'pet' && p.trait === 'ranger' ? GIFTS.knots : 1);
  p.workP = Math.min(1, w.p / w.need);
  if (w.p < w.need) return;
  p.work = null;
  DONE[w.act](S, p, w);
}
const face = (p, q) => (p.heading = Math.atan2(q.x - p.x, q.z - p.z));
function act(S, p, b) {
  p.spot = spotFor(S, p);
  if (p.rest > 0) p.rest -= DT;
  if (p.nag > 0) p.nag -= DT;
  // the knot just tied is not offered for lifting again until they have stepped away or waited a little
  if (p.rested && len(p, p.rested) > 0.7) p.rested = null;
  p.pick = p.end || p.rest > 0 ? null : pickFor(S, p);
  const lines = (p.lines = []);
  if (p.end) {
    const r = S.ribbons[p.end.r];
    if (!b.held.a || len(p, p.from) > 1.2) p.eager = true;
    if (b.hit.x) return letGo(S, p);
    if (p.spot !== null) {
      const q = spotAt(S, p.spot);
      lines.push({ b: 'a', label: 'Tie', hold: true });
      if (b.hit.a || (b.held.a && p.eager && b.m < 0.3)) {
        start(p, 'tie', q, 0.5, { post: p.spot, color: r.color });
        face(p, q);
      }
    } else if (p.stuck) {
      lines.push({ say: 'That is as far as it goes' });
      if (!p.told) ev(S, 'limit', p, { p: p.i });
    } else {
      if (b.hit.a && p.nag <= 0) {
        ev(S, 'hint', p, { text: 'Tie it at a post' });
        p.nag = 4;
      }
      // a post they could be meaning: then no talk of putting it back
      const by = S.posts.some((q, id) => id !== r.ends[1 - p.end.e].post && dist(p, q) < 2);
      if (by && (b.held.a || (p.knots && p.stood > 0.4))) lines.push({ say: 'A little closer' });
      else if (!p.knots) lines.push({ say: 'Take it to a post' });
      if (!by && p.stood > 0.6 && homeFree(S, r, p.end.e)) lines.push({ b: 'x', label: 'Put it back', small: true });
    }
    p.told = p.stuck;
    return;
  }
  const end = endFor(S, p),
    rug = rugFor(S, p);
  if (end) {
    const r = S.ribbons[end.r];
    lines.push({ b: 'a', label: r.ends[1 - end.e].at === 'stand' ? 'Take an end' : 'Take the other end' });
    // somebody who never lets go of A gets their end too, once they stand still
    p.linger = b.held.a && b.m < 0.3 && p.rest <= 0 ? p.linger + DT : 0;
    if (b.hit.a || p.linger > 0.3) {
      p.linger = 0;
      const mine = r.ends[end.e];
      mine.lay = 'stand';
      if (p.trait === 'crumpet' && r.max === LONG) {
        r.max += GIFTS.lead;
        ev(S, 'knack', p, { p: p.i, trait: 'crumpet', say: 'A longer ribbon!' });
      }
      S.waiting = false;
      grab(S, p, r, end.e);
      ev(S, 'take', p, { p: p.i, r: r.id, color: r.color });
      return;
    }
  } else if (S.bell.open && dist(p, S.bell) < 1.3) {
    lines.push({ b: 'a', label: 'Ring the bell', hold: true });
    const up = S.rugs.filter(q => !q.asleep).length;
    if (up) lines.push({ say: up > 1 ? `${up} pairs are still awake` : 'One pair is still awake' });
    if (b.hit.a) start(p, 'bell', S.bell, 0.9, { color: 'gold' });
  } else if (p.pick) {
    const r = S.ribbons[p.pick.r],
      q = r.ends[p.pick.e];
    if (!p.rested) lines.push({ b: 'a', label: 'Lift this end', hold: true, small: true });
    if (b.hit.a) {
      start(p, 'lift', q, 0.4, { ...p.pick, color: r.color });
      face(p, q);
    }
  }
  if (rug && !p.work) {
    // one offer at a time: petting can wait while there is a ribbon to take or an end to lift
    if (!rug.petted && !lines.length && !S.stands.some(q => atHome(S, q)))
      lines.push({ b: 'x', label: 'Pet', hold: true, small: true });
    if (b.hit.x) {
      start(p, 'pet', rug, 1, { kind: 'pet', icon: 'heart', rug: rug.id, g: rug.guests[0] });
      face(p, rug);
    }
  }
}

// ---- the last minute
const minds = new WeakMap();
/** Is there a pair that only needs one end somewhere else? Looked into a little every tick, once every ribbon is tied. */
function lastMinute(S) {
  if (S.time < S.dayLength - 60 || S.players.some(p => p.end)) return;
  S.nearly = null;
  if (!S.bell.open || S.dayLength - S.time < 8) return;
  if (!minds.has(S)) minds.set(S, mender(PTS.star, undefined, false, 200));
  for (const w of minds.get(S)(S, 1) || []) {
    const rug = w.plan.sleeps.find(k => S.rugs[k].here);
    if (rug !== undefined) return void (S.nearly = { rug, r: w.r, e: w.e });
  }
}

// ---- the night
function ring(S, p) {
  S.early = earlyPts(S);
  ev(S, 'rung', S.bell, { p: p.i, pts: S.early });
  if (S.early) earn(S, S.early, S.bell, { word: 'Early night' });
  close(S);
}
function close(S) {
  tidy(S);
  look(S);
  for (const p of S.players) {
    p.lines = [];
    p.work = null;
    p.busy = false;
    p.pose = undefined;
  }
  closeDay(S);
}
export function step(S, I) {
  if (!tickStart(S)) return;
  if (S.waiting) S.time = S.t01 = 0;
  const B = S.players.map((p, i) => buttons(p, I[i] || {}));
  S.players.forEach((p, i) => {
    walk(S, p, B[i], { still: !!p.work, solid: q => solid(S, q) });
    if (B[i].hit.y) highPaw(S, p);
  });
  bumpPaws(S, p => !p.work);
  for (const p of S.players) {
    solid(S, p);
    if (p.end) follow(S, p);
    p.x = snap(p.x);
    p.z = snap(p.z);
  }
  S.players.forEach((p, i) => {
    if (p.work) doWork(S, p, B[i]);
    else {
      p.strain = 0;
      act(S, p, B[i]);
    }
    if (S.over) return;
    if (p.work) p.lines = [];
    if (!p.end) p.taut = 0;
    p.held = p.end ? p.held + DT : 0;
    p.stood = p.speed < 0.3 && !p.work ? p.stood + DT : 0;
    p.spot = spotFor(S, p);
    p.busy = !!p.end && p.stood < 0.5; // stand still with it, and a hint may come
    p.pose = p.end && !p.work && !(p.cheer > 0) ? 'carry' : undefined;
  });
  if (S.over) return;
  S.stands.forEach((q, k) => {
    if (q.t > 0) q.t -= DT;
    else if (k === 0 || q.open) roll(S, k);
  });
  S.nextIn = S.stands.reduce((n, q) => {
    const t = q.ribbon < 0 && q.queue.length ? S.ribbons[q.queue[0]].out - S.time : 0;
    return t > 0 && (!n || t < n) ? t : n;
  }, 0);
  S.bell.open = bellOpen(S);
  S.bell.pts = earlyPts(S);
  for (const q of S.rugs) {
    if (q.missT > 0) q.missT = q.asleep ? 0 : q.missT - DT;
    if (q.closeT > 0) q.closeT = q.asleep ? 0 : q.closeT - DT;
  }
  for (const q of S.rugs) if (!q.guests.length && !q.empty && S.finished >= q.come) arrive(S, q);
  stepGuests(S);
  look(S);
  lastMinute(S);
  tickEnd(S);
  if (S.time >= S.dayLength) close(S);
}
/** For the music: livelier with ribbons in the air and stars in the sky. */
export const energy = S =>
  S.waiting
    ? 0.05
    : clamp(0.15 + 0.12 * S.previews.length + 0.5 * (S.finished / S.ribbons.length) + (S.time / S.dayLength) * 0.15);
