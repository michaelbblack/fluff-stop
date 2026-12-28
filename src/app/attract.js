// The title screen, left alone for a while, plays a day in one of the gardens by itself, like an old arcade machine. Any press ends it.
// The days, their scenes and their words are in attract-days.js. Nothing here is saved, and nobody's garden, animals or seats change.
import { HOLD, attractDays, botsOf, createTeller, sceneAt, setupOf, skipTo } from '../attract-days.js';
import { LEVEL as L, LEVELS, SPAS } from '../level.js';
import { DT, TRAITS, createSim } from '../sim.js';
import { look, updateCam } from './camera.js';
import { LOOKS, Q, R, audio, game, inp, ui } from './context.js';
import { travel } from './days.js';
import { auras, handle } from './effects.js';
import { resetFeel } from './feel.js';
import { go } from './flow.js';
import { smoother, tick } from './loop.js';
import { clearViews, remember, setStaff, syncViews, heights } from './views.js';

// seconds on the title screen: before the first garden, with somebody already sitting there, and between two gardens
// ?attract=5 makes the first one 5 and the others shorter to match, 0 switches it off. Test pages (?manual) have to ask for it
const ASKED = Q.has('attract') ? +Q.get('attract') || 0 : Q.has('manual') ? 0 : 35,
  WAIT = { first: ASKED, seated: (ASKED * 90) / 35, next: (ASKED * 28) / 35 };
const FADE = 0.4, // of the veil, as in ui.css
  CUT = 1.3, // seconds a cut takes at least: long enough to read its words
  SLICE = 7, // ms of a frame for what nobody sees
  LATER = ['', 'Later that day', 'Shortly before closing'];

let idle = 0,
  between = false, // has a garden just been shown, with nobody touching anything since?
  going = false, // the curtain is coming down in front of a garden
  hush = 0, // whoever pressed something has not let go yet, or only just: that press was for this and for nothing else
  held = 0;
const seen = { pressed: 0, moved: 0 };
const news = k => {
  const v = inp.life[k] !== seen[k];
  seen[k] = inp.life[k];
  return v;
};
function wake() {
  audio.resume();
  between = false;
  idle = held = 0;
  hush = 0.2;
}
// letting go of the mouse makes a click, and it would land on whatever the title screen has in that place
addEventListener(
  'click',
  e => {
    if (hush > 0 || going || game.mode === 'attract') e.stopPropagation();
  },
  true,
);
/** Every frame, before the menus. True: whatever is being pressed is not for them. */
export function attention(dt) {
  const pressed = news('pressed'),
    moved = news('moved');
  if (game.mode === 'attract') {
    if (pressed) {
      wake();
      leave();
    }
    return true;
  }
  if (hush > 0) {
    held += dt;
    // a finger ends in a click, however long it rests. A key that is stuck must not lock everybody out
    if (!inp.held || (held > 1.5 && !inp.touched)) hush -= dt;
  }
  if (pressed || moved) between = false;
  if (pressed || moved || game.mode !== 'title' || game.savesOpen || game.warming || document.hidden) idle = 0;
  else if (ASKED) {
    idle += dt;
    if (idle > (between ? WAIT.next : game.slots.some(Boolean) ? WAIT.seated : WAIT.first)) startAttract();
  }
  return hush > 0;
}

/* ---- which one is next ---- */
let bag = [],
  last = '';
const turn = {}; // the next day of each garden
function draw() {
  if (!bag.length) {
    bag = [...SPAS];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
  }
  if (bag.at(-1) === last) bag.unshift(bag.pop()); // never the same one twice running
  return bag.pop();
}
/** Off to a garden, any or this one, and one of its days. */
export function startAttract(id = draw(), k) {
  idle = 0;
  last = id;
  const list = attractDays(id);
  turn[id] = k ?? turn[id] ?? Math.floor(Math.random() * list.length);
  const day = list[turn[id]++ % list.length],
    cast = day.traits.map((t, i) => ({ look: LOOKS.findIndex(q => q[2] === t), role: day.roles[i] }));
  game.home ||= L.id;
  const called = () => inp.life.pressed !== seen.pressed; // somebody pressed something on the way
  let gone = false;
  going = true;
  travel(
    id,
    () => {
      going = false;
      if (gone && !called()) return begin(day);
      wake();
      news('pressed');
      if (!gone) return; // never left: the title is as it was
      game.mode = 'attract';
      leave();
    },
    {
      say: `A look at ${LEVELS[id].name}`,
      always: true,
      stop: called,
      first() {
        gone = true;
        game.abroad = true;
        game.cast = cast; // before the loading: whatever these two need is then prepared with the garden
        [0, 1].forEach(setStaff);
      },
    },
  );
}
function begin(day) {
  clearViews();
  const S = (game.day = createSim(setupOf(day)));
  S.players.forEach(remember);
  Object.assign(game, {
    mode: 'attract',
    modeStart: game.time,
    attract: { day, teller: createTeller(day), scene: 0, phase: 'show', t: 0 },
    bots: botsOf(),
    keepup: null,
    tickDebt: 0,
    pics: [],
    splits: [],
    bestRun: null,
    prevBest: 0,
    pendingPhoto: null,
    flash: 0,
  });
  resetFeel();
  ui.clear();
  ui.resetHud();
  ui.showHud(true);
  ui.attract({
    name: LEVELS[day.garden].name,
    who: day.traits.map(t => TRAITS[t].name),
    go: ui.touch && !inp.padCount() ? 'Tap the screen to play' : 'Press any button to play',
  });
  game.props.setCameraVisible?.(true);
  audio.setScene('play');
  audio.setSoft(true);
  look('game', 0);
  // one picture while the curtain is still down: whatever only shows up in a day of play is then ready
  updateCam(DT);
  syncViews(0);
  game.stage?.update(0, S, { tod: 0, mode: 'attract', al: 0, heights });
  R.renderer.shadowMap.needsUpdate = true;
  R.render();
}
function leave() {
  game.attract = game.cast = null;
  game.pics = [];
  game.pendingPhoto = null;
  game.flash = 0;
  ui.flash(0);
  ui.attract(null);
  ui.resetHud();
  audio.setSoft(false);
  go('title');
}
/** The title's garden catches up behind the veil, a slice a frame, while the title itself, or How to play over it, can be read and used. */
export function warmTitle() {
  const t = performance.now();
  while (game.warming && performance.now() - t < SLICE) {
    game.warming--;
    tick();
    game.day.events.length = 0;
  }
  if (game.warming) return;
  smoother.rest(1); // the frames of the last while say nothing about this machine
  game.veiled = false;
  ui.veil(false);
}

/* ---- the show ---- */
function play(dt) {
  const A = game.attract,
    S = game.day;
  game.tickDebt = Math.min(game.tickDebt + dt, 0.12);
  while (game.tickDebt >= DT && !S.over) {
    game.tickDebt -= DT;
    tick();
    const text = A.teller.tell(S, S.events);
    for (const e of S.events) handle(e);
    S.events.length = 0;
    ui.attractSay(text);
  }
  auras(dt);
}
const phases = {
  show(A, S, dt) {
    play(dt);
    if (S.over) {
      const stars = L.stars.filter(s => S.score >= s).length;
      ui.attractSay('');
      ui.attractEnd({ stars });
      ui.closing(true);
      for (let i = 0; i < stars; i++)
        setTimeout(() => game.attract === A && audio.play('star', { pitch: 1 + i * 0.12 }), 300 + i * 220);
      return 'end';
    }
    if (sceneAt(A.day, S.time) === A.scene) return 'show';
    A.scene++;
    ui.veil(true, LATER[A.scene]);
    return 'dim';
  },
  // the day goes on while the veil comes down
  dim(A, S, dt) {
    play(dt);
    if (A.t < FADE) return 'dim';
    game.veiled = true;
    return 'skip';
  },
  skip(A, S) {
    const t = performance.now(),
      to = A.day.scenes[A.scene][0];
    let there = false;
    while (!there && performance.now() - t < SLICE) there = skipTo(S, game.bots, to, 10);
    if (!there || A.t < CUT - FADE) return 'skip';
    S.players.forEach(remember);
    S.guests.forEach(remember);
    game.tickDebt = 0;
    game.pendingPhoto = null;
    ui.resetHud();
    game.veiled = false;
    ui.veil(false);
    return 'show';
  },
  end(A) {
    if (A.t < HOLD) return 'end';
    ui.veil(true);
    return 'out';
  },
  out(A) {
    if (A.t < FADE) return 'out';
    between = true;
    leave();
    return '';
  },
};
export function stepAttract(dt) {
  const A = game.attract;
  A.t += dt;
  const to = phases[A.phase](A, game.day, dt);
  if (to === A.phase) return;
  A.phase = to;
  A.t = 0;
}
