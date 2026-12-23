// How much does each cat's gift matter? Average bot score over drop-in days, against plain staff. (Bots never hop the stream, so Kiko reads as neutral here.)
import { createSim, step, dropIns } from '../src/sim.js';
import { createBot } from '../src/bot.js';
const day = (traits, seed) => {
  const S = createSim({ traits, book: dropIns(seed) }),
    b = [createBot(0), createBot(1)];
  while (!S.over) {
    step(S, [b[0](S), b[1](S)]);
    S.events.length = 0;
  }
  return S.score;
};
const n = +process.argv[2] || 24;
for (const t of [
  [],
  ['bee', null],
  [null, 'bee'],
  ['pj', null],
  [null, 'pj'],
  ['kiko', null],
  ['bee', 'pj'],
  ['pj', 'bee'],
]) {
  const a = Array.from({ length: n }, (_, i) => day(t, 100 + i)),
    m = a.reduce((x, y) => x + y) / n,
    se = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / n / (n - 1));
  console.log((t.map(x => x || '-').join('+') || 'plain').padEnd(10), m.toFixed(0), '±', se.toFixed(0));
}
