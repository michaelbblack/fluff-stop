// The title screen that plays by itself, in the built game with emulated pads: when it starts, every way to end it, that it leaves no
// trace, and that it can run for hours. node tools/attract.mjs [flow|edges|trace|live|late|loops [how many]]   GAME=path tests another build
import { createRequire } from 'module';
import path from 'path';
const { chromium } = createRequire('/')('playwright');
const only = process.argv[2],
  LAPS = +(process.argv[3] || 54);
const b = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
let fails = 0;
const SMALL = { width: 480, height: 270 }; // drawing in software is slow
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
    vibrationActuator: {
      playEffect() {
        window.__rumbles = (window.__rumbles || 0) + 1;
        return Promise.resolve();
      },
    },
  });
  window.__pads = [mk(0), mk(1), null, null];
  navigator.getGamepads = () => window.__pads;
  // everything that is asked for and has to be given back
  window.__gl = {};
  for (const k of ['Buffer', 'Texture', 'Framebuffer', 'Renderbuffer', 'Program', 'Shader', 'VertexArray']) {
    window.__gl[k] = 0;
    const P = WebGL2RenderingContext.prototype,
      make = P['create' + k],
      drop = P['delete' + k];
    P['create' + k] = function (...a) {
      window.__gl[k]++;
      return make.apply(this, a);
    };
    P['delete' + k] = function (o) {
      if (o) window.__gl[k]--;
      return drop.call(this, o);
    };
  }
  window.__every = 0;
  const every = window.setInterval,
    stop = window.clearInterval;
  window.setInterval = (...a) => (window.__every++, every(...a));
  window.clearInterval = id => (id && window.__every--, stop(id));
};
/** A page on the title screen, in a browser of its own, with what is needed to press things. */
async function open(q, kept = {}, viewport = { width: 1280, height: 720 }) {
  const c = await b.newContext({ viewport, hasTouch: true }),
    p = await c.newPage();
  p.on('pageerror', e => {
    fails++;
    console.log('[error]', e.stack.slice(0, 600));
  });
  p.on('console', m => m.type() === 'error' && console.log('[console]', m.text().slice(0, 300)));
  await p.addInitScript(init);
  await p.addInitScript(kept => {
    if (!sessionStorage.told) for (const k in kept) localStorage.setItem('fluff.' + k, JSON.stringify(kept[k]));
    sessionStorage.told = 1;
  }, kept);
  await p.goto('file://' + path.resolve(process.env.GAME || 'dist/fluff-stop.html') + '?' + q);
  await p.waitForFunction('window.__ready', null, { timeout: 90000 });
  const ev = (f, a) => p.evaluate(f, a),
    k = {
      p,
      ev,
      adv: (s, dt = 1 / 60) => ev(([s, dt]) => __game.adv(s, dt), [s, dt]),
      mode: () => ev(() => __game.mode),
      at: () => ev(() => __game.L.id),
      slots: () => ev(() => __game.game.slots.join()),
      kept: () => ev(() => JSON.stringify(Object.entries(localStorage).sort())),
      set: (i, n, v) => ev(([i, n, v]) => (__pads[i].buttons[n] = { pressed: v, value: +v }), [i, n, v]),
      stick: (i, x, y) => ev(([i, x, y]) => __pads[i].axes.splice(0, 2, x, y), [i, x, y]),
      async tap(i, n, after = 0.15) {
        await k.set(i, n, true);
        await k.adv(0.05);
        await k.set(i, n, false);
        await k.adv(0.05 + after);
      },
      /** Waits for a trip and what follows it to be over. */
      settled: () =>
        p.waitForFunction(
          () => !__game.game.moving && !document.querySelector('.curtain').classList.contains('on'),
          null,
          { timeout: 60000 },
        ),
      async start(id, n) {
        await ev(([id, n]) => __game.startAttract(id, n), [id, n]);
        await k.settled();
        await k.adv(1);
      },
      /** The title's garden catches up a slice a frame. */
      async calm() {
        for (let i = 0; i < 400 && (await ev(() => __game.game.warming)); i++) await k.adv(0.05);
        await k.adv(0.5);
      },
      close: () => c.close(),
    };
  return k;
}

async function flow() {
  const k = await open('manual&quality=0&nodemo&attract=3');
  const before = await k.kept();
  // a worn pad that rests off centre and trembles
  await k.stick(0, 0.27, -0.05);
  await k.adv(0.1);
  for (let i = 0; i < 10; i++) {
    await k.stick(0, 0.27 + (i % 2) * 0.05, -0.05);
    await k.p.waitForTimeout(12);
    await k.adv(0.2);
  }
  ok('not yet after two seconds', (await k.mode()) === 'title');
  // the browser hands on the mouse when it has time for it, which in software can take a while
  await k.ev(() => {
    window.__stirred = 0;
    for (const type of ['pointermove', 'wheel']) addEventListener(type, () => window.__stirred++);
  });
  let x = 300;
  const stirred = async act => {
    const n = await k.ev(() => window.__stirred);
    await act();
    await k.p.waitForFunction(n => window.__stirred > n, n, { timeout: 10000, polling: 10 });
  };
  const nudge = {
    'a mouse that moves': () => stirred(() => k.p.mouse.move((x += 60), 300)),
    'the wheel': () => stirred(() => k.p.mouse.wheel(0, 40)),
    'a key the game has no use for': () => k.p.keyboard.press('q'),
    'a stick': async () => {
      await k.stick(1, -0.5, 0);
      await k.adv(0.05);
      await k.stick(1, 0, 0);
    },
    'a click of a stick': () => k.tap(1, 10),
  };
  await stirred(() => k.p.mouse.move(200, 200));
  for (const [name, act] of Object.entries(nudge)) {
    for (let i = 0; i < 2; i++) {
      await act();
      await k.adv(2.4);
    }
    ok(`${name} puts it off`, (await k.mode()) === 'title' && !(await k.ev(() => __game.game.moving)));
  }
  await k.stick(0, 0.3, -0.05);
  await k.adv(0.8);
  await k.settled();
  await k.adv(1.5);
  ok('left alone it starts, drift or no drift', (await k.mode()) === 'attract');
  ok(
    'it says what it is, and what to do',
    await k.ev(
      () =>
        document.querySelector('.adem').textContent === 'Demo' + __game.L.name &&
        /Press any button to play/.test(document.querySelector('.ago').textContent) &&
        document.querySelector('.att').offsetWidth > 0,
    ),
  );
  await k.adv(12, 1 / 30);
  ok(
    'no button prompts, hints or call-outs',
    await k.ev(
      () =>
        [...document.querySelectorAll('.prompt, .tip, .ask')].every(e => !e.textContent) &&
        !document.querySelector('.callout.on') &&
        !document.querySelector('.hud .key:not(.pawm *)'),
    ),
  );
  const middle = async q => {
    const r = await k.p.locator(q).first().boundingBox();
    return [r.x + r.width / 2, r.y + r.height / 2];
  };
  await k.ev(() => __game.go('title'));
  const slot = await middle('.slot'),
    saves = await middle('.mv');
  // every way of saying "I am here". down and up are what a hand does, and between them time goes by
  const ways = {
    A: [() => k.set(0, 0, true), () => k.set(0, 0, false)],
    'X, which would open How to play': [() => k.set(1, 2, true), () => k.set(1, 2, false)],
    Menu: [() => k.set(0, 9, true), () => k.set(0, 9, false)],
    'A, held for a long time': [
      () => k.set(0, 0, true),
      async () => {
        await k.adv(2);
        await k.set(0, 0, false);
      },
    ],
    'the button in the middle': [() => k.set(0, 16, true), () => k.set(0, 16, false)],
    'a push of the stick': [() => k.stick(1, 0, 1), () => k.stick(1, 0, 0)],
    'the key F': [() => k.p.keyboard.down('f'), () => k.p.keyboard.up('f')],
    'the space bar': [() => k.p.keyboard.down(' '), () => k.p.keyboard.up(' ')],
    'a key the game has no use for': [() => k.p.keyboard.down('z'), () => k.p.keyboard.up('z')],
    'a click where a seat will be': [() => k.p.mouse.move(...slot).then(() => k.p.mouse.down()), () => k.p.mouse.up()],
    'a click where Move scores will be': [
      () => k.p.mouse.move(...saves).then(() => k.p.mouse.down()),
      () => k.p.mouse.up(),
    ],
    'a tap on the screen': [() => k.p.touchscreen.tap(...slot), () => {}],
  };
  for (const [name, [down, up]] of Object.entries(ways)) {
    await k.start('springs');
    const was = await k.mode();
    await down();
    await k.p.waitForTimeout(20);
    await k.adv(1 / 60);
    const now = await k.mode();
    await k.adv(0.6);
    await up();
    await k.p.waitForTimeout(20);
    await k.adv(0.6);
    ok(
      `${name}: the title at once, and nothing else`,
      was === 'attract' &&
        now === 'title' &&
        (await k.mode()) === 'title' &&
        (await k.slots()) === ',' &&
        (await k.ev(() => !document.querySelector('.saves') && document.querySelector('.att').offsetWidth === 0)),
    );
    await k.calm();
  }
  await k.start('springs');
  await k.p.mouse.move(500, 500);
  await k.p.mouse.move(560, 500);
  await k.adv(0.2);
  ok('a bump against the mouse does not end it', (await k.mode()) === 'attract');
  // on the way there
  await k.tap(0, 0);
  await k.calm();
  await k.ev(() => __game.startAttract('lagoon', 0));
  await k.tap(0, 0, 0);
  await k.settled();
  await k.adv(0.5);
  ok(
    'pressed before the loading: no trip at all',
    (await k.mode()) === 'title' && (await k.at()) === 'springs' && (await k.slots()) === ',',
  );
  await k.start('lagoon', 0);
  await k.tap(0, 0, 0.4);
  await k.calm();
  ok(
    'the title stays where the look ended, without a trip',
    (await k.at()) === 'lagoon' && (await k.mode()) === 'title',
  );
  await k.tap(0, 0);
  ok('the next press joins as ever', (await k.slots()) === 'g0,');
  ok('nothing was written down', (await k.kept()) === before);
  // somebody is sitting there: it takes longer, and they keep their seat
  await k.adv(6);
  ok('with a seat taken it waits longer', (await k.mode()) === 'title' && !(await k.ev(() => __game.game.moving)));
  await k.adv(2.5);
  await k.settled();
  await k.adv(1);
  ok('but not for ever', (await k.mode()) === 'attract');
  await k.tap(1, 0, 0.4);
  await k.calm();
  ok('and the seat is kept', (await k.slots()) === 'g0,');
  // a panel on the title screen is not nobody
  await k.tap(0, 1);
  await k.tap(0, 2);
  await k.adv(8);
  ok('not over How to play', (await k.mode()) === 'learn');
  await k.tap(0, 1, 0.5);
  await k.calm();
  await k.p.click('[data-saves]');
  await k.adv(8);
  ok('not over Move scores', (await k.mode()) === 'title' && (await k.ev(() => __game.game.savesOpen)));
  await k.close();
  for (const q of ['manual&quality=0', 'manual&quality=0&attract=0']) {
    const n = await open(q);
    await n.adv(150, 1 / 20);
    ok(`?${q}: never`, (await n.mode()) === 'title');
    await n.close();
  }
}

/** A whole look at one garden, sped up. Gives the score it ended with. */
const watch = k =>
  k.ev(async () => {
    let end = null;
    for (let i = 0; i < 4000 && __game.mode === 'attract'; i++) {
      __game.adv(0.5, 1 / 30);
      if (__game.attract?.phase === 'end')
        end = { score: __game.S.score, stars: document.querySelectorAll('.aend .i:not(.off)').length };
      await new Promise(r => setTimeout(r));
    }
    return end;
  });
async function trace() {
  let k = await open('manual&quality=0&nodemo&attract=3');
  const before = await k.kept(),
    picks = await k.ev(() => JSON.stringify(__game.picks)),
    staff = () => k.ev(() => __game.S.players.map(p => p.trait).join());
  await k.start('neon', 0);
  ok('the animals of that day play', (await staff()) === 'pj,koda' && (await k.at()) === 'neon');
  const end = await watch(k);
  ok(`Neon Lane to the end: ${end?.score}, ${end?.stars} stars`, end?.stars >= 3);
  await k.calm();
  ok('then the title again', (await k.mode()) === 'title' && (await k.ev(() => !!document.querySelector('.title'))));
  ok('nothing was written down', (await k.kept()) === before);
  ok('nothing shook', !(await k.ev(() => window.__rumbles)));
  await k.tap(0, 0);
  await k.tap(1, 0);
  await k.settled();
  await k.adv(0.6);
  ok('whoever goes on is back in Willow Springs', (await k.mode()) === 'choose' && (await k.at()) === 'springs');
  ok(
    'with the animals they had',
    (await k.ev(() => JSON.stringify(__game.picks.map(p => ({ ...p, ready: false }))))) === picks,
  );
  ok('and still nothing is written down', (await k.kept()) === before);
  await k.tap(0, 0);
  await k.tap(1, 0);
  await k.p.waitForTimeout(800);
  await k.adv(0.5);
  ok(
    'and straight to the plan of Willow Springs',
    (await k.mode()) === 'plan' && /Willow Springs/.test(await k.p.textContent('.pages h2')),
  );
  await k.close();

  const best = { score: 3000, splits: [[10, 100]], roles: ['host', 'herbalist'] };
  k = await open('manual&quality=0&nodemo&attract=3', {
    openall: true,
    garden: 'snow',
    'best4.neon.regulars': best,
    learnt: ['rings'],
  });
  const all = await k.kept();
  await k.start('neon', 1);
  await watch(k);
  await k.calm();
  await k.adv(3);
  await k.settled();
  await k.adv(1);
  ok(
    'the next garden follows by itself: ' + (await k.at()),
    (await k.mode()) === 'attract' && (await k.at()) !== 'neon',
  );
  await k.tap(0, 5, 0.4);
  await k.calm();
  await k.tap(0, 0);
  await k.tap(1, 0);
  await k.settled();
  await k.adv(0.6);
  await k.tap(0, 0);
  await k.tap(1, 0);
  await k.p.waitForTimeout(800);
  await k.adv(0.5);
  ok(
    'the garden menu stands on the garden that was theirs',
    (await k.mode()) === 'garden' &&
      (await k.at()) === 'snow' &&
      /Snowdrop/.test(await k.p.textContent('.gcard.sel h2')),
  );
  ok('every best score, hint and choice is as it was', (await k.kept()) === all);
  await k.tap(0, 1, 0.5);
  await k.tap(0, 1);
  await k.tap(0, 1, 0.5);
  // How to play, straight from a title screen that stands in another garden
  await k.start('maple', 0);
  await k.tap(0, 0, 0.4);
  await k.calm();
  await k.tap(0, 2, 0.5);
  await k.tap(0, 13);
  await k.tap(0, 0);
  await k.settled();
  await k.adv(1);
  ok('How to play still plays in Willow Springs', (await k.mode()) === 'demo' && (await k.at()) === 'springs');
  await k.tap(0, 1);
  await k.settled();
  await k.adv(0.5);
  ok('and closes to the title', (await k.mode()) === 'title');
  // nine gardens before any comes twice, and never the same one twice running
  const order = [];
  for (let i = 0; i < 18; i++) {
    await k.start();
    order.push(await k.at());
    await k.tap(0, 3, 0.4);
    await k.calm();
  }
  ok(
    'all nine before any comes again: ' + order.join(' '),
    order.every((g, i) => g !== order[i - 1]) && new Set(order).size === 9,
  );
  await k.close();
}

/** The moments in between: the curtain coming down, and the title's garden still catching up behind the veil. */
async function edges() {
  let k = await open('manual&quality=0&nodemo&attract=35');
  const clear = () =>
      k.ev(
        () => !__game.game.veiled && !__game.game.warming && !document.querySelector('.veil').classList.contains('on'),
      ),
    /** To the end of a look, by itself, and not a frame further than the title. */
    ended = async (id, n) => {
      await k.start(id, n);
      await k.ev(async () => {
        while (__game.mode === 'attract' && __game.attract.phase !== 'out') {
          __game.adv(0.1, 1 / 30);
          await new Promise(r => setTimeout(r));
        }
        while (__game.mode === 'attract') __game.adv(1 / 60);
      });
      return k.ev(() => __game.mode === 'title' && __game.game.warming > 0);
    };
  await k.p.waitForTimeout(1200); // it slides into its place
  const { x, y, width, height } = await k.p.locator('.mv').boundingBox();
  await k.ev(() => __game.startAttract('lagoon', 0));
  await k.p.mouse.click(x + width / 2, y + height / 2);
  const during = await k.ev(() => __game.game.moving && !__game.game.savesOpen);
  await k.settled();
  await k.adv(0.5);
  ok(
    'a click on Move scores while the curtain comes down only calls it off',
    during && (await k.mode()) === 'title' && !(await k.ev(() => __game.game.savesOpen)),
  );
  await k.p.mouse.click(x + width / 2, y + height / 2);
  ok('and the next one opens it', await k.ev(() => __game.game.savesOpen));
  await k.close();
  k = await open('manual&quality=0&nodemo&attract=35');
  let there = await ended('neon', 0);
  await k.set(0, 2, true);
  await k.adv(1 / 60);
  await k.set(0, 2, false);
  ok('X on the first picture of the title opens How to play', there && (await k.mode()) === 'learn');
  await k.calm();
  ok('and its veil lifts', (await k.mode()) === 'learn' && (await clear()));
  await k.tap(0, 1, 0.5);
  there = await ended('neon', 1);
  await k.tap(0, 2, 0);
  await k.adv(0.3);
  await k.ev(() => (__game.game.warming ||= 60 * 42)); // as on a slow machine, which is not there yet
  await k.tap(0, 13, 0);
  await k.tap(0, 0, 0);
  await k.settled();
  await k.adv(0.5);
  ok('Watch the demo straight after it is there to be seen', there && (await k.mode()) === 'demo' && (await clear()));
  await k.tap(0, 1);
  await k.settled();
  await k.adv(0.5);
  there = await ended('springs', 0);
  await k.set(0, 0, true);
  await k.adv(1 / 60);
  await k.set(0, 0, false);
  await k.calm();
  const seated = (await k.slots()) === 'g0,';
  await k.adv(40, 1 / 20);
  ok(
    'somebody who joins while the title is catching up gets the long wait',
    there && seated && (await k.mode()) === 'title' && !(await k.ev(() => __game.game.moving)),
  );
  // a towel is hung, and the buzz that follows a moment later finds the title screen
  await k.start('springs', 0);
  await k.ev(async () => {
    const G = __game;
    for (let i = 0; i < 9000 && G.mode === 'attract'; i++) {
      const n = document.querySelectorAll('.tk').length;
      G.adv(1 / 60);
      if (document.querySelectorAll('.tk').length > n) return;
      if (i % 60 === 0) await new Promise(r => setTimeout(r));
    }
  });
  const hung = await k.ev(() => __game.mode === 'attract' && !!document.querySelector('.tk'));
  await k.tap(1, 0, 0);
  await k.p.waitForTimeout(400);
  ok('no pad shakes for a towel hung in the show', hung && !(await k.ev(() => window.__rumbles)));
  await k.close();
}

/** On the real clock, with sound, as somebody would find it. */
async function live() {
  const k = await open('quality=0&attract=2', {}, SMALL),
    { p } = k;
  await p.waitForFunction(() => __game.mode === 'attract', null, { timeout: 60000 });
  ok('starts on the real clock', true);
  await p.waitForFunction(() => __game.S.time > 3, null, { timeout: 60000 });
  ok('the sound stays asleep until somebody comes', await k.ev(() => __game.audio.state !== 'running'));
  await p.screenshot({ path: 'shots/attract-live.png' });
  await p.keyboard.press('f');
  await p.waitForFunction(() => __game.mode === 'title', null, { timeout: 5000 });
  await p.waitForFunction(() => __game.audio.state === 'running', null, { timeout: 5000 });
  ok('a key wakes the sound', true);
  await p.waitForFunction(() => !__game.game.warming && !document.querySelector('.veil.on'), null, { timeout: 20000 });
  ok('and nobody has joined by accident', (await k.slots()) === ',');
  await p.screenshot({ path: 'shots/attract-title.png' });
  await k.close();
}

/** Plays one look to its end, or ends it with a key, and says what had to be prepared late: in the show, or for the title after it. */
const shaders = (k, press) =>
  k.ev(async press => {
    const G = __game,
      I = G.R.renderer.info,
      had = new Set(I.programs.map(q => q.id)),
      out = { late: 0, stars: 0 },
      look = () => {
        for (const q of I.programs) if (!had.has(q.id)) (had.add(q.id), out.late++);
      },
      t0 = performance.now();
    for (let n = 0; G.mode === 'attract' && performance.now() - t0 < 80000; n++) {
      if (press && n === 40)
        for (const type of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(type, { code: 'KeyQ' }));
      G.adv(0.25, 1 / 24);
      if (!G.game.veiled && G.mode === 'attract') G.render();
      look();
      if (G.attract?.phase === 'end') out.stars = document.querySelectorAll('.aend .i:not(.off)').length;
      await new Promise(r => setTimeout(r));
    }
    while (G.game.warming) {
      G.adv(1 / 60);
      await new Promise(r => setTimeout(r));
    }
    for (let i = 0; i < 3; i++) {
      G.adv(1 / 60);
      G.render();
      look();
    }
    return out;
  }, press);
const undrawn = k =>
  k.ev(() => {
    for (const f of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'])
      WebGL2RenderingContext.prototype[f] = () => {};
  });
/** No garden needs a new shader once its curtain is up, nor does the title when the players' own animals are back. */
async function late() {
  for (const quality of [1, 3]) {
    const k = await open('manual&quality=' + quality, {}, SMALL),
      bad = [];
    await undrawn(k);
    let i = 0;
    for (const id of ['springs', 'lagoon', 'maple', 'square', 'rooftop', 'snow', 'neon', 'springs']) {
      await k.start(id, i % 3);
      const said = await shaders(k, i++ % 2 === 1);
      if (said.late) bad.push(`${id} ${said.late}`);
    }
    ok(`quality ${quality}: no shader comes late, in a show or on the title after it ${bad}`, !bad.length);
    await k.close();
  }
}

/** For hours: whatever a garden brings along it has to take with it again. */
async function loops() {
  const k = await open('manual&quality=1&attract=3', {}, SMALL),
    cdp = await k.p.context().newCDPSession(k.p);
  await cdp.send('Performance.enable');
  await undrawn(k);
  const rows = [];
  const count = async () => {
    for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage');
    const { metrics } = await cdp.send('Performance.getMetrics'),
      m = n => metrics.find(q => q.name === n).value;
    return {
      ...(await k.ev(() => {
        const I = __game.R.renderer.info;
        let things = 0;
        __game.scene.traverse(() => things++);
        return {
          geometries: I.memory.geometries,
          textures: I.memory.textures,
          programs: I.programs.length,
          things,
          timers: window.__every,
          elements: document.querySelectorAll('*').length,
          ...window.__gl,
        };
      })),
      nodes: m('Nodes'),
      listeners: m('JSEventListeners'),
      heap: +(m('JSHeapUsedSize') / 1e6).toFixed(1),
    };
  };
  const tardy = [],
    lost = [];
  // always in the same order, so that every lap can be held against the one before it
  const order = ['lagoon', 'maple', 'square', 'rooftop', 'snow', 'neon', 'beach', 'hotel', 'springs'],
    n = order.length;
  for (let i = 0; i < LAPS; i++) {
    const id = order[i % n];
    await k.start(id, Math.floor(i / n) % 3);
    const said = await shaders(k);
    await k.calm();
    await k.ev(() => __game.render());
    if (said.late) tardy.push(id);
    if (said.stars < 3) lost.push(id);
    if (i % n === n - 1) {
      rows.push(await count());
      console.log(`     after ${i + 1}: ${JSON.stringify(rows.at(-1))}`);
    }
  }
  ok(`${LAPS} gardens, three stars or more in each ${lost}`, !lost.length);
  ok(`no shader comes late ${tardy}`, !tardy.length);
  if (rows.length < 6) return ok('at least 54 of them, to compare', false);
  // after three laps every day of every garden has been seen once. From then on each lap is held against the same days three laps before
  for (const n in rows[0]) {
    // animals wait to be used again, so a busier day than any before may still add a few of them
    const room = { heap: 4, nodes: 60, geometries: 4, VertexArray: 12, Buffer: 12 }[n] || 0;
    ok(
      `${n} do not grow: ${rows.map(r => r[n]).join(', ')}`,
      rows.slice(5).every((r, i) => r[n] <= rows[i + 2][n] + room),
    );
  }
  await k.close();
}
const all = { flow, edges, trace, live, late, loops };
for (const n of only ? [only] : Object.keys(all))
  try {
    await all[n]();
  } catch (e) {
    fails++;
    console.log('FAIL', n, e.stack.slice(0, 500));
  }
console.log(fails ? 'FAILED ' + fails : 'ALL OK');
await b.close();
process.exit(fails ? 1 : 0);
