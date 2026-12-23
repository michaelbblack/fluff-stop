// Draws the app icons from src/web/mark.svg. Only needed when the mark changes.
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire('/')('playwright');
const browser = await chromium.launch(),
  page = await browser.newPage(),
  mark = fs.readFileSync('src/web/mark.svg', 'utf8');
for (const n of [180, 192, 512]) {
  await page.setViewportSize({ width: n, height: n });
  await page.setContent(
    `<style>body{margin:0;height:100vh;display:grid;place-items:center;background:linear-gradient(#6fcfd4,#ffc79c 70%,#ffa3c0);color:#fff8ec}svg{width:62%}</style>${mark}`,
  );
  await page.screenshot({ path: `src/web/icon-${n}.png` });
}
await browser.close();
