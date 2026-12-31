// What does the picture give up, and when? Drives the smoothness keeper with a pretend graphics card and a pretend screen.
import { createSmooth } from '../src/smooth.js';
let now = 0;
Object.defineProperty(globalThis, 'performance', { value: { now: () => now } });
globalThis.document = { hidden: false };
/** cost: ms to draw the whole picture. noise: how much that differs from frame to frame. turn: ms between two pictures the screen can show. */
function run(
  quality,
  {
    cost,
    noise = 2,
    turn = 16.7,
    seconds = 240,
    menus = false,
    jitter = 0,
    auto = true,
    kept = null,
    trial = 0,
    seed = 7,
    every = 30,
  },
) {
  let scale = 1,
    t = 0,
    missed = 0,
    n = 0,
    listened = 0,
    booting = true;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    log = [],
    extras = () => (R.rich ? [0.8, 0.94, 1][R.rich.level] : 1),
    R = {
      rich: quality > 2 ? { level: 2 } : null,
      setScale: v => {
        if (!booting) log.push([t, 'scale']);
        scale = v;
      },
      renderer: {
        getContext: () => ({ readPixels() {}, getExtension: () => null, getParameter: () => 'pretend' }),
        shadowMap: {},
        domElement: {},
        info: { render: {} },
      },
      render: () => (now += trial * scale * scale * extras()),
    },
    s = createSmooth({
      R,
      setFurDetail() {},
      quality,
      auto: () => auto,
      saveQ: (q, more) => log.push([t, 'keep', q, more]),
      state: () => 0,
      kept,
    });
  if (trial) s.trial();
  else s.start();
  const began = s.tier;
  booting = false;
  while (t < seconds) {
    const asks = typeof turn === 'function' ? turn(t) : turn,
      k = typeof cost === 'function' ? cost(t) : cost,
      ms = s.still ? 1 : k * scale * scale * extras() + (rnd() - 0.5) * 2 * noise;
    if (s.still && t > 1 && (!menus || t % every > 2)) listened++;
    let real = Math.max(1, Math.ceil(ms / asks)) * asks;
    if (rnd() < (typeof jitter === 'function' ? jitter(t) : jitter)) real += asks; // something outside the page is in the way
    now += real;
    t += real / 1000;
    if (t > seconds - 20) {
      n++;
      if (real > Math.max(asks, 16.7) * 1.4) missed++;
    }
    s.frame(real / 1000, { sim: 1, ui: 1, draw: 1, photo: 0 }, !menus || t % every > 2);
  }
  const last = log.filter(l => l[1] === 'keep').at(-1),
    said = s.report();
  return {
    level: R.rich?.level,
    tier: s.tier,
    began,
    first: log[0]?.[0].toFixed(0),
    rebuilt: log.filter(l => l[1] === 'scale').length,
    next: last?.[2],
    end: +(missed / n).toFixed(3),
    hz: said.most,
    fps: said.fps,
    listened, // pictures left out in the middle of a day
  };
}
let bad = 0;
const ok = (name, yes, r) => {
  if (!yes) bad++;
  console.log(yes ? 'ok  ' : 'FAIL', name, JSON.stringify(r));
};
let r = run(3, { cost: 12, seconds: 900, menus: true });
ok('a steady showpiece stays as it is', r.level === 2 && !r.rebuilt && r.next === undefined, r);
r = run(3, { cost: 12, seconds: 900, jitter: 0.02 });
ok('a missed frame now and then changes nothing', r.level === 2 && !r.rebuilt, r);
r = run(3, { cost: 15.2, seconds: 60 });
ok(
  'one frame in ten missed: seen within twenty seconds, and the beams alone put it right',
  r.level === 1 && !r.rebuilt && r.first < 20 && r.end < 0.05,
  r,
);
r = run(3, { cost: 17.5, seconds: 60 });
ok('a bad day is put right in the middle of the day', r.rebuilt === 1 && r.end < 0.05 && r.next === 3, r);
r = run(3, { cost: 16.35, noise: 1.5, seconds: 25 });
ok('a mild one costs no pause while playing', !r.rebuilt && r.level === 1, r);
r = run(3, { cost: t => (t < 100 ? 12 : 19), seconds: 200 });
ok('a laptop that warms up after a while', r.first > 100 && r.first < 112 && r.end < 0.05, r);
r = run(3, { cost: 30, menus: true });
ok('every frame takes two turns: that is the picture, not the screen', r.tier >= 2 && r.end < 0.05, r);
r = run(3, { cost: 90 });
ok(
  'far too much for this machine: all of it goes, and the plainer picture next time',
  r.level === 0 && r.tier === 3 && r.next === 2,
  r,
);
r = run(2, { cost: 90 });
ok('the full picture steps down the same way', r.tier === 3 && r.next === 1, r);
r = run(3, { cost: 12, turn: 33.3 });
ok('a screen that only gives 30 a second costs nothing', r.level === 2 && !r.rebuilt && r.hz === 30, r);
r = run(3, { cost: 12, turn: 20 });
ok('nor does a television at 50', r.level === 2 && !r.rebuilt && r.hz === 50, r);
r = run(3, { cost: 14, turn: 8.3 });
ok('nor a screen at 120', r.level === 2 && !r.rebuilt && r.hz === 60, r);
r = run(3, { cost: 12, turn: t => (t > 60 && t < 150 ? 33.3 : 16.7) });
ok('Low Power Mode on for a while', r.level === 2 && !r.rebuilt && r.hz === 60, r);
r = run(3, { cost: 12, jitter: 0.2, menus: true });
ok(
  'trouble a plainer picture cannot help: the sharpness comes back',
  r.level >= 1 && r.tier === 0 && r.next === 3 && r.rebuilt <= 6,
  r,
);
r = run(3, { cost: 25, auto: false });
ok('chosen by hand: nothing changes', r.level === 2 && !r.rebuilt, r);
r = run(3, { cost: 12, auto: false, turn: t => (t < 30 ? 33.3 : 16.7) });
ok('by hand, and plugged in later: the report knows', r.hz === 60, r);
r = run(3, { cost: 52, trial: 52 });
ok(
  'fails at the gate: never the full picture back, and the plainer one next time',
  r.level === 0 && r.tier === 3 && r.next === 2,
  r,
);
r = run(3, { cost: 40, trial: 11.5, kept: { tier: 3, level: 0 } });
ok('begins where the last evening settled', r.began === 3 && r.level === 0 && r.tier === 3, r);
r = run(3, { cost: 54, trial: 20, kept: { tier: 3, level: 0 } });
ok('and stays there when that is not enough either', r.level === 0 && r.tier === 3 && r.next === 2, r);
r = run(2, { cost: 28, kept: { tier: 2 } });
ok('so does the full picture', r.began === 2 && !r.rebuilt && r.end < 0.05, r);
r = run(3, { cost: t => 16 + Math.max(0, t - 60) * 0.045, seconds: 900, menus: true });
ok('getting warmer all evening: down and down, never back up', r.level === 0 && r.tier === 3, r);
r = run(3, { cost: 90 });
ok('nothing left to give: no more listening pauses', r.listened <= 16, r);
r = run(3, { cost: 19, turn: t => (t < 30 ? 33.3 : 16.7), menus: true });
ok('loaded on Low Power Mode, plugged in, too slow: found out at the next menu', r.hz === 60 && r.end < 0.05, r);
let lost = 0;
for (let i = 0; i < 60; i++) {
  r = run(3, { cost: 12, turn: t => (t > 3 + i * 0.27 ? 33.3 : 16.7), seconds: 40 });
  if (r.level < 2 || r.rebuilt || r.hz !== 30) lost++;
}
ok('Low Power Mode switched on at sixty different moments costs nothing', !lost, { lost });
r = run(3, { cost: 12, turn: t => (t % 90 < 45 ? 16.7 : 33.3), seconds: 600 });
ok('nor does switching it on and off all evening', r.level === 2 && !r.rebuilt, r);
// the same evening forty times over, with the luck falling differently: how many went wrong?
const often = (name, most, wrong, opts) => {
  let n = 0;
  for (let i = 1; i <= 40; i++) if (wrong(run(3, { menus: true, every: 240, ...opts, seed: i * 7919 }))) n++;
  ok(name, n <= most, { wrong: n, of: 40 });
};
often('a busy spell, and the machine warms up later: still heard', 0, r => r.end > 0.08, {
  cost: t => (t < 100 ? 11 : 17),
  jitter: t => (t > 10 && t < 70 ? 0.5 : 0),
  every: 90,
  seconds: 600,
});
often('one in 25 missed at random for forty minutes: nothing lost', 2, r => r.level < 2 || r.tier > 0 || r.next === 2, {
  cost: 9,
  jitter: 0.04,
  seconds: 2400,
});
often('a burst of something else every three minutes: never stripped bare', 0, r => r.tier > 1 || r.next === 2, {
  cost: 9,
  jitter: t => (t % 180 < 9 ? 0.15 : 0),
  seconds: 2400,
});
often('one bad minute: the picture comes back', 0, r => r.level < 2 || r.tier > 0, {
  cost: 9,
  jitter: t => (t < 60 ? 0.3 : 0),
  seconds: 2700,
});
often('Low Power Mode in the middle of a day, with the odd missed frame', 2, r => r.level < 2 || r.tier > 0, {
  cost: 12,
  turn: t => (t > 60 ? 33.3 : 16.7),
  jitter: 0.02,
  seconds: 120,
});
often('one turn, two or three, all mixed up: put right within a minute', 0, r => r.end > 0.05, {
  cost: 32,
  noise: 4,
  seconds: 80,
});
often('a step given back too early is not tried over and over', 0, r => r.rebuilt > 5, { cost: 17.6, seconds: 3600 });
process.exit(bad ? 1 : 0);
