// How long does a couple have nothing new to look forward to? node tools/games/ribbon-pace.mjs [couples] [seconds in a night]
// New means a spool that comes out, a pair that arrives, or a ribbon finished for the first time.
import { LEVEL, setLevel } from '../../src/level.js';
import * as G from '../../src/games/ribbon/rules.js';
import { aimer } from './ribbon-couple.mjs';
import { play } from './ribbon-play.mjs';
setLevel('ribbon');
const n = +process.argv[2] || 12,
  dayLength = +process.argv[3] || LEVEL.dayLength,
  mid = l => l.sort((a, b) => a - b)[l.length >> 1];
for (const [who, o] of [
  ['quick', { react: 0.4, think: 1.5 }],
  ['ordinary', { react: 1, think: 4 }],
  ['slow', { react: 1.5, think: 7, wobble: 0.5 }],
  ['very slow', { react: 2, think: 11, wobble: 0.6 }],
]) {
  const all = [],
    rest = [],
    gap = [],
    done = [],
    pts = [];
  for (let seed = 1; seed <= n; seed++) {
    let last = 0,
      long = 0;
    const { S } = play({
      lesson: G.create({ dayLength }),
      bots: [0, 1].map(i => aimer(i, { seed, after: 'stay', ...o })),
      secs: 400,
      watch: (S, E) => {
        for (const e of E) {
          if (!/^(spool|pairComes|finished)$/.test(e.type) || S.over) continue;
          long = Math.max(long, S.time - last);
          last = S.time;
        }
      },
    });
    all.push(last);
    rest.push(S.dayLength - last);
    gap.push(long);
    done.push(S.finished);
    pts.push(S.sky.pts);
  }
  console.log(
    `${who}: last new thing at ${mid(all).toFixed(0)} s, then ${mid(rest).toFixed(0)} s without; longest wait before that ${mid(gap).toFixed(0)} s; ${mid(done)} ribbons (fewest ${Math.min(...done)}), ${mid(pts)} points`,
  );
}
