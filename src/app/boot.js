// Loading, and the handle the browser tests use.
import { createBot } from '../bot.js';
import { initChars } from '../chars.js';
import { createEnv } from '../env.js';
import { createExtras } from '../extras.js';
import { createFx } from '../fx.js';
import { LEVEL as L, LEVELS, setLevel } from '../level.js';
import { createProps } from '../props.js';
import { carryOver, load } from '../saves.js';
import { clearLine, findPath, guestById, needOf } from '../sim.js';
import { startAttract } from './attract.js';
import { cam, frameShots, look } from './camera.js';
import { $, Q, R, audio, camera, game, hints, inp, quality, scene, settings, ui } from './context.js';
import { isOpen, setStage, travel } from './days.js';
import { handle } from './effects.js';
import { go } from './flow.js';
import { frame, smoother, tick, update } from './loop.js';
import { makePortraits, warm } from './photos.js';
import { openLearn, startTryout } from './teaching.js';
async function boot() {
  const wait = () => new Promise(r => setTimeout(r, 16)),
    say = s => {
      $('lt').textContent = s;
      return wait();
    };
  audio.setMusic(settings.music);
  audio.setSfx(settings.sfx);
  carryOver();
  await say('Warming the springs');
  {
    const g = Q.get('garden') || load('garden', 'springs');
    if (LEVELS[g] && (Q.has('garden') || isOpen(g))) setLevel(g);
  }
  game.env = createEnv(scene, { quality, renderer: R.renderer });
  R.setup(scene, camera);
  await say('Brushing everyone');
  await initChars({ quality });
  await say('Folding towels');
  game.props = createProps(scene, { quality });
  game.fx = createFx(scene, { quality });
  game.extras = createExtras(scene, { quality });
  setStage();
  ui.portraits = makePortraits();
  frameShots();
  addEventListener('resize', () => {
    R.resize();
    frameShots();
    if (smoother.still) R.render(); // a new size wipes the picture, and the next one is a moment away
  });
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => audio.resume());
  cam.p.copy(game.shots.title.p);
  cam.l.copy(game.shots.title.l);
  cam.f = game.shots.title.f;
  go('title');
  update(1 / 60, inp.poll(0));
  await say('Opening the gate');
  warm();
  update(1 / 60, inp.poll(0));
  if (quality > 2 && settings.quality === 'auto' && !Q.has('quality')) smoother.trial();
  else smoother.start();
  R.render();
  $('load').style.opacity = 0;
  setTimeout(() => $('load').remove(), 900);
  window.__game = {
    get S() {
      return game.day;
    },
    get mode() {
      return game.mode;
    },
    audio,
    go,
    slots: game.slots,
    R,
    scene,
    camera,
    env: game.env,
    get stage() {
      return game.stage;
    },
    settings,
    setSlots(a) {
      game.slots = a;
    },
    picks: game.picks,
    adv(sec, dt = 1 / 60) {
      const n = Math.round(sec / dt);
      for (let i = 0; i < n; i++) update(dt, inp.poll(performance.now()));
    },
    get demo() {
      return game.demo;
    },
    /** What the title screen plays by itself, and start(garden, which day) to have it at once. */
    get attract() {
      return game.attract;
    },
    startAttract,
    game,
    get prac() {
      return game.prac;
    },
    get menu() {
      return game.menu;
    },
    ui,
    tick,
    bots(v) {
      game.bots = v ? [createBot(0), createBot(1)] : [null, null];
    },
    render() {
      R.renderer.shadowMap.needsUpdate = true;
      R.render();
      return { ...R.renderer.info.render };
    },
    look,
    travel,
    startTryout,
    openLearn,
    hints,
    smoother,
    handle,
    L,
    needOf,
    guestById,
    nav: { findPath, clearLine },
  };
  window.__ready = true;
  if (!Q.has('manual')) {
    game.lastFrame = performance.now();
    requestAnimationFrame(frame);
  }
}
boot().catch(e => {
  console.error(e);
  $('lt').textContent = 'Something went wrong while loading: ' + e.message;
});
