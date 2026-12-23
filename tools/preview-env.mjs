// node tools/preview-env.mjs <outPrefix> "<cam>" t1,t2,... [w h extraQuery] -> one page load, many times of day
import { build } from 'esbuild';
import { createRequire } from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
const { chromium } = createRequire('/')('playwright');
const [pre, cams = 'game', ts = '0,.35,.7,1', w = 1600, h = 900, q = ''] = process.argv.slice(2);
const r = await build({
  entryPoints: ['tools/preview-env.js'],
  bundle: true,
  write: false,
  format: 'iife',
  logLevel: 'error',
});
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shot-')),
  f = path.join(dir, 'i.html');
fs.writeFileSync(
  f,
  '<!doctype html><meta charset=utf8><body><script>' +
    r.outputFiles[0].text.replace(/<\/script/g, '<\\/script') +
    '</script>',
);
const b = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
for (const [ci, cam] of cams.split(';').entries()) {
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.on('console', m => console.log('[page]', m.text().slice(0, 1500)));
  p.on('pageerror', e => console.log('[error]', e.message));
  await p.goto('file://' + f + `?cam=${cam}&${q}`);
  try {
    await p.waitForFunction('window.__ready', null, { timeout: 150000 });
  } catch {
    console.log('timeout');
  }
  for (const t of ts.split(',')) {
    await p.evaluate(
      t =>
        new Promise(r => {
          __setT(t);
          requestAnimationFrame(() => r());
        }),
      +t,
    );
    const o = `${pre}-${cam === 'game' || cam === 'title' ? cam : 'c' + ci}-${t}.png`;
    await p.screenshot({ path: o, timeout: 120000 });
    console.log(o);
  }
  console.log(JSON.stringify(await p.evaluate('window.__info')));
  await p.close();
}
await b.close();
fs.rmSync(dir, { recursive: true });
