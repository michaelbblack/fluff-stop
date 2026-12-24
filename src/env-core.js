// Shared helpers for the environment: noise, geometry bag (merges everything into a few draw calls), shared uniforms, painted "solid" material.
import * as THREE from 'three';
import { LEVEL } from './level.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const col = h => new THREE.Color(h);
export function rng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const h3 = (x, y, z) => {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
export function noise3(x, y, z) {
  const X = Math.floor(x),
    Y = Math.floor(y),
    Z = Math.floor(z);
  let u = x - X,
    v = y - Y,
    w = z - Z;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  w = w * w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t;
  return (
    l(
      l(l(h3(X, Y, Z), h3(X + 1, Y, Z), u), l(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), v),
      l(l(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), l(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), v),
      w,
    ) *
      2 -
    1
  );
}
export const fbm = (x, y, z, o = 4) => {
  let s = 0,
    a = 0.5;
  for (let i = 0; i < o; i++) {
    s += a * noise3(x, y, z);
    x *= 2.03;
    y *= 2.03;
    z *= 2.03;
    a *= 0.5;
  }
  return s;
};

// Tileable noise texture. R fbm, G worley F1, B voronoi edge (F2-F1), A fine fbm
let noiseTex;
export function getNoiseTex() {
  if (noiseTex) return noiseTex;
  const N = 256,
    d = new Uint8Array(N * N * 4),
    r = rng(7);
  const lat = n => {
    const a = new Float32Array(n * n);
    for (let i = 0; i < a.length; i++) a[i] = r();
    return a;
  };
  const oct = (base, n) => {
    const L = [];
    for (let i = 0; i < n; i++) L.push([base << i, lat(base << i)]);
    return L;
  };
  const A = oct(4, 5),
    B = oct(16, 4);
  const val = (L, x, y) => {
    let s = 0,
      a = 0.5,
      t = 0;
    for (const [n, g] of L) {
      const fx = x * n,
        fy = y * n,
        X = Math.floor(fx),
        Y = Math.floor(fy);
      let u = fx - X,
        v = fy - Y;
      u = u * u * (3 - 2 * u);
      v = v * v * (3 - 2 * v);
      const X1 = (X + 1) % n,
        Y1 = (Y + 1) % n;
      s +=
        a *
        ((g[Y * n + X] * (1 - u) + g[Y * n + X1] * u) * (1 - v) + (g[Y1 * n + X] * (1 - u) + g[Y1 * n + X1] * u) * v);
      t += a;
      a *= 0.5;
    }
    return s / t;
  };
  const wor = n => {
    const p = [];
    for (let i = 0; i < n * n; i++) p.push([r() * 0.9 + 0.05, r() * 0.9 + 0.05]);
    return (x, y) => {
      const fx = x * n,
        fy = y * n,
        X = Math.floor(fx),
        Y = Math.floor(fy);
      let a = 9,
        b = 9;
      for (let j = -1; j < 2; j++)
        for (let i = -1; i < 2; i++) {
          const q = p[((Y + j + n) % n) * n + ((X + i + n) % n)],
            dx = X + i + q[0] - fx,
            dy = Y + j + q[1] - fy,
            e = dx * dx + dy * dy;
          if (e < a) {
            b = a;
            a = e;
          } else if (e < b) b = e;
        }
      return [Math.sqrt(a), Math.sqrt(b)];
    };
  };
  const W = wor(6),
    V = wor(7);
  const cl = v => clamp(v) * 255;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = x / N,
        v = y / N,
        k = (y * N + x) * 4;
      const e = V(u, v);
      d[k] = cl((val(A, u, v) - 0.5) * 1.7 + 0.5);
      d[k + 1] = cl(W(u, v)[0] * 0.9);
      d[k + 2] = cl((e[1] - e[0]) * 1.1);
      d[k + 3] = cl((val(B, u, v) - 0.5) * 1.7 + 0.5);
    }
  noiseTex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.magFilter = THREE.LinearFilter;
  noiseTex.minFilter = THREE.LinearMipmapLinearFilter;
  noiseTex.generateMipmaps = true;
  noiseTex.anisotropy = 4;
  noiseTex.needsUpdate = true;
  return noiseTex;
}

// Uniform objects shared by reference between every env shader
export const U = {
  uTime: { value: 0 },
  uWalk: { value: Array.from({ length: 10 }, () => new THREE.Vector3()) }, // x, z and reach of everyone whose feet part the grass
  uNoise: { value: null },
  uNight: { value: 0 },
  uGlow: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uSunCol: { value: col('#fff') },
  uAmb: { value: col('#fff') },
  uSkyTop: { value: col('#fff') },
  uSkyMid: { value: col('#fff') },
  uSkyHor: { value: col('#fff') },
  uCloudLit: { value: col('#fff') },
  uCloudShade: { value: col('#fff') },
  uMist: { value: col('#fff') },
  uShadeTint: { value: col('#fff') },
  uLamp: { value: col('#ff9f52') },
  uWaterA: { value: col('#4fc9c4') },
  uWaterB: { value: col('#1f8f9c') },
  uGlowDir: { value: new THREE.Vector3(0, 0.2, -1) },
  uGlowCol: { value: col('#fff') },
  uGround: { value: null },
  uNeon: { value: null },
  uData: { value: null },
  uSnow: { value: 0 },
};
export const DOM = { x0: -14, z0: -14.2, w: 28, h: 21.8 }; // domain of the baked ground maps
export const DOM_GLSL = `const vec4 DOM=vec4(${DOM.x0.toFixed(2)},${DOM.z0.toFixed(2)},${DOM.w.toFixed(2)},${DOM.h.toFixed(2)});\n`;

const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  P = new THREE.Vector3(),
  S = new THREE.Vector3(),
  C = new THREE.Color(),
  C2 = new THREE.Color(),
  N3 = new THREE.Matrix3(),
  V3 = new THREE.Vector3(),
  VN = new THREE.Vector3();
export const mat = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz));

export const KIND = { paint: 0, wood: 1, rock: 2, roof: 3, cloth: 4, win: 5, neon: 6, tile: 7 }; // the last three only exist in the city: rows of windows (emis = seed, g = place in the grid), glowing tubes, small tiles
export const season = { fn: null }; // recolours anything leafy, see theme.js
export class Bag {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.g = [];
    this.k = [];
    this.uv = [];
    this.i = [];
    this.i2 = [];
    this.r = rng(99);
    this.nv = 0;
  }
  // o: {c, c2 (colour at the bottom), kind, emis, sway: fn(worldPos)|number, jitter, fn(p,n,c)}
  add(geo, m, o = {}) {
    const pa = geo.attributes.position,
      na = geo.attributes.normal,
      ua = geo.attributes.uv,
      base = this.nv;
    geo.computeBoundingBox();
    const b = geo.boundingBox;
    b.getSize(S);
    const ax = S.x >= S.y && S.x >= S.z ? 0 : S.y >= S.z ? 1 : 2;
    const off = this.r() * 20,
      j = 1 + (this.r() - 0.5) * (o.jitter ?? 0.12);
    N3.getNormalMatrix(m || M.identity());
    const mm = m || M;
    const y0 = b.min.y,
      yh = Math.max(1e-4, b.max.y - y0);
    const kind = o.kind ?? 0;
    for (let i = 0; i < pa.count; i++) {
      V3.fromBufferAttribute(pa, i);
      const l = [V3.x, V3.y, V3.z];
      const t = (V3.y - y0) / yh;
      VN.fromBufferAttribute(na, i).applyMatrix3(N3).normalize();
      V3.applyMatrix4(mm);
      C.set(o.c || '#ffffff');
      if (o.c2) C.lerp(C2.set(o.c2), 1 - t);
      C.multiplyScalar(j);
      if (o.fn) o.fn(V3, VN, C, t, l);
      if (o.leaf && season.fn) season.fn(C, V3.x, V3.y, V3.z, VN.y);
      this.p.push(V3.x, V3.y, V3.z);
      this.n.push(VN.x, VN.y, VN.z);
      this.c.push(C.r, C.g, C.b);
      if (o.g) this.g.push(...o.g(l, na.getX(i), na.getZ(i), ua ? ua.getX(i) : 0));
      else this.g.push(l[ax] + off, l[(ax + 1) % 3] + off * 0.37, l[(ax + 2) % 3]);
      this.k.push(
        kind,
        typeof o.emis === 'function' ? o.emis(l, t) : o.emis || 0,
        typeof o.sway === 'function' ? o.sway(V3, t) : o.sway || 0,
      );
      if (ua) this.uv.push(ua.getX(i), ua.getY(i));
      else this.uv.push(0, 0);
    }
    const I = o.noShadow ? this.i2 : this.i;
    const flip = mm.determinant() < 0;
    if (geo.index) {
      const a = geo.index.array;
      for (let i = 0; i < a.length; i += 3)
        flip
          ? I.push(base + a[i], base + a[i + 2], base + a[i + 1])
          : I.push(base + a[i], base + a[i + 1], base + a[i + 2]);
    } else for (let i = 0; i < pa.count; i++) I.push(base + i);
    this.nv += pa.count;
    return this;
  }
  box(x, y, z, w, h, d, o = {}) {
    return this.add(rbox(w, h, d, o.r), mat(x, y, z, o.rx, o.ry, o.rz), o);
  }
  cyl(x, y, z, r0, r1, h, o = {}) {
    return this.add(cyl(r0, r1, h, o.seg), mat(x, y, z, o.rx, o.ry, o.rz), o);
  }
  rock(x, y, z, sx, sy, sz, o = {}) {
    return this.add(
      rockGeo(o.v ?? Math.floor(this.r() * 8), Math.max(sx, sy) > 0.42 ? 3 : Math.max(sx, sy) > 0.15 ? 2 : 1),
      mat(x, y, z, o.rx ?? (this.r() - 0.5) * 0.4, o.ry ?? this.r() * 6.3, o.rz ?? (this.r() - 0.5) * 0.4, sx, sy, sz),
      { kind: KIND.rock, c: '#a39d9c', c2: '#6f6b78', jitter: 0.22, ...o },
    );
  }
  tube(pts, r0, r1, o = {}) {
    return this.add(limb(pts, r0, r1, o.seg || 7, o.steps || 10, o.wob || 0), null, o);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.userData.cast = this.i.length;
    for (const k of this.i2) this.i.push(k);
    const f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.p, 3));
    g.setAttribute('normal', f(this.n, 3));
    g.setAttribute('color', f(this.c, 3));
    g.setAttribute('aG', f(this.g, 3));
    g.setAttribute('aK', f(this.k, 3));
    g.setAttribute('uv', f(this.uv, 2));
    g.setIndex(
      this.nv > 65535
        ? new THREE.BufferAttribute(new Uint32Array(this.i), 1)
        : new THREE.BufferAttribute(new Uint16Array(this.i), 1),
    );
    g.computeBoundingSphere();
    this.p = this.n = this.c = this.g = this.k = this.uv = this.i = null;
    return g;
  }
}
const cache = new Map();
const memo = (k, f) => {
  let g = cache.get(k);
  if (!g) cache.set(k, (g = f()));
  return g;
};
export const rbox = (w, h, d, r) => {
  r = r ?? Math.min(w, h, d) * 0.22;
  if (Math.min(w, h, d) < 0.055)
    return memo(`B${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)}`, () => new THREE.BoxGeometry(w, h, d));
  return memo(`b${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${r.toFixed(3)}`, () =>
    mergeVertices(new RoundedBoxGeometry(w, h, d, 1, r)),
  );
};
export const cyl = (r0, r1, h, seg = 12) =>
  memo(`c${r0},${r1},${h},${seg}`, () => {
    // soft-edged cylinder, base at y=0
    const b = Math.min(r0, r1, h) * 0.22;
    return new THREE.LatheGeometry(
      [
        [0, 0],
        [r1 - b, 0],
        [r1, b],
        [r0, h - b],
        [r0 - b, h],
        [0, h],
      ].map(a => new THREE.Vector2(Math.max(a[0], 1e-4), a[1])),
      seg,
    );
  });
export const rockGeo = (v, d = 3) =>
  memo('r' + v + '_' + d, () => {
    const g0 = new THREE.IcosahedronGeometry(1, d);
    g0.deleteAttribute('uv');
    g0.deleteAttribute('normal');
    const g = mergeVertices(g0, 1e-4);
    const p = g.attributes.position,
      r = rng(v * 31 + 5);
    const planes = [];
    for (let i = 0; i < 9; i++)
      planes.push([new THREE.Vector3(r() - 0.5, r() * 0.9 - 0.35, r() - 0.5).normalize(), 0.72 + r() * 0.2]);
    for (let i = 0; i < p.count; i++) {
      V3.fromBufferAttribute(p, i);
      for (const [n, d] of planes) {
        const e = V3.dot(n) - d;
        if (e > 0) V3.addScaledVector(n, -e * 0.86);
      }
      V3.multiplyScalar(
        1 + 0.16 * noise3(V3.x * 1.7 + v * 9, V3.y * 1.7, V3.z * 1.7) + 0.05 * noise3(V3.x * 5, V3.y * 5 + v, V3.z * 5),
      );
      p.setXYZ(i, V3.x, V3.y, V3.z);
    }
    g.computeVertexNormals();
    return g;
  });
export function limb(pts, r0, r1, seg = 7, steps = 10, wob = 0) {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(cv, steps, 1, seg, false);
  const p = g.attributes.position;
  const q = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    cv.getPointAt(i / steps, q);
    const r = lerp(r0, r1, Math.pow(i / steps, 0.8));
    for (let j = 0; j <= seg; j++) {
      const k = i * (seg + 1) + j;
      V3.fromBufferAttribute(p, k)
        .sub(q)
        .multiplyScalar(r * (1 + (wob ? wob * noise3((j % seg) * 1.7, i * 0.6, r0 * 40) : 0)))
        .add(q);
      p.setXYZ(k, V3.x, V3.y, V3.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

export const WIND = `
vec3 windAt(vec3 p,float t){ float a=sin(t*1.15+p.x*.42+p.z*.31)+.5*sin(t*2.3+p.x*1.1-p.z*.7); float b=sin(t*.9+p.z*.5-p.x*.2); return vec3(a*.6+.25,-.12*abs(a),b*.4); }
`;
const MIST = `{ float mh=smoothstep(-2.2,-8.5,vWP.y); gl_FragColor.rgb=mix(gl_FragColor.rgb,uMist,mh*.8); }`;
const HAZE = `{ float mh=smoothstep(-3.,-25.,vWP.y); gl_FragColor.rgb=mix(gl_FragColor.rgb,uMist,mh*.94); }`; // a city street lies much further down than the clouds
const CITY = `else if(k<5.5){ vec2 q=vG.xy,f=fract(q)-.5,id=floor(q); float sd=floor(vK.y*512.+.5)/512.; vec2 aa=fwidth(q); float on=step(0.,q.x)*step(q.x,vG.z)*step(0.,q.y)*(vK.z<-.5?1.:smoothstep(.97,.99,max(abs(wn.x),abs(wn.z)))); float st=fract(sd*7.31); vec2 hw=st<.3?vec2(.27,.34):st<.6?vec2(.5,.24):st<.8?vec2(.33,.30):vec2(.18,.40);
          vec2 d=smoothstep(hw+aa,hw-aa,abs(f)); float m=mix(hw.x*hw.y*4.,d.x*d.y,smoothstep(.7,.3,max(aa.x,aa.y)))*on; vec2 hh=fract(sin(vec2(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3)))+sd*91.7)*43758.5); vec2 mh=mix(vec2(.5),hh,smoothstep(.8,.4,max(aa.x,aa.y)));
          gWin=m*smoothstep(mh.x*.75+.08,mh.x*.75+.2,uGlow)*step(mh.y,.72)*mix(vec3(1.,.60,.24),vec3(1.,.82,.55),mh.x); vec3 gc=mix(uSkyMid,uSkyTop,.45+.3*f.y)*.55; c*=.95+.1*step(.5,fract(q.y*.5)); c=mix(c,gc,m*.82); gRough=mix(.86,.35,m); }
        else if(k>6.5){ vec3 a=abs(wn); vec2 q=(a.y>.7?vWP.xz:a.x>a.z?vWP.zy:vWP.xy)/.135; vec2 id=floor(q),f=fract(q); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); float hh=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5); float fa=smoothstep(.6,.2,max(fwidth(q.x),fwidth(q.y))); c=mix(c,mix(c*.55+.12,c*(.78+.42*hh),smoothstep(.03,.09,e)),fa); gRough=.45; }`;
// One painted material for all architecture, rocks and trunks. Vertex colour + kind-specific procedural detail.
export function solidMaterial({ map = null, side = THREE.FrontSide } = {}) {
  const city = !!LEVEL.city,
    deep = LEVEL.theme === 'rooftop',
    m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      metalness: 0,
      map,
      side,
      alphaTest: map ? 0.5 : 0,
    });
  m.onBeforeCompile = s => {
    for (const k of ['uTime', 'uNoise', 'uGlow', 'uMist', 'uSkyMid', 'uLamp', 'uNight', 'uSunCol', 'uSnow', 'uSkyTop'])
      s.uniforms[k] = U[k];
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec3 aG,aK; varying vec3 vG,vK,vWP,vWN; uniform float uTime;${WIND}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nif(aK.z>0.) transformed+=windAt(position*1.6,uTime*1.5)*aK.z; vG=aG; vK=aK; vWP=transformed; vWN=normal;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vG,vK,vWP,vWN; uniform float uGlow,uNight,uSnow; uniform sampler2D uNoise; uniform vec3 uMist,uSkyMid,uLamp,uSunCol; float gRough=.86;${city ? ' uniform vec3 uSkyTop; vec3 gWin=vec3(0.);' : ''}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      { vec3 c=diffuseColor.rgb; float k=vK.x; vec3 wn=normalize(vWN);
        if(k>.5&&k<1.5){ float g=texture2D(uNoise,vec2(vG.x*.16,(vG.y+vG.z*.7)*1.5)).a; float g2=texture2D(uNoise,vec2(vG.x*.35,(vG.y-vG.z*.6)*4.)).a; float s=smoothstep(.42,.6,g)*.55+smoothstep(.5,.7,g2)*.3; c=mix(c*1.14,c*vec3(.66,.58,.6),s); gRough=.78; }
        else if(k>1.5&&k<2.5){ vec3 b=pow(abs(wn),vec3(4.)); b/=b.x+b.y+b.z; vec4 n=texture2D(uNoise,vWP.zy*.33)*b.x+texture2D(uNoise,vWP.xz*.33)*b.y+texture2D(uNoise,vWP.xy*.33)*b.z; vec4 f=texture2D(uNoise,(vWP.xz+vWP.y*vec2(.7,.4))*1.3);
          c*=.86+n.r*.36; c=mix(c,c*vec3(1.16,1.05,.9),smoothstep(.5,.7,n.a)); c*=mix(.93,1.03,smoothstep(.03,.25,n.b)); c*=.92+.2*f.a;
          float ms=smoothstep(.55,.88,wn.y+(n.r-.5)*.95+(f.a-.5)*.4-.1*step(vWP.y,-.3)); vec3 mo=mix(vec3(.18,.32,.095),vec3(.38,.54,.16),smoothstep(.3,.75,f.r*.5+n.a*.5)); c=mix(c,mo,ms*.8); }
        else if(k>2.5&&k<3.5){ float g=texture2D(uNoise,vWP.xz*.45).r; float f=texture2D(uNoise,vWP.xz*2.1).a; c*=.78+g*.42; c*=.9+.2*f; gRough=.6; }
        else if(k<.5){ float f=texture2D(uNoise,vG.xy*.7+vG.z*.4).a; c*=.92+.16*f; }
        ${city ? CITY : ''}
        if(uSnow>0.&&vK.y<.05&&k<3.5){ float sn=texture2D(uNoise,vWP.xz*.6).r; float s=smoothstep(.42,.72,wn.y+(sn-.5)*.5)*smoothstep(-3.,-.2,vWP.y); if(k>.5&&k<1.5) s*=smoothstep(.35,.6,sn+.12*step(.5,vWP.y)); c=mix(c,vec3(.86,.91,.97),s*uSnow*.94); }
        diffuseColor.rgb=c; }`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;')
      .replace(
        '#include <emissivemap_fragment>',
        `${city ? 'if(vK.x>5.5&&vK.x<6.5) totalEmissiveRadiance+=diffuseColor.rgb*(.25+1.5*min(uGlow,1.2)); else if(vK.x>4.5&&vK.x<5.5) totalEmissiveRadiance+=gWin; else ' : ''}totalEmissiveRadiance+=diffuseColor.rgb*uLamp*vK.y*(uGlow*1.5+.12);
        if(vK.x>3.5${city ? '&&vK.x<4.5' : ''}) totalEmissiveRadiance+=diffuseColor.rgb*uSunCol*.1;
        { vec3 vd=normalize(vViewPosition); float fr=pow(1.-saturate(dot(normal,vd)),3.); totalEmissiveRadiance+=uSkyMid*fr*.09; }`,
      )
      .replace('#include <fog_fragment>', `#include <fog_fragment>\n${deep ? HAZE : MIST}`);
  };
  m.customProgramCacheKey = () => 'solid' + (map ? 1 : 0) + (city ? 'c' : '') + (deep ? 'd' : '');
  return m;
}
