// Lets helpers play whole nights and says how they went. node tools/games/ribbon-play.mjs [seeds] [verbose]
import { setLevel } from '../../src/level.js';
import * as G from '../../src/games/ribbon/rules.js';
setLevel('ribbon');
export function play({ seed = 0, traits = [], bots, secs = 260, watch, lesson } = {}) {
  const S = lesson || G.create({ seed, traits }),
    b = bots || [G.createBot(0), G.createBot(1)],
    still = [0, 0],
    out = { S, still: 0, slow: 0, loud: {} };
  for (let t = 0; t < secs * 60 && !S.over; t++) {
    const t0 = performance.now(),
      I = b.map(f => f(S) || {});
    out.slow = Math.max(out.slow, performance.now() - t0);
    G.step(S, I);
    S.players.forEach((p, i) => {
      still[i] = p.speed > 0.3 || p.work ? 0 : still[i] + 1 / 60;
      if (still[i] > out.still) Object.assign(out, { still: still[i], who: i, when: S.time });
    });
    for (const e of S.events) out.loud[e.type] = (out.loud[e.type] || 0) + 1;
    watch?.(S, S.events);
    S.events.length = 0;
  }
  return out;
}
if (process.argv[1]?.endsWith('ribbon-play.mjs')) {
  const n = +process.argv[2] || 6;
  for (let seed = 0; seed < n; seed++) {
    let last = 0;
    const o = play({
      seed,
      watch: (S, E) => {
        if (process.argv[3])
          for (const e of E)
            if (/take|tied|finished|asleep|lift|back|catch|free|rung|petted|hipaw|less/.test(e.type))
              console.log(S.time.toFixed(1), e.type, `p${e.p}`, e.color || '', e.post ?? '', e.gain ?? e.rug ?? '');
        if (S.finished === S.ribbons.length && !last) last = [S.time, S.score];
      },
    });
    const S = o.S;
    console.log(
      seed,
      'score',
      S.score,
      'at',
      S.time.toFixed(0),
      'all tied',
      last && last[0].toFixed(0),
      last[1],
      'pairs',
      S.sky.asleep.length,
      'stars',
      S.sky.stars.length,
      'still',
      o.still.toFixed(1),
      'p' + o.who,
      '@' + o.when?.toFixed(0),
      'slowest tick',
      o.slow.toFixed(1),
      'ms',
    );
  }
}
