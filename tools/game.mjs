// node tools/game.mjs script.mjs : opens the built game with ?manual&quality=N and runs default export(page, shot)
import { createRequire } from 'module';
import path from 'path';
const require = createRequire('/');
const { chromium } = require('playwright');
const f = process.argv[2],
  q = process.argv[3] || 'manual&quality=2',
  size = (process.argv[4] || '1600x900').split('x').map(Number);
const b = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const p = await b.newPage({ viewport: { width: size[0], height: size[1] } });
p.on('console', m => {
  const t = m.text();
  if (!/GPU stall|GL Driver/.test(t)) console.log('[page]', t.slice(0, 600));
  if (!up && /Error:/.test(t)) {
    console.log('did not start');
    process.exit(1);
  }
});
p.on('pageerror', e => console.log('[error]', e.stack.slice(0, 900)));
var up = false;
const t0 = Date.now();
await p.goto('file://' + path.resolve(process.env.GAME || 'dist/fluff-stop.html') + '?' + q);
let boom;
p.on('pageerror', e => (boom = e));
setTimeout(() => {}, 0);
await p.waitForTimeout(800);
if (boom) {
  await b.close();
  process.exit(1);
}
await p.waitForFunction('window.__ready', null, { timeout: 90000 });
up = true;
console.log('boot ms', Date.now() - t0);
const shot = async n => {
  console.log(n, JSON.stringify(await p.evaluate(() => __game.render())));
  await p.screenshot({ path: `shots/${n}.png`, timeout: 60000 });
};
await (await import(path.resolve(f))).default(p, shot);
await b.close();
