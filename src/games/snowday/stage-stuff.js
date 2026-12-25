// What everything on the lawn is made of: packed snow, and the few coloured things pushed into it. One material for all of it.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, noise3 } from '../../env-core.js';

/**
 * Collects shapes into one geometry. Every point knows whether it is snow, whether it glows, whether it takes the scarf colour,
 * which eye it belongs to (so eyes can close) and how much it follows the head.
 */
export class Clay {
  constructor(pivot = 0) {
    this.pivot = pivot; // height of the neck
    this.p = [];
    this.n = [];
    this.c = [];
    this.s = [];
    this.h = [];
    this.i = [];
  }
  /** color: css or fn(k, x, y, z, out). o: { m, snow, emis, dye, eye: height it closes to, head: 0..1 or fn(k) } */
  add(geo, color, { m = null, snow = 0, emis = 0, dye = 0, eye = 0, head = 1 } = {}) {
    const P = geo.attributes.position,
      N = geo.attributes.normal,
      base = this.p.length / 3,
      v = new THREE.Vector3(),
      n = new THREE.Vector3(),
      nm = m && new THREE.Matrix3().getNormalMatrix(m),
      c = new THREE.Color(typeof color === 'string' ? color : '#fff');
    let mid = 0;
    if (eye) for (let k = 0; k < P.count; k++) mid += Math.abs(v.fromBufferAttribute(P, k).applyMatrix4(m).x) / P.count;
    for (let k = 0; k < P.count; k++) {
      v.fromBufferAttribute(P, k);
      n.fromBufferAttribute(N, k);
      if (m) {
        v.applyMatrix4(m);
        n.applyMatrix3(nm).normalize();
      }
      if (typeof color === 'function') color(k, v.x, v.y, v.z, c);
      this.p.push(v.x, v.y, v.z);
      this.n.push(n.x, n.y, n.z);
      this.c.push(c.r, c.g, c.b);
      const d = Math.abs(v.x) - mid; // a closed eye is an arc that smiles, a little lower on the outside
      this.s.push(snow, emis, dye, eye && eye + 0.025 - 0.35 * d - 9 * d * d);
      this.h.push(typeof head === 'function' ? head(k) : head, this.pivot);
    }
    if (geo.index) for (const k of geo.index.array) this.i.push(base + k);
    else for (let k = 0; k < P.count; k++) this.i.push(base + k);
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry(),
      f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3));
    g.setAttribute('normal', f(this.n, 3));
    g.setAttribute('color', f(this.c, 3));
    g.setAttribute('aS', f(this.s, 4));
    g.setAttribute('aH', f(this.h, 2));
    g.setIndex(this.i);
    return g;
  }
}

export function stuff() {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0,
    shadowSide: THREE.FrontSide,
  });
  m.onBeforeCompile = s => {
    for (const k of ['uNoise', 'uTime', 'uGlow', 'uSkyMid', 'uSunCol']) s.uniforms[k] = U[k];
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec4 aS,iF; attribute vec2 aH; attribute vec3 iDye; varying vec4 vS; varying vec3 vP; varying vec2 vGl;
        vec3 turn(vec3 p){ float a=iF.y*aH.x,b=iF.x*aH.x; float c=cos(a),d=sin(a); p.yz=vec2(p.y*c-p.z*d,p.y*d+p.z*c); c=cos(b); d=sin(b); p.xz=vec2(p.x*c+p.z*d,p.z*c-p.x*d); return p; }`,
      )
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=turn(normal);')
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed=position; vP=position; vS=aS; vGl=iF.zw; if(aS.w>0.) transformed.y=mix(aS.w,transformed.y,max(iF.w,.16)); { vec3 q=vec3(0.,aH.y,0.); transformed=turn(transformed-q)+q; }`,
      )
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb*=mix(vec3(1.),iDye,aS.z);');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec4 vS; varying vec3 vP; varying vec2 vGl; uniform sampler2D uNoise; uniform float uTime,uGlow; uniform vec3 uSkyMid,uSunCol;`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.42,.95,vS.x);')
      .replace(
        '#include <normal_fragment_maps>',
        `{ vec2 q1=vP.xy+vP.z*vec2(.63,-.44),q2=vP.yz+vP.x*vec2(-.52,.58),q3=vP.zx+vP.y*vec2(.47,.61); // slanted, so the grain never runs in lines
          vec3 a=vec3(texture2D(uNoise,q1*.5).r,texture2D(uNoise,q2*.5+.3).r,texture2D(uNoise,q3*.5+.6).r)-.5, b=vec3(texture2D(uNoise,q1*1.7).a,texture2D(uNoise,q2*1.7+.3).a,texture2D(uNoise,q3*1.7+.6).a)-.5; normal=normalize(normal+(a*.42+b*.32)*vS.x); }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `{ float nv=saturate(dot(normal,normalize(vViewPosition))),sn=step(.5,vS.x);
          float out1=step(.9,vS.y)*(1.-vGl.y); diffuseColor.rgb*=1.-.55*out1; // a lantern that is out, a closed eye
          totalEmissiveRadiance+=diffuseColor.rgb*vS.y*vGl.y*(.25+1.7*uGlow);
          totalEmissiveRadiance+=mix(vec3(.12,.05,.02),mix(diffuseColor.rgb,vec3(.8),.12)*vec3(1.,.64,.38),sn)*vGl.x*(.18+.82*nv*nv*nv); // lit from inside: warmest where you look deepest into it
          totalEmissiveRadiance+=mix(uSkyMid,vec3(.62,.80,1.),.6)*pow(1.-nv,2.2)*(.12+.15*min(vGl.x,1.))*sn; // and its edge stays cold and blue, as snow does
          vec3 w=floor(vP*26.); float dot3=smoothstep(.5,.2,length(fract(vP*26.)-.5)); float h=fract(sin(dot(w,vec3(127.1,311.7,74.7)))*43758.5); totalEmissiveRadiance+=dot3*sn*uSunCol*.3*step(.988,h)*pow(.5+.5*sin(uTime*(.6+h)+h*900.),3.); }`,
      );
  };
  m.customProgramCacheKey = () => 'snowstuff';
  return m;
}

/** Many of one shape: set(k, matrix, yaw, pitch, glow, open, dye), then done(count). */
export function crowd(scene, geo, mat, n, shadow = true) {
  const f = new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(1), 4),
    dye = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
  geo.setAttribute('iF', f);
  geo.setAttribute('iDye', dye);
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  for (const a of [mesh.instanceMatrix, f, dye]) a.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  let k = 0;
  return {
    mesh,
    add(m, yaw = 0, pitch = 0, glow = 0, open = 1, c = null) {
      if (k >= n) return;
      m.toArray(mesh.instanceMatrix.array, k * 16);
      f.setXYZW(k, yaw, pitch, glow, open);
      if (c) dye.setXYZ(k, c.r, c.g, c.b);
      k++;
    },
    /** After the last one of this frame. Only what is in use goes to the graphics card. */
    done() {
      mesh.count = k;
      mesh.visible = k > 0;
      if (k)
        for (const a of [mesh.instanceMatrix, f, dye]) {
          a.clearUpdateRanges();
          a.addUpdateRange(0, k * a.itemSize);
          a.needsUpdate = true;
        }
      k = 0;
    },
    dispose() {
      mesh.removeFromParent();
      mesh.dispose();
      geo.dispose();
    },
  };
}

/** A ball patted together by paws: round, but never perfect. */
export function lump(detail) {
  const g0 = new THREE.IcosahedronGeometry(1, detail);
  g0.deleteAttribute('uv');
  g0.deleteAttribute('normal');
  const g = mergeVertices(g0, 1e-4),
    p = g.attributes.position;
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k),
      y = p.getY(k),
      z = p.getZ(k),
      q = 0.985 + 0.05 * noise3(x * 1.6 + 3, y * 1.6, z * 1.6) + 0.022 * noise3(x * 4.2, y * 4.2 + 7, z * 4.2);
    p.setXYZ(k, x * q, y * q, z * q);
  }
  g.computeVertexNormals();
  g0.dispose();
  const c = new Clay().add(g, '#f4f8fd', { snow: 1, head: 0 }).build();
  g.dispose();
  return c;
}
