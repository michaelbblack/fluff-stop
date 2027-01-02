// Particles for The Fluff Stop. Everything is one shader on camera-facing (or ground-flat) instanced quads with premultiplied
// alpha, so soft, solid and glowing sprites share a draw call. Two pools: ambient (steam, bubbles, petals, fireflies) and bursts.
import * as THREE from 'three';
import { theme } from './theme.js';
import { LEVEL, SCENT, floorAt } from './level.js';

const SH = {
  steam: 0,
  bubble: 1,
  sparkle: 2,
  heart: 3,
  tuft: 4,
  ring: 5,
  petal: 6,
  drop: 7,
  confetti: 8,
  note: 9,
  glow: 10,
  star: 11,
  dust: 12,
};
const TAU = Math.PI * 2,
  rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const WY = [0.14, 0.14, 0.47]; // water surface per pool (matches env-water)

const VERT = `attribute vec4 iPos,iCol,iMisc; uniform float uTime; varying vec2 p; varying vec4 vC,vM; varying float vWy;
void main(){ vC=iCol; vM=iMisc; float flat_=step(50.,iMisc.x); vM.x=iMisc.x-flat_*50.; p=position.xy*2.; float s=iPos.w; vec2 q=position.xy*2.*s; float c=cos(iMisc.y),n=sin(iMisc.y);
 int k=int(vM.x+.5); if(k==6||k==8){ q.y*=.25+.75*abs(cos(iMisc.z)); } if(k==1){ float w=sin(uTime*3.+iMisc.z*9.)*.045; q*=vec2(1.+w,1.-w); }
 q=vec2(q.x*c-q.y*n,q.x*n+q.y*c);
 vec4 mv; if(flat_>.5){ vec4 w=vec4(iPos.xyz+vec3(q.x,0.,-q.y),1.); vWy=w.y; mv=viewMatrix*w; } else { mv=viewMatrix*vec4(iPos.xyz,1.); mv.xy+=q; vWy=iPos.y+q.y*viewMatrix[1][1]; }
 gl_Position=projectionMatrix*mv; if(flat_<.5){ vec4 dz=projectionMatrix*vec4(mv.xy,mv.z+min(s,1.6)*.75,1.); gl_Position.z=dz.z/dz.w*gl_Position.w; } }`;
const FRAG =
  `precision highp float; uniform float uTime; uniform vec3 uLight; varying vec2 p; varying vec4 vC,vM; varying float vWy;
float h21(vec2 a){ a=fract(a*vec2(123.34,345.45)); a+=dot(a,a+34.345); return fract(a.x*a.y); }
float ns(vec2 a){ vec2 i=floor(a),f=fract(a); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float heart(vec2 q){ q.x=abs(q.x); q.y+=.42; if(q.y+q.x>1.) return length(q-vec2(.25,.75))-.3535; float a=max(q.x+q.y,0.)*.5; vec2 b=q-vec2(0.,1.); vec2 c=q-a; return sqrt(min(dot(b,b),dot(c,c)))*sign(q.x-q.y); }
float star5(vec2 q,float r,float rf){ const vec2 k1=vec2(.809016994,-.587785252),k2=vec2(-.809016994,-.587785252); q.x=abs(q.x); q-=2.*max(dot(k1,q),0.)*k1; q-=2.*max(dot(k2,q),0.)*k2; q.x=abs(q.x); q.y-=r; vec2 ba=rf*vec2(-k1.y,k1.x)-vec2(0,1); float h=clamp(dot(q,ba)/dot(ba,ba),0.,r); return length(q-ba*h)*sign(q.y*ba.x-q.x*ba.y); }
void main(){ int k=int(vM.x+.5); float r=length(p),t=vM.w,a=0.,add=0.; vec3 c=vC.rgb; float aa=fwidth(r)*1.2+.002; vec3 lit=uLight;
 if(k==0){ // steam: two soft octaves, faded where it meets the water
   vec2 q=p*1.15+vM.z*17.; float n=ns(q*1.6+vec2(0.,-uTime*.35))*.62+ns(q*3.4+vec2(uTime*.2,-uTime*.55))*.38; float m=1.-smoothstep(.1,1.,r); a=m*m*smoothstep(.05,1.,n+.2*(1.-r)); a*=smoothstep(.02,.42,vWy)*uLight.g; add=.25; }
 else if(k==1){ // bubble: thin-film rainbow, window highlight, pops into a ring of beads
   float pop=smoothstep(.93,1.,t); if(pop>0.){ float R=.55+.45*pop; float an=atan(p.y,p.x); float bead=cos(an*9.)*.5+.5; float d=abs(r-R); a=(1.-smoothstep(.02,.09,d))*smoothstep(.5,.8,bead)*(1.-pop); c=vec3(1.); add=.5; }
   else { if(r>1.) discard; float z=sqrt(max(0.,1.-r*r)); float f=pow(1.-z,1.7); float th=.55*p.y+.25*sin(p.x*2.6+uTime*.8+vM.z*20.)+.7*f+vM.z*2.+uTime*.12; vec3 film=.5+.56*cos(TAU_*(vec3(1.,.86,.72)*th+vec3(0.,.33,.62)));
     float edge=1.-smoothstep(1.-aa*1.5,1.,r); c=mix(vec3(.9,1.,1.),film*1.15,.95); a=(.07+.95*f)*edge; float rim=smoothstep(.84,.95,r)*edge; c=mix(c,vec3(1.),rim*.22); a=max(a,rim*.72);
     vec2 w=p-vec2(-.38,.44); w=mat2(.76,.65,-.65,.76)*w; float hl=1.-smoothstep(.55,1.,length(w*vec2(3.1,6.4))); float hl2=(1.-smoothstep(.4,1.,length((p-vec2(.42,-.5))*vec2(6.5,6.5))))*.75; float cres=smoothstep(.72,.8,r)*(1.-smoothstep(.8,.9,r))*smoothstep(.45,.95,dot(normalize(p+1e-4),vec2(.6,-.8)))*.55;
     float H=max(hl,max(hl2,cres)); c=mix(c,vec3(1.35),H); a=max(a,H*.95); add=.12; } }
 else if(k==2){ float s=abs(p.x*p.y)*26.+r*r*2.6; float g=exp(-s*2.4)*(1.-smoothstep(.75,1.,r)); float core=exp(-r*r*34.); a=clamp(g+core,0.,1.); c=mix(c,vec3(1.),core*.8+g*.25)*(1.15+core*1.1); add=.85; lit=vec3(1.); }
 else if(k==3){ vec2 q=p*vec2(.62,.64); float d=heart(q); float w=fwidth(d)*1.2; a=1.-smoothstep(-w,w,d); float in_=clamp(-d*3.4,0.,1.); vec3 b=c; c=mix(b*vec3(.80,.42,.58),b*1.06,smoothstep(0.,.6,in_+p.y*.22)); c=mix(c,vec3(1.),(1.-smoothstep(.5,1.,length((q-vec2(-.2,.22))*mat2(.8,-.6,.6,.8)*vec2(6.,10.))))*.92); c=mix(c,vec3(1.),(1.-smoothstep(.6,1.,length((q-vec2(.25,.24))*13.)))*.55); c+=b*.16*smoothstep(.35,1.,-p.y)*in_; }
 else if(k==4){ // fluff tuft: a scalloped cloud with soft plush shading
   float an=atan(p.y,p.x)+vM.z*6.; float lobe=abs(sin(an*3.)); float R=.70+.2*pow(lobe,.7)+.035*ns(vec2(an*9.,vM.z*9.)); float w=.07; a=1.-smoothstep(R-w,R+.04,r); float hgt=sqrt(max(0.,1.-r*r/(R*R))); float s=dot(normalize(vec3(p,hgt*.9+.15)),normalize(vec3(-.45,.7,.55))); float curl=.5+.5*sin(r*13.-an*1.); s=s*.5+.5+(curl-.5)*.10; c=mix(c*vec3(.80,.76,.93),c*1.04,smoothstep(.25,.95,s)); }
 else if(k==5){ float w=mix(.20,.05,t); float R=.93-w; float d=abs(r-R); a=(1.-smoothstep(w*.25,w,d)); a+=.3*(1.-smoothstep(.0,.05,abs(r-R*.62)))*(1.-t); add=.12; }
 else if(k==6){ vec2 q=p; q.y=q.y*.5+.5; float w=.62*pow(max(q.y,0.),.62)*sqrt(max(0.,1.-pow(q.y,5.))); float nt=.13*(1.-smoothstep(0.,.26,abs(p.x))); float d=abs(p.x)-w; a=(1.-smoothstep(-.05,.03,d))*(1.-smoothstep(.965-nt-.04,.965-nt+.02,q.y)); c=mix(c*vec3(1.,.72,.80),mix(c,vec3(1.),.42),smoothstep(0.,.85,q.y)); c*=.93+.09*cos(p.x*4.); c*=.86+.16*abs(cos(vM.z)); }
 else if(k==7){ a=1.-smoothstep(.86-aa,.9,r); float f=smoothstep(.2,.9,r); c=mix(mix(c,vec3(1.),.42),c*.86,f); c=mix(c,vec3(1.25),1.-smoothstep(.5,1.,length((p-vec2(-.3,.36))*vec2(3.6,4.6)))); c+=.24*smoothstep(.4,.85,r)*smoothstep(.2,.9,-p.y); a*=.93; }
 else if(k==8){ vec2 d=abs(p)-vec2(.42,.62); float q=length(max(d,0.))-.2; a=1.-smoothstep(-.04,.03,q); c*=.82+.3*abs(cos(vM.z)); }
 else if(k==9){ vec2 q=p; float head=length((q-vec2(-.26,-.55))*mat2(.92,.38,-.38,.92)*vec2(2.7,3.7))-1.; float stem=max(abs(q.x-.06)-.075,abs(q.y-.12)-.7); vec2 f=q-vec2(.06,.82); float fl=max(abs(f.y+.36*f.x+.42*f.x*f.x*3.+.02)-.17+.16*f.x,max(-f.x,f.x-.62)); float d=min(head*.3,min(stem,fl)); float o=1.-smoothstep(.05,.11,d); a=o; c=mix(vec3(1.02),c,1.-smoothstep(-.015,.02,d)); }
 else if(k==10){ float g=exp(-r*r*5.)*(1.-smoothstep(.7,1.,r)); float core=exp(-r*r*42.); a=clamp(g*.5+core,0.,1.); c=c*(.8+core*3.2); add=1.; lit=vec3(1.); }
 else if(k==11){ float d=star5(p,.62,.52)-.2; a=1.-smoothstep(-.03,.03,d); c=mix(c*vec3(1.,.72,.5),mix(c,vec3(1.),.12)*1.06,smoothstep(0.,.32,-d)); c=mix(c,vec3(1.2),.8*(1.-smoothstep(.4,1.,length((p-vec2(-.2,.24))*vec2(4.5,6.5))))); lit=mix(uLight,vec3(1.),.5); }
 else { float n=ns(p*2.2+vM.z*20.); a=(1.-smoothstep(.35,.95,r+.25*(n-.5)))*.85; c=mix(c*.92,c*1.05,smoothstep(-.6,.7,p.y-p.x*.4)); }
 a*=vC.a; if(a<.003) discard; gl_FragColor=vec4(c*lit*a,a*(1.-add)); }`.replace(/TAU_/g, '6.2831853');

// struct-of-arrays particle pool
const N = 32;

class Pool {
  constructor(cap, uni, order, parent) {
    this.cap = cap;
    this.d = new Float32Array(cap * N);
    this.head = 0;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3),
    );
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.at = ['iPos', 'iCol', 'iMisc'].map(k => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(k, a);
      return a;
    });
    g.instanceCount = 0;
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: uni,
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    parent.add(this.mesh);
  }
  // returns the float offset of a fresh particle, preset to defaults
  spawn(sh, x, y, z, size, life, col, alpha = 1) {
    const d = this.d;
    let i = this.head;
    for (let k = 0; k < 24 && d[i * N + 18] > 0; k++) i = (i + 1) % this.cap;
    this.head = (i + 1) % this.cap;
    const o = i * N;
    d.fill(0, o, o + N);
    d[o] = x;
    d[o + 1] = y;
    d[o + 2] = z;
    d[o + 8] = size;
    d[o + 9] = 1;
    d[o + 12] = col.r;
    d[o + 13] = col.g;
    d[o + 14] = col.b;
    d[o + 15] = alpha;
    d[o + 16] = sh;
    d[o + 18] = life;
    d[o + 23] = 0.08;
    d[o + 24] = -9;
    d[o + 25] = 0.35;
    d[o + 29] = Math.random();
    d[o + 21] = Math.random() * TAU;
    return o;
  }
  step(dt, T) {
    const d = this.d,
      P = this.at[0].array,
      C = this.at[1].array,
      Q = this.at[2].array;
    let n = 0;
    for (let i = 0; i < this.cap; i++) {
      const o = i * N,
        max = d[o + 18];
      if (max <= 0) continue;
      const L = (d[o + 17] += dt);
      if (L >= max) {
        d[o + 18] = 0;
        continue;
      }
      if (L < 0) continue;
      const k = Math.exp(-d[o + 7] * dt);
      d[o + 3] *= k;
      d[o + 4] = d[o + 4] * k - d[o + 6] * dt;
      d[o + 5] *= k;
      const w = d[o + 19] * Math.sin(T * d[o + 20] + d[o + 29] * 40);
      d[o] += (d[o + 3] + w) * dt;
      d[o + 1] += d[o + 4] * dt;
      d[o + 2] += (d[o + 5] + w * 0.6) * dt;
      d[o + 10] += d[o + 11] * dt;
      d[o + 21] += d[o + 22] * dt;
      if (d[o + 1] < d[o + 24]) {
        d[o + 1] = d[o + 24];
        d[o + 4] *= -0.25;
        d[o + 3] *= 0.4;
        d[o + 5] *= 0.4;
        d[o + 22] *= 0.5;
      }
      const t = L / max,
        fi = d[o + 23],
        fo = d[o + 25];
      const a = Math.min(1, t / fi) * Math.min(1, (1 - t) / fo);
      const inS = Math.min(1, t / (fi * 1.5));
      const sh = d[o + 16];
      const pop = sh === 1 && t > 0.93 ? 1 + (t - 0.93) * 5 : 1;
      const e = 1 - (1 - t) * (1 - t);
      const j = n * 4;
      P[j] = d[o];
      P[j + 1] = d[o + 1];
      P[j + 2] = d[o + 2];
      P[j + 3] = d[o + 8] * (1 + (d[o + 9] - 1) * e) * (sh === 1 ? inS * (2 - inS) : 1) * pop;
      C[j] = d[o + 12];
      C[j + 1] = d[o + 13];
      C[j + 2] = d[o + 14];
      C[j + 3] = d[o + 15] * a;
      Q[j] = sh;
      Q[j + 1] = d[o + 10];
      Q[j + 2] = sh === 6 || sh === 8 ? d[o + 21] : d[o + 29];
      Q[j + 3] = t;
      n++;
    }
    this.mesh.geometry.instanceCount = n;
    this.mesh.visible = n > 0;
    for (const a of this.at) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * 4);
      a.needsUpdate = true;
    }
  }
}
const C = h => new THREE.Color(h);
const PINKS = ['#ffb7cf', '#ff9cc0', '#ffd3e0', '#ffc4d6'].map(C),
  CREAM = ['#fff6e6', '#ffeedd', '#fffaf4', '#ffe6ea'].map(C),
  GOLD = C('#ffd45e'),
  GOLD2 = C('#ffb84a'),
  WHITE = C('#ffffff'),
  HEARTS = ['#ff6f9a', '#ff7a6b', '#ff8fb8'].map(C),
  AQUA = ['#8fe6ea', '#6fd2e2', '#b8f3f0'].map(C),
  CONF = ['#ff7a6b', '#4fc9c4', '#ffd23f', '#a678f0', '#ff9cc2', '#7fd08a', '#5aa9f0'].map(C),
  NOTES = ['#ff7a6b', '#7a5fd8', '#1f9fa8', '#f0a02c'].map(C),
  DUST = C('#f3e4c8'),
  FIRE = C('#ffd76a'),
  DROP = C('#62bdf0'),
  STEAM0 = C('#ffffff');
const FALL = ['#ff9d4d', '#e8632f', '#ffc75e', '#d0502e'].map(C);
const pick = a => a[(Math.random() * a.length) | 0];

export function createFx(scene, { quality = 2 } = {}) {
  const AIR = theme().air,
    DRIFT = AIR.cols.map(C),
    snowy = AIR.shape === 'dust';
  const uni = { uTime: { value: 0 }, uLight: { value: new THREE.Color(1, 1, 1) } };
  const root = new THREE.Group();
  root.name = 'fx';
  scene.add(root);
  const Q = [0.5, 0.8, 1, 1.35][quality];
  const amb = new Pool(260, uni, 10, root),
    bst = new Pool(900, uni, 11, root);
  const D = bst.d,
    A = amb.d;
  const tmp = new THREE.Color(),
    cc = new THREE.Color();
  let T = 0;
  const vel = (d, o, x, y, z, g = 0, drag = 0) => {
    d[o + 3] = x;
    d[o + 4] = y;
    d[o + 5] = z;
    d[o + 6] = g;
    d[o + 7] = drag;
  };
  const ring = (x, y, z, size, life, col, a, flat, delay = 0) => {
    const o = bst.spawn(SH.ring + (flat ? 50 : 0), x, y, z, size * 0.25, life, col, a);
    D[o + 9] = 4;
    D[o + 17] = -delay;
    D[o + 23] = 0.05;
    D[o + 25] = 0.75;
    return o;
  };
  const bubble = (pool, x, y, z, s, life) => {
    const o = pool.spawn(SH.bubble, x, y, z, s, life, WHITE, 1);
    const d = pool.d;
    vel(d, o, rnd(-0.08, 0.08), rnd(0.22, 0.42), rnd(-0.05, 0.05), 0, 0.15);
    d[o + 19] = rnd(0.08, 0.2);
    d[o + 20] = rnd(1, 2);
    d[o + 23] = 0.12;
    d[o + 25] = 0.01;
    return o;
  };
  const spark = (x, y, z, s, life, col, sp = 0) => {
    const o = bst.spawn(SH.sparkle, x, y, z, s, life, col, 1);
    const a = rnd(TAU);
    vel(D, o, Math.cos(a) * sp, rnd(0.1, 1) * sp, Math.sin(a) * sp, 0, 2.5);
    D[o + 23] = 0.25;
    D[o + 25] = 0.6;
    D[o + 10] = rnd(-0.2, 0.2);
    D[o + 11] = rnd(-0.6, 0.6);
    return o;
  };
  const col = (opts, def) => (opts && opts.color ? cc.set(opts.color) : def);
  const KIND = {
    splash(x, y, z, o, k) {
      const c = o.color ? cc.set(o.color).lerp(AQUA[0], 0.35) : null;
      for (let i = 0; i < 24 * k; i++) {
        const a = rnd(TAU),
          v = rnd(0.7, 1.9);
        const q = bst.spawn(
          SH.drop,
          x + Math.cos(a) * 0.2,
          y + 0.05,
          z + Math.sin(a) * 0.2,
          rnd(0.05, 0.13),
          rnd(0.55, 0.95),
          c || pick(AQUA),
          1,
        );
        vel(D, q, Math.cos(a) * v, rnd(1.8, 3.7), Math.sin(a) * v, 8.2, 0.3);
        D[q + 23] = 0.02;
        D[q + 25] = 0.15;
        D[q + 9] = 0.6;
      }
      for (let i = 0; i < 3; i++)
        ring(x, y + 0.03 + i * 0.004, z, 1.0 + i * 0.28, 1 + i * 0.25, i ? AQUA[2] : WHITE, 0.62, true, i * 0.16);
      for (let i = 0; i < 5 * k; i++)
        bubble(bst, x + rnd(-0.4, 0.4), y + 0.2, z + rnd(-0.3, 0.3), rnd(0.06, 0.13), rnd(1, 2));
    },
    bubbles(x, y, z, o, k) {
      for (let i = 0; i < (o.count || 12) * k; i++) {
        const q = bubble(
          bst,
          x + rnd(-0.35, 0.35),
          y + rnd(0.05, 0.4),
          z + rnd(-0.25, 0.25),
          rnd(0.06, 0.2),
          rnd(1.2, 2.8),
        );
        D[q + 17] = -rnd(0.35);
        D[q + 4] *= 1.6;
      }
    },
    sparkle(x, y, z, o, k) {
      const c = col(o, GOLD);
      for (let i = 0; i < (o.count || 12) * k; i++) {
        const q = spark(
          x + rnd(-0.3, 0.3),
          y + rnd(0, 0.4),
          z + rnd(-0.3, 0.3),
          rnd(0.12, 0.32),
          rnd(0.5, 1),
          i % 3 ? c : WHITE,
          rnd(0.3, 1),
        );
        D[q + 17] = -rnd(0.18);
      }
    },
    hearts(x, y, z, o, k) {
      const n = o.count || 6;
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n) * Math.PI;
        const q = bst.spawn(
          SH.heart,
          x + Math.cos(a) * 0.22,
          y + rnd(0.15),
          z + rnd(-0.05, 0.1),
          rnd(0.15, 0.27),
          rnd(1.2, 1.8),
          o.color ? cc : pick(HEARTS),
          1,
        );
        if (o.color) {
          cc.set(o.color);
        }
        vel(D, q, Math.cos(a) * 1.15, rnd(0.6, 1.25), rnd(-0.1, 0.1), -0.1, 1.1);
        D[q + 19] = 0.18;
        D[q + 20] = rnd(2, 3.5);
        D[q + 10] = -Math.cos(a) * 0.3;
        D[q + 17] = -i * 0.06;
        D[q + 23] = 0.12;
        D[q + 25] = 0.25;
        D[q + 9] = 1.15;
      }
      void k;
    },
    floof(x, y, z, o, k) {
      const n = o.count || 26 * k,
        small = !!o.count; // one rub of the towel, not the grand finish
      const c = o.color ? tmp.set(o.color).lerp(WHITE, 0.45) : null; // the big happy one
      if (!small) {
        ring(x, 0.05, z, 1.75, 0.8, CREAM[3], 0.9, true);
        ring(x, y, z, 1.35, 0.55, WHITE, 0.55, false);
      }
      for (let i = 0; i < n; i++) {
        const a = small ? rnd(TAU) : i * 2.39996,
          up = rnd(-0.15, 1),
          v = small ? rnd(1, 1.8) : rnd(2, 3.9);
        const q = bst.spawn(
          SH.tuft,
          x + Math.cos(a) * 0.36,
          y + up * 0.15,
          z + Math.sin(a) * 0.3,
          small ? rnd(0.09, 0.15) : rnd(0.13, 0.3),
          small ? rnd(0.4, 0.7) : rnd(0.9, 1.6),
          c && i % 2 ? c : pick(CREAM),
          1,
        );
        vel(D, q, Math.cos(a) * v, up * v * 0.9 + 0.5, Math.sin(a) * v * 0.8, 0.55, 3.1);
        D[q + 10] = rnd(TAU);
        D[q + 11] = rnd(-1.6, 1.6);
        D[q + 19] = 0.3;
        D[q + 20] = rnd(1.5, 3);
        D[q + 23] = 0.05;
        D[q + 25] = 0.4;
        D[q + 9] = 1.2;
      }
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + 0.2,
          v = rnd(2.4, 3.2);
        const q = bst.spawn(SH.star, x, y + 0.1, z, rnd(0.13, 0.21), rnd(0.8, 1.15), i % 2 ? GOLD : PINKS[1], 1);
        vel(D, q, Math.cos(a) * v, rnd(1, 2.2), Math.sin(a) * v * 0.7, 1.2, 2.7);
        D[q + 10] = rnd(TAU);
        D[q + 11] = rnd(-3, 3);
        D[q + 23] = 0.04;
        D[q + 25] = 0.3;
      }
      for (let i = 0; i < 9 * k; i++) {
        const q = spark(
          x + rnd(-0.7, 0.7),
          y + rnd(-0.2, 0.8),
          z + rnd(-0.4, 0.4),
          rnd(0.16, 0.34),
          rnd(0.5, 0.9),
          GOLD,
          0.3,
        );
        D[q + 17] = -rnd(0.1, 0.5);
      }
    },
    petals(x, y, z, o, k) {
      const c = o.color ? tmp.set(o.color) : null;
      for (let i = 0; i < (o.count || 16) * k; i++) {
        const a = rnd(TAU),
          v = rnd(0.5, 1.6);
        const q = bst.spawn(SH.petal, x, y, z, rnd(0.08, 0.14), rnd(1.4, 2.4), c || pick(PINKS), 1);
        vel(D, q, Math.cos(a) * v, rnd(0.8, 2), Math.sin(a) * v, 1.7, 1.3);
        flutter(D, q);
        D[q + 24] = 0.04;
      }
    },
    leaves(x, y, z, o, k) {
      for (let i = 0; i < 34 * k; i++) {
        const a = rnd(TAU),
          v = rnd(0.6, 2.3);
        const q = bst.spawn(
          SH.petal,
          x + Math.cos(a) * 0.3,
          y,
          z + Math.sin(a) * 0.25,
          rnd(0.1, 0.19),
          rnd(1.1, 2.1),
          pick(FALL),
          1,
        );
        vel(D, q, Math.cos(a) * v, rnd(1.4, 3.4), Math.sin(a) * v * 0.8, 3.4, 1.4);
        flutter(D, q);
        D[q + 24] = 0.04;
      }
    },
    fizz(x, y, z, o, k) {
      const base = tmp.set(o.color || '#a678f0');
      ring(x, y + 0.03, z, 1.5, 1.0, base, 0.9, true);
      ring(x, y + 0.035, z, 1.0, 0.8, WHITE, 0.7, true, 0.12);
      for (let i = 0; i < 34 * k; i++) {
        const a = rnd(TAU),
          r = rnd(0.5),
          w = i % 3;
        cc.copy(base).lerp(WHITE, w * 0.14);
        const q = bst.spawn(
          SH.drop,
          x + Math.cos(a) * r,
          y + 0.03,
          z + Math.sin(a) * r * 0.8,
          rnd(0.05, 0.14),
          rnd(0.7, 1.5),
          cc,
          1,
        );
        vel(D, q, Math.cos(a) * rnd(0.4), rnd(0.6, 1.9), Math.sin(a) * rnd(0.3), 0.3, 1.4);
        D[q + 17] = -rnd(0.55);
        D[q + 19] = 0.3;
        D[q + 20] = rnd(3, 6);
        D[q + 9] = 0.4;
      }
      for (let i = 0; i < 6 * k; i++) {
        cc.copy(base).lerp(WHITE, 0.55);
        const q = bst.spawn(
          SH.steam,
          x + rnd(-0.4, 0.4),
          y + 0.4,
          z + rnd(-0.3, 0.3),
          rnd(0.7, 1.1),
          rnd(1.2, 2),
          cc,
          0.26,
        );
        vel(D, q, 0, 0.5, 0, 0, 0.5);
        D[q + 9] = 1.5;
        D[q + 23] = 0.2;
        D[q + 25] = 0.6;
      }
      for (let i = 0; i < 7 * k; i++) {
        cc.copy(base).lerp(WHITE, 0.3);
        const q = spark(
          x + rnd(-0.5, 0.5),
          y + rnd(0.1, 0.8),
          z + rnd(-0.4, 0.4),
          rnd(0.16, 0.3),
          rnd(0.5, 1),
          cc,
          0.4,
        );
        D[q + 17] = -rnd(0.6);
      }
    },
    puff(x, y, z, o) {
      const q = bst.spawn(
        SH.steam,
        x,
        y,
        z,
        o.size || 0.3,
        rnd(0.7, 1.2),
        o.color ? cc.set(o.color).lerp(WHITE, 0.5) : WHITE,
        0.5,
      );
      vel(D, q, rnd(-0.1, 0.25), rnd(0.6, 1), 0, 0, 0.6);
      D[q + 9] = 2.2;
      D[q + 23] = 0.15;
      D[q + 25] = 0.6;
    },
    ember(x, y, z) {
      const q = bst.spawn(
        SH.glow,
        x + rnd(-0.1, 0.1),
        y,
        z + rnd(-0.06, 0.06),
        rnd(0.07, 0.13),
        rnd(0.9, 1.6),
        FIRE,
        0.9,
      );
      vel(D, q, rnd(-0.12, 0.16), rnd(0.55, 1), 0, 0, 0.4);
      D[q + 19] = 0.35;
      D[q + 20] = rnd(3, 6);
      D[q + 23] = 0.08;
      D[q + 25] = 0.5;
    },
    warm(x, y, z, o) {
      const q = bst.spawn(
        SH.glow,
        x + rnd(-0.08, 0.08),
        y + rnd(-0.1, 0.1),
        z,
        rnd(0.1, 0.18),
        rnd(0.5, 0.8),
        GOLD2,
        0.4,
      );
      vel(D, q, (o.side || 0) * rnd(0.2, 0.5), -rnd(0.3, 0.6), rnd(0.3, 0.6), 0, 0.4);
    },
    wave(x, y, z, o) {
      ring(x, y + 0.04, z, (o.r || 1) * 2, o.life || 1, cc.set(o.color || '#ffe27a'), o.a || 0.7, true);
    },
    trail(x, y, z, o) {
      const c = cc.set(o.color || '#ffd45e');
      for (let i = 0; i < 2; i++) {
        const q = spark(
          x + rnd(-0.2, 0.2),
          y + rnd(0.1, 0.7),
          z + rnd(-0.15, 0.15),
          rnd(0.12, 0.24),
          rnd(0.4, 0.75),
          i ? c : WHITE,
          0.15,
        );
        D[q + 4] = 0.15;
      }
    },
    bump(x, y, z, o, k) {
      ring(x, y, z, o.dash ? 1.1 : 0.6, o.dash ? 0.4 : 0.3, WHITE, 0.9, false);
      for (let i = 0; i < (o.dash ? 9 : 4) * k; i++) {
        const a = rnd(TAU),
          v = rnd(1.2, 2.4);
        const q = bst.spawn(
          o.dash && i % 2 ? SH.star : SH.dust,
          x,
          y,
          z,
          rnd(0.1, 0.18),
          rnd(0.4, 0.7),
          o.dash && i % 2 ? GOLD : DUST,
          0.9,
        );
        vel(D, q, Math.cos(a) * v, rnd(0.4, 1.6), Math.sin(a) * v * 0.7, 1.5, 2.6);
        D[q + 10] = rnd(TAU);
      }
    },
    dash(x, y, z, o, k) {
      const c = col(o, DUST),
        h = o.heading;
      for (let i = 0; i < 6 * k; i++) {
        const q = bst.spawn(
          SH.dust,
          x + rnd(-0.15, 0.15),
          y + 0.08,
          z + rnd(-0.1, 0.1),
          rnd(0.1, 0.2),
          rnd(0.35, 0.6),
          c,
          0.75,
        );
        vel(
          D,
          q,
          h === undefined ? rnd(-0.6, 0.6) : -Math.sin(h) * rnd(0.3, 1) + rnd(-0.3, 0.3),
          rnd(0.25, 0.6),
          h === undefined ? rnd(-0.4, 0.4) : -Math.cos(h) * rnd(0.3, 1) + rnd(-0.3, 0.3),
          0,
          3,
        );
        D[q + 9] = 1.9;
        D[q + 23] = 0.06;
        D[q + 25] = 0.8;
      }
    },
    flash(x, y, z) {
      let q = bst.spawn(SH.glow, x, y, z, 1.7, 0.36, CREAM[0], 0.42);
      D[q + 9] = 1.35;
      D[q + 23] = 0.12;
      D[q + 25] = 0.8;
      q = bst.spawn(SH.sparkle, x, y, z, 1.25, 0.45, CREAM[0], 0.8);
      D[q + 9] = 1.3;
      D[q + 25] = 0.8;
      for (let i = 0; i < 6; i++) {
        q = spark(
          x + rnd(-0.6, 0.6),
          y + rnd(-0.3, 0.5),
          z + rnd(-0.2, 0.2),
          rnd(0.14, 0.28),
          rnd(0.5, 0.9),
          GOLD,
          0.4,
        );
        D[q + 17] = -rnd(0.1, 0.35);
      }
    },
    notes(x, y, z, o) {
      const n = o.count || 3;
      for (let i = 0; i < n; i++) {
        const q = bst.spawn(
          SH.note,
          x + (i - (n - 1) / 2) * 0.28,
          y + rnd(0.1),
          z,
          rnd(0.18, 0.25),
          rnd(1.3, 1.8),
          o.color ? cc.set(o.color) : pick(NOTES),
          1,
        );
        vel(D, q, (i - (n - 1) / 2) * 0.25, rnd(0.5, 0.75), 0, 0, 0.5);
        D[q + 17] = -i * 0.13;
        D[q + 19] = 0.3;
        D[q + 20] = 3;
        D[q + 10] = rnd(-0.25, 0.25);
        D[q + 25] = 0.3;
      }
    },
    confetti(x, y, z, o, k) {
      for (let i = 0; i < (o.count || 60) * k; i++) {
        const a = rnd(TAU),
          v = rnd(0.4, 2.6);
        const s = i % 7 === 0 ? SH.star : i % 5 === 0 ? SH.petal : SH.confetti;
        const q = bst.spawn(
          s,
          x + rnd(-0.2, 0.2),
          y,
          z + rnd(-0.2, 0.2),
          s === SH.confetti ? rnd(0.06, 0.1) : rnd(0.08, 0.13),
          rnd(1.8, 3.2),
          pick(CONF),
          1,
        );
        vel(D, q, Math.cos(a) * v, rnd(2.4, 5), Math.sin(a) * v * 0.8, 3.6, 1.35);
        flutter(D, q);
        D[q + 11] = rnd(-4, 4);
        D[q + 24] = 0.04;
      }
    },
  };
  function flutter(d, q) {
    d[q + 10] = rnd(TAU);
    d[q + 11] = rnd(-1.4, 1.4);
    d[q + 22] = rnd(2.5, 6) * (Math.random() < 0.5 ? -1 : 1);
    d[q + 19] = rnd(0.3, 0.7);
    d[q + 20] = rnd(1.4, 2.8);
    d[q + 23] = 0.04;
    d[q + 25] = 0.2;
  }
  const NOOPT = {};
  function burst(kind, x, y, z, opts) {
    y += floorAt(x, z);
    const f = KIND[kind];
    if (f) f(x, y, z, opts || NOOPT, Q);
  }

  // ambient ------------------------------------------------
  const poolT = LEVEL.pools.map(() => 0),
    bubT = LEVEL.pools.map((_, i) => 0.5 + i * 0.6),
    dripT = LEVEL.pegs.map(() => 0);
  let petT = 0;
  const ambPetal = age => {
    const x = rnd(-15, 11),
      z = rnd(-8, 7);
    const o = amb.spawn(
      SH[AIR.shape],
      x,
      rnd(2.6, 5.2),
      z,
      rnd(0.075, 0.125) * AIR.size,
      snowy ? rnd(5, 8) : rnd(8, 12),
      pick(DRIFT),
      snowy ? 0.9 : 0.95,
    );
    vel(A, o, rnd(0.35, 0.75), -rnd(0.32, 0.5), rnd(0.02, 0.2), 0, 0);
    flutter(A, o);
    A[o + 22] *= 0.45;
    if (snowy) {
      A[o + 4] = -rnd(0.5, 0.85);
      A[o + 3] *= 0.6;
    }
    A[o + 19] = rnd(0.3, 0.7);
    A[o + 20] = rnd(0.7, 1.5);
    A[o + 24] = 0.035;
    A[o + 17] = 0;
    if (age) {
      A[o + 17] = age;
      A[o] += A[o + 3] * age;
      A[o + 1] = Math.max(0.04, A[o + 1] + A[o + 4] * age);
    }
    A[o + 23] = 0.06;
    A[o + 25] = 0.12;
  };
  for (let i = 0; i < 26 * Q * Math.min(2, AIR.rate); i++) ambPetal(rnd(0.1, 9));
  // fireflies live in their own fixed slots, positions are analytic
  const NF = Math.round(44 * Q),
    fly = new Pool(NF, uni, 12, root);
  const fs = Array.from({ length: NF }, (_, i) => ({
    x: rnd(-10.5, 10.5),
    z: i % 3 ? rnd(-6.5, 5.6) : rnd(-7.5, -4.6),
    y: rnd(0.4, 1.7),
    p: rnd(TAU),
    s: rnd(0.5, 1.2),
    b: rnd(1.1, 2.1),
  }));
  fly.mesh.visible = false;
  function fireflies(k) {
    fly.mesh.visible = k > 0.01;
    if (k <= 0.01) return;
    const P = fly.at[0].array,
      cA = fly.at[1].array,
      M = fly.at[2].array;
    for (let i = 0; i < NF; i++) {
      const f = fs[i],
        j = i * 4,
        t = T * f.s * 0.55 + f.p;
      P[j] = f.x + Math.sin(t) * 0.9 + Math.sin(t * 2.3) * 0.25;
      P[j + 1] = f.y + Math.sin(t * 1.7) * 0.28;
      P[j + 2] = f.z + Math.cos(t * 0.8) * 0.7;
      const bl = Math.pow(0.5 + 0.5 * Math.sin(T * f.b + f.p * 3), 1.6);
      P[j + 3] = 0.24 + 0.12 * bl;
      cA[j] = FIRE.r;
      cA[j + 1] = FIRE.g;
      cA[j + 2] = FIRE.b;
      cA[j + 3] = k * (0.12 + 0.88 * bl);
      M[j] = SH.glow;
      M[j + 1] = 0;
      M[j + 2] = 0;
      M[j + 3] = 0.5;
    }
    fly.mesh.geometry.instanceCount = NF;
    for (const a of fly.at) a.needsUpdate = true;
  }

  const day = C('#ffffff'),
    gold = C('#ffe2bd'),
    dusk = C('#a99cd6');
  const ss = (a, b, x) => {
    x = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  function update(dt, S, t01) {
    dt = Math.min(dt, 0.1);
    T += dt;
    uni.uTime.value = T;
    if (t01 === undefined) t01 = S.t01 || 0;
    const L = uni.uLight.value;
    L.copy(day)
      .lerp(gold, ss(0.55, 0.75, t01))
      .lerp(dusk, ss(0.78, 0.97, t01));
    for (let i = 0; i < LEVEL.pools.length; i++) {
      const p = LEVEL.pools[i],
        s = S && S.pools && S.pools[i],
        mix = s ? s.mix || 0 : 0;
      if (s && s.scent) cc.set(SCENT[s.scent].color).lerp(STEAM0, 1 - 0.32 * mix);
      else cc.copy(STEAM0);
      if (p.off || (s && s.warm < 0.02 && LEVEL.wood)) continue;
      poolT[i] -= dt * (LEVEL.wood && s ? 0.35 + 0.65 * s.warm : 1);
      if (poolT[i] <= 0) {
        poolT[i] = (p.kind === 'tub' ? 0.42 : 0.22) / Q; // mostly along the back rim, where nobody's face is
        const back = Math.random() < 0.72,
          a = back ? rnd(1.12, 1.88) * Math.PI : rnd(TAU),
          r = back ? rnd(0.72, 1) : rnd(0.3, 0.9);
        const o = amb.spawn(
          SH.steam,
          p.x + Math.cos(a) * p.rx * r,
          WY[i] + 0.28,
          p.z + Math.sin(a) * p.rz * r,
          rnd(0.7, 1.2),
          rnd(3, 4.6),
          cc,
          (back ? 0.3 : 0.11) * (p.kind === 'tub' ? 0.6 : 1),
        );
        vel(A, o, rnd(0.02, 0.12), rnd(0.2, 0.34), -0.05, 0, 0);
        A[o + 9] = 1.9;
        A[o + 10] = 0;
        A[o + 23] = 0.3;
        A[o + 25] = 0.6;
        A[o + 19] = 0.06;
        A[o + 20] = 0.8;
      }
      bubT[i] -= dt;
      if (bubT[i] <= 0) {
        bubT[i] = (rnd(0.35, 1.1) * (s && s.scent ? 0.62 : 1.25)) / Q;
        const a = rnd(TAU),
          r = Math.sqrt(rnd(1)) * 0.8;
        bubble(
          amb,
          p.x + Math.cos(a) * p.rx * r,
          WY[i] + 0.1,
          p.z + Math.sin(a) * p.rz * r,
          rnd() < 0.22 ? rnd(0.17, 0.24) : rnd(0.06, 0.14),
          rnd(2.4, 5),
        );
      }
    }
    petT -= dt;
    if (petT <= 0) {
      petT = 0.34 / Q / AIR.rate;
      ambPetal(0);
    }
    if (S && S.pegs)
      for (let i = 0; i < S.pegs.length; i++) {
        const g = S.pegs[i];
        if (g.state !== 'damp' || g.p > 0.8) continue;
        dripT[i] -= dt;
        if (dripT[i] <= 0) {
          dripT[i] = rnd(0.22, 0.5) + g.p * 1.1;
          const q = LEVEL.pegs[i],
            x = q.x + rnd(-0.32, 0.32),
            z = q.z + 0.24;
          const o = bst.spawn(SH.drop, x, 0.52, z, rnd(0.07, 0.1), 0.42, DROP, 1);
          vel(D, o, 0, 0, 0, 5.2, 0);
          D[o + 24] = 0.03;
          D[o + 25] = 0.12;
          ring(x, 0.035, z, 0.3, 0.6, AQUA[0], 0.8, true, 0.4);
        }
      }
    fireflies(ss(0.78, 0.9, t01));
    amb.step(dt, T);
    bst.step(dt, T);
  }
  function dispose() {
    scene.remove(root);
    for (const p of [amb, bst, fly]) {
      p.mesh.geometry.dispose();
      p.mesh.material.dispose();
    }
  }
  return { root, burst, update, dispose };
}
