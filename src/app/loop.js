// One frame: rules, sound, camera, drawing.
import * as THREE from 'three';
import { setFurDetail } from '../chars.js';
import { createKeepup } from '../keepup.js';
import { LEVEL as L, ORDER, floorAt } from '../level.js';
import { save } from '../saves.js';
import { DT, bustle, neglect, step } from '../sim.js';
import { createSmooth } from '../smooth.js';
import { attention, stepAttract, warmTitle } from './attract.js';
import { look, updateCam } from './camera.js';
import { Q, R, audio, autoPick, camera, game, hints, inp, quality, settings, ui } from './context.js';
import { bestKey, isOpen, newDay } from './days.js';
import { stepDemo } from './demo-screen.js';
import { people, setRoles } from './draw.js';
import { auras, handle, hap } from './effects.js';
import { strokes } from './feel.js';
import { go } from './flow.js';
import { gone, isDead, menus } from './menus.js';
import { holdOff, openPause } from './pause.js';
import { takePhoto } from './photos.js';
import { coach } from './teaching.js';
import { heights, remember, syncViews } from './views.js';
export const NOIN = { mx: 0, mz: 0, a: false, x: false, b: false, y: false },
  latch = [{ ...NOIN }, { ...NOIN }];
export function tick() {
  game.day.players.forEach(remember);
  game.day.guests.forEach(remember);
  if (game.prac) {
    game.prac.people = people();
    game.prac.before();
  }
  game.day.tapWork = settings.work === 'tap' && game.mode !== 'attract'; // those days are proven with paws that hold on
  step(
    game.day,
    [0, 1].map(i => (game.bots[i] ? game.bots[i](game.day) : latch[i])),
  );
  const alone = [0, 1].filter(i => !game.bots[i]);
  if (alone.length === 1 && !game.prac && game.mode === 'play') (game.keepup ||= createKeepup())(game.day, alone[0]);
  else game.keepup = null;
  if (game.prac) game.prac.after(game.day.events);
}
const tipMode = () => (settings.tips === 'on' ? 'auto' : settings.tips === 'off' ? 'none' : L.hints);
function simulate(dt, devs) {
  for (let i = 0; i < 2; i++) {
    const d = devs[game.slots[i]];
    if (d) {
      const l = latch[i];
      l.mx = d.mx;
      l.mz = d.mz;
      for (const b of ['a', 'x', 'b', 'y']) l[b] = d[b] || d.hit[b];
      if (d.hit.h && game.mode === 'play' && !game.prac) {
        if (tipMode() === 'none') {
          audio.play('ui_back', { gain: 0.5 });
          ui.float(
            game.day.players[i].x,
            1.9,
            game.day.players[i].z,
            '<span style="font-size:.7em">No hints here</span>',
            'The pause menu turns them on',
            2.2,
          );
        } else {
          audio.play('ui_move');
          hints.ask(i);
        }
      }
    }
  }
  game.tickDebt = Math.min(game.tickDebt + dt, 0.12);
  while (game.tickDebt >= DT) {
    game.tickDebt -= DT;
    tick();
    for (const e of game.day.events) handle(e);
    game.day.events.length = 0;
    if (game.day.over || game.prac?.done) break;
  }
  if (game.prac) coach();
}
const v3 = new THREE.Vector3(),
  project = (x, y, z, o) => {
    v3.set(x, y + floorAt(x, z), z).project(camera);
    o.x = (v3.x * 0.5 + 0.5) * innerWidth;
    o.y = (-0.5 * v3.y + 0.5) * innerHeight;
    return o;
  };
const own = { sim: 0, ui: 0, draw: 0, photo: 0 }; // what each part of a frame cost, for the diary
export const smoother = createSmooth({
  R,
  setFurDetail,
  quality,
  auto: () => settings.quality === 'auto' && !Q.has('quality') && game.mode !== 'attract',
  saveQ: autoPick.keep,
  kept: autoPick.now?.q === quality ? autoPick.now : null,
  state: () => (game.mode === 'play' ? game.day.time : -1),
});
const LAST = 60;
function lastMinute() {
  // seen and heard: a banner and a chime at one minute, then the clock and the edge of the screen keep glowing, and the last ten seconds tick
  const left = game.day.dayLength - game.day.time,
    on =
      !game.prac &&
      (game.mode === 'play' || game.mode === 'pause' || game.mode === 'report') &&
      left < LAST &&
      !game.day.over;
  audio.setFinale(on);
  ui.lastCall(on ? left : -1);
  if (game.mode !== 'play' || game.prac) {
    if (game.mode !== 'pause') game.lastSec = 0;
    return;
  }
  const n = Math.ceil(left);
  if (n === game.lastSec) return;
  if (left < LAST && !(game.lastSec && game.lastSec <= LAST)) {
    audio.play('minute');
    if (L.last !== null)
      ui.callout('lantern', 'One minute left!', L.last || 'Finish what you have started and get those photos in.', 4.2);
    hap(0, 0.2, 0.4, 200);
    hap(1, 0.2, 0.4, 200);
  }
  if (n <= 10 && n > 0) audio.play('tick', { pitch: n <= 3 ? 1.3 : 1 });
  game.lastSec = n;
}
function energy(dt) {
  // music energy: quick to rise, slow to settle, with a lift for the last half minute
  if (game.mode === 'pause' || game.mode === 'book' || game.mode === 'report') return game.busy;
  let to = 0;
  if (game.prac) to = 0.1;
  else if (game.mode === 'play') {
    to = bustle(game.day);
    const left = game.day.dayLength - game.day.time;
    if (left < LAST) to = Math.max(to, left < 20 ? 0.85 : 0.6);
  } else if (game.mode === 'attract') to = bustle(game.day);
  else if (game.mode === 'demo') to = game.demo.d.fast ? 0.95 : 0.12;
  else game.busy = 0;
  game.busy += (to - game.busy) * (1 - Math.exp(-dt / (to > game.busy ? 3 : 7)));
  return game.busy;
}
// a day off ends with a look from above at what the two of you made, and that is the picture on the wall
const FINALE = 7;
function finale() {
  if (!game.finale) {
    game.finale = true;
    look('finale', 2.6);
  }
  if (game.endTime > 2.4) ui.banner('');
  if (game.endTime > 5.4 && !game.pics.length && !game.pendingPhoto) game.pendingPhoto = { index: 0 };
}
// whoever ran out of day gets a wave and a rain check, one after another
function rainChecks() {
  const n = game.day.leftovers.length,
    k = Math.min(n, Math.floor((game.endTime - 1.1) / 0.32) + 1);
  for (let i = Math.max(0, game.checked || 0); i < k; i++) {
    const g = game.day.guests.find(g => g.id === game.day.leftovers[i].id);
    if (!g) continue;
    audio.play('voice_' + g.species, { gain: 0.6, pan: g.x / 14 });
    game.fx.burst('hearts', g.x, 1.2, g.z, { count: 3 });
  }
  game.checked = Math.max(0, k);
}
export function update(dt, devs) {
  if (game.moving) return;
  game.time += dt;
  if (!attention(dt) && !game.savesOpen) menus(devs);
  // a menu choice can set off a trip to another garden: this frame has nothing left to update
  if (game.moving) return;
  ui.wake(inp.asleep);
  if (game.mode === 'choose')
    game.slots.forEach((s, i) => {
      const d = devs[s];
      if (d) ui.heard(i, d.live && (!!(d.mx || d.mz) || d.a || d.b || d.x || d.y || d.start));
    });
  if (game.mode !== 'play' || game.prac)
    audio.prewarm(game.mode === 'demo' || game.mode === 'attract' || game.prac ? 3 : 7);
  if (game.mode === 'title' && audio.state !== game.soundScene) {
    game.soundScene = audio.state;
    ui.muted = game.soundScene === 'suspended';
    ui.title(game.slots, inp);
  }
  if (game.mode === 'attract') {
    stepAttract(dt);
    if (game.mode !== 'attract') return; // back to the title: the next frame starts there
  } else if ((game.mode === 'title' || game.mode === 'learn') && game.warming) warmTitle();
  else if (game.mode === 'title') {
    simulate(dt, {});
    if (game.day.over || game.day.time > 200) {
      newDay(true);
      for (let i = 0; i < 60 * 30; i++) tick();
      game.day.events.length = 0;
    }
  } else if (game.mode === 'demo') stepDemo(dt);
  else if (game.mode === 'intro') {
    game.introTime -= dt;
    if (game.introTime <= 0) {
      ui.banner('');
      holdOff();
      game.mode = 'play';
    }
  } else if (game.mode === 'play') {
    simulate(dt, devs);
    auras(dt);
    if (inp.asleep && !game.wasAsleep && game.slots.some(s => inp.isPad(s))) openPause('Tap the screen to carry on');
    for (let i = 0; i < 2; i++) {
      const dead = isDead(i);
      if (dead && !gone[i]) {
        gone[i] = true;
        openPause(`Player ${i + 1}’s controller is asleep`);
        break;
      }
      if (!dead) gone[i] = false;
    }
    if (game.day.over) {
      game.mode = 'outro';
      ui.closing(true);
      game.endTime = 0;
      game.checked = 0;
      ui.banner(
        (game.day.score > 0 && L.closing) ||
          (['night', 'neon'].includes(L.theme) ? 'The moon is setting' : 'The lanterns are lit'),
        game.day.leftovers.length
          ? 'Rain checks for everyone still here'
          : ['night', 'neon'].includes(L.theme)
            ? 'Time to close up and sleep'
            : 'Time to close up for the evening',
      );
      const shut = ORDER.filter(id => !isOpen(id));
      if (game.day.score > game.prevBest) {
        game.isBest = true;
        save(bestKey(), { score: game.day.score, splits: game.splits, roles: setRoles() });
        game.opened = shut.filter(id => isOpen(id));
      }
    }
  } else if (game.mode === 'outro') {
    game.endTime += dt;
    if (game.day.kind) finale();
    else rainChecks();
    if (game.endTime > (game.day.kind ? FINALE : game.day.leftovers.length ? 4.6 : 3.4)) go('results');
  } else if (game.mode === 'choose') {
    for (const p of game.day.players) if (p.cheer > 0) p.cheer -= dt;
  }
  game.wasAsleep = inp.asleep;
  const tod =
    game.mode === 'title' || (game.mode === 'learn' && game.learnBack === 'title')
      ? 0.66
      : game.prac ||
          game.mode === 'learn' ||
          game.mode === 'learnt' ||
          game.mode === 'choose' ||
          game.mode === 'plan' ||
          (game.mode === 'demo' && game.demo.d.beat < 9)
        ? 0.2
        : game.day.t01;
  const sky = L.tod ? L.tod[0] + (L.tod[1] - L.tod[0]) * game.day.t01 : game.env.tod(tod);
  game.env.setTime(sky);
  audio.setTime(sky);
  audio.setIntensity(energy(dt));
  audio.setTrouble(game.mode === 'play' && !game.prac ? neglect(game.day) : 0);
  lastMinute();
  syncViews(dt, ['play', 'title', 'demo', 'attract'].includes(game.mode) ? game.tickDebt / DT : 1);
  game.env.update(dt, game.day, camera);
  game.props.update(dt, game.day);
  game.extras.update(dt, game.day, game.fx);
  game.stage?.update(dt, game.day, { tod: sky, mode: game.mode, al: game.tickDebt / DT, heights });
  game.fx.update(dt, game.day, sky);
  updateCam(dt);
  for (let i = 0; i < 2; i++) {
    const p = game.day.players[i];
    game.props.setHighlight(
      i,
      game.mode === 'play' && game.slots[i] !== 'helper' && !p.work
        ? p.target || p.xtarget || (p.aim?.kind ? p.aim : null)
        : game.mode === 'demo' && game.demo.d.cue[i] && !p.work
          ? game.demo.d.cue[i] === 'x'
            ? p.xtarget
            : p.target
          : null,
    );
  }
  if (game.mode === 'play' || game.mode === 'attract' || (game.mode === 'demo' && !game.demo.d.fast)) strokes(dt);
  audio.loop('water', game.mode !== 'load');
  audio.loop('birds', sky < 0.75 && L.theme !== 'winter');
  audio.loop('crickets', sky > 0.8 && L.theme !== 'winter');
  if (
    game.mode === 'play' ||
    game.mode === 'intro' ||
    game.mode === 'outro' ||
    game.mode === 'pause' ||
    game.mode === 'demo' ||
    game.mode === 'attract'
  ) {
    const tm = tipMode(),
      hu = [0, 1].map(i => !game.bots[i] && game.slots[i] !== 'helper');
    if (game.mode === 'play')
      ui.tips = game.prac || tm === 'none' ? [null, null] : hints.update(game.day, dt, hu, tm === 'auto');
    else ui.tips = [null, null];
    const ds =
      tm === 'none' || game.mode === 'demo' || game.mode === 'attract' ? [] : game.slots.filter((q, i) => hu[i] && q);
    ui.asking(
      ds.length
        ? [...new Set(ds.map(q => inp.glyph(q, 'h')))]
            .map(g =>
              ui.key(
                ds.find(q => inp.glyph(q, 'h') === g),
                'h',
                inp,
              ),
            )
            .join('') + ' What next?'
        : '',
    );
    camera.updateMatrixWorld();
    const u0 = performance.now();
    ui.updateHud(
      game.day,
      dt,
      project,
      inp,
      game.mode === 'demo' ? [game.demo.dev, game.demo.dev] : game.mode === 'attract' ? [null, null] : game.slots,
      heights,
      game.prevBest,
    );
    own.ui = performance.now() - u0;
  }
  if (game.pendingPhoto) {
    const e = game.pendingPhoto;
    game.pendingPhoto = null;
    const p0 = performance.now();
    takePhoto(e);
    own.photo = performance.now() - p0;
    if (e.type === 'photo') game.fx.burst('confetti', e.x, 1.8, e.z); // after the picture, or it shows as a smudge
    smoother.note('photo');
  }
  if (game.flash > 0) {
    game.flash = Math.max(0, game.flash - dt * 2.2);
    ui.flash(game.flash * 0.85);
  }
}
export function frame(now) {
  requestAnimationFrame(frame);
  const real = (now - game.lastFrame) / 1000,
    dt = Math.min(0.1, real);
  game.lastFrame = now;
  const devs = inp.poll(now);
  // what the title plays by itself is no measure of anything, and leaves no note in the diary
  if (game.mode !== 'attract' && !game.warming)
    smoother.frame(real, { ...own }, game.mode === 'play' || game.mode === 'demo');
  own.ui = own.photo = 0;
  const a = performance.now();
  update(dt, devs);
  own.sim = performance.now() - a - own.ui - own.photo;
  if (game.moving || game.veiled) return;
  if (smoother.still && game.mode !== 'attract' && !game.warming) return;
  const sm = R.renderer.shadowMap;
  sm.autoUpdate = false;
  const plays = game.mode === 'play' || game.mode === 'attract';
  // While playing, the shadows are drawn on one frame and the contact shadows and beams on the next: from up here nobody can
  // tell, and no frame has to do both. Frames that take turns being quick and slow look worse than either.
  const both = !plays && game.mode !== 'demo';
  frame.n = (frame.n | 0) + 1;
  sm.needsUpdate = both || frame.n % 2 === 0;
  if (R.rich) R.rich.skip = !both && frame.n % 2 === 0;
  if (frame.far !== plays) {
    frame.far = plays;
    smoother.far(frame.far);
  }
  const b = performance.now();
  R.render();
  if (R.rich) R.rich.skip = false; // whoever else draws, a photo for one, wants all of it
  own.draw = performance.now() - b;
}
