// First-timers who know one thing: two colors have to cross over the rug that wants them. They aim straight lines by eye, a little clumsily.
// node tools/games/ribbon-couple.mjs [nights] [couples]
import { setLevel } from '../../src/level.js';
import { dice, dist } from '../../src/games/common.js';
import { steer } from '../../src/games/ribbon/steer.js';
import * as G from '../../src/games/ribbon/rules.js';
import { play } from './ribbon-play.mjs';
setLevel('ribbon');
/** How far q is from the line a-b, or far if it is not beside it. */
const off = (a, b, q) => {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    l = dx * dx + dz * dz,
    t = ((q.x - a.x) * dx + (q.z - a.z) * dz) / l;
  return t < 0.05 || t > 0.95 ? 9 : dist({ x: a.x + dx * t, z: a.z + dz * t }, q);
};
export function aimer(i, { seed = 1, react = 0.4, wobble = 0.35, think = 1.5, after = 'ring' } = {}) {
  const r = dice(seed * 31 + i);
  let turn = 0,
    wait = react,
    goal = null,
    key = '',
    busy = false,
    t = 0;
  return S => {
    const I = {},
      p = S.players[i];
    if (S.tick % 24 === 0) turn = (r() - 0.5) * 2 * wobble;
    if (p.work) return ((busy = true), { a: true });
    if (busy) {
      busy = false;
      wait = react;
    }
    if (wait > 0) return ((wait -= 1 / 60), I);
    t += 1 / 60;
    const tap = () => ({ a: S.tick % 16 < 8 }),
      go = (q, stop) => {
        if (dist(p, q) <= stop) return true;
        const u = steer(S, p, q),
          a = Math.atan2(u.x, u.z) + turn;
        I.mx = Math.sin(a);
        I.mz = Math.cos(a);
        return false;
      };
    if (!p.end) {
      key = '';
      const e = S.stands
        .filter(q => S.ribbons[q.ribbon]?.ends.some(k => k.at === 'stand'))
        .sort((a, b) => dist(p, a) - dist(p, b))[0];
      if (e) return go(e, 0.95) ? tap() : I;
      return S.bell.open && after === 'ring' && go(S.bell, 1.1) ? tap() : I;
    }
    const R = S.ribbons[p.end.r],
      o = R.ends[1 - p.end.e],
      k = [p.end.r, p.end.e, o.at, o.post].join();
    if (k !== key) {
      key = k;
      t = 0;
      wait = think * (0.5 + r());
      const l = [];
      for (const q of S.rugs) {
        if (q.asleep || (q.c1 !== R.color && q.c2 !== R.color)) continue;
        const other = q.c1 === R.color ? q.c2 : q.c1,
          half = S.ribbons.some(
            n => n.color === other && n.set?.path.some((a, j) => j && off(n.set.path[j - 1], a, q) < 0.9),
          );
        S.posts.forEach((a, m) =>
          S.posts.forEach((b, n) => {
            if (m === n || (o.at === 'post' && o.post >= 0 && o.post !== n)) return;
            const d = dist(a, b);
            if (d < 3 || d > 14 || off(a, b, q) > 0.8) return;
            l.push([dist(p, a) + r() * 4 - (half ? 15 : 0), m]);
          }),
        );
      }
      l.sort((a, b) => a[0] - b[0]);
      goal = l.length ? l[0][1] : Math.floor(r() * 14);
      if (goal === o.post) goal = (goal + 1) % 14;
      return I;
    }
    if (go(S.posts[goal], 0.8) || t > 6) {
      if (p.spot !== null) return tap();
      if (t > 7) {
        goal = Math.floor(r() * 14);
        t = 0;
      }
    }
    return I;
  };
}
/** How a number of such couples get on with one night. */
export function couples(n, make) {
  const out = [];
  for (let seed = 1; seed <= n; seed++) {
    let first = null;
    const { S } = play({
      lesson: make(),
      bots: [0, 1].map(i => aimer(i, { seed })),
      watch: (S, E) => E.forEach(e => e.type === 'asleep' && (first ??= S.time)),
    });
    out.push({ first, pts: S.sky.pts, time: S.time });
  }
  const mid = f => out.map(f).sort((a, b) => a - b)[n >> 1];
  return { none: out.filter(q => q.first === null).length / n, first: mid(q => q.first ?? 999), pts: mid(q => q.pts) };
}
if (process.argv[1]?.endsWith('ribbon-couple.mjs'))
  for (let seed = 0; seed <= (+process.argv[2] || 5); seed++) {
    const q = couples(+process.argv[3] || 30, () => G.create({ seed }));
    console.log(
      `night ${seed}: no pair at all ${(q.none * 100).toFixed(0)}%, first pair at ${q.first.toFixed(0)} s, ${q.pts} points`,
    );
  }
