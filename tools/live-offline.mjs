// runs the real rAF loop (no ?manual) for a while and reports errors + JS cost
import { createRequire } from 'module';
import path from 'path';
const require = createRequire('/');
const { chromium } = require('playwright');
const b = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const cx = await b.newContext({ offline: true, viewport: { width: 640, height: 360 } });
const p = await cx.newPage();
let e = 0;
p.on('pageerror', x => {
  e++;
  console.log(x.stack.slice(0, 400));
});
p.on('console', m => !/GPU stall|GL Driver/.test(m.text()) && console.log('[page]', m.text().slice(0, 300)));
await p.goto('file://' + path.resolve('dist/fluff-stop.html') + '?bot=1&quality=0');
await p.waitForFunction('window.__ready', null, { timeout: 60000 });
const k = async c => {
  await p.keyboard.down(c);
  await p.waitForTimeout(260);
  await p.keyboard.up(c);
  await p.waitForTimeout(400);
};
const m = () => p.evaluate(() => __game.mode);
const until = async (key, want, n = 12) => {
  for (let i = 0; i < n && !want.includes(await m()); i++)
    for (const c of key) {
      await p.keyboard.down(c);
      await p.waitForTimeout(500);
      await p.keyboard.up(c);
      await p.waitForTimeout(500);
    }
  console.log(want[0], '<-', await m());
};
await until(['KeyF', 'KeyJ'], ['choose', 'learn']);
await until(['KeyF', 'KeyJ'], ['learn']);
await p.waitForTimeout(700);
await p.keyboard.press('KeyS');
await until(['KeyF'], ['demo']);
await p.waitForTimeout(14000);
console.log(
  'demo running live:',
  await p.evaluate(() =>
    [__game.mode, __game.demo.d.beat, __game.demo.d.S.time.toFixed(1), __game.audio.music.bpm].join(' '),
  ),
);
await until(['KeyH'], ['plan']);
await until(['KeyF'], ['intro', 'play']);
const t0 = Date.now();
const seen = new Set();
let f0 = 0;
while (Date.now() - t0 < 12000) {
  const r = await p.evaluate(() => [
    __game.mode,
    +__game.S.time.toFixed(1),
    __game.S.guests.length,
    __game.audio.state,
  ]);
  if (!seen.has(r[0])) {
    seen.add(r[0]);
    console.log((Date.now() - t0) / 1000, r.join(' '));
  }
  if (r[0] === 'results') break;
  await p.waitForTimeout(300);
}
console.log(
  await p.evaluate(() =>
    [__game.mode, __game.S.time, __game.S.guests.length, __game.audio.state, __game.R.scale].join(' '),
  ),
);
console.log('errors', e);
await b.close();
