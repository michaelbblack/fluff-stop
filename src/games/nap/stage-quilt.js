// One big quilt: puffed patches, stitched seams, sinking under whoever lies on it, and breathing.
import * as THREE from 'three';
import { TINTS, tintOf } from './stage-beds.js';
import { getNoiseTex } from '../../env-core.js';
import { CELL, NX, NZ, X0, Z0 } from './grid.js';
import { paintQuilt } from './stage-cloth.js';

const EDGE = 0.3, // binding, metres
  MX = 0,
  MZ = Z0 + (NZ * CELL) / 2,
  HX = (NX * CELL) / 2 + EDGE,
  HZ = (NZ * CELL) / 2 + EDGE,
  TW = NX + 2,
  TH = NZ + 2;
const f = v => (v < 0 ? `(${v.toFixed(4)})` : v.toFixed(4));
/** How high the whole quilt is lifted by a breath. The same sum in JS and on the graphics card, so that sleepers ride along. */
export const LIFT = 0.36;
export const liftAt = (k, x, z) => {
  const a = 1 - ((x - MX) / (HX + 0.02)) ** 2,
    b = 1 - ((z - MZ) / (HZ + 0.02)) ** 2;
  return a > 0 && b > 0 ? k * LIFT * Math.sqrt(a * b) : 0;
};
export const LIFT_GLSL = `uniform float uBreath;
float lift(vec2 p){ vec2 q=(p-vec2(${f(MX)},${f(MZ)}))/vec2(${f(HX + 0.02)},${f(HZ + 0.02)}); vec2 a=max(vec2(0.),1.-q*q); return uBreath*${f(LIFT)}*sqrt(a.x*a.y); }`;
const HEIGHT = `${LIFT_GLSL}
uniform sampler2D uBed,uOwn; uniform vec4 uPaw[2]; uniform vec4 uPoke[4];
vec4 bed(vec2 p){ return texture2D(uBed,((p-vec2(${f(X0)},${f(Z0)}))/${f(CELL)}+1.)/vec2(${f(TW)},${f(TH)})); }
float puff(vec2 p){ vec2 c=(p-vec2(${f(X0)},${f(Z0)}))/${f(CELL)}; vec2 o=abs(p-vec2(${f(MX)},${f(MZ)}))-vec2(${f(HX - EDGE)},${f(HZ - EDGE)}); float m=max(o.x,o.y);
 if(m>0.){ float t=m/${f(EDGE)}*2.-1.; return .75*sqrt(max(0.,1.-t*t)); } // the rolled binding
 vec2 u=fract(c); u=4.*u*(1.-u); return pow(u.x*u.y,.36); }
float dent(vec2 p){ float d=1.; for(int i=0;i<2;i++) d*=1.-.85*uPaw[i].z*smoothstep(.62,.12,distance(p,uPaw[i].xy)); return d; }
float tall(vec2 p){ float sag=bed(p).r; float h=.028+.092*puff(p)*(1.-.72*sag)*dent(p); 
 for(int i=0;i<4;i++){ float d=distance(p,uPoke[i].xy),t=uPoke[i].z; h+=uPoke[i].w*sin(d*5.-t*13.)*exp(-d*1.1-t*3.6)*smoothstep(0.,.05,t); } return max(h,.012)+lift(p); }`;

export function createQuilt(root, { quality, uTime }) {
  const px = [1536, 2048, 2560, 4096][quality],
    per = [5, 8, 10, 12][quality],
    map = new THREE.CanvasTexture(paintQuilt(px, EDGE / CELL));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = quality > 1 ? 8 : 4;
  // a texel for each patch and a rim of empty ones: r how far it is pressed down, g how golden
  const bed = new Uint8Array(TW * TH * 4),
    now = new Float32Array(NX * NZ * 2),
    tex = new THREE.DataTexture(bed, TW, TH);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  // whose square it is: r the colour of the under-blanket, g on which sides it ends (1 left, 2 right, 4 far, 8 near), b how far it is laid out
  const own = new Uint8Array(TW * TH * 4),
    ownTex = new THREE.DataTexture(own, TW, TH);
  ownTex.needsUpdate = true;
  const U = {
    uOwn: { value: ownTex },
    uTint: { value: TINTS.map(c => c.clone()) },
    uGlow: { value: 0 }, // the whole quilt shines for a moment, 0..1
    uTime,
    uBed: { value: tex },
    uBreath: { value: 0 },
    uPaw: { value: [new THREE.Vector4(), new THREE.Vector4()] },
    uPoke: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 9, 0)) },
    uWave: { value: new THREE.Vector4(0, MZ, -1, 0) }, // a ring of light running outwards: middle, radius, strength
    uThread: { value: 0 }, // gold thread in every seam, 0..1
    uNz: { value: getNoiseTex() },
  };
  const g = new THREE.PlaneGeometry(
    HX * 2,
    HZ * 2,
    Math.round((HX * 2 * per) / CELL),
    Math.round((HZ * 2 * per) / CELL),
  );
  g.rotateX(-Math.PI / 2);
  g.translate(MX, 0, MZ);
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.92 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = `${HEIGHT}\nvarying vec2 vP; varying vec3 vW;\n${s.vertexShader}`
      .replace(
        '#include <beginnormal_vertex>',
        `float h0=tall(position.xz),hx=lift(position.xz+vec2(.1,0.))-lift(position.xz),hz=lift(position.xz+vec2(0.,.1))-lift(position.xz);
 vec3 objectNormal=normalize(vec3(-hx*10.,1.,-hz*10.)); vW=objectNormal; vP=position.xz;`,
      )
      .replace('#include <begin_vertex>', 'vec3 transformed=vec3(position.x,h0,position.z);');
    s.fragmentShader =
      `uniform float uTime,uThread,uGlow; uniform vec3 uTint[6]; uniform vec4 uWave; uniform sampler2D uNz; varying vec2 vP; varying vec3 vW;\n${HEIGHT}
float fine(vec2 p){ vec2 c=(p-vec2(${f(X0)},${f(Z0)})); vec2 u=mod(c,${f(CELL)}); vec2 e=min(u,${f(CELL)}-u); float b=bed(p).r;
  float n=texture2D(uNz,p*.21).r; // cloth gathers where the needle went through
  float k=(sin(c.x*31.+n*9.)*exp(-e.y*9.)+sin(c.y*31.+n*9.)*exp(-e.x*9.))*.010;
  return .115*puff(p)*(1.-.85*b)*dent(p)+k*(1.-b)+(n-.5)*.05+(texture2D(uNz,p*.8).a-.5)*.012; }\n` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 vec4 B=bed(vP); vec2 sc=vP-vec2(${f(X0)},${f(Z0)}); vec2 su=mod(sc,${f(CELL)}); vec2 se=min(su,${f(CELL)}-su); float aw=fwidth(vP.x)+.004;
 bool on=abs(vP.x-${f(MX)})<${f(HX - EDGE)}&&abs(vP.y-${f(MZ)})<${f(HZ - EDGE)};
 float weave=.94+.06*sin(vP.x*150.)*sin(vP.y*150.); diffuseColor.rgb*=mix(1.,weave,smoothstep(.02,.006,aw));
 // seams: a dark fold, and running stitches on either side of it
 float ds=min(se.x,se.y); float fold=on?smoothstep(.045,0.,ds):0.; diffuseColor.rgb*=1.-.55*fold;
 float along=se.x<se.y?vP.y:vP.x; float st=on?smoothstep(.016+aw,.016-aw*.2,abs(ds-.085))*smoothstep(.5+aw*6.,.5-aw*6.,abs(fract(along/.15)-.5)*1.55)*step(.085,max(se.x,se.y)):0.;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.87,.66),st*.9);
 // an under-blanket covers exactly the squares somebody lies on: patchwork showing means a free square
 vec4 O=texture2D(uOwn,(floor(sc/${f(CELL)})+1.5)/vec2(${f(TW)},${f(TH)})); float pad=0.;
 if(on&&O.b>.01){ int fl=int(O.g*255./16.+.5); vec2 e=vec2(min((fl&1)>0?su.x:9.,(fl&2)>0?${f(CELL)}-su.x:9.),min((fl&4)>0?su.y:9.,(fl&8)>0?${f(CELL)}-su.y:9.));
  float dm=e.x<.26&&e.y<.26?.26-length(.26-e):min(e.x,e.y); pad=O.b*smoothstep(.035-aw,.035+aw,dm); vec3 tint=uTint[int(O.r*255./40.+.5)];
  float a1=abs(fract((vP.x+vP.y)/.6)-.5)*.6,a2=abs(fract((vP.x-vP.y)/.6)-.5)*.6; vec3 cloth=tint*tint*(.60-.10*smoothstep(.035,0.,min(a1,a2))); float hem=smoothstep(.15+aw,.15-aw,dm); cloth=mix(cloth,tint*.80,hem); cloth*=1.-.45*smoothstep(.02,0.,abs(dm-.155));
  float hs=smoothstep(.014+aw,.014-aw*.2,abs(dm-.095))*smoothstep(.5+aw*6.,.5-aw*6.,abs(fract((e.x<e.y?vP.y:vP.x)/.15)-.5)*1.55); diffuseColor.rgb=mix(diffuseColor.rgb,cloth,pad); st=mix(st,hs*.55,pad); }
 // shade under sleepers and paws
 diffuseColor.rgb*=1.-.10*smoothstep(.15,1.,B.r);
 for(int i=0;i<2;i++) diffuseColor.rgb*=1.-.3*uPaw[i].z*smoothstep(.4,.1,distance(vP,uPaw[i].xy));`,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `vec3 geometryNormal_; { float e=.012; float a=fine(vP); vec3 w=normalize(vec3(vW.x-(fine(vP+vec2(e,0.))-a)/e,vW.y,vW.z-(fine(vP+vec2(0.,e))-a)/e)); geometryNormal_=normalize((viewMatrix*vec4(w,0.)).xyz); }
 vec3 normal=geometryNormal_; vec3 nonPerturbedNormal=normal;`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
 float wv=uWave.w*exp(-pow((distance(vP,uWave.xy)-uWave.z)*1.5,2.)); vec3 gold=vec3(1.,.62,.2);
 totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.42)*B.g*(.62+.12*sin(uTime*2.+vP.x))+gold*(st*(uThread*.75+B.g*.45)+wv*(.34+st*2.))+diffuseColor.rgb*vec3(1.,.72,.38)*uGlow;`,
        )
        .replace(
          '#include <opaque_fragment>',
          ' { float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.2); outgoingLight*=1.+.5*rim; }\n#include <opaque_fragment>',
        );
  };
  m.customProgramCacheKey = () => 'napquilt';
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  root.add(mesh);
  const last = new Int32Array(NX * NZ);
  let poke = 0;
  return {
    U,
    /** A soft landing: rings run through the filling. */
    poke(x, z, amp) {
      U.uPoke.value[(poke = (poke + 1) % 4)].set(x, z, 0, amp);
    },
    reset() {
      now.fill(0);
      bed.fill(0);
      own.fill(0);
      last.fill(0);
      ownTex.needsUpdate = true;
      tex.needsUpdate = true;
      U.uWave.value.set(0, MZ, -1, 0);
      for (const q of U.uPoke.value) q.set(0, 0, 9, 0);
    },
    update(dt, S, golden) {
      for (const q of U.uPoke.value) q.z += dt;
      const k = Math.min(1, dt * 7);
      let moved = false;
      for (let i = 0; i < NX * NZ; i++) {
        const id = S.cells[i],
          a = id ? 1 : 0,
          b = id ? golden(id) : 0,
          o = ((((i / NX) | 0) + 1) * TW + (i % NX) + 1) * 4;
        if (id && id !== last[i]) {
          const q = S.byId[id].spot,
            c = i % NX,
            r = (i / NX) | 0;
          last[i] = id;
          own[o] = tintOf(S.byId[id]) * 40;
          own[o + 1] = 16 * ((c === q.c) + 2 * (c === q.c + q.w - 1) + 4 * (r === q.r) + 8 * (r === q.r + q.h - 1));
          now[i * 2] = Math.min(now[i * 2], 0.3); // another blanket is spread, not the old one kept
          moved = true;
        }
        if (Math.abs(now[i * 2] - a) + Math.abs(now[i * 2 + 1] - b) < 0.004) continue;
        now[i * 2] += (a - now[i * 2]) * k;
        now[i * 2 + 1] += (b - now[i * 2 + 1]) * k * 0.6;
        own[o + 2] = Math.round(Math.min(1, now[i * 2] * 1.3) * 255);
        bed[o] = Math.round(now[i * 2] * 255);
        bed[o + 1] = Math.round(now[i * 2 + 1] * 255);
        moved = true;
      }
      if (moved) tex.needsUpdate = ownTex.needsUpdate = true; // two tiny pictures, and only while somebody settles or gets up
    },
    dispose() {
      g.dispose();
      m.dispose();
      map.dispose();
      tex.dispose();
      ownTex.dispose();
    },
  };
}
export const BOUNDS = { MX, MZ, HX, HZ };
