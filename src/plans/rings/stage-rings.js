// The rings over somebody's head, as one drawing: puffs of steam in a row, the one still on its way, and a snow crystal once all
// five are there. They can be counted by shape alone. Also the light a fire throws on the snow.
import * as THREE from 'three';
import { U } from '../../env-core.js';

const ROOM = 72;
export const PUFF = 0, // a ring of steam
  NEXT = 1, // the ring on its way: drawn round as far as it has come
  SLOT = 2, // a place that is still empty
  CRYSTAL = 3,
  GLOW = 4, // firelight on the ground
  HALO = 5; // and in the air about a candle

export function createSigns(scene) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new THREE.InstancedBufferAttribute(new Float32Array(ROOM * 4), 4),
    b = new THREE.InstancedBufferAttribute(new Float32Array(ROOM * 4), 4);
  for (const q of [a, b]) q.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iA', a);
  g.setAttribute('iB', b);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    // signs face the eye and stand in front of everything; firelight lies flat, a little above the snow
    vertexShader: `attribute vec4 iA,iB; varying vec2 q; varying vec4 vB;
      void main(){ q=position.xy; vB=iB; vec3 w=iA.xyz;
        if(iB.x>3.5&&iB.x<4.5){ w+=vec3(q.x,0.,-q.y)*iA.w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); vec4 n=projectionMatrix*viewMatrix*vec4(w+normalize(cameraPosition-w)*.16,1.); gl_Position.z=n.z/n.w*gl_Position.w; }
        else if(iB.x<3.5&&cameraPosition.y<4.) gl_Position=vec4(2.,2.,2.,1.); // not in photographs
        else { vec4 v=viewMatrix*vec4(w,1.); v.xy+=q*iA.w; gl_Position=projectionMatrix*v; if(iB.x<4.5) gl_Position.z=-.95*gl_Position.w; } }`,
    fragmentShader: `varying vec2 q; varying vec4 vB; uniform float uTime;
      const vec3 INK=vec3(.16,.27,.50),SHADE=vec3(.50,.66,.92),WHITE=vec3(1.);
      float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)); }
      void main(){ float r=length(q),t=atan(q.x,q.y),a=0.,add=0.; vec3 c=WHITE;
        float e=fwidth(q.x)*1.2;
        if(vB.x<.5){ // a puffy ring: lumps go round it slowly, light from above
          vec2 p=vec2(q.x,q.y/.9); r=length(p); t=atan(p.x,p.y);
          float l=.03*sin(t*5.+vB.w+uTime*.5)+.025*sin(t*8.-vB.w*2.-uTime*.35),w=.215+l,d=abs(r-.58)-w;
          vec2 n=normalize(p+1e-4)*(r-.58)/w; float up=clamp(dot(n,normalize(vec2(-.35,1.)))*.5+.5,0.,1.);
          c=mix(SHADE,WHITE,smoothstep(.0,.5,up)); c=mix(c,INK,smoothstep(-.02-e,-.02+e,d)); a=1.-smoothstep(.13-e,.13+e,d); a=max(a,.55*step(r,.5)); }
        else if(vB.x<1.5){ float k=fract(t/6.2831853+1.),on=smoothstep(vB.z+.012,vB.z-.012,k); float d=abs(r-.60);
          float ink=1.-smoothstep(.17-e,.17+e,d),fill=1.-smoothstep(.085-e,.085+e,d); c=mix(INK,WHITE,fill*on); a=ink*mix(.5,1.,on); }
        else if(vB.x<2.5){ float d=abs(r-.60); a=(1.-smoothstep(.26-e,.26+e,d))*.62; c=mix(WHITE,INK,smoothstep(.10-e,.10+e,d)); }
        else if(vB.x<3.5){ // six arms, folded into one
          float s=sin(vB.w),o=cos(vB.w); vec2 p=mat2(o,-s,s,o)*q*1.16; float k=atan(p.y,p.x),h=1.0471976; k=abs(mod(k+h*.5,h)-h*.5); p=length(p)*vec2(cos(k),sin(k));
          float d=min(seg(p,vec2(0.),vec2(.80,0.)),min(seg(p,vec2(.42,0.),vec2(.58,.20)),seg(p,vec2(.62,0.),vec2(.74,.13))));
          d=min(d,abs(length(p)-.24)); float ink=1.-smoothstep(.165-e,.165+e,d),fill=1.-smoothstep(.078-e,.078+e,d);
          c=mix(INK,mix(vec3(.72,.93,1.),WHITE,smoothstep(.7,.0,r)),fill); a=ink; float g=max(0.,1.-r); g*=g; vec3 gl=vec3(1.,.90,.55); c=mix(gl,c,a); a=max(a,g*.85*step(.0,g)); }
        else { float g=max(0.,1.-r); a=g*g*(3.-2.*g); c=vec3(1.,.56,.20); if(vB.x>4.5){ float h=max(0.,1.-r*2.6); a=a*.7+h*h*1.2; c=mix(c,vec3(1.,.82,.50),h); } add=1.; }
        a*=vB.y; if(a<.004) discard; gl_FragColor=vec4(c*a,a*(1.-add)); }`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'rings';
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  scene.add(mesh);
  let k = 0;
  return {
    /** p: how far round NEXT has come. seed: its own way of being lumpy, or how far the crystal has turned. */
    add(kind, x, y, z, size, strength, p = 0, seed = 0) {
      if (k >= ROOM || strength < 0.005) return;
      a.setXYZW(k, x, y, z, size);
      b.setXYZW(k, kind, strength, p, seed);
      k++;
    },
    done() {
      g.instanceCount = k;
      if (k)
        for (const q of [a, b]) {
          q.clearUpdateRanges();
          q.addUpdateRange(0, k * 4);
          q.needsUpdate = true;
        }
      k = 0;
    },
    dispose() {
      mesh.removeFromParent();
      g.dispose();
      mat.dispose();
    },
  };
}
