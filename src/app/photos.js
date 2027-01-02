// Group photographs, portraits, and preparing shaders before play.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { createGuest } from '../chars.js';
import { LEVEL as L, floorAt } from '../level.js';
import { ITEM_KEYS } from '../props-items.js';
import { createItem } from '../props.js';
import { R, camera, game, quality, scene, ui } from './context.js';
import { drawResults } from './draw.js';
import { bench, spare, staff } from './views.js';
/* ---------- photographs ---------- */
const photoCam = new THREE.PerspectiveCamera(34, 4 / 3, 0.2, 300),
  PW = quality > 2 ? 960 : 480,
  PH = PW * 0.75;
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
function aim(e) {
  if (L.finale) {
    // a day off is photographed from above, the whole thing in one picture
    photoCam.position.set(...L.finale.p);
    photoCam.fov = L.finale.snap ?? L.finale.f + 4;
    photoCam.lookAt(...L.finale.l);
    photoCam.updateProjectionMatrix();
    return;
  }
  const A = L.photo.arch;
  photoCam.fov = 34;
  let x = A.x,
    back = 4.6;
  if (L.photo.close && e) {
    // where most pictures are of one guest, step up to them instead of leaving them at the edge
    const xs = [
        ...game.day.guests.filter(g => g.state === 'wave' && g.t < 0.2).map(g => g.x),
        ...(e.staff || []).map(i => game.day.players[i].x),
      ],
      a = Math.min(...xs),
      b = Math.max(...xs);
    if (xs.length) {
      x += ((a + b) / 2 - x) * 0.85;
      back = Math.min(back, Math.max(3.3, (b - a + 1.7) / 0.8));
    }
  }
  const up = floorAt(A.x, A.z);
  photoCam.position.set(x, up + 1.35 + (L.photo.lift || 0), A.z + 1 + back);
  photoCam.lookAt(x, up + 0.82, A.z + 0.6);
  photoCam.updateProjectionMatrix();
}
export async function takePhoto(e) {
  // the pixels are fetched a few frames later, when the graphics card has them ready, so the game never stops to wait
  const names = game.day.photos[e.index].guests.map(g => g.name).join(', '),
    mine = game.pics,
    buf = new Uint8Array(PW * PH * 4);
  aim(e);
  for (const s of staff)
    if (s?.ring) {
      s.ring.visible = false;
    }
  game.props.setHighlight(0, null);
  game.props.setHighlight(1, null);
  game.props.setCameraVisible?.(false);
  expose();
  game.props.setCameraVisible?.(true);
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
  if (game.pics === mine) {
    game.stage?.picture?.(e.index, src); // a stage may want to hang it up
    if (game.mode === 'results') drawResults();
    else if (!game.day.kind) ui.polaroid(src, names, e.index);
  }
}
export function warm() {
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
  const cast = [...[...spare.values()].flat(), ...bench.filter(Boolean).map(s => s.ch)];
  for (const c of cast) {
    c.update(1 / 60, { speed: 0, pose: 'stand', wet: 0.5, fluff: 0.5, happy: 1, t: 1, look: null, workPhase: 0 });
    at(c.group);
  }
  // Their own shadow materials were prepared for the lamps of the garden before this one, and only the next new guest would notice
  for (const c of [...cast, ...staff.map(s => s?.ch)]) if (c) c.meshes.fur.customDepthMaterial.needsUpdate = true;
  // All shadows share one material, and it only gets a new shader when a single thing and one of many follow each other. So something
  // of many goes last, and the scenery, which comes first in the next pass, is prepared now and not when that happens in mid-day.
  const last = oneOfMany();
  if (last) g.add(last);
  scene.add(g);
  camera.position.copy(game.shots.game.p);
  camera.fov = game.shots.game.f;
  camera.lookAt(game.shots.game.l);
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
  last?.dispose();
}
/** A copy of anything that is drawn many at a time and casts an ordinary shadow. */
function oneOfMany() {
  let q = null;
  scene.traverse(o => {
    if (!q && o.isInstancedMesh && o.castShadow && !o.customDepthMaterial) q = o;
  });
  if (!q) return null;
  const copy = q.clone();
  copy.count = 1;
  return copy;
}
export function makePortraits() {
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
