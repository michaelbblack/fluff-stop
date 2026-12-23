// Neutral lit stage for previewing assets. const {scene,camera,run} = rig({cam:[0,3,6],look:[0,.6,0],fov:30})
import * as THREE from 'three';
import { createRenderer } from '../src/render.js';
export function rig({
  cam = [0, 3, 6],
  look = [0, 0.6, 0],
  fov = 30,
  ground = true,
  bg = '#bfe3df',
  lights = true,
  quality = 2,
} = {}) {
  document.body.style.cssText = 'margin:0;overflow:hidden';
  const cv = document.createElement('canvas');
  cv.style.cssText = 'width:100vw;height:100vh;display:block';
  document.body.append(cv);
  const R = createRenderer(cv, { quality });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 300);
  camera.position.set(...cam);
  camera.lookAt(...look);
  if (lights) {
    const sun = new THREE.DirectionalLight('#fff0d8', 3);
    sun.position.set(-6, 10, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const s = sun.shadow.camera;
    s.left = -8;
    s.right = 8;
    s.top = 8;
    s.bottom = -8;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    scene.add(sun, new THREE.HemisphereLight('#cfe9ff', '#b9a37c', 1.5));
  }
  if (ground) {
    const g = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#d9c7a2', roughness: 1 }),
    );
    g.receiveShadow = true;
    scene.add(g);
  }
  R.setup(scene, camera);
  addEventListener('resize', () => R.resize());
  // run(update, warm): steps update(dt) at fixed 1/60 `warm` seconds, renders, then flags ready for the screenshot tool
  const run = (update = () => {}, warm = 1) => {
    for (let i = 0; i < warm * 60; i++) update(1 / 60);
    R.render();
    window.__info = R.renderer.info.render;
    window.__ready = true;
  };
  return { THREE, scene, camera, R, run };
}
