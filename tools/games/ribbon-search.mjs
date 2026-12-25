// How good can a night be? Plans it in several ways, on paper: careless, one good ribbon at a time, and the whole night at once.
// node tools/games/ribbon-search.mjs [seed] [seconds]
import { addRibbon, emptySky, skyOf } from '../../src/games/ribbon/sky.js';
import { SLACK, len, lengthOf, turn } from '../../src/games/ribbon/lines.js';
import { dice } from '../../src/games/common.js';
import { POSTS, RUGS, STANDS, nightOf } from '../../src/games/ribbon/night.js';
/** Every line up to 16 m that can be walked and stays put: each bend a real one, clear of the straight line past it. */
export function allLines(max = 16, most = 6, posts = [...POSTS, ...STANDS]) {
  const out = [];
  const go = (ids, n) => {
    const a = ids[ids.length - 1];
    if (
      ids.length > 1 &&
      (ids[0] < a || ids[0] >= POSTS.length) &&
      (ids[0] < POSTS.length || a < POSTS.length || ids[0] < a)
    )
      if (a < POSTS.length || ids[0] >= POSTS.length) out.push({ ids, n, path: ids.map(i => posts[i]) });
    if (ids.length >= most || (ids.length > 1 && a >= POSTS.length)) return; // a spool stand can only be an end
    for (let k = 0; k < posts.length; k++) {
      if (ids.includes(k)) continue;
      const m = n + len(posts[a], posts[k]);
      if (m > max) continue;
      if (ids.length > 1) {
        const p = posts[ids[ids.length - 2]],
          off = Math.abs(turn(p, posts[k], posts[a])) / len(p, posts[k]);
        if (off < SLACK * 1.1) continue;
      }
      go([...ids, k], m);
    }
  };
  for (let k = 0; k < posts.length; k++) go([k], 0);
  return out;
}
export const rugsOf = night => RUGS.map((q, k) => ({ ...q, c1: night.blankets[k][0], c2: night.blankets[k][1] }));
export const total = (rugs, colors, lines, posts = POSTS) =>
  skyOf(
    posts,
    rugs,
    lines.map((l, i) => ({ id: i, color: colors[i], path: l.path })),
  ).pts;
/** One ribbon after another, each the best of n offered. */
export function greedy(rugs, colors, lines, n, r, posts = POSTS) {
  let sky = emptySky();
  const done = [],
    picks = [];
  colors.forEach((color, id) => {
    let best = null;
    for (let k = 0; k < Math.min(n, lines.length); k++) {
      const l = n >= lines.length ? lines[k] : lines[Math.floor(r() * lines.length)],
        s = addRibbon(posts, rugs, sky, done, { id, color, path: l.path }),
        v = s.pts + r() * 5;
      if (!best || v > best.v) best = { v, s, l };
    }
    sky = best.s;
    done.push({ id, color, path: best.l.path });
    picks.push(best.l);
  });
  return { pts: sky.pts, picks, sky };
}
/** Betters a plan by swapping one ribbon at a time, sometimes for the worse. */
export function anneal(rugs, colors, lines, start, steps, r, posts = POSTS) {
  let cur = start.slice(),
    v = total(rugs, colors, cur, posts),
    best = { pts: v, picks: cur };
  for (let k = 0; k < steps; k++) {
    const T = 45 * (1 - k / steps) + 2,
      i = Math.floor(r() * cur.length),
      next = cur.slice();
    if (r() < 0.6) {
      // a neighbour: shares most of its posts with the line it replaces
      const ids = cur[i].ids;
      let l;
      for (let t = 0; t < 60; t++) {
        l = lines[Math.floor(r() * lines.length)];
        if (l.ids.filter(q => ids.includes(q)).length >= Math.min(2, ids.length - 1)) break;
      }
      next[i] = l;
    } else next[i] = lines[Math.floor(r() * lines.length)];
    const w = total(rugs, colors, next, posts);
    if (w >= v || r() < Math.exp((w - v) / T)) {
      cur = next;
      v = w;
      if (v > best.pts) best = { pts: v, picks: cur };
    }
  }
  return best;
}
const mid = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
if (process.argv[1]?.endsWith('ribbon-search.mjs')) {
  const seed = +process.argv[2] || 0,
    secs = +process.argv[3] || 20,
    night = nightOf(seed),
    rugs = rugsOf(night),
    lines = allLines(),
    easy = lines.filter(l => l.ids.length <= 3),
    r = dice(7);
  console.log(lines.length, 'lines,', easy.length, 'of them easy');
  const show = (name, n, f) => {
    const a = Array.from({ length: n }, f);
    console.log(name.padEnd(34), 'middle', mid(a), 'worst', Math.min(...a), 'best', Math.max(...a));
  };
  show('careless', 200, () => greedy(rugs, night.colors, easy, 1, r).pts);
  show('best of 4 each time', 200, () => greedy(rugs, night.colors, easy, 4, r).pts);
  show('best of 12 each time', 200, () => greedy(rugs, night.colors, easy, 12, r).pts);
  show('best easy line each time', 20, () => greedy(rugs, night.colors, easy, 1e9, r).pts);
  show('best line of all each time', 8, () => greedy(rugs, night.colors, lines, 1e9, r).pts);
  const t0 = process.hrtime.bigint(),
    ran = () => Number(process.hrtime.bigint() - t0) / 1e9,
    found = [];
  while (ran() < secs)
    found.push(anneal(rugs, night.colors, lines, greedy(rugs, night.colors, easy, 12, r).picks, 12000, r));
  found.sort((a, b) => b.pts - a.pts);
  console.log(
    'whole nights:',
    found
      .slice(0, 12)
      .map(q => q.pts)
      .join(' '),
    '... of',
    found.length,
  );
  for (const q of found.slice(0, 3))
    console.log(
      q.pts,
      q.picks.map((l, i) => night.colors[i] + ' ' + l.ids.join('-') + ` (${lengthOf(l.path).toFixed(1)} m)`).join(', '),
    );
}
