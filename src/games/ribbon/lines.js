// How a ribbon lies: a taut line between two ends that bends round the posts it was walked past.
// A ribbon here is { ends: [{x, z, post}, {x, z, post}], bends: [{post, side}], near: [{post, was, e}] }.
// near: posts the line has just passed over, but not far enough yet. e: whose walking did it.
export const CATCH = 0.5, // how far past a post the line has to be before it catches
  SLACK = 0.7, // a finished line pulls straight past a post that bends it by less than this
  TOUCH = 0.3; // a line this close to a post lies against it, and lights it
export const len = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2);
/** Which side of a→b the point c is on, and by how much. */
export const turn = (a, b, c) => (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
/** How far along a→b the point nearest to q is (0..1 is between them), and how far off the line q lies. */
function beside(a, b, q) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    l2 = dx * dx + dz * dz;
  if (l2 < 1e-9) return { t: -1, d: 0 };
  return { t: ((q.x - a.x) * dx + (q.z - a.z) * dz) / l2, d: turn(a, b, q) / Math.sqrt(l2) };
}
export const pathOf = (posts, r) => [r.ends[0], ...r.bends.map(b => posts[b.post]), r.ends[1]];
export function lengthOf(path) {
  let n = 0;
  for (let i = 1; i < path.length; i++) n += len(path[i - 1], path[i]);
  return n;
}
/** The point the walker's end pulls against: the nearest bend, or the other end. */
export const anchorOf = (posts, r, e) =>
  r.bends.length ? posts[r.bends[e ? r.bends.length - 1 : 0].post] : r.ends[1 - e];
export const copyOf = r => ({
  ends: r.ends.map(q => ({ ...q })),
  bends: r.bends.map(q => ({ ...q })),
  near: r.near.map(q => ({ ...q })),
});

/** Moves one end to x, z. Bends let go when the line straightens, and form when it has gone clearly past a post. Returns what changed. */
export function moveEnd(posts, r, e, x, z, skip = -1) {
  const E = r.ends[e],
    n = Math.max(1, Math.ceil(Math.sqrt((x - E.x) ** 2 + (z - E.z) ** 2) / 0.2)),
    x0 = E.x,
    z0 = E.z,
    news = [];
  for (let k = 1; k <= n; k++) slide(posts, r, e, x0 + ((x - x0) * k) / n, z0 + ((z - z0) * k) / n, skip, news);
  return news;
}
function slide(posts, r, e, x, z, skip, news) {
  const E = r.ends[e],
    old = { x: E.x, z: E.z };
  let freed = -1;
  E.x = x;
  E.z = z;
  // walked back: the last bend lets go
  while (r.bends.length) {
    const i = e ? r.bends.length - 1 : 0,
      b = r.bends[i],
      q = posts[b.post],
      pre = r.bends.length > 1 ? posts[r.bends[e ? i - 1 : 1].post] : r.ends[1 - e],
      t = (e ? turn(pre, q, E) : turn(E, q, pre)) * b.side;
    if (t > 0) break;
    if ((q.x - pre.x) * (E.x - q.x) + (q.z - pre.z) * (E.z - q.z) < 0) {
      b.side = -b.side; // more than half way round: it reads as a bend the other way, so nothing ever winds up
      break;
    }
    r.bends.splice(i, 1);
    freed = b.post;
    news.push({ type: 'free', post: b.post });
  }
  const from = anchorOf(posts, r, e),
    here = r.bends.length ? r.bends[e ? r.bends.length - 1 : 0].post : r.ends[1 - e].post;
  // Has the line passed over a post just now? Always looked at from the first end to the second, so either walker agrees.
  const line = q => (e ? beside(from, E, q) : beside(E, from, q));
  // Each end minds the posts along its own stretch. With no bend in between both have the same stretch.
  const mine = k => k.e === e || !r.bends.length;
  if (freed >= 0) r.near = r.near.filter(k => !mine(k) || justPast(k, line(posts[k.post])));
  const dx = E.x - from.x,
    dz = E.z - from.z,
    far2 = (dx * dx + dz * dz) * 0.07;
  posts.forEach((q, id) => {
    // most posts are nowhere near the line, and this is asked very often
    const off = dx * (q.z - from.z) - dz * (q.x - from.x);
    if (off * off > far2 || id === here || id === freed || id === skip) return;
    const now = line(q);
    // one step sweeps no further than its own length: a post further off did not go by, the line only swung away from it
    if (now.t <= 0 || now.t >= 1 || Math.abs(now.d) > 0.25) return;
    const was = Math.sign(e ? turn(from, old, q) : turn(old, from, q));
    if (was && Math.sign(now.d) === -was && !r.near.some(k => k.post === id && mine(k)))
      r.near.push({ post: id, was, e });
  });
  let far = null;
  r.near = r.near.filter(k => {
    if (!mine(k)) return true;
    if (k.post === here || k.post === skip) return false;
    const { t, d } = line(posts[k.post]);
    if (t <= 0 || t >= 1 || d * k.was >= 0) return false;
    if (Math.abs(d) >= CATCH && (!far || Math.abs(d) > far.d)) far = { d: Math.abs(d), k };
    return true;
  });
  if (!far) return;
  const shared = !r.bends.length;
  r.near = r.near.filter(k => k !== far.k);
  r.bends.splice(e ? r.bends.length : 0, 0, { post: far.k.post, side: far.k.was });
  news.push({ type: 'catch', post: far.k.post });
  const q = posts[far.k.post];
  // the line pulls from the new bend now, and so does what was one stretch with it
  r.near = r.near.filter(k => {
    const p = posts[k.post];
    if (k.e === e) return justPast(k, e ? beside(q, E, p) : beside(E, q, p));
    return !shared || justPast(k, e ? beside(from, q, p) : beside(q, from, p));
  });
}
/** When the line pulls from somewhere else, only posts it is still just past may catch, or one far off to the side would. */
const justPast = (k, { t, d }) => t > 0 && t < 1 && d * k.was < 0 && Math.abs(d) < CATCH;
/** With both ends tied the ribbon pulls tight: bends that hardly bend it slip off, the slightest first. */
export function tighten(posts, r) {
  for (;;) {
    const path = pathOf(posts, r);
    let low = SLACK,
      at = -1;
    r.bends.forEach((b, i) => {
      const { t, d } = beside(path[i], path[i + 2], path[i + 1]);
      if (t > 0 && t < 1 && Math.abs(d) < low) {
        low = Math.abs(d);
        at = i;
      }
    });
    if (at < 0) return;
    r.bends.splice(at, 1);
  }
}
/** Puts an end on a post (or a spool stand: id below 0). The post is the end of the line then, not a bend in it. */
export function tieEnd(posts, r, e, spot, id) {
  moveEnd(posts, r, e, spot.x, spot.z, id);
  Object.assign(r.ends[e], { post: id, x: spot.x, z: spot.z });
  while (r.bends.length && r.bends[e ? r.bends.length - 1 : 0].post === id)
    r.bends.splice(e ? r.bends.length - 1 : 0, 1);
  r.near = [];
}
/** Every post a line lies against, in no particular order. */
export function touching(posts, path) {
  const out = [];
  posts.forEach((q, id) => {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      // far off to one side: no need to work it out
      if (Math.min(a.x, b.x) - q.x > TOUCH || q.x - Math.max(a.x, b.x) > TOUCH) continue;
      if (Math.min(a.z, b.z) - q.z > TOUCH || q.z - Math.max(a.z, b.z) > TOUCH) continue;
      const { t, d } = beside(a, b, q);
      if ((t > 0 && t < 1 && Math.abs(d) <= TOUCH) || len(a, q) < 0.01 || len(b, q) < 0.01) {
        out.push(id);
        break;
      }
    }
  });
  return out;
}
/** Where a-b and c-d cross, or null. */
export function crossing(a, b, c, d) {
  const p = turn(a, b, c),
    q = turn(a, b, d),
    s = turn(c, d, a),
    t = turn(c, d, b);
  if (p * q >= 0 || s * t >= 0) return null;
  const k = s / (s - t);
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k };
}
