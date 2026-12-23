import * as THREE from 'three';
import { LEVEL as L, LEVELS, ORDER, setLevel, APRON, SCENT, FLOWER } from './level.js';
import { createRenderer, placeGameCamera } from './render.js';
import {
  GIFT,
  createSim,
  step,
  DT,
  regulars,
  dropIns,
  ROLES,
  TRAITS,
  needOf,
  guestById,
  bustle,
  findPath,
  clearLine,
} from './sim.js';
import { createBot, HELPER } from './bot.js';
import { createInput, KEYS } from './input.js';
import { createUI } from './ui.js';
import { createHints } from './hint.js';
import { ITEM_KEYS } from './props-items.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { initChars, createGuest, createStaff, setFurDetail } from './chars.js';
import { createEnv, TITLE_CAM, WATER_Y, groundY } from './env.js';
import { createPractice } from './practice.js';
import { createLesson } from './lessons.js';
import { createDemo, BEATS } from './demo.js';
import { createProps, createItem } from './props.js';
import { createFx } from './fx.js';
import { createExtras } from './extras.js';
import { BELT_Y } from './gadgets.js';
import { TRICKS } from './tricks.js';
import { createSmooth } from './smooth.js';
import { createAudio } from './audio.js';

const Q = new URLSearchParams(location.search),
  $ = id => document.getElementById(id),
  PCOL = ['#ff8f6b', '#4fc3ff'];
import { load, save, bestKey as keyOfBest, openSaves } from './saves.js';
// [species, coat, gift, voice pitch]
const LOOKS = [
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
const settings = {
  music: true,
  sfx: true,
  hints: true,
  tips: 'garden',
  quality: 'auto',
  helper: 'easy',
  ...load('settings', {}),
};
const quality = Q.has('quality')
  ? +Q.get('quality')
  : settings.quality === 'auto'
    ? (a => (a && Date.now() - a.at < 2592e5 ? a.q : 2))(load('autoq', null))
    : +settings.quality;
const smooth = t => t * t * (3 - 2 * t),
  clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const inp = createInput(),
  ui = createUI(),
  audio = createAudio();
ui.L = L;
ui.hints = settings.hints;
const scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(30, 1, 0.4, 280),
  R = createRenderer($('gl'), { quality });
let env, props, fx, extras;
const ringGeo = new THREE.RingGeometry(0.36, 0.47, 40).rotateX(-Math.PI / 2);
let savesOpen = false,
  mode = 'load',
  S = null,
  bots = [null, null],
  slots = [null, null],
  picks = load('staff', [
    { look: 0, role: 'herbalist' },
    { look: 1, role: 'host' },
  ]).map(p => ({ ...p, look: LOOKS[p.look] ? p.look : 0, row: 0, ready: false })),
  dayMode = 'regulars',
  t = 0,
  acc = 0,
  planner = null,
  pics = [],
  menu = null,
  resTab = 0,
  splits = [],
  bestRun = null,
  isBest = false,
  prevBest = 0,
  endT = 0,
  introT = 0,
  flash = 0,
  pendingPhoto = null,
  seedN = 0,
  moving = false,
  home = null,
  opened = [],
  gsel = 0;
const hints = createHints();

/* ---------- views: sim objects -> characters ---------- */
const staff = [null, null],
  gv = new Map(),
  itemObj = new Map(),
  heights = new Map();
function setStaff(i) {
  const p = picks[i],
    [k, c] = LOOKS[p.look];
  const s = staff[i];
  if (s && s.k === k && s.c === c) {
    s.ch.setApron?.(APRON[p.role]);
    return;
  }
  if (s) {
    scene.remove(s.ch.group);
    s.ch.dispose();
  }
  const ch = createStaff(k, c, APRON[p.role]);
  scene.add(ch.group);
  const ring =
    s?.ring ||
    new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: PCOL[i], transparent: true, opacity: 0.85, depthWrite: false }),
    );
  if (!s) scene.add(ring);
  staff[i] = {
    k,
    c,
    ch,
    ring,
    item: null,
    obj: null,
    st: { speed: 0, pose: 'stand', wet: 0, fluff: 0, happy: 0.7, t: i * 3.1, look: null, workPhase: 0 },
    look: { x: 0, y: 0, z: 0 },
  };
}
const spare = new Map(); // finished guests are kept and reused, so nothing is rebuilt mid-day
const hire = (sp, va) => {
    const a = spare.get(sp + va);
    return a?.length ? a.pop() : createGuest(sp, va);
  },
  rest = v => {
    scene.remove(v.ch.group);
    v.ch.group.scale.setScalar(1);
    v.crown?.removeFromParent();
    const k = v.key;
    if (!spare.has(k)) spare.set(k, []);
    spare.get(k).push(v.ch);
  };
function clearViews() {
  for (const v of gv.values()) rest(v);
  gv.clear();
  heights.clear();
  for (const o of itemObj.values()) o.removeFromParent();
  itemObj.clear();
  for (const s of staff)
    if (s?.obj) {
      s.obj.removeFromParent();
      s.obj = null;
      s.item = null;
    }
}
const lerpA = (a, b, k) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
};
function remember(o) {
  o._x = o.x;
  o._z = o.z;
  o._y = o.y;
  o._h = o.heading;
}
function syncViews(dt, al) {
  const mixP = o => {
    const k = o._x === undefined ? 1 : al;
    return [
      o._x === undefined ? o.x : o._x + (o.x - o._x) * k,
      o._z === undefined ? o.z : o._z + (o.z - o._z) * k,
      o._y === undefined ? o.y : o._y + (o.y - o._y) * k,
      o._h === undefined ? o.heading : lerpA(o._h, o.heading, k),
    ];
  };
  S.players.forEach((p, i) => {
    const v = staff[i];
    if (!v) return;
    const [x, z, y, h] = mixP(p),
      gy = groundY(x, z);
    v.ch.group.position.set(x, gy + y, z);
    v.ch.group.rotation.y = h;
    v.ring.position.set(x, gy + 0.035, z);
    v.ring.visible = !p.dip && mode !== 'title' && mode !== 'results' && mode !== 'choose';
    v.ring.scale.setScalar(p.buff > 0 ? 1.12 + 0.06 * Math.sin(t * 9) : 1);
    const st = v.st;
    st.t += dt;
    st.speed = p.speed;
    v.wetT = p.dip?.splash ? 3.2 : Math.max(0, (v.wetT || 0) - dt);
    st.wet += (Math.min(1, v.wetT / 1.4) - st.wet) * Math.min(1, dt * 6);
    const wob = p.dip
      ? p.dip.t < 0.3
        ? 1
        : p.dip.splash && !p.dip.out
          ? 0.35
          : p.dip.out
            ? 0.5
            : 0
      : Math.min(1, p.lean / 0.34) * 0.8;
    if (p.knock) v.ch.group.position.y += Math.sin((1 - p.knock.t / 0.26) * Math.PI) * 0.16;
    const wob2 = p.boop > 0 ? Math.min(1, p.boop / 0.4) * (p.knock ? 1 : 0.6) : 0;
    v.wob = (v.wob || 0) + (Math.max(wob, wob2) - (v.wob || 0)) * Math.min(1, dt * 14);
    v.ch.group.rotation.z = Math.sin(t * (p.dip?.out ? 34 : 17)) * 0.2 * v.wob;
    if (p.dip?.splash && !p.dip.out) v.ch.group.position.y += Math.sin(t * 5) * 0.03;
    st.happy = p.buff > 0 ? 1 : 0.7;
    st.pose = p.knock
      ? p.item
        ? 'carry'
        : 'cheer'
      : p.dip || p.lean > 0.1
        ? p.item
          ? 'carry'
          : p.dip?.out
            ? 'stand'
            : 'cheer'
        : p.cheer > 0
          ? 'cheer'
          : p.work
            ? p.work.kind === 'towel'
              ? 'towel'
              : p.work.kind === 'pet' || p.work.kind === 'wake'
                ? 'pet'
                : p.work.kind === 'brush'
                  ? 'towel'
                  : 'work'
            : p.dash > 0 || p.hop
              ? 'dash'
              : p.call > 0.3 && !p.item
                ? 'wave'
                : p.item
                  ? 'carry'
                  : 'stand';
    const o = S.players[1 - i];
    st.excited = p.buff > 0 || p.cheer > 0 || p.hop || p.dash > 0 ? 1 : 0;
    st.startled = (o.dash > 0 || o.hop) && Math.hypot(o.x - p.x, o.z - p.z) < 2.8 ? 1 : 0;
    const near = Math.hypot(o.x - p.x, o.z - p.z) < 2.5;
    if (near && p.speed < 0.3 && !p.work) {
      v.look.x = o.x;
      v.look.y = 1;
      v.look.z = o.z;
      st.look = v.look;
      if (mode === 'choose' && (t - t0 + i * 3.4) % 6.8 < 5.2) {
        v.look.x = L.photo.arch.x;
        v.look.y = 1.2;
        v.look.z = 7.4;
      }
    } else st.look = null; // on the choosing screen they face you, with the odd glance at each other
    if (v.item !== p.item) {
      if (v.obj) v.obj.removeFromParent();
      v.item = p.item;
      v.obj = p.item ? createItem(p.item) : null;
      if (v.obj) {
        v.ch.hands.add(v.obj);
        v.pop = 0;
      }
    }
    if (v.obj && v.pop < 1) {
      v.pop = Math.min(1, v.pop + dt * 5);
      v.obj.scale.setScalar(0.6 + 0.4 * smooth(v.pop) + 0.25 * Math.sin(v.pop * Math.PI));
    }
    v.ch.update(dt, st);
  });
  const seen = (syncViews.seen ||= new Set());
  seen.clear();
  for (const g of S.guests) {
    seen.add(g.id);
    let v = gv.get(g.id);
    if (!v) {
      const ch = hire(g.species, g.variant);
      scene.add(ch.group);
      v = {
        ch,
        key: g.species + g.variant,
        crown: null,
        dep: 0,
        fl: 0,
        wet: 0,
        st: { speed: 0, pose: 'stand', wet: 0, fluff: 0, happy: 0.5, t: g.id * 1.7, look: null, workPhase: 0 },
        look: { x: 0, y: 0, z: 0 },
      };
      gv.set(g.id, v);
    }
    const [x, z, y, h] = mixP(g),
      st = v.st,
      inW = g.state === 'soak' || g.state === 'ready' || (g.state === 'in' && g.stage === 1) || g.state === 'out';
    let gy = groundY(x, z);
    if (inW && (g.sink ?? 0) > 0) {
      const sinkY = WATER_Y[g.pool] - v.ch.waterline;
      gy += (sinkY - gy) * (g.sink || 0);
      if (g.state === 'soak' || g.state === 'ready') gy += Math.sin(t * 1.6 + g.id) * 0.018;
    }
    v.ch.group.position.set(x, gy + y, z);
    v.ch.group.rotation.y = h;
    st.t += dt;
    st.speed = g.speed;
    st.happy = g.happy;
    const wT = g.wet * (1 - (g.dryP || 0) * 0.85) * (g.wet > 0 ? 1 : 0);
    v.wet += (wT - v.wet) * Math.min(1, dt * 5);
    st.wet = v.wet;
    const k = 90,
      c = 9;
    v.fv = (v.fv || 0) + ((g.fluff - v.fl) * k - (v.fv || 0) * c) * Math.min(dt, 0.033);
    v.fl += v.fv * Math.min(dt, 0.033);
    st.fluff = clamp(v.fl, 0, 1.25);
    st.pose =
      g.petT > 0
        ? 'pet'
        : g.state === 'soak'
          ? 'soak'
          : g.state === 'ready'
            ? g.asleep || (!L.tricks.includes('doze') && !g.zen && g.glow <= 0)
              ? 'doze'
              : 'soak'
            : g.state === 'mat'
              ? g.dryBy > 0
                ? 'towel'
                : 'sit'
              : g.state === 'spot'
                ? S.photo.t !== null
                  ? 'pose'
                  : 'sit'
                : g.state === 'wave'
                  ? 'wave'
                  : (g.state === 'wait' || g.state === 'idle') && g.speed < 0.1
                    ? 'sit'
                    : 'stand';
    let lk = null;
    if (g.state === 'spot' && S.photo.t !== null) {
      v.look.x = L.photo.camera.x;
      v.look.y = 1.3;
      v.look.z = L.photo.camera.z;
      lk = v.look;
    } else if (g.state === 'wait' || g.state === 'mat' || g.state === 'idle') {
      let b = null,
        bd = 3.2;
      for (const p of S.players) {
        const d = Math.hypot(p.x - g.x, p.z - g.z);
        if (d < bd) {
          bd = d;
          b = p;
        }
      }
      if (b) {
        v.look.x = b.x;
        v.look.y = 1;
        v.look.z = b.z;
        lk = v.look;
      }
    }
    st.look = lk;
    if (g.crown && !v.crown) {
      v.crown = createItem({ kind: 'crown', type: g.crown });
      v.crown.scale.setScalar(clamp((v.ch.head.userData.radius / 0.235) * 1.08, 0.7, 1.25));
      v.ch.head.add(v.crown);
    }
    v.puff = (v.puff || 0) + ((g.poof ? 0.22 + 0.2 * g.poof : 0) - (v.puff || 0)) * Math.min(1, dt * 9);
    const big = 1 + v.puff + (v.puff > 0.02 ? 0.02 * Math.sin(t * 6) : 0);
    v.ch.group.scale.setScalar(big);
    if (g.scoot) v.ch.group.position.y += Math.sin((1 - g.scoot.t / 0.25) * Math.PI) * 0.14;
    if (g.poof) st.fluff = 1.25;
    v.ch.update(dt, st);
    heights.set(g.id, gy + y + v.ch.height * big + (g.crown ? 0.3 : inW ? 0.32 : 0.2));
  }
  for (const [id, v] of gv)
    if (!seen.has(id)) {
      rest(v);
      gv.delete(id);
      heights.delete(id);
    }
  // loose items
  const live = (syncViews.live ||= new Set());
  live.clear();
  const show = (o, it, x, y, z, r) => {
    live.add(it);
    let m = itemObj.get(it);
    if (!m) {
      m = createItem(it);
      scene.add(m);
      itemObj.set(it, m);
    }
    m.position.set(x, y, z);
    m.rotation.y = r;
  };
  for (const f of S.floor) show(f, f.item, f.x, groundY(f.x, f.z) + 0.02 + 0.03 * Math.sin(t * 3 + f.id), f.z, t * 0.6);
  for (const f of S.tosses) show(f, f.item, f.x, f.y, f.z, f.spin);
  S.belts.forEach((B, i) => {
    for (const q of B) show(q, q.item, q.x, BELT_Y, L.belts[i].z, 0.3);
  });
  for (const [it, m] of itemObj)
    if (!live.has(it)) {
      m.removeFromParent();
      itemObj.delete(it);
    }
}
/* ---------- photographs ---------- */
const photoCam = new THREE.PerspectiveCamera(34, 4 / 3, 0.2, 300),
  PW = 480,
  PH = 360;
const photoRT = new THREE.WebGLRenderTarget(PW, PH, { samples: 4, type: THREE.HalfFloatType }),
  printRT = new THREE.WebGLRenderTarget(PW, PH, { depthBuffer: false }),
  pcv = document.createElement('canvas'),
  qcv = document.createElement('canvas');
// the darkroom: colours are finished and the picture is turned the right way up on the graphics card
const print = new FullScreenQuad(
  new THREE.ShaderMaterial({
    uniforms: { t: { value: photoRT.texture } },
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader:
      'uniform sampler2D t; varying vec2 v; vec3 tm(vec3 c){ c=max(c,0.)*1.04; c=mix(c,.72+(1.-exp(-(c-.72)*2.2))*.28,step(.72,c)); return mix(1.055*pow(c,vec3(1./2.4))-.055,12.92*c,step(c,vec3(.0031308))); } void main(){ gl_FragColor=vec4(tm(texture2D(t,vec2(v.x,1.-v.y)).rgb),1.); }',
  }),
);
function expose() {
  // draw the picture; reading it back is somebody else's job
  const r = R.renderer,
    sm = r.shadowMap,
    au = sm.autoUpdate,
    nu = sm.needsUpdate;
  sm.autoUpdate = sm.needsUpdate = false;
  r.setRenderTarget(photoRT);
  r.clear();
  r.render(scene, photoCam);
  r.setRenderTarget(printRT);
  print.render(r);
  r.setRenderTarget(null);
  sm.autoUpdate = au;
  sm.needsUpdate = nu;
}
function aim() {
  const A = L.photo.arch;
  photoCam.position.set(A.x, 1.35, A.z + 5.6);
  photoCam.lookAt(A.x, 0.82, A.z + 0.6);
  photoCam.updateProjectionMatrix();
}
async function takePhoto(e) {
  // the pixels are fetched a few frames later, when the graphics card has them ready, so the game never stops to wait
  const names = S.photos[e.index].guests.map(g => g.name).join(', '),
    mine = pics,
    buf = new Uint8Array(PW * PH * 4);
  aim();
  for (const s of staff)
    if (s?.ring) {
      s.ring.visible = false;
    }
  props.setHighlight(0, null);
  props.setHighlight(1, null);
  props.setCameraVisible?.(false);
  expose();
  props.setCameraVisible?.(true);
  mine[e.index] ||= '';
  try {
    await R.renderer.readRenderTargetPixelsAsync(printRT, 0, 0, PW, PH, buf);
  } catch {
    try {
      R.renderer.readRenderTargetPixels(printRT, 0, 0, PW, PH, buf);
    } catch {
      return;
    }
  }
  qcv.width = PW;
  qcv.height = PH;
  const g = qcv.getContext('2d'),
    im = new ImageData(new Uint8ClampedArray(buf.buffer), PW, PH);
  g.putImageData(im, 0, 0);
  const src = (mine[e.index] = qcv.toDataURL('image/jpeg', 0.88));
  if (pics === mine) {
    if (mode === 'results') drawResults();
    else ui.polaroid(src, names, e.index);
  }
}
function warm() {
  // draw one of everything while a curtain is up, so nothing has to be prepared in the middle of a day
  R.renderer.shadowMap.needsUpdate = true;
  R.render(); // once as it is: the first pass prepares shadows before it has met the lights, and a guest who joins later would then need a shader of their own
  const g = new THREE.Group(),
    r = R.renderer;
  let i = 0;
  const at = o => {
    o.position.set(-7 + (i % 12) * 1.2, 0.3, -3.5 + ((i / 12) | 0) * 1.3);
    i++;
    g.add(o);
  };
  for (const k of ITEM_KEYS) {
    const [kind, type] = k.split(':');
    at(createItem({ kind, type }));
  }
  const cast = [...spare.values()].flat();
  for (const c of cast) {
    c.update(1 / 60, { speed: 0, pose: 'stand', wet: 0.5, fluff: 0.5, happy: 1, t: 1, look: null, workPhase: 0 });
    at(c.group);
  }
  scene.add(g);
  camera.position.copy(shots.game.p);
  camera.fov = shots.game.f;
  camera.lookAt(shots.game.l);
  camera.updateProjectionMatrix();
  const au = r.shadowMap.autoUpdate;
  r.shadowMap.autoUpdate = true;
  const shy = [];
  scene.traverse(o => {
    if (o.isLight) return;
    if (!o.visible || o.count === 0 || o.frustumCulled) {
      shy.push([o, o.visible, o.frustumCulled, o.count]);
      o.visible = true;
      o.frustumCulled = false;
      if (o.count === 0) o.count = 1;
    }
  });
  R.render();
  R.renderer.shadowMap.needsUpdate = true;
  R.render();
  for (const [o, v, f, c] of shy) {
    o.visible = v;
    o.frustumCulled = f;
    if (c === 0) o.count = 0;
  }
  r.shadowMap.autoUpdate = au;
  aim();
  expose();
  r.readRenderTargetPixels(printRT, 0, 0, 1, 1, new Uint8Array(4));
  for (const c of cast) c.group.removeFromParent();
  g.removeFromParent();
}
function makePortraits() {
  // guest faces for cards and the guest book, on a tiny private stage
  const sc = new THREE.Scene(),
    W = 144,
    rt = new THREE.WebGLRenderTarget(W, W, { samples: 4, type: THREE.HalfFloatType }),
    buf = new Uint16Array(W * W * 4),
    cam = new THREE.PerspectiveCamera(22, 1, 0.1, 20),
    out = {};
  const sun = new THREE.DirectionalLight('#fff1da', 3.1);
  sun.position.set(-2, 4, 5);
  sc.add(sun, new THREE.HemisphereLight('#e8f6ff', '#e7c9a8', 1.7));
  sc.background = new THREE.Color('#9fdcd8');
  for (const sp of ['bunny', 'duck', 'sheep', 'capybara', 'panda'])
    for (let v = 0; v < 3; v++) {
      const c = createGuest(sp, v);
      sc.add(c.group);
      c.group.rotation.y = -0.25;
      for (let i = 0; i < 20; i++)
        c.update(1 / 60, {
          speed: 0,
          pose: 'sit',
          wet: 0,
          fluff: 0,
          happy: 1,
          t: 1 + i / 60,
          look: null,
          workPhase: 0,
        });
      c.group.updateMatrixWorld(true);
      const p = c.head.getWorldPosition(new THREE.Vector3());
      const hy = p.y - (sp === 'bunny' ? 0.1 : 0.14);
      cam.position.set(0, hy + 0.25, p.z + 2.7);
      cam.lookAt(p.x, hy, p.z * 0.6);
      out[sp + v] = grabScene(sc, cam, W, rt, buf);
      sc.remove(c.group);
      c.group.rotation.y = 0;
      spare.set(sp + v, [c]);
    }
  rt.dispose();
  return out;
}
function grabScene(sc, cam, W, rt, buf) {
  const r = R.renderer;
  r.setRenderTarget(rt);
  r.clear();
  r.render(sc, cam);
  r.readRenderTargetPixels(rt, 0, 0, W, W, buf);
  r.setRenderTarget(null);
  pcv.width = pcv.height = W;
  const g = pcv.getContext('2d'),
    im = g.createImageData(W, W),
    f = THREE.DataUtils.fromHalfFloat,
    e = v => 255 * Math.pow(Math.min(1, Math.max(0, v)), 1 / 2.2);
  for (let y = 0; y < W; y++)
    for (let x = 0; x < W; x++) {
      const a = ((W - 1 - y) * W + x) * 4,
        b = (y * W + x) * 4;
      for (let c = 0; c < 3; c++) im.data[b + c] = e(f(buf[a + c]));
      im.data[b + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  return pcv.toDataURL('image/jpeg', 0.9);
}

/* ---------- events -> sound, sparkle, UI ---------- */
const pan = x => clamp(x / 10, -0.7, 0.7),
  hap = (i, a, b, ms) => {
    if (slots[i] && slots[i] !== 'helper') mode !== 'demo' && inp.rumble(slots[i], a, b, ms);
  };
const LATE = { nodOff: 'doze', boilOver: 'kettle', poof: 'dryer', cool: 'stove', wilt: 'wilt' };
let told = {};
function explain(k, text) {
  if (mode !== 'play' || prac || told[k]) return;
  told[k] = true;
  const n = load('told.' + k, 0);
  if (n >= 2) return;
  save('told.' + k, n + 1);
  ui.callout(TRICKS[k].icon, TRICKS[k].name, text, 6);
} // the first two days it happens, say what to do about it
// Every gift says what it just did, in gold, where it happened. The sparkle comes every time, the words at most every few seconds.
const SAYS = {
  bee: ['Big paws!', () => 'Done in no time'],
  pj: ['Sweetheart!', e => (e.hearts ? `+${e.hearts} heart${e.hearts > 1 ? 's' : ''} nearby` : 'Twice as quick')],
  kiko: ['Zoomies!', () => 'Faster paws for a bit'],
  sunny: ['Good catch!', () => 'Faster paws for a bit'],
  marmalade: ['Sun-warmed!', () => 'Dries 3 times as fast'],
  patches: ['Work of art!', e => `+${e.pts}${e.hearts ? ' and a heart' : ''}`],
  juniper: ['So calm…', () => 'Patient while Juniper is near'],
  crumpet: ['Heel!', () => 'Trotting faster'],
  ranger: ['Everyone in!', e => `+${e.pts} from Ranger`],
  koda: ['', null],
  cocoa: ['Deep glow!', () => 'Lasts twice as long'],
};
const TINT = {
    bee: '#ffc845',
    pj: '#ff8fb8',
    kiko: '#ffd45e',
    sunny: '#ffd45e',
    marmalade: '#ffa64d',
    patches: '#ff9cc2',
    juniper: '#b9a3ff',
    crumpet: '#ffb35c',
    ranger: '#ffe27a',
    koda: '#9fe3ff',
    cocoa: '#ffcf70',
  },
  said = [0, 0];
let auraT = [0, 0];
function showGift(e, y) {
  const c = TINT[e.trait];
  fx.burst('sparkle', e.x, y + 0.9, e.z, { count: 8, color: c });
  if (e.trait === 'pj') fx.burst('wave', e.x, y, e.z, { r: GIFT.petReach, color: c, life: 1.1 });
  if (e.trait === 'cocoa') fx.burst('wave', e.x, 0.2, e.z, { r: 1.7, color: c, life: 1.2 });
  if (e.trait === 'koda') fx.burst('dash', e.x, y + 0.1, e.z, { color: c });
  const [w, sub] = SAYS[e.trait];
  if (!w || (t - said[e.p] < 3.5 && t > said[e.p])) return;
  said[e.p] = t;
  ui.float(e.x, y + 2.25, e.z, w, sub(e), 1.7, 'gift');
  if (e.trait !== 'kiko' && e.trait !== 'sunny') audio.play('star', { gain: 0.3 });
}
function auras(dt) {
  // and while a gift is working, you can see it work
  S.players.forEach((p, i) => {
    if ((auraT[i] -= dt) > 0 || p.dip) return;
    auraT[i] = 0.16;
    const c = TINT[p.trait],
      y = groundY(p.x, p.z),
      n = (S.tick / 10) | 0;
    if (p.buff > 0 && p.speed > 0.5) fx.burst('trail', p.x, y, p.z, { color: c || '#ffd45e' });
    if (p.trait === 'bee' && p.work && ['press', 'towel', 'brush', 'mop'].includes(p.work.kind))
      fx.burst('trail', p.work.x, y + 0.5, p.work.z, { color: c });
    if (p.trait === 'juniper' && n % 9 < 1)
      fx.burst('wave', p.x, y, p.z, { r: GIFT.calmReach, color: c, life: 1.6, a: 0.4 });
    if (p.trait === 'juniper' && n % 5 === 0)
      for (const g of S.guests) if (g.calm > 1) fx.burst('notes', g.x, 1.2, g.z, { count: 1, color: c });
    if (p.trait === 'crumpet')
      for (const g of S.guests)
        if (g.state === 'follow' && g.leader === i && g.speed > 0.5)
          fx.burst('trail', g.x, groundY(g.x, g.z), g.z, { color: c });
    if (p.trait === 'pj' && p.work?.kind === 'pet') fx.burst('hearts', p.work.x, y + 0.9, p.work.z, { count: 1 });
  });
  S.pegs.forEach((m, k) => {
    if (m.fast && m.state === 'damp' && Math.random() < dt * 5)
      fx.burst('puff', L.pegs[k].x, 1, L.pegs[k].z + 0.2, { color: TINT.marmalade, size: 0.22 });
  });
}
function handle(e) {
  if (mode === 'demo' && demo.d.fast) {
    if (e.type === 'photo') {
      audio.play('score', { gain: 0.6 });
      fx.burst('confetti', e.x, 1.8, e.z);
      ui.float(e.x, 2.7, e.z - 0.3, '+' + e.total, '', 0.9);
    }
    return;
  }
  const o = { pan: pan(e.x) },
    y = groundY(e.x, e.z),
    play = (n, x, y) => audio.play(n, x || y ? { ...o, ...x, ...y } : o),
    quiet = mode === 'title';
  if (LATE[e.type]) {
    smoother.note(e.type);
    explain(LATE[e.type], TRICKS[LATE[e.type]].late);
  }
  if (e.type === 'bell')
    explain('tram', 'The gates are closing. It rolls through in a few seconds, once everyone is clear.');
  if (quiet) {
    if (e.type === 'splash') fx.burst('splash', e.x, 0.2, e.z);
    if (e.type === 'floof') fx.burst('floof', e.x, 0.5, e.z);
    if (e.type === 'photo') fx.burst('confetti', e.x, 1.6, e.z);
    return;
  }
  switch (e.type) {
    case 'arrive':
      play('arrive');
      smoother.note('guest arrives');
      break;
    case 'invite':
      play('voice_' + e.species);
      fx.burst('hearts', e.x, y + 1, e.z, { count: 3 });
      if (mode !== 'demo') ui.used(e.p, 'Invite');
      break;
    case 'out':
      play('hop');
      fx.burst('splash', e.x, 0.2, e.z);
      if (e.perfect) {
        ui.float(e.x, 1.7, e.z, 'Glowing!', '+40');
        fx.burst('sparkle', e.x, 1, e.z);
        play('star', { gain: 0.5 });
      }
      hap(e.p, 0.1, 0.3, 70);
      break;
    case 'hopIn':
      play('hop');
      break;
    case 'splash':
      play('splash');
      fx.burst('splash', e.x, 0.2, e.z);
      fx.burst('bubbles', e.x, 0.3, e.z);
      break;
    case 'nope':
      play('ui_back', { gain: 0.5 });
      break;
    case 'pour':
      play('fizz');
      fx.burst('fizz', e.x, 0.3, e.z, { color: SCENT[e.scent].color });
      break;
    case 'ready':
      play('ready');
      fx.burst('sparkle', e.x, 1, e.z);
      break;
    case 'shake':
      play('shake');
      fx.burst('splash', e.x, 0.6, e.z);
      break;
    case 'floof':
      play('floof');
      play('voice_' + e.species, { gain: 0.7 });
      fx.burst('floof', e.x, 0.6, e.z);
      ui.float(e.x, 2.15, e.z, 'Floof!');
      S.players.forEach((p, i) => p.stats && Math.hypot(p.x - e.x, p.z - e.z) < 1.6 && hap(i, 0.15, 0.4, 130));
      break;
    case 'pickup':
      play('pickup');
      break;
    case 'put':
    case 'place':
      play('place');
      break;
    case 'pressDone':
      play('press_done');
      fx.burst('sparkle', e.x, 1, e.z);
      hap(e.p, 0, 0.3, 60);
      break;
    case 'weaveDone':
      play('weave_done');
      fx.burst('petals', e.x, 1, e.z, { color: FLOWER[e.item].color });
      hap(e.p, 0, 0.3, 60);
      break;
    case 'crown':
      play('crown');
      fx.burst('petals', e.x, 1.2, e.z, { color: FLOWER[e.flower].color });
      fx.burst('hearts', e.x, 1.2, e.z, { count: 3 });
      break;
    case 'pet':
      play('pet');
      if (e.up) play('heart');
      fx.burst('hearts', e.x, y + 1, e.z, { count: e.up ? 7 : 4 });
      hap(e.p, 0.05, 0.25, 160);
      break;
    case 'zoom':
      play(...callOf(e.p));
      fx.burst('sparkle', e.x, 0.6, e.z);
      break;
    case 'cheerup':
      fx.burst('hearts', e.x, y + 1, e.z, { count: e.up ? 5 : 2 });
      break;
    case 'teeter':
      play(...callOf(e.p));
      break;
    case 'dip':
      play('splash', { gain: 1.1 });
      for (let k = 0; k < 3; k++) fx.burst('splash', e.x + (k - 1) * 0.25, 0.1, e.z);
      fx.burst('bubbles', e.x, 0.1, e.z);
      ui.float(e.x, 1.9, e.z, 'Splash!', '', 1.3);
      hap(e.p, 0.35, 0.4, 180);
      break;
    case 'dipOut':
      play('shake');
      fx.burst('splash', e.x, 0.6, e.z);
      break;
    case 'gift':
      showGift(e, y);
      break;
    case 'leaves':
      play('dash', { gain: 0.8 });
      play('floof', { gain: 0.5 });
      fx.burst('leaves', e.x, 0.4, e.z);
      ui.float(e.x, 1.9, e.z, 'Zoomies!', '', 1.1);
      hap(e.p, 0.1, 0.3, 90);
      break;
    case 'fly':
      if (S.time > 1) {
        play('star', { gain: 0.35 });
        fx.burst('sparkle', e.x, 0.8, e.z);
      }
      break;
    case 'enter':
      if (e.fly) {
        ui.float(e.x, 1.8, e.z, 'Firefly bath!', '+30');
        fx.burst('sparkle', e.x, 0.9, e.z);
        play('star', { gain: 0.45 });
      }
      break;
    case 'dash':
      play('dash', { gain: 0.6 });
      fx.burst('dash', e.x, y + 0.1, e.z);
      break;
    case 'hop':
      play('hop');
      break;
    case 'toss':
      play('toss');
      break;
    case 'catch':
      if (S.players[e.p].trait === 'pj') S.players[e.p].cheer = 0.55;
      play('catch');
      fx.burst('sparkle', e.x, 1.1, e.z, { count: 5 });
      hap(e.p, 0.15, 0.3, 70);
      break;
    case 'call':
      play(...callOf(e.p));
      fx.burst('notes', e.x, y + 1.6, e.z, { count: 2 });
      break;
    case 'hipaw':
      play('hipaw');
      fx.burst('confetti', e.x, 1.4, e.z);
      fx.burst('sparkle', e.x, 1.4, e.z);
      ui.float(e.x, 1.9, e.z, 'High paw!', 'Zoomies for both');
      hap(0, 0.3, 0.5, 160);
      hap(1, 0.3, 0.5, 160);
      break;
    case 'shutter':
      play('countdown');
      break;
    case 'countdown':
      play('countdown', { pitch: 1 + (3 - e.n) * 0.12 });
      break;
    case 'leave':
      play('leave', { gain: 0.5 });
      break;
    case 'towelDry':
      fx.burst('sparkle', e.x, 1.2, e.z, { count: 4 });
      break;
    case 'score':
      ui.float(e.x, 1.5 + (e.g % 3) * 0.12, e.z, '+' + e.pts, '', 2.2);
      break;
    case 'photo':
      play('shutter');
      setTimeout(() => audio.play('score'), 260);
      flash = 1;
      fx.burst('confetti', e.x, 1.8, e.z);
      if (e.n > 1) ui.float(e.x, 2.7, e.z - 0.3, e.n === 3 ? 'Perfect trio!' : 'Together!', '', 2.4);
      pendingPhoto = e;
      splits.push([+S.time.toFixed(2), S.score]);
      if (bestRun?.splits && mode === 'play') {
        let b = 0;
        for (const [tt, sc] of bestRun.splits) if (tt <= S.time) b = sc;
        ui.pace(S.score - b);
      }
      break;
    case 'hint':
      play('ui_move', { gain: 0.6 });
      ui.float(e.x, 1.9, e.z, `<span style="font-size:.7em">${e.text}</span>`, '', 1.5);
      break;
    case 'bump':
      play(e.dash ? 'boing' : 'bump', { gain: e.dash ? 1 : 0.6 });
      fx.burst('bump', e.x, 0.7, e.z, { dash: e.dash });
      if (e.dash) {
        play(...callOf(e.by), { gain: 0.5 });
        ui.float(e.x, 1.9, e.z, 'Boing!', '', 1);
        for (const i of [0, 1]) hap(i, 0.4, 0.5, 160);
      } else for (const i of [0, 1]) hap(i, 0.1, 0.15, 60);
      break;
    case 'excuse':
      play('squeak');
      play('bump', { gain: 0.5 });
      fx.burst('bump', e.x, 0.6, e.z, { dash: false });
      ui.float(e.x, 1.8, e.z, 'Oops, sorry!', '', 1);
      hap(e.p, 0.2, 0.2, 90);
      break;
    case 'nodOff':
      play('yawn');
      break;
    case 'woke':
      play('voice_' + e.species);
      fx.burst('hearts', e.x, 1, e.z, { count: 4 });
      hap(e.p, 0.05, 0.25, 120);
      break;
    case 'whistle':
      play('whistle');
      break;
    case 'boilOver':
      play('boil');
      fx.burst('bubbles', e.x, 0.7, e.z);
      fx.burst('fizz', e.x, 0.5, e.z, { color: '#ffffff' });
      ui.float(e.x, 1.7, e.z, 'Boiled over!', '', 1.5);
      break;
    case 'mopped':
      play('ui_ok', { gain: 0.7 });
      fx.burst('sparkle', e.x, 0.8, e.z);
      break;
    case 'poof':
      play('floof', { pitch: 0.8 });
      play('voice_' + e.species, { pitch: 1.25 });
      fx.burst('floof', e.x, 0.8, e.z);
      ui.float(e.x, 2.4, e.z, 'POOF!', '', 1.6);
      break;
    case 'brushed':
      play('floof', { gain: 0.6 });
      play('voice_' + e.species);
      fx.burst('hearts', e.x, 1, e.z, { count: 5 });
      fx.burst('sparkle', e.x, 1, e.z);
      hap(e.p, 0.1, 0.3, 100);
      break;
    case 'cool':
      play('droop');
      ui.float(e.x, 1.4, e.z, 'Gone cool', '', 1.6);
      break;
    case 'stoke':
      play('flame');
      fx.burst('fizz', e.x, 0.3, e.z, { color: '#ffb35c' });
      fx.burst('sparkle', e.x, 0.8, e.z);
      ui.float(e.x, 1.4, e.z, 'Toasty!', '', 1.3);
      hap(e.p, 0.1, 0.3, 90);
      break;
    case 'wilt':
      play('droop');
      fx.burst('petals', e.x, 1, e.z, { color: '#a08a6a', count: 6 });
      break;
    case 'freshen':
      play('splash', { gain: 0.5 });
      play('crown', { gain: 0.6 });
      fx.burst('splash', e.x, 0.7, e.z);
      fx.burst('petals', e.x, 1.1, e.z);
      break;
    case 'belt':
      play('place');
      break;
    case 'beltEnd':
      play('thunk', { gain: 0.5 });
      break;
    case 'bell':
      play('bell');
      break;
    case 'tram':
      play('tram');
      break;
    case 'gates':
      play('thunk', { gain: 0.6 });
      break;
    case 'closing':
      play('sunset');
      break;
  }
}
/* ---------- flow ---------- */
const bestKey = (id = L.id, m = dayMode) => keyOfBest(id, m);
const bestOf = id => Math.max(...['regulars', 'dropins'].map(m => load(bestKey(id, m), null)?.score || 0)),
  starsOf = id => LEVELS[id].stars.filter(s => bestOf(id) >= s).length,
  total = () => ORDER.reduce((a, id) => a + starsOf(id), 0),
  isOpen = (id, n = total()) => Q.has('all') || load('openall', false) || n >= LEVELS[id].need,
  gardens = () => ORDER.some(id => id !== 'springs' && isOpen(id));
function loadLevel(id) {
  // a new garden is a new world; the animals, sounds and screens carry over
  clearViews();
  for (const o of [env, props, fx, extras]) o?.dispose();
  setLevel(id);
  build();
  frameShots();
  warm();
  if (!home) save('garden', id);
}
function build() {
  env = createEnv(scene, { quality, renderer: R.renderer });
  props = createProps(scene, { quality });
  fx = createFx(scene, { quality });
  extras = createExtras(scene, { quality });
}
function travel(id, then) {
  if (id === L.id) return then();
  moving = true;
  ui.curtain(LEVELS[id].name);
  setTimeout(() => {
    try {
      loadLevel(id);
    } finally {
      moving = false;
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
const drawGardens = () =>
  ui.garden(
    {
      list: ORDER.map(id => ({ id, best: bestOf(id), stars: starsOf(id), open: isOpen(id) })),
      sel: gsel,
      total: total(),
      fresh: opened,
      learnt: learnt(),
      all: load('openall', false),
      earned: ORDER.every(id => total() >= LEVELS[id].need),
      dev: firstDev(),
    },
    inp,
  );
function pickGarden() {
  const id = ORDER[gsel];
  if (!isOpen(id)) {
    audio.play('ui_back');
    return;
  }
  audio.play('ui_ok');
  opened = opened.filter(q => q !== id);
  travel(id, () => {
    go('plan');
    offerNew();
  });
}
const setRoles = () => [picks[0].role, picks[1].role],
  traitOf = i => LOOKS[picks[i].look][2],
  callOf = i => ['call_' + LOOKS[picks[i].look][0], { pitch: LOOKS[picks[i].look][3] }];
function newDay(demo) {
  clearViews();
  S = createSim({
    roles: demo ? ['host', 'herbalist'] : setRoles(),
    traits: demo ? [] : [0, 1].map(traitOf),
    book: dayMode === 'dropins' && !demo ? dropIns(seedN) : regulars(),
    dayLength: Q.has('day') ? +Q.get('day') : L.dayLength,
  });
  S.players.forEach(remember);
  acc = 0;
  pics = [];
  splits = [];
  isBest = false;
  pendingPhoto = null;
  opened = [];
  told = {};
  hints.reset();
  ui.resetHud();
  [0, 1].forEach(setStaff);
  ui.names([0, 1].map(i => TRAITS[traitOf(i)].name));
  bots = demo || Q.has('bot') ? [createBot(0), createBot(1)] : [null, slots[1] === 'helper' ? helperBot(1) : null];
  bestRun = load(bestKey(), null);
  prevBest = bestRun?.score || 0;
}
const cam = { from: null, to: null, k: 1, dur: 1, p: new THREE.Vector3(), l: new THREE.Vector3(), f: 30 };
const shot = (p, l, f) => ({ p: new THREE.Vector3(...p), l: new THREE.Vector3(...l), f });
let shots;
function look(name, dur = 1.8) {
  cam.from = { p: cam.p.clone(), l: cam.l.clone(), f: cam.f };
  cam.to = shots[name];
  cam.k = 0;
  cam.dur = Math.max(0.001, dur);
}
function updateCam(dt) {
  if (mode === 'demo') demoCam(dt);
  if (cam.to) {
    cam.k = Math.min(1, cam.k + dt / cam.dur);
    const e = smooth(cam.k);
    cam.p.lerpVectors(cam.from.p, cam.to.p, e);
    if (cam.k < 1) cam.p.y += Math.sin(e * Math.PI) * cam.from.p.distanceTo(cam.to.p) * 0.06;
    cam.l.lerpVectors(cam.from.l, cam.to.l, e);
    cam.f = cam.from.f + (cam.to.f - cam.from.f) * e;
  }
  const sway = mode === 'play' ? 0.04 : 0.16;
  camera.position.set(cam.p.x + Math.sin(t * 0.17) * sway * 2, cam.p.y + Math.sin(t * 0.23) * sway, cam.p.z);
  camera.fov = cam.f;
  camera.lookAt(cam.l);
  camera.updateProjectionMatrix();
  const low = clamp((13 - camera.position.y) / 8, 0, 1);
  R.grade.tilt.value = 1 - 0.65 * low;
}
function frameShots() {
  const c = new THREE.PerspectiveCamera(30, camera.aspect);
  placeGameCamera(c);
  const old = shots;
  shots = {
    game: { p: c.position.clone(), l: new THREE.Vector3(0, 0, 0.25), f: c.fov },
    practice: { p: c.position.clone().add(new THREE.Vector3(0, 0.9, 2.1)), l: new THREE.Vector3(0, 0, 1.35), f: c.fov },
    title: shot(TITLE_CAM.pos, TITLE_CAM.look, TITLE_CAM.fov),
    choose: shot([L.photo.arch.x, 1.25, 7.4], [L.photo.arch.x, 0.95, 1.6], 30),
  };
  if (old && cam.to)
    for (const k in old)
      if (old[k] === cam.to) {
        cam.to = shots[k];
      }
}
/* ---------- practice: a real garden, no clock, and a coach ---------- */
let prac = null,
  wasLesson = false,
  pracKey = '',
  pracStage = 0,
  learnBack = 'plan',
  after = null;
const people = () => {
  const a = [0, 1].filter(i => slots[i] !== 'helper');
  return a.length ? a : [0];
};
const learnt = () => load('learnt', []),
  unlearnt = () => L.tricks.filter(k => !learnt().includes(k)),
  learn = k => {
    const a = learnt();
    if (!a.includes(k)) save('learnt', [...a, k]);
  };
// practice: the whole visit, in the first garden. try-out: this garden's own rules, where they live
function startTryout(ks) {
  stageLesson(
    createLesson({
      tricks: ks?.length ? ks : L.tricks,
      roles: setRoles(),
      traits: [0, 1].map(traitOf),
      people: people(),
    }),
  );
  prac.learnt = learn;
}
function startPractice() {
  if (L.id !== 'springs') {
    home ||= L.id;
    return travel('springs', startPractice);
  }
  save(
    'staff',
    picks.map(({ look, role }) => ({ look, role })),
  );
  save('seenLearn', true);
  stageLesson(createPractice({ roles: setRoles(), traits: [0, 1].map(traitOf), people: people() }));
}
function stageLesson(q) {
  clearViews();
  prac = q;
  S = prac.S;
  S.players.forEach(remember);
  acc = 0;
  pics = [];
  splits = [];
  isBest = false;
  pendingPhoto = null;
  bestRun = null;
  prevBest = 0;
  bots = [null, null];
  pracKey = '';
  pracStage = 0;
  ui.resetHud();
  [0, 1].forEach(setStaff);
  ui.names([0, 1].map(i => TRAITS[traitOf(i)].name));
  ui.clear();
  ui.banner('');
  latch.forEach(l => Object.assign(l, NOIN));
  holdOff();
  mode = 'play';
  t0 = t;
  ui.showHud(true);
  ui.coaching(true);
  props.setCameraVisible?.(true);
  audio.duck(false);
  audio.setScene('play');
  look('practice', 1.6);
}
function coach() {
  // show what the coach says; a soft chime for a step done, a bigger one for a whole part
  if (prac.done && !prac.lesson && unlearnt().length) return startTryout(unlearnt());
  if (prac.done) {
    wasLesson = prac.lesson && L.id !== 'springs';
    prac = null;
    ui.coaching(false);
    ui.showHud(false);
    mode = 'learnt';
    t0 = t;
    for (let i = 0; i < 4; i++)
      setTimeout(() => mode === 'learnt' && audio.play('star', { pitch: 1 + i * 0.12 }), 250 + i * 200);
    drawLearnt();
    return;
  }
  const n = prac.now,
    dev = i => (slots[i] && slots[i] !== 'helper' ? slots[i] : firstDev()),
    one = n.marks.length === 1 && n.marks[0].p >= 0 ? n.marks[0].p : (n.who ?? prac.people[0]);
  if (prac.stage !== pracStage) {
    pracStage = prac.stage;
    audio.play('star', { gain: 0.8 });
    for (const i of prac.people) {
      const p = S.players[i];
      p.cheer = 0.6;
      fx.burst('confetti', p.x, 1.4, p.z);
    }
    ui.float(S.players[prac.people[0]].x, 3.1, S.players[prac.people[0]].z, 'Got it!', '', 1.4);
  } else if (n.key !== pracKey && pracKey) audio.play('ui_ok', { gain: 0.35 });
  pracKey = n.key;
  ui.coach(n, { dev: dev(one), step: prac.index(), total: prac.total() }, inp);
}
const drawLearnt = () => ui.learnt({ dev: firstDev(), lesson: wasLesson }, inp);
function openLearn(back, dev) {
  // back: where to return to. 'new': this garden has rules nobody here has tried yet
  learnBack = back;
  mode = 'learn';
  t0 = t;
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
        if (learnBack === 'title') {
          after = 'practice';
          slots[0] ||= menu.dev;
          slots[1] ||= 'helper';
          return go('choose');
        }
        startPractice();
      },
    ],
    W = ['Watch the demo', '80 seconds', () => openDemo(learnBack === 'title' ? 'title' : 'plan', menu.dev)],
    B = [
      back === 'first' ? 'Skip, we know how to play' : back === 'new' ? 'Skip, just play' : 'Back',
      '',
      () => {
        if (back === 'new') q.forEach(learn);
        go(learnBack === 'title' ? 'title' : 'plan');
      },
    ];
  menu = {
    sel: 0,
    dev,
    title: back === 'first' ? 'New here?' : back === 'new' ? `New in ${L.name}` : 'How to play',
    items: back === 'new' ? [T, B] : back === 'plan' ? (L.id === 'springs' ? [P, T, W, B] : [T, P, W, B]) : [P, W, B],
    note:
      back === 'new'
        ? `${names}. Have a quick go at ${all.length > 1 ? 'each' : 'it'}, with no clock.`
        : 'Practice has no clock and no score. A coach shows you each step.',
    back: true,
  };
  ui.pause(menu, inp);
}
function learnAct() {
  save('seenLearn', true);
  menu.items[menu.sel][2]();
}
const offerNew = () => {
  if (mode === 'plan' && unlearnt().length && !Q.has('nodemo')) openLearn('new', firstDev());
};
/* ---------- how to play: the demo borrows the whole stage, then gives it back ---------- */
let demo = null;
const cv = [new THREE.Vector3(), new THREE.Vector3()];
function openDemo(back, dev) {
  if (L.id !== 'springs') {
    home ||= L.id;
    return travel('springs', () => openDemo(back, dev));
  }
  demo = {
    d: createDemo(),
    back,
    dev,
    beat: -1,
    S: null,
    keep: back === 'pause' ? { S, pics, splits, bots, bestRun, prevBest, isBest, menu } : null,
    p: null,
  };
  pics = [];
  splits = [];
  acc = 0;
  mode = 'demo';
  t0 = t;
  ui.banner('');
  ui.resetHud();
  ui.showHud(true);
  audio.duck(false);
  audio.setScene('play');
  props.setCameraVisible?.(true);
  [0, 1].forEach(setStaff);
  ui.demoing = { show: [null, null], press: demo.d.press };
  stageDemo();
}
function stageDemo() {
  // called when the step or the scene behind it changes
  const d = demo.d;
  if (d.S !== demo.S) {
    clearViews();
    S = demo.S = d.S;
    ui.resetHud();
    if (demo.beat >= 0) flash = 1;
  }
  if (d.beat === demo.beat) return;
  const was = BEATS[demo.beat]?.hud || '';
  demo.beat = d.beat;
  const fresh =
    BEATS[d.beat].hud
      .split(' ')
      .filter(k => k && !was.includes(k))
      .pop() || '';
  ui.demo(
    {
      beats: BEATS,
      beat: d.beat,
      dev: demo.dev,
      score: d.dayScore,
      next: demo.back === 'plan' ? 'Let’s play' : 'Got it',
      fresh: fresh || (d.beat === 4 ? 'cards' : ''),
    },
    inp,
  );
  if (BEATS[d.beat].end)
    for (let i = 0; i < 4; i++)
      setTimeout(() => mode === 'demo' && audio.play('star', { pitch: 1 + i * 0.12 }), 350 + i * 220);
}
function closeDemo() {
  if (demo.keep && home && !prac) {
    const h = home;
    home = null;
    return travel(h, closeDemo);
  }
  const { back, keep } = demo;
  save('seenDemo', true);
  ui.demoing = null;
  ui.demoOff();
  clearViews();
  demo = null;
  flash = 0.6;
  acc = 0;
  latch.forEach(l => Object.assign(l, NOIN));
  if (keep) {
    ({ S, pics, splits, bots, bestRun, prevBest, isBest, menu } = keep);
    ui.resetHud();
    pics.slice(-4).forEach((src, i, a) => {
      const k = pics.length - a.length + i;
      ui.polaroid(src, S.photos[k].guests.map(g => g.name).join(', '), k);
    });
    ui.showHud(true);
    ui.coaching(!!prac);
    const G = prac ? shots.practice : shots.game;
    cam.to = G;
    cam.k = 1;
    cam.p.copy(G.p);
    cam.l.copy(G.l);
    cam.f = G.f;
    mode = 'pause';
    audio.duck(true);
    drawPause();
  } else go(back);
}
function stepDemo(dt) {
  const d = demo.d;
  acc = Math.min(acc + dt, 0.12);
  while (acc >= DT) {
    acc -= DT;
    d.tick(() => {
      d.S.players.forEach(remember);
      d.S.guests.forEach(remember);
    });
    if (d.S !== demo.S || d.beat !== demo.beat) stageDemo();
    for (const e of S.events) handle(e);
    S.events.length = 0;
  }
  for (let i = 0; i < 2; i++) ui.demoing.show[i] = d.fast ? null : d.cue[i];
}
function demoCam(dt) {
  // ease towards whatever the step is about; the caption covers the bottom, so aim a little below it
  const f = demo.d.focus,
    g = shots.game;
  if (f.d) {
    cv[1].set(f.x, 0.5, f.z + f.d * 0.13);
    cv[0].set(f.x * 0.97, cv[1].y + f.d * 0.62, cv[1].z + f.d * 0.8);
  } else {
    cv[0].copy(g.p);
    cv[1].copy(g.l);
    cv[1].z += 1.4;
    cv[0].z += 1.4;
  }
  const k = demo.p ? 1 - Math.exp(-dt * 2.1) : 1;
  demo.p = true;
  cam.p.lerp(cv[0], k);
  cam.l.lerp(cv[1], k);
  cam.f += (30 - cam.f) * k;
  cam.to = null;
}
function go(m) {
  if (home && home !== L.id) {
    const h = home;
    home = null;
    prac = null;
    return travel(h, () => go(m));
  }
  home = null;
  mode = m;
  t0 = t;
  prac = null;
  ui.coaching(false);
  if (m === 'title') after = null;
  ui.banner('');
  props.setCameraVisible?.(m !== 'choose');
  ui.showHud(m === 'play' || m === 'intro' || m === 'pause' || m === 'outro');
  if (m === 'title') {
    audio.setScene('title');
    newDay(true);
    for (let i = 0; i < 60 * 42; i++) tick();
    S.events.length = 0;
    look('title', cam.to ? 2.4 : 0);
    ui.title(slots, inp);
  }
  if (m === 'choose') {
    picks.forEach((p, i) => {
      p.ready = slots[i] === 'helper';
      p.row = 0;
    });
    clearViews();
    S = createSim({});
    S.players.forEach((p, i) => {
      p.x = L.photo.arch.x + (i ? 0.62 : -0.62);
      p.z = 2.0;
      p.heading = i ? -0.12 : 0.12;
    });
    S.arriveIn = 1e9;
    [0, 1].forEach(setStaff);
    look('choose', 2);
    drawChoose();
  }
  if (m === 'garden') {
    gsel = Math.max(0, ORDER.indexOf(opened[0] || L.id));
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
      picks.map(({ look, role }) => ({ look, role })),
    );
    newDay();
    audio.setScene('play');
    look('game', 1.4);
    ui.clear();
    introT = 2.6;
    ui.banner(
      ['night', 'neon'].includes(L.theme)
        ? 'Good evening!'
        : L.theme === 'rooftop'
          ? 'Good afternoon!'
          : 'Good morning!',
      'The springs are warm. Gate opens in a moment.',
    );
    audio.play('star');
  }
  if (m === 'play') ui.clear();
  if (m === 'results') {
    audio.setScene('results');
    resTab = 0;
    look('title', 3.5);
    drawResults();
    const n = L.stars.filter(s => S.score >= s).length;
    for (let i = 0; i < n; i++) setTimeout(() => audio.play('star', { pitch: 1 + i * 0.12 }), 700 + i * 280);
    if (isBest && S.score) setTimeout(() => audio.play('best'), 900 + n * 280);
  }
}
let t0 = 0;
const firstDev = () => slots.find(s => s && s !== 'helper') || 'k1';
const drawChoose = () =>
  ui.choose(
    picks.map((p, i) => ({ ...p, dev: slots[i], lookName: TRAITS[traitOf(i)].name, cat: TRAITS[traitOf(i)] })),
    inp,
  );
const drawPlan = () =>
  ui.plan(
    {
      book: dayMode === 'regulars' ? regulars() : dropIns(seedN),
      mode: dayMode,
      seed: seedN,
      best: load(bestKey(), null)?.score || 0,
      dev: firstDev(),
      view: planner === 'pause',
    },
    inp,
  );
const drawResults = () =>
  ui.results(
    {
      S,
      pics,
      tab: resTab,
      best: Math.max(prevBest, S.score),
      isBest,
      dev: firstDev(),
      seen: t - t0 > 3,
      opened,
      garden: gardens(),
    },
    inp,
  );
function drawPause() {
  const on = v => (v ? 'On' : 'Off');
  menu.items = [
    ['Keep going'],
    ['Start the day again'],
    ['How to play'],
    ['Guest book and quirks'],
    ['Music', on(settings.music)],
    ['Sounds', on(settings.sfx)],
    ['Button hints', on(settings.hints)],
    ['What next? hints', { garden: 'By garden', on: 'Always', off: 'Off' }[settings.tips]],
    ['Graphics', { auto: 'Auto', 0: 'Light', 1: 'Medium', 2: 'Full' }[settings.quality]],
    ['Fullscreen', document.fullscreenElement ? 'On' : 'Off'],
    ['Quit to title'],
    ['Smoothness report', smoother.diary.length ? smoother.diary.length + ' noted' : 'No hitches'],
  ];
  if (prac) {
    menu.items[1] = ['Skip this part'];
    menu.items[10] = ['Leave practice'];
  }
  const dead = [0, 1].find(isDead);
  if (dead !== undefined) menu.items.push([`Let a helper stand in for Player ${dead + 1}`]);
  if (slots.includes('helper') && !prac) menu.items.push(['Helper', HL[settings.helper]]);
  menu.dev ||= firstDev();
  menu.title = menu.why || 'Tea break';
  menu.note = dead !== undefined ? 'Wake the controller, or press A on another one to take over.' : menu.qnote || '';
  ui.pause(menu, inp);
}
const helperBot = i => createBot(i, HELPER[settings.helper] || HELPER.easy),
  HL = { easy: 'Easy-going', steady: 'Steady', keen: 'Keen' };
function openPause(why, dev) {
  menu = { sel: 0, why, dev };
  mode = 'pause';
  audio.duck(true);
  drawPause();
}
const holdOff = () =>
  S.players.forEach(p => {
    p.prev = 15;
  }); // buttons still held from a menu must be let go first
function closePause() {
  holdOff();
  mode = 'play';
  audio.duck(false);
  ui.clear();
}
function pauseAct(d, dir) {
  if (menu.items[menu.sel][0] === 'Helper') {
    const K = Object.keys(HL);
    settings.helper = K[(K.indexOf(settings.helper) + (dir || 1) + 3) % 3];
    save('settings', settings);
    [0, 1].forEach(i => {
      if (slots[i] === 'helper') bots[i] = helperBot(i);
    });
    menu.qnote =
      settings.helper === 'easy'
        ? 'Takes its time, and leaves mishaps for you to notice first.'
        : settings.helper === 'steady'
          ? 'Keeps up, with the odd pause for thought.'
          : 'Never stops, and tidies up after you.';
    return drawPause();
  }
  const s = settings,
    k = menu.sel,
    KT = ['garden', 'on', 'off'];
  if (k === 11 && !dir) {
    mode = 'report';
    t0 = t;
    return ui.report(smoother.report(), { dev: d.id }, inp);
  }
  if (k === 12 && !dir) return seat([0, 1].find(isDead), 'helper');
  const q = ['auto', '2', '1', '0'];
  if (k === 0 && !dir) return closePause();
  if (k === 1 && !dir) {
    audio.duck(false);
    if (prac) {
      prac.skip();
      clearViews();
      ui.resetHud();
      return closePause();
    }
    return go('intro');
  }
  if (k === 2 && !dir) return openDemo('pause', d.id);
  if (k === 3 && !dir) {
    planner = 'pause';
    mode = 'book';
    return drawPlan();
  }
  if (k === 10 && !dir && prac) {
    audio.duck(false);
    return go('plan');
  }
  if (k === 10 && !dir) {
    audio.duck(false);
    slots = [null, null];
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
    s.quality = q[(q.indexOf(String(s.quality)) + (dir || 1) + 4) % 4];
    menu.qnote = 'Graphics change next time the game loads.';
  }
  if (k === 9) {
    try {
      document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()?.catch?.(() => {});
    } catch {}
    setTimeout(() => mode === 'pause' && drawPause(), 300);
  }
  if (k === 8) save('autoq', null);
  save('settings', s);
  drawPause();
}
let needSound = true;
const gone = [false, false],
  isDead = i => slots[i]?.[0] === 'g' && !inp.devs[slots[i]].live;
function seat(i, id) {
  slots[i] = id;
  bots[i] = id === 'helper' && !prac ? helperBot(i) : null;
  gone[i] = false;
  menu.why = null;
  audio.play('ui_ok');
  drawPause();
}
function change(i, row, d) {
  const p = picks[i];
  if (row) p.role = RK[(RK.indexOf(p.role) + d + RK.length) % RK.length];
  else
    do p.look = (p.look + d + LOOKS.length) % LOOKS.length;
    while (p.look === picks[1 - i].look);
  setStaff(i);
  audio.play('ui_move');
  staff[i].st.t += 1;
  S.players[i].cheer = 0.35;
}
function sayReady(i) {
  picks[i].ready = true;
  audio.play(...callOf(i));
  S.players[i].cheer = 0.9;
}
function allReady() {
  if (picks.every(p => p.ready)) {
    planner = null;
    setTimeout(
      () =>
        mode === 'choose' &&
        picks.every(p => p.ready) &&
        (after === 'practice'
          ? ((after = null), startPractice())
          : load('seenLearn', false) || Q.has('nodemo')
            ? (go(gardens() ? 'garden' : 'plan'), offerNew())
            : (go('plan'), openLearn('first', firstDev()))),
      650,
    );
  }
}
function reseat(id, H) {
  // a pad nobody is using: it takes over from a controller that dropped out (they can come back under a new number) or from the helper
  if (
    slots.includes(id) ||
    (mode !== 'choose' && mode !== 'plan' && mode !== 'garden') ||
    !Object.values(H).some(Boolean)
  )
    return false;
  let i = id[0] === 'g' ? ([0, 1].find(isDead) ?? -1) : -1;
  if (i < 0 && id[0] === 'g' && H.a && mode === 'choose') {
    i = slots.indexOf('helper');
    if (i >= 0) picks[i].ready = false;
  }
  if (i < 0) return false;
  slots[i] = id;
  audio.play('ui_ok');
  mode === 'choose' ? drawChoose() : mode === 'garden' ? drawGardens() : drawPlan();
  return true;
}
ui.onChoose = (i, row, d) => {
  if (mode !== 'choose') return;
  const p = picks[i];
  audio.resume();
  if (row === 2) {
    if (slots[i] !== 'helper') {
      if (p.ready) p.ready = false;
      else sayReady(i);
    }
  } else if (!p.ready || slots[i] === 'helper') {
    p.row = row;
    change(i, row, d);
  }
  allReady();
  drawChoose();
};
function menus(devs) {
  for (const id in devs) {
    const d = devs[id];
    if (!d.live && !d.tap) continue;
    const H = d.hit;
    if (H.a || H.fx || H.start || H.fy) audio.resume();
    if (d.live && reseat(id, H)) continue;
    let me = slots.indexOf(id);
    if (me < 0 && KEYS[id] && (mode === 'choose' || mode === 'plan' || mode === 'garden') && !slots.some(s => KEYS[s]))
      me = slots.findIndex(s => s && s !== 'helper'); // a keyboard can always steer the menus
    if (mode === 'demo') {
      if (t - t0 < 0.4) continue;
      const end = demo.d.beat === BEATS.length - 1;
      if (H.fb || (H.start && !H.ok) || (end && (H.a || H.ok))) {
        audio.play(end ? 'ui_ok' : 'ui_back');
        closeDemo();
        return;
      }
      if (H.a || H.ok || H.right || H.left) {
        audio.play('ui_move');
        demo.dev = id;
        demo.beat = -1;
        demo.p = !(H.left && demo.d.beat > 8);
        demo.d.seek(H.left ? demo.d.beat - (demo.d.beatT > 2 ? 0 : 1) : demo.d.beat + 1);
        stageDemo();
        return;
      }
      continue;
    }
    if (mode === 'learn') {
      if (t - t0 < 0.3) continue;
      const ud = (H.down ? 1 : 0) - (H.up ? 1 : 0);
      menu.dev = id;
      if (ud) {
        menu.sel = (menu.sel + ud + menu.items.length) % menu.items.length;
        audio.play('ui_move');
        ui.pause(menu, inp);
      }
      if (H.fb || (H.start && !H.ok)) {
        audio.play('ui_back');
        menu.sel = menu.items.length - 1;
        learnAct();
        return;
      }
      if (H.a || H.ok) {
        audio.play('ui_ok');
        learnAct();
        return;
      }
      continue;
    }
    if (mode === 'learnt') {
      if (t - t0 < 0.8) continue;
      if (H.fx) {
        audio.play('ui_ok');
        wasLesson ? startTryout() : startPractice();
        return;
      }
      if (H.a || H.ok || H.fb) {
        audio.play('ui_ok');
        go('plan');
        return;
      }
      continue;
    }
    if (mode === 'title') {
      if (H.fx) {
        audio.play('ui_ok');
        openLearn('title', id);
        return;
      }
      if (H.a || H.start) {
        if (me < 0) {
          const f = slots.indexOf(null);
          if (f >= 0) {
            slots[f] = id;
            audio.play('ui_ok');
          } else if (slots[1] === 'helper') {
            slots[1] = id;
            audio.play('ui_ok');
          }
        }
        if (slots[0] && slots[1]) {
          go('choose');
          return;
        }
        ui.title(slots, inp);
      }
      if (H.fb && me >= 0) {
        slots[me] = null;
        if (me === 0) {
          slots = [slots[1] === 'helper' ? null : slots[1], null];
        }
        audio.play('ui_back');
        ui.title(slots, inp);
      }
      if (H.fy && me === 0 && !slots[1]) {
        slots[1] = 'helper';
        audio.play('ui_ok');
        go('choose');
        return;
      }
    } else if (mode === 'choose' && me >= 0) {
      const p = picks[me],
        lr = (H.right ? 1 : 0) - (H.left ? 1 : 0);
      if (!p.ready) {
        if (H.up || H.down) {
          p.row = 1 - p.row;
          audio.play('ui_move');
        }
        if (lr) change(me, p.row, lr);
      }
      if (H.a || H.ok) sayReady(me);
      if (H.fb) {
        if (p.ready) p.ready = false;
        else {
          slots = [null, null];
          go('title');
          return;
        }
        audio.play('ui_back');
      }
      allReady();
      drawChoose();
    } else if (mode === 'garden' && me >= 0) {
      if (t - t0 < 0.35) continue;
      const lr = (H.right ? 1 : 0) - (H.left ? 1 : 0),
        dn = H.down && gsel < 4 ? Math.min(4, ORDER.length - 1 - gsel) : H.up && gsel > 3 ? -4 : 0;
      if (lr || dn) {
        gsel = dn ? gsel + dn : (gsel + lr + ORDER.length) % ORDER.length;
        audio.play('ui_move');
        drawGardens();
      }
      if (H.fx) {
        save('openall', !load('openall', false));
        audio.play('ui_ok');
        drawGardens();
      }
      if (H.a || H.ok) {
        pickGarden();
        return;
      }
      if (H.fb) {
        audio.play('ui_back');
        go('choose');
        return;
      }
    } else if (mode === 'plan' && me >= 0 && t - t0 > 0.4) {
      if (H.fx) {
        dayMode = dayMode === 'regulars' ? 'dropins' : 'regulars';
        if (dayMode === 'dropins') seedN = 1 + (Date.now() % 9999);
        audio.play('ui_move');
        drawPlan();
      }
      if (H.fy) {
        audio.play('ui_ok');
        openLearn('plan', id);
        return;
      }
      if (H.a || H.ok || (H.start && id[0] === 'g')) {
        audio.play('ui_ok');
        go('intro');
        return;
      }
      if (H.fb) {
        audio.play('ui_back');
        go(gardens() ? 'garden' : 'choose');
        return;
      }
    } else if (mode === 'report' && (H.fb || H.a || H.ok || H.start)) {
      if (t - t0 < 0.3) continue;
      mode = 'pause';
      drawPause();
      return;
    } else if (mode === 'book' && (H.fb || H.a || H.ok || H.start)) {
      mode = 'pause';
      planner = null;
      drawPause();
      return;
    } else if (mode === 'play' && H.start && me >= 0) {
      openPause('', id);
      return;
    } else if (mode === 'pause' && me < 0 && H.a && [0, 1].some(i => isDead(i) || slots[i] === 'helper')) {
      seat([0, 1].find(isDead) ?? slots.indexOf('helper'), id);
      return;
    } else if (mode === 'pause') {
      if ((H.start && !H.ok) || H.fb) {
        closePause();
        return;
      }
      const ud = (H.down ? 1 : 0) - (H.up ? 1 : 0),
        lr = (H.right ? 1 : 0) - (H.left ? 1 : 0);
      if (ud) {
        menu.sel = (menu.sel + ud + menu.items.length) % menu.items.length;
        audio.play('ui_move');
        drawPause();
      }
      if (lr && ((menu.sel > 3 && menu.sel < 10) || menu.items[menu.sel][0] === 'Helper')) pauseAct(d, lr);
      if (H.a || H.ok) {
        audio.play('ui_ok');
        pauseAct(d, 0);
        return;
      }
    } else if (mode === 'results' && t - t0 > 3) {
      if (H.a || H.ok) {
        go('intro');
        return;
      }
      if (H.fx) {
        resTab = 1 - resTab;
        audio.play('ui_move');
        drawResults();
      }
      if (H.fy) {
        planner = null;
        go(gardens() ? 'garden' : 'choose');
        return;
      }
      if (H.fb) {
        slots = [null, null];
        go('title');
        return;
      }
    }
  }
}
const NOIN = { mx: 0, mz: 0, a: false, x: false, b: false, y: false },
  latch = [{ ...NOIN }, { ...NOIN }];
function tick() {
  S.players.forEach(remember);
  S.guests.forEach(remember);
  if (prac) {
    prac.people = people();
    prac.before();
  }
  step(
    S,
    [0, 1].map(i => (bots[i] ? bots[i](S) : latch[i])),
  );
  if (prac) prac.after(S.events);
}
const tipMode = () => (settings.tips === 'on' ? 'auto' : settings.tips === 'off' ? 'none' : L.hints);
function simulate(dt, devs) {
  for (let i = 0; i < 2; i++) {
    const d = devs[slots[i]];
    if (d) {
      const l = latch[i];
      l.mx = d.mx;
      l.mz = d.mz;
      for (const b of ['a', 'x', 'b', 'y']) l[b] = d[b] || d.hit[b];
      if (d.hit.h && mode === 'play' && !prac) {
        if (tipMode() === 'none') {
          audio.play('ui_back', { gain: 0.5 });
          ui.float(
            S.players[i].x,
            1.9,
            S.players[i].z,
            '<span style="font-size:.7em">No hints here</span>',
            settings.tips === 'off' ? 'They are off in the pause menu' : 'You know this! (Pause menu turns them on)',
            2.2,
          );
        } else {
          audio.play('ui_move');
          hints.ask(i);
        }
      }
    }
  }
  acc = Math.min(acc + dt, 0.12);
  while (acc >= DT) {
    acc -= DT;
    tick();
    for (const e of S.events) handle(e);
    S.events.length = 0;
    if (S.over || prac?.done) break;
  }
  if (prac) coach();
}
const v3 = new THREE.Vector3(),
  project = (x, y, z, o) => {
    v3.set(x, y, z).project(camera);
    o.x = (v3.x * 0.5 + 0.5) * innerWidth;
    o.y = (-0.5 * v3.y + 0.5) * innerHeight;
    return o;
  };
let last = 0;
const own = { sim: 0, ui: 0, draw: 0, photo: 0 }; // what each part of a frame cost, for the diary
const smoother = createSmooth({
  R,
  setFurDetail,
  quality,
  auto: () => settings.quality === 'auto' && !Q.has('quality'),
  saveQ: q => q >= 0 && save('autoq', { q, at: Date.now() }),
  state: () => (mode === 'play' ? S.time : -1),
});
let snd = '',
  busy = 0,
  lastSec = 0;
const LAST = 60;
function lastMinute() {
  // seen and heard: a banner and a chime at one minute, then the clock and the edge of the screen keep glowing, and the last ten seconds tick
  const left = S.dayLength - S.time,
    on = !prac && (mode === 'play' || mode === 'pause' || mode === 'report') && left < LAST && !S.over;
  audio.setFinale(on);
  ui.lastCall(on ? left : -1);
  if (mode !== 'play' || prac) {
    if (mode !== 'pause') lastSec = 0;
    return;
  }
  const n = Math.ceil(left);
  if (n === lastSec) return;
  if (left < LAST && !(lastSec && lastSec <= LAST)) {
    audio.play('minute');
    ui.callout('lantern', 'One minute left!', 'Finish what you have started and get those photos in.', 4.2);
    hap(0, 0.2, 0.4, 200);
    hap(1, 0.2, 0.4, 200);
  }
  if (n <= 10 && n > 0) audio.play('tick', { pitch: n <= 3 ? 1.3 : 1 });
  lastSec = n;
}
function energy(dt) {
  // music energy: quick to rise, slow to settle, with a lift for the last half minute
  if (mode === 'pause' || mode === 'book' || mode === 'report') return busy;
  let to = 0;
  if (prac) to = 0.1;
  else if (mode === 'play') {
    to = bustle(S);
    const left = S.dayLength - S.time;
    if (left < LAST) to = Math.max(to, left < 20 ? 0.85 : 0.6);
  } else if (mode === 'demo') to = demo.d.fast ? 0.95 : 0.12;
  else busy = 0;
  busy += (to - busy) * (1 - Math.exp(-dt / (to > busy ? 3 : 7)));
  return busy;
}
let wasAsleep = false;
function update(dt, devs) {
  if (moving) return;
  t += dt;
  if (!savesOpen) menus(devs);
  ui.wake(inp.asleep);
  if (mode === 'choose')
    slots.forEach((s, i) => {
      const d = devs[s];
      if (d) ui.heard(i, d.live && (!!(d.mx || d.mz) || d.a || d.b || d.x || d.y || d.start));
    });
  if (mode !== 'play' || prac) audio.prewarm(mode === 'demo' || prac ? 3 : 7);
  if (mode === 'title' && audio.state !== snd) {
    snd = audio.state;
    ui.muted = snd === 'suspended';
    ui.title(slots, inp);
  }
  if (mode === 'title') {
    simulate(dt, {});
    if (S.over || S.time > 200) {
      newDay(true);
      for (let i = 0; i < 60 * 30; i++) tick();
      S.events.length = 0;
    }
  } else if (mode === 'demo') stepDemo(dt);
  else if (mode === 'intro') {
    introT -= dt;
    if (introT <= 0) {
      ui.banner('');
      holdOff();
      mode = 'play';
    }
  } else if (mode === 'play') {
    simulate(dt, devs);
    auras(dt);
    if (inp.asleep && !wasAsleep && slots.some(s => inp.isPad(s))) openPause('Tap the screen to carry on');
    for (let i = 0; i < 2; i++) {
      const dead = isDead(i);
      if (dead && !gone[i]) {
        gone[i] = true;
        openPause(`Player ${i + 1}’s controller is asleep`);
        break;
      }
      if (!dead) gone[i] = false;
    }
    if (S.over) {
      mode = 'outro';
      endT = 0;
      ui.banner(
        ['night', 'neon'].includes(L.theme) ? 'The moon is setting' : 'The lanterns are lit',
        ['night', 'neon'].includes(L.theme) ? 'Time to close up and sleep' : 'Time to close up for the evening',
      );
      const was = total();
      if (S.score > prevBest) {
        isBest = true;
        save(bestKey(), { score: S.score, splits, roles: setRoles() });
        const now = total();
        opened = ORDER.filter(id => LEVELS[id].need > was && LEVELS[id].need <= now);
      }
    }
  } else if (mode === 'outro') {
    endT += dt;
    if (endT > 3.4) go('results');
  } else if (mode === 'choose') {
    for (const p of S.players) if (p.cheer > 0) p.cheer -= dt;
  }
  wasAsleep = inp.asleep;
  const tod =
    mode === 'title' || (mode === 'learn' && learnBack === 'title')
      ? 0.66
      : prac ||
          mode === 'learn' ||
          mode === 'learnt' ||
          mode === 'choose' ||
          mode === 'plan' ||
          (mode === 'demo' && demo.d.beat < 9)
        ? 0.2
        : S.t01;
  const sky = env.tod(tod);
  env.setTime(sky);
  audio.setTime(sky);
  audio.setIntensity(energy(dt));
  lastMinute();
  syncViews(dt, mode === 'play' || mode === 'title' || mode === 'demo' ? acc / DT : 1);
  env.update(dt, S, camera);
  props.update(dt, S);
  extras.update(dt, S, fx);
  fx.update(dt, S, sky);
  updateCam(dt);
  for (let i = 0; i < 2; i++) {
    const p = S.players[i];
    props.setHighlight(
      i,
      mode === 'play' && slots[i] !== 'helper' && !p.work
        ? p.target || p.xtarget
        : mode === 'demo' && demo.d.cue[i] && !p.work
          ? demo.d.cue[i] === 'x'
            ? p.xtarget
            : p.target
          : null,
    );
  }
  const w = k => (mode === 'play' || (mode === 'demo' && !demo.d.fast)) && S.players.some(p => p.work?.kind === k);
  audio.loop('press', w('press'));
  audio.loop('weave', w('weave'));
  audio.loop('towel', w('towel') || w('mop'));
  audio.loop('brush', w('brush'));
  audio.loop('water', mode !== 'load');
  audio.loop('birds', sky < 0.75 && L.theme !== 'winter');
  audio.loop('crickets', sky > 0.8 && L.theme !== 'winter');
  if (mode === 'play' || mode === 'intro' || mode === 'outro' || mode === 'pause' || mode === 'demo') {
    const tm = tipMode(),
      hu = [0, 1].map(i => !bots[i] && slots[i] !== 'helper');
    if (mode === 'play') ui.tips = prac || tm === 'none' ? [null, null] : hints.update(S, dt, hu, tm === 'auto');
    else ui.tips = [null, null];
    const ds = tm === 'none' || mode === 'demo' ? [] : slots.filter((q, i) => hu[i] && q);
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
    ui.updateHud(S, dt, project, inp, mode === 'demo' ? [demo.dev, demo.dev] : slots, heights, prevBest);
    own.ui = performance.now() - u0;
  }
  if (pendingPhoto) {
    const e = pendingPhoto;
    pendingPhoto = null;
    const p0 = performance.now();
    takePhoto(e);
    own.photo = performance.now() - p0;
    smoother.note('photo');
  }
  if (flash > 0) {
    flash = Math.max(0, flash - dt * 2.2);
    ui.flash(flash * 0.85);
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  const real = (now - last) / 1000,
    dt = Math.min(0.1, real);
  last = now;
  const devs = inp.poll(now);
  smoother.frame(real, { ...own }, mode === 'play' || mode === 'demo');
  own.ui = own.photo = 0;
  const a = performance.now();
  update(dt, devs);
  own.sim = performance.now() - a - own.ui - own.photo;
  if (moving) return;
  const sm = R.renderer.shadowMap;
  sm.autoUpdate = false;
  sm.needsUpdate = (mode !== 'play' && mode !== 'demo') || (frame.n = (frame.n | 0) + 1) % 2 === 0;
  /* shadows every other frame while playing: from up here nobody can tell, and it is a fifth of the work */ if (
    frame.far !==
    (mode === 'play')
  ) {
    frame.far = mode === 'play';
    smoother.far(frame.far);
  }
  const b = performance.now();
  R.render();
  own.draw = performance.now() - b;
}
ui.onHover = i => {
  if ((mode === 'pause' || mode === 'learn') && menu.sel !== i) {
    menu.sel = i;
    mode === 'learn' ? ui.pause(menu, inp) : drawPause();
  }
};
ui.onPick = i => {
  if (mode === 'learn') {
    menu.sel = i;
    audio.play('ui_ok');
    return learnAct();
  }
  if (mode !== 'pause') return;
  menu.sel = i;
  audio.play('ui_ok');
  pauseAct(inp.devs[firstDev()] || inp.devs.k1, 0);
};
ui.onSaves = () => {
  if (mode !== 'title' || savesOpen) return;
  savesOpen = true;
  openSaves(ui.root, () => {
    savesOpen = false;
  });
};
ui.onGarden = i => {
  if (mode !== 'garden') return;
  if (gsel === i) return pickGarden();
  gsel = i;
  audio.play('ui_move');
  drawGardens();
};
ui.onButton = (id, b) => {
  if (id === 'g' && ui.touch) {
    if (slots[0]) b = 'y';
    id = slots[0] || (inp.padCount() ? Object.keys(inp.devs).find(d => d[0] === 'g' && inp.devs[d].live) : 'k1');
  } else if (id === 'g') id = slots[0] ? 'k2' : 'k1';
  inp.click(id, { b: 'fb', x: 'fx', y: 'fy' }[b] || b);
};
async function boot() {
  const wait = () => new Promise(r => setTimeout(r, 16)),
    say = s => {
      $('lt').textContent = s;
      return wait();
    };
  audio.setMusic(settings.music);
  audio.setSfx(settings.sfx);
  await say('Warming the springs');
  {
    const g = Q.get('garden') || load('garden', 'springs');
    if (LEVELS[g] && (Q.has('garden') || isOpen(g))) setLevel(g);
  }
  env = createEnv(scene, { quality, renderer: R.renderer });
  R.setup(scene, camera);
  await say('Brushing everyone');
  await initChars({ quality });
  await say('Folding towels');
  props = createProps(scene, { quality });
  fx = createFx(scene, { quality });
  extras = createExtras(scene, { quality });
  ui.portraits = makePortraits();
  frameShots();
  addEventListener('resize', () => {
    R.resize();
    frameShots();
  });
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => audio.resume());
  cam.p.copy(shots.title.p);
  cam.l.copy(shots.title.l);
  cam.f = shots.title.f;
  go('title');
  update(1 / 60, inp.poll(0));
  await say('Opening the gate');
  warm();
  update(1 / 60, inp.poll(0));
  R.render();
  $('load').style.opacity = 0;
  setTimeout(() => $('load').remove(), 900);
  const G = (window.__game = {
    get S() {
      return S;
    },
    get mode() {
      return mode;
    },
    audio,
    go,
    slots,
    R,
    scene,
    camera,
    env,
    settings,
    setSlots(a) {
      slots = a;
    },
    picks,
    adv(sec, dt = 1 / 60) {
      const n = Math.round(sec / dt);
      for (let i = 0; i < n; i++) update(dt, inp.poll(performance.now()));
    },
    get demo() {
      return demo;
    },
    get prac() {
      return prac;
    },
    get menu() {
      return menu;
    },
    ui,
    tick,
    bots(v) {
      bots = v ? [createBot(0), createBot(1)] : [null, null];
    },
    render() {
      R.renderer.shadowMap.needsUpdate = true;
      R.render();
      return { ...R.renderer.info.render };
    },
    look,
    travel,
    startTryout,
    openLearn,
    hints,
    smoother,
    handle,
    L,
    needOf,
    guestById,
    nav: { findPath, clearLine },
  });
  window.__ready = true;
  if (!Q.has('manual')) {
    last = performance.now();
    requestAnimationFrame(frame);
  }
}
boot().catch(e => {
  console.error(e);
  $('lt').textContent = 'Something went wrong while loading: ' + e.message;
});
