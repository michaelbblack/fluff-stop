// "Who's working today?": nobody's words may leave their frame, whoever is chosen, at any window size. node tools/cards.mjs [folder for pictures]
import { createRequire } from 'module';
import path from 'path';
const { chromium } = createRequire('/')('playwright');
const out = process.argv[2],
  file = 'file://' + path.resolve(process.env.GAME || 'dist/fluff-stop.html'),
  b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  }),
  p = await b.newPage({ viewport: { width: 1280, height: 720 } });
let fails = 0;
await p.goto(file + '?manual&quality=0&nodemo&all');
await p.waitForFunction(() => window.__ready, null, { timeout: 90000 });
const tick = (n = 4) => p.evaluate(k => __game.adv(k), n / 60);
await tick(30);
for (const key of ['KeyF', 'KeyJ']) {
  await p.keyboard.down(key);
  await tick();
  await p.keyboard.up(key);
  await tick(30);
}
await p.waitForSelector('.choose.p0', { timeout: 5000 });
for (const [width, height] of [
  [1280, 720],
  [1728, 990],
  [1180, 820],
  [1024, 768],
]) {
  await p.setViewportSize({ width, height });
  await tick();
  const seen = new Set();
  for (let k = 0; k < 14; k++) {
    const r = await p.evaluate(() => {
      const bad = [];
      for (const card of document.querySelectorAll('.choose .paper')) {
        const c = card.getBoundingClientRect();
        if (c.bottom > innerHeight || c.left < 0 || c.right > innerWidth) bad.push('card off the screen');
        for (const row of card.querySelectorAll('.row')) {
          const f = row.getBoundingClientRect();
          for (const e of row.querySelectorAll('p,.v span')) {
            if (!e.textContent) continue; // the dot in the colour of the apron
            const w = document.createRange();
            w.selectNodeContents(e);
            const q = w.getBoundingClientRect();
            if (q.right > f.right - 2 || q.left < f.left || q.bottom > f.bottom) bad.push(e.textContent);
          }
        }
      }
      return { who: document.querySelector('.choose.p0 .v span:has(.kin)').firstChild.textContent, bad };
    });
    if (r.bad.length) {
      fails++;
      console.log('FAIL', `${width}x${height}`, r.who, r.bad.join(' | '));
    }
    if (out && width === 1280 && !seen.has(r.who)) await p.screenshot({ path: path.join(out, `card-${r.who}.png`) });
    seen.add(r.who);
    await p.click('.choose.p0 [data-c="0,0,1"]', { timeout: 5000, force: true });
    await tick();
  }
  console.log(
    seen.size === 10 ? 'ok  ' : (fails++, 'FAIL'),
    `${width}x${height}: everybody but the one the other player has: ${[...seen].join(', ')}`,
  );
}
await b.close();
process.exit(fails ? 1 : 0);
