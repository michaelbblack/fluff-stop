// Builds the game twice: dist/fluff-stop.html is one file that runs anywhere, dist/site is the same page as an installable web app.
import { build } from 'esbuild';
import crypto from 'crypto';
import fs from 'fs';

const result = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  minify: !process.argv.includes('--dev'),
  format: 'iife',
  target: 'es2022',
  loader: { '.woff2': 'dataurl', '.jpg': 'dataurl', '.css': 'text' },
  logLevel: 'warning',
});
const script = result.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const mark = fs.readFileSync('src/web/mark.svg', 'utf8').trim();
const icon = 'data:image/svg+xml,' + encodeURIComponent(mark.replace('<svg ', '<svg color="#e8735f" '));
const about =
  'A cosy two-player co-op game for two controllers. Run a mountain hot-spring spa: invite animal guests, scent the pools, towel them dry, weave flower crowns and take group photos before the lanterns are lit.';
const loading =
  '.load{position:fixed;inset:0;display:grid;place-items:center;background:linear-gradient(#a9e3e6,#ffd9b8 60%,#ffb7cf);text-align:center;transition:opacity .8s;font:700 20px ui-rounded,system-ui,sans-serif;color:#7a4038;z-index:9}.load svg{width:110px;height:110px;color:#fff8ec}';

const page = (
  head = '',
  tail = '',
) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>The Fluff Stop</title><meta name="description" content="${about}"><meta name="viewport" content="width=device-width,initial-scale=1">${head || `<link rel="icon" href="${icon}">`}
<style>${loading}</style></head>
<body><canvas id="gl"></canvas><div id="ui"></div><div class="load" id="load"><div>${mark}<p id="lt">Warming the springs</p></div></div><script>${script}</script>${tail}</body></html>`;

fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/fluff-stop.html', page());

const site = 'dist/site';
fs.rmSync(site, { recursive: true, force: true });
fs.mkdirSync(site, { recursive: true });
const manifest = {
  name: 'The Fluff Stop',
  short_name: 'Fluff Stop',
  description: about,
  start_url: './',
  scope: './',
  display: 'fullscreen',
  orientation: 'landscape',
  background_color: '#ffd9b8',
  theme_color: '#a9e3e6',
  icons: [192, 512].map(n => ({
    src: `icon-${n}.png`,
    sizes: `${n}x${n}`,
    type: 'image/png',
    purpose: 'any maskable',
  })),
};
const files = {
  'index.html': page(
    '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-180.png"><meta name="theme-color" content="#a9e3e6"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Fluff Stop">',
    "<script>if('serviceWorker'in navigator)addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{});navigator.storage?.persist?.()})</script>",
  ),
  'manifest.webmanifest': JSON.stringify(manifest),
  ...Object.fromEntries([180, 192, 512].map(n => [`icon-${n}.png`, fs.readFileSync(`src/web/icon-${n}.png`)])),
};
const hash = crypto.createHash('sha256');
for (const [name, body] of Object.entries(files)) {
  hash.update(name).update(body);
  fs.writeFileSync(`${site}/${name}`, body);
}
const cached = ['./', ...Object.keys(files).filter(f => f !== 'index.html')];
fs.writeFileSync(
  `${site}/sw.js`,
  fs
    .readFileSync('src/web/sw.js', 'utf8')
    .replace(/^\/\/.*\n/, '')
    .replace('__VERSION__', hash.digest('hex').slice(0, 12))
    .replace('__FILES__', JSON.stringify(cached)),
);
console.log(`dist/fluff-stop.html and ${site}: ${(files['index.html'].length / 1024).toFixed(0)} KB`);
