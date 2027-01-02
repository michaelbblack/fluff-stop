// Unlocking gardens, travelling between them, and the hint button, with two emulated pads. node tools/travel.mjs unlock|lessons|hints
import { createRequire } from 'module';
import path from 'path';
const require = createRequire('/');
const { chromium } = require('playwright');
const b = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
let errs = 0,
  fails = 0;
p.on('pageerror', e => {
  errs++;
  console.log('[error]', e.stack.slice(0, 600));
});
p.on('console', m => m.type() === 'error' && console.log('[console]', m.text().slice(0, 300)));
await p.addInitScript(() => {
  const mk = i => ({
    id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)',
    index: i,
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    vibrationActuator: {
      playEffect() {
        window.__rumbles = (window.__rumbles || 0) + 1;
        return Promise.resolve();
      },
    },
  });
  window.__pads = [mk(0), mk(1), null, null];
  navigator.getGamepads = () => window.__pads;
});
const part = process.argv[2] || 'unlock',
  url = q =>
    'file://' + path.resolve('dist/fluff-stop.html') + '?manual&quality=0&' + (q.includes('day=') ? '' : 'day=12&') + q;
const open = async q => {
  await p.goto(url(q));
  await p.waitForFunction('window.__ready', null, { timeout: 90000 });
};
const ok = (n, v) => {
    if (!v) fails++;
    console.log(v ? 'ok  ' : 'FAIL', n);
  },
  ev = (f, a) => p.evaluate(f, a),
  mode = () => ev(() => __game.mode),
  adv = s => ev(s => __game.adv(s), s),
  at = () => ev(() => __game.L.id),
  text = q => ev(q => document.querySelector(q)?.textContent || '', q);
const tap = async (i, k, after = 0.15) => {
  await ev(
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
const trip = async id => {
    await p.waitForFunction(
      id => __game.L.id === id && !document.querySelector('.curtain').classList.contains('on'),
      id,
      { timeout: 60000 },
    );
    await adv(0.6);
  },
  join = async () => {
    await tap(0, 0);
    await tap(1, 0);
    await tap(0, 0);
    await tap(1, 0);
    await p.waitForTimeout(800);
    await adv(0.6);
  };
const day = async score => {
  await tap(0, 0);
  await adv(3);
  ok('a day in ' + (await at()), (await mode()) === 'play');
  await ev(s => {
    __game.adv(6);
    __game.S.score = s;
    __game.adv(11);
  }, score);
  await adv(3);
  ok('results', (await mode()) === 'results');
  await adv(1);
};
if (part === 'unlock') {
  await open('nodemo');
  await join();
  ok('nobody has stars: straight to the plan', (await mode()) === 'plan');
  await day(1000);
  ok('one star opens nothing', !(await text('.opened')));
  await tap(0, 0, 0.2);
  await adv(3);
  await ev(() => {
    __game.adv(4);
    __game.S.score = 1700;
    __game.adv(14);
  });
  await adv(4);
  ok(
    'two stars open Moonlight Lagoon: ' + (await text('.opened')),
    /Moonlight Lagoon is open/.test(await text('.opened')),
  );
  await tap(1, 3, 0.6);
  ok('Y goes to the gardens', (await mode()) === 'garden');
  ok(
    'the new one is picked and marked',
    /Lagoon/.test(await text('.gcard.sel h2')) && /New/.test(await text('.gcard.sel')),
  );
  await tap(0, 15);
  ok('Snow Day is shut', /1 more star/.test(await text('.gcard.sel')));
  await tap(0, 13);
  ok('down goes to the row below', /Snowdrop Ridge/.test(await text('.gcard.sel h2')));
  await tap(0, 12);
  ok('and up comes back', /Snow Day/.test(await text('.gcard.sel h2')));
  await tap(0, 0);
  ok('and stays shut', (await mode()) === 'garden' && (await at()) === 'springs');
  await tap(0, 14);
  await tap(0, 0);
  await trip('lagoon');
  ok(
    'off to Moonlight Lagoon ' +
      (await ev(() => [...document.querySelectorAll('.twist')].map(e => e.textContent.slice(0, 20)).join())) +
      (await text('.pages h2')),
    (await mode()) === 'plan' &&
      /Moonlight Lagoon/.test(await text('.pages h2')) &&
      /Firefly trail/.test(
        (await text('.quirk.twist:nth-of-type(3)')) +
          (await ev(() => [...document.querySelectorAll('.twist')].map(e => e.textContent).join())),
      ),
  );
  await tap(0, 1, 0.5);
  ok('B goes back to the gardens', (await mode()) === 'garden');
  await tap(0, 0, 0.6);
  ok('same garden, no trip', (await mode()) === 'plan');
  await day(3500);
  ok('five stars open more, Snow Day first', /Snow Day/.test(await text('.opened')));
  await tap(1, 3, 0.6);
  await tap(0, 2, 0.3);
  ok('X opens them all', await ev(() => !document.querySelector('.gcard.shut')));
  await tap(0, 2, 0.3);
  ok('and locks them again', await ev(() => !!document.querySelector('.gcard.shut')));
  await open('nodemo');
  ok('it remembers the garden', (await at()) === 'lagoon');
  ok(
    'and the scores',
    await ev(
      () =>
        JSON.parse(localStorage['fluff.best4.lagoon.regulars']).score === 3500 &&
        JSON.parse(localStorage['fluff.best4.regulars']).score === 1700,
    ),
  );
  await join();
  ok('gardens come after the animals', (await mode()) === 'garden');
}
if (part === 'lessons') {
  // practice and the demo borrow Willow Springs and give your garden back
  await open('nodemo&all&garden=snow');
  await join();
  await tap(0, 0, 0.6);
  ok('plan in the snow', (await mode()) === 'plan' && (await at()) === 'snow');
  await tap(0, 3, 0.5);
  ok('this garden’s own rules come first', /Try the garden/.test(await text('.o.sel')));
  await tap(0, 13, 0.1);
  await tap(0, 0);
  await trip('springs');
  ok('practice is in Willow Springs', await ev(() => !!__game.prac));
  await tap(0, 9, 0.4);
  for (let i = 0; i < 12 && (await text('.o.sel span')) !== 'Leave practice'; i++) await tap(0, 13, 0.05);
  await tap(0, 0);
  await trip('snow');
  ok('leaving it brings you back', (await mode()) === 'plan');
  await tap(0, 0);
  await adv(3.2);
  await adv(2);
  const before = await ev(() => __game.S.time.toFixed(2));
  await tap(0, 9, 0.4);
  await tap(0, 13, 0.05);
  await tap(0, 13, 0.05);
  await tap(0, 0);
  await trip('springs');
  ok('demo from the pause menu', (await mode()) === 'demo');
  await adv(3);
  await tap(0, 1);
  await trip('snow');
  ok(
    'and your day is where you left it',
    (await mode()) === 'pause' && Math.abs((await ev(() => __game.S.time)) - before) < 0.3,
  );
  await tap(0, 1, 0.4);
  ok('playing on', (await mode()) === 'play');
  // somebody who knew the Lagoon before the scarf trio came: that one new thing is offered, once, in whichever garden comes first
  await open('all&garden=lagoon');
  await ev(() => localStorage.setItem('fluff.learnt', JSON.stringify(['fullhouse', 'trail', 'rings', 'stove', 'ice'])));
  await ev(() => localStorage.setItem('fluff.seenLearn', 'true'));
  await open('all&garden=lagoon');
  await join();
  if ((await mode()) === 'garden') await tap(0, 0, 1);
  ok('the scarf trio is offered: ' + (await text('.o.sel')), /Try it out: The scarf trio/.test(await text('.o.sel')));
  await tap(0, 13, 0.1);
  await tap(0, 0);
  ok('or not', (await mode()) === 'plan' && (await ev(() => localStorage['fluff.learnt'].includes('scarves'))));
  await open('all&garden=snow');
  await join();
  if ((await mode()) === 'garden') await tap(0, 0, 1);
  ok('and not a second time, in the snow', (await mode()) === 'plan');
}
if (part === 'hints') {
  const tips = () => ev(() => [...document.querySelectorAll('.tip')].map(e => e.textContent)),
    start = async q => {
      await open('nodemo&all&day=240&' + q);
      await join();
      await tap(0, 0, 0.6);
      await tap(0, 0);
      await adv(3);
    };
  await start('garden=springs');
  ok('the button is on show: ' + (await text('.ask')), /LB.*What next/.test(await text('.ask')));
  await adv(3);
  ok('quiet at first', (await tips()).join('') === '');
  await adv(6);
  let t = await tips();
  ok('stuck for a while: a hint offers itself: ' + t, t.join('').length > 5);
  ok('with an arrow', await ev(() => [...document.querySelectorAll('.arw')].some(e => e.style.display !== 'none')));
  await start('garden=maple');
  await adv(12);
  ok('Maple Hollow waits to be asked', (await tips()).join('') === '');
  await tap(1, 4, 0.5);
  t = await tips();
  ok('LB asks, for that player only: ' + t, t[1].length > 5 && !t[0]);
  await adv(9);
  ok('and it goes away again', (await tips()).join('') === '');
  await start('garden=snow');
  const setTo = async word => {
    await tap(0, 9, 0.4);
    for (let i = 0; i < 12 && (await text('.o.sel span')) !== 'What next? hints'; i++) await tap(0, 13, 0.05);
    for (let i = 0; i < 3 && !(await text('.o.sel')).includes(word); i++) await tap(0, 15, 0.1);
    ok('pause menu: ' + word, (await text('.o.sel')).includes(word));
    await tap(0, 1, 0.4);
  };
  await setTo('Off');
  ok('switched off: no button on show', !(await text('.ask')));
  await tap(0, 4, 0.5);
  ok('LB says so', /No hints here/.test(await text('#lay')) && (await tips()).join('') === '');
  await setTo('Always');
  await tap(0, 4, 0.5);
  ok('now it answers: ' + (await tips())[0], (await tips())[0].length > 5);
  // every plan is new to somebody: no garden leaves them without an answer
  for (const g of ['lagoon', 'square', 'rooftop', 'snow', 'neon', 'beach', 'hotel']) {
    await start('garden=' + g);
    await setTo('By garden');
    await adv(4);
    await tap(0, 4, 0.5);
    t = await tips();
    ok(`${g} answers when asked: ${t}`, t[0].length > 5 && !t[1]);
  }
}
console.log(errs || fails ? `${fails} FAILED, ${errs} errors` : 'ALL OK');
await b.close();
process.exit(errs || fails ? 1 : 0);
