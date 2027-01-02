// Snow Day. Roll balls out of the snow you walk on, stack them into friends round the pond. The lawn is the resource and the drawing.
//
// What the stage can read, on top of the usual day (S.players, S.guests, S.score, S.spirit, S.time):
//   S.snow    { w, h, x0, z0, cell, a }  a[j * w + i]: 0 green .. 1 deep snow; cell (i, j) covers x0 + i * cell .. + cell
//   S.snowV   { v, i0, j0, i1, j1 }      v goes up with every change; the rectangle of changed cells. Call snowSeen(S) (snow.js) after uploading
//   S.balls   [{ id, x, z, r, m, size -1..2, goal, heading, v, moved, roll, by: [player numbers], near: null | { id, fits, wants } }]
//             roll: metres rolled so far (turn the picture by roll / r about the axis across heading). near.fits: its slot glows
//   S.friends [{ id, species, variant, name, spot, x, z, heading, slots: [{ size, r, on, t, from }], n, r, done, wakeIn, t, cuddled }]
//             slots go from the ground up; on: in place for t seconds, hopped over from `from`; wakeIn > 0: about to wake
//   S.cloud   null | { x0, x1, z0, z1, t, on }  on false: only a shadow, t 0..10. on true: it is snowing, t 0..8
//   S.clouds  [{ at, x: [x0, x1] }]  the whole day's timetable
//   S.roads   [{ side -1 | 1, open, ever, way: [{x, z}] }]  way: the green path from the gate to the pond as it was found last. open: right now; ever: has been
//   S.visits, S.visitPts  every road that is open when a friend wakes brings a visitor and pays. S.rush: the last cloud came, all spots are open
//   S.full, S.cat  all twelve are awake; the thirteenth friend (species 'cat', spot -1) that opens then if there is time. It is not in S.finished
//   S.finished, S.placed [small, medium, large], S.rolled, S.cuddles, S.duos (large balls brought by two), S.waste (m2 cleared for nothing), S.early (points for finishing early)
//   S.roads[].hope  a visitor waited at this gate once: posts mark where a path could run. b.lost  { f, until }: point the way to friend f
//   b.jam     seconds a pushed ball has gone nowhere. Finished balls are slower in snow than on green
//   p.ball    id of the ball this player pushes, or null. p.work.kind 'pat' while patting a new one
// Events: patted, grab, letgo, bigger, chime {size, more}, together (second pusher joined), hopOn {f, k, size, last, from}, friend {f, species},
//   open {f} (a new spot), cuddle {f, p}, cloud {all}, snowfall {all}, road {side, way} (open for the first time), visit {side, pts, f} (somebody woke, this road was open), rush {n} (all n last spots open at once),
//   crumble {r}, hope {side, g} (a visitor waits at a gate with snow on the path), meet {g} (animal meets its likeness),
//   arrive {g}, alldone {pts}; and the shared ones: earn, gift, dash, bump, call, hipaw, spirit, pause, closing.
import {
  DT,
  bumpPaws,
  buttons,
  clamp,
  closeDay,
  dist,
  earn,
  ev,
  highPaw,
  newDay,
  tickEnd,
  tickStart,
  walk,
} from '../common.js';
import { collide } from '../../sim/players.js';
import { SIZES, ballOf, canPat, fence, growing, paws, reachable, solid, stepBall, tidy } from './balls.js';
import {
  OPEN,
  bookFor,
  cuddle,
  cuddly,
  needs,
  the,
  openAll,
  comeIn,
  openCat,
  MORE,
  openNext,
  openOnes,
  stepFriends,
  stepGuests,
  stepRings,
  wake,
  wants,
} from './friends.js';
import { cloudsFor, findRoad, freshV, newSnow, stepClouds } from './snow.js';

export { createBot } from './bot.js';
export { hint } from './hint.js';
export { lesson } from './lesson.js';
export { snowSeen } from './snow.js';
export { tally } from './tally.js';

export const EARLY = 12; // points for every second left when all twelve are done

export function create(o = {}) {
  const S = newDay('snowday', o, {
    snow: newSnow(),
    snowV: freshV(),
    balls: [],
    friends: [],
    cloud: null,
    clouds: cloudsFor((o.seed || 0) % 2 === 1),
    roads: [-1, 1].map(side => ({ side, open: false, ever: false, hope: false, way: [] })),
    roadCheck: false,
    steps: 0,
    finished: 0,
    doneAt: [],
    placed: [0, 0, 0],
    rolled: 0,
    duos: 0, // large balls brought home by two
    cuddles: 0,
    waste: 0,
    extra: 0, // points from gifts
    early: 0,
    endIn: 0,
    cat: null, // the snow cat, once everybody is awake
    full: false, // all twelve are
    rush: false, // the last cloud has come and every spot is open
    visits: 0,
    visitPts: 0,
    lesson: !!o.lesson,
  });
  S.book = o.order || bookFor(S.seed);
  S.next = 0;
  for (const p of S.players)
    Object.assign(p, {
      ball: null,
      grip: 0,
      want: 0,
      free: 0,
      grew: false,
      vain: 0,
      told: null,
      news: null,
      lent: 0,
      sorry: 0,
      pats: 0,
      still: 0,
      lines: [],
      busy: false,
    });
  for (const p of S.players) p.stick = { mx: 0, mz: 0, m: 0 };
  for (let i = 0; i < Math.min(S.lesson ? 1 : OPEN, S.book.length); i++) openNext(S, true);
  return S;
}

export function step(S, I) {
  if (!tickStart(S)) return;
  S.players.forEach((p, i) => stepPaws(S, p, buttons(p, I?.[i] || {})));
  for (const b of S.balls) stepBall(S, b);
  for (const b of S.balls) fence(b);
  bumpPaws(S, p => p.ball === null && !p.work);
  for (const p of S.players)
    if (p.ball === null) {
      solid(S, p);
      collide(p, 0.3); // the fence and the pond have the last word
    }
  tidy(S);
  stepRoads(S); // first, so a friend that wakes now knows which are open
  stepRings(S);
  stepFriends(S);
  stepGuests(S);
  if (!S.lesson) {
    stepClouds(S);
    if (S.time >= S.clouds.at(-1).at) openAll(S);
  }
  for (const p of S.players) p.lines = says(S, p);
  tickEnd(S);
  round(S);
  if (S.endIn > 0) {
    if ((S.endIn -= DT) <= 0) closeDay(S);
  } else if (S.cat?.done) S.endIn = 3.5;
  else if (S.finished === S.book.length && !S.lesson && !S.full) {
    S.full = true;
    S.early = Math.max(0, Math.round((S.dayLength - S.time) * EARLY));
    if (S.early) earn(S, S.early, { x: 0, z: 0 }, { word: 'All done early!' });
    ev(S, 'alldone', null, { pts: S.early });
    if (S.dayLength - S.time > MORE) openCat(S);
    else S.endIn = 3.5;
  }
  if (S.time >= S.dayLength && !S.over) {
    for (const p of S.players) if (p.ball !== null) p.ball = null;
    for (const b of S.balls) b.by = [];
    stepRings(S); // whatever stands in its glow still gets to hop on
    for (const f of S.friends) if (f.wakeIn > 0) wake(S, f);
    closeDay(S);
  }
}
function stepPaws(S, p, k) {
  p.stick = k;
  if (p.sorry > 0) p.sorry -= DT;
  const left = paws(S, p, k);
  tell(S, p, left);
  const free = p.ball === null && !p.work;
  walk(S, p, free ? k : { ...k, hit: { ...k.hit, b: false } }, { still: !free, solid: q => solid(S, q) });
  // pushing something nobody can use is no progress: after a moment the hints may speak up
  const b = ballOf(S, p);
  p.vain = b && b.size >= 0 && !growing(b) && !wanted(S, b) ? p.vain + DT : 0;
  p.busy = !!b && p.vain < 3;
  if (b && b.by[0] !== p.i) p.lent += DT; // seconds as the second pair of paws: they are told once what that means
  if (p.news && (p.news.t -= DT) <= 0) p.news = null;
  p.still = free && k.m < 0.1 ? p.still + DT : 0;
  if (k.hit.x && free) {
    const f = cuddly(S, p);
    if (f) cuddle(S, p, f);
  }
  if (k.hit.y) highPaw(S, p);
}
function stepRoads(S) {
  if (!S.roadCheck || S.tick % 15) return;
  S.roadCheck = false;
  for (const R of S.roads) {
    const way = findRoad(S, R.side);
    R.open = !!way;
    if (!way) continue;
    R.way = way;
    if (R.ever) continue;
    R.ever = true;
    comeIn(S, R.side);
    const at = { x: R.side * 7.4, z: way[Math.min(6, way.length - 1)].z };
    ev(S, 'road', at, { side: R.side, way });
    // said once, quietly, to whoever is nearest: that is the one who rolled it open
    if (!S.lesson && S.roads.every(q => q === R || !q.ever)) {
      const [a, b] = S.players;
      (dist(a, at) < dist(b, at) ? a : b).news = { say: 'Path open! Visitors can come', t: 3 };
    }
  }
}
const FINE = 1048576;
function round(S) {
  for (const b of S.balls)
    for (const k of ['x', 'z', 'r', 'm', 'heading', 'v', 'roll']) b[k] = Math.round(b[k] * FINE) / FINE;
}
const wanted = (S, b) => openOnes(S).find(f => wants(f) === b.size);
/** A word about a ball that does not belong here: only once it has really stopped beside somebody, and then long enough to read. */
function tell(S, p, left) {
  if (p.told && ((p.told.t -= DT) <= 0 || (p.ball !== null && p.ball !== p.told.b))) p.told = null;
  const b = left || ballOf(S, p),
    f = b?.near && !b.near.fits && S.friends.find(q => q.id === b.near.id);
  if (!f || b.size < 0 || growing(b) || wants(f) < 0) {
    if (b) b.lean = 0;
    return;
  }
  b.lean = b.moved < 0.4 ? (b.lean || 0) + DT : 0;
  if (!left && (b.lean < 0.4 || b.by[0] !== p.i)) return;
  const other = wanted(S, b);
  // said once for each ball and friend, then left alone for a while: the lit board and the dots on the ground say the rest
  const said = (b.said ||= {});
  if (S.time < (said[f.id] || 0)) return;
  said[f.id] = S.time + 8;
  p.told = { say: other ? `This one is for ${the(other)}` : needs(f), t: 2.2, b: b.id };
  if (other) b.lost = { f: other.id, until: S.time + 8 };
}
/** What the buttons do for this player right now. */
function says(S, p) {
  if (p.work) return [];
  const b = ballOf(S, p);
  if (b) {
    if (b.by[0] !== p.i) return p.lent < 2.5 ? [{ say: 'You push, they steer' }] : [];
    const none = b.size >= 0 && !growing(b) && !wanted(S, b),
      up = !growing(b) && b.size < 2 && openOnes(S).some(q => q.slots.some(s => !s.on && s.size > b.size));
    if (b.near?.fits && !growing(b)) return [{ say: 'Let go!' }];
    const L = [];
    if (b.jam > 1 && Math.hypot(b.x / 4.8, b.z / 3.2) < 1.1) L.push({ say: 'Go round the outside' });
    else if (p.told) L.push({ say: p.told.say });
    else if (none && up) L.push({ say: `Nobody needs a ${SIZES[b.size]} one now` });
    if (up) L.push({ b: 'b', label: 'Bigger', small: !none });
    if (p.news && !L.some(q => q.say)) L.unshift({ say: p.news.say });
    return L;
  }
  const L = [],
    pet = cuddly(S, p),
    q = reachable(S, p);
  if (q) L.push({ b: 'a', label: q.by.length ? 'Push together' : 'Push', hold: true });
  else if (p.sorry > 0) L.push({ say: 'Find some snow first' });
  else if ((p.pats < 2 || p.still > 1.5) && canPat(S, p))
    L.push({ b: 'a', label: 'Roll a ball', hold: true, small: p.pats > 1 });
  else if (p.told) L.push({ say: p.told.say });
  if (p.news?.first) return [{ say: p.news.say }, ...L.filter(r => r.b)]; // worth a line even beside another one
  if (pet) L.push({ b: 'x', label: 'Cuddle' });
  if (!L.length && p.news) L.push({ say: p.news.say });
  return L;
}
/** For the music: how much is going on. */
export function energy(S) {
  const n = S.balls.filter(b => b.by.length).length + (S.balls.some(b => b.by.length > 1) ? 1 : 0),
    end = clamp((S.time - S.dayLength + 60) / 60);
  return clamp(0.15 + n * 0.17 + S.finished * 0.015 + end * 0.3 + (S.cloud?.on ? 0.08 : 0));
}
