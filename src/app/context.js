// What every part of the game shares: the renderer, the input, the settings and the running state.
import * as THREE from 'three';
import { createAudio } from '../audio.js';
import { createHints } from '../hint.js';
import { createInput } from '../input.js';
import { LEVEL as L } from '../level.js';
import { createRenderer } from '../render.js';
import { load, save } from '../saves.js';
import { ROLES } from '../sim.js';
import { createUI } from '../ui.js';
export const Q = new URLSearchParams(location.search),
  $ = id => document.getElementById(id),
  PCOL = ['#ff8f6b', '#4fc3ff'];
// [species, coat, gift, voice pitch]
export const LOOKS = [
    ['bee', 0, 'bee', 1],
    ['pj', 0, 'pj', 1],
    ['kiko', 0, 'kiko', 1],
    ['cat', 0, 'marmalade', 0.9],
    ['dog', 4, 'ranger', 0.9],
    ['cat', 2, 'patches', 1.2],
    ['cat', 3, 'juniper', 1.35],
    ['dog', 0, 'sunny', 1.1],
    ['dog', 1, 'crumpet', 1.3],
    ['dog', 2, 'koda', 0.95],
    ['dog', 3, 'cocoa', 0.82],
  ],
  RK = Object.keys(ROLES);
export const settings = {
  music: true,
  sfx: true,
  hints: true,
  tips: 'garden',
  quality: 'auto',
  helper: 'easy',
  work: 'hold',
  rumble: true,
  ...load('settings', {}),
};
// worth trying the showpiece picture? A computer with a graphics card of its own; the trial at the gate has the last word
function promising() {
  if (Q.has('try')) return true;
  if (navigator.maxTouchPoints > 1) return false;
  try {
    const g = document.createElement('canvas').getContext('webgl2'),
      e = g.getExtension('WEBGL_debug_renderer_info'),
      name = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER));
    g.getExtension('WEBGL_lose_context')?.loseContext();
    return !/swiftshader|llvmpipe|software|basic render|mali|adreno|powervr/i.test(name);
  } catch {
    return false;
  }
}
// a television asks for far more than the laptop's own screen, so what was settled on one says nothing about the other
const onScreen = `${screen.width}x${screen.height}`;
export const autoPick = {
  /** What Auto settled on for this screen in the last three days: { q, tier, level } */
  get now() {
    const a = load('autoq4', null)?.[onScreen];
    return a && Date.now() - a.at < 2592e5 ? a : null;
  },
  keep(q, more) {
    if (q >= 0) save('autoq4', { ...load('autoq4', null), [onScreen]: { q, ...more, at: Date.now() } });
  },
  forget: () => save('autoq4', null),
};
export const quality = Q.has('quality')
  ? +Q.get('quality')
  : settings.quality === 'auto'
    ? (autoPick.now?.q ?? (promising() ? 3 : 2))
    : +settings.quality;
export const smooth = t => t * t * (3 - 2 * t),
  clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const inp = createInput(),
  ui = createUI(),
  audio = createAudio();
ui.L = L;
ui.hints = settings.hints;
export const scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(30, 1, 0.4, 280),
  R = createRenderer($('gl'), { quality });

/** Everything about the running game that changes. The one place shared state lives. */
export const game = {
  env: null,
  props: null,
  fx: null,
  extras: null,
  stage: null, // the set for a day off, when it is one
  savesOpen: false,
  mode: 'load',
  day: null,
  bots: [null, null],
  keepup: null, // watches the one person playing, for a helper that keeps in step
  slots: [null, null],
  picks: load('staff', [
    { look: 0, role: 'herbalist' },
    { look: 1, role: 'host' },
  ]).map(p => ({ ...p, look: LOOKS[p.look] ? p.look : 0, row: 0, ready: false })),
  dayMode: 'regulars',
  time: 0,
  tickDebt: 0,
  planner: null,
  pics: [],
  menu: null,
  resTab: 0,
  splits: [],
  bestRun: null,
  isBest: false,
  prevBest: 0,
  endTime: 0,
  introTime: 0,
  flash: 0,
  pendingPhoto: null,
  seedN: 0,
  moving: false,
  home: null, // the garden to go back to after a visit somewhere else
  abroad: false, // the title screen may stay where the last look at a garden ended. Whoever goes on goes home first
  attract: null, // what the title screen plays by itself (attract.js)
  cast: null, // and who plays there, in place of the picks
  warming: 0, // ticks the title's garden still has to play before it is worth seeing
  veiled: false, // nothing of the garden is to be seen, so there is nothing to draw
  opened: [],
  gardenSel: 0,
  told: {},
  auraT: [0, 0],
  shots: null,
  /* ---------- practice: a real garden, no clock, and a coach ---------- */
  prac: null,
  wasLesson: false,
  pracKey: '',
  pracStage: 0,
  learnBack: 'plan',
  after: null,
  /* ---------- how to play: the demo borrows the whole stage, then gives it back ---------- */
  demo: null,
  modeStart: 0,
  lastFrame: 0,
  soundScene: '',
  busy: 0,
  lastSec: 0,
  wasAsleep: false,
};
/** Who player i is: their own pick, or whoever stands in while the title screen plays by itself. */
export const castOf = i => (game.cast || game.picks)[i];
export const ringGeo = new THREE.RingGeometry(0.36, 0.47, 40).rotateX(-Math.PI / 2);
export const hints = createHints();
