// plays the how-to-play demo without graphics: every scripted press must land, every step must finish, and seeking must agree
import { LEVEL } from '../src/level.js';
import { createDemo, BEATS } from '../src/demo.js';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
const D = createDemo();
let n = 0,
  at = 0,
  b = -1,
  evs = {},
  perfect = null,
  start = [];
const lost = new Set();
while (!D.done && n < 60 * 200) {
  if (D.beat !== b) {
    if (b >= 0) console.log(`  ${b} ${BEATS[b].t}: ${((n - at) / 60).toFixed(1)}s`);
    b = D.beat;
    at = n;
    start[b] = n;
  }
  D.tick(() => {});
  n++;
  if (D.lost) lost.add(D.lost);
  for (const e of D.S.events) {
    evs[b + e.type] = 1;
    if (e.type === 'out' && b === 5) perfect = e.perfect;
  }
  if (b === 8 && D.S.photos.length && !D.pip) D.pip = D.S.score;
  D.S.events.length = 0;
}
console.log('length', (n / 60).toFixed(1) + 's', 'one visit', D.pip, 'day', D.dayScore);
ok('no missed presses ' + [...lost], !lost.size);
ok('reaches the end', D.done);
ok('left while glowing', perfect === true);
ok('one visit scores in full', D.pip >= 240);
ok('fast day earns four stars', D.dayScore >= LEVEL.stars[3]);
ok('under 100 s', n < 6000);
for (const e of ['1invite', '2pressDone', '2pour', '3splash', '4weaveDone', '6floof', '7crown', '8photo'])
  ok('shows ' + e, evs[e]);
const E = createDemo();
E.seek(6);
ok('jump forward', E.beat === 6 && !E.lost);
E.seek(3);
ok('jump back', E.beat === 3 && !E.lost);
E.seek(9);
ok('jump to fast day', E.beat === 9);
E.seek(8);
ok('and back', E.beat === 8 && E.S.guests.length === 1);
process.exit(f ? 1 : 0);
