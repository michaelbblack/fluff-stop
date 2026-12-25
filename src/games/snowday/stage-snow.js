// The lawn of snow: one soft surface over the grass, shaped by S.snow. Trails, paw prints and the players' rings are drawn in it.
import * as THREE from 'three';
import { U } from '../../env-core.js';
import { BED, CELL, H, TERRACE, W, X0, Z0 } from './snow.js';

const PAD = 3, // cells of untouched snow all round, so the edge of the lawn meets the snowy banks
  TW = W + PAD * 2,
  TH = H + PAD * 2;
const PW = 512, // the paw print map covers the lawn at 3.5 cm a dot
  PH = 288,
  PX = 18,
  PZ = 10.125,
  PZ0 = -4.95;
export const DEEP = 0.17;

// Under the terrace there is never snow. Its cells copy the nearest real one, and the round edge is cut in the shader,
// otherwise the oval would show the squares of the grid.
const NEAR = new Uint16Array(W * H);
for (let j = 0; j < H; j++)
  for (let i = 0; i < W; i++) {
    let best = j * W + i,
      d = 99;
    if (!BED[best])
      for (let v = Math.max(0, j - 9); v < Math.min(H, j + 10); v++)
        for (let u = Math.max(0, i - 9); u < Math.min(W, i + 10); u++) {
          const q = Math.hypot(u - i, v - j);
          if (BED[v * W + u] && q < d) {
            d = q;
            best = v * W + u;
          }
        }
    NEAR[j * W + i] = best;
  }

const F = v => v.toFixed(4);
const FIELD = `uniform sampler2D uSnowT,uPrint,uNoise; uniform vec4 uPl[2]; uniform vec3 uPc[2];
// smooth all the way through: a cubic spline over the cells, in four looks
float cells(vec2 p){ vec2 c=(p-vec2(${F(X0 - PAD * CELL)},${F(Z0 - PAD * CELL)}))/${F(CELL)}-.5; vec2 i=floor(c),f=c-i,g=1.-f;
  vec2 w0=g*g*g/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w2=(4.-6.*g*g+3.*g*g*g)/6.,w3=f*f*f/6.; vec2 a=w0+w1,b=w2+w3; vec2 s=1./vec2(${TW}.,${TH}.),o=(i-.5+w1/a)*s,q=(i+1.5+w3/b)*s;
  return (texture2D(uSnowT,o).r*a.x+texture2D(uSnowT,vec2(q.x,o.y)).r*b.x)*a.y+(texture2D(uSnowT,vec2(o.x,q.y)).r*a.x+texture2D(uSnowT,q).r*b.x)*b.y; }
float cover(vec2 p,vec4 n){ float s=cells(p); s+=(n.a-.5)*1.1*s*(1.-s); float e=length(p/vec2(${F(TERRACE.rx)},${F(TERRACE.rz)}))+(n.r-.5)*.05; return s*smoothstep(.965,1.055,e); }
float height(vec2 p,out float s){ vec4 n=texture2D(uNoise,p*.21); s=cover(p,n); float h=smoothstep(.28,.70,s);
  float lip=smoothstep(.5,.82,s)*(1.-smoothstep(.86,1.,s)); // what a ball pushes aside stands up along the trail
  float y=h*(${F(DEEP)}+.055*(n.r-.5))+.035*lip;
  for(int i=0;i<2;i++) y*=1.-.62*uPl[i].w*smoothstep(.46,.14,distance(p,uPl[i].xy));
  vec2 q=(p-vec2(-9.,${F(PZ0)}))/vec2(${F(PX)},${F(PZ)}); y-=h*.075*texture2D(uPrint,q).r;
  vec2 b=smoothstep(vec2(9.68,5.52),vec2(9.0,4.95),abs(p-vec2(0.,.12))+(n.a-.5)*.35); return mix(-.05,y,min(b.x,b.y)*step(.0001,h))-.03*(1.-h); }`;

function material(uni) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni);
    for (const k of ['uNoise', 'uTime', 'uSunCol', 'uSkyMid', 'uSkyTop', 'uNight']) s.uniforms[k] = U[k];
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vQ; ${FIELD}`)
      .replace(
        '#include <begin_vertex>',
        'vQ=position.xz; float cov; vec3 transformed=vec3(position.x,height(vQ,cov),position.z);',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec2 vQ; uniform float uTime,uNight; uniform vec3 uSunCol,uSkyMid,uSkyTop; ${FIELD}
        vec3 gN; float gS,gRing; vec3 gRc;`,
      )
      .replace(
        '#include <color_fragment>',
        `{ float s,t; const float e=.035; float h=height(vQ,s); if(h<-.012) discard; float hx=height(vQ+vec2(e,0.),t)-h,hz=height(vQ+vec2(0.,e),t)-h; gS=s;
          vec4 n1=texture2D(uNoise,vQ*.07),n2=texture2D(uNoise,vQ*.23+.3),n4=texture2D(uNoise,vQ*2.7+.1); vec2 g2=vec2(texture2D(uNoise,vQ*.9+vec2(.02,0.)).r,texture2D(uNoise,vQ*.9+vec2(0.,.02)).r)-texture2D(uNoise,vQ*.9).r;
          gN=normalize(vec3(-hx/e*1.15-g2.x*.9,1.,-hz/e*1.15-g2.y*.9));
          vec3 sn=mix(vec3(.84,.885,.95),vec3(.985,.985,.985),smoothstep(.22,.7,n1.r*.5+n2.a*.5)); sn*=.965+.06*n4.a;
          float slope=1.-gN.y, low=1.-smoothstep(.02,.15,h); // dips and cut sides hold blue light
          sn=mix(sn,vec3(.55,.71,.95),clamp(slope*1.25+low*.36-.03,0.,.62)); diffuseColor.rgb=sn;
          gRing=0.; gRc=vec3(0.); for(int i=0;i<2;i++){ float d=distance(vQ,uPl[i].xy)/max(uPl[i].z,.01); float a=(1.-smoothstep(.045,.065,abs(d-.415)))*step(.5,uPl[i].w)*step(.5,uPl[i].z); if(a>gRing){ gRing=a; gRc=uPc[i]; } } }`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        'vec3 normal=normalize((viewMatrix*vec4(gN,0.)).xyz); vec3 nonPerturbedNormal=normal; float faceDirection=1.;',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `{ vec2 q=vQ*24.,id=floor(q); vec3 r=fract(sin(vec3(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3)),dot(id,vec2(419.2,371.9))))*43758.5);
          float gl=step(.965,r.x)*smoothstep(.34,.05,length(fract(q)-.3-.4*r.yz))*pow(.5+.5*sin(uTime*(.5+r.y)+r.z*40.),3.); totalEmissiveRadiance+=(uSunCol*.34+vec3(.10,.12,.2))*gl*smoothstep(.6,.95,gS);
          totalEmissiveRadiance+=mix(uSkyMid,uSunCol*.4,.55)*(.10+.05*gS);
          diffuseColor.rgb*=1.-gRing; totalEmissiveRadiance=mix(totalEmissiveRadiance,gRc,gRing*.9); }`,
      );
  };
  m.customProgramCacheKey = () => 'snowlawn';
  return m;
}

export function createSnow(scene, quality, colors) {
  const cells = new Uint8Array(TW * TH).fill(255),
    tex = new THREE.DataTexture(cells, TW, TH, THREE.RedFormat, THREE.UnsignedByteType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  const dots = new Uint8Array(PW * PH * 4),
    prints = new THREE.DataTexture(dots, PW, PH, THREE.RGBAFormat, THREE.UnsignedByteType);
  prints.minFilter = prints.magFilter = THREE.LinearFilter;
  prints.needsUpdate = true;
  let whole = true; // the first upload after a new day is all of it, later ones a few rows
  prints.onUpdate = () => (whole = false);
  const row = (o, n) => whole || prints.addUpdateRange(o, n);
  const uni = {
    uSnowT: { value: tex },
    uPrint: { value: prints },
    uPl: { value: [new THREE.Vector4(), new THREE.Vector4()] },
    uPc: { value: colors.map(c => new THREE.Color(c)) },
  };
  const step = [0.17, 0.13, 0.1, 0.08][quality],
    w = 19.4,
    d = 11.1,
    geo = new THREE.PlaneGeometry(w, d, Math.round(w / step), Math.round(d / step))
      .rotateX(-Math.PI / 2)
      .translate(0, 0, 0.12);
  geo.deleteAttribute('uv');
  const mat = material(uni),
    mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  scene.add(mesh);

  const now = new Float32Array(W * H).fill(1); // what is drawn: it runs after the real thing, so nothing ever jumps
  let moving = false,
    seen = -1,
    fade = 0;
  const put = () => {
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) cells[(j + PAD) * TW + i + PAD] = Math.round(now[NEAR[j * W + i]] * 255);
    // a ball rolled along the fence leaves a whole trail, not a row of dashes: the last cells reach on under the bank
    for (let j = PAD; j < PAD + H; j++)
      for (let k = 1; k < PAD; k++) {
        cells[j * TW + PAD - k] = cells[j * TW + PAD];
        cells[j * TW + PAD + W - 1 + k] = cells[j * TW + PAD + W - 1];
      }
    for (let k = 1; k < PAD; k++) {
      cells.copyWithin((PAD - k) * TW, PAD * TW, (PAD + 1) * TW);
      cells.copyWithin((PAD + H - 1 + k) * TW, (PAD + H - 1) * TW, (PAD + H) * TW);
    }
    tex.needsUpdate = true;
  };
  /** One paw in the snow. */
  function print(x, z, r, k = 1) {
    const cx = ((x + 9) / PX) * PW,
      cz = ((z - PZ0) / PZ) * PH,
      R = (r / PX) * PW,
      i0 = Math.max(0, Math.floor(cx - R)),
      i1 = Math.min(PW - 1, Math.ceil(cx + R)),
      j0 = Math.max(0, Math.floor(cz - R)),
      j1 = Math.min(PH - 1, Math.ceil(cz + R));
    if (i1 < i0) return;
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const v = Math.max(0, 1 - ((i - cx) ** 2 + (j - cz) ** 2) / (R * R)) * 255 * k,
          o = (j * PW + i) * 4;
        if (v > dots[o]) dots[o] = v;
      }
      row((j * PW + i0) * 4, (i1 - i0 + 1) * 4);
    }
    prints.needsUpdate = true;
  }
  return {
    mesh,
    uni,
    print,
    /** A new day: nothing eased, no prints. */
    reset(S) {
      now.set(S.snow.a);
      dots.fill(0);
      whole = true;
      prints.clearUpdateRanges();
      prints.needsUpdate = true;
      put();
      seen = S.snowV.v;
      moving = false;
    },
    update(dt, S) {
      if (S.snowV.v !== seen) {
        seen = S.snowV.v;
        moving = true;
      }
      if (moving) {
        const a = S.snow.a,
          down = 1 - Math.exp(-dt * 30),
          up = 1 - Math.exp(-dt * 5);
        let left = 0;
        for (let k = 0; k < now.length; k++) {
          const q = a[k] - now[k];
          if (q === 0) continue;
          if (q < 0.004 && q > -0.004) now[k] = a[k];
          else {
            now[k] += q * (q < 0 ? down : up);
            left++;
          }
        }
        moving = left > 0;
        put();
      }
      // fresh snow fills the old prints, a few rows at a time
      if (S.cloud?.on) {
        const i0 = Math.max(0, Math.round(((S.cloud.x0 + 9) / PX) * PW)),
          i1 = Math.min(PW, Math.round(((S.cloud.x1 + 9) / PX) * PW));
        for (let n = 0; n < 6; n++) {
          fade = (fade + 1) % PH;
          for (let i = i0; i < i1; i++) dots[(fade * PW + i) * 4] *= 0.8;
          row((fade * PW + i0) * 4, (i1 - i0) * 4);
        }
        prints.needsUpdate = true;
      }
    },
    dispose() {
      mesh.removeFromParent();
      geo.dispose();
      mat.dispose();
      tex.dispose();
      prints.dispose();
    },
  };
}
