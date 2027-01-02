// Willow Springs: terrace, water, plants, sky and the light of the day.
import * as THREE from 'three';
import { LEVEL, floorAt } from './level.js';
import { U, getNoiseTex, solidMaterial, clamp, season } from './env-core.js';
import { theme } from './theme.js';
import { RICH } from './render-rich.js';
import { H, edgeDist, buildData, bake, terrain, groundMaterial } from './env-ground.js';
import { createWater, WATER_Y } from './env-water.js';
import { createSky } from './env-sky.js';
import { createGrass, createFlowers } from './env-plants.js';
import { buildAll, clothTexture, createLanterns } from './env-build.js';
import { buildCity } from './city-build.js';
import { neonMap } from './city-ground.js';
export { WATER_Y };

export const TITLE_CAM = { pos: [5.1, 4.25, 12.3], look: [-2.1, 2.35, -4], fov: 40 };

// Walking height: 0 everywhere in play except the gently arched bridge decks.
/** The ground under somebody's feet: the floor and, where there is one, the bridge. */
export const groundY = (x, z) => floorAt(x, z) + bridgeY(x, z);
/** How far a bridge lifts them over the floor. */
export function bridgeY(x, z) {
  if (LEVEL.water === 'tram') return 0;
  for (const st of LEVEL.streams) {
    const u = (x - st.x) / (st.half + 0.43);
    if (u > -1 && u < 1) for (const b of st.bridges) if (Math.abs(z - b.z) <= b.half + 0.05) return 0.165 * (1 - u * u);
  }
  return 0;
}

// Hand-tuned light keys.
const KEYS = [
  {
    t: 0,
    sun: [-0.72, 0.56, 0.4],
    fn: 13,
    ff: 150,
    sunC: '#ffd2a6',
    sunI: 2.65,
    hemS: '#bfe6f2',
    hemG: '#e6c0ae',
    hemI: 1.45,
    top: '#7cc6dc',
    mid: '#c2e6e4',
    hor: '#ffd9bd',
    lit: '#ffeedd',
    shade: '#93a6d6',
    mist: '#f0dcd6',
    fog: '#f1dcd2',
    glowD: [-0.55, 0.16, -0.82],
    glowC: '#ffc890',
    wA: '#8fe3d6',
    wB: '#2a9ca6',
    glow: 0.1,
    night: 0,
  },
  {
    t: 0.35,
    sun: [-0.3, 0.88, 0.36],
    fn: 26,
    ff: 210,
    sunC: '#fff2d6',
    sunI: 2.65,
    hemS: '#bfe0ff',
    hemG: '#cfc6a0',
    hemI: 1.2,
    top: '#3c98dc',
    mid: '#8dd2f0',
    hor: '#dcf1f1',
    lit: '#fafcff',
    shade: '#7ea6de',
    mist: '#dcebf4',
    fog: '#d5ebf2',
    glowD: [-0.3, 0.6, -0.7],
    glowC: '#fff0cc',
    wA: '#7de6da',
    wB: '#1a93a6',
    glow: 0,
    night: 0,
  },
  {
    t: 0.7,
    sun: [0.74, 0.5, -0.02],
    fn: 16,
    ff: 180,
    sunC: '#ffc384',
    sunI: 3.45,
    hemS: '#c0b2ea',
    hemG: '#e6ac86',
    hemI: 1.32,
    top: '#5c8fdc',
    mid: '#f4b9b2',
    hor: '#ffcd96',
    lit: '#ffe0b4',
    shade: '#a582c0',
    mist: '#f6c8a8',
    fog: '#f8cda4',
    glowD: [-0.42, 0.1, -0.9],
    glowC: '#ffb455',
    wA: '#8fe0c8',
    wB: '#2c8f9e',
    glow: 0.28,
    night: 0,
  },
  {
    t: 0.86,
    sun: [0.7, 0.46, 0.1],
    fn: 16,
    ff: 135,
    sunC: '#ff9a7a',
    sunI: 1.75,
    hemS: '#a79cec',
    hemG: '#d891a0',
    hemI: 1.3,
    top: '#4a52a8',
    mid: '#c98ac0',
    hor: '#ffb08c',
    lit: '#f7b6b0',
    shade: '#7c6bb0',
    mist: '#cf9cb8',
    fog: '#d49fb4',
    glowD: [-0.42, 0.05, -0.9],
    glowC: '#ff8a5c',
    wA: '#7bc9c8',
    wB: '#2c6f96',
    glow: 0.8,
    night: 0.35,
  },
  {
    t: 1,
    sun: [0.52, 0.66, 0.3],
    fn: 19,
    ff: 160,
    sunC: '#b4aeff',
    sunI: 1.3,
    hemS: '#86a2f6',
    hemG: '#c4839c',
    hemI: 1.5,
    top: '#262a6c',
    mid: '#7559ae',
    hor: '#ee93a4',
    lit: '#cf98c4',
    shade: '#4a478f',
    mist: '#8a6cac',
    fog: '#8f72b2',
    glowD: [-0.42, 0.02, -0.9],
    glowC: '#e8737c',
    wA: '#74cfd2',
    wB: '#2b719e',
    glow: 1.15,
    night: 1,
  },
].map(k => {
  const o = { ...k };
  for (const n in o)
    if (typeof o[n] === 'string') o[n] = new THREE.Color(o[n]);
    else if (Array.isArray(o[n])) o[n] = new THREE.Vector3(...o[n]).normalize();
  return o;
});

export function createEnv(scene, { quality = 2, renderer } = {}) {
  const TH = theme();
  season.fn = TH.leaf;
  U.uSnow.value = TH.snow;
  RICH.uDapple.value = !LEVEL.city ? (TH.snow ? 0.55 : 1) : LEVEL.theme === 'neon' ? 0 : 0.45;
  const K = KEYS.map(k => {
    const o = {};
    for (const n in k) o[n] = k[n]?.isColor ? k[n].clone() : k[n];
    return TH.key(o);
  });
  U.uNoise.value = getNoiseTex();
  const root = new THREE.Group();
  root.name = 'env';
  scene.add(root);
  const T0 = performance.now();
  const built = LEVEL.city ? buildCity(quality) : buildAll(quality);
  U.uNeon.value = built.neon?.length ? neonMap(built.neon) : null;
  if (U.uData.value) U.uData.value.dispose();
  U.uData.value = buildData(built.ao, built.lamps);
  const T1 = performance.now();
  const ground = bake(renderer, quality);
  const T2 = performance.now();
  const add = (m, cast, recv) => {
    m.castShadow = cast;
    m.receiveShadow = recv;
    m.matrixAutoUpdate = false;
    root.add(m);
    return m;
  };
  add(new THREE.Mesh(terrain(quality), groundMaterial()), false, true);
  const solid = add(new THREE.Mesh(built.solid, solidMaterial()), true, true);
  {
    const g = built.solid,
      all = g.index.count,
      n = g.userData.cast;
    solid.onBeforeShadow = () => {
      g.drawRange.count = n;
    };
    solid.onAfterShadow = () => {
      g.drawRange.count = all;
    };
    g.setDrawRange(0, all);
  }
  add(new THREE.Mesh(built.cloth, solidMaterial({ map: clothTexture(), side: THREE.DoubleSide })), true, true);
  root.add(built.leaves.build());
  const blockers = built.ao;
  const blocked = (x, z) => {
    let d = 9;
    for (const o of blockers) {
      if (o[2] > 1.2 && o[3] < 0.3) continue;
      const dx = x - o[0],
        dz = z - o[1];
      if (Math.abs(dx) > 2 && Math.abs(dz) > 2) continue;
      d = Math.min(d, Math.hypot(dx, dz) - o[2] * 0.82);
    }
    return d;
  };
  if (!LEVEL.city) {
    root.add(createGrass(quality, H, edgeDist, ground.grassAt, blocked));
    root.add(createFlowers(quality, H, edgeDist, ground.grassAt, blocked));
  }
  const water = createWater(quality);
  root.add(water.group);
  const sky = createSky(quality);
  root.add(sky.group);
  const lan = createLanterns(built.paper, built.lamps, built.glows);
  root.add(lan);

  const sun = new THREE.DirectionalLight('#fff', 2.5);
  sun.castShadow = true;
  const ms = [1024, 2048, 2048, 4096][quality];
  sun.shadow.mapSize.set(ms, ms);
  const sc = sun.shadow.camera;
  sc.left = -13;
  sc.right = 13;
  sc.top = 9.5;
  sc.bottom = -9.5;
  sc.near = 1;
  sc.far = 50;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = quality > 2 ? 3.4 : 2.2;
  sun.target.position.set(0, 0.4, -0.6);
  root.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#fff', '#fff', 1);
  root.add(hemi);
  scene.fog = new THREE.Fog('#fff', 26, 210);
  const pts0 = [
    [LEVEL.house, 1.5, -4.7, 6.5, 8],
    [-8.6, 1.9, 2.3, 9, 8],
    [LEVEL.photo.arch.x, 1.9, LEVEL.photo.arch.z + 1.2, 9, 8],
    [LEVEL.deck.x + 0.28, 2.2, -3.4, 7, 8],
    [LEVEL.pools[2].x + 1.5, 2.7, 2.2, 9, 10],
  ];
  // on a day off nothing stands where those lamps would, so they gather round the middle instead
  if (LEVEL.game) pts0.splice(2, 3, [-5.2, 2.6, -4.6, 7, 9], [5.2, 2.6, -4.6, 7, 9], [8.6, 2.2, 2.3, 8, 8]);
  const pts = pts0.slice(0, quality ? 5 : 2).map(([x, y, z, i, d]) => {
    const l = new THREE.PointLight('#ffb466', 0, d, 1.6);
    l.position.set(x, y, z);
    l.userData.i = i;
    root.add(l);
    return l;
  });

  const dir = new THREE.Vector3();
  function setTime(t01) {
    const t = clamp(t01);
    let i = 0;
    while (i < K.length - 2 && t > K[i + 1].t) i++;
    const a = K[i],
      b = K[i + 1];
    let f = clamp((t - a.t) / (b.t - a.t));
    f = f * f * (3 - 2 * f) * 0.5 + f * 0.5;
    const C = (o, n) => o.lerpColors(a[n], b[n], f),
      N = n => a[n] + (b[n] - a[n]) * f;
    dir.copy(a.sun).lerp(b.sun, f).normalize();
    sun.position.copy(sun.target.position).addScaledVector(dir, 25);
    C(sun.color, 'sunC');
    sun.intensity = N('sunI');
    U.uSunDir.value.copy(dir);
    U.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity);
    C(hemi.color, 'hemS');
    C(hemi.groundColor, 'hemG');
    hemi.intensity = N('hemI');
    U.uAmb.value.copy(hemi.color).multiplyScalar(hemi.intensity);
    C(U.uSkyTop.value, 'top');
    C(U.uSkyMid.value, 'mid');
    C(U.uSkyHor.value, 'hor');
    C(U.uCloudLit.value, 'lit');
    C(U.uCloudShade.value, 'shade');
    C(U.uMist.value, 'mist');
    C(scene.fog.color, 'fog');
    C(U.uGlowCol.value, 'glowC');
    U.uGlowDir.value.copy(a.glowD).lerp(b.glowD, f).normalize();
    C(U.uWaterA.value, 'wA');
    C(U.uWaterB.value, 'wB');
    scene.fog.near = N('fn');
    scene.fog.far = N('ff');
    const g = N('glow');
    U.uGlow.value = g;
    U.uNight.value = N('night');
    for (const l of pts) l.intensity = l.userData.i * Math.max(0, g - 0.12) * 0.62;
    lan.userData.halo.visible = g > 0.02;
  }
  if (createEnv.debug)
    console.log('build+data', (T1 - T0) | 0, 'bake', (T2 - T1) | 0, 'rest', (performance.now() - T2) | 0);
  setTime(0);
  return {
    root,
    sun,
    hemi,
    setTime,
    tod: TH.tod,
    update(dt, S) {
      U.uTime.value += dt;
      const who = S ? [...S.players, ...S.guests] : [];
      U.uWalk.value.forEach((w, i) => (who[i] && !(who[i].y > 0.4) ? w.set(who[i].x, who[i].z, 0.42) : w.set(0, 0, 0)));
      water.update(dt, S);
    },
    groundY,
    dispose() {
      scene.remove(root);
      root.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          o.material.map?.dispose();
          o.material.uniforms?.uTex?.value?.dispose();
          o.material.dispose();
        }
        o.customDepthMaterial?.dispose();
      });
      sun.dispose();
      ground.rt.dispose();
      U.uData.value.dispose();
      U.uData.value = null;
      U.uNeon.value?.dispose();
      U.uNeon.value = null;
    },
  };
}
