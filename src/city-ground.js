// The ground of the city levels: outline, height, paving (baked like the garden's) and the coloured light that lies on wet stone.
import * as THREE from 'three';
import { LEVEL, floorAt } from './level.js';
import { DOM, DOM_GLSL, clamp, sstep } from './env-core.js';

const STREET = [
  [-14.4, -14.6],
  [14.4, -14.6],
  [14.4, 8],
  [-14.4, 8],
];
export const ROOF = { x: 10.7, z0: -9.4, z1: 6.2, lift: [-12.5, 0.95, 4.05], out: [12.9, 1.5, 4.3] };
const TOP = [
  [-10.7, -9.4],
  [10.7, -9.4],
  [10.7, 1.5],
  [12.9, 1.5],
  [12.9, 4.3],
  [10.7, 4.3],
  [10.7, 6.2],
  [0.72, 6.2],
  [0.72, 5.98],
  [-0.72, 5.98],
  [-0.72, 6.2],
  [-10.7, 6.2],
  [-10.7, 4.05],
  [-12.5, 4.05],
  [-12.5, 0.95],
  [-10.7, 0.95],
];
// the hall of the hotel ends where its front wall would stand
const HALL = [
  [-10.3, -6.3],
  [12, -6.3],
  [12, 5.9],
  [-10.3, 5.9],
];
export const cityLoop = () => ({ rooftop: TOP, hotel: HALL })[LEVEL.theme] || STREET;
export function cityH(x, z) {
  let y = LEVEL.slope ? floorAt(x, z) : 0;
  const st = LEVEL.streams[0],
    R = LEVEL.rails;
  if (R) y = -0.05 * sstep(R.half - 0.02, R.half - 0.1, Math.abs(x - R.x));
  if (st && (z > -6.4 || LEVEL.theme === 'neon')) y = -0.46 * sstep(st.half + 0.06, st.half - 0.02, Math.abs(x - st.x));
  for (const p of LEVEL.pools) {
    const q = Math.hypot((x - p.x) / p.rx, (z - p.z) / p.rz) / (p.kind === 'tub' ? 0.8 : 0.97);
    if (q < 1.1) {
      const k = sstep(1.04, 0.84, q);
      y += ((p.kind === 'tub' ? -0.4 : -0.62) - y) * k;
    }
  }
  return y;
}
const F = v => v.toFixed(3),
  V = p => `vec4(${F(p.x)},${F(p.z)},${F(p.rx)},${F(p.rz)})`;
// Each floor sets c (colour), h (height for the bump), with p the place, br/br2 brush noise, n1..n4 noise, D the edge/contact/lamp data.
const FLOORS = {
  rooftop: () => `
    { vec2 q=p/.82; vec2 id=floor(q),f=fract(q); vec2 hh=h2(id+3.); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*.82; float ck=mod(id.x+id.y,2.);
      vec3 s=mix(vec3(.72,.40,.25),vec3(.84,.63,.44),ck); s*=.93+.14*hh.x; vec2 g=abs(f-.5); float dia=g.x+g.y; s=mix(s,mix(vec3(.86,.68,.48),vec3(.64,.33,.21),ck),smoothstep(.215,.20,dia)*step(.5,ck)*.8); s=mix(s,vec3(.20,.50,.50),smoothstep(.115,.10,dia)*step(.5,ck)*.9);
      s*=.88+.16*br+.12*(n4.a-.5)+.1*(n2.r-.5); c=mix(vec3(.46,.33,.26),s,smoothstep(.012,.022,e)); h=.6+.2*smoothstep(.008,.045,e); }
    { float rim=D.r-1.18; if(rim<0.||p.y<-5.55){ vec4 w=plank(p.yx*vec2(1.,1.)+vec2(0.,7.),.24,2.6); c=w.rgb; h=w.a; float ln=smoothstep(.05,.02,abs(rim+.05))*step(-5.5,p.y)+smoothstep(.05,.02,abs(p.y+5.52))*step(0.,rim); c=mix(c,vec3(.86,.77,.63),min(ln,1.)*.95); } }`,
  square: () => `
    { // cobbles laid in fans, as in old squares
      float R=1.05; vec2 q=p; float row=floor(q.y/(R*.5)); vec2 best=vec2(0.); float bd0=9.; float rid=0.; for(int k=0;k<3;k++){ float rw=row+float(k); float ox=mod(rw,2.)*R*.5; vec2 cc=vec2((floor((q.x-ox)/R)+.5)*R+ox,rw*R*.5); float d=length(q-cc); if(d<R*.5+.03&&bd0>8.){ bd0=d; best=cc; rid=rw; } }
      vec2 v=q-best; float r=length(v)+n4.r*.012; float ri=floor(r/.105); float n=max(1.,floor(ri*4.2+1.)); float a=atan(v.y,v.x)/6.28318+.5; float ai=floor(a*n),fa=fract(a*n),fr=fract(r/.105); vec2 hh=h2(vec2(ri+best.x*7.,ai+best.y*13.)); float e=min(min(fa,1.-fa)*6.28318*max(r,.05)/n,min(fr,1.-fr)*.105);
      vec3 s=mix(vec3(.84,.68,.50),vec3(.93,.80,.63),hh.x); s=mix(s,vec3(.76,.50,.40),step(.82,hh.y)*.4); s=mix(s,vec3(.62,.64,.68),step(hh.y,.12)*.35); float tn=h2(vec2(rid,floor(best.x*2.))).x; s*=.94+.12*tn; s=mix(s,vec3(.72,.42,.34),smoothstep(4.5,4.,ri)*0.+step(3.5,ri)*step(ri,4.5)*.42);
      s*=.9+.14*br+.14*(n4.a-.5)+.12*(n2.r-.5); float m=smoothstep(.004,.016,e); c=mix(vec3(.50,.42,.36),s,mix(.5,1.,m)); h=.55+.22*smoothstep(0.,.03,e); }
    { // pavement in front of the shops and along the houses
      float sw=min(-(p.y+5.62),1e3); sw=max(sw,abs(p.x)-10.05); if(sw>0.){ vec2 q=vec2(p.x/.7,p.y/.7); q.x+=.5*mod(floor(q.y),2.); vec2 id=floor(q),f=fract(q); vec2 hh=h2(id+31.); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*.7; vec3 s=mix(vec3(.72,.66,.60),vec3(.82,.77,.70),hh.x)*(.9+.16*br); c=mix(vec3(.45,.40,.37),s,smoothstep(.006,.02,e)); h=.6+.2*smoothstep(.0,.04,e); c=mix(vec3(.88,.84,.77),c,smoothstep(.13,.16,sw)); } }
    { // tram lane: granite setts, a pale kerb, and studs along the edge where the tram stops
      float tx=p.x-(${F(LEVEL.rails.x)}),ax=abs(tx); float hw=${F(LEVEL.rails.half)}; if(ax<hw+.16){ vec2 q=vec2(tx/.21,p.y/.13); q.x+=.5*mod(floor(q.y),2.); vec2 id=floor(q),f=fract(q); vec2 hh=h2(id+57.); float e=min(min(f.x,1.-f.x)*.21,min(f.y,1.-f.y)*.13); vec3 s=mix(vec3(.40,.38,.42),vec3(.52,.49,.51),hh.x)*(.88+.2*br); c=mix(vec3(.24,.22,.25),s,smoothstep(.004,.018,e)); h=.5+.25*smoothstep(0.,.03,e); c=mix(c,vec3(.93,.87,.76)*(.92+.12*br),smoothstep(hw-.02,hw,ax)); }
      float sx=tx-hw-.36,sz=abs(p.y-(${F(LEVEL.stop.z)})); if(abs(sx)<.18&&sz<3.2){ vec2 q=fract(vec2(sx,p.y)/.12)-.5; float d=length(q); c=mix(vec3(.93,.70,.30),vec3(1.,.86,.50),smoothstep(.34,.22,d))*(.9+.16*br); h=.55+.3*smoothstep(.36,.2,d); c*=1.-.4*smoothstep(.02,.0,min(.18-abs(sx),3.2-sz)); } }`,
  neon: () => `
    { vec2 q=vec2(p.x/1.12,p.y/.56); q.x+=.5*mod(floor(q.y),2.); vec2 id=floor(q),f=fract(q); vec2 hh=h2(id+13.); float e=min(min(f.x,1.-f.x)*1.12,min(f.y,1.-f.y)*.56); vec3 s=mix(vec3(.29,.29,.43),vec3(.40,.38,.53),hh.x); s=mix(s,vec3(.28,.40,.52),step(.78,hh.y)*.6); s*=.88+.2*br+.14*(n4.a-.5); c=mix(vec3(.19,.17,.30),s,smoothstep(.006,.024,e)); h=.58+.18*smoothstep(0.,.05,e); 
      float bd1=smoothstep(.035,.02,abs(p.y+5.5)); c=mix(c,vec3(.30,.72,.74),bd1); }
    { float sx1=abs(p.x-(${F(LEVEL.streams[0].x)}))-${F(LEVEL.streams[0].half)}; if(sx1<.62){ vec2 q=vec2(sx1/.31,p.y/.31); vec2 id=floor(q),f=fract(q); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*.31; float ck=mod(id.x+id.y,2.); vec3 s=mix(vec3(.18,.42,.50),vec3(.56,.52,.64),ck)*(.9+.16*br); c=mix(vec3(.16,.15,.27),s,smoothstep(.006,.02,e)); h=.6+.2*smoothstep(0.,.03,e); } }`,
};
Object.assign(FLOORS, {
  // dry sand with the ripples of the wind, darker and smoother where the sea comes, and a boardwalk in front of the huts
  beach: () => `
    { float rip=nz(p*vec2(.35,2.2)+n1.ra*.25).a; float wetz=smoothstep(-.4,2.2,p.y+.5*(n1.r-.5)); c=mix(vec3(.93,.82,.60),vec3(.99,.91,.72),n2.r*.6+br*.4); c*=.95+.10*rip*(1.-wetz)+.05*(n4.a-.5); c=mix(c,c*vec3(.93,.90,.88),wetz*.6); h=.5+.22*rip*(1.-.7*wetz)+.06*n4.a;
      vec2 q=p/.33; vec2 id=floor(q),f=fract(q)-.5; vec2 hh=h2(id+5.); float d=length(f-(hh-.5)*.6); float sp=smoothstep(.07,.04,d)*step(.9,hh.x); c=mix(c,mix(vec3(1.,.96,.90),vec3(.86,.62,.52),hh.y),sp); h+=.15*sp;
      float in1=min(-5.3-p.y,p.y+6.8)+.04*(n3.a-.5); if(in1>0.){ vec4 w=plank(p.yx,.3,9.); c=mix(c,w.rgb,smoothstep(0.,.05,in1)); h=w.a; } }`,
  // small cream tiles with green stems that swing through them, gold where they cross, and water lilies between
  hotel: () => `
    { float sz=.118; vec2 q=p/sz; vec2 id=floor(q),f=fract(q); vec2 hh=h2(id+7.); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*sz; vec2 t=(id+.5)*sz; vec3 s=mix(vec3(.95,.85,.68),vec3(.99,.92,.78),hh.x);
      float w1=t.y-1.9-.62*sin(t.x*.95)-.16*sin(t.x*2.1+1.),w2=t.y-2.25+.62*sin(t.x*.95+.4)+.14*sin(t.x*1.7); vec3 GR=vec3(.24,.52,.43),PL=vec3(.56,.27,.44),GO=vec3(.90,.68,.32);
      s=mix(s,GR,step(abs(w1),.075)); s=mix(s,mix(GR,vec3(.45,.68,.55),.5),step(abs(w2),.07)); s=mix(s,GO,step(abs(w1),.14)*step(abs(w2),.14));
      vec2 lc=vec2(mod(t.x+1.65,3.307)-1.653,t.y-(mod(floor((t.x+1.65)/3.307),2.)<.5?3.3:.95)); float la=atan(lc.y,lc.x),lr=length(lc); float pet=.30+.13*abs(cos(la*4.)); s=mix(s,mix(vec3(.97,.72,.78),vec3(1.,.93,.90),step(lr,.24)),step(lr,pet)); s=mix(s,GO,step(lr,.11)); s=mix(s,PL,step(abs(lr-pet-.05),.055)*step(lr,.56));
      float bd=min(min(t.x+10.05,11.75-t.x),5.72-t.y); s=mix(s,GR,step(bd,.56)*step(.33,bd)); s=mix(s,mix(PL,GO,step(.5,fract((t.x+t.y)*1.06))),step(bd,.33)*step(.12,bd)); s=mix(s,GR,step(bd,.12));
      s*=.93+.12*hh.y+.05*(br-.5); c=mix(s*.55,s,smoothstep(.003,.012,e)); h=.55+.2*smoothstep(0.,.02,e); }`,
});
const PLAZA = {
  beach: ['vec3(.97,.90,.74)', 'vec3(.96,.62,.52)', 'vec3(.99,.80,.46)', 'vec3(.44,.74,.72)'],
  hotel: ['vec3(.95,.85,.68)', 'vec3(.56,.27,.44)', 'vec3(.90,.68,.32)', 'vec3(.24,.52,.43)'],
  rooftop: ['vec3(.92,.76,.54)', 'vec3(.80,.38,.27)', 'vec3(.95,.66,.30)', 'vec3(.24,.55,.55)'],
  square: ['vec3(.90,.82,.68)', 'vec3(.36,.55,.62)', 'vec3(.80,.46,.38)', 'vec3(.92,.72,.38)'],
  neon: ['vec3(.50,.44,.62)', 'vec3(.60,.27,.50)', 'vec3(.22,.50,.58)', 'vec3(.74,.50,.34)'],
};
const MOSAIC = {
  beach: ['vec3(.72,.62,.52)', 'vec3(.82,.73,.62)', 'vec3(.93,.88,.78)'],
  hotel: ['vec3(.24,.52,.43)', 'vec3(.50,.72,.60)', 'vec3(.97,.90,.76)'],
  rooftop: ['vec3(.16,.52,.56)', 'vec3(.42,.76,.74)', 'vec3(.93,.90,.80)'],
  square: ['vec3(.20,.42,.62)', 'vec3(.46,.68,.80)', 'vec3(.93,.90,.82)'],
  neon: ['vec3(.30,.22,.52)', 'vec3(.30,.60,.72)', 'vec3(.86,.62,.80)'],
};
const DECK = {
  beach: ['vec3(.74,.62,.48)', 'vec3(.86,.76,.62)'],
  hotel: ['vec3(.55,.33,.20)', 'vec3(.70,.47,.30)'],
  rooftop: ['vec3(.55,.33,.20)', 'vec3(.70,.47,.30)'],
  square: ['vec3(.60,.36,.21)', 'vec3(.74,.50,.31)'],
  neon: ['vec3(.52,.27,.20)', 'vec3(.68,.40,.28)'],
};
export function cityShader() {
  const T = LEVEL.pools[2],
    D = LEVEL.deck,
    A = LEVEL.photo.arch,
    th = LEVEL.theme,
    pz = PLAZA[th],
    mo = MOSAIC[th],
    dk = DECK[th],
    S0 = LEVEL.streams[0]; // no water runs through the square
  return `precision highp float; varying vec2 vUv; uniform sampler2D uNoise,uData; uniform float uMode; ${DOM_GLSL}
vec4 nz(vec2 p){ return texture2D(uNoise,p); }
vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float ell(vec2 p,vec4 e){ vec2 q=(p-e.xy)/e.zw; float l=length(q); return (l-1.)*min(e.z,e.w); }
float rbx(vec2 p,vec2 c,vec2 h,float r){ vec2 q=abs(p-c)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
vec4 plank(vec2 p,float pw,float len){ float row=floor(p.y/pw),f=fract(p.y/pw); float ox=h2(vec2(row,5.)).x*3.; float bx=(p.x+ox)/len,bi=floor(bx),bf=fract(bx); vec2 hh=h2(vec2(row+40.,bi+9.)); float e=min(min(f,1.-f)*pw,min(bf,1.-bf)*len);
  float g=nz(vec2(p.x*.18+hh.x*3.,p.y*2.1+hh.y)).a,g2=nz(vec2(p.x*.4+hh.y*3.,p.y*6.)).a; vec3 s=mix(${dk[0]},${dk[1]},hh.x); s*=1.06-.18*smoothstep(.42,.7,g)-.08*smoothstep(.5,.75,g2); s*=mix(.72,1.04,smoothstep(.008,.035,e)); return vec4(mix(s*.16,s,smoothstep(.004,.012,e)),.55+.3*smoothstep(0.,.03,e)); }
vec4 mosaic(vec2 p,float sz){ vec2 q=p/sz,id=floor(q),f=fract(q); vec2 hh=h2(id+17.); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*sz; vec3 s=mix(${mo[0]},${mo[1]},hh.x); s=mix(s,${mo[2]},step(.84,hh.y)*.8); return vec4(mix(${mo[2]}*.62,s*(.92+.16*hh.y),smoothstep(.006,.014,e)),.5+.3*smoothstep(0.,.02,e)); }
void main(){
  vec2 p=DOM.xy+vUv*DOM.zw; vec4 D=texture2D(uData,(p-DOM.xy)/DOM.zw); vec4 n1=nz(p*.07),n2=nz(p*.23+.3),n3=nz(p*.9),n4=nz(p*2.7+.1); float br=nz(p*vec2(.33,.9)).a,br2=nz(p.yx*vec2(.7,2.1)+.4).a; vec3 c=vec3(.5); float h=.5;
  ${FLOORS[th]()}
  // photo plaza: rings and rays round where the guests stand
  { vec2 pc=p-vec2(${F(A.x)},${F(A.z + 1.25)}); pc.x*=.86; float r=length(pc),a=atan(pc.y,pc.x)/6.2831853+.5; if(r<2.05){ float ri=floor(r/.41); float cnt=ri<1.?8.:ri<3.?16.:32.; float ai=floor(a*cnt),fa=fract(a*cnt),fr=fract(r/.41); float e=min(min(fa,1.-fa)*6.28318*max(r,.1)/cnt,min(fr,1.-fr)*.41); vec2 hh=h2(vec2(ri*7.+3.,ai+11.)); vec3 s=${pz[0]}; float ray=mod(ai,2.); s=ri<1.?mix(${pz[2]},${pz[0]},ray):ri<2.?mix(${pz[0]},${pz[1]},ray*.85):ri<3.?${pz[0]}:ri<4.?mix(${pz[3]},${pz[0]},ray):mix(${pz[1]},${pz[0]},.25); s*=(.93+.12*hh.x)*(.9+.18*br+.12*(n4.a-.5)); c=mix(s*.42,s,smoothstep(.006,.02,e)); h=.62+.2*smoothstep(0.,.04,e); c=mix(c,c*.5,smoothstep(2.0,2.05,r)); } }
  { float d=rbx(p,vec2(${F(D.x)},${F(D.z)}),vec2(${F(D.hx)},${F(D.hz)}),.12); if(d<0.){ vec4 w=plank(p,.232,2.3); c=w.rgb; h=w.a; } c*=1.-.35*smoothstep(.2,0.,abs(d))*step(0.,d); }
  // round the tub: a ring of tiles
  { float r=length(p-vec2(${F(T.x)},${F(T.z)})); if(r<1.42){ float a=atan(p.y-(${F(T.z)}),p.x-(${F(T.x)}))/6.2831853+.5; float ct=28.; float id=floor(a*ct),fa=fract(a*ct); float e=min(min(fa,1.-fa)*6.28318*r/ct,1.42-r); vec3 s=mix(${mo[1]},${mo[2]},mod(id,2.))*(.9+.16*br); c=mix(s*.35,s,smoothstep(.004,.016,e)); h=.55+.25*smoothstep(0.,.03,e); } }
  float pe=min(ell(p,${V(LEVEL.pools[0])}),ell(p,${V(LEVEL.pools[1])})),te=length(p-vec2(${F(T.x)},${F(T.z)}))-.72; float sx=${!S0 ? '9.' : `abs(p.x-(${F(S0.x)}))-${F(S0.half)}`};
  if(pe<${th === 'beach' ? '.0' : th === 'hotel' ? '.34' : '.66'}){ vec4 m=mosaic(p,.165); c=m.rgb*(.92+.14*br); h=m.a; c=mix(c,${mo[2]},smoothstep(${th === 'hotel' ? '.29,.30' : '.60,.62'},pe)); }
  ${th === 'rooftop' ? 'if(sx<.36&&p.y>-6.4){ vec4 m=mosaic(p,.18); c=m.rgb; h=m.a; c=mix(c,vec3(.90,.84,.72),smoothstep(.29,.30,sx)); }' : ''}
  { float fl=min(min(pe,te),sx+.04${th === 'rooftop' ? '+(p.y<-6.4?9.:0.)' : ''}); if(fl<.03){ vec4 m=mosaic(p+.07,.2); c=mix(m.rgb,vec3(.55,.80,.78),.35); h=m.a; } }
  float ao=D.b; ao=1.-(1.-ao)*(1.-.4*smoothstep(.2,-.02,abs(pe-.08)-.1)); c*=mix(vec3(1.),vec3(.44,.40,.56),ao); ${th === 'rooftop' ? 'c*=mix(vec3(1.),vec3(.72,.66,.76),smoothstep(.45,.0,D.r));' : ''}
  if(uMode>.5) gl_FragColor=vec4(0.,h,0.,1.); else gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),h);
}`;
}
// Coloured light from the signs, drawn out towards the viewer as wet ground does. lights: [x, z, colour, strength, width, length]
const N1 = 140,
  N2 = 109;
export function neonMap(lights) {
  const d = new Uint16Array(N1 * N2 * 4),
    hf = THREE.DataUtils.toHalfFloat,
    L = lights.map(([x, z, c, s = 1, w = 0.5, l = 3]) => {
      const k = new THREE.Color(c);
      return [x, z, k.r * s, k.g * s, k.b * s, w, l];
    });
  for (let j = 0; j < N2; j++)
    for (let i = 0; i < N1; i++) {
      const x = DOM.x0 + ((i + 0.5) / N1) * DOM.w,
        z = DOM.z0 + ((j + 0.5) / N2) * DOM.h;
      let r = 0,
        g = 0,
        b = 0;
      for (const q of L) {
        const dz = z - q[1],
          w = q[5] + Math.max(0, dz) * 0.09,
          dx = (x - q[0]) / w;
        if (dx > 2.6 || dx < -2.6 || dz < -0.6 || dz > q[6] * 3.5) continue;
        const k = Math.exp(-dx * dx * 1.2) * sstep(-0.6, 0.2, dz) * Math.exp(-Math.max(0, dz) / q[6]);
        r += q[2] * k;
        g += q[3] * k;
        b += q[4] * k;
      }
      const k = (j * N1 + i) * 4;
      d[k] = hf(clamp(r, 0, 2));
      d[k + 1] = hf(clamp(g, 0, 2));
      d[k + 2] = hf(clamp(b, 0, 2));
      d[k + 3] = hf(1);
    }
  const t = new THREE.DataTexture(d, N1, N2, THREE.RGBAFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
// the showpiece picture: puddles mirror the street itself
export const WETSSR = `{ float pud=smoothstep(.36,.70,texture2D(uNoise,vWP.xz*vec2(.16,.10)+.21).r+.3*(gH-.7)); vec3 v=normalize(cameraPosition-vWP); float a=texture2D(uNoise,vWP.xz*vec2(.5,.9)+uTime*vec2(.004,.012)).a-.5; vec4 S=ssr(vWP+vec3(0.,.03,0.),reflect(-v,normalize(vec3(a*.05,1.,a*.09)))); totalEmissiveRadiance+=S.rgb*S.a*(.06+.24*pud); }`;
export const WET = `{ float pud=smoothstep(.36,.70,texture2D(uNoise,vWP.xz*vec2(.16,.10)+.21).r+.3*(gH-.7)); vec4 sn=texture2D(uNoise,vWP.xz*vec2(.62,.05)+vec2(.3,uTime*.004)); vec2 wv=vec2((texture2D(uNoise,vWP.xz*vec2(.3,.55)+uTime*vec2(.003,.01)).a-.5)*.045,0.); vec3 ng=texture2D(uNeon,guv+wv).rgb*uGlow*(.35+1.5*smoothstep(.3,.72,sn.a)); totalEmissiveRadiance+=ng*(diffuseColor.rgb*.35+.05+.26*pud); }`;
