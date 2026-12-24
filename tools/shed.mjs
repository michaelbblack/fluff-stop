// What does the picture give up, and when? Drives the smoothness keeper with invented frame times.
import { createSmooth } from '../src/smooth.js';
const run = (quality, ms, seconds, playing = true) => {
  const log = [],
    R = { rich: quality > 2 ? { level: 2 } : null, setScale: v => log.push('scale ' + v) },
    s = createSmooth({
      R,
      setFurDetail() {},
      quality,
      auto: () => true,
      saveQ: q => log.push('next time ' + q),
      state: () => 0,
    });
  globalThis.document = { hidden: false };
  for (let t = 0; t < seconds; t += ms / 1000) {
    s.frame(ms / 1000, { sim: 1, ui: 1, draw: 1, photo: 0 }, playing || t % 30 > 1); // a menu now and then
  }
  return { log, level: R.rich?.level, tier: s.tier };
};
let bad = 0;
const ok = (name, yes, r) => {
  if (!yes) bad++;
  console.log(yes ? 'ok  ' : 'FAIL', name, JSON.stringify(r));
};
let r = run(3, 16.7, 600);
ok('a steady showpiece stays as it is', r.level === 2 && !r.log.length, r);
r = run(3, 25, 20);
ok('warm laptop, mid-day: beams go, nothing is rebuilt', r.level === 1 && !r.log.length, r);
r = run(3, 25, 400, false);
ok(
  'still slow: sharpness steps down at menus, reflections last',
  r.level === 0 && r.tier === 3 && r.log.filter(x => x === 'next time 2').length === 1,
  r,
);
r = run(2, 25, 400, false);
ok('the full picture steps down as before', r.tier === 3 && r.log.includes('next time 1'), r);
process.exit(bad ? 1 : 0);
