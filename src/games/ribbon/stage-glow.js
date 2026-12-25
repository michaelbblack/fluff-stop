// Soft lights and small signs drawn as light: pools on the lawn, halos, rings, the moon over a sleeping pair. One draw call for them all.
import * as THREE from 'three';
export const GLOW = 0,
  RING = 1,
  REACH = 2,
  MOON = 3,
  PLATE = 4,
  ZED = 5,
  FLY = 6,
  SHAFT = 7;
const CAP = 340;
const VERT = `attribute vec4 aP,aC,aK; varying vec2 p; varying vec4 vC,vK;
void main(){ p=position.xy; vC=aC; vK=aK; float s=aP.w,c=cos(aK.y),n=sin(aK.y); vec2 q=vec2(p.x*c-p.y*n,p.x*n+p.y*c)*s; vec4 mv;
  if(aK.x>6.5){ mv=viewMatrix*vec4(aP.x+p.x*aK.z,aP.y*(p.y*.5+.5),aP.z,1.); mv.z-=.1; } else if(aK.w>.5){ mv=viewMatrix*vec4(aP.x+q.x,aP.y,aP.z-q.y,1.); mv.z+=.32; } else { mv=viewMatrix*vec4(aP.xyz,1.); mv.xy+=q; mv.z+=aK.w; }
  gl_Position=projectionMatrix*mv; }`;
const FRAG = `varying vec2 p; varying vec4 vC,vK;
float seg(vec2 q,vec2 a,vec2 b){ vec2 d=b-a; return length(q-a-d*clamp(dot(q-a,d)/dot(d,d),0.,1.)); }
void main(){ int k=int(vK.x+.5); float r=length(p),a=0.,add=1.; vec3 c=vC.rgb; float f=fwidth(r)*1.3+1e-4;
  if(k==0){ float g=max(0.,1.-r); a=g*g*(1.+vK.z*g*g*2.); }
  else if(k==1){ float w=vK.z; float d=abs(r-(1.-w*2.)); a=(1.-smoothstep(w-f,w+f,d))+.35*pow(max(0.,1.-abs(r-.92)*7.),2.); add=.55; }
  else if(k==2){ float an=atan(p.y,p.x); float dash=smoothstep(-.25,.15,cos(an*20.)); float d=abs(r-.95); a=(1.-smoothstep(.022-f,.022+f,d))*dash+.16*pow(clamp(r,0.,1.),5.)*step(r,.96); add=.7; }
  else if(k==3){ float d=max(length(p)-.62,.52-length(p-vec2(.3,.2))); a=1.-smoothstep(-f,f,d); float g=max(0.,1.-r); a=max(a,0.); c=mix(c*vec3(1.,.86,.7),c*1.15,smoothstep(.0,.16,-d)); a+=g*g*.3*(1.-a); add=.4; }
  else if(k==4){ float d=r-.86; a=1.-smoothstep(-f,f,d); c=mix(c,c*vec3(.86,.8,.95),smoothstep(.55,.86,r)); add=0.; }
  else if(k==5){ float d=min(seg(p,vec2(-.45,.5),vec2(.45,.5)),min(seg(p,vec2(.45,.5),vec2(-.45,-.5)),seg(p,vec2(-.45,-.5),vec2(.45,-.5)))); a=1.-smoothstep(.15-f,.15+f,d); add=.15; }
  else if(k==7){ float v=p.y*.5+.5; float w=mix(.95,.16,v); a=pow(max(0.,1.-abs(p.x)/w),1.5)*smoothstep(0.,.12,v)*(.35+.65*v); }
  else { a=exp(-r*r*5.)*.5*(1.-smoothstep(.7,1.,r))+exp(-r*r*42.); c*=.8+exp(-r*r*42.)*3.; }
  a*=vC.a; if(a<.002) discard; gl_FragColor=vec4(c*a,min(a,1.)*(1.-add)); }`;
export function createGlow(root) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const data = ['aP', 'aC', 'aK'].map(k => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(k, a);
    return a;
  });
  g.instanceCount = 0;
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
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
  mesh.name = 'lights';
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  root.add(mesh);
  let n = 0;
  const put = (kind, x, y, z, size, c, a, flat, turn, extra) => {
    if (n >= CAP || a <= 0.003 || size <= 0) return;
    const [P, C, K] = data.map(q => q.array),
      j = n++ * 4;
    P[j] = x;
    P[j + 1] = y;
    P[j + 2] = z;
    P[j + 3] = size;
    C[j] = c[0];
    C[j + 1] = c[1];
    C[j + 2] = c[2];
    C[j + 3] = a;
    K[j] = kind;
    K[j + 1] = turn;
    K[j + 2] = extra;
    K[j + 3] = flat;
  };
  return {
    begin: () => (n = 0),
    /** Lying on the lawn. */
    floor: (kind, x, z, size, c, a, turn = 0, extra = 0) => put(kind, x, 0.07, z, size, c, a, 1, turn, extra),
    /** Flat as well, but up in the air. */
    flat: (kind, x, y, z, size, c, a, turn = 0) => put(kind, x, y, z, size, c, a, 1, turn, 0),
    /** Facing the camera. near: how far it is pulled forward, up to 0.4. */
    face: (kind, x, y, z, size, c, a, near = 0, extra = 0, turn = 0) =>
      put(kind, x, y, z, size, c, a, near, turn, extra),
    /** A soft shaft of light from height y down to the lawn. */
    shaft: (x, y, z, wide, c, a) => put(SHAFT, x, y, z, 1, c, a, 0, 0, wide),
    end() {
      g.instanceCount = n;
      if (!n) return;
      for (const q of data) {
        q.clearUpdateRanges();
        q.addUpdateRange(0, n * 4);
        q.needsUpdate = true;
      }
    },
  };
}
