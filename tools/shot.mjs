// node tools/shot.mjs <entry.js> <out.png> [--w=1280] [--h=720] [--q='a=1&b=2']  -> bundles entry, renders headless (software GL, slow), saves PNG when window.__ready
import { build } from 'esbuild';
import { createRequire } from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
const require = createRequire('/');
const { chromium } = require('playwright');
const pos = process.argv.slice(2).filter(a => !a.startsWith('--'));
const opt = Object.fromEntries(
  process.argv
    .slice(2)
    .filter(a => a.startsWith('--'))
    .map(a => {
      const i = a.indexOf('=');
      return [a.slice(2, i), a.slice(i + 1)];
    }),
);
const [entry, out] = pos;
const r = await build({
  entryPoints: [entry],
  bundle: true,
  write: false,
  format: 'iife',
  loader: { '.woff2': 'dataurl', '.css': 'text', '.svg': 'text' },
  logLevel: 'error',
});
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shot-'));
const f = path.join(dir, 'i.html');
fs.writeFileSync(
  f,
  '<!doctype html><meta charset=utf8><body><script>' +
    r.outputFiles[0].text.replace(/<\/script/g, '<\\/script') +
    '</script>',
);
const b = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const p = await b.newPage({ viewport: { width: +(opt.w || 1280), height: +(opt.h || 720) } });
p.on('console', m => console.log('[page]', m.text()));
p.on('pageerror', e => console.log('[error]', e.message));
await p.goto('file://' + f + (opt.q ? '?' + opt.q : ''));
try {
  await p.waitForFunction('window.__ready', null, { timeout: +(opt.timeout || 120000) });
} catch {
  console.log('timeout waiting for __ready');
}
await p.screenshot({ path: out, timeout: 120000 });
console.log('info', JSON.stringify(await p.evaluate('window.__info||null')));
await b.close();
fs.rmSync(dir, { recursive: true });
