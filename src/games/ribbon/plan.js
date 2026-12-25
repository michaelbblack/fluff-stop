// Thinking ahead by one ribbon, for the helper and the hints: walk an end about on paper and see what the sky would say.
import { anchorOf, copyOf, len, lengthOf, moveEnd, pathOf, tieEnd, tighten, turn } from './lines.js';
import { laid, spotAt, worth } from './ends.js';
import { addRibbon, skyOf } from './sky.js';
/** A quick way to ask what ribbon r is worth along a path. A new one only ever adds to the sky, so the rest is worked out once. */
function judge(S, r) {
  if (r.set) return path => worth(S, r, path, r.reach);
  const rest = laid(S),
    sky = skyOf(S.posts, S.rugs, rest);
  return path => {
    const s = addRibbon(S.posts, S.rugs, sky, rest, { id: r.id, color: r.color, path, reach: r.reach });
    return { gain: s.pts - sky.pts, sleeps: s.asleep.slice(sky.asleep.length), wakes: [] };
  };
}
const flat = path => path.map(q => ({ x: q.x, z: q.z }));
/** Walks end e of c straight to post id and ties it there. False if the ribbon does not reach. */
function tieOn(S, c, e, id, max, last = true) {
  tieEnd(S.posts, c, e, spotAt(S, id), id);
  if (last) tighten(S.posts, c);
  return lengthOf(pathOf(S.posts, c)) <= max - 0.2;
}
const paper = r => ({ ...copyOf(r), max: r.max });
function* routes(S, r, e, plain) {
  const from = r.ends[e],
    a = anchorOf(S.posts, r, e),
    taken = r.ends[1 - e].post;
  for (let id = 0; id < S.posts.length; id++) if (id !== taken) yield { points: [], id, via: -1 };
  if (plain) return;
  for (let v = 0; v < S.posts.length; v++) {
    const q = S.posts[v],
      d = len(a, q);
    if (v === taken || d < 1 || d > r.max - 2) continue;
    const ux = (q.x - a.x) / d,
      uz = (q.z - a.z) / d;
    for (const s of [1, -1]) {
      const p = { x: q.x - uz * s * 0.85 + ux * 0.25, z: q.z + ux * s * 0.85 + uz * 0.25 };
      if (p.z < -4.7 || p.z > 5 || Math.abs(p.x) > 8.9 || len(from, p) < 0.5) continue;
      for (let id = 0; id < S.posts.length; id++) {
        // round the post means: past it on one side, then away to the other
        if (id === taken || id === v || Math.sign(turn(a, q, S.posts[id])) === s) continue;
        if (d + len(q, S.posts[id]) > r.max) continue;
        yield { points: [p], id, via: v };
      }
    }
  }
}
const stroll = (from, way, to) => [...way, to].reduce((n, q, i, l) => n + len(i ? l[i - 1] : from, q), 0);
/** The best place for end e when the other end is where it will stay: {points, id, via, gain, sleeps}. plain: without walking round anything. dream: how much more a pair is worth than its points. */
export function lastEnd(S, r, e, plain = false, dream = 0) {
  const of = judge(S, r),
    seen = new Map();
  let best = null,
    past = null, // the point walked to last, and how the ribbon lay there: many routes share it
    lay = null;
  for (const w of routes(S, r, e, plain)) {
    const q = w.points[0];
    if (q && q !== past) {
      past = q;
      lay = paper(r);
      moveEnd(S.posts, lay, e, q.x, q.z);
      if (lengthOf(pathOf(S.posts, lay)) > r.max - 0.5) lay = null;
    }
    if (q && !lay) continue;
    const c = paper(q ? lay : r);
    if (!tieOn(S, c, e, w.id, r.max)) continue;
    // many ways round come to the same line
    const same = w.id + ':' + c.bends.map(b => b.post).join(),
      u = seen.get(same) || of(flat(pathOf(S.posts, c))),
      v =
        u.gain -
        stroll(r.ends[e], w.points, S.posts[w.id]) * 0.8 +
        (dream && dream * (u.sleeps.length - u.wakes.length));
    seen.set(same, u);
    if (!best || v > best.v) best = { ...w, v, gain: u.gain, sleeps: u.sleeps, wakes: u.wakes };
  }
  return best;
}
/** The best place for end e while the other is still loose: the post with the most promise for whoever has the other end. */
export function firstEnd(S, r, e) {
  const of = judge(S, r);
  let best = null;
  for (let id = 0; id < S.posts.length; id++) {
    if (r.ends[1 - e].post === id) continue;
    const c = paper(r);
    if (!tieOn(S, c, e, id, r.max, false)) continue;
    const far = stroll(r.ends[e], [], S.posts[id]);
    for (let to = 0; to < S.posts.length; to++) {
      if (to === id) continue;
      const k = paper(c);
      if (!tieOn(S, k, 1 - e, to, r.max)) continue;
      const u = of(flat(pathOf(S.posts, k))),
        v = u.gain - far * 1.5;
      if (!best || v > best.v) best = { points: [], id, via: -1, to, v, gain: u.gain, sleeps: u.sleeps };
    }
  }
  return best;
}
/** Where to go with end e as things stand. A helper with the other end says where it is going, so that much is known. */
export function planFor(S, r, e, plain) {
  const o = r.ends[1 - e];
  if (o.at === 'post') return lastEnd(S, r, e, plain);
  const aim = o.at === 'paw' ? S.players[o.p].aim : null;
  if (aim === null) return firstEnd(S, r, e);
  const c = paper(r);
  if (!tieOn(S, c, 1 - e, aim, r.max, false)) return firstEnd(S, r, e);
  c.ends[1 - e].at = 'post';
  return lastEnd(S, { ...r, ...c }, e, plain) || firstEnd(S, r, e);
}
/**
 * Looks for tied ends that would be better off somewhere else, a few at a time so that nobody notices the thinking.
 * may(S, r, e): which ends may be moved. Gives a list, one end for each ribbon and the best first: [{r, e, plan}], or null while still looking.
 */
export function mender(least, may = () => true, plain = false, dream = 0) {
  let sky = null,
    k = 0,
    found = [];
  return (S, n) => {
    if (sky !== S.sky) {
      sky = S.sky;
      k = 0;
      found = [];
    }
    for (; n > 0 && k < S.ribbons.length * 2; k++) {
      const r = S.ribbons[k >> 1],
        e = k & 1;
      if (r.state !== 'done' || !may(S, r, e)) continue;
      n--;
      const plan = lastEnd(S, r, e, plain, dream);
      if (!plan || plan.gain < least || plan.wakes.length) continue;
      const twin = found.find(q => q.r === r.id);
      if (!twin) found.push({ r: r.id, e, plan });
      else if (plan.gain > twin.plan.gain) Object.assign(twin, { e, plan });
    }
    if (k < S.ribbons.length * 2) return null;
    return found.sort((a, b) => b.plan.gain - a.plan.gain || a.r - b.r);
  };
}
