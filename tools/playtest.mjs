import { createSim, step, REGULARS, dropIns } from '../src/sim.js';
import { createBot } from '../src/bot.js';
const roles = ['host', 'herbalist', 'fluffer', 'runner'];
const run = (r, book, v) => {
  const S = createSim({ roles: r, book });
  const b = [createBot(0), createBot(1)];
  const c = {};
  while (!S.over) {
    step(S, [b[0](S), b[1](S)]);
    for (const e of S.events) c[e.type] = (c[e.type] || 0) + 1;
    S.events.length = 0;
    if (v && S.tick % 900 === 0)
      console.log(
        S.time.toFixed(0),
        S.score,
        S.players
          .map(
            p =>
              `${p.x.toFixed(1)},${p.z.toFixed(1)} ${p.item?.kind || '-'} ${p.work?.kind || ''} ${JSON.stringify(p.botGoal?.acts)}`,
          )
          .join(' | '),
        S.guests.map(g => g.species + ':' + g.state).join(' '),
      );
  }
  return { S, c };
};
if (process.argv[2] === '-v') {
  const { S, c } = run((process.argv[3] || 'host,herbalist').split(','), REGULARS, 1);
  console.log(
    c,
    S.score,
    S.served.length,
    S.players.map(p => p.stats),
    S.photos.map(p => p.n),
  );
} else {
  for (const a of roles)
    for (const b of roles) {
      const t = Date.now();
      const { S } = run([a, b], REGULARS);
      console.log(
        a,
        b,
        S.score,
        S.served.length,
        S.photos.map(p => p.n).join(''),
        S.served.filter(g => g.perfect).length,
        Date.now() - t + 'ms',
      );
    }
  const a = run(['host', 'fluffer'], REGULARS).S,
    b = run(['host', 'fluffer'], REGULARS).S;
  console.log('deterministic', a.score === b.score && a.players[0].x === b.players[0].x);
  for (let s = 1; s < 6; s++) {
    const { S } = run(['host', 'fluffer'], dropIns(s));
    console.log('dropin', s, S.score, S.served.length);
  }
}
