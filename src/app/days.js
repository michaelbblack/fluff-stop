// Gardens, stars and starting a day.
import { createBot } from '../bot.js';
import { createEnv } from '../env.js';
import { createExtras } from '../extras.js';
import { createFx } from '../fx.js';
import { createStage } from '../games/stages.js';
import { LEVEL as L, LEVELS, ORDER, setLevel } from '../level.js';
import { createProps } from '../props.js';
import { createPlanStage } from '../plans/stages.js';
import { bestKey as keyOfBest, doors, keptStars, lamps, load, save } from '../saves.js';
import { TRAITS, createSim, dropIns, regulars } from '../sim.js';
import { cam, frameShots } from './camera.js';
import { Q, R, audio, game, hints, quality, scene, ui } from './context.js';
import { choiceHere, setRoles, traitOf } from './draw.js';
import { hap, pan } from './effects.js';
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
  starsOf = id => Math.max(keptStars()[id] || 0, LEVELS[id].stars.filter(s => bestOf(id) >= s).length),
  /** Has this garden's golden lantern been reached, today's or the one that hung there before? */
  litOf = id => bestOf(id) >= LEVELS[id].lantern || lamps().includes(id),
  total = () => ORDER.reduce((a, id) => a + starsOf(id), 0),
  isOpen = (id, n = total()) => Q.has('all') || load('openall', false) || n >= LEVELS[id].need || doors().includes(id),
  gardens = () => ORDER.some(id => id !== 'springs' && isOpen(id));
function loadLevel(id) {
  // a new garden is a new world; the animals, sounds and screens carry over
  clearViews();
  const many = [];
  scene.traverse(o => o.isInstancedMesh && many.push(o));
  for (const o of [game.stage, game.env, game.props, game.fx, game.extras]) o?.dispose();
  // where each of the many stood is on the graphics card too, and does not go with their shape
  for (const o of many) {
    let top = o;
    while (top.parent) top = top.parent;
    if (top !== scene) o.dispose();
  }
  setLevel(id);
  // the old garden's day knows nothing of the new one's pegs and pools
  game.day = createSim({ roles: setRoles(), traits: [0, 1].map(traitOf) });
  game.day.arriveIn = 1e9;
  game.day.players.forEach(remember);
  build();
  frameShots();
  warm();
  if (!game.home) save('garden', id); // a visit, or the way back from one, is no choice of theirs
}
function build() {
  game.env = createEnv(scene, { quality, renderer: R.renderer });
  game.props = createProps(scene, { quality });
  game.fx = createFx(scene, { quality });
  game.extras = createExtras(scene, { quality });
  setStage();
}
/** Puts up the set for a day off, or whatever this garden's plan adds to the world. */
export function setStage() {
  const o = {
    quality,
    ctx: { audio, ui, fx: game.fx, hap, pan, human: i => game.slots[i] !== 'helper' && !game.bots[i] },
  };
  game.stage = createStage(scene, o) || createPlanStage(scene, o);
}
/** say: the words on the curtain. always: a curtain even if they are there already. stop(): asked before the loading, true calls it off. first(): done just before it. */
export function travel(id, then, { say = `Off to ${LEVELS[id].name}`, always, stop, first } = {}) {
  if (id === L.id && !always) return then();
  game.moving = true;
  ui.curtain(say);
  setTimeout(() => {
    try {
      if (!stop?.()) {
        first?.();
        if (id !== L.id) loadLevel(id);
      }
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
    seed: game.dayMode === 'dropins' && !demo ? game.seedN : 0,
    dayLength: Q.has('day') ? +Q.get('day') : L.dayLength,
    choice: demo ? null : choiceHere(),
  });
  game.day.players.forEach(remember);
  game.keepup = null;
  game.tickDebt = 0;
  game.pics = [];
  game.splits = [];
  game.isBest = false;
  game.pendingPhoto = null;
  game.finale = false;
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
