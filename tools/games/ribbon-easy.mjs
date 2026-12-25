// What the easy helper is worth beside different people. node tools/games/ribbon-easy.mjs [nights]
import { dist } from '../../src/games/common.js';
import { steer } from '../../src/games/ribbon/steer.js';
import * as G from '../../src/games/ribbon/rules.js';
import { aimer } from './ribbon-couple.mjs';
import { play } from './ribbon-play.mjs';
export const EASY = { think: 1.2, grace: 10, walk: 0.84 };
/** Somebody who takes one end, and from then on does what f says. */
export const starts = make => {
  let took = false;
  const f = make();
  return S => {
    const p = S.players[0];
    if (took || p.end) return ((took = true), f(S));
    const q = S.stands[0];
    if (dist(p, q) < 1) return { a: S.tick % 16 < 8 };
    const u = steer(S, p, q);
    return { mx: u.x, mz: u.z };
  };
};
/** Takes an end, ties it at the first post and then does nothing any more. */
export const oneKnot = () => {
  let done = false;
  return S => {
    const p = S.players[0];
    done ||= p.knots > 0;
    if (done) return {};
    if (p.work) return { a: true };
    const q = p.end ? S.posts[3] : S.stands[0];
    if (dist(p, q) < 0.9) return { a: S.tick % 16 < 8 };
    const u = steer(S, p, q);
    return { mx: u.x, mz: u.z };
  };
};
if (process.argv[1]?.endsWith('ribbon-easy.mjs')) {
  const n = +process.argv[2] || 5,
    line = (who, bots) => {
      const l = [];
      let still = 0,
        few = 9;
      for (let seed = 0; seed < n; seed++) {
        let now = 0;
        const { S } = play({
          seed,
          bots: bots(seed),
          watch: S => {
            const p = S.players[1];
            now = p.speed > 0.3 || p.work ? 0 : now + 1 / 60;
            still = Math.max(still, now);
          },
        });
        l.push(S.score);
        few = Math.min(few, S.finished);
      }
      console.log(who.padEnd(40), l.join(' '), ' fewest ribbons', few, ' helper still', still.toFixed(1));
    },
    first = seed => aimer(0, { seed: seed + 1, react: 1, think: 4, after: 'stay' });
  for (const [name, o] of [
    ['easy', EASY],
    ['steady', { think: 0.5, grace: 5, walk: 0.93 }],
    ['keen', {}],
  ]) {
    line(name + ' + holds an end', () => [starts(() => () => ({})), G.createBot(1, o)]);
    line(name + ' + one knot, then nothing', () => [oneKnot(), G.createBot(1, o)]);
    line(name + ' + somebody who aims', s => [first(s), G.createBot(1, o)]);
  }
  line('somebody who aims, beside nobody', s => [first(s), () => ({})]);
  line('two who aim', s => [first(s), aimer(1, { seed: s + 1, react: 1, think: 4, after: 'stay' })]);
}
