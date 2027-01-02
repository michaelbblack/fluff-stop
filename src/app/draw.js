// Hands each screen what it needs to draw itself.
import { LEVEL as L, LEVELS, ORDER } from '../level.js';
import { choiceOf, guestBook, planHere } from '../plans/index.js';
import { lamps, load } from '../saves.js';
import { TRAITS, dropIns, regulars } from '../sim.js';
import { apronHere, giftHere } from '../sim/staff.js';
import { LOOKS, castOf, game, inp, quality, settings, ui } from './context.js';
import { bestKey, bestOf, gardens, isOpen, litOf, starsOf, total } from './days.js';
import { smoother } from './loop.js';
import { isDead } from './menus.js';
import { HL } from './pause.js';
import { learnt } from './teaching.js';
const PICTURE = { 0: 'Light', 1: 'Medium', 2: 'Full', 3: 'Showpiece' };
export const drawGardens = () =>
  ui.garden(
    {
      list: ORDER.map(id => ({ id, best: bestOf(id), stars: starsOf(id), lit: litOf(id), open: isOpen(id) })),
      sel: game.gardenSel,
      total: total(),
      fresh: game.opened,
      learnt: learnt(),
      all: load('openall', false),
      earned: ORDER.every(id => total() >= LEVELS[id].need),
      dev: firstDev(),
    },
    inp,
  );
export const setRoles = () => [game.picks[0].role, game.picks[1].role],
  traitOf = i => LOOKS[castOf(i).look][2],
  callOf = i => ['call_' + LOOKS[castOf(i).look][0], { pitch: LOOKS[castOf(i).look][3] }];
export const people = () => {
  const a = [0, 1].filter(i => game.slots[i] !== 'helper');
  return a.length ? a : [0];
};
export const drawLearnt = () => ui.learnt({ dev: firstDev(), lesson: game.wasLesson, stars: starsOf(L.id) }, inp);
export const firstDev = () => game.slots.find(s => s && s !== 'helper') || 'k1';
export const drawChoose = () =>
  ui.choose(
    game.picks.map((p, i) => ({
      ...p,
      dev: game.slots[i],
      lookName: TRAITS[traitOf(i)].name,
      cat: TRAITS[traitOf(i)],
    })),
    inp,
  );
/** What the pair decided last time in this garden, or its first option (plans/: choice). */
export const choiceHere = () => choiceOf(planHere(), load('choice.' + L.id, null));
export const drawPlan = () =>
  ui.plan(
    {
      book: L.game ? [] : guestBook(game.dayMode === 'regulars' ? regulars() : dropIns(game.seedN)),
      mode: game.dayMode,
      seed: game.seedN,
      best: load(bestKey(), null)?.score || 0,
      lit: (load(bestKey(), null)?.score || 0) >= L.lantern || lamps().includes(L.id),
      kept: starsOf(L.id) > 0 && !bestOf(L.id), // stars from before the garden had a plan
      dev: firstDev(),
      view: game.planner === 'pause',
      choice: choiceHere(),
      names: [0, 1].map(i => TRAITS[traitOf(i)].name),
      staff: [0, 1].map(i => ({
        name: TRAITS[traitOf(i)].name,
        role: game.picks[i].role,
        gift: giftHere(traitOf(i)),
        apron: apronHere(game.picks[i].role),
      })),
    },
    inp,
  );
export const drawResults = () =>
  ui.results(
    {
      S: game.day,
      pics: game.pics,
      tab: game.resTab,
      best: Math.max(game.prevBest, game.day.score),
      isBest: game.isBest,
      dev: firstDev(),
      seen: game.time - game.modeStart > 3,
      opened: game.opened,
      garden: gardens(),
    },
    inp,
  );
export function drawPause() {
  const on = v => (v ? 'On' : 'Off');
  game.menu.items = [
    ['Keep going'],
    ['Start the day again'],
    ['How to play'],
    [L.game ? 'How this garden works' : 'Guest book and quirks'],
    ['Music', on(settings.music)],
    ['Sounds', on(settings.sfx)],
    ['Button hints', on(settings.hints)],
    ['What next? hints', { garden: 'By garden', on: 'Always', off: 'Off' }[settings.tips]],
    ['Graphics', settings.quality === 'auto' ? `Auto (${PICTURE[quality]})` : PICTURE[settings.quality]],
    ['Fullscreen', document.fullscreenElement ? 'On' : 'Off'],
    ['Quit to title'],
    ['Smoothness report', smoother.diary.length ? smoother.diary.length + ' noted' : 'No hitches'],
  ];
  if (game.prac) {
    game.menu.items[1] = ['Skip this part'];
    game.menu.items[10] = ['Leave practice'];
  }
  const dead = [0, 1].find(isDead);
  if (dead !== undefined) game.menu.items.push([`Let a helper stand in for Player ${dead + 1}`]);
  game.menu.items.push(
    ['Working', settings.work === 'tap' ? 'One press' : 'Hold the button'],
    ['Rumble', on(settings.rumble)],
  );
  if (game.slots.includes('helper') && !game.prac) game.menu.items.push(['Helper', HL[settings.helper]]);
  if (game.menu.sel >= game.menu.items.length) game.menu.sel = 0; // the last row goes when somebody takes the helper's place
  game.menu.dev ||= firstDev();
  game.menu.title = game.menu.why || 'Tea break';
  game.menu.note =
    dead !== undefined ? 'Wake the controller, or press A on another one to take over.' : game.menu.qnote || '';
  ui.pause(game.menu, inp);
}
