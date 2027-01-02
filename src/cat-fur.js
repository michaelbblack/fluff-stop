// Strand fur for the hero cats: combed shells, undercoat plus guard hairs, two-lobe strand highlights, light through the tips and ears.
import * as THREE from 'three';
import { SKIN, ctxOf } from './chars-fur.js';

const POS = `
uniform float uN,uWet,uPuff,uTime; uniform vec3 uWind; uniform highp sampler3D uFur; in vec4 aFur; in vec3 aMis;
float furLen(vec3 p){ return aFur.w*mix(.74,1.22,textureLod(uFur,p*1.1,1.).b)*(1.+uPuff*aMis.y); }
vec3 combed(float h){ float c=length(aFur.xyz); return normal*h*(.7-.34*h*c)+aFur.xyz*pow(h,1.2)*1.35; }
vec3 furPos(mat4 sk,float h){ float L=furLen(position); vec3 p=(sk*vec4(position,1.)).xyz+mat3(sk)*combed(h)*L; p+=uWind*L*h*h; p.y-=L*h*h*.16; p.x+=sin(uTime*1.7+position.y*9.+position.z*5.)*L*h*h*.05; return p; }`;
const FRAG = `
uniform highp sampler3D uFur; uniform float uDens,uStray; uniform vec3 uTip; uniform vec2 uPaw; in vec4 vA; in vec4 vCB; in vec3 vC; in vec4 vR; in vec4 vM; in vec3 vT;
float gId; float gH; vec3 gT; float gFur; float gThin; vec3 gSkin;`;
const LIGHT = `
vec3 strandLight(vec3 L,vec3 N,vec3 V,vec3 lc,vec3 dif){ // Kajiya-Kay with a sharp clear lobe and a broad tinted one
  float nl=dot(N,L), wrap=saturate((nl+.32)/1.32); float tl=dot(gT,L); float d=wrap*mix(1.,sqrt(max(0.,1.-tl*tl)),.45*gFur);
  vec3 H=normalize(L+V); vec3 t1=normalize(gT+N*(gId*.16-.15)), t2=normalize(gT+N*(gId*.2+.1)); float a=dot(t1,H), b=dot(t2,H); float s1=pow(sqrt(max(0.,1.-a*a)),110.), s2=pow(sqrt(max(0.,1.-b*b)),22.);
  float vis=saturate(nl*1.6+.25)*mix(.15,1.,gH); vec3 o=lc*dif*d*RECIPROCAL_PI; o+=lc*gFur*vis*(s1*vec3(.026,.027,.029)+s2*(uTip*.16+dif*.12));
  float back=pow(saturate(dot(-V,L)*.5+.5),4.)*pow(1.-saturate(dot(N,V)),2.); o+=lc*back*gFur*gH*(uTip*.28+dif*.35);
  o+=lc*gThin*saturate(-nl*.8+.25)*gSkin*vec3(.8,.36,.27)*.06; return o; }
void RE_Direct_Cat(const in IncidentLight L,const in vec3 gp,const in vec3 N,const in vec3 V,const in vec3 cc,const in PhysicalMaterial m,inout ReflectedLight r){ r.directDiffuse+=strandLight(L.direction,N,V,L.color,m.diffuseColor); }
#undef RE_Direct
#define RE_Direct RE_Direct_Cat`;

export function catFurMaterial(U, a2c) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  m.alphaToCoverage = a2c;
  m.shadowSide = THREE.FrontSide;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\n${SKIN}${POS}\nin vec4 aA; in vec4 aB; in vec3 aC; out vec4 vA; out vec4 vCB; out vec3 vC; out vec4 vR; out vec4 vM; out vec3 vT;`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        'mat4 sk=skinM(); vec3 objectNormal=normalize(mat3(sk)*normal); float h=max(0.,1.-float(gl_InstanceID)/max(1.,uN-1.));',
      )
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed=furPos(sk,h); vA=aA; vCB=aB; vC=aC; vR=vec4(position,h); vM=vec4(aMis.x,aFur.w,aMis.z,length(aFur.xyz)); float cl=length(aFur.xyz);
vT=normalize(normalMatrix*(mat3(sk)*(normal*(.7-.68*h*cl)+aFur.xyz*1.62*pow(max(h,.02),.2)+vec3(0.,.0001,0.))));`,
      )
      .replace(
        '#include <worldpos_vertex>',
        'vec4 worldPosition=modelMatrix*vec4(furPos(sk,1.)+mat3(sk)*normal*.022,1.);',
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>' + FRAG)
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + LIGHT)
      .replace(
        '#include <map_fragment>',
        `
  float h=vR.w; vec3 rp=vR.xyz*uDens; vec4 n1=texture(uFur,rp); vec4 n2=texture(uFur,rp*2.1+.37); vec4 n3=texture(uFur,rp*.17+.31);
  float clump=n3.r; float sf=smoothstep(.02,.009,vM.y); float guard=n1.r*(.66+.6*clump)*(1.-.62*sf), under=n2.r*mix(.62,1.05,sf); float lf=smoothstep(.003,.013,length(fwidth(rp))); under+=lf*sf*.3; float st=max(guard,under);
  vec3 a3=vec3(abs(vR.x),vR.yz); float hz=(a3.z-.048)/uPaw.x, fx=(a3.x-.122-.02*(uPaw.y-1.))/uPaw.y; float hq=min(abs(hz),abs(abs(hz)-.0298))*uPaw.x, fq=min(abs(fx),abs(abs(fx)-.0296))*uPaw.y;
  float toe=smoothstep(.0052,.0008,hq)*smoothstep(.372+.03*uPaw.x,.372+.05*uPaw.x,a3.x)*step(.3,a3.y)*step(a3.y,.6); toe=max(toe,smoothstep(.0055,.0008,fq)*smoothstep(.045+.062*uPaw.y,.045+.085*uPaw.y,a3.z)*step(a3.y,.075)); // creases between the toes, sharper than the mesh
  float bald=smoothstep(.0028,.0014,vM.y); float thr=h*h*.44+h*.2; float aw=max(fwidth(st),.03); st*=1.-.75*toe; float al=h<.001?1.:smoothstep(-aw,aw,st-thr); al*=1.-step(.001,h)*bald;
  if(al<${a2c ? '.06' : '.5'}) discard; diffuseColor.a=${a2c ? 'al' : '1.'};
  gId=guard>under?n1.g:n2.g; gH=h; gFur=1.-bald; gT=normalize(vT); gThin=vM.z; gSkin=vC;
  float j=(gId-.5)*.02+(n3.b-.5)*.026; vec3 c=mix(vA.rgb,vCB.rgb,smoothstep(-.004,.004,vA.w+j)); c=mix(c,vC,smoothstep(-.004,.004,vCB.w+j*.3));
  float lum=dot(c,vec3(.3,.6,.1)); float dark=1.-smoothstep(.02,.2,lum);
  c=mix(c,vec3(.75,.7,.66),step(1.-uStray,n1.g)*dark*step(.35,h)*gFur);           // a few pale guard hairs
  c=mix(c,c*.8+uTip*.12,dark*smoothstep(.45,1.,h)*(.2+.8*clump)*gFur);              // black coats rust slightly at the tips
  float depth=mix(1.,smoothstep(.02,.95,h*.8+(st-.35)*.55),.95*gFur); vec3 deep=mix(vec3(.32,.28,.28),vec3(.6,.47,.4),smoothstep(.1,.6,lum)); c*=mix(deep,vec3(1.),depth);
  c*=1.+gFur*((gId-.5)*.34+(n3.b-.5)*.2); c*=mix(vec3(.5,.4,.38),vec3(1.),vM.x); c*=mix(vec3(1.),vec3(.34,.25,.24),toe); diffuseColor.rgb=c;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        'normal=normalize(normalize(vNormal)+(vec3(n1.g,n2.g,n1.b)-.5)*.3*gFur+gT*.12*gFur);',
      )
      .replace(
        '#include <opaque_fragment>',
        `
  vec3 Ve=normalize(vViewPosition); float nv=saturate(dot(normalize(vNormal),Ve)); vec3 sky=vec3(.55,.65,.75), gnd=vec3(.4,.34,.28);
#if NUM_HEMI_LIGHTS>0
  sky=hemisphereLights[0].skyColor; gnd=hemisphereLights[0].groundColor; vec3 up=hemisphereLights[0].direction;
#else
  vec3 up=vec3(0.,1.,0.);
#endif
  float ut=dot(gT,normalize(up+Ve*.6)); float us=pow(sqrt(max(0.,1.-ut*ut)),9.)*saturate(dot(normal,up)*.6+.45); vec3 amb=sky*us*(.012+uTip*.05)*(.35+.65*gId);
  float rim=pow(1.-nv,3.); amb+=mix(gnd,sky,saturate(dot(normal,up)*.5+.5))*rim*(.03+uTip*.3)*h; outgoingLight+=amb*gFur*mix(.25,1.,h)*vM.x;
  outgoingLight+=reflectedLight.indirectDiffuse*vec3(.05,.01,-.01)*gFur;
#include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => 'catFur' + a2c;
  return m;
}
export function catDepthMaterial(U) {
  const m = new THREE.MeshDepthMaterial();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + SKIN + POS)
      .replace('#include <begin_vertex>', 'vec3 transformed=furPos(skinM(),.3)-mat3(skinM())*normal*.008*(1.-aMis.z);');
  };
  m.customProgramCacheKey = () => 'catDepth';
  return m;
}

export function catAttributes(bk) {
  const sp = bk.sp,
    n = bk.n,
    fur = new Float32Array(n * 4),
    mis = new Float32Array(n * 3),
    c = { t: {} },
    o = {},
    g = new THREE.Vector3(),
    N = new THREE.Vector3();
  for (let v = 0; v < n; v++) {
    ctxOf(bk, v, c);
    sp.fur(c, o);
    sp.comb(c, g);
    N.set(c.nx, c.ny, c.nz);
    g.normalize().addScaledVector(N, -g.dot(N));
    if (sp.o.tail.bush) g.multiplyScalar(1 - 0.5 * c.t.tail);
    // it stands up more where the body bends: fur that lies flat across a joint ends up under the skin once the joint moves
    g.multiplyScalar(1 - 0.72 * c.t.ear - 0.6 * (c.t.arm + (c.t.paw || 0)) - 0.5 * (c.t.bridge || 0));
    const l = g.length();
    if (l > 0.92) g.multiplyScalar(0.92 / l);
    fur.set([g.x, g.y, g.z, o.len], v * 4);
    mis.set(
      [
        bk.ao[v] +
          (1 - bk.ao[v]) * Math.max(c.t.ear * 0.5, (c.t.head + c.t.bridge + c.t.muzzle) * (c.y > 0.85 ? 0.5 : 0.25)),
        c.t.tail,
        o.thin,
      ],
      v * 3,
    );
  }
  // even out length and lay so neighbouring strands never fold through each other
  const S = new Float32Array(n * 4),
    K = new Float32Array(n),
    I = bk.idx,
    relax = k => {
      for (let it = 0; it < k; it++) {
        S.fill(0);
        K.fill(0);
        for (let i = 0; i < I.length; i += 3)
          for (let e = 0; e < 3; e++) {
            const a = I[i + e],
              b = I[i + ((e + 1) % 3)];
            for (let d = 0; d < 4; d++) {
              S[a * 4 + d] += fur[b * 4 + d];
              S[b * 4 + d] += fur[a * 4 + d];
            }
            K[a]++;
            K[b]++;
          }
        for (let v = 0; v < n; v++)
          for (let d = 0; d < 4; d++) {
            const m = S[v * 4 + d] / K[v],
              q = fur[v * 4 + d];
            fur[v * 4 + d] = d === 3 && it > 2 ? Math.min(q + (m - q) * 0.6, m * 1.02) : q + (m - q) * 0.6;
          }
      }
    };
  // hair lies over the body, never into it: where a combed strand would dive below the skin, lift it
  const lift = () => {
    for (let v = 0; v < n; v++) {
      const o = v * 4,
        q = v * 3,
        L = fur[o + 3];
      if (L < 0.003) continue;
      const nx = bk.nor[q],
        ny = bk.nor[q + 1],
        nz = bk.nor[q + 2];
      for (let k = 0; k < 3; k++)
        for (const h of [0.55, 1]) {
          const c = Math.hypot(fur[o], fur[o + 1], fur[o + 2]),
            a = L * h * (0.7 - 0.34 * h * c),
            b = L * 1.35 * h ** 1.2,
            d = bk.f(
              bk.pos[q] + nx * a + fur[o] * b,
              bk.pos[q + 1] + ny * a + fur[o + 1] * b,
              bk.pos[q + 2] + nz * a + fur[o + 2] * b,
            ),
            want = L * h * 0.42;
          if (d < want) {
            const u = (want - d) / b;
            fur[o] += nx * u;
            fur[o + 1] += ny * u;
            fur[o + 2] += nz * u;
          }
        }
      const l = Math.hypot(fur[o], fur[o + 1], fur[o + 2]);
      if (l > 1) for (let i = 0; i < 3; i++) fur[o + i] /= l;
    }
  };
  relax(8);
  lift();
  relax(2);
  lift();
  relax(1);
  const A = (a, s, nrm = false) => new THREE.BufferAttribute(a, s, nrm);
  return {
    index: A(bk.idx, 1),
    position: A(bk.pos, 3),
    normal: A(bk.nor, 3),
    aBI: A(bk.bi, 4),
    aBW: A(bk.bw, 4, true),
    aFur: A(fur, 4),
    aMis: A(mis, 3),
  };
}
