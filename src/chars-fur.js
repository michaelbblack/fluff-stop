// Shell fur: one instanced draw per animal, GPU bones, strands from a tiling 3D noise texture.
import * as THREE from 'three';
import { NB } from './chars-bake.js';
import { ss } from './chars-species.js';
import { RICH } from './render-rich.js';

const TAGS = [
  'torso',
  'arm',
  'paw',
  'leg',
  'foot',
  'head',
  'muzzle',
  'ear',
  'tail',
  'wool',
  'cap',
  'neck',
  'tuft',
  'wing',
  'shin',
  'web',
  'beard',
  'bridge',
];

// R: strand height (cones around jittered points), G: per-strand random, B: smooth lumps
export function furTexture(size, cells) {
  const N = size,
    d = new Uint8Array(N * N * N * 4),
    s = N / cells;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const R = 1.12 * s,
    r1 = Math.ceil(R);
  for (let cz = 0; cz < cells; cz++)
    for (let cy = 0; cy < cells; cy++)
      for (let cx = 0; cx < cells; cx++) {
        const px = (cx + rnd()) * s,
          py = (cy + rnd()) * s,
          pz = (cz + rnd()) * s,
          H = (0.62 + 0.38 * rnd()) * 255,
          id = (rnd() * 255) | 0,
          ix = px | 0,
          iy = py | 0,
          iz = pz | 0;
        for (let z = -r1; z <= r1; z++)
          for (let y = -r1; y <= r1; y++) {
            const dz = iz + z + 0.5 - pz,
              dy = iy + y + 0.5 - py,
              q = dz * dz + dy * dy;
            if (q > R * R) continue;
            const o = (((iz + z + N) % N) * N + ((iy + y + N) % N)) * N;
            for (let x = -r1; x <= r1; x++) {
              const dx = ix + x + 0.5 - px,
                l = q + dx * dx;
              if (l > R * R) continue;
              const v = H * (1 - Math.sqrt(l) / R),
                k = (o + ((ix + x + N) % N)) * 4;
              if (v > d[k]) {
                d[k] = v;
                d[k + 1] = id;
              }
            }
          }
      }
  const L = 6,
    lat = new Float32Array(L * L * L).map(rnd),
    f = new Int32Array(N),
    g = new Int32Array(N),
    w = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const u = (i / N) * L;
    f[i] = u | 0;
    g[i] = (f[i] + 1) % L;
    const t = u - f[i];
    w[i] = t * t * (3 - 2 * t);
  }
  let k = 2;
  for (let z = 0; z < N; z++)
    for (let y = 0; y < N; y++) {
      const a = f[z] * 36,
        b = g[z] * 36,
        c = f[y] * 6,
        e = g[y] * 6,
        wz = w[z],
        wy = w[y];
      for (let x = 0; x < N; x++, k += 4) {
        const X = f[x],
          Y = g[x],
          wx = w[x],
          m = q => lat[q + X] + (lat[q + Y] - lat[q + X]) * wx;
        const p = m(a + c) + (m(a + e) - m(a + c)) * wy,
          q = m(b + c) + (m(b + e) - m(b + c)) * wy;
        d[k] = (p + (q - p) * wz) * 255;
      }
    }
  const t = new THREE.Data3DTexture(d, N, N, N);
  t.format = THREE.RGBAFormat;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

export const ctxOf = (bk, v, c) => {
  const o = v * 3;
  c.x = bk.pos[o];
  c.y = bk.pos[o + 1];
  c.z = bk.pos[o + 2];
  c.nx = bk.nor[o];
  c.ny = bk.nor[o + 1];
  c.nz = bk.nor[o + 2];
  for (const t of TAGS) c.t[t] = 0;
  for (let i = 0; i < bk.tags.length; i++) c.t[bk.tags[i]] = bk.T[v * bk.tags.length + i];
  return c;
};
export function buildAttributes(bk, face) {
  const sp = bk.sp,
    n = bk.n,
    fur = new Float32Array(n * 4),
    mis = new Float32Array(n * 2),
    c = { t: {} },
    o = {},
    F = sp.groomFrom,
    g = new THREE.Vector3(),
    N = new THREE.Vector3();
  for (let v = 0; v < n; v++) {
    ctxOf(bk, v, c);
    sp.fur(c, o);
    let len = o.len;
    N.set(c.nx, c.ny, c.nz);
    // comb: face fur streams away from the nose, body fur back and down, limbs down
    const hd = c.t.head + c.t.muzzle + c.t.cap;
    g.set(0, -0.75, -0.55).multiplyScalar(1 - hd);
    if (hd > 0) {
      N.set(c.x - F[0], c.y - F[1], c.z - F[2]).normalize();
      N.y -= 0.25;
      g.addScaledVector(N, hd * 1.1);
      N.set(c.nx, c.ny, c.nz);
    }
    if (hd > 0.3) o.gain *= 1 - 0.45 * ss(-0.1, 0.6, c.ny);
    if (c.t.ear > 0.5) g.set(c.x * 0.3, 0.35, -0.2);
    if (c.t.beard > 0.4) g.set(0, -1.2, 0.35);
    if (c.t.tail > 0.4) g.set(0, 0.55, -0.45);
    if (c.t.wool + c.t.cap > 0.5) g.set(0, -0.35, 0);
    if (hd + c.t.neck > 0.3)
      for (const a of face.anchors) {
        const d = Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z),
          k = ss(a.r * 0.72, a.r * a.fall, d);
        if (k < 1) {
          len *= 0.1 + 0.9 * k;
          g.x += ((c.x - a.x) / d) * (1 - k) * 1.2;
          g.y += ((c.y - a.y) / d) * (1 - k) * 1.2;
          o.gain *= 0.25 + 0.75 * k;
        }
      }
    g.addScaledVector(N, -g.dot(N));
    fur[v * 4] = g.x;
    fur[v * 4 + 1] = g.y;
    fur[v * 4 + 2] = g.z;
    fur[v * 4 + 3] = len;
    mis[v * 2] = bk.ao[v] + (1 - bk.ao[v]) * c.t.ear * 0.8;
    mis[v * 2 + 1] = o.gain;
  }
  const A = (a, s, nrm = false) => new THREE.BufferAttribute(a, s, nrm);
  const bI = A(bk.bi, 4),
    bW = A(bk.bw, 4, true);
  return {
    index: A(bk.idx, 1),
    position: A(bk.pos, 3),
    normal: A(bk.nor, 3),
    aBI: bI,
    aBW: bW,
    aFur: A(fur, 4),
    aMis: A(mis, 2),
  };
}
export function buildCoat(bk, variant) {
  const n = bk.n,
    a = new Float32Array(n * 4),
    b = new Float32Array(n * 4),
    d = new Float32Array(n * 3),
    c = { t: {} },
    o = {},
    K = new Float32Array(9);
  for (let v = 0; v < n; v++) {
    ctxOf(bk, v, c);
    bk.sp.coat(c, o, variant);
    for (let k = 0; k < 9; k++) {
      const q = (k < 3 ? o.A : k < 6 ? o.B : o.C)[k % 3];
      K[k] = q * (1 - 0.19 * q);
    }
    a.set(K.slice(0, 3), v * 4);
    a[v * 4 + 3] = Math.max(-0.06, Math.min(0.06, o.f1));
    b.set(K.slice(3, 6), v * 4);
    b[v * 4 + 3] = Math.max(-0.06, Math.min(0.06, o.f2));
    d.set(K.slice(6), v * 3);
  }
  return {
    aA: new THREE.BufferAttribute(a, 4),
    aB: new THREE.BufferAttribute(b, 4),
    aC: new THREE.BufferAttribute(d, 3),
  };
}

export const SKIN = `
uniform mat4 uB[${NB}]; in vec4 aBI; in vec4 aBW;
mat4 skinM(){ return uB[int(aBI.x)]*aBW.x+uB[int(aBI.y)]*aBW.y+uB[int(aBI.z)]*aBW.z+uB[int(aBI.w)]*aBW.w; }`;
const FURV = `
uniform float uN,uWet,uFluff,uWool,uTime,uLong; uniform vec3 uWind; uniform highp sampler3D uFur;
in vec4 aFur; in vec2 aMis;
float lump(vec3 p){ return textureLod(uFur,p*(uWool>.5?1.05:.7),1.).b; }
float furLen(vec3 p){ float l=mix(uWool>.5?.62:.78,uWool>.5?1.5:1.2,lump(p)); float f=1.+uFluff*aMis.y*(uWool>.5?2.6:2.1); return aFur.w*uLong*l*mix(1.,.42,uWet)*f; }
vec3 furPos(mat4 sk,float h){ float L=furLen(position); float b=mix(uWool>.5?.25:.75,.28,uFluff); b=mix(b,1.1,uWet);
  vec3 d=normal*h*(1.-.28*h*b)+aFur.xyz*h*h*b*.8; vec3 p=(sk*vec4(position,1.)).xyz+mat3(sk)*d*L;
  p+=uWind*L*h*h; p.y-=L*h*h*(.12+.1*uFluff+.25*uWet); p.x+=sin(uTime*1.7+position.y*9.+position.z*5.)*L*h*h*.05; return p; }
// billowy shading for wool and fluff: tilt normals by the slope of the lumps
vec3 billow(){ float k=max(uWool*.7,uFluff)*(1.-uWet); if(k<.02) return normal; float e=.02,l=lump(position); vec3 g=vec3(lump(position+vec3(e,0.,0.))-l,lump(position+vec3(0.,e,0.))-l,lump(position+vec3(0.,0.,e))-l)/e; g-=normal*dot(g,normal); return normalize(normal-g*k*min(.09,furLen(position)*.9)); }`;

// the showpiece coat: every strand catches the light along its length, over a softer undercoat
const STRANDS = `
vec3 strand(vec3 L,vec3 N,vec3 V,vec3 lc,vec3 dif){ float nl=dot(N,L); vec3 H=normalize(L+V); vec3 t1=normalize(gT+N*(gId*.22-.18)),t2=normalize(gT+N*(gId*.26+.08)); float a=dot(t1,H),b=dot(t2,H); float s1=pow(sqrt(max(0.,1.-a*a)),90.),s2=pow(sqrt(max(0.,1.-b*b)),18.);
  float vis=saturate(nl*1.5+.2)*mix(.1,1.,gTip); return lc*gFurry*vis*(s1*vec3(.020)+s2*(dif*.13+.006)); }`;
export function furMaterial(tex, U, a2c) {
  const rich = RICH.on;
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  m.alphaToCoverage = a2c;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
${SKIN}${FURV}
in vec4 aA; in vec4 aB; in vec3 aC; out vec4 vA; out vec4 vCB; out vec3 vC; out vec4 vR; out vec2 vM; out vec3 vT;`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `mat4 sk=skinM(); vec3 objectNormal=normalize(mat3(sk)*billow()); float ht=max(0.,1.-float(gl_InstanceID)/max(1.,uN-1.)); float h=mix(.5*uFluff*min(1.,aMis.y),1.,ht);`,
      )
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed=furPos(sk,h); vA=aA; vCB=aB; vC=aC; vR=vec4(position,ht); vM=vec2(aMis.x,aFur.w); vT=normalize(normalMatrix*(mat3(sk)*(normal*(.75-.5*h)+aFur.xyz*(.5+h)+vec3(0.,.0001,0.))));`,
      )
      // all shells look up the shadow of the fur tips: no self-shadow acne between layers
      .replace('#include <worldpos_vertex>', `vec4 worldPosition=modelMatrix*vec4(furPos(sk,1.),1.);`);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform highp sampler3D uFur; uniform float uWet,uFluff,uWool,uHappy,uDens; uniform vec4 uCheek; uniform vec3 uBlush; in vec4 vA; in vec4 vCB; in vec3 vC; in vec4 vR; in vec2 vM; in vec3 vT; float gWetSpec,gId,gTip,gFurry; vec3 gT;${rich ? STRANDS : ''}`,
      )
      .replace(
        '#include <lights_physical_pars_fragment>',
        `#include <lights_physical_pars_fragment>
void RE_Direct_Fur(const in IncidentLight L,const in vec3 gp,const in vec3 N,const in vec3 V,const in vec3 cc,const in PhysicalMaterial m,inout ReflectedLight r){
  float w=.3; float d=saturate((dot(N,L.direction)+w)/(1.+w)); d=mix(d,d*d,.25); r.directDiffuse+=d*L.color*BRDF_Lambert(m.diffuseColor);
  // light glowing through the tips
  float back=pow(saturate(dot(-V,L.direction)*.5+.5),3.)*pow(1.-saturate(dot(N,V)),2.); r.directDiffuse+=back*L.color*m.diffuseColor*.35*vR.w;
  vec3 H=normalize(L.direction+V); r.directSpecular+=L.color*gWetSpec*pow(saturate(dot(N,H)),38.)*d;${rich ? ' r.directDiffuse+=strand(L.direction,N,V,L.color,m.diffuseColor);' : ''} }
#undef RE_Direct
#define RE_Direct RE_Direct_Fur`,
      )
      .replace(
        '#include <map_fragment>',
        `
  float h=vR.w; vec3 rp=vR.xyz*uDens;
  vec4 n1=texture(uFur,rp); vec4 n2=texture(uFur,rp*.31+.31);
  float st=n1.r; float wetS=n2.r*1.15; st=mix(st*(.62+.75*n2.r),wetS*.85+st*.25,uWet);
  if(uWool>.5) st=mix(st,n2.r*.9+st*.35,.65*(1.-uWet));
${rich ? ' vec4 n4=texture(uFur,rp*2.3+.17); st=mix(max(n1.r*(.42+1.05*n2.r),n4.r*.55),st,max(uWet,uWool*.5));' : ''}
  float thr=h*h*.42+h*.22; float bald=smoothstep(.007,.003,vM.y);
  float aw=max(fwidth(st),.02); float al=h<.001?1.:smoothstep(-aw,aw,st-thr); al*=1.-step(.001,h)*bald;
  if(al<${a2c ? '.06' : '.5'}) discard;
  diffuseColor.a=${a2c ? 'al' : '1.'};
  float j=(n1.g-.5)*.012+(n2.b-.5)*.02; vec3 c=mix(vA.rgb,vCB.rgb,smoothstep(-.006,.006,vA.w+j)); c=mix(c,vC,smoothstep(-.006,.006,vCB.w+j));
  vec3 q=vec3(abs(vR.x),vR.yz)-uCheek.xyz; float bl=smoothstep(uCheek.w,uCheek.w*.25,length(q)); c=mix(c,uBlush,bl*(.42+.28*uHappy));
  float furry=1.-bald; gId=n1.g; gTip=h; gFurry=furry*(1.-uWet)*(1.-.6*uWool); gT=normalize(vT); float lum=dot(c,vec3(.3,.6,.1));
  // roots deeper and more saturated, tips lighter
  vec3 root=c*mix(vec3(.62,.5,.5),vec3(.72,.62,.58),smoothstep(.1,.7,lum)); float tip=smoothstep(0.,.85,h+(n1.r-.4)*.35);
  c=mix(c,mix(root,c*(1.02+.08*h),tip),furry);
  c*=1.+furry*((n1.g-.5)*${rich ? '.30' : '.16'}+(n2.b-.5)*${rich ? '.20' : '.14'});
  c*=mix(vec3(.6,.44,.42),vec3(1.),vM.x);
  c=mix(c,c*c*.55+c*.33,uWet*.62*furry); gWetSpec=uWet*furry*.2*h*(.4+n2.r)*(.06+lum);
  c=mix(c,c*1.05+.015,uFluff*h*.8);
  diffuseColor.rgb=c;`,
      )
      .replace('#include <normal_fragment_maps>', `normal=normalize(normal+(vec3(n1.g,n2.g,n1.b)-.5)*.34*furry);`)
      .replace(
        '#include <opaque_fragment>',
        `
  outgoingLight+=reflectedLight.indirectDiffuse*vec3(.16,.02,-.06)*furry;
  float fr=pow(1.-saturate(dot(normalize(vNormal),normalize(vViewPosition))),2.6); outgoingLight*=1.+fr*(.55+.35*uFluff)*vR.w*furry*(1.-.65*lum);
#include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => 'plush' + a2c + rich;
  return m;
}
export function furDepthMaterial(U) {
  const m = new THREE.MeshDepthMaterial();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + SKIN + FURV)
      .replace('#include <begin_vertex>', 'vec3 transformed=furPos(skinM(),.3)-mat3(skinM())*normal*.008;');
  };
  m.customProgramCacheKey = () => 'plushDepth';
  return m;
}
export const skinnedMaterial = (m, U, key, vs = '', fsHead = '', fs = '', extra) => {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + SKIN + vs)
      .replace('#include <beginnormal_vertex>', 'mat4 sk=skinM(); vec3 objectNormal=normalize(mat3(sk)*normal);')
      .replace('#include <begin_vertex>', 'vec3 transformed=(sk*vec4(position,1.)).xyz;' + (vs ? 'pass();' : ''));
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + fsHead)
      .replace('#include <map_fragment>', fs);
    extra?.(s);
  };
  m.customProgramCacheKey = () => key;
  return m;
};
