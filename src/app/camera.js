// Where the camera is and how it glides.
import * as THREE from 'three';
import { TITLE_CAM } from '../env.js';
import { LEVEL as L } from '../level.js';
import { placeGameCamera } from '../render.js';
import { R, camera, clamp, game, smooth } from './context.js';
import { demoCam } from './demo-screen.js';
const v = new THREE.Vector3();
export const cam = { from: null, to: null, k: 1, dur: 1, p: new THREE.Vector3(), l: new THREE.Vector3(), f: 30 };
const shot = (p, l, f) => ({ p: new THREE.Vector3(...p), l: new THREE.Vector3(...l), f });
export function look(name, dur = 1.8) {
  cam.from = { p: cam.p.clone(), l: cam.l.clone(), f: cam.f };
  cam.to = game.shots[name];
  cam.k = 0;
  cam.dur = Math.max(0.001, dur);
}
export function updateCam(dt) {
  if (game.mode === 'demo') demoCam(dt);
  if (cam.to) {
    cam.k = Math.min(1, cam.k + dt / cam.dur);
    const e = smooth(cam.k);
    cam.p.lerpVectors(cam.from.p, cam.to.p, e);
    if (cam.k < 1) cam.p.y += Math.sin(e * Math.PI) * cam.from.p.distanceTo(cam.to.p) * 0.06;
    cam.l.lerpVectors(cam.from.l, cam.to.l, e);
    cam.f = cam.from.f + (cam.to.f - cam.from.f) * e;
  }
  const sway = game.mode === 'play' || game.mode === 'attract' ? 0.04 : 0.16;
  camera.position.set(
    cam.p.x + Math.sin(game.time * 0.17) * sway * 2,
    cam.p.y + Math.sin(game.time * 0.23) * sway,
    cam.p.z,
  );
  camera.fov = cam.f;
  camera.lookAt(cam.l);
  camera.updateProjectionMatrix();
  const low = clamp((13 - camera.position.y) / 8, 0, 1);
  R.grade.tilt.value = 1 - 0.65 * low;
  if (R.rich) {
    // close shots get a real lens, focused on whoever is in front of it
    const f = game.shots.choose,
      near = cam.to === f ? cam.k : cam.from && cam.from.f === f.f && cam.from.p.distanceTo(f.p) < 0.1 ? 1 - cam.k : 0;
    R.rich.lens = 0.0075 * smooth(near);
    R.rich.focus = camera.position.distanceTo(v.set(game.day.players[0].x, 0.9, game.day.players[0].z));
    if (near > 0) R.grade.tilt.value *= 1 - near;
  }
}
export function frameShots() {
  const c = new THREE.PerspectiveCamera(30, camera.aspect);
  placeGameCamera(c);
  const old = game.shots;
  game.shots = {
    game: { p: c.position.clone(), l: new THREE.Vector3(0, 0, L.view?.z ?? 0.25), f: c.fov },
    practice: { p: c.position.clone().add(new THREE.Vector3(0, 0.9, 2.1)), l: new THREE.Vector3(0, 0, 1.35), f: c.fov },
    title: shot(TITLE_CAM.pos, TITLE_CAM.look, TITLE_CAM.fov),
    choose: shot([L.frontX, 1.25, 7.4], [L.frontX, 0.95, 1.6], 30),
  };
  if (L.finale) game.shots.finale = shot(L.finale.p, L.finale.l, L.finale.f);
  if (old && cam.to)
    for (const k in old)
      if (old[k] === cam.to) {
        cam.to = game.shots[k];
      }
}
