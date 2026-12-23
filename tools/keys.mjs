// keyboard and mouse test of every menu, using real key presses, as a laptop player would
import { createRequire } from 'module';
import path from 'path';
const require = createRequire('/');
const { chromium } = require('playwright');
const b = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
let f = 0;
p.on('pageerror', e => {
  f++;
  console.log('[error]', e.stack.slice(0, 500));
});
await p.goto('file://' + path.resolve('dist/fluff-stop.html') + '?manual&quality=0&nodemo');
await p.waitForFunction('window.__ready', null, { timeout: 60000 });
const ok = (n, v) => {
    if (!v) f++;
    console.log(v ? 'ok  ' : 'FAIL', n);
  },
  mode = () => p.evaluate(() => __game.mode),
  adv = s => p.evaluate(s => __game.adv(s), s),
  k = async (c, after = 0.1) => {
    await p.keyboard.down(c);
    await adv(0.05);
    await p.keyboard.up(c);
    await adv(after);
  },
  sel = () => p.evaluate(() => document.querySelector('.o.sel span').textContent),
  click = async q => {
    await p.locator(q).first().click({ timeout: 4000, force: true });
    await adv(0.1);
  };
await k('KeyF');
await k('KeyJ');
ok('join with F and J', (await mode()) === 'choose');
await k('Space');
await k('Enter');
await p.waitForTimeout(800);
ok('Space and Enter ready up', (await mode()) === 'plan');
await adv(0.6);
await k('Enter');
ok('Enter opens the gate', (await mode()) === 'intro');
await adv(3);
const quit = async () => {
  for (let i = 0; i < 12 && (await sel()) !== 'Quit to title'; i++) await k('ArrowDown');
  return (await sel()) === 'Quit to title';
};
await k('Enter');
ok('Enter pauses', (await mode()) === 'pause');
ok(
  'menu opens with its pop',
  (await p.evaluate(() => getComputedStyle(document.querySelector('.menu')).animationName)) === 'pop',
);
await k('ArrowDown');
ok(
  'moving does not replay the pop',
  (await p.evaluate(() => getComputedStyle(document.querySelector('.menu')).animationName)) === 'none',
);
ok('and the row moved', (await sel()) === 'Start the day again');
await k('Escape');
ok('Esc keeps going', (await mode()) === 'play');
await k('Escape');
ok('Esc pauses', (await mode()) === 'pause');
for (const name of ['Music', 'Sounds', 'Button hints', 'Graphics']) {
  for (let i = 0; i < 12 && (await sel()) !== name; i++) await k('KeyS');
  const v = () => p.evaluate(() => document.querySelector('.o.sel').textContent),
    a = await v();
  await k('Enter');
  const c = await v();
  ok(`Enter changes ${name}`, a !== c && c.startsWith(name));
  for (let i = 0; i < 4 && (await v()) !== a; i++) await k('Enter');
}
for (let i = 0; i < 12 && (await sel()) !== 'Guest book and quirks'; i++) await k('ArrowUp');
await k('Enter');
ok('guest book opens', (await mode()) === 'book');
await k('Escape');
ok('and closes', (await mode()) === 'pause');
await k('ArrowUp');
await k('Enter');
ok('how to play opens', (await mode()) === 'demo');
await adv(1);
await k('Enter');
ok('Enter = next step', (await p.evaluate(() => __game.demo.d.beat)) === 1);
await k('Escape');
ok('Esc closes it', (await mode()) === 'pause');
ok('found Quit', await quit());
await k('Enter');
ok('Enter on Quit goes to title', (await mode()) === 'title');
await adv(1);
await click('.howto');
ok('click How to play', (await mode()) === 'learn');
await adv(0.5);
await p.waitForTimeout(800);
await click('.o[data-i="1"]');
ok('click Watch the demo', (await mode()) === 'demo');
await adv(0.6);
await click('.dnav>span:last-child');
ok('click Next', (await p.evaluate(() => __game.demo.d.beat)) === 1);
await adv(0.5);
await click('.dnav>span:first-child');
ok('click Skip', (await mode()) === 'title');
await adv(0.5);
await click('.slot');
await click('.slot:nth-child(2)');
ok('click to join', (await mode()) === 'choose');
await click('.choose.p0 .ready');
await click('.choose.p1 .ready');
await p.waitForTimeout(800);
ok('click ready', (await mode()) === 'plan');
await adv(0.6);
await click('.foot .go');
ok('click open the gate', (await mode()) === 'intro');
await adv(3);
await k('Escape');
await p.waitForTimeout(800);
await click('.o[data-i="10"]');
ok('click Quit', (await mode()) === 'title');
console.log(f ? 'FAILED ' + f : 'ALL OK');
await b.close();
process.exit(f ? 1 : 0);
