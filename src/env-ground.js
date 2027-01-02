// Terrace shape, heightfield, cliffs and the painted ground (baked once on the GPU).
import * as THREE from 'three';
import { LEVEL, onLevel } from './level.js';
import { U, DOM, DOM_GLSL, clamp, lerp, sstep, fbm, noise3, KIND, season } from './env-core.js';
import { RICH, SSR } from './render-rich.js';
import { cityLoop, cityH, cityShader, WET, WETSSR } from './city-ground.js';

const LOOP_PTS = [
  [-10.9, 4.7],
  [-9.6, 5.75],
  [-7.3, 6.15],
  [-4.6, 5.95],
  [-1.8, 6.3],
  [0.6, 6.0],
  [2.5, 6.15],
  [3.2, 5.95],
  [3.9, 6.15],
  [6, 6.05],
  [8.3, 6.3],
  [10.3, 5.5],
  [11.6, 4.3],
  [13.2, 3.9],
  [13.7, 2.9],
  [13, 1.9],
  [11.2, 1.4],
  [10.5, -0.6],
  [10.7, -3],
  [12, -5],
  [12.9, -7.6],
  [12, -10.4],
  [9, -12.4],
  [4.5, -13.2],
  [-1, -12.8],
  [-6, -13.1],
  [-10.5, -11.9],
  [-12.9, -9],
  [-12.7, -6.2],
  [-11.3, -4],
  [-10.5, -1.6],
  [-10.9, 0.7],
  [-12.6, 1.3],
  [-13.7, 2.4],
  [-13, 3.7],
];
export const loop = []; // outline of the terrace, with a notch wherever a stream spills over the front
const outline = () => {
  const X = LEVEL.streams.map(q => q.x),
    at = LOOP_PTS.filter(p => !(p[1] > 5 && Math.abs(p[0] - 3.2) < 0.8)),
    front = at.filter(p => p[1] > 5 && !X.some(x => Math.abs(p[0] - x) < 1.25)),
    rest = at.filter(p => p[1] <= 5);
  for (const q of LEVEL.streams) {
    const w = q.half + 0.15;
    front.push([q.x - w, 6.15], [q.x, 5.95], [q.x + w, 6.15]);
  }
  front.sort((a, b) => a[0] - b[0]);
  const c = new THREE.CatmullRomCurve3(
    [...rest.slice(0, 1), ...front, ...rest.slice(1)].map(p => new THREE.Vector3(p[0], 0, p[1])),
    true,
    'centripetal',
  );
  return c
    .getSpacedPoints(260)
    .slice(0, 260)
    .map((p, i) => {
      const w = fbm(p.x * 0.9, 3, p.z * 0.9, 3) * 0.35;
      return [p.x + w, p.z + w * 0.7];
    });
};
onLevel(() => {
  loop.splice(0, loop.length, ...(LEVEL.city ? cityLoop() : outline()));
});
export function edgeDist(x, z) {
  // >0 inside; also stores nearest point
  let best = 1e9,
    ins = false;
  const n = loop.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const ax = loop[j][0],
      az = loop[j][1],
      bx = loop[i][0],
      bz = loop[i][1],
      dx = bx - ax,
      dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    const qx = ax + dx * t,
      qz = az + dz * t,
      d = (x - qx) ** 2 + (z - qz) ** 2;
    if (d < best) {
      best = d;
      edgeDist.x = qx;
      edgeDist.z = qz;
    }
    if (bz > z !== az > z && x < ((ax - bx) * (z - bz)) / (az - bz) + bx) ins = !ins;
  }
  return ins ? Math.sqrt(best) : -Math.sqrt(best);
}
const NONE = { x: 900, half: 0.5, bridges: [] }; // no stream here
const near = x => LEVEL.streams.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a), NONE);
export const FALL_Z = -6.35,
  FALL_Y = 2.05; // waterfall lip
export const HOUSE = { x: -0.85, z: -8.1, y: 0.34 };
onLevel(() => {
  HOUSE.x = LEVEL.house;
});
export const streamHalf = (z, st = LEVEL.streams[0] || NONE) =>
  LEVEL.city ? st.half : st.half + 0.05 * noise3(z * 1.3, 2, 0) + 0.35 * sstep(-4.7, -5.7, z);
export const poolE = (p, x, z) => Math.hypot((x - p.x) / p.rx, (z - p.z) / p.rz);
export function H(x, z, e) {
  if (LEVEL.city) return cityH(x, z);
  const ST = near(x);
  const w = z + 0.35 * noise3(x * 0.5, 0, 9) + 0.5 * Math.max(0, Math.abs(x) - 7) * -0.0;
  let y =
    sstep(-5.3, -7.2, w) * (0.75 + 0.35 * noise3(x * 0.33, 1, z * 0.3)) +
    sstep(-7, -11, w) * (1.1 + 0.5 * noise3(x * 0.25, 5, z * 0.25));
  y += sstep(-5.7, -6.6, z) * 1.25 * sstep(2.6 + ST.half - 0.55, 0.9 + ST.half - 0.55, Math.abs(x - ST.x)); // spring knoll
  const hx = Math.abs(x - HOUSE.x),
    pad = sstep(3.5, 2.9, hx) * sstep(-10.6, -10, z);
  y = lerp(y, HOUSE.y * sstep(-5.55, -5.85, z), pad);
  const sh = streamHalf(z, ST),
    dx = Math.abs(x - ST.x);
  if (z > FALL_Z - 0.05) y = lerp(y, -0.46, sstep(sh + 0.1, sh - 0.1, dx));
  else y = lerp(y, FALL_Y - 0.22, sstep(0.6, 0.4, dx));
  for (const p of LEVEL.pools) {
    const k = p.kind === 'tub' ? 0.8 : 0.97;
    const q = poolE(p, x, z) / k;
    if (q < 1.1) y = lerp(y, p.kind === 'tub' ? -0.4 : -0.62, sstep(1.04, 0.84, q));
  }
  if (e !== undefined) y -= 0.22 * sstep(0.6, 0, e) * (dx > ST.half + 0.25 ? 1 : 0);
  return y;
}
// ---- paths
const segD = (x, z, a, b) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
};
const pathD = (x, z) => {
  let d = 9;
  for (const p of LEVEL.paths) {
    const w = p[p.length - 1];
    for (let i = 0; i < p.length - 2; i++) d = Math.min(d, segD(x, z, p[i], p[i + 1]) - w);
  }
  return d;
};
const NW = 280,
  NH = 218;
// R edge distance, G path distance, B contact AO, A lamp glow
export function buildData(ao, lamps) {
  const d = new Uint16Array(NW * NH * 4),
    hf = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < NH; j++)
    for (let i = 0; i < NW; i++) {
      const x = DOM.x0 + ((i + 0.5) / NW) * DOM.w,
        z = DOM.z0 + ((j + 0.5) / NH) * DOM.h;
      let a = 0,
        g = 0;
      for (const o of ao) {
        const dx = x - o[0],
          dz = z - o[1],
          rr = o[2] + 0.5;
        if (Math.abs(dx) > rr || Math.abs(dz) > rr) continue;
        const q = Math.hypot(dx, dz);
        a = 1 - (1 - a) * (1 - (o[3] ?? 0.5) * sstep(o[2] + 0.42, o[2] * 0.55, q));
      }
      for (const l of lamps) {
        const q = (x - l.x) ** 2 + (z - l.z) ** 2 + (l.y * 0.8) ** 2;
        g += ((l.p ?? 1) * 1.05) / (1 + q * 0.95) ** 1.5;
      }
      const k = (j * NW + i) * 4;
      d[k] = hf(edgeDist(x, z));
      d[k + 1] = hf(pathD(x, z));
      d[k + 2] = hf(a);
      d[k + 3] = hf(1.25 * (1 - Math.exp(-g * 0.8)));
    }
  const t = new THREE.DataTexture(d, NW, NH, THREE.RGBAFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
const V = p => `vec4(${p.x.toFixed(3)},${p.z.toFixed(3)},${p.rx.toFixed(3)},${p.rz.toFixed(3)})`;
const F = v => v.toFixed(3);
const bakeShader = () => {
  const A = LEVEL.photo.arch,
    T = LEVEL.pools[2],
    D = LEVEL.deck,
    SW = LEVEL.stone,
    ice = LEVEL.water === 'ice',
    th = LEVEL.theme;
  return `precision highp float; varying vec2 vUv; uniform sampler2D uNoise,uData; uniform float uMode; ${DOM_GLSL}
vec4 nz(vec2 p){ return texture2D(uNoise,p); }
vec4 dt(vec2 p){ return texture2D(uData,(p-DOM.xy)/DOM.zw); }
vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float bd; vec2 vc,vi; // border distance, cell centre, id
void vor(vec2 p,float j){ vec2 n=floor(p),f=p-n; vec2 mr,mg; float md=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=.5+(h2(n+g)-.5)*j,r=g+o-f; float d=dot(r,r); if(d<md){md=d;mr=r;mg=g;} } float sm=0.;
  for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 g=mg+vec2(x,y),o=.5+(h2(n+g)-.5)*j,r=g+o-f; if(dot(mr-r,mr-r)>1e-5) sm+=exp(-13.*dot(.5*(mr+r),normalize(r-mr))); } bd=max(0.,-log(sm)/13.+.02);
  vc=p+mr; vi=n+mg; }
float ell(vec2 p,vec4 e){ vec2 q=(p-e.xy)/e.zw; float l=length(q); return (l-1.)*min(e.z,e.w); }
float rbx(vec2 p,vec2 c,vec2 h,float r){ vec2 q=abs(p-c)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
  vec2 p=DOM.xy+vUv*DOM.zw; vec4 D=dt(p); vec4 n1=nz(p*.07),n2=nz(p*.23+.3),n3=nz(p*.9),n4=nz(p*2.7+.1);
  // painterly brush: short strokes whose direction follows low-frequency noise
  vec2 b1=vec2(p.x*.9+p.y*.44,p.y*.9-p.x*.44),b2=vec2(p.x*.5-p.y*.87,p.y*.5+p.x*.87); float bw=smoothstep(.4,.6,n1.a); vec2 bk1=b1*vec2(.33,1.3),bk2=b2*vec2(.33,1.3)+.5; float br=mix(nz(bk1).a,nz(bk2).a,bw); float br2=mix(nz(bk1*2.3+.4).a,nz(bk2*2.3).a,bw);
  // --- moss lawn
  float tone=n1.r*.55+n2.r*.45; vec3 c=mix(vec3(.165,.30,.092),vec3(.31,.455,.125),smoothstep(.28,.72,tone)); c=mix(c,vec3(.42,.52,.17),smoothstep(.56,.8,n2.a*.4+n1.a*.6)*.5);
  c=mix(c,vec3(.14,.32,.16),smoothstep(.58,.8,n2.r)*.4); ${th === 'autumn' ? 'c=mix(c,vec3(.50,.40,.115),.42+.4*smoothstep(.35,.75,n1.r)); c=mix(c,vec3(.52,.27,.075),smoothstep(.55,.85,n2.a)*.35);' : th === 'winter' ? 'c=mix(c,vec3(.36,.42,.27),.55);' : th === 'night' ? 'c=mix(c,c*vec3(.62,.95,1.25),.8);' : ''} c*=.9+.2*smoothstep(.3,.7,br)+.12*(br2-.5);
  float grass=1.,h=.35+.12*n3.r;
  // hillside
  float hl=smoothstep(-5.2,-6.6,p.y); c=mix(c,c*vec3(.72,.83,.8)+vec3(.0,.012,.008),hl);
  float wob=(n3.r-.5)*.16;
  // --- stepping stones / paths
  { vec2 q=p+(n3.ra-.5)*.07; vor(q*1.72,.62); vec2 cc=vc/1.72; float pd=dt(cc).g; float bor=bd/1.72; vec2 hh=h2(vi+3.); float on=step(pd,.02+hh.x*.1)*step(cc.x,${F(SW - 0.98)})+step(10.05,cc.x)*step(pd,.05); on=min(on,1.);
    float e=bor-.028-.025*hh.y+(n4.r-.5)*.03; float m=smoothstep(-.012,.018,e)*on; vec3 s=mix(vec3(.64,.52,.39),vec3(.78,.69,.55),hh.x); s=mix(s,vec3(.58,.54,.55),step(.72,hh.y)*.65); s*=.80+.26*br+.22*(n4.a-.5)+.1*(n3.r-.5); s*=mix(.74,1.06,smoothstep(0.,.1,e)); s=mix(s,vec3(.25,.36,.13),smoothstep(.62,.84,n3.a*.6+n2.r*.45)*.3);
    float near=smoothstep(.34,.0,pd)*min(1.,step(p.x,${F(SW - 1.23)})+step(10.,p.x)); float gap=near*smoothstep(-.10,-.01,e)*on; c=mix(c,vec3(.15,.19,.075),gap*.55); c=mix(c,s,m); h=mix(h,.62+.24*smoothstep(0.,.09,e)+.05*hh.x,m); grass*=1.-m; grass*=1.-.45*near; }
  // --- right side: warm flagstones + round photo plaza + cedar deck
  float inner=min(D.r-.95+wob*1.6,min(p.x-${F(SW)}+wob,p.y+5.35)); inner=min(inner,7.); 
  { float pl=${ice ? '9.+0.*' : ''}length((p-vec2(${F(A.x)},${F(A.z + 1.25)}))*vec2(.86,1.))-2.1; vec2 q=p+(n3.ra-.5)*.05; float e,on; vec2 hh; vec3 s;
    vec2 pc=p-vec2(${F(A.x)},${F(A.z + 1.25)}); pc.x*=.86; float r=length(pc); 
    if(pl<0.){ float ri=floor(r/.42); float cnt=max(1.,floor(ri*6.2831853*.72+.5)); float a=atan(pc.y,pc.x)/6.2831853+.5+ri*.137; float ai=floor(a*cnt); float fa=fract(a*cnt); float fr=fract(r/.42); float aw=6.2831853*max(r,.2)/cnt; e=min(min(fa,1.-fa)*aw,min(fr,1.-fr)*.42); if(ri<1.)e=.42-r; e=e-.022+(n4.r-.5)*.02; hh=h2(vec2(ri*7.+3.,mod(ai,cnt)+11.)); on=1.; s=mix(vec3(.84,.69,.50),vec3(.92,.82,.66),hh.x); s=mix(s,vec3(.80,.52,.40),step(2.5,ri)*step(ri,3.5)*.55); s=mix(s,vec3(.74,.62,.58),step(.8,hh.y)*.4); }
    else { vor(q*1.42,.7); vec2 cc=vc/1.42; hh=h2(vi+9.); e=bd/1.42-.03-.012*hh.x+(n4.r-.5)*.03; float dd=dt(cc).r-.95; on=step(0.,min(dd,min(cc.x-${F(SW + 0.24)},cc.y+5.2)))*step(hh.y,.93); s=mix(vec3(.72,.55,.39),vec3(.86,.72,.54),hh.x); s=mix(s,vec3(.60,.55,.55),step(.78,hh.y)*.5); e=min(e,pl-.05); }
    s*=.80+.24*br+.2*(n4.a-.5)+.12*(n2.r-.5); s*=mix(.76,1.05,smoothstep(0.,.08,e)); float m=smoothstep(-.012,.016,e)*on*step(${F(SW - 0.08)},p.x); s=mix(s,vec3(.36,.42,.18),smoothstep(.64,.86,n3.a*.55+n2.r*.5)*.18);
    float reg=smoothstep(-.12,.12,inner)*step(${F(SW - 0.08)},p.x); c=mix(c,vec3(.20,.22,.10),reg*.55); c=mix(c,s,m); h=mix(h,.62+.22*smoothstep(0.,.07,e)+.04*hh.x,m); grass*=(1.-m)*(1.-.55*reg); }
  { vec2 dc=vec2(${F(D.x)},${F(D.z)}),dh=vec2(${F(D.hx)},${F(D.hz)}); float d=rbx(p,dc,dh,.12); if(d<.0){ float pw=.232; float row=floor(p.y/pw); float f=fract(p.y/pw); float ox=h2(vec2(row,5.)).x*3.; float bx=(p.x+ox)/2.3; float bi=floor(bx),bf=fract(bx); vec2 hh=h2(vec2(row+40.,bi+9.)); float e=min(min(f,1.-f)*pw,min(bf,1.-bf)*2.3);
      float g=nz(vec2(p.x*.18+hh.x*3.,p.y*2.1+hh.y)).a, g2=nz(vec2(p.x*.4+hh.y*3.,p.y*6.)).a; vec3 s=mix(vec3(.58,.335,.175),vec3(.72,.46,.26),hh.x); s=mix(s,vec3(.64,.43,.30),hh.y*.5); s*=1.08-.22*smoothstep(.42,.7,g)-.09*smoothstep(.5,.75,g2); s*=.9+.2*n2.r;
      float nl=min(length(vec2((bf-.03)*2.3,(f-.25)*pw)),length(vec2((bf-.03)*2.3,(f-.75)*pw))); s*=mix(.45,1.,smoothstep(.012,.02,nl)); s*=mix(.72,1.04,smoothstep(.008,.035,e)); c=mix(vec3(.07,.035,.035),s,smoothstep(.004,.012,e)); h=.55+.3*smoothstep(.0,.03,e); grass=0.; }
    c*=1.-.35*smoothstep(.22,0.,abs(d+.0))*step(0.,d); }
  // tub apron: ring of cedar slats
  { float r=length(p-vec2(${F(T.x)},${F(T.z)})); if(r<1.42){ float a=atan(p.y-(${F(T.z)}),p.x-(${F(T.x)}))/6.2831853+.5; float ct=30.; float id=floor(a*ct),fa=fract(a*ct); vec2 hh=h2(vec2(id,77.)); float e=min(min(fa,1.-fa)*6.28318*r/ct,1.42-r)-.008; float g=nz(vec2(r*.3+hh.x,fa*.5+hh.y*4.)).a; vec3 s=mix(vec3(.50,.29,.155),vec3(.66,.43,.25),hh.x)*(1.08-.4*smoothstep(.45,.65,g)); s*=mix(.7,1.,smoothstep(0.,.03,e)); float m=smoothstep(0.,.012,e); c=mix(vec3(.09,.06,.04),s,m); h=.55+.25*m; grass=0.; } }
  // --- pool surrounds and floors
  float pe=min(ell(p,${V(LEVEL.pools[0])}),ell(p,${V(LEVEL.pools[1])})); float te=length(p-vec2(${F(T.x)},${F(T.z)}))-.72;
  { float ap=smoothstep(.62,.28,pe+wob*1.4); vor(p*3.1+n3.ra*.25,.85); vec2 hh=h2(vi); float e=bd/3.1; vec3 s=mix(vec3(.44,.42,.42),vec3(.72,.66,.58),hh.x)*(.8+.35*n4.a); s*=mix(.6,1.08,smoothstep(.0,.06,e)); float m=ap*smoothstep(.005,.03,e); c=mix(c,vec3(.17,.17,.12),ap*.7); c=mix(c,s,m*.95); h=mix(h,.5+.35*smoothstep(0.,.08,e),ap); grass*=1.-ap; }
  float sx=${LEVEL.streams.map(q => `abs(p.x-(${F(q.x)}))-${F(q.half)}`).reduce((a, b) => `min(${a},${b})`, '900.')}-.35*smoothstep(-4.7,-5.7,p.y);
  if(p.y>-6.4){ float bk=smoothstep(.34,.02,sx+wob*1.5); c=mix(c,vec3(.34,.27,.19)*(.8+.4*n4.a),bk*.85); grass*=1.-bk*.9; }
  { float fl=min(min(pe,te),(p.y>-6.4)?sx+.06:9.); if(fl<.03){ vor(p*4.6+n3.ra*.2,.9); vec2 hh=h2(vi+21.); vec3 s=mix(vec3(.36,.52,.50),vec3(.78,.80,.68),hh.x*.8); s=mix(s,vec3(.66,.50,.40),step(.82,hh.y)*.6); s*=mix(.55,1.,smoothstep(0.,.25,bd)); c=mix(c,s,smoothstep(.03,-.05,fl)); h=.4+.4*smoothstep(0.,.3,bd); grass=0.; } }
  // --- tiny clover, fallen petals, leaves
  { for(int i=0;i<2;i++){ float sc=i==0?3.4:4.7; vec2 q=p*sc+float(i)*7.7; vec2 id=floor(q); vec2 hh=h2(id+float(i)*31.); vec2 f=fract(q)-.2-.6*hh; float a=hh.x*40.; f=mat2(cos(a),-sin(a),sin(a),cos(a))*f; float d=length(f*vec2(1.,1.75)); float chL=smoothstep(6.5,1.,length(p-vec2(-9.6,-4.2))); float chR=smoothstep(5.,1.,length(p-vec2(10.2,-4.4))); float ch=${th === 'autumn' ? 'max(.34,max(chL,chR))' : th === 'winter' ? '-.03' : 'max(chL,chR)'};
      float on=step(h2(id+5.).y,ch*.75+.018); float pt=smoothstep(.15,.10,d)*on*step(0.02,min(pe,sx)); vec3 pc=${th === 'autumn' ? 'true' : th === 'night' ? 'false' : 'chR>chL'}?mix(vec3(.80,.24,.08),vec3(.86,.45,.10),hh.x):mix(vec3(.95,.50,.62),vec3(1.,.78,.82),hh.x); c=mix(c,pc,pt*.92); } }
${
  th === 'winter'
    ? `  // --- snow: deep on the lawn, swept off the paths, dusted along edges and joints
  { float drift=n1.r*.5+n2.a*.5; float soft=smoothstep(.0,.6,dt(p).g+wob*2.); float keep=1.-soft; vec3 sn=mix(vec3(.70,.79,.91),vec3(.93,.955,.98),smoothstep(.25,.7,drift+.25*(br-.5))); sn*=.955+.07*n4.a;
    float cov=max(soft,smoothstep(.5,.78,n3.a*.5+n2.r*.6)*.75*step(.02,keep)); float dk=rbx(p,vec2(${F(D.x)},${F(D.z)}),vec2(${F(D.hx)},${F(D.hz)}),.12); cov=mix(cov,smoothstep(-.35,.04,dk+wob)*.9,step(dk,.06)); cov=mix(cov,.25*smoothstep(.55,.8,n3.a),step(length(p-vec2(${F(T.x)},${F(T.z)})),1.42)); cov*=smoothstep(.02,.45,min(pe,te)+wob); cov*=smoothstep(-.12,.06,sx); cov=max(cov,smoothstep(-5.2,-5.7,p.y));
    ${LEVEL.thaw ? 'cov*=smoothstep(-.12,.28,max(abs(p.x)-9.05,max(-4.95-p.y,p.y-5.05))+wob*.8);' : ''}
    c=mix(c,sn,clamp(cov,0.,1.)); grass*=1.-.93*cov; h=mix(h,.7+.16*n3.r+.06*n4.r,cov); }
`
    : ''
}  // --- contact occlusion, cool-tinted
  float ao=D.b; ao=1.-(1.-ao)*(1.-.45*smoothstep(.22,-.02,abs(pe-.08)-.1)); c*=mix(vec3(1.),vec3(.40,.38,.55),ao);
  c*=mix(vec3(1.),vec3(.80,.86,.80),smoothstep(.55,.0,D.r));
  if(uMode>.5) gl_FragColor=vec4(grass*(1.-smoothstep(.3,.75,D.b)*.0),h,0.,1.); else gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),h);
}`;
};
export function bake(renderer, quality) {
  const W = [1536, 2048, 2816, 4096][quality],
    Hh = Math.round((W * DOM.h) / DOM.w);
  const fs = (w, h, mode, mips) => {
    const rt = new THREE.WebGLRenderTarget(w, h, {
      depthBuffer: false,
      generateMipmaps: mips,
      minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      anisotropy: mips ? (quality > 2 ? 16 : 8) : 1,
    });
    const m = new THREE.ShaderMaterial({
      uniforms: { uNoise: U.uNoise, uData: U.uData, uMode: { value: mode } },
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: LEVEL.city ? cityShader() : bakeShader(),
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
    });
    const s = new THREE.Scene(),
      q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
    q.frustumCulled = false;
    s.add(q);
    const old = renderer.getRenderTarget(),
      tm = renderer.toneMapping;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(rt);
    renderer.render(s, new THREE.Camera());
    renderer.setRenderTarget(old);
    renderer.toneMapping = tm;
    m.dispose();
    q.geometry.dispose();
    return rt;
  };
  const main = fs(W, Hh, 0, true);
  U.uGround.value = main.texture;
  U.uTexel = { value: new THREE.Vector2(1 / W, 1 / Hh) };
  const mw = 560,
    mh = Math.round((mw * DOM.h) / DOM.w),
    mr = fs(mw, mh, 1, false);
  const px = new Uint8Array(mw * mh * 4);
  renderer.readRenderTargetPixels(mr, 0, 0, mw, mh, px);
  mr.dispose();
  const grassAt = (x, z) => {
    const i = Math.floor(((x - DOM.x0) / DOM.w) * mw),
      j = Math.floor(((z - DOM.z0) / DOM.h) * mh);
    return i < 0 || j < 0 || i >= mw || j >= mh ? 0 : px[(j * mw + i) * 4] / 255;
  };
  return { rt: main, grassAt };
}
export function terrain(quality) {
  const xs = [],
    zs = [],
    flat = !!LEVEL.city;
  const k = [1.5, 1.2, 1, 0.8][quality];
  for (let x = -14; x < 14.2;) {
    xs.push(x);
    const q = near(x),
      s = Math.abs(x - q.x);
    x +=
      (s < q.half + 0.4 && s > q.half - 0.5
        ? 0.07
        : LEVEL.pools.some(p => Math.abs(x - p.x) < p.rx + 0.4)
          ? 0.12
          : flat
            ? 0.6
            : 0.24) * k;
  }
  for (let z = -13.8; z < (flat ? 8 : 7);) {
    zs.push(z);
    z += ((z > -4.7 && z < -2) || (z > 0.5 && z < 2.5) ? 0.1 : flat ? 0.45 : z < -5 && z > -7.5 ? 0.13 : 0.22) * k;
  }
  const nx = xs.length,
    nz = zs.length,
    id = new Int32Array(nx * nz).fill(-1),
    p = [],
    n = [],
    ix = [];
  const ed = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) ed[j * nx + i] = edgeDist(xs[i], zs[j]);
  const vert = (i, j) => {
    const q = j * nx + i;
    if (id[q] >= 0) return id[q];
    let x = xs[i],
      z = zs[j],
      e = ed[q];
    if (e < 0) {
      edgeDist(x, z);
      x = edgeDist.x;
      z = edgeDist.z;
      e = 0;
    }
    const d = 0.05;
    p.push(x, H(x, z, e), z);
    const gx = H(x + d, z) - H(x - d, z),
      gz = H(x, z + d) - H(x, z - d),
      l = Math.hypot(gx, 2 * d, gz);
    n.push(-gx / l, (2 * d) / l, -gz / l);
    return (id[q] = p.length / 3 - 1);
  };
  for (let j = 0; j < nz - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const a = ed[j * nx + i],
        b = ed[j * nx + i + 1],
        c = ed[(j + 1) * nx + i],
        d = ed[(j + 1) * nx + i + 1];
      if (Math.max(a, b, c, d) <= 0) continue;
      const A = vert(i, j),
        B = vert(i + 1, j),
        C = vert(i, j + 1),
        D = vert(i + 1, j + 1);
      ix.push(A, C, B, B, C, D);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setIndex(ix);
  return g;
}
export function groundMaterial() {
  const wet = LEVEL.theme === 'neon',
    m = new THREE.MeshStandardMaterial({ roughness: wet ? 0.55 : 0.9 });
  m.customProgramCacheKey = () => 'ground' + wet + !!LEVEL.slope + (RICH.on ? 'r' : '');
  m.onBeforeCompile = s => {
    for (const k of ['uTime', 'uNoise', 'uGlow', 'uGround', 'uData', 'uLamp', 'uTexel', 'uSunCol', 'uNight', 'uNeon'])
      s.uniforms[k] = U[k];
    if (RICH.on && wet) for (const k of ['uHist', 'uSSR', 'uVP']) s.uniforms[k] = RICH[k];
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vWP; uniform sampler2D uNoise,uGround,uData; uniform vec2 uTexel; uniform float uTime,uGlow,uNight; uniform vec3 uLamp,uSunCol;${wet ? ' uniform sampler2D uNeon;' : ''} ${DOM_GLSL} float gH;${RICH.on && wet ? SSR : ''}`,
      )
      .replace(
        '#include <color_fragment>',
        `vec2 guv=(vWP.xz-DOM.xy)/DOM.zw; vec4 gt=texture2D(uGround,guv); diffuseColor.rgb=gt.rgb*gt.rgb; gH=gt.a;
        { float wet=${LEVEL.slope ? '0.' : 'smoothstep(-.08,-.3,vWP.y)'}; diffuseColor.rgb*=mix(1.,.8,wet); float st=smoothstep(.75,.5,normalize(vNormal).y); }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `{ float hx=texture2D(uGround,guv+vec2(uTexel.x*1.5,0.)).a-texture2D(uGround,guv-vec2(uTexel.x*1.5,0.)).a; float hz=texture2D(uGround,guv+vec2(0.,uTexel.y*1.5)).a-texture2D(uGround,guv-vec2(0.,uTexel.y*1.5)).a; vec3 dn=(viewMatrix*vec4(-hx,0.,-hz,0.)).xyz; normal=normalize(normal+dn*1.5); }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `{ float gl=texture2D(uData,guv).a; float lm=dot(diffuseColor.rgb,vec3(.3,.6,.1)); totalEmissiveRadiance+=(mix(diffuseColor.rgb,vec3(1.35,1.,.8)*lm,.55)*1.2*mix(1.,.55,smoothstep(.0,.07,diffuseColor.g-diffuseColor.r))+.015)*uLamp*gl*uGlow;
        if(vWP.y<${LEVEL.slope ? '-9.' : '-.12'}&&vWP.z>-6.4){ vec2 cp=vWP.xz*.42; float a=texture2D(uNoise,cp+vec2(uTime*.021,uTime*.013)).b; float b=texture2D(uNoise,cp*1.23-vec2(uTime*.017,-uTime*.019)+.37).b; float ca=smoothstep(.2,.02,max(a,b)*.75+min(a,b)*.25); totalEmissiveRadiance+=vec3(.75,1.,.9)*(uSunCol*.35+uLamp*uGlow*.22)*ca*diffuseColor.rgb*1.6*smoothstep(-.12,-.35,vWP.y); } }${wet ? WET : ''}${wet && RICH.on ? WETSSR : ''}`,
      );
  };
  return m;
}
export function cliffs(bag) {
  const rows = [
    [-0.06, 0.03],
    [0.09, -0.05],
    [0.1, -0.2],
    [-0.04, -0.42],
    [0.12, -0.8],
    [0.3, -1.25],
    [0.1, -1.8],
    [0.34, -2.4],
    [0.55, -3.1],
    [0.2, -3.9],
  ];
  const n = loop.length,
    p = [],
    ix = [];
  const out = loop.map((q, i) => {
    const a = loop[(i + n - 2) % n],
      b = loop[(i + 2) % n],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      l = Math.hypot(dx, dz);
    return [-dz / l, dx / l];
  });
  const sgn = edgeDist(loop[0][0] + out[0][0] * 0.2, loop[0][1] + out[0][1] * 0.2) > 0 ? -1 : 1;
  rows.forEach(([o, y], r) => {
    for (let i = 0; i < n; i++) {
      const [x, z] = loop[i],
        ST = near(x);
      const st = z > 4 && Math.abs(x - ST.x) < ST.half + 0.01;
      let h = H(x, z, 0);
      if (r > 0 && st) h = Math.min(h, -0.46);
      const rr = r > 2 ? 1 : 0;
      const nn = fbm(x * 0.55, y * 0.35 + 3, z * 0.55, 3),
        nl = noise3(x * 1.4, y * 1.1, z * 1.4);
      let off =
        o * (1 + 0.3 * nn) +
        rr * (nn * 1.1 + nl * 0.28) * Math.min(1, -y * 0.55) -
        Math.min(Math.abs(x) > 10.6 && z > 0.5 ? 1 : 6.5, 1.0 * Math.max(0, -y - 0.7));
      if (st) off = Math.min(off, -0.02 + y * 0.02);
      p.push(x + out[i][0] * off * sgn, h + y * (r > 1 ? 1 : 1) + (r > 3 ? 0.3 * nl : 0), z + out[i][1] * off * sgn);
    }
  });
  for (let r = 0; r < rows.length - 1; r++)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        a = r * n + i,
        b = r * n + j,
        c = a + n,
        d = b + n;
      sgn > 0 ? ix.push(a, b, c, b, d, c) : ix.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  // make sure faces look outwards
  {
    const q = g.attributes.normal,
      i = 5 * n;
    if ((q.getX(i) * out[0][0] + q.getZ(i) * out[0][1]) * sgn < 0) {
      const a = g.index.array;
      for (let k = 0; k < a.length; k += 3) {
        const t = a[k + 1];
        a[k + 1] = a[k + 2];
        a[k + 2] = t;
      }
      g.computeVertexNormals();
    }
  }
  const moss = new THREE.Color('#6f9e4a'),
    rA = new THREE.Color('#b59c8c'),
    rB = new THREE.Color('#86788a');
  bag.add(g, null, {
    kind: KIND.rock,
    noShadow: true,
    jitter: 0,
    fn: (P, N, C) => {
      const s = noise3(P.x * 0.3, P.y * 1.6, P.z * 0.3) * 0.5 + 0.5;
      C.copy(rA).lerp(rB, clamp(s * 1.2 - 0.1));
      if (P.y > -0.25) {
        C.lerp(moss, 0.9);
        season.fn?.(C, P.x, P.y, P.z, N.y);
      }
      C.multiplyScalar(lerp(0.72, 1.05, sstep(-4, 0, P.y) * 0.4 + 0.6 * s));
    },
  });
}
