// The web app: opens again with no server at all, takes updates, and moves scores between browsers. Needs dist/site.
import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import path from 'path';
const { chromium } = createRequire('/')('playwright');
const TYPE = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.png': 'image/png',
    '.webmanifest': 'application/manifest+json',
  },
  SUB = '/fluff-stop';
let failed = 0,
  newer = false;
const ok = (name, pass, more = '') => {
  if (!pass) failed++;
  console.log(pass ? 'ok  ' : 'FAIL', name, more);
};
const server = http.createServer((q, r) => {
  const name = q.url.split('?')[0].replace(SUB, '').replace(/^\/$/, '/index.html'),
    file = path.join('dist/site', name);
  if (!fs.existsSync(file)) {
    r.writeHead(404);
    return r.end();
  }
  let body = fs.readFileSync(file);
  if (newer && name === '/index.html') body = String(body).replace('<title>The Fluff Stop', '<title>Newer Fluff Stop');
  if (newer && name === '/sw.js') body = String(body).replace(/fluff-stop-(\w{12})/, 'fluff-stop-newer');
  r.writeHead(200, { 'content-type': TYPE[path.extname(name)] || 'text/plain', 'cache-control': 'max-age=600' });
  r.end(body);
});
await new Promise(r => server.listen(0, r));
const url = `http://localhost:${server.address().port}${SUB}/`;
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const cx = await browser.newContext({ viewport: { width: 960, height: 540 } }),
  page = await cx.newPage(),
  errors = [];
page.on('pageerror', e => errors.push(e.message));
const play = '?manual&quality=0&nodemo',
  ready = () => page.waitForFunction('window.__ready', null, { timeout: 60000 });
await page.goto(url + play);
await ready();
await page.evaluate(() => navigator.serviceWorker.ready);
await page.waitForFunction(() => navigator.serviceWorker.controller);
ok('installs for offline use', true);

const best = k => page.evaluate(k => JSON.parse(localStorage.getItem('fluff.' + k))?.score ?? null, k),
  said = () => page.locator('.say').textContent();
const paste = async text => {
  await page.fill('.saves textarea', text);
  await page.click('[data-do=paste]');
  return said();
};
await page.evaluate(() => {
  localStorage.setItem(
    'fluff.best4.regulars',
    JSON.stringify({ score: 5000, splits: [[10, 100]], roles: ['host', 'florist'] }),
  );
  localStorage.setItem('fluff.best4.neon.regulars', JSON.stringify({ score: 900, splits: [], roles: [] }));
});
await page.click('[data-saves]');
await page.waitForTimeout(1500);
await page.screenshot({ path: process.argv[2] || 'dist/web-saves.png' });
const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-do=file]')]);
const saved = fs.readFileSync(await download.path(), 'utf8');
ok('saves a file', JSON.parse(saved).best['best4.regulars'].score === 5000);
await page.click('[data-do=copy]');
ok('copies the same text', (await page.inputValue('.saves textarea')) === saved);
await page.evaluate(() => {
  localStorage.setItem('fluff.best4.regulars', JSON.stringify({ score: 6000 }));
  localStorage.removeItem('fluff.best4.neon.regulars');
});
await page.setInputFiles('.saves input', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(saved) });
await page.waitForFunction(() => /added/.test(document.querySelector('.say').textContent));
ok(
  'opening a file adds the missing score and keeps the better one',
  (await best('best4.neon.regulars')) === 900 && (await best('best4.regulars')) === 6000,
  await said(),
);
ok('half a save is refused kindly', /complete/.test(await paste(saved.slice(0, 40))));
ok('other text is refused', /isn/.test(await paste('{"a":1}')) && /isn/.test(await paste('null')));
await paste(
  JSON.stringify({
    game: 'fluff-stop',
    version: 1,
    best: {
      'best4.regulars': { score: '<img src=x>' },
      'best4.maple.regulars': { score: 1e9 },
      __proto__: 1,
      settings: { score: 5 },
    },
    learnt: ['<b>', 'constructor'],
  }),
);
ok(
  'made-up values are ignored',
  (await best('best4.regulars')) === 6000 &&
    (await best('best4.maple.regulars')) === null &&
    (await page.evaluate(
      () =>
        !(localStorage.getItem('fluff.learnt') || '').includes('b') && localStorage.getItem('fluff.settings') === null,
    )),
);
await paste(
  JSON.stringify({
    game: 'fluff-stop',
    version: 1,
    best: { 'best2.regulars': { score: 3700 }, 'best2.maple.regulars': { score: 2855 } },
  }),
);
ok(
  'an old save keeps its gardens open but not its scores',
  (await page.evaluate(() => JSON.parse(localStorage.getItem('fluff.doors')).sort().join())) ===
    'maple,rooftop,snow,snowday' && (await best('best4.maple.regulars')) === null,
  await said(),
);
const last = JSON.stringify({
  game: 'fluff-stop',
  version: 1,
  best: {
    'best3.regulars': { score: 2500 },
    'best3.maple.dropins': { score: 1600 },
    'best3.ribbon.regulars': { score: 10 },
  },
});
await paste(last);
ok(
  'a save from before the gardens changed keeps its stars',
  (await page.evaluate(() => localStorage.getItem('fluff.kept'))) === '{"springs":3,"maple":2}' &&
    (await best('best4.maple.dropins')) === null &&
    (await best('best5.ribbon.regulars')) === 60,
  `${await said()} ${await page.evaluate(() => localStorage.getItem('fluff.kept'))} ${await page.evaluate(() => localStorage.getItem('fluff.doors'))}`,
);
await page.click('[data-do=copy]');
ok('and they travel in the next save', JSON.parse(await page.inputValue('.saves textarea')).kept.springs === 3);
await page.fill('.saves textarea', '');
await page.type('.saves textarea', 'fj');
await page.evaluate(() => __game.adv(0.3));
ok(
  'typing does not steer the game',
  (await page.evaluate(() => __game.slots.every(s => !s))) && (await page.inputValue('.saves textarea')) === 'fj',
);
await page.keyboard.press('Escape');
ok('Escape closes it', (await page.locator('.saves').count()) === 0);

newer = true;
await page.reload();
await ready();
ok('the saved copy opens first', (await page.title()) === 'The Fluff Stop');
for (let i = 0; i < 100 && (await page.evaluate(async () => (await caches.keys()).join())) !== 'fluff-stop-newer'; i++)
  await page.waitForTimeout(200);
await page.reload();
await ready();
ok('the update is used on the next open', (await page.title()) === 'Newer Fluff Stop');
server.closeAllConnections();
await new Promise(r => server.close(r));
await page.goto(url + play);
await ready();
ok('opens with no server at all', true);
ok('scores are still there', (await best('best4.regulars')) === 6000);
ok('no page errors', !errors.length, errors.join());
await browser.close();
process.exit(failed ? 1 : 0);
