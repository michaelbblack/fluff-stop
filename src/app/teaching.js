// Practice, garden lessons and the How to play menu.
import { gameHere } from '../games/index.js';
import { createLesson } from '../lessons.js';
import { LEVEL as L } from '../level.js';
import { createPractice } from '../practice.js';
import { load, save } from '../saves.js';
import { TRAITS } from '../sim.js';
import { TRICKS } from '../tricks.js';
import { look } from './camera.js';
import { Q, audio, game, inp, ui } from './context.js';
import { travel } from './days.js';
import { openDemo } from './demo-screen.js';
import { drawLearnt, firstDev, people, setRoles, traitOf } from './draw.js';
import { go } from './flow.js';
import { NOIN, latch } from './loop.js';
import { holdOff } from './pause.js';
import { clearViews, remember, setStaff } from './views.js';
export const learnt = () => load('learnt', []),
  unlearnt = () => L.tricks.filter(k => !learnt().includes(k)),
  learn = k => {
    const a = learnt();
    if (!a.includes(k)) save('learnt', [...a, k]);
  };
// practice: the whole visit, in the first garden. try-out: this garden's own rules, where they live
export function startTryout(ks) {
  stageLesson(
    (gameHere()?.lesson || createLesson)({
      tricks: ks?.length ? ks : L.tricks,
      roles: setRoles(),
      traits: [0, 1].map(traitOf),
      people: people(),
    }),
  );
  game.prac.learnt = learn;
}
export function startPractice() {
  if (L.id !== 'springs') {
    game.home ||= L.id;
    return travel('springs', startPractice);
  }
  save(
    'staff',
    game.picks.map(({ look, role }) => ({ look, role })),
  );
  save('seenLearn', true);
  stageLesson(createPractice({ roles: setRoles(), traits: [0, 1].map(traitOf), people: people() }));
}
function stageLesson(q) {
  clearViews();
  game.prac = q;
  game.day = game.prac.S;
  game.day.players.forEach(remember);
  game.tickDebt = 0;
  game.pics = [];
  game.splits = [];
  game.isBest = false;
  game.pendingPhoto = null;
  game.bestRun = null;
  game.prevBest = 0;
  game.bots = [null, null];
  game.pracKey = '';
  game.pracStage = 0;
  ui.resetHud();
  [0, 1].forEach(setStaff);
  ui.names([0, 1].map(i => TRAITS[traitOf(i)].name));
  ui.clear();
  ui.banner('');
  latch.forEach(l => Object.assign(l, NOIN));
  holdOff();
  game.mode = 'play';
  game.modeStart = game.time;
  ui.showHud(true);
  ui.coaching(true);
  game.props.setCameraVisible?.(true);
  audio.duck(false);
  audio.setScene('play');
  look('practice', 1.6);
}
export function coach() {
  // show what the coach says; a soft chime for a step done, a bigger one for a whole part
  if (game.prac.done && !game.prac.lesson && unlearnt().length) {
    startTryout(unlearnt());
    game.prac.ofPractice = true; // the last part of the practice, so that is what 'again' means
    return;
  }
  if (game.prac.done) {
    game.wasLesson = game.prac.lesson && !game.prac.ofPractice;
    game.prac = null;
    ui.coaching(false);
    ui.showHud(false);
    game.mode = 'learnt';
    game.modeStart = game.time;
    for (let i = 0; i < 4; i++)
      setTimeout(() => game.mode === 'learnt' && audio.play('star', { pitch: 1 + i * 0.12 }), 250 + i * 200);
    drawLearnt();
    return;
  }
  const n = game.prac.now,
    dev = i => (game.slots[i] && game.slots[i] !== 'helper' ? game.slots[i] : firstDev()),
    one = n.marks.length === 1 && n.marks[0].p >= 0 ? n.marks[0].p : (n.who ?? game.prac.people[0]);
  if (game.prac.stage !== game.pracStage) {
    game.pracStage = game.prac.stage;
    audio.play('star', { gain: 0.8 });
    for (const i of game.prac.people) {
      const p = game.day.players[i];
      p.cheer = 0.6;
      game.fx.burst('confetti', p.x, 1.4, p.z);
    }
    ui.float(game.day.players[game.prac.people[0]].x, 3.1, game.day.players[game.prac.people[0]].z, 'Got it!', '', 1.4);
  } else if (n.key !== game.pracKey && game.pracKey) audio.play('ui_ok', { gain: 0.35 });
  game.pracKey = n.key;
  ui.coach(n, { dev: dev(one), step: game.prac.index(), total: game.prac.total() }, inp);
}
export function openLearn(back, dev) {
  // back: where to return to. 'new': this garden has rules nobody here has tried yet
  game.learnBack = back;
  game.mode = 'learn';
  game.modeStart = game.time;
  const q = unlearnt(),
    all = back === 'new' ? q : L.tricks,
    names = all
      .map(k => TRICKS[k].name)
      .join(', ')
      .replace(/, ([^,]*)$/, ' and $1'),
    T = [
      `Try ${all.length > 1 ? 'the' : 'it out:'} ${all.length > 1 ? (back === 'new' ? 'new things' : 'garden’s rules') : names}`,
      all.length > 1 ? (all.length < 3 ? 'under a minute' : 'a minute or two') : '20 seconds',
      () => startTryout(all),
    ];
  const P = [
      'Practice with a coach',
      '5 minutes',
      () => {
        if (game.learnBack === 'title') {
          game.after = 'practice';
          game.slots[0] ||= game.menu.dev;
          game.slots[1] ||= 'helper';
          return go('choose');
        }
        startPractice();
      },
    ],
    W = ['Watch the demo', '90 seconds', () => openDemo(game.learnBack === 'title' ? 'title' : 'plan', game.menu.dev)],
    B = [
      back === 'first' ? 'Skip, we know how to play' : back === 'new' ? 'Skip, just play' : 'Back',
      '',
      () => {
        if (back === 'new') q.forEach(learn);
        go(game.learnBack === 'title' ? 'title' : 'plan');
      },
    ];
  game.menu = {
    sel: 0,
    dev,
    title: back === 'first' ? 'New here?' : back === 'new' ? `New in ${L.name}` : 'How to play',
    items:
      back === 'new'
        ? [T, B]
        : back === 'plan' && L.game
          ? [T, B]
          : back === 'plan'
            ? L.id === 'springs'
              ? [P, T, W, B]
              : [T, P, W, B]
            : [P, W, B],
    note:
      back === 'new'
        ? `${names}. Have a quick go at ${all.length > 1 ? 'each' : 'it'}, with no clock.`
        : 'Practice has no clock and no score. A coach shows you each step.',
    back: true,
  };
  ui.pause(game.menu, inp);
}
export function learnAct() {
  save('seenLearn', true);
  game.menu.items[game.menu.sel][2]();
}
export const offerNew = () => {
  if (game.mode === 'plan' && unlearnt().length && !Q.has('nodemo')) openLearn('new', firstDev());
};
