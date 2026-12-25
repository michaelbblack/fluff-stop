// Signs on the ground and in the air, all drawn by two instanced quads. Ground: where a guest would lie, gold thread round a snug
// sleeper. Air: hearts, dream bubbles, and the little patchwork tile that says how much room somebody needs.
import * as THREE from 'three';
import { LIFT_GLSL } from './stage-quilt.js';

export const MARK = { ghost: 0, no: 1, gold: 2, almost: 3, star: 4, ring: 5, stitch: 6 },
  SIGN = { hearts: 0, tiles: 1, dream: 2, arrow: 3 };
const HEART = `float heart(vec2 q){ q.x=abs(q.x); q.y+=.42; if(q.y+q.x>1.) return length(q-vec2(.25,.75))-.3535; float a=max(q.x+q.y,0.)*.5; vec2 b=q-vec2(0.,1.); vec2 c=q-a; return sqrt(min(dot(b,b),dot(c,c)))*sign(q.x-q.y); }
float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
vec4 over(vec4 a,vec4 b){ return b+a*(1.-b.a); } // premultiplied
vec4 ink(vec3 c,float a){ return vec4(c*a,a); }
float star(vec2 q,float r){ const vec2 k1=vec2(.809016994,-.587785252),k2=vec2(-.809016994,-.587785252); q.x=abs(q.x); q-=2.*max(dot(k1,q),0.)*k1; q-=2.*max(dot(k2,q),0.)*k2; q.x=abs(q.x); q.y-=r; vec2 ba=.5*vec2(-k1.y,k1.x)-vec2(0,1); float h=clamp(dot(q,ba)/dot(ba,ba),0.,r); return length(q-ba*h)*sign(q.y*ba.x-q.x*ba.y); }
// three hearts nobody can mix up. 0 friend: pink. 1 pillow: white and woolly. 2 warm: orange, with a flame on top
float token(int i,vec2 q){ if(i==1){ vec2 c=q-vec2(0.,.12); return heart(q*1.02)/1.02-.02-.085*abs(sin(atan(c.y,c.x)*4.+.4)); }
 if(i==2){ float y=(q.y-.3)/.85; float f=max(abs(q.x-.09*sin(y*5.))-.34*(1.-y),-y); return min(heart(q*1.08+vec2(0.,.06))/1.08,f*.8); } return heart(q); }
vec3 tint(int i,float y){ y=smoothstep(-.4,.6,y); return i==0?mix(vec3(1.,.12,.30),vec3(1.,.45,.54),y):i==1?mix(vec3(.80,.78,1.),vec3(1.,.99,.96),y):mix(vec3(1.,.30,.02),vec3(1.,.80,.16),y); }
vec3 rim(int i){ return i==1?vec3(.17,.12,.42):vec3(.24,.03,.05); }
// a face where a heart is still missing: this is who could give it. 0 bunny, 1 duck, 2 sheep, 3 capybara
vec4 face(int s,vec2 q,float w){ vec2 m=vec2(abs(q.x),q.y); vec3 c=s==0?vec3(.95,.80,.78):s==1?vec3(1.,.72,.12):s==2?vec3(1.,.97,.92):vec3(.62,.33,.15); float d;
 if(s==3) d=box(q+vec2(0.,.08),vec2(.70,.60),.34); else d=length(q+vec2(0.,s==0?.26:.08))-(s==0?.58:.66);
 if(s==0) d=min(d,length((m-vec2(.27,.62))*vec2(1.,.42))-.19); if(s==3) d=min(d,length(m-vec2(.52,.52))-.16); if(s==2) d-=.09*abs(sin(atan(q.x,q.y)*3.5));
 vec4 o=ink(vec3(.20,.09,.07),smoothstep(.13+w,.13-w,d)); o=over(o,ink(c,smoothstep(w,-w,d)));
 if(s==2){ float f=length((q+vec2(0.,.12))*vec2(1.15,1.))-.42; o=over(o,ink(vec3(.42,.27,.30),smoothstep(w,-w,f))); }
 if(s==1) o=over(o,ink(vec3(.95,.36,.06),smoothstep(w,-w,length((q+vec2(0.,.26))*vec2(.62,1.))-.17)));
 if(s==3) o=over(o,ink(vec3(.36,.17,.09),smoothstep(w,-w,box(q+vec2(0.,.30),vec2(.36,.24),.2))));
 float eye=length(m-vec2(s==2?.17:.30,s==0?-.18:.10))-.095; return over(o,ink(s==2?vec3(1.,.95,.9):vec3(.13,.05,.05),smoothstep(w,-w,eye))); }`;
const GROUND_V = `attribute vec4 iBox,iCol,iMisc; varying vec2 p,vB; varying vec4 vC,vM; ${LIFT_GLSL}
void main(){ p=position.xz*2.*(iBox.zw+.45); vB=iBox.zw; vC=iCol; vM=iMisc; vec2 w=iBox.xy+p; gl_Position=projectionMatrix*viewMatrix*vec4(w.x,vC.a-.85+lift(w),w.y,1.); }`;
// iCol.a: 1 lies on the quilt, more floats above it. iMisc: kind, how far it has faded in, then
//   ghost: which hearts (1 friend, 2 pillow, 4 warm) + 8 x whose bed it is + 32 to show faces for missing hearts (-1 shows no hearts), how far the tucking in has come
//   gold, almost: 1 gold thread, 0 plain cotton. stitch: which way it slants, which end the giver is
const GROUND_F = `precision highp float; uniform float uTime; varying vec2 p,vB; varying vec4 vC,vM; ${HEART}
void main(){ int k=int(vM.x+.5); float d=box(p,vB-.05,.22),w=fwidth(p.x)+fwidth(p.y); vec4 o=vec4(0.); vec3 c=vC.rgb;
 float along=abs(p.x)/vB.x>abs(p.y)/vB.y?p.y*sign(p.x):-p.x*sign(p.y);
 if(k<2){ bool no=k==1; vec2 cell=abs(fract((p+vB)/1.2)-.5)*1.2; float seam=smoothstep(.035,.015,.6-max(cell.x,cell.y));
   float fill=smoothstep(w,-w,d); float hatch=smoothstep(.1,.16,abs(fract((p.x+p.y)*1.7)-.5));
   vec3 cloth=no?vec3(.23,.19,.30):vec3(1.,.90,.74);
   if(!no) o=over(o,ink(c,.62*exp(-max(d,0.)*6.)*(1.-fill))); // glow outside: only a spot that fits shines
   o=over(o,ink(cloth,fill*(no?.42+.24*(1.-hatch):.74)));
   if(!no&&vM.w>0.){ float at=(p.x+vB.x)/(2.*vB.x)+.02*sin(p.y*14.+uTime*7.); o=over(o,ink(mix(c,vec3(1.),.12),fill*.9*smoothstep(.02,-.02,at-vM.w*1.04))); } // the blanket being pulled over
   o=over(o,ink(no?vec3(.1):vec3(.55,.36,.24),fill*seam*.4*step(d,-.1)));
   float line=smoothstep(.085+w,.085-w,abs(d+.02)); o=over(o,ink(no?vec3(.27,.23,.35):c,line));
   if(!no){ o=over(o,ink(vec3(1.,.97,.90),smoothstep(.026+w,.026-w,abs(d-.085)))); }
   float dash=smoothstep(.024+w,.024-w,abs(d+.19))*smoothstep(.32,.24,abs(fract(along/.3-(no?0.:uTime*.8))-.5)); o=over(o,ink(no?vec3(.45,.40,.54):c,dash*.9));
   if(!no){ if(vM.z>-.5&&vM.w<=0.){ int z=int(vM.z+.5),have=z&7,sp=(z>>3)&3; bool faces=z>31,one=vB.x<.75&&vB.y<.75; float s=one?.52:min(.66,vB.x*.62); float beat=1.+.05*sin(uTime*6.);
     for(int i=0;i<3;i++){ if(sp==2&&i==1) continue; // a sheep is never on somebody else's pillow
       vec2 at=one?(i==0?vec2(0.,-.23):vec2(i==1?-.25:.25,.2)):vec2((float(i)-1.)*(sp==2?s*.7:s),.03); vec2 q=p-at; bool on=((have>>i)&1)==1; float u=s*(on?.52*beat:.44); q/=u; q.y/=-1.2; float h=token(i,q)*u;
       if(on){ o=over(o,ink(rim(i),smoothstep(.045+w,.045-w,h))); o=over(o,ink(tint(i,q.y),smoothstep(w,-w,h))); }
       else if(faces) o=over(o,face(i==0?sp:i+1,q*(one?.84:.88),w/u)*.78);
       else { o=over(o,ink(vec3(.42,.32,.30),.20*smoothstep(w,-w,h))); o=over(o,ink(vec3(.36,.24,.26),.9*smoothstep(.02+w,.02-w,abs(h)))); } } } }
   else { vec2 q=abs(p); float x=max(abs(q.x-q.y)*.707,max(q.x,q.y)-.42); o=over(o,ink(vec3(.10,.06,.14),smoothstep(.13+w,.13-w,x))); o=over(o,ink(vec3(.93,.90,.96),smoothstep(.075+w,.075-w,x))); } }
 else if(k==5){ float r=length(p),e=abs(r-(vB.x-.12)); float body=p.y<0.?smoothstep(.19,.32,abs(p.x)):1.; // behind the legs it stays behind the legs
   o=ink(vec3(.10,.05,.08),.55*smoothstep(.125+w,.125-w,e)); o=over(o,ink(vec3(1.,.96,.88),smoothstep(.098+w,.098-w,e))); o=over(o,ink(c,smoothstep(.074+w,.074-w,e))); o*=body; }
 else if(k==6){ vec2 a=vec2(-vB.x,-vB.y*vM.z),ba=-2.*a; float len=length(ba)+1e-4,h=clamp(dot(p-a,ba)/(len*len),0.,1.); vec2 q=p+vec2(0.,.3*(1.-(2.*h-1.)*(2.*h-1.))); h=clamp(dot(q-a,ba)/(len*len),0.,1.); float e=length(q-a-ba*h);
   float run=smoothstep(.62,.5,abs(fract(h*len/.26+uTime*1.6*vM.w)-.5)*1.7); float dot_=length(p-(vM.w>0.?-a:a))-.1;
   o=ink(c,.5*exp(-e*9.)); o.a*=.4; o=over(o,ink(vec3(.16,.05,.08),run*smoothstep(.078+w,.078-w,e))); o=over(o,ink(mix(c,vec3(1.),.08),run*smoothstep(.046+w,.046-w,e))); o=over(o,ink(vec3(.16,.05,.08),smoothstep(.04+w,.04-w,dot_))); o=over(o,ink(mix(c,vec3(1.),.08),smoothstep(w,-w,dot_))); }
 else if(k==4){ vec2 q=vec2(p.x,-p.y); float s=star(q,.27)-.04; o=ink(vec3(1.,.6,.15),.5*exp(-max(s,0.)*9.)); o.a*=.5; o=over(o,ink(vec3(.35,.12,.05),smoothstep(.05+w,.05-w,s))); o=over(o,ink(mix(vec3(1.,.55,.08),vec3(1.2,.95,.42),smoothstep(-.25,.25,q.y)),smoothstep(w,-w,s))); o=over(o,ink(vec3(1.,.97,.86),smoothstep(.016+w,.016-w,abs(s+.07)))); }
 else { float al=k==3?.5+.5*sin(uTime*5.):1.; float run=k==3?0.:uTime*.35; // gold thread, with a glint running along it
   float dash=smoothstep(.55,.45,abs(fract(along/.26-run)-.5)*1.5); float th=smoothstep(.040+w,.040-w,abs(d+.02)); float gl=pow(.5+.5*sin(atan(p.y,p.x)-uTime*1.7),14.);
   float a=th*(k==3?1.:.35+.65*dash); vec3 g=mix(vec3(.93,.84,.72),vec3(1.,.62,.16)*(1.15+gl*2.4),vM.z); o=over(o,ink(vec3(1.,.55,.14),vM.z*.34*exp(-abs(d)*6.5)*al)); o=over(o,ink(g,a*al)); o.a*=.55; }
 o*=vM.y; if(o.a<.004&&o.r<.004) discard; gl_FragColor=o; }`;
const AIR_V = `attribute vec4 iBox,iCol,iMisc; varying vec2 p; varying vec4 vC,vM; varying float vS;
void main(){ p=position.xz*2.; p.y=-p.y; vC=iCol; vM=iMisc; vS=iBox.w; vec4 mv=viewMatrix*vec4(iBox.xyz,1.); mv.xy+=p*abs(iBox.w); gl_Position=projectionMatrix*mv; }`;
// iMisc for hearts: kind, fade, which ones, which more are only promised (both as sums of 1, 2, 4). Tiles: across, down. Dream: which picture, how full the sleep is
const AIR_F = `precision highp float; uniform float uTime; varying vec2 p; varying vec4 vC,vM; varying float vS; ${HEART}
void main(){ int k=int(vM.x+.5); float w=fwidth(p.x)*1.1; vec4 o=vec4(0.); vec3 dark=vec3(.075,.026,.016),cream=vec3(1.,.93,.82);
 if(k==0){ int have=int(vM.z+.5),more=int(vM.w+.5),all=have|more,n=0; float t=float((all&1)+((all>>1)&1)+((all>>2)&1)),s=.66;
   for(int i=0;i<3;i++){ if(((all>>i)&1)==0) continue; bool fresh=((have>>i)&1)==0; float u=.46*(fresh?1.22+.1*sin(uTime*7.):1.); vec2 q=(p-vec2((float(n)-(t-1.)*.5)*s,-.05))/u; n++; float h=token(i,q)*u*.9;
     o=over(o,ink(fresh?vec3(1.):rim(i),smoothstep(.10+w,.10-w,h))); o=over(o,ink(rim(i),smoothstep(.06+w,.06-w,h))); o=over(o,ink(tint(i,q.y),smoothstep(w,-w,h))); } }
 else if(k==1){ vec2 n=floor(vM.zw+.5); float u=.36; vec2 b=n*u*.5; float d=box(p,b+.1,.16); o=ink(vec3(0.),.28*smoothstep(.16,0.,box(p+vec2(0.,.07),b+.1,.16)));
   o=over(o,ink(dark,smoothstep(.045+w,.045-w,d))); o=over(o,ink(cream,smoothstep(w,-w,d))); vec2 q=p+b; vec2 id=floor(q/u); if(id.x>=0.&&id.y>=0.&&id.x<n.x&&id.y<n.y){ vec2 c=fract(q/u)-.5; float e=box(c*u,vec2(u*.44),.06); vec3 cc=vC.rgb*(mod(id.x+id.y,2.)<.5?1.:.78); cc*=.86+.3*smoothstep(-.3,.45,c.y-c.x*.4); o=over(o,ink(cc,smoothstep(w,-w,e))); float st=smoothstep(.012+w,.012-w,abs(e+.045))*step(.0,sin((c.x+c.y)*38.)); o=over(o,ink(vec3(1.,.96,.88),st*.7)); } }
 else if(k==3){ // this way: somebody is behind there
   vec2 q=p*1.15; q.y+=.05*sin(uTime*5.); float d=max(abs(q.x)*.78-q.y*.62-.36,q.y-.42)-.1; o=ink(dark,.35*smoothstep(.3,0.,d)); o=over(o,ink(cream,smoothstep(.13+w,.13-w,d))); o=over(o,ink(vC.rgb,smoothstep(w,-w,d))); }
 else { // a dream: a soft cloud with a trail of puffs, and what they dream of
   float wob=.03*sin(uTime*1.3+vC.a*9.); vec2 q=p-vec2(.12,.2+wob); float d=length(q*vec2(.82,1.))-.44; for(int i=0;i<7;i++){ float a=float(i)*.8976+.3; d=min(d,length(q-vec2(cos(a)*.50,sin(a)*.36))-.2); }
   d=min(d,length(p-vec2(-.42,-.52-wob))-.11); d=min(d,length(p-vec2(-.62,-.78))-.065);
   o=ink(vec3(1.,.66,.25),.55*exp(-max(d,0.)*9.)); o.a*=.4; vec3 c=mix(vec3(.80,.72,.98),vec3(1.,.97,.93),smoothstep(-.5,.5,q.y+q.x*.2)); o=over(o,ink(c,.96*smoothstep(w,-w,d)));
   if(vM.z>.5){ float s=star(q,.34*(1.+.06*sin(uTime*3.))); s-=.03; o=over(o,ink(vec3(.55,.2,.02),smoothstep(.035+w,.035-w,s))); o=over(o,ink(mix(vec3(1.,.45,.05),vec3(1.,.82,.2),smoothstep(-.3,.3,q.y)),smoothstep(w,-w,s))); }
   else { float s=max(length(q)-.27,-(length(q-vec2(.13,.08))-.23)); o=over(o,ink(vec3(.42,.36,.85),smoothstep(w,-w,s))); } }
 o*=vM.y; if(o.a<.004&&o.r<.004) discard; gl_FragColor=o; }`;

class Quads {
  constructor(root, cap, vs, fs, uniforms, flat, order, through) {
    const g = (this.g = new THREE.InstancedBufferGeometry()),
      q = new THREE.PlaneGeometry(1, 1, flat ? 8 : 1, flat ? 6 : 1).rotateX(-Math.PI / 2);
    g.setAttribute('position', q.attributes.position);
    g.setIndex(q.index);
    this.cap = cap;
    this.n = 0;
    this.at = ['iBox', 'iCol', 'iMisc'].map(k => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(k, a);
      return a;
    });
    g.instanceCount = 0;
    this.m = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: vs,
      fragmentShader: fs,
      transparent: true,
      depthWrite: false,
      depthTest: flat && !through,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.Mesh(g, this.m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    root.add(this.mesh);
  }
  put(x, y, z, w, c, kind, fade, a = 0, b = 0, seed = 1) {
    if (this.n >= this.cap || fade < 0.01) return;
    const o = this.n++ * 4,
      [P, C, M] = this.at;
    P.array[o] = x;
    P.array[o + 1] = y;
    P.array[o + 2] = z;
    P.array[o + 3] = w;
    C.array[o] = c.r;
    C.array[o + 1] = c.g;
    C.array[o + 2] = c.b;
    C.array[o + 3] = seed;
    M.array[o] = kind;
    M.array[o + 1] = fade;
    M.array[o + 2] = a;
    M.array[o + 3] = b;
  }
  end() {
    this.g.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    if (this.n)
      for (const a of this.at) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, this.n * 4);
        a.needsUpdate = true;
      }
    this.n = 0;
  }
  dispose() {
    this.g.dispose();
    this.m.dispose();
  }
}
/** ground.put and top.put(x, z, half width, half depth, colour, MARK, fade, hearts, progress). air.put(x, y, z, size, colour, SIGN, fade, a, b, seed). Call end() on all of them every frame. */
export function createMarks(root, U) {
  const uniforms = { uTime: U.uTime, uBreath: U.uBreath };
  return {
    ground: new Quads(root, 40, GROUND_V, GROUND_F, uniforms, true, 3),
    // laid over everybody: the rings round the players, the threads from a heart to whoever gives it
    top: new Quads(root, 12, GROUND_V, GROUND_F, uniforms, true, 11, true),
    air: new Quads(root, 72, AIR_V, AIR_F, uniforms, false, 12),
  };
}
