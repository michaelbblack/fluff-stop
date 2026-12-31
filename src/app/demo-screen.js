// The how-to-play demo borrows the whole stage, then gives it back.
import * as THREE from 'three';
import { BEATS, createDemo } from '../demo.js';
import { LEVEL as L } from '../level.js';
import { save } from '../saves.js';
import { DT } from '../sim.js';
import { cam } from './camera.js';
import { R, audio, game, inp, ui } from './context.js';
import { travel } from './days.js';
import { drawPause } from './draw.js';
import { handle } from './effects.js';
import { go } from './flow.js';
import { NOIN, latch } from './loop.js';
import { clearViews, remember, setStaff } from './views.js';
const cv = [new THREE.Vector3(), new THREE.Vector3()];
export function openDemo(back, dev, keep) {
  if (R.rich) R.rich.fresh = false; // the camera jumps: no shadows from the old view
  // taken before the trip: loading a garden starts a fresh day
  if (back === 'pause')
    keep ||= {
      from: L.id,
      S: game.day,
      pics: game.pics,
      splits: game.splits,
      bots: game.bots,
      bestRun: game.bestRun,
      prevBest: game.prevBest,
      isBest: game.isBest,
      menu: game.menu,
    };
  if (L.id !== 'springs') {
    game.home ||= L.id;
    return travel('springs', () => openDemo(back, dev, keep));
  }
  game.warming = 0; // whatever the title's garden still had to catch up with is of no use now
  game.veiled = false;
  ui.veil(false);
  game.demo = { d: createDemo(), back, dev, beat: -1, S: null, keep: keep || null, p: null };
  game.pics = [];
  game.splits = [];
  game.tickDebt = 0;
  game.mode = 'demo';
  game.modeStart = game.time;
  ui.banner('');
  ui.resetHud();
  ui.showHud(true);
  audio.duck(false);
  audio.setScene('play');
  game.props.setCameraVisible?.(true);
  [0, 1].forEach(setStaff);
  ui.demoing = { show: [null, null], press: game.demo.d.press };
  stageDemo();
}
export function stageDemo() {
  // called when the step or the scene behind it changes
  const d = game.demo.d;
  if (d.S !== game.demo.S) {
    clearViews();
    game.day = game.demo.S = d.S;
    ui.resetHud();
    if (game.demo.beat >= 0) game.flash = 1;
  }
  if (d.beat === game.demo.beat) return;
  const was = BEATS[game.demo.beat]?.hud || '';
  game.demo.beat = d.beat;
  const fresh =
    BEATS[d.beat].hud
      .split(' ')
      .filter(k => k && !was.includes(k))
      .pop() || '';
  ui.demo(
    {
      beats: BEATS,
      beat: d.beat,
      dev: game.demo.dev,
      score: d.dayScore,
      next: game.demo.back === 'plan' ? 'Let’s play' : 'Got it',
      fresh: fresh || (d.beat === 4 ? 'cards' : ''),
    },
    inp,
  );
  if (BEATS[d.beat].end)
    for (let i = 0; i < 4; i++)
      setTimeout(() => game.mode === 'demo' && audio.play('star', { pitch: 1 + i * 0.12 }), 350 + i * 220);
}
export function closeDemo() {
  const from = game.demo.keep?.from;
  if (from && from !== L.id) {
    game.home = null;
    return travel(from, closeDemo);
  }
  const { back, keep } = game.demo;
  save('seenDemo', true);
  ui.demoing = null;
  ui.demoOff();
  clearViews();
  game.demo = null;
  game.flash = 0.6;
  game.tickDebt = 0;
  latch.forEach(l => Object.assign(l, NOIN));
  if (keep) {
    ({
      S: game.day,
      pics: game.pics,
      splits: game.splits,
      bots: game.bots,
      bestRun: game.bestRun,
      prevBest: game.prevBest,
      isBest: game.isBest,
      menu: game.menu,
    } = keep);
    ui.resetHud();
    game.pics.slice(-4).forEach((src, i, a) => {
      const k = game.pics.length - a.length + i;
      ui.polaroid(src, game.day.photos[k].guests.map(g => g.name).join(', '), k);
    });
    ui.showHud(true);
    ui.coaching(!!game.prac);
    const G = game.prac ? game.shots.practice : game.shots.game;
    cam.to = G;
    cam.k = 1;
    cam.p.copy(G.p);
    cam.l.copy(G.l);
    cam.f = G.f;
    game.mode = 'pause';
    audio.duck(true);
    drawPause();
  } else go(back);
}
export function stepDemo(dt) {
  const d = game.demo.d;
  game.tickDebt = Math.min(game.tickDebt + dt, 0.12);
  while (game.tickDebt >= DT) {
    game.tickDebt -= DT;
    d.tick(() => {
      d.S.players.forEach(remember);
      d.S.guests.forEach(remember);
    });
    if (d.S !== game.demo.S || d.beat !== game.demo.beat) stageDemo();
    for (const e of game.day.events) handle(e);
    game.day.events.length = 0;
  }
  ui.demoing.fast = d.fast;
  for (let i = 0; i < 2; i++) ui.demoing.show[i] = d.fast ? null : d.cue[i];
}
export function demoCam(dt) {
  // ease towards whatever the step is about; the caption covers the bottom, so aim a little below it
  const f = game.demo.d.focus,
    g = game.shots.game;
  if (f.d) {
    cv[1].set(f.x, 0.5, f.z + f.d * 0.13);
    cv[0].set(f.x * 0.97, cv[1].y + f.d * 0.62, cv[1].z + f.d * 0.8);
  } else {
    cv[0].copy(g.p);
    cv[1].copy(g.l);
    cv[1].z += 1.4;
    cv[0].z += 1.4;
  }
  const k = game.demo.p ? 1 - Math.exp(-dt * 2.1) : 1;
  game.demo.p = true;
  cam.p.lerp(cv[0], k);
  cam.l.lerp(cv[1], k);
  cam.f += (30 - cam.f) * k;
  cam.to = null;
}
