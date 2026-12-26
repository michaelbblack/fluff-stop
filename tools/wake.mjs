// Controller trouble, as seen on a tablet: lost focus, new pad numbers, slow frames, touch as the way out. GAME=path tests another build.
import { createRequire } from 'module';
import path from 'path';
const require = createRequire('/');
const { chromium } = require('playwright');
const b = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
let fails = 0;
const ok = (n, v) => {
  if (!v) fails++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
const init = () => {
  const mk = i => ({
    id: 'Xbox Wireless Controller',
    index: i,
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
  });
  window.__mk = mk;
  window.__pads = [mk(0), null, null, null];
  navigator.getGamepads = () => window.__pads;
  window.__focus = true;
  document.hasFocus = () => window.__focus;
};
const open = async (q, size = { width: 1133, height: 660 }) => {
  const c = await b.newContext({ viewport: size, hasTouch: true }),
    p = await c.newPage();
  p.on('pageerror', e => {
    fails++;
    console.log('[error]', e.stack.slice(0, 400));
  });
  await p.addInitScript(init);
  await p.goto('file://' + path.resolve(process.env.GAME || 'dist/fluff-stop.html') + q);
  await p.waitForFunction('window.__ready', null, { timeout: 110000 });
  return p;
};
const kit = p => {
  const ev = (f, a) => p.evaluate(f, a),
    adv = s => ev(s => __game.adv(s), s),
    set = (i, k, v) =>
      ev(
        ([i, k, v]) => {
          __pads[i].buttons[k] = { pressed: v, value: +v };
        },
        [i, k, v],
      );
  return {
    ev,
    adv,
    set,
    mode: () => ev(() => __game.mode),
    pick: i => ev(i => __game.picks[i], i),
    tap: async (i, k) => {
      await set(i, k, true);
      await adv(0.05);
      await set(i, k, false);
      await adv(0.1);
    },
  };
};
const toChoose = async k => {
  await k.tap(0, 0);
  await k.tap(0, 3);
  ok('A then Y reaches the choose screen', (await k.mode()) === 'choose');
};
const menus = async () => {
  const p = await open('?manual&quality=0&nodemo'),
    k = kit(p);
  await toChoose(k);
  let a = await k.pick(0);
  await k.set(0, 15, true);
  await p.waitForTimeout(60);
  await k.set(0, 15, false);
  await p.waitForTimeout(60);
  await k.adv(0.1);
  ok('a quick press between two slow frames counts', (await k.pick(0)).look !== a.look);
  a = await k.pick(0);
  await k.adv(0.6);
  ok('and counts once', (await k.pick(0)).look === a.look);
  await k.ev(() => {
    __pads = [null, __mk(1), null, null];
  });
  await k.adv(0.1);
  await k.tap(1, 13);
  await k.tap(1, 15);
  ok(
    'pad that comes back with a new number still works',
    (await k.pick(0)).role !== a.role || (await k.pick(0)).look !== a.look,
  );
  await k.ev(() => {
    __pads[0] = __mk(0);
  });
  await k.adv(0.1);
  await k.tap(0, 0);
  ok('second pad takes the helper’s place', (await k.ev(() => __game.slots.join())) === 'g1,g0');
  await k.tap(0, 15);
  ok('and can choose', !(await k.pick(1)).ready);
  await p.context().close();
};
const touch = async () => {
  const p = await open('?manual&quality=0&nodemo'),
    k = kit(p);
  await toChoose(k);
  const t = async q => {
    const e = p.locator(q).first();
    if (!(await e.count())) return false;
    const r = await e.boundingBox();
    await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
    await k.adv(0.1);
    return r;
  };
  await k.ev(() => {
    __pads[0].buttons[13] = { pressed: true, value: 1 };
    __focus = false;
    dispatchEvent(new Event('blur'));
  });
  await k.adv(1);
  ok(
    'lost focus: says to tap the screen',
    await k.ev(() => /tap/i.test(document.querySelector('.wake.on')?.textContent || '')),
  );
  const row = (await k.pick(0)).row;
  await k.adv(0.5);
  ok('a button stuck by the freeze does nothing', (await k.pick(0)).row === row);
  await p.screenshot({ path: 'shots/wake.png' });
  let a = await k.pick(0);
  const r = await t('.choose.p0 .arr:last-child');
  ok('touch changes the cat', (await k.pick(0)).look !== a.look);
  ok(`arrow is finger sized (${r && [r.width | 0, r.height | 0]})`, r && r.width >= 40 && r.height >= 40);
  await k.ev(() => {
    __focus = true;
    dispatchEvent(new Event('focus'));
    __pads[0].buttons[13] = { pressed: false, value: 0 };
  });
  await k.adv(0.1);
  ok('note goes away', await k.ev(() => !document.querySelector('.wake.on')));
  await k.tap(0, 13);
  ok('pad works again', (await k.pick(0)).row === 1 - row);
  await k.ev(() => {
    __pads = [null, null, null, null];
  });
  await k.adv(0.1);
  await t('.choose.p0 .ready');
  await p.waitForTimeout(1700);
  ok('touch alone gets past this screen', (await k.mode()) === 'plan');
  await k.adv(0.6);
  // the page slides in on the real clock, however slow the machine is: tap it once it stands still
  await p.waitForFunction(
    () =>
      document.querySelector('.foot .go') &&
      !document
        .querySelector('.book')
        .getAnimations()
        .some(a => a.playState !== 'finished'),
  );
  await t('.foot .go');
  ok('and opens the gate', (await k.mode()) === 'intro');
  await k.ev(() => {
    __pads = [__mk(0), null, null, null];
  });
  await k.adv(3);
  if ((await k.mode()) === 'play') {
    await k.ev(() => {
      __focus = false;
      dispatchEvent(new Event('blur'));
    });
    await k.adv(0.1);
    ok('losing focus mid-day pauses', (await k.mode()) === 'pause');
    await k.ev(() => {
      __focus = true;
      dispatchEvent(new Event('focus'));
    });
    await k.adv(0.1);
    await k.tap(0, 0);
    ok('A carries on', (await k.mode()) === 'play');
  } else ok('day starts', false);
  await p.context().close();
};
const slow = async () => {
  const p = await open('?nodemo', { width: 1600, height: 900 });
  const pr = () => p.evaluate(() => __game.R.renderer.getPixelRatio());
  const a = await pr();
  let c = a;
  for (let i = 0; i < 40 && c === a; i++) {
    await p.waitForTimeout(500);
    c = await pr();
  }
  ok(`very slow device: detail drops by itself (${a} -> ${c})`, c < a);
  await p.context().close();
};
const all = { menus, touch, slow };
await Promise.all(
  (process.argv[2] ? [process.argv[2]] : Object.keys(all)).map(n =>
    all[n]().catch(e => {
      fails++;
      console.log('FAIL', n, e.message.slice(0, 200));
    }),
  ),
);
console.log(fails ? 'FAILED ' + fails : 'ALL OK');
await b.close();
process.exit(fails ? 1 : 0);
