// Starfish Bay: the sea itself, the hollows people dig, the swim rings, and the starfish posts that say how far it will come.
import * as THREE from 'three';
import { U } from '../../env-core.js';
import { LEVEL as L, floorAt } from '../../level.js';
import { LOW, coming, edgeAt, rowZ } from './plan.js';

const SPOTS = () => L.sand.spots,
  m4 = new THREE.Matrix4(),
  q4 = new THREE.Quaternion(),
  e3 = new THREE.Euler(),
  p3 = new THREE.Vector3(),
  s3 = new THREE.Vector3(),
  put = (mesh, i, x, y, z, sx, sy = sx, sz = sx, ry = 0, rx = 0) =>
    mesh.setMatrixAt(i, m4.compose(p3.set(x, y, z), q4.setFromEuler(e3.set(rx, ry, 0)), s3.set(sx, sy, sz)));

/** One wide sheet of water. Its edge is where the sand comes through, so it follows the beach by itself. */
function sea() {
  const g = new THREE.PlaneGeometry(1, 1, 1, 1).rotateX(-Math.PI / 2);
  const q = L.slope;
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: U.uTime,
      uSunCol: U.uSunCol,
      uSun: U.uSunDir || { value: new THREE.Vector3(-0.42, 0.84, 0.34) },
      uEdge: { value: LOW },
      uWet: { value: LOW },
      uGo: { value: 0 },
    },
    vertexShader: `varying vec3 w; uniform float uEdge; void main(){ w=vec3(position.x*130.,0.,position.z*46.+22.6); w.y=-${q.k.toFixed(3)}*(uEdge-(${q.z0.toFixed(2)}))+.012; if(w.z<20.) w.y+=.0; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `varying vec3 w; uniform float uTime,uEdge,uGo; uniform vec3 uSunCol,uSun;
      float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float cell(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 o=vec2(h(i+g),h(i+g+17.3)); o=.5+.42*sin(uTime*.75+6.28*o); float d=length(g+o-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } return b-a; }
      void main(){ vec2 p=w.xz; float lap=.10*sin(uTime*1.1+p.x*.55)+.07*sin(uTime*.8-p.x*1.3); float e=uEdge+.34*(n(vec2(p.x*.9,uTime*.10))-.5)+.20*(n(vec2(p.x*2.6,4.+uTime*.16))-.5)+lap;
        float z=p.y-e; if(z<0.) discard; float d=z*${q.k.toFixed(3)};                                   // how deep it is here
        float far=smoothstep(7.,16.,p.y),deep=smoothstep(.0,.62,d);
        vec3 c=mix(vec3(.56,.93,.86),vec3(.10,.69,.74),deep); c=mix(c,vec3(.03,.43,.62),far*.85);
        vec2 f=p*1.15+.25*vec2(n(p*.8+uTime*.2),n(p*.8-uTime*.17)); float ca=1.-smoothstep(.0,.13,cell(f)); ca*=mix(.55,.12,far)*(.35+.65*n(p*.5+uTime*.07)); c+=ca*vec3(.60,.70,.55)*(1.-.45*deep);
        float sw=n(vec2(p.x*.55+uTime*.12,p.y*1.9-uTime*.5)); c*=.93+.12*sw;
        float gl=smoothstep(.86,.97,n(p*vec2(3.1,7.)+vec2(uTime*.9,-uTime*1.3)))*smoothstep(.5,.8,n(p*.35+uTime*.05)); c+=gl*.55;
        // foam: a thick lip, lace behind it, and a second thin line further out
        float br=n(p*vec2(5.,7.)+uTime*.2); float lip=smoothstep(.34+.16*uGo,.05,z+.16*(br-.5)); float lace=(1.-smoothstep(.03,.20,cell(p*2.4)))*smoothstep(1.5+.8*uGo,.2,z); float z2=z-1.25-.25*sin(uTime*.5+p.x*.4); float l2=smoothstep(.09,.0,abs(z2)+.10*(br-.4))*.55;
        float fo=clamp(lip+lace*.75+l2,0.,1.); c=mix(c,vec3(1.,.995,.96),fo);
        float a=mix(.34,.80,smoothstep(.0,.42,d)); a=max(a,smoothstep(6.3,7.3,p.y)); a=max(a,fo*.95); a*=smoothstep(.0,.05,z);
        vec3 lit=mix(vec3(1.),uSunCol,.25); gl_FragColor=vec4(c*lit*1.02,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.renderOrder = 2;
  m.name = 'sea';
  return m;
}
/** Sand the water has just left: dark and shiny, and then pale again. */
function wetSand() {
  const g = new THREE.PlaneGeometry(1, 1, 1, 24).rotateX(-Math.PI / 2),
    q = L.slope;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTop: { value: LOW }, uEdge: { value: LOW }, uK: { value: 0 }, uTime: U.uTime },
      vertexShader: `varying vec2 p; void main(){ p=vec2(position.x*30.,position.z*8.2+3.9); float t=max(0.,p.y-(${q.z0.toFixed(2)})); gl_Position=projectionMatrix*viewMatrix*vec4(p.x,-${q.k.toFixed(3)}*t*min(1.,t/1.2)+.008,p.y,1.); }`,
      fragmentShader: `varying vec2 p; uniform float uTop,uEdge,uK; float s(float x){ return .12*sin(x*.8)+.07*sin(x*2.1+1.); }
        void main(){ float a=smoothstep(uTop-.05,uTop+.35,p.y+s(p.x)); gl_FragColor=vec4(.42,.30,.19,a*uK*.42); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 1;
  return m;
}
/** A starfish to stand on a post: five fat arms, a smile of dots. */
function starfish() {
  const s = new THREE.Shape(),
    n = 60;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.PI / 2,
      r = 0.2 + 0.19 * Math.pow(0.5 + 0.5 * Math.cos(a * 5 - Math.PI / 2 - Math.PI * 2), 1.5);
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.05,
    bevelEnabled: true,
    bevelSize: 0.045,
    bevelThickness: 0.05,
    bevelSegments: 4,
    steps: 1,
    curveSegments: 1,
  });
}
/** Two dark eyes and a mouth, a little in front of it. */
function face() {
  const c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = c.height = 128;
  x.strokeStyle = x.fillStyle = '#6b2a20';
  x.lineWidth = 7;
  x.lineCap = 'round';
  for (const s of [-1, 1]) {
    x.beginPath();
    x.ellipse(64 + s * 20, 56, 7, 10, 0, 0, 7);
    x.fill();
  }
  x.beginPath();
  x.arc(64, 68, 13, 0.3, Math.PI - 0.3);
  x.stroke();
  x.fillStyle = 'rgba(255,255,255,.5)';
  for (const [a, b] of [
    [64, 16],
    [18, 50],
    [110, 50],
    [36, 106],
    [92, 106],
  ]) {
    x.beginPath();
    x.arc(a, b, 5, 0, 7);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createStage(scene, { ctx }) {
  const { fx, audio, ui, pan } = ctx,
    root = new THREE.Group(),
    water = sea(),
    wet = wetSand(),
    std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o }),
    n = SPOTS().length;
  root.name = 'tide';
  // hollows: a rim of heaped sand and a dark bowl, and before that a ring of shells to say where one could be
  const rim = new THREE.InstancedMesh(
      new THREE.TorusGeometry(0.56, 0.15, 10, 30).rotateX(Math.PI / 2).scale(1, 0.62, 0.84),
      std('#f3dca8'),
      n,
    ),
    bowl = new THREE.InstancedMesh(
      new THREE.CircleGeometry(0.55, 30).rotateX(-Math.PI / 2).scale(1, 1, 0.84),
      std('#b08a58'),
      n,
    ),
    SHELLS = 9,
    shells = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.055, 8, 6).scale(1.2, 0.5, 1),
      std('#ffffff', { roughness: 0.5 }),
      n * SHELLS,
    );
  // swim rings, for whoever likes it less deep than it is
  const hoop = new THREE.InstancedMesh(
      new THREE.TorusGeometry(0.43, 0.13, 12, 32).rotateX(Math.PI / 2),
      std('#ff7a6b', { roughness: 0.35 }),
      n,
    ),
    bands = new THREE.InstancedMesh(
      new THREE.TorusGeometry(0.43, 0.135, 12, 8, Math.PI / 5).rotateX(Math.PI / 2),
      std('#fffaf0', { roughness: 0.35 }),
      n * 4,
    );
  const tone = new THREE.Color();
  for (let i = 0; i < n * SHELLS; i++)
    shells.setColorAt(i, tone.set(['#fff6ea', '#ffb9a8', '#fff6ea', '#f7c0d4'][i % 4]));
  // posts on both sides, one pair for every row the sea can reach
  const ROWS = [1, 2, 3, 4],
    SIDES = [-7.9, 8.6],
    post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.085, 0.11, 1.05, 10), std('#e6cfae'), 8),
    cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.12, 0.09, 12), std('#39a7a2'), 8),
    starG = starfish(),
    smile = face(),
    stars = SIDES.map(() => {
      const g = new THREE.Group(),
        b = new THREE.Mesh(starG, std('#ff7d5c', { roughness: 0.6, emissive: '#ff5a35', emissiveIntensity: 0.28 })),
        f = new THREE.Mesh(
          new THREE.PlaneGeometry(0.44, 0.44),
          new THREE.MeshBasicMaterial({ map: smile, transparent: true, depthWrite: false }),
        );
      f.position.z = 0.115;
      f.position.y = 0.01;
      b.castShadow = true;
      g.add(b, f);
      return g;
    }),
    pale = new THREE.Mesh(starG, std('#fbe3c8', { roughness: 0.7 }));
  const rope = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.05, 8, 6),
    std('#ff7d5c', { emissive: '#ff5a35', emissiveIntensity: 0.25 }),
    34,
  );
  for (const m of [rim, bowl, shells, hoop, bands, post, cap, rope]) {
    m.frustumCulled = false;
    m.receiveShadow = true;
    if (m !== bowl && m !== shells && m !== rope) m.castShadow = true;
  }
  ROWS.forEach((r, k) =>
    SIDES.forEach((x, s) => {
      const z = edgeAt(r),
        y = floorAt(x, z);
      put(post, k * 2 + s, x, y + 0.42, z, 1);
      put(cap, k * 2 + s, x, y + 0.96, z, 1);
    }),
  );
  root.add(wet, water, rim, bowl, shells, hoop, bands, post, cap, rope, pale, ...stars);
  scene.add(root);
  let T = 0,
    day = null,
    at = null, // where the big starfish is, as a row that can lie between two
    top = LOW,
    dry = 0,
    was = LOW;
  const grow = Array(n).fill(0),
    swim = Array(n).fill(0);
  return {
    update(dt, S, { mode } = {}) {
      T += dt;
      const Q = S.tide,
        edge = Q ? Q.sea : LOW + 0.25 * Math.sin(T * 0.3) - (mode === 'title' ? 0.6 : 0);
      if (S !== day) {
        day = S;
        at = null;
        top = was = edge;
        dry = 0;
      }
      const u = water.material.uniforms;
      u.uEdge.value = edge;
      u.uGo.value += ((edge < was - 1e-4 ? 1 : 0) - u.uGo.value) * Math.min(1, dt * 3);
      if (edge <= top + 0.01) {
        top = edge;
        dry = 1;
      } else dry = Math.max(0, dry - dt / 16);
      if (dry === 0) top = edge;
      was = edge;
      wet.material.uniforms.uTop.value = top - 0.1;
      wet.material.uniforms.uK.value = dry;
      // ---- hollows
      const mine = Q || { dug: [], who: [] };
      SPOTS().forEach((q, i) => {
        const z = rowZ(q.r),
          y = floorAt(q.x, z),
          d = mine.dug[i] || 0;
        grow[i] += (d - grow[i]) * Math.min(1, dt * 10);
        const k = grow[i] < 0.01 ? 0.0001 : 0.45 + 0.55 * grow[i];
        put(rim, i, q.x, y + 0.02, z, k, k * grow[i] + 0.0001, k, 0, 0.13);
        put(bowl, i, q.x, y + 0.022, z, k * 0.98, 1, k * 0.98, 0, 0.13);
        const open = Q && d < 1 && edge > z + 0.5 ? 1 : 0;
        for (let j = 0; j < SHELLS; j++) {
          const a = (j / SHELLS) * Math.PI * 2 + i,
            s = open * (1 - 0.5 * d);
          put(
            shells,
            i * SHELLS + j,
            q.x + Math.cos(a) * 0.74,
            floorAt(q.x, z + Math.sin(a) * 0.62) + 0.02,
            z + Math.sin(a) * 0.62,
            s || 0.0001,
            s || 0.0001,
            s || 0.0001,
            a,
          );
        }
        const g = S.guests?.find(g => g.id === mine.who[i]),
          deep = g?.state === 'plot' && g.bath > 3 && edge < z ? 1 : 0;
        swim[i] += (deep - swim[i]) * Math.min(1, dt * 6);
        const s = swim[i] < 0.02 ? 0.0001 : swim[i],
          wy = floorAt(0, edge) + 0.05 + 0.02 * Math.sin(T * 2 + i);
        put(hoop, i, q.x, wy, z, s);
        for (let j = 0; j < 4; j++) put(bands, i * 4 + j, q.x, wy, z, s, s, s, (j * Math.PI) / 2);
      });
      for (const m of [rim, bowl, shells, hoop, bands]) m.instanceMatrix.needsUpdate = true;
      // ---- the starfish: the big one shows how far the next wave comes, the small pale one the wave after that
      const k = Q ? coming(S) : 1,
        live = !!Q && k >= 0 && mode !== 'title';
      for (const s of stars) s.visible = live;
      rope.visible = live;
      const then = live ? Q.tops[k + 1] : undefined;
      pale.visible = then !== undefined;
      if (live) {
        const want = Q.tops[k];
        at = at === null ? want : at + (want - at) * Math.min(1, dt * 3.5);
        const z = edgeAt(at),
          near = Math.max(0, 1 - Math.max(0, Q.high[k] - 6 - S.time) / 8), // livelier as the water sets out
          jump = Math.abs(want - at) > 0.05 ? 0.35 : 0;
        stars.forEach((s, i) => {
          const x = SIDES[i];
          s.position.set(x, floorAt(x, z) + 1.42 + jump + 0.05 * Math.sin(T * (2 + 5 * near) + i), z + 0.05);
          s.rotation.set(-0.5, 0, 0.12 * Math.sin(T * (1.5 + 3 * near) + i * 2));
          s.scale.setScalar(1.45 + 0.1 * near * Math.sin(T * 7));
        });
        // a string of beads in the sand from one post to the other: here, and no further
        for (let i = 0; i < 34; i++) {
          const x = SIDES[0] + ((i + 0.5) / 34) * (SIDES[1] - SIDES[0]),
            zz = z + 0.06 * Math.sin(i * 1.7),
            under = edge < zz ? 0.0001 : 1;
          put(rope, i, x, floorAt(x, zz) + 0.03, zz, under);
        }
        rope.instanceMatrix.needsUpdate = true;
      }
      if (then !== undefined) {
        const z = edgeAt(then),
          x = SIDES[0] - 0.62;
        pale.position.set(x, floorAt(x, z) + 0.34, z + 0.1);
        pale.rotation.set(-0.7, 0, 0.3);
        pale.scale.setScalar(0.72);
      }
      audio.loop('waves', true);
    },
    handle(e, S) {
      const o = { pan: pan(e.x) };
      switch (e.type) {
        case 'tide':
          audio.play('wave', { gain: 0.9 });
          for (let i = 0; i < 5; i++) fx.burst('puff', -6 + i * 3, 0.15, LOW - 0.4, { size: 0.35 });
          return true;
        case 'wave': {
          const g = S.guests.find(g => g.id === e.g);
          audio.play(e.right ? 'ring' : 'splash', { ...o, pitch: e.right ? 1.26 : 1.1, gain: e.right ? 0.7 : 0.4 });
          fx.burst('splash', e.x, 0.25, e.z, {});
          if (e.right) {
            fx.burst('sparkle', e.x, 0.9, e.z, { count: 9, color: '#ffe27a' });
            fx.burst('hearts', e.x, 1, e.z, { count: 3 });
          }
          const words = e.right
            ? 'Just right!'
            : e.depth > 3
              ? 'Swim ring!'
              : ['', 'Only the toes', 'Up to the tummy', 'Up to the chin'][e.depth];
          if (g) ui.float(e.x, 1.5, e.z, words, '', e.right ? 1.9 : 1.5);
          return true;
        }
        case 'dug':
          audio.play('do_towel', o);
          for (let k = 0; k < 2; k++) fx.burst('puff', e.x + (k - 0.5) * 0.5, 0.15, e.z, { size: 0.3 });
          fx.burst('sparkle', e.x, 0.4, e.z, { count: 4, color: '#ffe9b0' });
          return true;
        case 'smooth':
        case 'ready':
          return true; // nobody has to come running: they sit in the sun now
      }
      return false;
    },
    dispose() {
      audio.loop('waves', false);
      root.removeFromParent();
      smile.dispose();
      root.traverse(o => {
        o.geometry?.dispose();
        o.material?.dispose();
        if (o.isInstancedMesh) o.dispose();
      });
    },
  };
}
