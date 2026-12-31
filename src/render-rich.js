// The showpiece picture. One drawing of the garden, then everything its depth can tell us: soft contact shadows,
// dappled light with beams to match, a lens that focuses, and a small copy of the frame for water to reflect.
import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { U, getNoiseTex } from './env-core.js';

/** What the showpiece tier has switched on. The shaders read these, so any of it can go without rebuilding anything. */
export const RICH = {
  on: false, // chosen at start: materials are built for it
  uHist: { value: null }, // last frame, half size, distance in alpha
  uSSR: { value: 0 },
  uVP: { value: new THREE.Matrix4() },
  uDapple: { value: 1 }, // how leafy the light is here
};

/** For water and wet stone: march a mirrored ray through last frame. rgb = what it met, a = how sure we are. */
export const SSR = `uniform sampler2D uHist; uniform float uSSR; uniform mat4 uVP;
vec4 ssr(vec3 p,vec3 d){ if(uSSR<.5) return vec4(0.); float s=.12,prev=0.; for(int i=0;i<24;i++){ vec4 c=uVP*vec4(p+d*s,1.); vec2 u=c.xy/c.w*.5+.5; if(u.x<0.||u.x>1.||u.y>1.||u.y<0.) break; float z=texture2D(uHist,u).a;
  if(c.w>z+.02){ if(c.w<z+.35+s*.22){ float a=prev,b=s; for(int k=0;k<4;k++){ float m=(a+b)*.5; vec4 e=uVP*vec4(p+d*m,1.); if(e.w>texture2D(uHist,e.xy/e.w*.5+.5).a+.02) b=m; else a=m; } vec4 e=uVP*vec4(p+d*b,1.); u=e.xy/e.w*.5+.5; vec2 q=min(u,1.-u); return vec4(min(texture2D(uHist,u).rgb,vec3(6.)),smoothstep(0.,.08,min(q.x,q.y))*smoothstep(7.,3.,s)); } }
  prev=s; s=s*1.16+.05; } return vec4(0.); }
`;

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const WORLD = `uniform sampler2D tDepth; uniform mat4 uInv; uniform vec2 uNF; varying vec2 vUv;
float lin(float d){ return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); }
vec3 world(vec2 u,float d){ vec4 p=uInv*vec4(vec3(u,d)*2.-1.,1.); return p.xyz/p.w; }`;
// the same pattern lights the ground and fills the beams, so every beam ends in its own patch of sun
const GOBO = `uniform sampler2D uNoise; uniform vec3 uSunDir; uniform float uTime;
float gobo(vec3 w){ vec2 q=w.xz-uSunDir.xz/max(uSunDir.y,.25)*w.y; vec2 b=vec2(sin(uTime*.31+q.y*.3),cos(uTime*.27+q.x*.3))*.012; float a=texture2D(uNoise,q*.031+vec2(uTime*.0017,uTime*.0009)).r, l=texture2D(uNoise,q*.085+b+.3).r; return smoothstep(.40,.62,a*.62+l*.38); }`;

const material = (uniforms, fragmentShader) =>
  new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VS,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });

export class RichPass extends Pass {
  constructor(scene, camera) {
    super();
    Object.assign(this, { scene, camera, level: 2, lens: 0, focus: 7, skip: false, fresh: false }); // skip: last frame's contact shadows and beams will do
    const half = (type = THREE.HalfFloatType) => {
      const t = new THREE.WebGLRenderTarget(8, 8, { type, depthBuffer: false });
      t.texture.minFilter = t.texture.magFilter = THREE.LinearFilter;
      return t;
    };
    this.main = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4 });
    this.main.depthTexture = new THREE.DepthTexture(8, 8, THREE.UnsignedIntType);
    this.small = half();
    this.air = half(THREE.UnsignedByteType);
    this.air2 = half(THREE.UnsignedByteType);
    const S = {
      tDepth: { value: this.main.depthTexture },
      uInv: { value: new THREE.Matrix4() },
      uNF: { value: new THREE.Vector2(1, 260) },
      uNoise: U.uNoise,
      uSunDir: U.uSunDir,
      uTime: U.uTime,
    };
    this.shared = S;
    this.copy = material(
      { ...S, tC: { value: this.main.texture } },
      `uniform sampler2D tC; ${WORLD} void main(){ gl_FragColor=vec4(min(texture2D(tC,vUv).rgb,vec3(24.)),lin(texture2D(tDepth,vUv).r)); }`,
    );
    // r: how open the spot is, g: beams of light on the way there
    this.sense = material(
      {
        ...S,
        uCam: { value: new THREE.Vector3() },
        uPx: { value: new THREE.Vector2() },
        uScale: { value: 1 },
        uBeams: { value: 1 },
      },
      `${WORLD} ${GOBO} uniform vec3 uCam; uniform vec2 uPx; uniform float uScale,uBeams;
      void main(){ float d=texture2D(tDepth,vUv).r; vec3 p=world(vUv,d); float z=lin(d); float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); float ao=1.;
        if(z<90.){ vec2 e=uPx; float dl=texture2D(tDepth,vUv-vec2(e.x,0.)).r,dr=texture2D(tDepth,vUv+vec2(e.x,0.)).r,db=texture2D(tDepth,vUv-vec2(0.,e.y)).r,dt=texture2D(tDepth,vUv+vec2(0.,e.y)).r;
          vec3 dx=abs(dl-d)<abs(dr-d)?p-world(vUv-vec2(e.x,0.),dl):world(vUv+vec2(e.x,0.),dr)-p, dy=abs(db-d)<abs(dt-d)?p-world(vUv-vec2(0.,e.y),db):world(vUv+vec2(0.,e.y),dt)-p; vec3 N=normalize(cross(dx,dy));
          float R=.42, sum=0.; float r=R*uScale/z; for(int i=0;i<14;i++){ float k=(float(i)+n)/14.; float a=(float(i)+n)*2.39996; vec2 u=vUv+vec2(cos(a),sin(a)*uPx.y/uPx.x)*r*k; vec3 v=world(u,texture2D(tDepth,u).r)-p; float l=dot(v,v); float f=max(0.,1.-l/(R*R)); sum+=f*f*max(0.,(dot(v,N)-.012-.0008*z)/(sqrt(l)+.02)); }
          ao=clamp(1.-sum*3.1/14.,0.,1.); }
        float beam=0.; if(uBeams>.01){ vec3 v=normalize(p-uCam); float t1=min(length(p-uCam),70.); float top=6.5; float t0=v.y<-.02?max(0.,(top-uCam.y)/v.y):max(0.,t1-26.); t0=max(t0,t1-26.); float L=t1-t0; if(L>0.){ for(int i=0;i<10;i++){ vec3 w=uCam+v*(t0+L*(float(i)+n)/10.); beam+=smoothstep(.45,1.,gobo(w))*smoothstep(-1.5,.6,w.y)*smoothstep(top,2.,w.y); } beam*=L/10.*.085*smoothstep(40.,29.,length(p-uCam)); } }
        gl_FragColor=vec4(ao,beam,0.,1.); }`,
    );
    this.blur = material(
      { ...S, tA: { value: null }, uDir: { value: new THREE.Vector2() } },
      `uniform sampler2D tA; uniform vec2 uDir; ${WORLD}
      void main(){ float z=lin(texture2D(tDepth,vUv).r); vec2 s=vec2(0.); float w=0.; for(int i=-3;i<=3;i++){ vec2 u=vUv+uDir*float(i); float q=exp(-abs(lin(texture2D(tDepth,u).r)-z)*5.)*(1.-abs(float(i))*.18)+1e-4; s+=texture2D(tA,u).rg*q; w+=q; } gl_FragColor=vec4(s/w,0.,1.); }`,
    );
    this.join = material(
      {
        ...S,
        tC: this.copy.uniforms.tC,
        tA: { value: this.air2.texture },
        tS: { value: this.small.texture },
        uSun: U.uSunCol,
        uSky: U.uSkyMid,
        uK: { value: new THREE.Vector3() }, // contact shadow, dapple, beams
        uLens: { value: new THREE.Vector3() }, // blur in pixels, focus, aspect
      },
      `uniform sampler2D tC,tA,tS; uniform vec3 uSun,uSky,uK,uLens; ${WORLD} ${GOBO}
      float coc(float z){ return clamp((z-uLens.y)/z*1.5,-.55,1.); }
      void main(){ float d=texture2D(tDepth,vUv).r,z=lin(d); vec3 c=min(texture2D(tC,vUv).rgb,vec3(24.)); vec2 a=texture2D(tA,vUv).rg; float near=smoothstep(80.,45.,z);
        float o=mix(1.,a.r,uK.x*near); 
        if(uLens.x>0.){ float m=coc(z); vec3 s=c; float w=1.; if(abs(m)>.03){ for(int i=0;i<30;i++){ float t=float(i)*2.39996,r=sqrt((float(i)+.5)/30.); vec2 u=vUv+vec2(cos(t),sin(t)*uLens.z)*r*abs(m)*uLens.x; vec4 q=texture2D(tS,u); float k=coc(q.a); k=smoothstep(r-.25,r+.05,abs(k)/max(abs(m),.02)); k*=1.+2.2*smoothstep(1.,3.,dot(q.rgb,vec3(.33))); s+=q.rgb*k; w+=k; } c=mix(c,s/w,smoothstep(.03,.10,abs(m))); } }
        c*=mix(vec3(.34,.26,.40),vec3(1.),o); 
        if(uK.y>.001){ float g=gobo(world(vUv,d)); c*=mix(1.,mix(.86,1.16,g),uK.y*near); c*=mix(vec3(1.),mix(vec3(.95,.98,1.08),vec3(1.05,1.01,.94),g),uK.y*near); }
        c=max(vec3(0.),mix(vec3(dot(c,vec3(.21,.72,.07))),c,1.+.24*near*uK.y)); // shade deepens colour, never greys it
        c+=uSun*max(0.,a.g-.05)*uK.z*(1.-.6*smoothstep(.4,1.4,dot(c,vec3(.33)))); gl_FragColor=vec4(c,1.); }`,
    );
    this.quad = new FullScreenQuad();
    U.uNoise.value ||= getNoiseTex();
  }
  setSize(w, h) {
    this.main.setSize(w, h);
    const a = Math.ceil(w / 2),
      b = Math.ceil(h / 2);
    for (const t of [this.small, this.air, this.air2]) t.setSize(a, b);
    this.w = w;
    this.fresh = false;
    this.h = h;
  }
  draw(r, m, to) {
    this.quad.material = m;
    r.setRenderTarget(to);
    this.quad.render(r);
  }
  render(r, writeBuffer) {
    const { camera: cam, shared: S } = this;
    RICH.uSSR.value = this.level > 0 && RICH.uHist.value ? 1 : 0;
    r.setRenderTarget(this.main);
    r.clear();
    r.render(this.scene, cam);
    RICH.uVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    S.uInv.value.copy(RICH.uVP.value).invert();
    S.uNF.value.set(cam.near, cam.far);
    // reflections look at this copy while the next frame is drawn
    RICH.uHist.value = null;
    this.draw(r, this.copy, this.small);
    RICH.uHist.value = this.small.texture;
    const sun = Math.max(0, 1 - U.uNight.value * 0.75) * RICH.uDapple.value,
      low = 1 - Math.min(1, Math.max(0, (U.uSunDir.value.y - 0.5) / 0.45)),
      beams = this.level > 1 ? sun * (0.35 + 0.65 * low) : 0;
    const q = this.sense.uniforms;
    q.uCam.value.setFromMatrixPosition(cam.matrixWorld);
    q.uPx.value.set(1 / this.w, 1 / this.h);
    q.uScale.value = cam.projectionMatrix.elements[0] * 0.5 || 1;
    q.uBeams.value = beams;
    const k = this.join.uniforms;
    if (this.level > 0 && !(this.skip && this.fresh)) {
      this.fresh = true;
      this.draw(r, this.sense, this.air);
      const b = this.blur.uniforms;
      b.tA.value = this.air.texture;
      b.uDir.value.set(2 / this.w, 0);
      this.draw(r, this.blur, this.air2);
      b.tA.value = this.air2.texture;
      b.uDir.value.set(0, 2 / this.h);
      this.draw(r, this.blur, this.air);
      k.tA.value = this.air.texture;
    }
    k.uK.value.set(this.level > 0 ? 1 : 0, sun, beams * 0.07);
    k.uLens.value.set(this.lens, this.focus, this.w / this.h);
    this.draw(r, this.join, this.renderToScreen ? null : writeBuffer);
  }
  dispose() {
    for (const t of [this.main, this.small, this.air, this.air2]) t.dispose();
  }
}
