// Practice from the title screen to the last photo in the real game, on emulated pads. node tools/lesson.mjs duo|solo [shots]
import { createRequire } from 'module';
import path from 'path';
const require = createRequire('/');
const { chromium } = require('playwright');
import esbuild from 'esbuild';
const duo = process.argv[2] !== 'solo',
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
await p.goto('file://' + path.resolve('dist/fluff-stop.html') + `?manual&quality=${shots ? 2 : 0}`);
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
  await p.screenshot({ path: `shots/les-${duo ? 'd' : 's'}-${String(n++).padStart(2, '0')}-${name}.png` });
};
if (duo) {
  await tap(0, 0);
  await tap(1, 0);
  ok('choose', (await mode()) === 'choose');
  await tap(0, 0);
  await tap(1, 0);
  await p.waitForTimeout(800);
  await adv(1);
  ok('first time: asks how to learn', (await mode()) === 'learn');
  await shot('learn');
  await tap(1, 1);
  ok('B skips to the plan', (await mode()) === 'plan');
  await tap(0, 3);
  ok('Y opens it again', (await mode()) === 'learn');
  await tap(0, 0);
} else {
  await tap(0, 2);
  ok('title: How to play asks how', (await mode()) === 'learn');
  await tap(0, 0, 1);
  ok('practice from the title: pick a character first', (await mode()) === 'choose');
  await tap(0, 0);
  await p.waitForTimeout(800);
  await adv(0.5);
}
ok('practice starts', (await mode()) === 'play' && (await p.evaluate(() => !!__game.prac)));
await adv(2);
await p.evaluate(duo => {
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  window.__kids = [PUPIL.student(0, 1, r), duo ? PUPIL.student(1, 1, r) : null];
  window.__run = until => {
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
const seen = [];
let key = 'walk';
if (process.argv[2] === 'edge') {
  const prac = () =>
      p.evaluate(
        () =>
          __game.prac && {
            stage: __game.prac.stage,
            people: __game.prac.people,
            total: __game.prac.total(),
            dots: document.querySelectorAll('.coach .dots i').length,
          },
      ),
    pick = async t => {
      for (
        let i = 0;
        i < 12 && !(await p.evaluate(() => document.querySelector('.o.sel')?.textContent || '')).startsWith(t);
        i++
      )
        await tap(0, 13, 0.1);
      await tap(0, 0, 0.4);
    };
  const run = async (stop, max = 60) => {
    let k = '';
    for (let i = 0; i < max && !stop(k); i++) k = await p.evaluate(() => __run());
    return k;
  };
  await run(k => k === 'putherb');
  const rest = () =>
    p.evaluate(() =>
      __pads
        .slice(0, 2)
        .filter(Boolean)
        .forEach(g => {
          g.axes = [0, 0, 0, 0];
          g.buttons.forEach(b => {
            b.pressed = false;
            b.value = 0;
          });
        }),
    );
  await rest();
  await adv(0.2);
  await tap(0, 9);
  await pick('How to play');
  ok('demo opens from practice', (await mode()) === 'demo');
  await adv(1);
  await tap(0, 1);
  ok(
    'and hands the lesson back',
    (await mode()) === 'pause' &&
      !!(await prac()) &&
      (await p.evaluate(() => document.querySelector('.hud').className)) === 'hud prac',
  );
  await tap(0, 1, 0.4);
  ok('still going', (await mode()) === 'play' && (await prac()).stage === 1);
  await p.evaluate(() => {
    window.__kept = __pads[1];
    __pads[1] = null;
  });
  await adv(1);
  ok('a dropped controller pauses practice', (await mode()) === 'pause');
  await pick('Let a helper');
  await tap(0, 1, 0.5);
  let q = await prac();
  ok(
    'helper stands in: lesson for one, no High paw part',
    (await mode()) === 'play' && q.people.join() === '0' && q.dots === 6,
  );
  ok(
    'the helper waits for you',
    await p.evaluate(() => {
      const a = __game.S.players[1].x;
      __game.adv(3);
      return Math.abs(__game.S.players[1].x - a) < 0.01;
    }),
  );
  await p.evaluate(() => {
    __kids[1] = null;
  });
  const end = await run(k => k === 'done' || k === 'learnt' || k.startsWith('STUCK'), 160);
  ok('one player finishes what two began ' + end.slice(0, 200), (await mode()) === 'learnt');
  await rest();
  await adv(1.5);
  await tap(0, 2);
  await adv(0.5);
  await tap(0, 9);
  await pick('Leave practice');
  ok('leaving goes to the plan', (await mode()) === 'plan' && !(await prac()));
  await tap(0, 3);
  ok('Y: How to play', (await mode()) === 'learn');
  await p.evaluate(() => document.querySelector('.o[data-i="0"]').click());
  ok('tapping Practice with a coach starts it', !!(await prac()));
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'ALL OK');
  process.exit(fails ? 1 : 0);
}
await shot('walk');
const text = () => p.evaluate(() => document.querySelector('.coach p')?.textContent);
if (shots) console.log(await text());
const want = new Set([
  'invite',
  'pickherb',
  'pour',
  'pickflower',
  'out',
  'mat',
  'towel',
  'dry',
  'crown',
  'photo',
  'leap',
  'toss',
  'hipaw',
  'pet',
  'pairinvite,invite',
  'pairinvite,arrive',
]);
for (let i = 0; i < 160; i++) {
  key = await p.evaluate(() => __run());
  seen.push(key);
  if (key.startsWith('STUCK') || ['done', 'learnt'].includes(key)) break;
  if (want.delete(key) || (key.startsWith('pair') && i % 6 === 0)) {
    await adv(0.25);
    await shot(key.replace(',', '_').slice(0, 24));
  }
}
ok(
  'sleepyheads come right after the practice',
  seen.includes('wake') || (await p.evaluate(() => JSON.parse(localStorage['fluff.learnt'] || '[]').includes('doze'))),
);
ok(
  `the whole lesson, on pads (${seen.length} steps)${key.startsWith('STUCK') ? key.slice(0, 300) + (await p.evaluate(() => JSON.stringify([__game.S.players.map(q => [q.x, q.z, q.heading, q.item?.kind, q.target?.act, q.xtarget?.act, q.role, q.trait]), __game.S.guests.map(q => [q.species, q.state, q.x, q.z])]))) : ''}`,
  (await mode()) === 'learnt',
);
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
await shot('learnt');
await tap(0, 2);
ok('X practises again', (await mode()) === 'play' && (await p.evaluate(() => __game.prac.stage)) === 0);
await adv(1);
for (let k = 0; k < (duo ? 7 : 6); k++) {
  await tap(0, 9, 0.4);
  if (!k) {
    ok('pause', (await mode()) === 'pause');
    await shot('pause');
  }
  await tap(0, 13, 0.1);
  await tap(0, 0, 0.4);
}
ok('every part skipped from the menu', (await mode()) === 'learnt');
await adv(1);
await tap(0, 0);
ok('then on to the plan', (await mode()) === 'plan');
await tap(0, 0);
ok('a real day starts', (await mode()) === 'intro');
await adv(4);
ok(
  'with its clock and no coach',
  await p.evaluate(
    () =>
      __game.mode === 'play' &&
      !__game.prac &&
      !document.querySelector('.hud').className.includes('prac') &&
      getComputedStyle(document.querySelector('.clock')).display !== 'none' &&
      ![...document.querySelectorAll('.arw')].some(e => e.style.display !== 'none') &&
      __game.S.dayLength < 1000,
  ),
);
await b.close();
console.log(fails ? fails + ' FAILED' : 'ALL OK');
process.exit(fails ? 1 : 0);
