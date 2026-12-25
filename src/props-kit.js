// Shared toolkit for props + items: one painted texture atlas, one "storybook" material, one geometry builder.
// Everything a prop is made of ends up in a single merged geometry using a single material (= 1 draw call).
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const rng = seed => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const TAU = Math.PI * 2;
const smooth = (a, b, x) => {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
export { smooth };

// ---------------------------------------------------------------- atlas (4x4 cells)
export const CELL = {
  plain: 0,
  wood: 1,
  stone: 2,
  straw: 3,
  cush0: 4,
  cush1: 5,
  cush2: 6,
  cush3: 7,
  mat: 8,
  doily: 9,
  towel: 10,
  linen: 11,
  leaf: 12,
  fizz: 13,
  rings: 14,
  gingham: 15,
};
const PAD = 0.04;
function drawAtlas(N) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = N * 4;
  const g = cv.getContext('2d');
  const R = rng(7);
  const cell = (i, fn) => {
    g.save();
    g.translate((i % 4) * N, Math.floor(i / 4) * N);
    g.beginPath();
    g.rect(0, 0, N, N);
    g.clip();
    g.scale(N / 512, N / 512);
    fn();
    g.restore();
  };
  const fill = c => {
    g.fillStyle = c;
    g.fillRect(0, 0, 512, 512);
  };
  const disc = (x, y, r, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  };
  const mottle = (n, a, r0 = 20, r1 = 90) => {
    for (let i = 0; i < n; i++) {
      const x = R() * 512,
        y = R() * 512,
        r = r0 + R() * (r1 - r0);
      const d = R() < 0.5;
      const q = g.createRadialGradient(x, y, 0, x, y, r);
      const c = d ? '150,110,120' : '255,255,255';
      q.addColorStop(0, `rgba(${c},${a})`);
      q.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = q;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  };
  const threads = (a, step = 4) => {
    g.lineWidth = 1.4;
    for (let i = 0; i < 512; i += step) {
      g.strokeStyle = `rgba(90,50,70,${a * (0.5 + R())})`;
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(512, i);
      g.stroke();
      g.strokeStyle = `rgba(255,255,255,${a * (0.5 + R())})`;
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 512);
      g.stroke();
    }
  };
  const petalFlower = (x, y, r, n, c, cc) => {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU;
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.45, r * 0.33, a, 0, TAU);
      g.fill();
    }
    disc(x, y, r * 0.3, cc);
  };

  cell(0, () => {
    fill('#fbf8f5');
    mottle(60, 0.1);
  });
  cell(1, () => {
    fill('#f4e6da'); // grain runs along u
    for (let i = 0; i < 90; i++) {
      const y = R() * 512,
        w = 1 + R() * 5;
      g.strokeStyle = R() < 0.6 ? `rgba(120,58,30,${0.1 + R() * 0.22})` : `rgba(255,250,235,${0.2 + R() * 0.3})`;
      g.lineWidth = w;
      const p = R() * 9,
        am = 3 + R() * 10;
      g.beginPath();
      for (let x = 0; x <= 512; x += 16)
        g.lineTo(x, y + Math.sin(x * 0.012 + p) * am + Math.sin(x * 0.031 + p * 2) * am * 0.3);
      g.stroke();
    }
    for (const [x, y] of [
      [130, 150],
      [380, 350],
    ])
      for (let r = 26; r > 2; r -= 6) {
        g.strokeStyle = 'rgba(110,50,26,.4)';
        g.lineWidth = 2.5;
        g.beginPath();
        g.ellipse(x, y, r * 1.8, r, 0, 0, TAU);
        g.stroke();
      }
  });
  cell(2, () => {
    fill('#f3eee9');
    mottle(120, 0.16, 10, 60);
    for (let i = 0; i < 700; i++)
      disc(
        R() * 512,
        R() * 512,
        1 + R() * 3.4,
        R() < 0.55 ? `rgba(120,95,110,${0.12 + R() * 0.25})` : `rgba(255,255,255,${0.4 + R() * 0.4})`,
      );
  });
  const weave = (s, c0, c1, c2) => {
    for (let y = 0; y < 512 / s; y++)
      for (let x = 0; x < 512 / s; x++) {
        const h = ((x >> 1) + y) % 2;
        g.fillStyle = [c0, c1][h];
        g.fillRect(x * s, y * s, s, s);
        const q = g.createLinearGradient(0, y * s, 0, y * s + s);
        q.addColorStop(0, 'rgba(255,255,240,.35)');
        q.addColorStop(0.5, 'rgba(255,255,240,0)');
        q.addColorStop(1, 'rgba(120,70,20,.38)');
        g.fillStyle = q;
        g.fillRect(x * s, y * s, s, s);
        if (R() < 0.16) {
          g.fillStyle = c2;
          g.fillRect(x * s, y * s, s, s);
        }
        if (x % 2 === (y % 2 ? 1 : 0)) {
          g.fillStyle = 'rgba(120,70,20,.22)';
          g.fillRect(x * s, y * s, 2, s);
        }
      }
  };
  cell(3, () => weave(32, '#f7e3ae', '#efd292', 'rgba(214,160,84,.35)'));
  cell(4, () => {
    fill('#fff3e2');
    const s = 512 / 8;
    for (let i = 0; i < 8; i += 1) {
      if (i % 2 === 0) {
        g.fillStyle = 'rgba(255,104,86,.62)';
        g.fillRect(i * s, 0, s, 512);
        g.fillRect(0, i * s, 512, s);
      }
    }
    threads(0.12);
  });
  cell(5, () => {
    fill('#36b3b0');
    for (let y = -1; y < 9; y++)
      for (let x = -1; x < 9; x++) disc((x + (y % 2 ? 0.5 : 0)) * 64 + 16, y * 60 + 16, 17, '#fff4dc');
    threads(0.1);
  });
  cell(6, () => {
    fill('#ffc646');
    const r = 48;
    for (let y = 13; y > -2; y--)
      for (let x = -1; x < 7; x++) {
        const Y = y * r * 0.8 + 40 - 0;
        void Y;
      }
    for (let y = -1; y < 14; y++)
      for (let x = -1; x < 7; x++) {
        const X = x * r * 2 + (y % 2 ? r : 0),
          Y = y * r * 0.86 + r;
        disc(X, Y, r, '#ffc646');
        g.lineWidth = 7;
        g.strokeStyle = '#fff3d0';
        for (const k of [0.92, 0.6]) {
          g.beginPath();
          g.arc(X, Y, r * k, 0, TAU);
          g.stroke();
        }
        disc(X, Y, r * 0.26, '#ff9444');
      }
    threads(0.1);
  });
  cell(7, () => {
    fill('#9a80e4');
    for (let y = -1; y < 6; y++)
      for (let x = -1; x < 6; x++)
        petalFlower((x + (y % 2 ? 0.5 : 0)) * 104 + 30, y * 98 + 34, 36, 6, '#ffe3ef', '#ffc845');
    threads(0.1);
  });
  cell(8, () => {
    weave(20, '#f9e4ab', '#f1d38e', 'rgba(220,165,90,.35)');
    const cx = 256,
      cy = 256;
    g.globalAlpha = 0.94;
    g.save();
    g.translate(cx, cy);
    g.scale(0.78, 1); // counter the mat's aspect
    for (let k = 0; k < 12; k++) {
      g.save();
      g.rotate((k / 12) * TAU);
      g.fillStyle = k % 2 ? '#ff9a5a' : '#ff7a6b';
      g.beginPath();
      const L = k % 2 ? 158 : 182;
      g.moveTo(-23, 108);
      g.quadraticCurveTo(-20, L - 16, 0, L);
      g.quadraticCurveTo(20, L - 16, 23, 108);
      g.closePath();
      g.fill();
      g.restore();
    }
    disc(0, 0, 94, '#ffb43c');
    g.lineWidth = 9;
    g.strokeStyle = '#fff0c4';
    g.beginPath();
    g.arc(0, 0, 76, 0, TAU);
    g.stroke();
    g.strokeStyle = '#c2571f';
    g.lineCap = 'round';
    g.lineWidth = 9;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(s * 30, -4, 13, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
    }
    g.beginPath();
    g.arc(0, 14, 17, 0.2 * Math.PI, 0.8 * Math.PI);
    g.stroke();
    g.globalAlpha = 0.5;
    disc(-50, 18, 12, '#ff7a6b');
    disc(50, 18, 12, '#ff7a6b');
    g.restore();
    g.globalAlpha = 0.28;
    g.fillStyle = '#a8661f';
    for (let y = 0; y < 26; y++) g.fillRect(0, y * 20 + 17, 512, 2.5);
    g.globalAlpha = 1;
  });
  cell(9, () => {
    fill('#fffaf0');
    g.save();
    g.translate(256, 256);
    const hole = 'rgba(176,112,70,.75)';
    for (const [r, n, s] of [
      [232, 28, 9],
      [196, 20, 13],
      [150, 20, 8],
      [112, 12, 14],
      [70, 10, 8],
    ])
      for (let k = 0; k < n; k++) {
        g.save();
        g.rotate((k / n) * TAU);
        g.fillStyle = hole;
        g.beginPath();
        g.ellipse(r, 0, s * 1.25, s * 0.72, 0, 0, TAU);
        g.fill();
        g.restore();
      }
    for (const r of [215, 172, 132, 90]) {
      g.strokeStyle = 'rgba(214,170,140,.7)';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.stroke();
    }
    disc(0, 0, 30, '#ffb7cf');
    disc(0, 0, 12, '#fffaf0');
    g.restore();
  });
  cell(10, () => {
    fill('#fffaf0');
    g.fillStyle = '#ff8a7a';
    g.fillRect(0, 338, 512, 86);
    g.fillStyle = '#ff9d8d';
    g.fillRect(0, 318, 512, 13);
    g.fillRect(0, 435, 512, 13);
    g.fillStyle = '#ffb1a4';
    g.fillRect(0, 60, 512, 18);
    for (let i = 0; i < 9000; i++) {
      const x = R() * 512,
        y = R() * 512;
      g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(190,130,120,.07)';
      g.beginPath();
      g.arc(x, y, 1.6 + R() * 2, 0, TAU);
      g.fill();
    }
  });
  cell(11, () => {
    fill('#fbf6f0');
    threads(0.22, 5);
  });
  cell(12, () => {
    fill('#f1f6e4');
    g.strokeStyle = 'rgba(255,255,220,.95)';
    g.lineWidth = 16;
    g.beginPath();
    g.moveTo(256, 0);
    g.lineTo(256, 512);
    g.stroke();
    g.lineWidth = 7;
    for (let k = 0; k < 8; k++)
      for (const s of [-1, 1]) {
        g.strokeStyle = 'rgba(255,255,220,.7)';
        g.beginPath();
        g.moveTo(256, 500 - k * 62);
        g.quadraticCurveTo(256 + s * 120, 470 - k * 62, 256 + s * 240, 380 - k * 62);
        g.stroke();
        g.strokeStyle = 'rgba(60,110,60,.16)';
        g.beginPath();
        g.moveTo(256, 512 - k * 62);
        g.quadraticCurveTo(256 + s * 120, 482 - k * 62, 256 + s * 240, 392 - k * 62);
        g.stroke();
      }
  });
  cell(13, () => {
    fill('#f8f4f2');
    mottle(60, 0.1, 10, 40);
    for (let i = 0; i < 330; i++)
      disc(R() * 512, R() * 512, 2 + R() * 6, R() < 0.6 ? 'rgba(255,255,255,.95)' : 'rgba(120,60,130,.28)');
  });
  cell(14, () => {
    fill('#ffeccb');
    for (let r = 250; r > 6; r -= 15 + R() * 9) {
      g.strokeStyle = `rgba(178,104,54,${0.35 + R() * 0.3})`;
      g.lineWidth = 3 + R() * 4;
      g.beginPath();
      for (let a = 0; a <= 64; a++) {
        const t = (a / 64) * TAU,
          q = r * (1 + 0.03 * Math.sin(t * 3 + 1) + 0.018 * Math.sin(t * 7));
        g.lineTo(256 + Math.cos(t) * q, 256 + Math.sin(t) * q);
      }
      g.stroke();
    }
    g.strokeStyle = 'rgba(150,84,44,.55)';
    g.lineWidth = 5;
    for (const a of [0.4, 2.2, 4.4]) {
      g.beginPath();
      g.moveTo(256 + Math.cos(a) * 60, 256 + Math.sin(a) * 60);
      g.lineTo(256 + Math.cos(a + 0.05) * 235, 256 + Math.sin(a + 0.05) * 235);
      g.stroke();
    }
  });
  cell(15, () => {
    fill('#fff9f0');
    const s = 512 / 10;
    for (let i = 0; i < 10; i += 2) {
      g.fillStyle = 'rgba(79,190,190,.5)';
      g.fillRect(i * s, 0, s, 512);
      g.fillRect(0, i * s, 512, s);
    }
    threads(0.12);
  });
  return cv;
}

// ---------------------------------------------------------------- material
let kit = null;
export function getKit(quality = 2) {
  if (kit) return kit;
  const cv = drawAtlas(quality > 1 ? 512 : 256);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = quality > 1 ? 8 : 4;
  const uTime = { value: 0 };
  kit = {
    map,
    uTime,
    mat: storyMaterial(map, uTime, quality, false),
    cloth: storyMaterial(map, uTime, quality, true),
    depth: null,
    clothDepth: null,
  };
  kit.clothDepth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  inject(kit.clothDepth, uTime, true, true);
  return kit;
}
const VHEAD =
  cloth => `uniform float uTime; attribute vec4 aP; ${cloth ? 'attribute float iDamp; varying float vDamp,vHem;' : ''} varying vec3 vP;
#ifdef CLOTH
 vec3 clothWarp(vec3 p, float ph, float damp){ float h=-p.y; // 0 at the line .. 1 at the hem
   float a=mix(1.,.38,damp);
   p.x*=1.-damp*.16*smoothstep(0.,.9,h)-.03*sin(h*3.1);
   float f=sin(p.x*13.+ph*3.)*(.028+.03*damp)*smoothstep(0.,.35,h);
   float w=sin(uTime*1.7+ph+p.x*2.6-h*2.8)*.10*a + sin(uTime*2.9+ph*1.7+p.x*5.-h*5.2)*.035*a;
   p.z+=f+(w+.16*a+.05*sin(uTime*.6+ph))*h*h*1.15+.05*h;
   p.x+=sin(uTime*1.1+ph)*.035*h*a;
   p.y*=1.+damp*.07; p.y+=.035*h*sin(p.x*3.+uTime*1.7+ph)*a; return p; }
#endif
`;
function inject(m, uTime, cloth, depth) {
  if (cloth) m.defines = { ...(m.defines || {}), CLOTH: 1 };
  m.onBeforeCompile = s => {
    s.uniforms.uTime = uTime;
    s.vertexShader = VHEAD(cloth) + s.vertexShader;
    if (!depth)
      s.vertexShader = s.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
#ifdef CLOTH
 { float ph=instanceMatrix[3].x*2.3; float e=.02; vec3 c=clothWarp(position,ph,iDamp); vec3 dx=clothWarp(position+vec3(e,0.,0.),ph,iDamp)-c; vec3 dy=clothWarp(position+vec3(0.,e,0.),ph,iDamp)-c; vec3 n=normalize(cross(dx,dy)); objectNormal=normalize(n*sign(normal.z+.0001)*max(abs(normal.z),.2)+vec3(normal.x,normal.y,0.)); vDamp=iDamp; vHem=-position.y; }
#endif`,
      );
    s.vertexShader = s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
 vP=aP.yzw;
#ifdef CLOTH
 transformed=clothWarp(transformed,instanceMatrix[3].x*2.3,iDamp);
#else
 if(aP.x>0.){ vec3 wp=(modelMatrix*vec4(position,1.)).xyz; float g=.6+.4*sin(uTime*.45+wp.x*.35);
  transformed.x+=aP.x*g*(sin(uTime*1.5+wp.x*1.3+wp.z*.7)+.4*sin(uTime*3.7+wp.x*5.+wp.z*4.)); transformed.z+=aP.x*g*.5*sin(uTime*1.9+wp.x*2.+wp.z*2.3); }
#endif`,
    );
    if (depth) return;
    s.fragmentShader =
      'varying vec3 vP;\n' +
      (cloth ? 'varying float vDamp,vHem;\n' : '') +
      s.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          cloth ? 'float roughnessFactor=mix(vP.x,.42,vDamp);' : 'float roughnessFactor=vP.x;',
        )
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>' +
            (cloth ? '\n diffuseColor.rgb*=mix(vec3(1.),vec3(.24,.50,.92)*(1.08-.35*vHem),vDamp);' : ''),
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vP.y;',
        )
        .replace(
          '#include <opaque_fragment>',
          ' { float rim=pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),2.4); outgoingLight*=1.+vP.z*rim; float L=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)), hi=.93+vP.y*1.5, k=.74; if(L>k) outgoingLight*=(k+(hi-k)*(1.-exp(-(L-k)/(hi-k))))/L; if(any(isnan(outgoingLight))||any(isinf(outgoingLight))) outgoingLight=diffuseColor.rgb*.5; }\n#include <opaque_fragment>',
        );
  };
  m.customProgramCacheKey = () => 'story' + (cloth ? 'C' : '') + (depth ? 'D' : '');
}
function storyMaterial(map, uTime, quality, cloth) {
  const m = new THREE.MeshStandardMaterial({
    map,
    vertexColors: true,
    roughness: 1,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  if (quality > 0) {
    m.bumpMap = map;
    m.bumpScale = 0.014;
  }
  inject(m, uTime, cloth, false);
  return m;
}

// ---------------------------------------------------------------- matrices
const _e = new THREE.Euler(),
  _q = new THREE.Quaternion(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3();
// M(x,y,z, rx,ry,rz, s | [sx,sy,sz])   rotation order YXZ: yaw, then pitch, then roll
export function M(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
  _e.set(rx, ry, rz, 'YXZ');
  _q.setFromEuler(_e);
  _p.set(x, y, z);
  Array.isArray(s) ? _s.set(...s) : _s.setScalar(s);
  return new THREE.Matrix4().compose(_p, _q, _s);
}
export const mul = (a, b) => new THREE.Matrix4().multiplyMatrices(a, b);

// ---------------------------------------------------------------- builder
const C0 = new THREE.Color(),
  C1 = new THREE.Color(),
  V = new THREE.Vector3();
const hash3 = (x, y, z) => {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
};
export class Builder {
  constructor() {
    this.parts = [];
    this.base = null;
  }
  /* add(geo, color, opts)
     color: css | [bottom, top] gradient along local y | fn(x,y,z,u,v,outColor) in local space
     opts: m Matrix4 (or array of Matrix4), cell, uv:'xz' | 'long' (planar), rough, sway number|fn(x,y,z world), emis, fuzz, vary, nUp */
  add(
    geo,
    color,
    { m = null, cell = 0, uv = null, rough = 0.82, sway = 0, emis = 0, fuzz = 0.35, vary = 0.05, nUp = 0 } = {},
  ) {
    if (Array.isArray(m)) {
      for (const k of m) this.add(geo, color, { m: k, cell, uv, rough, sway, emis, fuzz, vary, nUp });
      return this;
    }
    let g = geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.morphAttributes = {};
    if (!g.index) g = mergeVertices(g, 1e-5);
    const P = g.attributes.position,
      N = g.attributes.normal,
      n = P.count;
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    const U = g.attributes.uv;
    g.computeBoundingBox();
    const bb = g.boundingBox,
      sz = bb.getSize(new THREE.Vector3());
    const ax = uv === 'long' ? (sz.x >= sz.y && sz.x >= sz.z ? 'x' : sz.y >= sz.z ? 'y' : 'z') : null;
    const off = (this.parts.length * 0.37) % 1;
    const col = new Float32Array(n * 3),
      aP = new Float32Array(n * 4);
    const cx = (cell % 4) / 4,
      cy = 1 - (Math.floor(cell / 4) + 1) / 4;
    const isF = typeof color === 'function',
      isG = Array.isArray(color);
    if (isG) {
      C0.set(color[0]);
      C1.set(color[1]);
    } else if (!isF) C0.set(color);
    const c = new THREE.Color();
    const full = m ? (this.base ? mul(this.base, m) : m) : this.base;
    for (let i = 0; i < n; i++) {
      const x = P.getX(i),
        y = P.getY(i),
        z = P.getZ(i);
      let u = U.getX(i),
        v = U.getY(i);
      if (uv === 'xz') {
        u = (x - bb.min.x) / sz.x;
        v = 1 - (z - bb.min.z) / sz.z;
      } else if (uv === 'swap') {
        const t = u;
        u = v * 0.8 + 0.1;
        v = Math.abs(((t * 3) % 1) * 2 - 1);
      } else if (ax) {
        const a = ax === 'x' ? x - bb.min.x : ax === 'y' ? y - bb.min.y : z - bb.min.z;
        u = Math.min(1, (a / 1.2) * 0.8 + off * 0.2);
        const w = ax === 'x' ? y + z : ax === 'y' ? x + z : x + y;
        v = (((w * 1.3 + off) % 1) + 1) % 1;
        v = Math.abs(v * 2 - 1);
      }
      if (isF) color(x, y, z, u, v, c);
      else if (isG) c.copy(C0).lerp(C1, smooth(0, 1, (y - bb.min.y) / (sz.y || 1)));
      else c.copy(C0);
      const h = 1 + (hash3(Math.round(x * 40), Math.round(y * 40), Math.round(z * 40)) - 0.5) * 2 * vary;
      col[i * 3] = c.r * h;
      col[i * 3 + 1] = c.g * h;
      col[i * 3 + 2] = c.b * h;
      U.setXY(
        i,
        cx + (PAD + Math.min(1, Math.max(0, u)) * (1 - 2 * PAD)) / 4,
        cy + (PAD + Math.min(1, Math.max(0, v)) * (1 - 2 * PAD)) / 4,
      );
    }
    if (full) {
      g.applyMatrix4(full);
      if (full.determinant() < 0) {
        const ix = g.index.array;
        for (let i = 0; i < ix.length; i += 3) {
          const t = ix[i];
          ix[i] = ix[i + 1];
          ix[i + 1] = t;
        }
      }
    }
    for (let i = 0; i < n; i++) {
      if (Math.abs(N.getX(i)) + Math.abs(N.getY(i)) + Math.abs(N.getZ(i)) < 1e-4 || N.getX(i) !== N.getX(i))
        N.setXYZ(i, 0, 1, 0);
      V.fromBufferAttribute(P, i);
      aP[i * 4] = typeof sway === 'function' ? sway(V.x, V.y, V.z) : sway;
      aP[i * 4 + 1] = rough;
      aP[i * 4 + 2] = emis;
      aP[i * 4 + 3] = fuzz;
      if (nUp) {
        V.fromBufferAttribute(N, i);
        if (V.y < 0) V.negate();
        V.y += nUp * 2;
        V.normalize();
        N.setXYZ(i, V.x, V.y, V.z);
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aP', new THREE.BufferAttribute(aP, 4));
    this.parts.push(g);
    return this;
  }
  at(m, fn) {
    const b = this.base;
    this.base = b ? mul(b, m) : m;
    fn(this);
    this.base = b;
    return this;
  }
  build() {
    if (!this.parts.length) return new THREE.BufferGeometry(); // a day off has no stations to build
    const g = mergeGeometries(this.parts, false);
    for (const p of this.parts) p.dispose();
    this.parts = [];
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

// ---------------------------------------------------------------- shape helpers
export const rbox = (x, y, z, r = 0.03, s = 2) =>
  new RoundedBoxGeometry(x, y, z, s, Math.min(r, x / 2 - 1e-4, y / 2 - 1e-4, z / 2 - 1e-4));
export const ball = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
// lathe from [r,y] points, smoothed by a spline
export function lathe(pts, seg = 24, sm = 3) {
  const v = pts.map(p => new THREE.Vector2(p[0], p[1]));
  let o = v;
  if (sm > 1) {
    const c = new THREE.SplineCurve(v);
    o = c.getPoints((v.length - 1) * sm);
    for (const p of o) p.x = Math.max(0, p.x);
  }
  return new THREE.LatheGeometry(o, seg);
}
export function tube(pts, r = 0.02, seg = 12, rad = 6, closed = false, taper = null) {
  const c = new THREE.CatmullRomCurve3(
    pts.map(p => (Array.isArray(p) ? new THREE.Vector3(...p) : p)),
    closed,
  );
  const g = new THREE.TubeGeometry(c, seg, r, rad, closed);
  if (taper !== null) {
    const P = g.attributes.position;
    for (let i = 0; i <= seg; i++) {
      const o = c.getPointAt(Math.min(1, i / seg)),
        k = 1 + ((taper - 1) * i) / seg;
      for (let j = 0; j <= rad; j++) {
        const q = i * (rad + 1) + j;
        P.setXYZ(q, o.x + (P.getX(q) - o.x) * k, o.y + (P.getY(q) - o.y) * k, o.z + (P.getZ(q) - o.z) * k);
      }
    }
  }
  return g;
}
// deform geometry in place, recompute normals
export function warp(g, fn) {
  const P = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    fn(v);
    P.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
// smooth lumpy sphere (seam-safe: displaced by position)
export function blob(r, amp = 0.1, f = 3, seed = 0, w = 16, h = 12) {
  const g = ball(r, w, h);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  const m = mergeVertices(g, 1e-4);
  return warp(m, v => {
    const n = v.clone().normalize();
    v.addScaledVector(
      n,
      r *
        amp *
        (Math.sin(n.x * f + seed) * Math.cos(n.y * f * 1.1 + seed * 2) + 0.6 * Math.sin(n.z * f * 1.3 + seed * 3)),
    );
  });
}
// petal / leaf lying along +z from the origin, top face up. tip: bigger = rounder end. notch: heart-shaped end
export function petal(
  L,
  W,
  {
    rise = 0,
    curl = 0,
    cup = 0.3,
    tip = 4,
    base = 0.55,
    nu = 4,
    nv = 5,
    ruffle = 0,
    serr = 0,
    notch = 0,
    fold = 0,
  } = {},
) {
  const g = new THREE.BufferGeometry(),
    p = [],
    uv = [],
    ix = [];
  let y = 0,
    z = 0;
  let mx = 0;
  const wf = v => Math.pow(v, base) * Math.sqrt(Math.max(0, 1 - Math.pow(v, tip)));
  for (let v = 0; v <= 1; v += 0.05) mx = Math.max(mx, wf(v));
  for (let j = 0; j <= nv; j++) {
    const t = j / nv,
      v = 1 - Math.pow(1 - t, 1.25);
    const a = rise + curl * t;
    if (j) {
      const d = L * (v - (1 - Math.pow(1 - (j - 1) / nv, 1.25)));
      y += Math.sin(a) * d;
      z += Math.cos(a) * d;
    }
    let w =
      W *
      0.5 *
      Math.max(j === nv ? (tip >= 6 ? (nv >= 5 ? 0.34 : 0.48) : (0.2 * tip) / 6) : 0, wf(Math.min(v, 0.985)) / mx);
    if (serr && j > 0 && j < nv) w *= j % 2 ? 1 + serr : 1 - serr;
    for (let i = 0; i <= nu; i++) {
      const u = (i / nu) * 2 - 1,
        up = cup * u * u * w + fold * Math.abs(u) * w + (ruffle ? ruffle * L * t * Math.sin(u * 5 + j) : 0);
      const nz = notch * (1 - Math.abs(u)) * L * t * t * t;
      p.push(u * w, y + Math.cos(a) * up - Math.sin(a) * nz, z - Math.sin(a) * up - Math.cos(a) * nz);
      uv.push(i / nu, t);
    }
  }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i,
        b = a + 1,
        c = a + nu + 1,
        d = c + 1;
      ix.push(a, c, b, b, c, d);
    }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
// gradient along the petal's length (uses v)
export const along = (a, b, k = 1) => {
  const A = new THREE.Color(a),
    B = new THREE.Color(b);
  return (x, y, z, u, v, o) => o.copy(A).lerp(B, Math.pow(v, k));
};
export function bow(b, m, s, color, deep, o = {}) {
  b.at(m, b => {
    const loop = blob(1, 0.0, 1, 0, 10, 8);
    const opt = { rough: 0.55, fuzz: 0.5, ...o };
    for (const k of [-1, 1]) {
      b.add(loop, [deep, color], {
        m: M(k * s * 0.52, s * 0.07, 0, 0, 0, k * 0.35, [s * 0.46, s * 0.3, s * 0.2]),
        ...opt,
      });
      b.add(petal(s * 0.95, s * 0.36, { tip: 14, base: 0.2, cup: 0.2, nu: 2, nv: 3, curl: -0.3 }), color, {
        m: M(0, 0, s * 0.05, 1.2, k * 0.55, 0),
        ...opt,
      });
    }
    b.add(loop, deep, { m: M(0, s * 0.06, s * 0.06, 0, 0, 0, [s * 0.17, s * 0.2, s * 0.2]), ...opt });
  });
}
