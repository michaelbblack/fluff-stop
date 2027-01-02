// Everything a ribbon goes through: taken, walked, caught on a post, tied, lifted, put back, and counted.
import { clamp, dist, earn, ev, inspire } from '../common.js';
import { anchorOf, copyOf, len, lengthOf, moveEnd, pathOf, tieEnd, tighten, touching } from './lines.js';
import { FIRST, PTS, RUG, UNIT, skyOf } from './sky.js';
export const REACH = 1, // how near a spool or a tied end is near enough
  TIE = 1.3, // and a post, with an end in the paws: a step further off, for the button must do something when it looks as if it should
  LONG = 16; // metres of ribbon on a spool
const EASE = 0.7; // the last bit comes out slower and slower
/** What some of the staff bring: a longer ribbon, a longer reach, a wider star. power: extra metres after a full high paw. */
export const GIFTS = { lead: 2, throw: 2.2, calm: 0.3, power: 3, knots: 1.5 };
export const fresh = (id, color, out = 0) => ({
  id,
  color,
  out, // its spool does not come before this second of the night
  state: 'later',
  stand: id % 2,
  max: LONG,
  reach: 0,
  seq: 0,
  knots: 0, // how many times an end of it was tied or put back
  ends: [0, 1].map(() => ({ at: 'stand', x: 0, z: 0, post: -1 - (id % 2), p: -1, home: null, by: -1, was: null })),
  bends: [],
  near: [],
  path: [],
  length: 0,
  set: null,
  lifted: false,
});
/** Where a post or a stand is, by id. */
export const spotAt = (S, id) => (id >= 0 ? S.posts[id] : S.stands[-1 - id]);
/** Puts the next spool on a stand. */
export function roll(S, k) {
  const q = S.stands[k];
  if (q.ribbon >= 0 || !q.queue.length || S.time < S.ribbons[q.queue[0]].out) return;
  q.ribbon = q.queue.shift();
  const r = S.ribbons[q.ribbon];
  r.state = 'ready';
  for (const e of r.ends) {
    e.x = q.x;
    e.z = q.z;
  }
  ev(S, 'spool', q, { r: r.id, stand: k, color: r.color });
}
const order = S => S.ribbons.filter(r => r.set).sort((a, b) => a.seq - b.seq);
/** Every ribbon as it last lay, in the order they were finished; one of them may be left out or swapped for a new line. */
export const laid = (S, but = null, as = null) => {
  const list = order(S)
    .filter(r => r !== but || as)
    .map(r => ({
      id: r.id,
      color: r.color,
      path: r === but ? as.path : r.set.path,
      reach: r === but ? as.reach : r.set.reach,
    }));
  if (as && !but.set) list.push({ id: but.id, color: but.color, ...as });
  return list;
};
const pathNow = (S, r) => pathOf(S.posts, r).map(q => ({ x: q.x, z: q.z }));
const tied = r => r.ends.every(E => E.at === 'post');
function measure(S, r) {
  if (tied(r)) tighten(S.posts, r);
  r.path = pathNow(S, r);
  r.length = lengthOf(r.path);
}
const calm = p => (['juniper', 'marmalade'].includes(p?.trait) ? GIFTS.calm : 0);
const capOf = (r, p) => r.max + (p.power > 0 ? GIFTS.power : 0);

// ---- holding an end
export function grab(S, p, r, e) {
  const E = r.ends[e];
  E.home = E.post;
  // how it lay, so that putting it back changes nothing
  const o = r.ends[1 - e];
  E.was = o.at === 'paw' ? null : { bends: r.bends.map(q => ({ ...q })), knots: r.knots, at: o.at };
  E.at = 'paw';
  E.p = p.i;
  E.post = -9;
  p.end = { r: r.id, e };
  p.eager = false; // the button that took it must come up before it can tie, or be carried a few steps
  p.from = { x: p.x, z: p.z };
  p.held = p.stood = 0;
  r.state = 'loose';
  S.steps++;
  report(S, p, r, moveEnd(S.posts, r, e, p.x, p.z));
  clear(S, r);
}
/** One end tied and the other in somebody's paws: the stand is free, so whoever has nothing to do can start on the next spool. */
function clear(S, r) {
  const q = S.stands[r.stand];
  if (q.ribbon !== r.id || r.ends.some(E => E.at === 'stand') || !r.ends.some(E => E.at === 'post')) return;
  q.ribbon = -1;
  q.t = 0.5;
}
function report(S, p, r, news) {
  for (const n of news) {
    ev(S, n.type, S.posts[n.post], { p: p.i, post: n.post, color: r.color });
    if (n.type === 'catch') {
      S.steps++;
      S.bends++;
    }
  }
}
/** The ribbon only gives so much: walking out gets slower and stops, walking round or back is free. Nobody is ever pulled. */
export function follow(S, p) {
  const { r: id, e } = p.end,
    r = S.ribbons[id],
    cap = capOf(r, p),
    a = anchorOf(S.posts, r, e),
    was = lengthOf(pathOf(S.posts, r)),
    rest = was - len(a, r.ends[e]),
    d = len(a, p),
    grows = rest + d - was;
  p.taut = clamp((rest + d - (cap - 3)) / 3);
  p.stuck = false;
  if (grows > 0 && rest + d > cap - EASE) {
    const ok = grows * clamp((cap - was) / EASE),
      k = d > 0.01 ? Math.max(0, was + ok - rest) / d : 1;
    p.stuck = was > cap - 0.12;
    p.x = a.x + (p.x - a.x) * k;
    p.z = a.z + (p.z - a.z) * k;
    solid(S, p);
  }
  report(S, p, r, moveEnd(S.posts, r, e, p.x, p.z));
  measure(S, r);
}
/** The end that lay on a spool stand can only go back while the next spool there has not been started. */
export function homeFree(S, r, e) {
  const E = r.ends[e],
    q = S.stands[r.stand];
  return E.lay === 'post' || q.ribbon < 0 || q.ribbon === r.id || S.ribbons[q.ribbon].state === 'ready';
}
/** Puts an end back where it was picked up. False if the ribbon no longer reaches, or somebody else's is there now. */
function putBack(S, r, e) {
  const E = r.ends[e],
    c = copyOf(r),
    o = r.ends[1 - e],
    q = spotAt(S, E.home);
  if (!homeFree(S, r, e)) return false;
  // nobody touched the other end: it lies exactly as it did. Otherwise the end is drawn home from here
  if (E.was && E.was.knots === r.knots && E.was.at === o.at) c.bends = E.was.bends;
  else {
    tieEnd(S.posts, c, e, q, E.home);
    if (lengthOf(pathOf(S.posts, c)) > r.max + REACH || (o.at === 'post' && o.post === E.home)) return false;
  }
  const s = S.stands[r.stand];
  if (E.lay !== 'post' && s.ribbon !== r.id) {
    if (s.ribbon >= 0) {
      S.ribbons[s.ribbon].state = 'later';
      s.queue.unshift(s.ribbon);
    }
    s.ribbon = r.id;
  }
  r.knots++;
  Object.assign(r, { bends: c.bends, near: [] });
  Object.assign(E, { x: q.x, z: q.z, post: E.home, at: E.lay || 'stand', p: -1 });
  measure(S, r);
  return true;
}
export function letGo(S, p) {
  const { r: id, e } = p.end,
    r = S.ribbons[id];
  const free = homeFree(S, r, e);
  if (!putBack(S, r, e)) {
    ev(S, 'hint', p, {
      text: free ? 'It does not reach any more. Tie it here' : 'The next spool is out. Tie it at a post',
    });
    return;
  }
  p.end = null;
  ev(S, 'back', r.ends[e], { p: p.i, r: id });
  settle(S, r);
}
/** Both ends on their posts: the ribbon counts as it lies now. */
function settle(S, r) {
  const [a, b] = r.ends;
  if (a.at === 'post' && b.at === 'post') {
    if (!r.set) r.seq = ++S.finished;
    r.state = 'done';
    r.set = { path: r.path, reach: r.reach };
    r.lifted = false;
    r.near = [];
    count(S, r);
  } else if (a.at === 'stand' && b.at === 'stand') {
    // back on its spool, all wound up
    r.state = 'ready';
    r.bends = [];
    r.near = [];
    measure(S, r);
  }
}
/** For the coach: lays ribbon r straight between two posts, whoever had hold of it. */
export function layDown(S, r, ids) {
  for (const p of S.players)
    if (p.end?.r === r.id) {
      p.end = null;
      p.work = null;
    }
  r.bends = [];
  r.knots++;
  r.ends.forEach((E, e) =>
    Object.assign(E, { at: 'post', lay: 'post', p: -1, post: ids[e], x: S.posts[ids[e]].x, z: S.posts[ids[e]].z }),
  );
  measure(S, r);
  clear(S, r);
  settle(S, r);
  ev(S, 'laid', S.posts[ids[0]], { r: r.id, color: r.color });
}
/** A star over a rug that wants other colors: they say which one is missing. */
function wrong(S, sky, star) {
  let k = -1,
    d = RUG;
  S.rugs.forEach((q, i) => {
    if (!q.here || sky.asleep.includes(i) || len(q, star) > d) return;
    d = len(q, star);
    k = i;
  });
  if (k < 0) return;
  const q = S.rugs[k];
  q.miss = q.c1 === star.c1 || q.c1 === star.c2 ? q.c2 : q.c1;
  q.missT = 4.2;
  ev(S, 'miss', q, { rug: k, color: q.miss });
}
const CLOSE = 1.3; // how far outside the ring still counts as nearly
/** A star in the right colors, only not near enough: the two of them look up at it. True if anybody does. */
function nearly(S, was, sky, star) {
  const reach = was.asleep.length ? RUG : FIRST,
    q = S.rugs.reduce(
      (b, k, i) =>
        k.here &&
        !sky.asleep.includes(i) &&
        [star.c1, star.c2].includes(k.c1) &&
        [star.c1, star.c2].includes(k.c2) &&
        len(k, star) < (b ? len(b, star) : reach + CLOSE)
          ? k
          : b,
      null,
    );
  if (!q) return false;
  q.close = { x: star.x, z: star.z, r1: star.r1, r2: star.r2 };
  q.closeT = 4.2;
  q.missT = 0;
  ev(S, 'close', q, { rug: q.id });
  return true;
}
/** What the sky is worth now, and what changed. */
function count(S, r) {
  const was = S.sky,
    now = skyOf(S.posts, S.rugs, laid(S)),
    at = r.path[r.path.length >> 1],
    sleeps = now.asleep.filter(k => !was.asleep.includes(k)),
    has = (list, q) => list.some(o => Math.abs(o.x - q.x) + Math.abs(o.z - q.z) < 0.02),
    pairs = sleeps.length * PTS.pair,
    rest = now.pts - was.pts - pairs;
  S.sky = now;
  now.lit.filter(k => !was.lit.includes(k)).forEach((k, n) => ev(S, 'lantern', S.posts[k], { post: k, n }));
  was.lit.filter(k => !now.lit.includes(k)).forEach(k => ev(S, 'lanternOut', S.posts[k], { post: k }));
  now.stars
    .filter(q => !has(was.stars, q))
    .forEach((q, n) => {
      ev(S, 'star', q, { c1: q.c1, c2: q.c2, pair: q.pair, n });
      if (q.pair < 0 && !nearly(S, was, now, q)) wrong(S, now, q);
    });
  was.stars.filter(q => !has(now.stars, q)).forEach(q => ev(S, 'starOut', q));
  // the coach counts nothing, and never takes anything away
  const show = !S.lesson;
  if (rest > 0) earn(S, rest * UNIT, at, { show });
  else if (rest < 0) {
    S.score += rest * UNIT;
    if (show) ev(S, 'less', at, { pts: -rest * UNIT });
  }
  for (const k of sleeps) {
    const q = S.rugs[k];
    earn(S, PTS.pair * UNIT, q, { word: q.here ? 'Sweet dreams' : 'Ready for them', show });
    ev(S, 'asleep', q, { rug: k });
    if (!q.slept) inspire(S, 1);
    q.slept = true;
  }
  for (const k of was.asleep) if (!now.asleep.includes(k)) ev(S, 'stir', S.rugs[k], { rug: k });
  S.rugs.forEach((q, k) => (q.asleep = now.asleep.includes(k)));
  S.posts.forEach((q, k) => (q.lit = now.lit.includes(k)));
  ev(S, 'finished', at, { r: r.id, color: r.color, gain: now.pts - was.pts });
}
export function tie(S, p, id) {
  const { r: k, e } = p.end,
    r = S.ribbons[k],
    E = r.ends[e],
    q = spotAt(S, id),
    first = !S.ribbons.some(o => o.ends.some(n => n.at === 'post'));
  tieEnd(S.posts, r, e, q, id);
  Object.assign(E, { at: 'post', lay: 'post', p: -1, by: p.i });
  r.knots++;
  p.end = null;
  p.knots++;
  p.rest = 1.2;
  p.rested = { x: p.x, z: p.z };
  r.reach = Math.max(r.reach, calm(p));
  measure(S, r);
  S.steps++;
  ev(S, 'tied', q, { p: p.i, r: k, post: id, color: r.color });
  if (p.trait === 'sunny' && dist(p, q) > TIE) ev(S, 'knack', q, { p: p.i, trait: 'sunny', say: 'Good throw!' });
  if (first) S.stands[1].open = true; // the second spool comes out once they have the hang of the first
  clear(S, r);
  settle(S, r);
}

// ---- what is in the way, and what it would all come to
const NEAR = 0.3;
/** Posts, spool stands and benches are the only things in anybody's way. Ribbons hang high enough to walk under. */
export function solid(S, p) {
  const push = (q, r) => {
    const dx = p.x - q.x,
      dz = p.z - q.z,
      d = Math.sqrt(dx * dx + dz * dz);
    if (d >= r) return;
    p.x = q.x + (d > 0.001 ? dx / d : 0) * r;
    p.z = q.z + (d > 0.001 ? dz / d : 1) * r;
  };
  for (const q of S.posts) push(q, 0.14 + NEAR);
  for (const q of S.stands) push(q, 0.3 + NEAR);
  for (const q of S.rugs) push(q, 0.62 + NEAR);
}
/** What every loose ribbon would be worth just as it is. */
export function look(S) {
  S.previews = [];
  for (const q of S.posts) q.glow = false;
  for (const q of S.rugs) {
    q.warm = false;
    q.reach = S.sky.asleep.length ? RUG : FIRST;
    q.wanted = !q.asleep && S.players.some(p => p.end && [q.c1, q.c2].includes(S.ribbons[p.end.r].color));
  }
  for (const r of S.ribbons) {
    if (r.state !== 'loose') continue;
    const v = previewOf(S, r);
    S.previews.push(v);
    for (const k of v.posts) S.posts[k].glow = true;
    for (const k of v.sleeps) S.rugs[k].warm = true;
  }
  S.preview = S.previews[0] || null;
}
export function previewOf(S, r) {
  const c = copyOf(r);
  let reach = r.reach,
    fast = 0;
  r.ends.forEach((E, e) => {
    const p = E.at === 'paw' && S.players[E.p];
    if (E.at === 'post') fast++;
    if (p) reach = Math.max(reach, calm(p));
    if (p && p.spot !== null && p.spot !== c.ends[1 - e].post) {
      tieEnd(S.posts, c, e, spotAt(S, p.spot), p.spot);
      fast++;
    }
  });
  if (fast > 1) tighten(S.posts, c);
  const path = pathNow(S, c);
  return { ribbon: r.id, color: r.color, path, posts: touching(S.posts, path), ...worth(S, r, path, reach) };
}
/** What it would change if ribbon r lay along this path. */
export function worth(S, r, path, reach = 0) {
  const now = skyOf(S.posts, S.rugs, laid(S, r, { path, reach })),
    ours = q => q.r1 === r.id || q.r2 === r.id;
  return {
    stars: now.stars.filter(ours),
    buds: now.buds.filter(ours),
    gain: now.pts - S.sky.pts,
    sleeps: now.asleep.filter(k => !S.sky.asleep.includes(k)),
    wakes: S.sky.asleep.filter(k => !now.asleep.includes(k)),
    lost: S.sky.stars.filter(q => !now.stars.some(o => Math.abs(o.x - q.x) + Math.abs(o.z - q.z) < 0.02)),
  };
}
/** The end of the night: whatever is still in somebody's paws goes to where it was, or to the nearest post it reaches. */
export function tidy(S) {
  for (const r of S.ribbons) {
    if (r.state !== 'loose') continue;
    r.ends.forEach((E, e) => {
      if (E.at !== 'paw') return;
      const p = S.players[E.p],
        o = r.ends[1 - e];
      p.end = null;
      p.work = null;
      if (r.lifted && putBack(S, r, e)) return;
      let id = -1;
      S.posts.forEach((q, k) => {
        if (k !== o.post && (id < 0 || dist(p, q) < dist(p, S.posts[id]))) id = k;
      });
      tieEnd(S.posts, r, e, S.posts[id], id);
      Object.assign(E, { at: 'post', p: -1 });
    });
    // an end still on its spool: the stand will do for a post
    for (const E of r.ends) if (E.at === 'stand') E.at = 'post';
    r.knots++;
    measure(S, r);
    settle(S, r);
  }
}
