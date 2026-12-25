// The three silks, and the ribbons made of them: a glowing band, its halo, and the light it drops on the lawn below.
import * as THREE from 'three';
export const DYES = ['red', 'gold', 'blue'];
export const dyeOf = c => Math.max(0, DYES.indexOf(c));
/** For signs and sparks. */
export const HEX = { red: '#ff5a68', gold: '#ffc53d', blue: '#5aa2ff' };
export const RGB = [
  [1, 0.05, 0.12],
  [1, 0.5, 0.04],
  [0.09, 0.3, 1],
];
// Every color also has its own weave, so nobody needs to tell red from gold by color: red has light hems, gold has dots, blue has slanting stripes.
export const SILK = `vec3 dye(float c){ return c<.5?vec3(1.,.028,.085):c<1.5?vec3(1.,.46,.02):vec3(.045,.24,1.); }
vec3 dyeLight(float c){ return c<.5?vec3(1.,.66,.62):c<1.5?vec3(1.,.95,.74):vec3(.66,.88,1.); }
// q.x: metres along, q.y: across, -1..1. w: half the width in metres. 0 or 1, softly
// d: how much of q one pixel covers
float weave(float c,vec2 q,float w,vec2 d_){ float a=d_.x+d_.y*w+1e-4;
  if(c<.5) return smoothstep(.72-d_.y,.72+d_.y,abs(q.y));
  if(c<1.5){ vec2 d=vec2((fract(q.x/.34)-.5)*.34,q.y*w); return 1.-smoothstep(w*.5-a,w*.5+a,length(d)); }
  float f=abs(fract((q.x+q.y*w*1.1)/.4)-.5)*.4; return 1.-smoothstep(.062-a,.062+a,f); }
`;
export const LEAN = `const vec3 LEAN=vec3(0.,.755,.656);`; // towards the camera
const CAP = 72,
  WIDE = 0.15;
// where the silk is at t along the stretch: it hangs a touch, breathes, and shivers when it is plucked
const LIE = `attribute vec4 aA,aB,aC,aD; uniform float uTime;
vec3 lie(float t){ vec3 p=mix(aA.xyz,aB.xyz,t); vec3 d=aB.xyz-aA.xyz; float l=length(d)+1e-4; vec3 n=normalize(vec3(-d.z,0.,d.x)+1e-5); n*=n.z+n.x*.01<0.?-1.:1.; float e=sin(3.14159*clamp(t,0.,1.)); float k=min(1.,l/3.);
  float g=p.x*1.5+p.z*1.1, w=sin(g-uTime*1.9)*.05+sin(g*1.9-uTime*2.7)*.02; // one breeze for all, so two ribbons side by side never cross w*=e*k*aD.z;
  p.y+=w-e*l*.012; p+=n*w*.8; p+=(n*.75+vec3(0.,.6,0.))*e*aC.w*sin(uTime*46.+aD.y)*.13; return p; }`;
// how much of a ribbon steps back at a place, for somebody who sits behind it
const CALM = `uniform vec3 uRugs[6]; float calm(vec2 q){ float hush=0.; for(int i=0;i<6;i++) hush=max(hush,uRugs[i].z*(1.-smoothstep(.75,1.25,length((q-uRugs[i].xy-vec2(0.,.6))*vec2(1.,1.15))))); return hush; }`;
const VBAND = `${LIE} ${CALM} ${LEAN} varying vec2 vQ; varying float vC,vLit,vPulse,vGlint,vW,vA;
void main(){ float t=position.x,l=distance(aA.xyz,aB.xyz); vec3 p=lie(t),d=normalize(aB.xyz-aA.xyz+vec3(1e-5)); float s=mix(aA.w,aB.w,t);
  vec3 w=normalize(cross(d,LEAN)+vec3(1e-5,0.,0.)); vec3 u=normalize(cross(w,d)); float e=min(t,1.-t)*l; float o=p.x+p.z*.8,tw=(sin(o*1.15-uTime*1.1)*.75+sin(o*2.3+uTime*.8)*.3)*smoothstep(0.,.8,e)*aD.z*(d.x<0.?-1.:1.);
  w=w*cos(tw)+u*sin(tw); float g=mix(.42,1.,smoothstep(0.,.5,e)); float hush=calm(p.xz); vA=1.-hush; vW=aD.x*g*(1.-.45*hush); p+=w*position.y*vW;
  vQ=vec2(s,position.y); vC=aC.x; vLit=aC.y; vPulse=exp(-pow((s-aC.z)/.55,2.)); vGlint=tw; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const FBAND = `${SILK} varying vec2 vQ; varying float vC,vLit,vPulse,vGlint,vW,vA;
void main(){ vec3 c=dye(vC),h=dyeLight(vC); float k=weave(vC,vQ,vW,fwidth(vQ)); float sheen=pow(.5+.5*cos(vGlint*2.6+vQ.y*1.1-.4),5.); float edge=1.-.3*smoothstep(.75,1.,abs(vQ.y));
  vec3 o=mix(c*(.95+.35*sheen),h*.95,k*.82)*edge; o+=h*sheen*.12; o*=vLit; o+=(h+c)*vPulse*1.6; gl_FragColor=vec4(o,vA); }`;
const VHALO = `${LIE} ${CALM} varying vec3 vP; varying vec3 vCol; varying float vL,vK; ${SILK.split('\n')[0]} uniform float uFloor;
void main(){ float l=distance(aA.xyz,aB.xyz),r=position.z>.5?.95:.36; float x=mix(-r,l+r,position.x),t=x/max(l,.01); vec3 p=lie(t); vP=vec3(x,position.y*r,r); vL=l;
  float s=aA.w+x; float pulse=exp(-pow((s-aC.z)/.8,2.)); vCol=dye(aC.x)*(aC.y*.9+pulse*1.6);
  vec4 mv; if(position.z>.5){ vec3 d=aB.xyz-aA.xyz; d.y=0.; d=normalize(d+1e-5); vec3 n=vec3(-d.z,0.,d.x); p.y=.06; p+=n*position.y*r; mv=viewMatrix*vec4(p,1.); mv.z+=.3; vK=uFloor*aD.w; }
  else { vec3 a=(viewMatrix*vec4(lie(0.),1.)).xyz,b=(viewMatrix*vec4(lie(1.),1.)).xyz; vec2 d=normalize(b.xy-a.xy+1e-5); mv=viewMatrix*vec4(p,1.); mv.xy+=vec2(-d.y,d.x)*position.y*r; mv.z-=.12; vK=uFloor*1.1*(.3+.7*aD.w); }
  vK*=1.-.85*calm(p.xz); gl_Position=projectionMatrix*mv; }`;
const FHALO = `varying vec3 vP,vCol; varying float vL,vK; void main(){ float e=max(max(-vP.x,vP.x-vL),0.); float d=length(vec2(e,vP.y))/vP.z; float a=1.-min(d,1.); a=a*a*(vP.z>.5?1.:a); gl_FragColor=vec4(vCol*a*vK,0.); }`;

export function createSilk(root, quality) {
  const data = ['aA', 'aB', 'aC', 'aD'].map(k => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4);
      a.setUsage(THREE.DynamicDrawUsage);
      return [k, a];
    }),
    uni = {
      uTime: { value: 0 },
      uFloor: { value: 0.3 },
      uRugs: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) },
    };
  const strip = (n, rows, z = [0]) => {
    const g = new THREE.InstancedBufferGeometry(),
      p = [],
      ix = [];
    for (const k of z) {
      const o = p.length / 3;
      for (let i = 0; i <= n; i++) for (const y of rows) p.push(i / n, y, k);
      const m = rows.length;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m - 1; j++) {
          const a = o + i * m + j;
          ix.push(a, a + m, a + 1, a + 1, a + m, a + m + 1);
        }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    for (const [k, a] of data) g.setAttribute(k, a);
    g.instanceCount = 0;
    return g;
  };
  const band = new THREE.Mesh(
      strip([16, 24, 36, 48][quality], [-1, 0, 1]),
      new THREE.ShaderMaterial({
        uniforms: uni,
        vertexShader: VBAND,
        fragmentShader: FBAND,
        transparent: true,
        side: THREE.DoubleSide,
      }),
    ),
    halo = new THREE.Mesh(
      strip([4, 6, 10, 12][quality], [-1, 1], [0, 1]),
      new THREE.ShaderMaterial({
        uniforms: uni,
        vertexShader: VHALO,
        fragmentShader: FHALO,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
      }),
    );
  band.name = 'ribbons';
  halo.name = 'ribbon light';
  band.renderOrder = 1;
  halo.renderOrder = 3;
  for (const m of [band, halo]) {
    m.frustumCulled = false;
    root.add(m);
  }
  let n = 0;
  return {
    uni,
    begin: () => (n = 0),
    /** Where somebody sits, ribbons that pass in front of them are thinner and see-through. much: 0..1 */
    quiet: (k, q, much) => uni.uRugs.value[k].set(q.x, q.z, much),
    /** One straight stretch, from a to b. s: metres of ribbon before it. */
    stretch(ax, ay, az, bx, by, bz, s, color, lit, pulse, twang, seed, thin = 1, loose = 1, halo = 1) {
      if (n >= CAP) return s;
      const l = Math.hypot(bx - ax, by - ay, bz - az),
        [A, B, C, D] = data.map(q => q[1].array),
        j = n++ * 4;
      A[j] = ax;
      A[j + 1] = ay;
      A[j + 2] = az;
      A[j + 3] = s;
      B[j] = bx;
      B[j + 1] = by;
      B[j + 2] = bz;
      B[j + 3] = s + l;
      C[j] = color;
      C[j + 1] = lit;
      C[j + 2] = pulse;
      C[j + 3] = twang;
      D[j] = WIDE * thin;
      D[j + 1] = seed;
      D[j + 2] = loose;
      D[j + 3] = halo;
      return s + l;
    },
    end(T) {
      uni.uTime.value = T;
      band.geometry.instanceCount = halo.geometry.instanceCount = n;
      if (!n) return;
      for (const q of data) {
        q[1].clearUpdateRanges();
        q[1].addUpdateRange(0, n * 4);
        q[1].needsUpdate = true;
      }
    },
  };
}
