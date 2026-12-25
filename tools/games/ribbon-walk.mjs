// Two people with a plan: they walk every ribbon of it with the stick and the A button, a little unsteadily, in the real rules.
// node tools/games/ribbon-walk.mjs
import { setLevel } from '../../src/level.js';
import { dice, dist } from '../../src/games/common.js';
import { steer } from '../../src/games/ribbon/steer.js';
setLevel('ribbon');
/** The best night found on paper for the regular ribbons with posts only as ends (ribbon-search.mjs; 980), in the order they are drawn. */
export const PLAN = [
  [6, 1, 0, 4],
  [11, 7, 12],
  [1, 8, 12],
  [2, 9],
  [3, 5, 6, 2],
  [3, 10, 11],
  [8, 9, 10],
  [10, 7, 13],
];
/** wobble: how far the stick wanders off, in radians. slow: a pause before each job, in seconds. */
export function walkers(plan, { wobble = 0, slow = 0, seed = 3, bell = true } = {}) {
  const r = dice(seed),
    st = [0, 1].map(() => ({ job: null, wait: 0, k: 0, off: 0 }));
  return [0, 1].map(i => S => {
    const I = { mx: 0, mz: 0, a: false },
      p = S.players[i],
      m = st[i],
      P = id => (id < 14 ? S.posts[id] : S.stands[id - 14]);
    if (p.work) return { ...I, a: true };
    if (m.wait > 0) return ((m.wait -= 1 / 60), I);
    if (S.tick % 20 === 0) m.off = (r() - 0.5) * 2 * wobble;
    const tap = () => ((I.a = S.tick % 16 < 8), I),
      go = (q, stop) => {
        if (dist(p, q) <= stop) return true;
        const u = steer(S, p, q),
          a = Math.atan2(u.x, u.z) + m.off;
        I.mx = Math.sin(a);
        I.mz = Math.cos(a);
        return false;
      };
    const n = S.ribbons.findIndex(q => q.state !== 'done');
    if (n < 0) {
      if (bell && go({ x: S.bell.x + i, z: S.bell.z + 0.4 }, 0.4) && !i) tap();
      return I;
    }
    const R = S.ribbons[n],
      ids = plan[n],
      tied = R.ends.some(e => e.at === 'post');
    if (m.n !== n) {
      m.n = n;
      m.k = 0;
      m.t = 0;
      m.past = false;
      m.wait = slow * (0.5 + r());
      return I;
    }
    // the first of them anchors, the other one starts beside the anchor and walks the line
    if (!p.end) {
      if (i === 0 && tied) return (go(P(ids[ids.length - 1]), 1.6), I);
      if (go(S.stands[n % 2], 0.95) && S.stands[n % 2].ribbon === n && (i === 0 || R.ends[0].at !== 'stand')) tap();
      return I;
    }
    if (i === 0) return go(P(ids[0]), 0.75) ? tap() : I;
    if (m.k === 0) {
      if (go(P(ids[0]), 1.1) && tied) m.k = 1;
      return I;
    }
    const q = P(ids[m.k]);
    if (m.k === ids.length - 1) return go(q, 0.75) ? tap() : I;
    // past the post on the side away from where the line goes next
    const a = P(ids[m.k - 1]),
      b = P(ids[m.k + 1]),
      d = dist(a, q),
      ux = (q.x - a.x) / d,
      uz = (q.z - a.z) / d,
      s = Math.sign(ux * (b.z - q.z) - uz * (b.x - q.x)) || 1,
      at = (out, on) => ({ x: q.x + uz * s * out + ux * on, z: q.z - ux * s * out + uz * on });
    // then round behind it, until the line has clearly gone over it
    m.t = (m.t || 0) + 1 / 60;
    if (go(m.past ? at(-0.8, 0.7) : at(0.85, 0.5), 0.25) || m.t > 4) {
      m.t = 0;
      if (m.past) m.k++;
      m.past = !m.past;
    }
    return I;
  });
}
if (process.argv[1]?.endsWith('ribbon-walk.mjs')) {
  const { play } = await import('./ribbon-play.mjs');
  for (const o of [{}, { wobble: 0.3 }, { wobble: 0.6, slow: 1 }, { wobble: 0.9, slow: 3, seed: 5 }]) {
    const at = [],
      q = play({
        bots: walkers(PLAN, o),
        watch: (S, E) => E.forEach(e => e.type === 'finished' && at.push(S.time.toFixed(0))),
      }),
      S = q.S;
    console.log(
      JSON.stringify(o),
      'score',
      S.score,
      'sky',
      S.sky.pts,
      'at',
      S.time.toFixed(1),
      'ribbons at',
      at.join(' '),
    );
    console.log(
      '  ',
      S.ribbons
        .map(r => [r.ends[0].post, ...r.bends.map(b => b.post), r.ends[1].post].join('-') + ' ' + r.length.toFixed(1))
        .join(', '),
    );
  }
}
