// Moving from one screen to the next.
import { LEVEL as L, ORDER } from '../level.js';
import { save } from '../saves.js';
import { createSim } from '../sim.js';
import { cam, look } from './camera.js';
import { audio, game, inp, ui } from './context.js';
import { newDay, travel } from './days.js';
import { drawChoose, drawGardens, drawPlan, drawResults } from './draw.js';
import { tick } from './loop.js';
import { clearViews, setStaff } from './views.js';
export function go(m) {
  const away = game.home && game.home !== L.id;
  if (away && !(m === 'title' && game.abroad)) {
    game.prac = null;
    return travel(game.home, () => {
      game.home = null;
      go(m);
    });
  }
  if (!away) {
    game.home = null;
    game.abroad = false;
  }
  const after = game.mode === 'attract'; // straight out of the garden it was playing: no waiting now, see warmTitle
  game.warming = 0;
  game.veiled = false;
  ui.veil(false);
  game.mode = m;
  game.modeStart = game.time;
  game.prac = null;
  ui.coaching(false);
  if (m === 'title') game.after = null;
  ui.banner('');
  game.props.setCameraVisible?.(m !== 'choose');
  ui.showHud(m === 'play' || m === 'intro' || m === 'pause' || m === 'outro');
  ui.closing(m === 'outro');
  if (m === 'title') {
    audio.setScene('title');
    newDay(true);
    if (after) {
      game.warming = 60 * 42;
      game.veiled = true;
      ui.veil(true, '', true);
    } else for (let i = 0; i < 60 * 42; i++) tick();
    game.day.events.length = 0;
    look('title', cam.to && !after ? 2.4 : 0);
    ui.title(game.slots, inp);
  }
  if (m === 'choose') {
    game.picks.forEach((p, i) => {
      p.ready = game.slots[i] === 'helper';
      p.row = 0;
    });
    clearViews();
    game.day = createSim({});
    game.day.players.forEach((p, i) => {
      p.x = L.frontX + (i ? 0.62 : -0.62);
      p.z = 2.0;
      p.heading = i ? -0.12 : 0.12;
    });
    game.day.arriveIn = 1e9;
    [0, 1].forEach(setStaff);
    look('choose', 2);
    drawChoose();
  }
  if (m === 'garden') {
    game.gardenSel = Math.max(0, ORDER.indexOf(game.opened[0] || L.id));
    look('game', 2.2);
    drawGardens();
  }
  if (m === 'plan') {
    look('game', 2.2);
    drawPlan();
  }
  if (m === 'intro') {
    save(
      'staff',
      game.picks.map(({ look, role }) => ({ look, role })),
    );
    newDay();
    audio.setScene('play');
    look('game', 1.4);
    ui.clear();
    game.introTime = 2.6;
    ui.banner(
      L.hello
        ? L.hello
        : ['night', 'neon'].includes(L.theme)
          ? 'Good evening!'
          : L.theme === 'rooftop'
            ? 'Good afternoon!'
            : 'Good morning!',
      L.opening || 'The springs are warm. Gate opens in a moment.',
    );
    audio.play('star');
  }
  if (m === 'play') ui.clear();
  if (m === 'results') {
    audio.setScene('results');
    game.resTab = 0;
    look('title', 3.5);
    drawResults();
    const n = L.stars.filter(s => game.day.score >= s).length;
    for (let i = 0; i < n; i++) setTimeout(() => audio.play('star', { pitch: 1 + i * 0.12 }), 700 + i * 280);
    if (game.isBest && game.day.score) setTimeout(() => audio.play('best'), 900 + n * 280);
  }
}
