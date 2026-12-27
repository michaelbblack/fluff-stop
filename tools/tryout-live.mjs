// A garden's try-out in the real game: offered on the way in, played on pads, remembered afterwards. node tools/tryout-live.mjs garden [shots]
// Practice from the title screen to the last photo in the real game, on emulated pads. node tools/lesson.mjs duo|solo [shots]
import { createRequire } from 'module';
import path from 'path';
const require = createRequire('/');
const { chromium } = require('playwright');
import esbuild from 'esbuild';
const duo = true,
  shots = process.argv[3];
const pupil = (
  await esbuild.build({
    entryPoints: ['tools/student.mjs'],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'PUPIL',
  })
).outputFiles[0].text;
const b = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const p = await b.newPage({ viewport: { width: 1133, height: 744 } });
let fails = 0;
const ok = (n, v) => {
  if (!v) fails++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
p.on('pageerror', e => {
  fails++;
  console.log('[error]', e.stack.slice(0, 600));
});
await p.addInitScript(() => {
  const mk = i => ({
    id: 'Xbox Wireless Controller',
    index: i,
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
  });
  window.__pads = [mk(0), mk(1), null, null];
  navigator.getGamepads = () => window.__pads;
});
await p.addInitScript(() => {
  localStorage['fluff.seenLearn'] = 'true';
});
await p.goto(
  'file://' + path.resolve('dist/fluff-stop.html') + `?manual&all&garden=${process.argv[2]}&quality=${shots ? 2 : 0}`,
);
await p.waitForFunction('window.__ready', null, { timeout: 90000 });
await p.evaluate(pupil + ';window.PUPIL=PUPIL');
const mode = () => p.evaluate(() => __game.mode),
  adv = s => p.evaluate(s => __game.adv(s), s),
  tap = async (i, k, after = 0.5) => {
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
let n = 0;
const shot = async name => {
  if (!shots) return;
  await p.evaluate(() => __game.render());
  await p.screenshot({ path: `shots/try-${process.argv[2]}-${String(n++).padStart(2, '0')}-${name}.png` });
};
await tap(0, 0);
await tap(1, 0);
await tap(0, 0);
await tap(1, 0);
await p.waitForTimeout(800);
await adv(1);
const T = await p.evaluate(() => __game.L.tricks);
if ((await mode()) === 'garden') {
  await tap(0, 0, 1);
}
ok(
  'offered on the way in: ' + (await p.evaluate(() => document.querySelector('.menu')?.textContent.slice(0, 160))),
  (await mode()) === 'learn',
);
await shot('offer');
await p.evaluate(g => PUPIL.setLevel(g), process.argv[2]);
await tap(0, 0, 0.6);
ok('starts', (await mode()) === 'play' && (await p.evaluate(() => !!__game.prac?.lesson)));
ok(
  'an arrow points at the first thing to do, if there is one',
  await p.evaluate(() => {
    __game.adv(0.3);
    const n = __game.prac.now.marks?.length || 0;
    return [...document.querySelectorAll('.arw')].filter(e => e.style.display !== 'none').length >= n;
  }),
);
await p.evaluate(duo => {
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  window.__kids = [PUPIL.student(0, 1, r), duo ? PUPIL.student(1, 1, r) : null];
  window.__run = until => {
    // the pupil only knows spa jobs: on a day off the game's own helpers take the lesson
    if (__game.L.game) {
      __game.bots(true);
      const was = __game.prac.now.key;
      for (let k = 0; k < 60 * 60; k++) {
        __game.adv(1 / 60);
        if (__game.mode !== 'play') return __game.mode;
        if (!__game.prac) return 'done';
        if (__game.prac.now.key !== was) return __game.prac.now.key;
      }
      return 'STUCK ' + JSON.stringify(__game.prac.now);
    }
    for (let k = 0; k < 60 * 20; k++) {
      if (__game.mode !== 'play') return __game.mode;
      const C = __game.prac;
      __kids.forEach((f, i) => {
        if (!f) return;
        const I = f(C),
          g = __pads[i];
        const m = Math.hypot(I.mx || 0, I.mz || 0),
          q = m && m < 0.5 ? 0.5 / m : 1;
        g.axes[0] = (I.mx || 0) * q;
        g.axes[1] = (I.mz || 0) * q;
        ['a', 'b', 'x', 'y'].forEach((b, q) => {
          g.buttons[q].pressed = !!I[b];
          g.buttons[q].value = +!!I[b];
        });
      });
      const key = C.now.key;
      __game.adv(1 / 60);
      if (!__game.prac) return 'done';
      if (__game.prac.now.key !== key) return __game.prac.now.key;
    }
    return 'STUCK ' + JSON.stringify(__game.prac.now);
  };
}, duo);
let key = '',
  seen = [];
for (let i = 0; i < 90; i++) {
  await p.evaluate(() => __game.adv(0.25));
  if ((await mode()) === 'play' && !['walk'].includes(key))
    await shot(String(await p.evaluate(() => __game.prac?.now?.key)));
  key = await p.evaluate(() => __run());
  seen.push(key);
  if (key.startsWith('STUCK') || ['done', 'learnt'].includes(key)) break;
}
ok(`all ${T.length} done on pads: ${seen.join(' ').slice(0, 300)}`, (await mode()) === 'learnt');
await p.evaluate(() => __game.L.game && __game.bots(false));
await p.evaluate(() =>
  __pads.slice(0, 2).forEach(g => {
    g.axes = [0, 0, 0, 0];
    g.buttons.forEach(b => {
      b.pressed = false;
      b.value = 0;
    });
  }),
);
await adv(1.5);
await shot('end');
ok('remembered', await p.evaluate(t => t.every(k => JSON.parse(localStorage['fluff.learnt']).includes(k)), T));
await tap(0, 0, 0.6);
ok(
  'on to the plan ' +
    (await mode()) +
    (await p.evaluate(() => JSON.stringify([__game.picks.map(p => p.ready), document.hasFocus()]))),
  (await mode()) === 'plan',
);
await shot('plan');
await tap(0, 3);
ok(
  'Y offers it again: ' +
    (await p.evaluate(() => [...document.querySelectorAll('.o')].map(e => e.textContent).join(' | '))),
  (await mode()) === 'learn',
);
await tap(0, 1);
await tap(0, 0);
await adv(4);
ok(
  'and a real day starts',
  await p.evaluate(() => __game.mode === 'play' && !__game.prac && __game.S.dayLength < 1000),
);
await b.close();
console.log(fails ? fails + ' FAILED' : 'ALL OK');
process.exit(fails ? 1 : 0);
