// The pause menu.
import { HELPER, createBot } from '../bot.js';
import { LEVEL as L } from '../level.js';
import { save } from '../saves.js';
import { audio, game, inp, settings, ui, autoPick } from './context.js';
import { openDemo } from './demo-screen.js';
import { drawPause, drawPlan } from './draw.js';
import { go } from './flow.js';
import { smoother } from './loop.js';
import { isDead, seat } from './menus.js';
import { clearViews } from './views.js';
export const helperBot = i => createBot(i, HELPER[settings.helper] || HELPER.easy),
  HL = { easy: 'Easy-going', instep: 'In step', steady: 'Steady', keen: 'Keen' };
export function openPause(why, dev) {
  game.menu = { sel: 0, why, dev };
  game.mode = 'pause';
  audio.duck(true);
  drawPause();
}
export const holdOff = () =>
  game.day.players.forEach(p => {
    p.prev = 15;
  }); // buttons still held from a menu must be let go first
export function closePause() {
  holdOff();
  game.mode = 'play';
  audio.duck(false);
  ui.clear();
}
export function pauseAct(d, dir) {
  if (game.menu.items[game.menu.sel][0] === 'Helper') {
    const K = Object.keys(HL);
    settings.helper = K[(K.indexOf(settings.helper) + (dir || 1) + K.length) % K.length];
    save('settings', settings);
    [0, 1].forEach(i => {
      if (game.slots[i] === 'helper') game.bots[i] = helperBot(i);
    });
    game.menu.qnote =
      settings.helper === 'easy'
        ? 'Takes its time, and leaves mishaps for you to notice first.'
        : settings.helper === 'instep'
          ? L.game
            ? 'Easy-going on a day off.'
            : 'Starts easy-going and picks up the pace with you.'
          : settings.helper === 'steady'
            ? 'Keeps up, with the odd pause for thought.'
            : 'Never stops, and tidies up after you.';
    return drawPause();
  }
  if (game.menu.items[game.menu.sel][0] === 'Working') {
    settings.work = settings.work === 'tap' ? 'hold' : 'tap';
    save('settings', settings);
    game.menu.qnote =
      settings.work === 'tap'
        ? 'Press once and a job carries on by itself. Walk away to stop.'
        : 'Hold the button to work. Let go and the job waits for you.';
    return drawPause();
  }
  if (game.menu.items[game.menu.sel][0] === 'Rumble') {
    settings.rumble = !settings.rumble;
    save('settings', settings);
    if (settings.rumble) inp.rumble(game.menu.dev, 0.4, 0.6, 180);
    game.menu.qnote = settings.rumble ? 'If nothing shakes, this browser or controller can’t rumble.' : '';
    return drawPause();
  }
  const s = settings,
    k = game.menu.sel,
    KT = ['garden', 'on', 'off'];
  if (k === 11 && !dir) {
    game.mode = 'report';
    game.modeStart = game.time;
    return ui.report(smoother.report(), { dev: d.id }, inp);
  }
  if (k === 12 && !dir) return seat([0, 1].find(isDead), 'helper');
  const q = ['auto', '3', '2', '1', '0'];
  if (k === 0 && !dir) return closePause();
  if (k === 1 && !dir) {
    audio.duck(false);
    if (game.prac) {
      game.prac.skip();
      clearViews();
      ui.resetHud();
      return closePause();
    }
    return go('intro');
  }
  if (k === 2 && !dir) return openDemo('pause', d.id);
  if (k === 3 && !dir) {
    game.planner = 'pause';
    game.mode = 'book';
    return drawPlan();
  }
  if (k === 10 && !dir && game.prac) {
    audio.duck(false);
    return go('plan');
  }
  if (k === 10 && !dir) {
    audio.duck(false);
    game.slots = [null, null];
    return go('title');
  }
  if (k === 4) {
    s.music = !s.music;
    audio.setMusic(s.music);
  }
  if (k === 5) {
    s.sfx = !s.sfx;
    audio.setSfx(s.sfx);
  }
  if (k === 6) {
    s.hints = ui.hints = !s.hints;
  }
  if (k === 7) s.tips = KT[(KT.indexOf(s.tips) + (dir || 1) + 3) % 3];
  if (k === 8) {
    s.quality = q[(q.indexOf(String(s.quality)) + (dir || 1) + q.length) % q.length];
    game.menu.qnote = 'Graphics change next time the game loads.';
  }
  if (k === 9) {
    try {
      document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()?.catch?.(() => {});
    } catch {}
    setTimeout(() => game.mode === 'pause' && drawPause(), 300);
  }
  if (k === 8) autoPick.forget();
  save('settings', s);
  drawPause();
}
