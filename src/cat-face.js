// Faces for the hero cats: refracting eyes with real lids, sculpted nose leather, whiskers, ear furnishings. One draw for the face, one per ear.
import * as THREE from 'three';
import { ss, col } from './chars-species.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  { PI, sin, cos, abs, min, max, sqrt, exp } = Math;
let seed = 5;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function catEyes(sp) {
  const o = sp.o,
    r = sp.eyes.r;
  return [1, -1].map(s => {
    const N = V(s * 0.3, 0.05, 1).normalize(),
      X = V(0, 1, 0).cross(N).normalize(),
      Y = N.clone().cross(X);
    const [x, y] = o.eyeAt || [0.099 * o.head, 0.93];
    return { c: V(s * x, y, sp.eyes.z ?? 0.104), N, X, Y, r, s };
  });
}

function builder() {
  const a = { P: [], Q: [], N: [], K: [], U: [], S: [], I: [] };
  const vert = (p, q, n, k, u, v, part, side = 0) => {
    a.P.push(p.x, p.y, p.z);
    a.Q.push(q.x, q.y, q.z);
    a.N.push(n.x, n.y, n.z);
    a.K.push(k[0], k[1], k[2]);
    a.U.push(u, v, part);
    a.S.push(side);
  };
  const grid = (rows, cols, fn) => {
    const b = a.P.length / 3;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) fn(i / rows, j / cols);
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        const o = b + i * (cols + 1) + j;
        a.I.push(o, o + cols + 1, o + 1, o + 1, o + cols + 1, o + cols + 2);
      }
  };
  const tube = (c0, c1, rad, k, part, steps, sides = 5) => {
    const T = V(),
      S = V(),
      O = V(),
      Z = V();
    const pts = [c0, c1].map(c => Array.from({ length: steps + 1 }, (_, i) => c(i / steps)));
    const at = (A, i, g, o) => {
      T.subVectors(A[min(i + 1, steps)], A[max(i - 1, 0)]).normalize();
      S.set(-T.y, T.x, T.z * 0.01).normalize();
      Z.crossVectors(T, S);
      return o
        .copy(A[i])
        .addScaledVector(S, cos(g) * rad(i / steps))
        .addScaledVector(Z, sin(g) * rad(i / steps));
    };
    grid(steps, sides, (u, v) => {
      const i = Math.round(u * steps),
        g = v * PI * 2,
        p = at(pts[0], i, g, V()),
        q = at(pts[1], i, g, V());
      O.subVectors(p, pts[0][i]).normalize();
      vert(p, q, O, typeof k === 'function' ? k(u) : k, u, v, part, rad(u));
    });
  };
  const done = () => {
    const g = new THREE.BufferGeometry(),
      A = (v, s) => new THREE.Float32BufferAttribute(v, s);
    g.setAttribute('position', A(a.P, 3));
    g.setAttribute('aQ', A(a.Q, 3));
    g.setAttribute('normal', A(a.N, 3));
    g.setAttribute('aCol', A(a.K, 3));
    g.setAttribute('aU', A(a.U, 3));
    g.setAttribute('aS', A(a.S, 1));
    g.setIndex(a.I);
    g.boundingSphere = new THREE.Sphere(V(0, 0.9, 0), 1);
    return g;
  };
  return { vert, grid, tube, done };
}

export function buildCatFace(bk, coat) {
  const sp = bk.sp,
    m = sp.o.muz,
    { vert, grid, tube, done } = builder(),
    at = (x, y, off = 0) => {
      const s = bk.front(x, y);
      return s.p.addScaledVector(s.n, off);
    },
    O = V();
  seed = 5;
  for (const s of [1, -1]) {
    grid(20, 36, (r, t) => {
      const a = r * 1.62,
        g = t * PI * 2;
      O.set(sin(a) * cos(g), sin(a) * sin(g), cos(a));
      vert(O, O, O, [0, 0, 0], r, t, 1, s);
    });
    for (const part of [2, 3])
      grid(9, 26, (v, u) => vert(V(u * 2 - 1, v, 0), O, V(0, 0, 1), col(coat.lidc), u * 2 - 1, v, part, s)); // placed by the vertex shader
  }
  // nose leather: a height field with commas for nostrils and a groove down the middle
  const nose = sp.nose || {},
    ny = nose.y ?? 0.877,
    nc = bk.front(0, ny),
    Z = nc.n
      .clone()
      .add(V(0, 0.06, 0.9))
      .normalize(),
    X = V(1, 0, 0),
    Y = Z.clone().cross(X),
    W = nose.w ?? 0.0275 * m,
    HN = nose.h ?? 0.0185 * m,
    D = nose.d ?? 0.0165,
    base = col(coat.nose),
    dark = col(coat.noseDark);
  const prof = t => (t > 0.15 ? 1 - 0.3 * ((t - 0.15) / 0.85) ** 2 : 1 - 0.86 * ss(0.15, -1, t) ** 1.25),
    nz = (s, t) => {
      const n = exp(-(((abs(s) - 0.64) / 0.2) ** 2) - ((t + 0.1 + (abs(s) - 0.64) * 0.8) / 0.22) ** 2),
        g = exp(-((s / 0.1) ** 2)) * ss(0.3, -0.3, t);
      return [
        D * max(0, 1 - abs(s) ** 2.6) ** 0.55 * max(0, 1 - abs(t) ** 3.2) ** 0.5 * (1 + 0.12 * t) -
          D * 0.62 * n -
          D * 0.22 * g -
          0.003,
        n,
        g,
      ];
    };
  const np = (s, t, o) => {
      const w = prof(t) * W;
      return o
        .copy(nc.p)
        .addScaledVector(X, s * w)
        .addScaledVector(Y, t * HN)
        .addScaledVector(Z, nz(s, t)[0]);
    },
    a = V(),
    b = V();
  grid(26, 34, (v, u) => {
    const s = u * 2 - 1,
      t = 1 - v * 2,
      p = np(s, t, V()),
      e = 0.03;
    a.subVectors(np(min(1, s + e), t, V()), np(max(-1, s - e), t, V()));
    b.subVectors(np(s, min(1, t + e), V()), np(s, max(-1, t - e), V()));
    const n = a.cross(b).normalize();
    if (!(n.lengthSq() > 0.5)) n.copy(Z);
    const [, h, g] = nz(s, t),
      k = min(1, h * 1.25 + g * 0.45 + 0.35 * ss(0.75, 1, abs(s)));
    vert(
      p,
      p,
      n,
      base.map((q, i) => q + (dark[i] - q) * k * (h > 0.5 ? 1.15 : 1)),
      s,
      t,
      5,
    );
  });
  // philtrum and lips
  const lip = col(coat.lip),
    y0 = ny - HN * 0.92,
    y1 = sp.mouth.y ?? 0.838,
    w = sp.mouth.w ?? 0.052 * m,
    frown = sp.mouth.frown;
  tube(
    u => at(0, y0 + (y1 - y0) * u, 0.0035),
    u => at(0, y0 + (y1 - y0) * u, 0.0035),
    () => 0.0014,
    lip,
    0,
    7,
  );
  for (const s of [1, -1]) {
    const line = (d, up, k) => u =>
      at(s * u * w * k, y1 - d * sin(min(1, u * 1.25) * PI * 0.62) + up * u ** 2.4, 0.0038);
    tube(
      frown ? line(0.0085, -0.0075, 1) : line(0.0135, 0.006, 1),
      frown ? line(0.009, -0.005, 1) : line(0.0165, 0.022, 1.12),
      u => 0.0018 * (1 - 0.8 * u ** 3),
      lip,
      4,
      18,
    );
  }
  if (!frown) {
    // open mouth, folded away until there is something to smile about
    const open = (r, t, o) => {
        const g = PI * t,
          x = cos(g) * w * 0.56 * r,
          y = -sin(g) * 0.036 * r;
        return at(x, y1 - 0.012 - 0.002 * (1 - abs(cos(g) * r)) + y * o, 0.0085 * o - 0.012 * (1 - o));
      },
      d0 = col('#3a1218'),
      tg = col('#f0a0a4');
    grid(8, 20, (r, t) => {
      const q = open(r, t, 1),
        k = ss(0.012, 0.03, y1 - 0.012 - q.y);
      vert(
        open(r, t, 0),
        q,
        V(0, 0.15, 1),
        d0.map((d, i) => d + (tg[i] - d) * k * (1 - 0.35 * exp(-((q.x / 0.003) ** 2)))),
        0,
        0,
        7,
      );
    });
  }
  // whiskers and brow whiskers
  const H = col(coat.hair),
    wk = sp.whisk,
    hair = (p, d, L, droop, r) => {
      const c = u => V(p.x + d.x * L * u, p.y + d.y * L * u - droop * L * u * u, p.z + d.z * L * u - L * 0.32 * u * u);
      tube(c, c, u => r * (1 - u) ** 0.8 * (0.35 + 0.65 * ss(0, 0.16, u)) + 0.00016, H, 8, 12, 4);
    };
  for (const s of [1, -1]) {
    for (let i = 0; i < wk.n; i++) {
      const row = i % 3,
        k = (i / 3) | 0,
        p = at(s * (0.036 + 0.0115 * k) * m, y1 + 0.013 - row * 0.0095 - k * 0.002, -0.002),
        L = wk.len * (0.62 + 0.38 * sin((i * 1.7 + 1) % 3.1)) * (row === 1 ? 1.08 : 0.92);
      hair(
        p,
        V(s * (0.9 + 0.1 * rnd()), 0.22 - row * 0.24 + rnd() * 0.1, 0.42 - k * 0.1).normalize(),
        L,
        0.34 + rnd() * 0.3,
        0.00105,
      );
    }
    for (let i = 0; i < wk.brow; i++)
      hair(
        at(s * (0.068 + 0.011 * i) * sp.o.head, (sp.o.eyeAt?.[1] ?? 0.93) + 0.074 + 0.003 * (i % 2), 0),
        V(s * (0.12 + 0.24 * i + rnd() * 0.1), 0.95 - 0.12 * i, 0.3).normalize(),
        wk.browLen * (0.75 + 0.3 * rnd()),
        0.28,
        0.00085,
      );
  }
  return done();
}

const EYEFN = `uniform vec4 uFace; uniform vec4 uLidP; uniform vec2 uGaze; uniform float uPupil;
float lidY(float u,float side,float top){ float q=max(0.,1.-u*u*1.12), uo=u*side, c=uLidP.z*uo; float open=top>.5?c+uLidP.x*pow(q,.62)+uLidP.w*uo*pow(q,.4)-.0*uFace.z:c-uLidP.y*pow(q,.6)*(1.-.22*uFace.z);
  float shut=c+mix(.34,-.36,uFace.y)*q-mix(.02,-.0,uFace.y); return mix(shut+(top>.5?.03:-.03),open,uFace.x); }`;
export function catFaceMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.5, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\n${EYEFN}
uniform float uPx; uniform vec4 uEyeC[2]; uniform vec3 uEyeX[2]; uniform vec3 uEyeY[2]; uniform vec3 uEyeN[2]; in vec3 aQ,aCol,aU; in float aS; out vec3 vCol,vU,vL,vE,vWp; out float vS;`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `
  float pt=aU.z; bool eye=pt>.5&&pt<1.5, lid=pt>1.5&&pt<3.5; int ei=aS>0.?0:1; vec3 objectNormal=normal; vec3 transformed=position; vL=position; vE=vec3(0.);
  if(eye){ float r=uEyeC[ei].w*mix(.9,1.,uFace.x)*(1.+.05*smoothstep(.55,1.,position.z)); transformed=uEyeC[ei].xyz+(uEyeX[ei]*position.x+uEyeY[ei]*position.y+uEyeN[ei]*position.z)*r; }
  else if(lid){ float top=pt<2.5?1.:0., u=aU.x*1.0, v=aU.y; float y0=lidY(u,aS,top), y1=top>.5?1.02:-1.02; float k=v<.12?0.:(v-.12)/.88; float y=mix(y0,y1,k); float rr=v<.01?.985:1.075+.03*sin(k*3.14); if(v>.01&&v<.12) rr=1.045;
    float d=u*u+y*y; vec3 q=d<.98?vec3(u,y,sqrt(1.-d)):vec3(vec2(u,y)/sqrt(d)*sqrt(.98+.02*0.),.1-(d-.98)*.9); vec3 n=normalize(q+vec3(0.,v<.12?(top>.5?-1.1:1.1)*(1.-v/.12):0.,0.)); q*=rr*mix(.93,1.,uFace.x); vL=vec3(u,y,k);
    transformed=uEyeC[ei].xyz+(uEyeX[ei]*q.x+uEyeY[ei]*q.y+uEyeN[ei]*q.z)*uEyeC[ei].w; objectNormal=uEyeX[ei]*n.x+uEyeY[ei]*n.y+uEyeN[ei]*n.z; }
  else if(pt<8.5&&(abs(pt-4.)<.1||abs(pt-7.)<.1)) transformed=mix(position,aQ,uFace.z);
  if(pt>7.5) transformed+=normal*max(0.,mix(.62,.3,aU.x)/uPx-aS); // whiskers never get thinner than a pixel, so they stay unbroken from afar
  if(eye){ objectNormal=normalize(uEyeX[ei]*position.x+uEyeY[ei]*position.y+uEyeN[ei]*position.z); vec3 cl=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-transformed; vE=vec3(dot(cl,uEyeX[ei]),dot(cl,uEyeY[ei]),dot(cl,uEyeN[ei])); }
  vCol=aCol; vU=aU; vS=aS; vWp=(modelMatrix*vec4(transformed,1.)).xyz; bool hide=pt>6.5&&pt<7.5&&uFace.z<.1;`,
      )
      .replace('#include <begin_vertex>', '')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nif(hide) gl_Position=vec4(3.,3.,3.,1.);');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n${EYEFN}
uniform vec3 uIris[3]; uniform vec3 uRim,uTip; in vec3 vCol,vU,vL,vE,vWp; in float vS; vec3 gGlow;
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y); }
float fib(float a,float r,float k){ float x=a/6.2831853*k; float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(vn(vec2(mod(i,k)*7.3,r)),vn(vec2(mod(i+1.,k)*7.3,r)),f); }
vec3 skyIn(vec3 d){ vec3 c=mix(vec3(.16,.13,.1),vec3(.5,.68,.86),smoothstep(-.35,.7,d.y)); 
  vec2 w=vec2(dot(d,normalize(vec3(.8,0.,.6)))+.42,d.y-.56); float b=step(0.,d.z+.3)*smoothstep(.05,.0,max(abs(w.x)-.11,abs(w.y)-.13)); return c*.7+b*vec3(9.,8.6,8.); }`,
      )
      .replace(
        '#include <map_fragment>',
        `diffuseColor.rgb=vCol; gGlow=vec3(0.); float pt=vU.z; bool eye=pt>.5&&pt<1.5, lid=pt>1.5&&pt<3.5, nose=pt>4.5&&pt<5.5; float rough=.55; vec3 bump=vec3(0.);
  if(eye){ vec3 n=normalize(vL), v=normalize(vE), r=refract(-v,n,.73); float z0=.56; vec3 q=n; if(n.z>z0) q=n+r*((z0-n.z)/min(r.z,-.05)); vec2 e=q.xy-uGaze*(.35+.65*n.z);
    float rad=length(e)/.83, a=atan(e.y,e.x)+3.14159; float ph=.56*(.86+.2*uPupil), pw=mix(.1,.52,uPupil); float pu=length(vec2(e.x/(pw*(1.-.42*pow(min(1.,abs(e.y)/ph),3.)*.55)),e.y/ph)); float aa=max(fwidth(pu),.02);
    float f1=fib(a,rad*2.2,46.), f2=fib(a+.3,rad*5.,110.), f3=vn(e*9.); float edge=(pu-1.)*max(pw,.2)*1.6;
    vec3 ir=mix(uIris[0],uIris[1],smoothstep(.02,.42,edge+(f1-.5)*.14)); ir=mix(ir,uIris[2],smoothstep(.62,1.02,rad+(f1-.5)*.12)); ir*=.42+.85*f1*(.55+.9*f2)+.2*f3;
    vec2 ld=normalize(vec2(-.5,.8)); ir*=.72+.62*smoothstep(-.2,.9,dot(e,-ld)/.8)*smoothstep(.1,.7,rad);                                   // light pools opposite the sun
    ir*=mix(1.,.22,smoothstep(.86,1.03,rad)); ir=mix(ir,uRim*.7,smoothstep(1.02,1.1,rad)); vec3 k=mix(vec3(.004,.004,.006),ir,smoothstep(1.-aa,1.+aa*1.4,pu)); k*=.75+.25*smoothstep(.0,.25,edge);
    float top=lidY(n.x,vS,1.), lo=lidY(n.x,vS,0.); k*=mix(.2,1.,smoothstep(.0,.42,top-n.y))*mix(.55,1.,smoothstep(0.,.16,n.y-lo)); float corner=smoothstep(.74,.92,-n.x*vS); k=mix(k,vec3(.3,.12,.12),corner*.55);
    vec3 wn=normalize(cross(dFdx(vWp),dFdy(vWp))); wn*=sign(dot(wn,cameraPosition-vWp)); vec3 wv=normalize(cameraPosition-vWp); wn=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz); vec3 rf=reflect(-wv,wn); float fr=.035+.6*pow(1.-saturate(dot(wn,wv)),4.); float sh=smoothstep(-.02,.2,top-n.y);
    gGlow=skyIn(rf)*fr*(.25+.75*sh); float tear=smoothstep(.07,.0,n.y-lo); gGlow+=tear*vec3(.09); diffuseColor.rgb=k; gGlow+=k*.34; rough=.09; gGlow*=uFace.x; diffuseColor.rgb*=uFace.x; }
  else if(lid){ float k=vL.z; float n=vn(vec2(vL.x*46.,vL.y*13.))*.5+vn(vec2(vL.x*90.,vL.y*26.))*.5; float hair=smoothstep(.03,.14,k), shut=1.-uFace.x; diffuseColor.rgb=mix(uRim*.3,mix(vCol*(.35+1.1*n),mix(uTip*1.1,vCol*.55,smoothstep(.3,.92,length(vL.xy)))*(.5+.8*n),shut),hair); rough=mix(.26,.85,hair); }
  else if(nose){ vec2 g=vU.xy*vec2(15.,11.); float n=vn(g)*.6+vn(g*2.1)*.4; float fw=fwidth(g.x); bump=vec3(dFdx(n),dFdy(n),0.)*-.7*smoothstep(.6,.1,fw); diffuseColor.rgb*=.9+.16*n; rough=.3+.18*n; }
  else if(pt>7.5){ diffuseColor.rgb=vCol; rough=.4; gGlow=vCol*.12; } else if(pt>6.5) rough=.28; else rough=.42;`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rough;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+bump);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gGlow;')
      .replace(
        '#include <lights_fragment_end>',
        '#include <lights_fragment_end>\nif(eye||lid||(pt>6.5&&pt<7.5)) reflectedLight.indirectSpecular=vec3(0.); if(eye) { reflectedLight.directSpecular*=uFace.x; }',
      )
      .replace(
        '#include <opaque_fragment>',
        'if(lid) outgoingLight=totalDiffuse+totalSpecular*.12*(1.-smoothstep(.0,.2,vL.z))*uFace.x;\n#include <opaque_fragment>',
      );
  };
  m.customProgramCacheKey = () => 'catFace';
  return m;
}

// fine hairs that ride on an ear: wisps across the cup, plus a lynx tuft for cats that have one
export function buildEarHair(sp, coat, s) {
  const { tube, done } = builder(),
    { base: a, tip: b } = sp.o.ear,
    dx = b[0] - a[0],
    dy = b[1] - a[1],
    dark = col(coat.A);
  seed = 9;
  const hair = (p, d, len, bend, w, k) => {
    const c = u =>
      V(
        s * (p.x + d.x * len * u + bend.x * len * u * u),
        p.y + d.y * len * u + bend.y * len * u * u,
        p.z + d.z * len * u + bend.z * len * u * u,
      );
    tube(
      c,
      c,
      u => w * (1 - u) ** 0.8 + 0.0002,
      u => k.map(q => q * (0.5 + 0.5 * u)),
      9,
      6,
      3,
    );
  };
  for (let i = 0; i < 60; i++) {
    const q = rnd() * 6.28,
      k = sqrt(rnd()) * 0.013,
      p = V(b[0] + cos(q) * k - dx * 0.05, b[1] - 0.022 + sin(q) * k * 0.4, b[2] + sin(q) * k);
    hair(
      p,
      V(dx * 1.4 + cos(q) * 0.22, dy * 3, sin(q) * 0.22 - 0.1).normalize(),
      0.06 + 0.06 * rnd(),
      V(0.18, 0, -0.2),
      0.0021,
      dark.map(z => z * (1 + rnd() * 1.4)),
    );
  }
  return done();
}
// the brush at the end of the tail: long strands that leave the last segment all round and close to a point
export function buildTailTip(sp, coat) {
  const { tube, done } = builder(),
    q = sp.o.tail.pts,
    n = q.length - 1,
    e = V(...q[n]),
    T = V(...q[n])
      .sub(V(...q[n - 1]))
      .normalize(),
    X = V(0, 0, 1).cross(T).normalize(),
    Y = T.clone().cross(X),
    bush = sp.o.tail.bush,
    R = sp.o.tail.r * 0.6 + sp.o.tail.fur * 0.3,
    len = sp.o.tail.tip || (bush ? 0.2 : 0.085),
    base = col(coat.brush || coat.A),
    N = bush ? 420 : 200;
  seed = 21;
  for (let i = 0; i < N; i++) {
    const g = rnd() * 6.283,
      k = sqrt(rnd()),
      back = (bush ? 0.085 : 0.035) * k ** 3,
      d = V().addScaledVector(X, cos(g)).addScaledVector(Y, sin(g)),
      L = len * (0.55 + 0.45 * rnd()) * (1.12 - 0.35 * k),
      p = e
        .clone()
        .addScaledVector(T, -back)
        .addScaledVector(d, R * k),
      sh = 0.8 + rnd() * 1.1,
      w = V((rnd() - 0.5) * 0.02, (rnd() - 0.5) * 0.02, (rnd() - 0.5) * 0.02);
    const c = u =>
      p
        .clone()
        .addScaledVector(T, (L + back) * u)
        .addScaledVector(d, R * k * (0.25 * sin(u * 3.1) - 0.86 * u * u))
        .addScaledVector(w, u);
    tube(
      c,
      c,
      u => (bush ? 0.0034 : 0.0024) * (1 - u) ** 0.75 + 0.0002,
      u => base.map(z => z * sh * (0.7 + 0.5 * u)),
      9,
      6,
      3,
    );
  }
  return done();
}
export function hairMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nin vec3 aCol; out vec3 vCol;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCol=aCol;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nin vec3 vCol;')
      .replace('#include <map_fragment>', 'diffuseColor.rgb=vCol;');
  };
  m.customProgramCacheKey = () => 'catHair';
  return m;
}
