// A snow cloud passing over: first its shadow on the ground, then thick soft flakes inside it.
import * as THREE from 'three';
import { U } from '../../env-core.js';
import { BILLOW } from './snow.js';

// the edge down the middle is the very line the snow keeps to; the outer ones are only puffs
const EDGE = `float billow(float z){ return ${BILLOW.replaceAll('Z', 'z')}; } vec2 box(vec2 b,float z){ float e=billow(z); return b+e*vec2(step(abs(b.x),.5),step(abs(b.y),.5)); }`;

export function createCloud(scene, quality) {
  const uni = {
    uTime: U.uTime,
    uNoise: U.uNoise,
    uNight: U.uNight,
    uBox: { value: new THREE.Vector2(-9, 0) },
    uK: { value: 0 }, // shadow
    uFall: { value: 0 }, // flakes
  };
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 13).rotateX(-Math.PI / 2).translate(0, 0.05, 0.1),
    new THREE.ShaderMaterial({
      uniforms: uni,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.ZeroFactor,
      blendDst: THREE.SrcColorFactor,
      vertexShader:
        'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      // round billows along the edge, drifting a little, so it reads as a cloud and not as a box
      fragmentShader: `varying vec2 p; uniform float uTime,uK,uNight; uniform vec2 uBox; uniform sampler2D uNoise; ${EDGE}
      float puffs(float a,float t){ return abs(sin(a*1.35+t))*.42+abs(sin(a*2.9-t*.7+1.))*.16; }
      void main(){ float t=uTime*.10; vec2 b=box(uBox,p.y); vec2 c=vec2((b.x+b.y)*.5,.12),h=vec2((b.y-b.x)*.5+.05,4.95);
        vec2 q=h-abs(p-c); float d=min(q.x+puffs(p.y,t)-.12,q.y+puffs(p.x,-t)+.25); float n=texture2D(uNoise,p*.05+vec2(uTime*.006,0.)).r;
        float a=smoothstep(-.10,.42,d)*(.80+.4*(n-.35))*uK; vec3 k=mix(vec3(.36,.47,.76),vec3(.52,.56,.80),uNight); gl_FragColor=vec4(mix(vec3(1.),k,clamp(a,0.,1.)),1.); }`,
    }),
  );
  shade.renderOrder = 3;
  const N = [260, 420, 700, 1000][quality],
    g = new THREE.InstancedBufferGeometry(),
    seed = new Float32Array(N * 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  for (let i = 0; i < N * 4; i++) seed[i] = Math.random();
  g.setAttribute('iR', new THREE.InstancedBufferAttribute(seed, 4));
  g.instanceCount = N;
  const flakes = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: uni,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec4 iR; uniform float uTime,uFall; uniform vec2 uBox; ${EDGE} varying vec2 q; varying float vA;
      void main(){ q=position.xy; float v=1.1+iR.w*.8; float y=fract(iR.y-uTime*v/6.5)*6.5; float z=mix(-4.9,5.2,iR.z); vec2 b=box(uBox,z); vec3 c=vec3(mix(b.x,b.y,iR.x),y,z);
        c.x+=sin(uTime*(.7+iR.w)+iR.y*40.)*.28; c.z+=cos(uTime*(.5+iR.x)+iR.w*40.)*.2; float s=(.045+.07*iR.w*iR.w)*smoothstep(iR.y*.8,iR.y*.8+.2,uFall);
        vA=smoothstep(0.,.35,y)*smoothstep(6.5,5.2,y); vec4 m=viewMatrix*vec4(c,1.); m.xy+=position.xy*s; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec2 q; varying float vA; uniform float uNight; void main(){ float r=length(q); float a=smoothstep(1.,.35,r)*vA*.95; if(a<.01) discard; gl_FragColor=vec4(mix(vec3(.93,.96,1.),vec3(.72,.74,.95),uNight),a); }`,
    }),
  );
  flakes.renderOrder = 9;
  for (const m of [shade, flakes]) {
    m.frustumCulled = false;
    m.visible = false;
    scene.add(m);
  }
  return {
    clear() {
      uni.uK.value = uni.uFall.value = 0;
      shade.visible = flakes.visible = false;
    },
    update(dt, C) {
      const go = (u, to, rate) => (u.value += (to - u.value) * (1 - Math.exp(-dt * rate)));
      if (C) uni.uBox.value.set(C.x0, C.x1);
      // the shadow deepens as the ten seconds run out, and lifts with the last flakes
      const k = !C ? 0 : C.on ? (C.t > 6.6 ? 0.2 : 0.85) : 0.5 + 0.04 * Math.min(10, C.t);
      go(uni.uK, k, 1.8);
      go(uni.uFall, C?.on && C.t < 6.8 ? 1 : 0, C?.on ? 1.6 : 2.2);
      shade.visible = uni.uK.value > 0.01;
      flakes.visible = uni.uFall.value > 0.01;
    },
    dispose() {
      for (const m of [shade, flakes]) {
        m.removeFromParent();
        m.geometry.dispose();
        m.material.dispose();
      }
    },
  };
}
