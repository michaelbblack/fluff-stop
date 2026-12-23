// Gardens, stars and starting a day.
import { createBot } from '../bot.js';
import { createEnv } from '../env.js';
import { createExtras } from '../extras.js';
import { createFx } from '../fx.js';
import { LEVEL as L, LEVELS, ORDER, setLevel } from '../level.js';
import { createProps } from '../props.js';
import { bestKey as keyOfBest, load, save } from '../saves.js';
import { TRAITS, createSim, dropIns, regulars } from '../sim.js';
import { cam, frameShots } from './camera.js';
import { Q, R, audio, game, hints, quality, scene, ui } from './context.js';
import { setRoles, traitOf } from './draw.js';
import { resetFeel } from './feel.js';
import { go } from './flow.js';
import { smoother } from './loop.js';
import { helperBot } from './pause.js';
import { warm } from './photos.js';
import { offerNew } from './teaching.js';
import { clearViews, remember, setStaff } from './views.js';
/* ---------- flow ---------- */
export const bestKey = (id = L.id, m = game.dayMode) => keyOfBest(id, m);
export const bestOf = id => Math.max(...['regulars', 'dropins'].map(m => load(bestKey(id, m), null)?.score || 0)),
  starsOf = id => LEVELS[id].stars.filter(s => bestOf(id) >= s).length,
  total = () => ORDER.reduce((a, id) => a + starsOf(id), 0),
  isOpen = (id, n = total()) =>
    Q.has('all') || load('openall', false) || n >= LEVELS[id].need || load('doors', []).includes(id),
  gardens = () => ORDER.some(id => id !== 'springs' && isOpen(id));
function loadLevel(id) {
  // a new garden is a new world; the animals, sounds and screens carry over
  clearViews();
  for (const o of [game.env, game.props, game.fx, game.extras]) o?.dispose();
  setLevel(id);
  build();
  frameShots();
  warm();
  if (!game.home) save('garden', id);
}
function build() {
  game.env = createEnv(scene, { quality, renderer: R.renderer });
  game.props = createProps(scene, { quality });
  game.fx = createFx(scene, { quality });
  game.extras = createExtras(scene, { quality });
}
export function travel(id, then) {
  if (id === L.id) return then();
  game.moving = true;
  ui.curtain(LEVELS[id].name);
  setTimeout(() => {
    try {
      loadLevel(id);
    } finally {
      game.moving = false;
      smoother.rest(1.5);
    }
    then();
    cam.k = 1;
    if (cam.to) {
      cam.p.copy(cam.to.p);
      cam.l.copy(cam.to.l);
      cam.f = cam.to.f;
    }
    setTimeout(() => ui.curtain(''), 60);
  }, 340);
}
export function pickGarden() {
  const id = ORDER[game.gardenSel];
  if (!isOpen(id)) {
    audio.play('ui_back');
    return;
  }
  audio.play('ui_ok');
  game.opened = game.opened.filter(q => q !== id);
  travel(id, () => {
    go('plan');
    offerNew();
  });
}
export function newDay(demo) {
  clearViews();
  game.day = createSim({
    roles: demo ? ['host', 'herbalist'] : setRoles(),
    traits: demo ? [] : [0, 1].map(traitOf),
    book: game.dayMode === 'dropins' && !demo ? dropIns(game.seedN) : regulars(),
    dayLength: Q.has('day') ? +Q.get('day') : L.dayLength,
  });
  game.day.players.forEach(remember);
  game.tickDebt = 0;
  game.pics = [];
  game.splits = [];
  game.isBest = false;
  game.pendingPhoto = null;
  game.opened = [];
  game.told = {};
  hints.reset();
  resetFeel();
  ui.resetHud();
  [0, 1].forEach(setStaff);
  ui.names([0, 1].map(i => TRAITS[traitOf(i)].name));
  game.bots =
    demo || Q.has('bot') ? [createBot(0), createBot(1)] : [null, game.slots[1] === 'helper' ? helperBot(1) : null];
  game.bestRun = load(bestKey(), null);
  game.prevBest = game.bestRun?.score || 0;
}
