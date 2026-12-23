// How crowded a day feels at three skill levels. think = seconds of hesitation before each new action. GARDEN=id picks the garden. SRC=dir compares another build.
import path from 'path';
const d = path.resolve(process.env.SRC || 'src');
const { createSim, step, dropIns, REGULARS } = await import(d + '/sim.js'),
  { createBot } = await import(d + '/bot.js'),
  { setLevel } = await import(d + '/level.js');
setLevel(process.env.GARDEN || 'springs');
const day = (think, book, roles) => {
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647,
    S = createSim({ roles, book }),
    b = [0, 1].map(i => createBot(i)),
    hold = [0, 0];
  const here = [],
    lost = [];
  let hearts = 0;
  while (!S.over) {
    const I = b.map((f, i) => {
      const p = S.players[i];
      if (hold[i] > 0 && !p.work) {
        hold[i]--;
        return {};
      }
      const o = f(S);
      if (o.a || o.x) hold[i] = Math.round(think * (0.5 + r()) * 60);
      return o;
    });
    step(S, I);
    for (const e of S.events)
      if (e.type === 'heartDown') {
        hearts++;
        lost.push(S.time);
      }
    S.events.length = 0;
    if (S.tick % 1800 === 0) here.push(S.guests.filter(g => !['wave', 'leave', 'gone'].includes(g.state)).length);
  }
  return { here, hearts, score: S.score, n: S.served.length, late: Object.values(S.late).reduce((x, y) => x + y, 0) };
};
const R = [
    ['host', 'herbalist'],
    ['host', 'fluffer'],
    ['herbalist', 'fluffer'],
    ['host', 'runner'],
    ['herbalist', 'runner'],
  ],
  B = [REGULARS, ...[1, 2, 3].map(dropIns)];
for (const [n, t] of [
  ['new', 3.2],
  ['getting it', 1.4],
  ['good', 0],
]) {
  const a = R.flatMap(r => B.map(b => day(t, b, r))),
    av = f => a.reduce((x, y) => x + f(y), 0) / a.length;
  console.log(
    n.padEnd(11),
    'guests at 0:30..4:00',
    a[0].here.map((_, i) => av(x => x.here[i]).toFixed(1)).join(' '),
    '| hearts lost',
    av(x => x.hearts).toFixed(1),
    '| mishaps',
    av(x => x.late).toFixed(1),
    '| served',
    av(x => x.n).toFixed(1),
    '| score',
    av(x => x.score) | 0,
    `(${Math.min(...a.map(x => x.score))}-${Math.max(...a.map(x => x.score))})`,
  );
}
