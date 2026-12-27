// Everything that glows in Neon Lane: things that came by belt, baths they were poured into, and whoever has had one.
import * as THREE from 'three';

export const MANY = 72,
  RING = 0, // a ring with rays round something that glows: you can tell it by its shape as well as by its light
  STAR = 1, // a small twinkle
  SOFT = 2; // plain light
const LIGHT_V = `attribute vec3 aL; varying vec2 vP; varying vec3 vC,vL; void main(){ vP=position.xy*2.; vC=instanceColor; vL=aL;
  vec4 m=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.); m.xy+=position.xy*length(instanceMatrix[0].xyz); m.z+=instanceMatrix[1].y; gl_Position=projectionMatrix*m; }`,
  LIGHT_F = `varying vec2 vP; varying vec3 vC,vL; uniform float uT; void main(){ float d=length(vP), a=atan(vP.y,vP.x), k=0.; vec3 c=vC;
  if(vL.y<.5){ float r=.56+.012*sin(uT*3.+vL.z), t=a+uT*.5+vL.z;
    float tube=smoothstep(.075,.02,abs(d-r)), ray=pow(.5+.5*cos(t*8.),7.)*smoothstep(.68,.72,d)*smoothstep(.98,.8,d+.12*(.5+.5*cos(t*4.)));
    k=pow(max(1.-d,0.),1.6)*.42+tube*.85+ray*.8; c=mix(c,vec3(1.),tube*.45+ray*.35); }
  else if(vL.y<1.5){ vec2 q=abs(vP); float s=max(0.,1.-(q.x*q.y*26.+d*1.25)); k=s*s*1.6+pow(max(1.-d,0.),5.)*.8; c=mix(c,vec3(1.),s*.6); }
  else { float s=max(1.-d,0.); k=s*s*(.5+.5*s); }
  gl_FragColor=vec4(c*k*vL.x,1.); }`,
  POOL_V = `attribute vec3 aL; varying vec2 vP; varying vec3 vC,vL; void main(){ vP=position.xz; vC=instanceColor; vL=aL; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
  // a line of light along the rim, ripples that shine from below, and a wave that runs outwards as it is poured in
  POOL_F = `varying vec2 vP; varying vec3 vC,vL; uniform float uT; void main(){ float d=length(vP); if(vL.x<.004) discard;
  float t=uT*.55+vL.z, front=vL.y; vec2 q=vP*3.1; for(int i=0;i<3;i++){ q+=vec2(sin(q.y*1.5+t*1.3),cos(q.x*1.6-t))*.42; }
  float web=pow(1.-abs(sin(q.x+q.y*.6)*cos(q.y-q.x*.5)),6.), in1=smoothstep(front,front-.16,d);
  float rim=smoothstep(.075,.018,abs(d-.945))*smoothstep(.0,.25,front-.75), wave=smoothstep(.13,.0,abs(d-front))*step(front,1.15);
  float k=(.16+.30*web+.30*smoothstep(.35,1.,d))*in1*smoothstep(1.,.96,d)+rim*1.15*(.9+.1*sin(uT*2.+vL.z))+wave*.9*smoothstep(1.02,.95,d);
  vec3 c=mix(vC,vec3(1.),rim*.4+wave*.4+web*.2); gl_FragColor=vec4(c*k*vL.x,1.); }`;
const additive = (vertexShader, fragmentShader, uT, more = {}) =>
  new THREE.ShaderMaterial({
    uniforms: { uT },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    ...more,
  });
/** Lights to put out anew every frame: start(), then add(...) for each, then done(). */
export function createLights(root, uT) {
  const g = new THREE.PlaneGeometry(1, 1),
    aL = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 3), 3),
    mesh = new THREE.InstancedMesh(g, additive(LIGHT_V, LIGHT_F, uT), MANY),
    M = new THREE.Matrix4(),
    C = new THREE.Color();
  g.setAttribute('aL', aL);
  mesh.setColorAt(0, C.set('#fff'));
  mesh.frustumCulled = false;
  mesh.renderOrder = 7;
  root.add(mesh);
  let n = 0;
  return {
    start() {
      n = 0;
    },
    /** near: how far it is drawn in front of where it is, or behind. */
    add(kind, x, y, z, size, color, k, seed = 0, near = 0.3) {
      if (n >= MANY || k < 0.01) return;
      mesh.setMatrixAt(n, M.makeScale(size, near, 1).setPosition(x, y, z));
      mesh.setColorAt(n, C.set(color));
      aL.setXYZ(n++, k, kind, seed);
    },
    done() {
      if (!n) this.add(SOFT, 0, -9, 0, 0.01, '#000', 0.02); // always something to draw, so that nothing is drawn for the first time mid-day
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = aL.needsUpdate = true;
    },
    dispose() {
      g.dispose();
      mesh.material.dispose();
      mesh.dispose();
    },
  };
}
/** The light in the water, one sheet for each pool. */
export function createPoolGlow(root, pools, water, uT) {
  const g = new THREE.RingGeometry(0.02, 1, 64, 6).rotateX(-Math.PI / 2),
    n = pools.length,
    aL = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3),
    mesh = new THREE.InstancedMesh(g, additive(POOL_V, POOL_F, uT), n),
    M = new THREE.Matrix4(),
    C = new THREE.Color(),
    state = pools.map(() => ({ k: 0, front: 0 }));
  g.setAttribute('aL', aL);
  pools.forEach((p, i) => {
    mesh.setMatrixAt(i, M.makeScale(p.rx, 1, p.rz).setPosition(p.x, water[i] + 0.03, p.z));
    mesh.setColorAt(i, C.set('#fff'));
    aL.setXYZ(i, 0, 0, i * 2.1);
  });
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  root.add(mesh);
  return {
    state,
    set(i, on, color, dt) {
      const s = state[i];
      if (on) {
        s.k = Math.min(1, s.k + dt * 5);
        s.front = Math.min(1.4, s.front + dt * 1.7);
        mesh.setColorAt(i, C.set(color));
        mesh.instanceColor.needsUpdate = true;
      } else if ((s.k = Math.max(0, s.k - dt * 1.3)) <= 0) s.front = 0;
      aL.setXYZ(i, s.k, s.front, i * 2.1);
      aL.needsUpdate = true;
    },
    dispose() {
      g.dispose();
      mesh.material.dispose();
      mesh.dispose();
    },
  };
}
