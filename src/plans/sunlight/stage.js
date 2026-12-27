// Sunset Rooftop: a strip of low sun that crosses the roof to the arch, and a sun on top of the arch that wakes up for it.
// The strip is a flat, soft shape of its own, so it looks the same at every picture setting. From medium up a lamp goes with it.
import * as THREE from 'three';
import { LEVEL as L } from '../../level.js';
import { guestById } from '../../sim/events.js';
import { U } from '../../env-core.js';
import { strip } from './plan.js';

const HALF = 2.5, // half as wide as the strip is where it lies
  SLANT = 0.3, // how far it leans: metres of x for a metre of z
  RAYS = 12,
  TOWARDS = new THREE.Vector3(-0.5, 0.72, -0.46).normalize(), // where the low sun stands
  DULL = new THREE.Color('#7a4a38'),
  WARM = new THREE.Color(1.5, 0.85, 0.16),
  HOT = new THREE.Color(2.1, 1.35, 0.42);

const flat = (uniforms, vertexShader, fragmentShader, o = {}) =>
  new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    ...o,
  });
// what is there already, times the light: tiles stay tiles, and pale things do not turn to milk
const LIT = { blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor };
/** Where the water is, for the shader: the pools, and the channel down the middle. */
const water = () => {
  const n = v => v.toFixed(3);
  return `float wet(vec2 p){ float w=0.; ${L.pools
    .filter(q => !q.off)
    .map(q => `w=max(w,smoothstep(1.,.9,length((p-vec2(${n(q.x)},${n(q.z)}))/vec2(${n(q.rx)},${n(q.rz)}))));`)
    .join(
      '',
    )}${L.streams.map(q => `w=max(w,smoothstep(${n(q.half + 0.04)},${n(q.half - 0.04)},abs(p.x-${n(q.x)})));`).join('')} return w; }`;
};
/** The strip on the floor. Lies still in the middle and is pushed about by uX. */
function floorLight(u) {
  const g = new THREE.PlaneGeometry(2, 1);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(
    g,
    flat(
      u,
      `uniform float uX; varying vec3 vW; varying float vA;
      void main(){ vA=position.x*3.7; vec3 p=vec3(uX+vA+(position.z*11.9+.1-2.1)*${SLANT.toFixed(2)},.045,position.z*11.9+.1); vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      `uniform float uK,uOn,uTime,uPop,uEve,uBare; varying vec3 vW; varying float vA;
      ${water()}
      void main(){ float a=abs(vA), h=${HALF.toFixed(2)}+.12*uOn;
        float body=smoothstep(h+.28,h-.16,a);
        float bars=1.-.42*(smoothstep(.13,.05,abs(a-.86)));                       // the shadow of a railing somewhere
        float rim=smoothstep(.34,.0,abs(a-h+.12));
        float glint=.5+.5*sin(vW.x*3.1+vW.z*1.7+uTime*1.3)*sin(vW.z*2.3-uTime*.9);
        float inside=smoothstep(-5.75,-5.2,vW.z)*smoothstep(5.95,5.7,vW.z)*smoothstep(10.45,10.2,abs(vW.x));
        vec3 c=mix(vec3(1.55,1.42,.70),vec3(1.95,1.78,.84),uOn);
        c=mix(c,mix(vec3(1.86,1.66,.60),vec3(1.98,1.84,.58),uOn),uEve);            // the evening floor is pink: this keeps it gold
        c.rg*=1.+uBare*uOn*vec2(.16,.09);                                         // no lamp to help at the lowest picture setting
        vec2 d=vW.xz-vec2(${L.photo.arch.x.toFixed(2)},${(L.photo.arch.z + 1.2).toFixed(2)});                                  // the lantern at the arch shines there already: gold, not white
        c=mix(c,vec3(1.22,1.08,.46),.85*exp(-dot(d,d)/3.)*uEve*(1.-uBare));
        c=mix(c,vec3(1.40,1.30,1.02),wet(vW.xz));                                 // on water it only shimmers: gold times blue would be green
        float v=body*bars*(.92+.10*glint)+rim*.35*body+uPop*body*.08;
        gl_FragColor=vec4(mix(vec3(1.),c,v*uK*inside),1.); }`,
      LIT,
    ),
  );
  m.frustumCulled = false;
  m.renderOrder = 3;
  return m;
}
/** Slanting shafts of light in the air over the strip. */
function shafts(u, n) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute(
    'aAt', // across the strip, along it, width, beat
    new THREE.InstancedBufferAttribute(
      new Float32Array(
        Array.from({ length: n }, (_, i) => [
          ((i + 0.5) / n - 0.5) * 2 * (HALF - 0.55),
          2.4 + 2.2 * Math.sin(i * 2.4),
          0.34 + 0.26 * ((i * 7) % 5) * 0.25,
          i * 1.7,
        ]).flat(),
      ),
      4,
    ),
  );
  g.instanceCount = n;
  const m = new THREE.Mesh(
    g,
    flat(
      { ...u, uDir: { value: TOWARDS } },
      `attribute vec4 aAt; uniform float uX,uTime; uniform vec3 uDir; varying vec2 vQ; varying float vB;
      void main(){ vQ=position.xy; vB=.6+.4*sin(uTime*.8+aAt.w); vec3 b=vec3(uX+aAt.x+(aAt.y-2.1)*${SLANT.toFixed(2)},.03,aAt.y);
        vec3 s=normalize(cross(uDir,cameraPosition-b)); vec3 p=b+uDir*position.y*6.2+s*position.x*aAt.z*(1.+.35*position.y); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      `uniform float uK,uOn,uPop; varying vec2 vQ; varying float vB;
      void main(){ float e=1.-vQ.x*vQ.x; float a=e*e*smoothstep(0.,.10,vQ.y)*pow(1.-vQ.y,1.4)*vB*(mix(.085,.055,uOn)+uPop*.025)*uK; gl_FragColor=vec4(vec3(1.,.74,.34)*a,1.); }`,
    ),
  );
  m.frustumCulled = false;
  m.renderOrder = 8;
  return m;
}
/** The face of the sun on the arch, asleep on the left half of the picture and awake on the right. */
function faces() {
  const c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = 512;
  c.height = 256;
  for (const awake of [0, 1]) {
    x.save();
    x.translate(128 + awake * 256, 128);
    const g = x.createRadialGradient(-30, -40, 10, 0, 0, 120);
    g.addColorStop(0, '#fff3b8');
    g.addColorStop(1, '#ffc02e');
    x.fillStyle = g;
    x.beginPath();
    x.arc(0, 0, 116, 0, 7);
    x.fill();
    x.lineWidth = 13;
    x.strokeStyle = '#8a4a1e';
    x.stroke();
    x.fillStyle = 'rgba(255,110,80,.55)';
    for (const s of [-1, 1]) {
      x.beginPath();
      x.ellipse(s * 66, 26, 20, 13, 0, 0, 7);
      x.fill();
    }
    x.lineCap = 'round';
    x.lineWidth = 12;
    x.strokeStyle = x.fillStyle = '#5a2c18';
    for (const s of [-1, 1]) {
      x.beginPath();
      if (awake) {
        x.ellipse(s * 42, -14, 13, 19, 0, 0, 7);
        x.fill();
      } else {
        x.arc(s * 42, -16, 19, 0.35, Math.PI - 0.35);
        x.stroke();
      }
    }
    x.beginPath();
    if (awake) x.arc(0, 14, 32, 0.25, Math.PI - 0.25);
    else x.arc(0, 38, 9, 0, 7);
    x.stroke();
    x.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(0.5, 1);
  t.anisotropy = 4;
  return t;
}

export function createStage(scene, { quality, ctx }) {
  const A = L.photo.arch,
    root = new THREE.Group(),
    u = {
      uX: { value: -12 },
      uK: { value: 0 },
      uOn: { value: 0 },
      uTime: { value: 0 },
      uPop: { value: 0 },
      uEve: { value: 0 },
      uBare: { value: quality ? 0 : 1 },
    },
    floor = floorLight(u),
    air = shafts(u, quality ? 11 : 6),
    lamp = quality ? new THREE.SpotLight('#ffbf5e', 0, 0, 0.34, 1, 0) : null;
  root.name = 'sunlight';
  root.add(floor, air);
  if (lamp) root.add(lamp, lamp.target);
  // the sun on the arch
  const sun = new THREE.Group(),
    map = faces(),
    disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.33, 40),
      new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.5 }),
    ),
    back = new THREE.Mesh(
      new THREE.CylinderGeometry(0.33, 0.35, 0.09, 32),
      new THREE.MeshStandardMaterial({ color: '#b5713a' }),
    ),
    rayShape = new THREE.ConeGeometry(0.09, 0.3, 4),
    rays = new THREE.InstancedMesh(rayShape, new THREE.MeshBasicMaterial({ color: '#ffffff' }), RAYS),
    halo = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 3.2),
      flat(
        u,
        'varying vec2 vQ; void main(){ vQ=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        'uniform float uOn,uPop,uTime; varying vec2 vQ; void main(){ float r=length(vQ); float a=pow(max(0.,1.-r),2.6)*(uOn*(.26+.04*sin(uTime*2.))+uPop*.25); gl_FragColor=vec4(vec3(1.,.72,.28)*a,1.); }',
      ),
    );
  back.rotation.x = Math.PI / 2;
  back.position.z = -0.05;
  disc.position.z = 0.002;
  halo.position.z = -0.12;
  rayShape.scale(1, 1, 0.45);
  sun.position.set(A.x, 2.08, A.z + 0.3);
  sun.rotation.x = -0.55;
  sun.add(halo, back, disc, rays);
  root.add(sun);
  scene.add(root);
  // while the arch has the light, the rest of the roof is in the shade of the towers
  const day = scene.getObjectByProperty('isDirectionalLight', true),
    sky = scene.getObjectByProperty('isHemisphereLight', true);

  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    p = new THREE.Vector3(),
    s = new THREE.Vector3(),
    c = new THREE.Color(),
    glow = Array(RAYS).fill(0);
  let t = 0,
    x = -12,
    k = 0,
    on = 0,
    pop = 0,
    next = 0;
  const { fx, ui, audio } = ctx;
  return {
    update(dt, S) {
      if (!S?.photo?.spots) return;
      const w = strip(S),
        soft = Math.min(1, dt * 7);
      t += dt;
      // a new day, or a lesson that starts in the middle: no sliding back across the roof
      if (Math.abs(w.x - x) > 4) x = w.x;
      x += (w.x - x) * soft;
      k += (w.k - k) * soft;
      on += ((w.on ? 1 : 0) - on) * Math.min(1, dt * 5);
      pop = Math.max(0, pop - dt * 1.6);
      u.uX.value = x;
      u.uK.value = k;
      u.uOn.value = on;
      u.uTime.value = t;
      u.uPop.value = pop;
      const eve = (u.uEve.value = THREE.MathUtils.smoothstep(S.time / S.dayLength, 0.72, 0.9));
      floor.visible = air.visible = k > 0.01;
      {
        const a = 1 - k * (0.12 + 0.33 * on),
          b = 1 - k * (0.05 + 0.17 * on);
        day.intensity *= a;
        sky.intensity *= b;
        U.uSunCol.value.multiplyScalar(a);
        U.uAmb.value.multiplyScalar(b);
      }
      if (lamp) {
        // the lanterns do their share in the evening, and more would bleach the tiles
        lamp.intensity = k * (0.7 + 0.5 * on) * (1 - 0.9 * eve);
        lamp.target.position.set(x, 0, 1.4);
        lamp.position.set(x - 5.5, 7.5, 2.6);
      }
      // the rays light up one by one while it comes, and go out one by one while it stays: how long is it still?
      const full = w.on ? RAYS * (1 - w.u) : w.near * RAYS;
      for (let i = 0; i < RAYS; i++) {
        const want = Math.min(1, Math.max(0, Math.ceil(full - 0.02) - i));
        glow[i] += (want - glow[i]) * Math.min(1, dt * 9);
        const a = Math.PI / 2 - ((i + 0.5) / RAYS) * Math.PI * 2,
          big = 0.62 + 0.38 * glow[i] + 0.1 * on * glow[i] * Math.sin(t * 5 + i),
          r = 0.37 + 0.135 * big;
        e.set(0, 0, a - Math.PI / 2);
        m.compose(p.set(Math.cos(a) * r, Math.sin(a) * r, -0.02), q.setFromEuler(e), s.set(big, big, 1));
        rays.setMatrixAt(i, m);
        rays.setColorAt(i, c.lerpColors(DULL, on > 0.5 ? HOT : WARM, glow[i]));
      }
      rays.instanceMatrix.needsUpdate = rays.instanceColor.needsUpdate = true;
      map.offset.x = on > 0.3 || w.near > 0.97 ? 0.5 : 0;
      const wake = Math.max(on, w.near);
      disc.material.color.setRGB(0.62 + 0.46 * wake, 0.5 + 0.55 * wake, 0.42 + 0.5 * wake);
      sun.scale.setScalar(1.25 + 0.1 * on + 0.22 * pop + 0.02 * Math.sin(t * 2.2) * wake);
      sun.rotation.z = 0.05 * Math.sin(t * 1.4) * wake;
      if (k < 0.3 || (next -= dt) > 0) return;
      next = on > 0.5 ? 0.13 : 0.3;
      const there = on > 0.5 && S.photo.spots.map(id => guestById(S, id)).filter(g => g?.state === 'spot'),
        g = there && there[(Math.random() * there.length * 1.4) | 0];
      if (g) fx.burst('trail', g.x, 0.35 + Math.random() * 0.7, g.z + 0.2, { color: '#ffd23e' });
      else {
        const z = -4 + Math.random() * 9;
        fx.burst('trail', x + (z - 2.1) * SLANT + (Math.random() - 0.5) * 4, 0.1, z, { color: '#ffcf6a' });
      }
    },
    handle(e, S) {
      if (e.type === 'score') return true; // three numbers in a row would lie across each other: the total says it
      if (e.type === 'photo' && S.photos[e.index]?.gold) {
        pop = 1;
        for (const g of L.photo.spots) {
          fx.burst('sparkle', g.x, 1.1, g.z, { count: 9, color: '#ffd23e' });
          fx.burst('petals', g.x, 2.3, g.z, { color: '#ffc62e', count: 9 });
        }
        fx.burst('wave', A.x, 0.05, A.z + 1, { r: 2.2, color: '#ffb84a', life: 1.2 });
        audio.play('star', { gain: 0.5, pan: ctx.pan(A.x) });
        return false;
      }
      if (e.type !== 'light') return false;
      const pan = ctx.pan(A.x);
      if (e.phase === 'coming') {
        audio.play('sun_coming', { pan: ctx.pan(-7) });
        ui.float(-1, 0.6, 1.4, 'The light is coming', '', 2.8); // in the middle, where no guest has a bubble
      } else if (e.phase === 'here') {
        pop = 1;
        audio.play('sun_here', { pan });
        if (S.photo.t === null) ui.float(A.x, 2.9, A.z, 'Golden light!', '', 2.2); // "Get in the picture!" may stand there while it counts
        fx.burst('wave', A.x, 0.05, A.z + 1, { r: 2.4, color: '#ffb84a', life: 1.3 });
        for (const g of L.photo.spots) fx.burst('sparkle', g.x, 1, g.z, { count: 6, color: '#ffd23e' });
        for (const i of [0, 1]) if (ctx.human(i)) ctx.hap(i, 0.1, 0.3, 120);
      } else if (e.phase === 'ending') audio.play('sun_ending', { pan });
      return true;
    },
    dispose() {
      root.removeFromParent();
      map.dispose();
      lamp?.dispose();
      rays.dispose();
      root.traverse(o => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
    },
  };
}
