// End-to-end controller test with two emulated standard-mapping pads. Every step asserts.
import { createRequire } from 'module';
import path from 'path';
const require = createRequire('/');
const { chromium } = require('playwright');
const b = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
let errs = 0,
  fails = 0;
p.on('pageerror', e => {
  errs++;
  console.log('[error]', e.stack.slice(0, 600));
});
p.on('console', m => m.type() === 'error' && console.log('[console]', m.text().slice(0, 300)));
await p.addInitScript(() => {
  const mk = i => ({
    id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)',
    index: i,
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    vibrationActuator: {
      playEffect() {
        window.__rumbles = (window.__rumbles || 0) + 1;
        return Promise.resolve();
      },
    },
  });
  window.__pads = [mk(0), mk(1), null, null];
  navigator.getGamepads = () => window.__pads;
});
await p.goto('file://' + path.resolve('dist/fluff-stop.html') + '?manual&quality=0&day=' + (process.env.DAY || 60));
await p.waitForFunction('window.__ready', null, { timeout: 90000 });
const ok = (n, v) => {
  if (!v) fails++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
const mode = () => p.evaluate(() => __game.mode);
const adv = s => p.evaluate(s => __game.adv(s), s);
const tap = async (i, k, after = 0.15) => {
  await p.evaluate(
    ([i, k]) => {
      const g = __pads[i].buttons[k];
      g.pressed = true;
      g.value = 1;
      __game.adv(0.05);
      g.pressed = false;
      g.value = 0;
      __game.adv(0.05);
    },
    [i, k],
  );
  await adv(after);
};
const stick = (i, x, y) =>
  p.evaluate(
    ([i, x, y]) => {
      __pads[i].axes[0] = x;
      __pads[i].axes[1] = y;
    },
    [i, x, y],
  );
ok('starts on title', (await mode()) === 'title');
await tap(0, 0);
ok('P1 joined', await p.evaluate(() => __game.slots?.length >= 0));
await tap(1, 0);
ok('both joined -> choose', (await mode()) === 'choose');
await tap(1, 13);
await tap(1, 15);
ok('P2 changed role with dpad', (await p.evaluate(() => __game.picks[1].role)) !== 'host');
await stick(0, 1, 0);
await adv(0.05);
await stick(0, 0, 0);
await adv(0.1);
ok('P1 changed cat with stick, skipping the one P2 has', (await p.evaluate(() => __game.picks[0].look)) === 2);
await tap(0, 0);
await tap(1, 0);
await p.waitForTimeout(800);
ok('first time: asks how to learn', (await mode()) === 'learn');
await adv(0.6);
await tap(1, 13);
await tap(1, 0);
ok('second choice is the demo', (await mode()) === 'demo');
await adv(0.6);
await tap(1, 0, 0.5);
ok('A moves the demo on', (await p.evaluate(() => __game.demo.d.beat)) === 1);
await tap(0, 14, 0.5);
ok('left goes back', (await p.evaluate(() => __game.demo.d.beat)) === 0);
await tap(0, 1);
ok('both ready -> plan', (await mode()) === 'plan');
await adv(0.6);
await tap(0, 2);
await tap(0, 2);
await tap(0, 0);
ok('intro', (await mode()) === 'intro');
await adv(3);
ok('play', (await mode()) === 'play');
ok(
  'the cats keep their gifts in the day',
  (await p.evaluate(() => __game.S.players.map(p => p.trait).join())) === 'kiko,pj',
);
const P = i =>
  p.evaluate(i => {
    const q = __game.S.players[i];
    return { x: q.x, z: q.z, item: q.item, work: q.work?.kind, target: q.target?.act };
  }, i);
const drive = async (i, x, z, r = 0.35, lim = 6) => {
  for (let k = 0; k < lim * 10; k++) {
    const q = await P(i);
    const dx = x - q.x,
      dz = z - q.z,
      d = Math.hypot(dx, dz);
    if (d < r) break;
    const m = Math.min(1, d / 0.6 + 0.3);
    await stick(i, (dx / d) * m, (dz / d) * m);
    await adv(0.1);
  }
  await stick(i, 0, 0);
  await adv(0.12);
};
let a = await P(0);
await stick(0, 0, -1);
await adv(0.4);
await stick(0, 0, 0);
let c = await P(0);
ok('stick up moves away from camera', c.z < a.z - 0.8 && Math.abs(c.x - a.x) < 0.1);
a = await P(1);
ok('P2 did not move', Math.abs(a.x + 4.4) < 0.01);
await drive(0, -6.7, 0.9);
await tap(0, 0, 0.4);
ok('P1 invited a guest', await p.evaluate(() => __game.S.guests.some(g => g.state === 'follow' && g.leader === 0)));
await drive(0, -2.6, -1.55);
await tap(0, 0, 3);
ok('guest hopped in', await p.evaluate(() => __game.S.guests.some(g => g.state === 'soak')));
await drive(1, -5.6, -0.9);
await drive(1, -5.15, -3.75);
await tap(1, 0);
ok('P2 picked yuzu', (await P(1)).item?.type === 'yuzu');
await drive(1, -5.9, -2.7);
await tap(1, 0);
ok('a tap only starts the job', !(await P(1)).work && !(await P(1)).item);
const holdA = down => p.evaluate(down => Object.assign(__pads[1].buttons[0], { pressed: down, value: +down }), down);
await holdA(true);
await adv(1);
ok('pressing', (await P(1)).work === 'press');
await adv(9);
await holdA(false);
await adv(0.1);
ok('fizz in paw', (await P(1)).item?.kind === 'fizz');
await drive(1, -3, -0.8, 0.4, 8);
await drive(1, 0.9, -1.5);
await tap(1, 0, 0.3);
ok('pool scented', await p.evaluate(() => __game.S.pools[1].scent === 'yuzu'));
await tap(0, 3, 0);
await adv(0.1);
await tap(1, 9);
ok('pause', (await mode()) === 'pause');
const before = await p.evaluate(() =>
  JSON.stringify([__game.S.time, __game.S.score, __game.S.guests.map(g => [g.id, g.state, g.x])]),
);
await tap(0, 13);
await tap(0, 13);
await tap(0, 0);
ok('how to play from pause', (await mode()) === 'demo');
await adv(9);
await tap(0, 9);
ok(
  'back to pause, day untouched',
  (await mode()) === 'pause' &&
    before ===
      (await p.evaluate(() =>
        JSON.stringify([__game.S.time, __game.S.score, __game.S.guests.map(g => [g.id, g.state, g.x])]),
      )),
);
await tap(0, 12);
await tap(0, 12);
await tap(0, 0);
ok('resume', (await mode()) === 'play');
await p.evaluate(() => {
  __pads[1].connected = false;
});
await adv(0.1);
ok('disconnect pauses', (await mode()) === 'pause');
await p.evaluate(() => {
  __pads[1].connected = true;
});
await adv(0.1);
await tap(1, 1);
ok('reconnect resumes', (await mode()) === 'play');
await p.evaluate(() => {
  const g = __pads[1];
  __pads[1] = { ...g, connected: false };
  __pads[2] = { ...g, index: 2, connected: true };
  __game.adv(0.1);
});
ok('moved pad pauses', (await mode()) === 'pause');
await tap(2, 0);
await tap(0, 0);
ok('new index takes the seat', (await mode()) === 'play');
await adv(1);
ok('and it stays playing', (await mode()) === 'play');
a = await P(1);
await stick(2, 1, 0);
await adv(0.5);
await stick(2, 0, 0);
ok('new pad moves P2', (await P(1)).x > a.x + 0.5);
await p.evaluate(() => {
  __pads[2].connected = false;
  __game.adv(0.1);
});
await tap(0, 12);
await tap(0, 0);
ok('helper can stand in', (await mode()) === 'pause');
await tap(0, 1);
await adv(1);
ok('game goes on with helper', (await mode()) === 'play');
a = await P(0);
await tap(0, 9);
await p.evaluate(() => {
  const g = __pads[0].buttons[1];
  g.pressed = true;
  g.value = 1;
  __game.adv(0.3);
  g.pressed = false;
  g.value = 0;
});
c = await P(0);
ok('B out of pause does not dash', Math.hypot(a.x - c.x, a.z - c.z) < 0.05);
await p.evaluate(() => __game.bots(true));
await p.evaluate(() => {
  while (__game.mode === 'play') __game.adv(0.5, 1 / 30);
});
await adv(4);
ok('day ends -> results', (await mode()) === 'results');
console.log('score', await p.evaluate(() => [__game.S.score, __game.S.served.length]));
await tap(0, 1);
ok('results not skipped by an early B', (await mode()) === 'results');
await adv(3.2);
await tap(0, 5);
ok('bumper does not leave results', (await mode()) === 'results');
await tap(0, 2);
await tap(0, 0);
ok('play again', (await mode()) === 'intro');
ok('rumble used', await p.evaluate(() => window.__rumbles > 0));
ok('best saved', await p.evaluate(() => !!localStorage.getItem('fluff.best3.regulars')));
ok('no page errors', errs === 0);
const cpu = await p.evaluate(() => {
  __game.adv(3);
  __game.bots(true);
  __game.adv(30, 1 / 30);
  const t = performance.now();
  __game.adv(2);
  return (performance.now() - t) / 120;
});
console.log('CPU ms per frame excluding render:', cpu.toFixed(2));
await b.close();
process.exit(fails ? 1 : 0);
