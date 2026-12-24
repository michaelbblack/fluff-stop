// Leaf-card foliage (all trees, shrubs, vines, blossoms in one draw), grass and lawn flowers.
import * as THREE from 'three';
import { RICH } from './render-rich.js';
import { U, WIND, DOM_GLSL, rng, clamp, sstep, noise3, season } from './env-core.js';

export const CELL = { blossom: 0, leaf: 1, maple: 2, willow: 3, box: 4, hydra: 5, fern: 6, ivy: 7 };
let LT;
const leafTex = () => (LT ||= drawLeaves());
function drawLeaves() {
  const S = 256,
    px = RICH.on ? 3 : 1,
    cv = document.createElement('canvas');
  cv.width = S * 4 * px;
  cv.height = S * 2 * px;
  const x = cv.getContext('2d'),
    r = rng(3);
  x.scale(px, px);
  const cell = (i, f) => {
    x.save();
    x.beginPath();
    x.rect((i % 4) * S, (i >> 2) * S, S, S);
    x.clip();
    x.translate((i % 4) * S + S / 2, (i >> 2) * S + S / 2);
    f();
    x.restore();
  };
  const g = v => `rgb(${v | 0},${v | 0},${v | 0})`;
  const scatter = (n, R, f) => {
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + r() * 0.5,
        d = Math.pow((n - i) / n, 0.62) * R * (0.86 + r() * 0.28);
      x.save();
      x.translate(Math.cos(a) * d, Math.sin(a) * d);
      x.rotate(a + (r() - 0.5) * 1.4);
      f(i / n);
      x.restore();
    }
  };
  cell(0, () =>
    scatter(74, 100, t => {
      const s = 9 + r() * 5,
        L = 205 + t * 50;
      for (let k = 0; k < 5; k++) {
        x.save();
        x.rotate(k * 1.2566);
        x.fillStyle = g(L - r() * 14);
        x.beginPath();
        x.ellipse(s * 0.72, 0, s * 0.68, s * 0.5, 0, 0, 7);
        x.fill();
        x.restore();
      }
      x.fillStyle = 'rgb(255,190,200)';
      x.beginPath();
      x.arc(0, 0, s * 0.26, 0, 7);
      x.fill();
    }),
  );
  const leaf = (l, w, L) => {
    x.fillStyle = g(L);
    x.beginPath();
    x.moveTo(0, 0);
    x.quadraticCurveTo(l * 0.45, -w, l, 0);
    x.quadraticCurveTo(l * 0.45, w, 0, 0);
    x.fill();
    x.fillStyle = g(L * 0.86);
    x.beginPath();
    x.moveTo(0, 0);
    x.quadraticCurveTo(l * 0.45, w, l, 0);
    x.closePath();
    x.fill();
  };
  cell(1, () => scatter(34, 80, t => leaf(44, 17, 160 + t * 95)));
  cell(2, () =>
    scatter(58, 98, t => {
      const L = 170 + t * 85;
      x.scale(0.56, 0.56);
      x.fillStyle = g(L);
      x.beginPath();
      for (let k = 0; k <= 14; k++) {
        const a = -2.3 + (k / 14) * 4.6,
          q = k % 2 ? 14 : 38 * (1 - (Math.abs(k - 7) / 14) * 0.7);
        x.lineTo(Math.cos(a) * q, Math.sin(a) * q);
      }
      x.closePath();
      x.fill();
    }),
  );
  cell(3, () => {
    for (let s = 0; s < 5; s++) {
      const X = (s - 2) * 44 + r() * 12,
        L0 = 190 + r() * 26,
        sw = (r() - 0.5) * 26,
        len = [205, 248, 170, 232, 190][s];
      x.strokeStyle = g(150);
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(X, -128);
      x.quadraticCurveTo(X + sw, 0, X + sw * 0.4, -128 + len);
      x.stroke();
      for (let k = 0; k < 17; k++) {
        const t = k / 17,
          y = -124 + t * len * 0.93,
          px = X + sw * 2 * t * (1 - t) + sw * 0.4 * t;
        for (const d of [-1, 1]) {
          x.save();
          x.translate(px, y);
          x.rotate(1.57 - d * 0.55);
          leaf(38 * (1 - t * 0.3), 10, L0 + r() * 40);
          x.restore();
        }
      }
    }
  });
  cell(4, () =>
    scatter(60, 92, t => {
      x.fillStyle = g(140 + t * 110 + r() * 8);
      x.beginPath();
      x.ellipse(8, 0, 15, 10, 0, 0, 7);
      x.fill();
    }),
  );
  cell(5, () =>
    scatter(38, 74, t => {
      const L = 190 + t * 65,
        s = 13;
      for (let k = 0; k < 4; k++) {
        x.save();
        x.rotate(k * 1.5708);
        x.fillStyle = g(L - r() * 18);
        x.beginPath();
        x.ellipse(s * 0.7, 0, s * 0.72, s * 0.62, 0, 0, 7);
        x.fill();
        x.restore();
      }
      x.fillStyle = g(255);
      x.beginPath();
      x.arc(0, 0, 3, 0, 7);
      x.fill();
    }),
  );
  cell(6, () => {
    for (let s = 0; s < 3; s++) {
      x.save();
      x.translate(0, 122);
      x.rotate((s - 1) * 0.52);
      for (let k = 0; k < 17; k++) {
        const t = k / 17,
          l = 50 * Math.sin((1 - t * 0.93) * 1.75) * (s === 1 ? 1 : 0.8);
        for (const d of [-1, 1]) {
          x.save();
          x.translate(0, -t * 228 * (s === 1 ? 1 : 0.86));
          x.rotate(-1.57 + d * 1.1);
          leaf(l, 8, 165 + t * 80);
          x.restore();
        }
      }
      x.restore();
    }
  });
  cell(7, () =>
    scatter(26, 90, t => {
      const L = 165 + t * 85;
      x.fillStyle = g(L);
      x.beginPath();
      x.moveTo(-10, 0);
      x.bezierCurveTo(-24, -26, 8, -26, 28, 0);
      x.bezierCurveTo(8, 26, -24, 26, -10, 0);
      x.fill();
    }),
  );
  const t = new THREE.CanvasTexture(cv);
  t.premultiplyAlpha = true;
  t.anisotropy = RICH.on ? 12 : 4;
  t.flipY = true;
  return t;
}
export class Leaves {
  constructor() {
    this.m = [];
    this.c = [];
    this.a = [];
    this.b = [];
    this.r = rng(21);
    this.o = new THREE.Object3D();
    this.k = new THREE.Color();
    this.k2 = new THREE.Color();
    this.sc = new THREE.Color();
    this.keep = false;
    this.n = 0;
    this.v = new THREE.Vector3();
  }
  // position, outward normal, size [w,h], cell, colour, sway, cast shadow handled by all
  card(x, y, z, nx, ny, nz, w, h, cell, color, sway, face = null, roll = null) {
    const o = this.o,
      r = this.r;
    o.position.set(x, y, z);
    const j = cell === 0 || cell === 2 ? 0.5 : cell === 4 ? 0.4 : 0.7;
    if (face) this.v.set(...face);
    else this.v.set(nx + (r() - 0.5) * j * 2, ny + (r() - 0.5) * j * 2, nz + (r() - 0.5) * j * 2);
    this.v.add(o.position);
    o.up.set(0, 1, 0);
    o.lookAt(this.v);
    if (face) {
      o.rotateZ(roll ?? 0);
    } else o.rotateZ(roll ?? r() * 6.28);
    o.scale.set(w, h, 1);
    o.updateMatrix();
    this.m.push(...o.matrix.elements);
    if (season.fn && !this.keep) season.fn((color = this.sc.copy(color)), x, y, z, ny);
    this.c.push(color.r, color.g, color.b);
    this.a.push(nx, ny, nz);
    this.b.push(cell, sway);
    this.n++;
  }
  // fluffy ball. dens cards per unit area
  blob(cx, cy, cz, rx, ry, rz, o) {
    const r = this.r,
      n = Math.round(o.n ?? (rx * ry + ry * rz + rx * rz) * 1.35 * 4 * (o.dens ?? 7)),
      A = new THREE.Color(o.c),
      B = new THREE.Color(o.c2 ?? o.c),
      T = o.c3 ? new THREE.Color(o.c3) : null;
    for (let i = 0; i < n; i++) {
      const y = 1 - ((i + 0.5) / n) * (o.cut ?? 1.75),
        q = Math.sqrt(Math.max(0, 1 - y * y)),
        a = i * 2.39996 + r() * 0.7,
        X = Math.cos(a) * q,
        Z = Math.sin(a) * q;
      const bump = 1 + (o.rough ?? 0.13) * noise3(cx * 3 + X * 2.6, cy + y * 2.6, cz + Z * 2.6) * 1.6,
        s = (o.size ?? 0.5) * (0.75 + r() * 0.5);
      const k = this.k
        .copy(B)
        .lerp(A, clamp(y * 0.5 + 0.5 + (r() - 0.5) * 0.16 + 0.3 * noise3(cx + X * 2.2, y * 2.2, cz + Z * 2.2)));
      if (T && r() < (o.p3 ?? 0.2)) k.lerp(T, 0.6);
      k.multiplyScalar(0.95 + r() * 0.1);
      const L = Math.hypot(X / rx, y / ry, Z / rz) || 1;
      this.card(
        cx + X * rx * bump * 0.94,
        cy + y * ry * bump * 0.94,
        cz + Z * rz * bump * 0.94,
        X / rx / L,
        y / ry / L + 0.12,
        Z / rz / L,
        s,
        s,
        o.cell,
        k,
        o.sway ?? 0.05,
      );
    }
  }
  strand(x, y, z, len, w, o) {
    const r = this.r,
      a = r() * 6.28;
    const n = 1;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const k = this.k.set(o.c2).lerp(this.k2.set(o.c), r());
      this.card(
        x,
        y - t * len,
        z,
        Math.cos(o.out ?? a),
        0.45,
        Math.sin(o.out ?? a),
        w * 1.3,
        len,
        CELL.willow,
        k,
        0.04 + 0.16 * t,
        [Math.cos(a), 0, Math.sin(a)],
        0,
      );
    }
  }
  build() {
    const geo = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = geo.index;
    g.setAttribute('position', geo.attributes.position);
    g.setAttribute('normal', geo.attributes.normal);
    g.setAttribute('uv', geo.attributes.uv);
    g.setAttribute('aN', new THREE.InstancedBufferAttribute(new Float32Array(this.a), 3));
    g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(this.b), 2));
    const map = leafTex();
    const mesh = new THREE.InstancedMesh(g, leafMaterial(map), this.n);
    mesh.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(this.m), 16);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.c), 3);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.customDepthMaterial = leafDepth(map);
    this.m = this.c = this.a = this.b = null;
    return mesh;
  }
}
const CELLUV = 'vUv2=(uv+vec2(mod(aB.x,4.),1.-floor(aB.x*.25)))*vec2(.25,.5);';

const LPROJ = `vec4 mvPosition=instanceMatrix*vec4(transformed,1.); { vec3 w=windAt(mvPosition.xyz,uTime); mvPosition.xyz+=w*aB.y*1.1+.012*sin(uTime*5.+mvPosition.xyz*9.)*step(.01,aB.y); } vWP=mvPosition.xyz; mvPosition=modelViewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;`;
function leafMaterial(map) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide, alphaTest: 0.4 });
  m.alphaToCoverage = true;
  m.onBeforeCompile = s => {
    for (const k of ['uTime', 'uSunDir', 'uSunCol', 'uGlow', 'uLamp', 'uData', 'uShadeTint', 'uMist'])
      s.uniforms[k] = U[k];
    s.uniforms.uTex = { value: map };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec3 aN; attribute vec2 aB; uniform float uTime; varying vec2 vUv2; varying vec3 vWP,vWN; varying float vCell; ${WIND}`,
      )
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=aN; vWN=aN; vCell=aB.x;')
      .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=normalMatrix*objectNormal;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${CELLUV}`)
      .replace('#include <project_vertex>', LPROJ)
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition=vec4(vWP,1.);')
      .replace('#include <shadowmap_vertex>', '#include <shadowmap_vertex>');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform sampler2D uTex,uData; uniform vec3 uSunDir,uSunCol,uLamp,uMist; uniform float uGlow; varying vec2 vUv2; varying vec3 vWP,vWN; varying float vCell; ${DOM_GLSL}`,
      )
      .replace(
        '#include <map_fragment>',
        'vec4 tx=texture2D(uTex,vUv2); float al=tx.a; vec3 tc=tx.rgb/max(al,.02); diffuseColor.rgb*=tc*tc; diffuseColor.a=clamp((al-.4)/max(fwidth(al),.0001)+.5,0.,1.);',
      )
      .replace('#include <alphatest_fragment>', 'if(diffuseColor.a<.35) discard;')
      .replace(
        '#include <normal_fragment_begin>',
        'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal; float faceDirection=1.;',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `{ vec3 vd=normalize(cameraPosition-vWP); float back=pow(max(dot(-vd,uSunDir)*.5+.5,0.),2.); float wrap=.5-.5*dot(normalize(vWN),uSunDir); totalEmissiveRadiance+=diffuseColor.rgb*uSunCol*(.045+.10*back+.05*wrap); vec2 g=(vWP.xz-DOM.xy)/DOM.zw; float gl=texture2D(uData,clamp(g,0.,1.)).a; totalEmissiveRadiance+=diffuseColor.rgb*uLamp*uGlow*gl*.9; }`,
      )
      .replace(
        '#include <fog_fragment>',
        '#include <fog_fragment>\n{ float mh=smoothstep(-1.6,-9.,vWP.y); gl_FragColor.rgb=mix(gl_FragColor.rgb,uMist,mh*.8); }',
      )
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a=diffuseColor.a;');
  };
  return m;
}
function leafDepth(map) {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uTime = U.uTime;
    s.uniforms.uTex = { value: map };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec2 aB; uniform float uTime; varying vec2 vUv2; varying vec3 vWP; ${WIND}`,
      )
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${CELLUV}`)
      .replace('#include <project_vertex>', LPROJ);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uTex; varying vec2 vUv2;')
      .replace('#include <alphatest_fragment>', 'if(texture2D(uTex,vUv2).a<.4) discard;');
  };
  return m;
}

export function createGrass(quality, H, edgeDist, grassAt, blocked) {
  const N = [4000, 7000, 9600, 26000][quality],
    r = rng(77),
    P = [],
    A = [];
  const inWalk = (x, z) => x > -9.4 && x < 9.4 && z > -5.1 && z < 5.4;
  let tries = 0;
  while (P.length / 3 < N && tries++ < N * 12) {
    const x = -13.6 + r() * 27.2,
      z = -12.5 + r() * 19;
    if (z < -8.6 && r() < 0.55) continue;
    const g = grassAt(x, z);
    if (r() > g) continue;
    const e = edgeDist(x, z);
    if (e < 0.04) continue;
    const b = blocked(x, z);
    if (b < 0.02) continue;
    const y = H(x, z, e);
    if (y < -0.24) continue;
    const cl = noise3(x * 0.8, 1, z * 0.8),
      walk = inWalk(x, z);
    let h = walk ? 0.06 + 0.04 * r() + 0.05 * Math.max(0, cl) : 0.13 + 0.12 * r() + 0.12 * Math.max(0, cl);
    if (walk && r() < 0.35 && cl < 0.1) continue;
    if (e < 0.5) h *= 1.35;
    if (!walk || b < 0.2) h *= 1 + 0.7 * sstep(0.35, 0.05, b);
    P.push(x, y - 0.01, z);
    A.push(h, r() * 6.283, r(), walk ? 0.85 : 1.25);
  }
  const bl = 4,
    p = [],
    q = [],
    ix = [];
  for (let i = 0; i < bl; i++) {
    const a = (i / bl) * 6.28 + r(),
      d = 0.018 + r() * 0.05,
      cx = Math.cos(a) * d,
      cz = Math.sin(a) * d,
      w = 0.019 + r() * 0.007,
      l = 0.75 + r() * 0.5,
      ln = 0.28 + r() * 0.45,
      px = -Math.sin(a + r()),
      pz = Math.cos(a + r());
    const b = p.length / 3;
    for (const [t, k] of [
      [0, 1],
      [0.5, 0.85],
    ])
      for (const s of [-1, 1]) {
        p.push(
          cx + px * w * s * k + Math.cos(a) * ln * t * t * 0.12,
          t * l,
          cz + pz * w * s * k + Math.sin(a) * ln * t * t * 0.12,
        );
        q.push(t);
      }
    p.push(cx + Math.cos(a) * ln * 0.13, l, cz + Math.sin(a) * ln * 0.13);
    q.push(1);
    ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      p.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  g.setAttribute('aT', new THREE.Float32BufferAttribute(q, 1));
  g.setIndex(ix);
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(P), 3));
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4));
  g.instanceCount = P.length / 3;
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    for (const k of ['uTime', 'uWalk', 'uGround', 'uData', 'uLamp', 'uGlow', 'uSunCol', 'uSunDir'])
      s.uniforms[k] = U[k];
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec3 aP; attribute vec4 aA; attribute float aT; uniform float uTime; uniform vec3 uWalk[10]; uniform sampler2D uGround,uData; varying vec3 vC,vWP; varying float vT,vGl; ${WIND} ${DOM_GLSL}`,
      )
      .replace(
        '#include <begin_vertex>',
        `float ca=cos(aA.y),sa=sin(aA.y); vec3 transformed=vec3(position.x*ca-position.z*sa,position.y*aA.x,position.x*sa+position.z*ca)*vec3(aA.w,1.,aA.w)+aP; { vec3 w=windAt(aP,uTime); transformed.xz+=w.xz*aT*aT*aA.x*.55; transformed.xz+=(aA.z-.5)*aT*aA.x*.5; for(int i=0;i<10;i++){ vec2 d=aP.xz-uWalk[i].xy; float l=length(d)+1e-3,k=smoothstep(uWalk[i].z,uWalk[i].z*.25,l)*step(.01,uWalk[i].z)*aT; transformed.xz+=d/l*k*min(aA.x,.16)*.9; transformed.y-=k*aA.x*.55; } }
      vec2 gu=(aP.xz-DOM.xy)/DOM.zw; vec3 gc=texture2D(uGround,gu).rgb; gc*=gc; vC=gc*mix(.82,1.,aT)+aT*aT*vec3(.075,.085,.012)*(.5+aA.z); vT=aT; vGl=texture2D(uData,gu).a; vWP=transformed;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vC,vWP; varying float vT,vGl; uniform vec3 uLamp,uSunCol,uSunDir; uniform float uGlow;',
      )
      .replace('#include <color_fragment>', 'diffuseColor.rgb=vC;')
      .replace(
        '#include <normal_fragment_begin>',
        'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal; float faceDirection=1.;',
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance+=mix(diffuseColor.rgb,vec3(1.35,1.,.8)*dot(diffuseColor.rgb,vec3(.3,.6,.1)),.55)*uLamp*vGl*uGlow*.72+diffuseColor.rgb*uSunCol*vT*.05;',
      );
  };
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}
const FC = ['#ffffff', '#ffd3e0', '#ffe27a', '#cfc2ff', '#ff9fb8', '#ffffff'].map(c => new THREE.Color(c));
export function createFlowers(quality, H, edgeDist, grassAt, blocked) {
  const N = [220, 400, 600, 1100][quality],
    r = rng(41),
    M = [],
    C = [];
  const o = new THREE.Object3D();
  const V = [];
  for (let i = 0; i < 90; i++) {
    r(); // a spare draw: taking it out would reshuffle everything after it
    V.push([-13 + r() * 26, -10 + r() * 16.3, (r() * 6) | 0, 0.25 + r() * 0.6]);
  }
  let t = 0;
  while (C.length / 3 < N && t++ < N * 30) {
    const p = V[(r() * V.length) | 0],
      a = r() * 6.28,
      d = Math.sqrt(r()) * p[3],
      x = p[0] + Math.cos(a) * d,
      z = p[1] + Math.sin(a) * d;
    if (grassAt(x, z) < 0.6) continue;
    const walk = x > -9 && x < 9 && z > -5 && z < 5.3;
    if (walk && r() < 0.55) continue;
    const e = edgeDist(x, z);
    if (e < 0.1 || blocked(x, z) < 0.05) continue;
    const y = H(x, z, e);
    if (y < -0.1) continue;
    o.position.set(x, y + (walk ? 0.035 : 0.09) + r() * 0.04, z);
    o.rotation.set((r() - 0.2) * 0.7, r() * 6, (r() - 0.5) * 0.6);
    const s = (walk ? 0.062 : 0.085) * (0.8 + r() * 0.5);
    o.scale.setScalar(s);
    o.updateMatrix();
    M.push(...o.matrix.elements);
    const c = FC[p[2]];
    C.push(c.r, c.g, c.b);
  }
  const p = [0, 0.12, 0],
    c = [1, 0.72, 0.2],
    ix = [];
  const seg = 10;
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * 6.283,
      k = 0.62 + 0.38 * Math.abs(Math.cos(a * 2.5));
    p.push(Math.cos(a) * 0.34, 0.1, Math.sin(a) * 0.34, Math.cos(a) * k, 0.2 * k, Math.sin(a) * k);
    c.push(1, 0.85, 0.55, 1, 1, 1);
    const b = 1 + i * 2,
      d = 1 + ((i + 1) % seg) * 2;
    ix.push(0, d, b, b, d, b + 1, b + 1, d, d + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide });
  const n = C.length / 3;
  const mesh = new THREE.InstancedMesh(g, m, n);
  mesh.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(M), 16);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(C), 3);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}
