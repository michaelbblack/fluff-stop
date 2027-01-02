// Pools, tub, stream, waterfalls, spouts, floating petals / mint leaves / yuzu slices.
import * as THREE from 'three';
import { LEVEL, SCENT, onLevel } from './level.js';
import { U, DOM_GLSL, rng, sstep } from './env-core.js';
import { RICH, SSR } from './render-rich.js';
import { streamHalf, FALL_Y, FALL_Z } from './env-ground.js';

export const WATER_Y = [0.12, 0.12, 0.45];
const CELL = { lavender: 0, mint: 1, yuzu: 2 };
export const W = {
  uPC: { value: [0, 1, 2].map(() => new THREE.Color('#a678f0')) },
  uPD: { value: [0, 1, 2].map(() => new THREE.Color('#7a4fd0')) },
  uMix: { value: [0, 0, 0] },
  uCell: { value: [0, 0, 0] },
  uSeat: { value: [] },
};
export const STONES = []; // boulders in the water: every stream gets the same handful, except where a bridge is in the way
const ROCKS = [
  [-0.18, -3.9, 0.2],
  [0.22, -2.35, 0.17],
  [-0.22, 0.55, 0.19],
  [0.2, 1.5, 0.15],
  [-0.1, 5.0, 0.17],
  [0.18, -5.1, 0.2],
];
onLevel(() => {
  W.uSeat.value = LEVEL.pools.flatMap(p => p.seats.map(s => new THREE.Vector3(s.x, s.z, 0)));
  while (W.uSeat.value.length < 5) W.uSeat.value.push(new THREE.Vector3(999, 999, 0)); // the water always asks for five
  STONES.length = 0;
  if (!LEVEL.city)
    for (const st of LEVEL.streams)
      for (const [x, z, s] of ROCKS)
        if (LEVEL.water === 'ice' ? z < -5 : !st.bridges.some(b => Math.abs(z - b.z) < b.half + 0.25))
          STONES.push([st.x + x, z, s]);
});
const COMMON = `uniform float uTime,uGlow,uNight; uniform sampler2D uNoise,uData,uNeon; uniform vec3 uSunDir,uSunCol,uAmb,uSkyTop,uSkyMid,uWaterA,uWaterB,uLamp,uMist; ${DOM_GLSL} varying vec3 vWP;
vec4 nz(vec2 p){ return texture2D(uNoise,p); }
vec3 litAmt(){ return (uAmb*.95+uSunCol*(.35+.65*max(uSunDir.y,0.)))*.318; }
vec3 wnorm(vec2 p,float k){ float t=uTime; vec2 a=nz(p*.33+vec2(t*.020,t*.012)).ra-.5,b=nz(p*.71+vec2(-t*.026,t*.018)+.4).ar-.5; vec2 g=(a+b*.7)*k; return normalize(vec3(g.x,1.,g.y)); }
vec3 spec(vec3 n,vec3 v,float pw){ vec3 h=normalize(uSunDir+v); return uSunCol*pow(max(dot(n,h),0.),pw); }
`;
// the showpiece picture: water that mirrors whoever stands beside it
const mirror = (n, at, most) =>
  RICH.on
    ? `{ vec3 mn=normalize(vec3(${n}.x*.15,1.,${n}.z*.15)); vec3 md=reflect(-v,mn); vec4 S=ssr(vWP+vec3(0.,.02,0.),md); rf=mix(rf,S.rgb,S.a); fr=max(fr,S.a*${most})*(${at}); }`
    : '';
const base = () => {
  const o = {};
  for (const k of [
    'uTime',
    'uGlow',
    'uNight',
    'uNoise',
    'uData',
    'uSunDir',
    'uSunCol',
    'uAmb',
    'uSkyTop',
    'uSkyMid',
    'uWaterA',
    'uWaterB',
    'uLamp',
    'uMist',
    'uNeon',
  ])
    o[k] = U[k];
  if (RICH.on) Object.assign(o, { uHist: RICH.uHist, uSSR: RICH.uSSR, uVP: RICH.uVP });
  return Object.assign(o, W);
};

export function createWater(quality) {
  const group = new THREE.Group(),
    r = rng(11);
  // ---- pools
  {
    const p = [],
      q = [],
      ix = [];
    LEVEL.pools.forEach((P, k) => {
      if (P.off) return;
      const n = 56,
        R = 10,
        b0 = p.length / 3;
      const ex = P.kind === 'tub' ? 0.87 : 1.09;
      for (let j = 0; j <= R; j++)
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 6.28318,
            s = (j / R) * ex;
          p.push(P.x + Math.cos(a) * P.rx * s, WATER_Y[k], P.z + Math.sin(a) * P.rz * s);
          q.push(j / R, k, a);
        }
      for (let j = 0; j < R; j++)
        for (let i = 0; i < n; i++) {
          const a = b0 + j * n + i,
            b = b0 + j * n + ((i + 1) % n);
          ix.push(a, b, a + n, b, b + n, a + n);
        }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 3));
    g.setIndex(ix);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: base(),
      vertexShader:
        'attribute vec3 aQ; varying vec3 vQ,vWP; void main(){ vQ=aQ; vWP=position; vec3 p=position; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
      fragmentShader: `${COMMON}${RICH.on ? SSR : ''} varying vec3 vQ; uniform vec3 uPC[3],uPD[3],uSeat[5]; uniform float uMix[3];
      void main(){ int k=int(vQ.y+.5); vec3 sc=uPC[0],sd=uPD[0]; float mx=uMix[0]; vec4 E=${pv(0)}; if(k==1){sc=uPC[1];sd=uPD[1];mx=uMix[1];E=${pv(1)};} if(k==2){sc=uPC[2];sd=uPD[2];mx=uMix[2];E=${pv(2)};}
        vec2 p=vWP.xz,l=(p-E.xy)/E.zw; float q=vQ.x; vec3 v=normalize(cameraPosition-vWP); vec3 lit=litAmt(); vec3 n=wnorm(p*1.6+float(k)*3.,.34);
        float rip=0.; vec2 rg=vec2(0.); float ring=0.; for(int i=0;i<5;i++){ vec2 d=p-uSeat[i].xy; float L=length(d)+1e-3; float o=uSeat[i].z; float w=sin(L*17.-uTime*3.2)*exp(-L*1.7)*o; rg+=d/L*w*.42; rip+=w; ring=max(ring,o*smoothstep(.085,.0,abs(L-.34-.03*sin(uTime*1.7+float(i))-.05*(nz(p*.8).r-.5)))); }
        n=normalize(n+vec3(rg.x,0.,rg.y));
        float wb=(nz(p*.55+uTime*.004).a-.5); float dep=smoothstep(1.02,.25,q+wb*.22);
        vec3 A=uWaterA,B=uWaterB; A=mix(A,mix(sc,vec3(1.),.12),mx*.82); B=mix(B,mix(sd,sc,.35),mx*.86);
        vec3 c=mix(A,B,dep*.92); c*=lit*.92; c+=mix(A,B,.4)*uGlow*(1.-.5*mx)*.30;
        // caustic lace on the surface
        vec2 cp=p*.36+n.xz*.10; float ca=max(nz(cp+vec2(uTime*.018,-uTime*.011)).b,nz(cp*1.31+vec2(-uTime*.014,uTime*.016)+.5).b*.95); ca=smoothstep(.36,.02,ca); c+=ca*lit*mix(vec3(.55,.8,.72),sc,mx*.6)*(.42-.2*dep);
        // swirling scented foam
        float a=atan(l.y,l.x),rr=length(l); float tw=a+rr*3.2-uTime*.11; vec2 sw=vec2(cos(tw),sin(tw))*rr; float f1=nz(sw*.36+.2).r*.6+nz(sw*.95+.6).a*.4; float fo=smoothstep(.55,.70,f1)*mx*.85*(.75+.25*nz(p*2.).a); vec3 fc=mix(vec3(1.),sc,.34)*lit*1.02; c=mix(c,fc,fo*.72);
        // rim foam, seat rings
        float e=(1.-q)*min(E.z,E.w)*1.09; float fn=nz(p*1.1+vec2(uTime*.02,0.)).a; float rim=smoothstep(.115+.10*(fn-.5),.075+.10*(fn-.5),e-.02)+.55*smoothstep(.02,.0,abs(e-.235-.12*(fn-.5)-.02*sin(uTime*.8+a*3.))); rim=clamp(rim,0.,1.); float foam=max(rim*.85,ring*.8); c=mix(c,vec3(.98,1.,.97)*lit,foam);
        float fr=.03+.75*pow(1.-max(dot(n,v),0.),4.); vec3 rf=mix(uSkyMid,uSkyTop,.35); ${mirror('n', '1.-foam', '.34')} c=mix(c,rf,min(fr,.7));
        c+=spec(n,v,220.)*2.2*(1.-foam)+spec(n,v,30.)*.05; float gl=texture2D(uData,(p+n.xz*1.2-DOM.xy)/DOM.zw).a; c+=uLamp*uGlow*(gl*.55*(B+.12)+smoothstep(.965,.995,dot(n,normalize(v+vec3(.2,1.4,-.5))))*gl*.6);
        float al=mix(.60,.80,dep); al=max(al,max(foam*.95,fo*.85)); al=mix(al,.93,max(mx*.7,uNight*.55)); al=min(1.,al+fr*.5); gl_FragColor=vec4(c,al); }`,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.renderOrder = -2;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  // ---- stream + falls + spouts, one ribbon batch.  aF = (across -1..1, distance, fall 0..1, half width)
  {
    const p = [],
      q = [],
      nn = [],
      ix = [];
    const ribbon = (rows, X, curve = 0) => {
      const n = 10,
        b0 = p.length / 3;
      let dist = 0;
      rows.forEach((o, j) => {
        if (j) dist += Math.hypot(o.y - rows[j - 1].y, o.z - rows[j - 1].z, (o.x || 0) - (rows[j - 1].x || 0));
        const a = rows[Math.max(0, j - 1)],
          b = rows[Math.min(rows.length - 1, j + 1)];
        const dy = b.y - a.y,
          dz = b.z - a.z,
          l = Math.hypot(dy, dz) || 1;
        for (let i = 0; i <= n; i++) {
          const s = (i / n) * 2 - 1;
          p.push((o.x ?? X) + s * o.w, o.y - curve * o.f * s * s * 0.0, o.z - o.f * s * s * (o.c ?? 0.14));
          q.push(s, dist + (o.d0 || 0), o.f, o.w);
          nn.push(s * 0.4 * o.f, dz / l, -dy / l);
        }
      });
      for (let j = 0; j < rows.length - 1; j++)
        for (let i = 0; i < n; i++) {
          const a = b0 + j * (n + 1) + i;
          ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
        }
    };
    const ice = LEVEL.water === 'ice',
      canal = LEVEL.theme === 'neon';
    if (canal) {
      const st = [],
        q = LEVEL.streams[0];
      for (let z = -14; z < 8; z += 0.4) st.push({ y: -0.13, z, w: q.half + 0.02, f: 0 });
      ribbon(st, q.x);
    } else if (LEVEL.water !== 'tram')
      for (const ST of LEVEL.streams) {
        const X = ST.x,
          back = [];
        for (let z = -8.6; z < FALL_Z; z += 0.25) back.push({ y: FALL_Y - 0.06, z, w: 0.5, f: 0 });
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          back.push({
            y: FALL_Y - 0.06 - (FALL_Y + 0.06) * t * t,
            z: FALL_Z + 0.5 * Math.sqrt(t) * 0.9,
            w: 0.5 + 0.12 * t,
            f: sstep(0, 0.25, t),
          });
        }
        ribbon(back, X);
        const st = [];
        for (let z = -6.35; z < 5.75; z += 0.16)
          st.push({ y: ice ? -0.014 : -0.13, z, w: streamHalf(z, ST) + 0.1, f: 0 });
        for (let i = 0; i <= 22; i++) {
          const t = i / 22;
          st.push({
            y: (ice ? -0.014 : -0.13) - 10.5 * t * t,
            z: 5.78 + 0.95 * Math.pow(t, 0.75),
            w: ST.half + 0.07 + 0.35 * t,
            f: sstep(0, 0.22, t),
          });
        }
        ribbon(st, X);
      }
    if (!LEVEL.game)
      for (const k of [0, 1]) {
        const P = LEVEL.pools[k],
          x = P.x + (k ? 0.55 : -0.55),
          s = [];
        for (let i = 0; i <= 9; i++) {
          const t = i / 9;
          s.push({ y: 0.86 - 0.76 * t * t, z: -4.52 + 0.42 * t, w: 0.065 + 0.03 * t, f: 1, c: 0.05 });
        }
        ribbon(s, x);
      }
    {
      const s = [];
      for (let i = 0; i <= 9; i++) {
        const t = i / 9;
        s.push({ y: 1.06 - 0.62 * t * t, z: LEVEL.pools[2].z - 0.52 + 0.26 * t, w: 0.05 + 0.02 * t, f: 1, c: 0.04 });
      }
      ribbon(s, LEVEL.pools[2].x);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
    g.setAttribute('aF', new THREE.Float32BufferAttribute(q, 4));
    g.setIndex(ix);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: base(),
      vertexShader:
        'attribute vec4 aF; varying vec4 vF; varying vec3 vWP,vN; void main(){ vF=aF; vWP=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `${COMMON}${RICH.on ? SSR : ''} varying vec4 vF; varying vec3 vN;
      void main(){ vec2 p=vWP.xz; vec3 v=normalize(cameraPosition-vWP),lit=litAmt(); float fall=vF.z,ac=vF.x,w=vF.w,d=vF.y; float x=ac*w; float t=uTime${LEVEL.water === 'ice' ? '*step(w,.2)' : ''};
        float sp=mix(.75,2.6,fall); float wob=(nz(vec2(x*.4,d*.13-t*.05)).r-.5); vec2 fu=vec2(x*mix(1.1,1.5,fall)+wob*.35*(1.-fall),d*mix(.16,.10,fall)-t*sp*mix(.16,.17,fall)); float a=nz(fu).a,b=nz(fu*vec2(1.9,1.6)+.37).a,c0=nz(fu*vec2(.55,.7)+.7).r;
        vec3 n=normalize(mix(vec3((a-.5)*.7,1.,(b-.5)*.5),vN+vec3((a-.5)*.8,0.,0.),fall)); float eb=(1.-abs(ac))*w;
        float dep=smoothstep(0.02,.42,eb); vec3 c=mix(uWaterA*1.05,uWaterB,dep*.85)*(lit*.95+uGlow*.16);
        float line=smoothstep(.60,.70,a*.55+b*.45)*(1.-fall)*.55+smoothstep(.50,.72,a*.6+b*.4)*fall*.9; float foam=line;
        foam=max(foam,(1.-fall)*smoothstep(.13+.13*(b-.5),.07+.13*(b-.5),eb-.05)); foam=max(foam,fall*smoothstep(.12,.0,eb)*.7*step(.2,w));
        if(fall<.5&&vWP.y<.5){ ${STONES.map(s => `{ vec2 q=p-vec2(${s[0].toFixed(2)},${s[1].toFixed(2)}); float L=length(q); float tail=smoothstep(.0,.2,q.y)*smoothstep(1.15,.2,q.y)*smoothstep(.055,.0,abs(abs(q.x)-${s[2].toFixed(2)}*(.9-.35*q.y))-.02*b); foam=max(foam,max(smoothstep(.06,.01,abs(L-${s[2].toFixed(2)}-.04-.08*(b-.5)))*(.25+.5*smoothstep(-.1,.15,q.y))*(.4+a*.8),tail*.6)); }`).join('')}
          ${LEVEL.theme === 'neon' ? '' : 'foam=max(foam,smoothstep(-5.0,-5.85,p.y+(b-.5)*.9+c0*.4)); foam=max(foam,smoothstep(5.35,5.75,p.y+(a-.5)*.5)*.7);'} }
        foam=clamp(foam,0.,1.); vec3 fc=mix(vec3(.80,.97,.97),vec3(1.),foam)*lit*1.04; c=mix(c,fc,foam); 
        vec2 cp=p*.5; float ca=smoothstep(.3,.02,max(nz(cp-vec2(0.,t*.10)).b,nz(cp*1.3-vec2(.3,t*.13)).b)); c+=ca*lit*vec3(.4,.62,.55)*.45*(1.-fall)*(1.-foam);
        float fr=.03+.6*pow(1.-max(dot(n,v),0.),4.); vec3 rf=mix(uSkyMid,uSkyTop,.3); ${mirror('n', '1.-fall', '.42')} c=mix(c,rf,min(fr,.6)*(1.-foam)*(1.-fall*.7)); c+=spec(n,v,140.)*1.6*(1.-foam);
        float gl=texture2D(uData,(p-DOM.xy)/DOM.zw).a; c+=uLamp*uGlow*gl*(.4*uWaterA+.35*foam)*step(-.6,vWP.y);${LEVEL.theme === 'neon' ? ' c+=texture2D(uNeon,(p+vec2(a-.5,b-.5)*.5-DOM.xy)/DOM.zw).rgb*uGlow*.5;' : ''}
        float al=mix(.62,.84,dep); al=mix(al,.62+.3*c0,fall); al=max(al,foam*.95); al*=mix(1.,smoothstep(-.0,.06,eb),fall); if(vWP.y<-1.){ float k=smoothstep(-2.,-9.,vWP.y); c=mix(c,uMist,k*.8); al*=1.-smoothstep(-5.,-9.5,vWP.y); }
        ${
          LEVEL.water === 'ice'
            ? `if(w>.2){ // frozen: a pale sheet with deep blue showing through, fine cracks, frost at the rims and long soft reflections
          vec4 A=nz(p*.21),B=nz(p*.62+.3),C=nz(p*1.9); vec3 deep=mix(vec3(.16,.42,.56),vec3(.34,.66,.76),smoothstep(.3,.7,A.r)); vec3 ic=mix(deep,vec3(.74,.89,.95),.42+.35*smoothstep(.35,.75,B.a*.6+A.a*.4));
          float cr=smoothstep(.035,.0,nz(p*.17+.1).b)*.8+smoothstep(.03,.0,nz(p*.37+B.ra*.05).b)*.35; ic=mix(ic,vec3(.93,.98,1.),cr*.6); float sw=smoothstep(.55,.62,nz(vec2(p.x*1.3+p.y*.25,p.y*.09)).a)*.16; ic+=sw;
          float fr0=smoothstep(.34+.2*(B.r-.5),.02,eb)+smoothstep(.6,.82,A.a*.5+B.r*.5)*.7; ic=mix(ic,vec3(.93,.96,.99),clamp(fr0,0.,1.)*.9); vec3 nn=normalize(vec3((C.r-.5)*.10,1.,(C.a-.5)*.10)); float fz=.05+.6*pow(1.-max(dot(nn,v),0.),3.);
          vec3 rz=mix(uSkyMid,uSkyHor2(),.4); ${RICH.on ? 'if(fall<.5){ vec4 S=ssr(vWP+vec3(0.,.02,0.),reflect(-v,normalize(vec3(nn.x*.5,1.,nn.z*.5)))); rz=mix(rz,S.rgb,S.a); fz=max(fz,S.a*.5); }' : ''} vec3 flat0=mix(ic*lit,rz,min(fz,.55)*(1.-clamp(fr0,0.,1.)*.7))+spec(nn,v,90.)*1.1; vec3 icy=mix(vec3(.62,.83,.93),vec3(.95,.98,1.),smoothstep(.35,.65,a*.6+b*.4))*lit; c=mix(flat0,icy,fall); c+=uLamp*uGlow*gl*.22; al=mix(.97,.95,fall)*smoothstep(0.,.05,eb+.02); if(vWP.y<-1.){ float k=smoothstep(-2.,-9.,vWP.y); c=mix(c,uMist,k*.8); al*=1.-smoothstep(-5.,-9.5,vWP.y); } }`
            : ''
        }
        gl_FragColor=vec4(c,al); }`.replace('uSkyHor2()', 'uSkyTop'),
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.renderOrder = -2;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  // ---- floaters
  {
    const N = [18, 30, 42, 56][quality];
    const g = new THREE.InstancedBufferGeometry();
    const pl = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    g.index = pl.index;
    g.setAttribute('position', pl.attributes.position);
    g.setAttribute('uv', pl.attributes.uv);
    const a = new Float32Array(N * 4),
      b = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const k = i % 3;
      a.set([k, r() * 6.283, 0.28 + 0.55 * Math.sqrt(r()), r()], i * 4);
      b.set([0.7 + r() * 0.6, r() * 6.28, r()], i * 3);
    }
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4));
    g.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 3));
    g.instanceCount = N;
    const cv = document.createElement('canvas');
    cv.width = 384;
    cv.height = 128;
    const x = cv.getContext('2d');
    drawFloaters(x);
    const tx = new THREE.CanvasTexture(cv);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 4;
    const u = base();
    u.uTex = { value: tx };
    const m = new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec4 aA; attribute vec3 aB; uniform float uTime,uMix[3],uCell[3]; varying vec2 vUv; varying vec3 vWP; void main(){ int k=int(aA.x+.5); vec4 E=${pv(0)}; float mx=uMix[0],ce=uCell[0],y=${WATER_Y[0].toFixed(2)}; if(k==1){E=${pv(1)};mx=uMix[1];ce=uCell[1];} if(k==2){E=${pv(2)};mx=uMix[2];ce=uCell[2];y=${WATER_Y[2].toFixed(2)};}
      float t=uTime*(.05+.05*aB.z)+aA.y; float r=aA.z*(k==2?.82:.95)+.04*sin(uTime*.3+aA.w*9.); vec2 c=E.xy+vec2(cos(t),sin(t))*r*E.zw; float s=smoothstep(aA.w*.5,aA.w*.5+.4,mx)*aB.x*(ce>1.5?.34:ce>.5?.36:.27)*(k==2?.8:1.); float an=aB.y+uTime*.12*(aB.z-.5); vec2 q=mat2(cos(an),-sin(an),sin(an),cos(an))*position.xz*s; vWP=vec3(c.x+q.x,y+.012+.008*sin(uTime*1.5+aB.y)+aA.w*.006,c.y+q.y); vUv=vec2((uv.x+ce)/3.,uv.y); gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.); }`,
      fragmentShader: `${COMMON} uniform sampler2D uTex; varying vec2 vUv; void main(){ vec4 t=texture2D(uTex,vUv); if(t.a<.05) discard; gl_FragColor=vec4(t.rgb*litAmt()*1.05+t.rgb*uLamp*uGlow*texture2D(uData,(vWP.xz-DOM.xy)/DOM.zw).a*.4,t.a); }`,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.renderOrder = -1;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  const last = [null, null, null];
  const seats = LEVEL.pools.flatMap((p, k) => p.seats.map((_, j) => [k, j]));
  return {
    group,
    update(dt, S) {
      if (!S || !S.pools) return;
      for (let i = 0; i < 3; i++) {
        const P = S.pools[i];
        if (!P) continue;
        if (P.scent && P.scent !== last[i]) {
          last[i] = P.scent;
          W.uPC.value[i].set(SCENT[P.scent].color);
          W.uPD.value[i].set(SCENT[P.scent].deep);
          W.uCell.value[i] = CELL[P.scent];
        }
        W.uMix.value[i] = P.mix || 0;
      }
      for (let i = 0; i < seats.length; i++) {
        const s = seats[i],
          P = S.pools[s[0]],
          o = P && P.seats && P.seats[s[1]] != null ? 1 : 0,
          v = W.uSeat.value[i];
        v.z += (o - v.z) * Math.min(1, dt * 3);
      }
    },
  };
}
function pv(i) {
  const p = LEVEL.pools[i];
  return `vec4(${p.x.toFixed(3)},${p.z.toFixed(3)},${p.rx.toFixed(3)},${p.rz.toFixed(3)})`;
}
function drawFloaters(x) {
  const el = (cx, cy, a, l, w, c) => {
    x.save();
    x.translate(cx, cy);
    x.rotate(a);
    x.fillStyle = c;
    x.beginPath();
    x.ellipse(l * 0.55, 0, l * 0.5, w, 0, 0, 7);
    x.fill();
    x.restore();
  };
  for (let i = 0; i < 6; i++) el(64, 64, i * 1.047, 54, 17, i % 2 ? '#c9a2ff' : '#b184f5');
  for (let i = 0; i < 6; i++) el(64, 64, i * 1.047 + 0.5, 34, 11, '#e6d2ff');
  x.fillStyle = '#fff1a8';
  x.beginPath();
  x.arc(64, 64, 9, 0, 7);
  x.fill();
  x.save();
  x.translate(192, 64);
  for (const s of [0, 1]) {
    x.save();
    x.rotate(s * 2.3 - 0.6);
    x.translate(0, -2);
    x.fillStyle = s ? '#187a50' : '#23965f';
    x.beginPath();
    x.moveTo(0, 0);
    x.bezierCurveTo(24, -30, 50, -20, 58, 0);
    x.bezierCurveTo(50, 20, 24, 30, 0, 0);
    x.fill();
    x.strokeStyle = '#c4f7dc';
    x.lineWidth = 2.5;
    x.beginPath();
    x.moveTo(4, 0);
    x.lineTo(52, 0);
    for (let i = 1; i < 5; i++) {
      x.moveTo(i * 10, 0);
      x.lineTo(i * 10 + 8, -11);
      x.moveTo(i * 10, 0);
      x.lineTo(i * 10 + 8, 11);
    }
    x.stroke();
    x.restore();
  }
  x.restore();
  x.save();
  x.translate(320, 64);
  const arc = (r, c) => {
    x.fillStyle = c;
    x.beginPath();
    x.arc(0, 0, r, 0, 7);
    x.fill();
  };
  arc(58, '#f7b21e');
  arc(52, '#fff3c4');
  x.fillStyle = '#ffd94e';
  for (let i = 0; i < 9; i++) {
    x.save();
    x.rotate(i * 0.698);
    x.beginPath();
    x.moveTo(8, 0);
    x.quadraticCurveTo(30, -16, 45, -12);
    x.quadraticCurveTo(50, 0, 45, 12);
    x.quadraticCurveTo(30, 16, 8, 0);
    x.fill();
    x.restore();
  }
  arc(6, '#fff3c4');
  x.restore();
}
