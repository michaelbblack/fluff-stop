// Sky dome, sea of clouds, drifting puffs, misty peaks.
import * as THREE from 'three';
import { LEVEL } from './level.js';
import { U, rng, noise3, fbm, clamp, lerp, sstep } from './env-core.js';
const u = (...k) => Object.fromEntries(k.map(n => [n, U[n]]));
const HAZE = `vec3 skyCol(vec3 d){ float y=d.y; vec3 c=mix(uSkyHor,uSkyMid,smoothstep(-.02,.22,y)); c=mix(c,uSkyTop,smoothstep(.09,.46,y)); float g=max(dot(normalize(d),uGlowDir),0.); c+=uGlowCol*(pow(g,7.)*.13+pow(g,60.)*.2); return c; }`;
export const SEA_Y = -7.6;
export function createSky(quality) {
  const group = new THREE.Group();
  {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: u(
        'uSkyTop',
        'uSkyMid',
        'uSkyHor',
        'uGlowDir',
        'uGlowCol',
        'uNoise',
        'uTime',
        'uNight',
        'uCloudLit',
        'uCloudShade',
      ),
      vertexShader:
        'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 vD; uniform vec3 uSkyTop,uSkyMid,uSkyHor,uGlowDir,uGlowCol,uCloudLit,uCloudShade; uniform sampler2D uNoise; uniform float uTime,uNight; ${HAZE}
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
      void main(){ vec3 d=normalize(vD); vec3 c=skyCol(d); float g=max(dot(d,uGlowDir),0.); c+=uGlowCol*smoothstep(.9988,.9994,g)*1.2*(1.-uNight*.6);
        if(d.y>.01){ vec2 q=d.xz/(d.y+.16); vec2 w=vec2(q.x*.055+uTime*.0009,q.y*.16); float a=texture2D(uNoise,w).r,b=texture2D(uNoise,w*vec2(2.3,3.1)+.3).a; float k=smoothstep(.56,.82,a*.72+b*.34)*smoothstep(.02,.2,d.y)*smoothstep(1.,.3,d.y); c=mix(c,mix(uCloudShade,uCloudLit,.75)+uGlowCol*pow(g,5.)*.3,k*.5); }
        { float az=atan(d.x,-d.z); float yy=d.y; vec2 q=vec2(az*1.15+uTime*.0006,yy*1.15); vec2 wp=(texture2D(uNoise,q*1.7).ra-.5)*.10; q+=wp; float D1=1.-texture2D(uNoise,q*.9+.13).g,D2=1.-texture2D(uNoise,q*2.3+.4).g,D3=1.-texture2D(uNoise,q*5.2+.7).g; float hb=.27*smoothstep(.42,.72,texture2D(uNoise,vec2(az*.16+.31,.37)).r); float dn=(D1*.55+D2*.3+D3*.15); float e=hb*(.35+.95*dn)-yy; float m=smoothstep(0.,.016,e); vec2 qs=q+vec2(uGlowDir.x*.02,.035); float sh=(D1-1.+texture2D(uNoise,qs*.9+.13).g)*.9+(D2-1.+texture2D(uNoise,qs*2.3+.4).g)*.6+(D3-1.+texture2D(uNoise,qs*5.2+.7).g)*.35; float l=clamp(.52+sh*1.5+.5*smoothstep(.09,.0,e),0.,1.); vec3 cc=mix(mix(uCloudShade,skyCol(d),.35),uCloudLit*.95,l)+uGlowCol*pow(g,5.)*.18; cc=mix(cc,skyCol(d),.18+.55*smoothstep(.09,.0,yy)); c=mix(c,cc,m*.92); }
        if(uNight>.02&&d.y>.05){ vec2 q=vec2(atan(d.x,-d.z)*46.,d.y*52.); vec2 i=floor(q),f=fract(q)-.5; float r=h(i); vec2 o=(vec2(h(i+3.),h(i+7.))-.5)*.6; float s=smoothstep(.09,.0,length(f-o))*step(.86,r); c+=vec3(1.,.92,.85)*s*uNight*smoothstep(.12,.4,d.y)*(.7+.3*sin(uTime*2.+r*80.))*1.1; }
        gl_FragColor=vec4(c,1.); }`,
    });
    const s = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 24), m);
    s.frustumCulled = false;
    s.renderOrder = 5;
    m.depthFunc = THREE.LessEqualDepth;
    group.add(s);
  }
  if (LEVEL.city) return { group }; // the skyline belongs to the city, see city-build.js
  // sea of clouds: polar sheet with billowing domes
  {
    const nr = [50, 76, 104][quality],
      na = [72, 100, 128][quality],
      p = [],
      ix = [];
    for (let j = 0; j <= nr; j++) {
      const R = 0.5 + 249 * Math.pow(j / nr, 2.2);
      for (let i = 0; i < na; i++) {
        const a = ((i + (j % 2) * 0.5) / na) * 6.28318;
        p.push(Math.cos(a) * R, 0, Math.sin(a) * R);
      }
    }
    for (let j = 0; j < nr; j++)
      for (let i = 0; i < na; i++) {
        const a = j * na + i,
          b = j * na + ((i + 1) % na);
        ix.push(a, b, a + na, b, b + na, a + na);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    const HT = `float dome(float f){ f=clamp(1.-f*1.05,0.,1.); return f*(2.-f); } float hgt(vec2 p){ vec2 q=p+uTime*vec2(.35,.08); vec2 w=(texture2D(uNoise,q*.013).ra-.5)*6.; float big=texture2D(uNoise,q*.0045+.2).r; float a=dome(texture2D(uNoise,(q+w)*.0135).g); float b=dome(texture2D(uNoise,(q-w)*.034+.3).g); return big*5.5+a*4.2*(.35+big)+b*1.7*(.3+a); }`;
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: u(
        'uSkyTop',
        'uSkyMid',
        'uSkyHor',
        'uGlowDir',
        'uGlowCol',
        'uNoise',
        'uTime',
        'uCloudLit',
        'uCloudShade',
        'uSunDir',
      ),
      vertexShader: `uniform sampler2D uNoise; uniform float uTime; varying vec3 vP; ${HT} void main(){ vec3 p=position; float R=length(p.xz); p.y=${SEA_Y.toFixed(1)}+(hgt(p.xz)-4.6)*smoothstep(5.,16.,R)*(1.+.75*smoothstep(26.,70.,R)-1.*smoothstep(90.,220.,R)); vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform sampler2D uNoise; uniform float uTime; uniform vec3 uSkyTop,uSkyMid,uSkyHor,uGlowDir,uGlowCol,uCloudLit,uCloudShade,uSunDir; varying vec3 vP; ${HT} ${HAZE}
      float det(vec2 p){ vec2 q=p+uTime*vec2(.35,.08); return hgt(p)+dome(texture2D(uNoise,q*.075+texture2D(uNoise,q*.05).ra*.12).g)*1.15+dome(texture2D(uNoise,q*.17+.4).g)*.4; }
      void main(){ vec3 v=vP-cameraPosition; float D=length(v); v/=D; float e=.3+D*.006; float h=det(vP.xz),hx=det(vP.xz+vec2(e,0.)),hz=det(vP.xz+vec2(0.,e)); vec3 n=normalize(vec3(h-hx,e*1.05,h-hz)); vec3 L=normalize(uSunDir*vec3(1.,.6,1.)+uGlowDir*.5);
        float l=dot(n,L)*.5+.5; l=smoothstep(.32,.95,l); float cav=smoothstep(4.2,8.6,h); vec3 c=mix(uCloudShade,uCloudLit,smoothstep(.10,.98,l*.55+cav*.55))*.9; float rim=pow(1.-max(dot(n,-v),0.),3.); c+=uGlowCol*rim*.18*max(dot(v,uGlowDir),0.)+uGlowCol*.05*l;
        float f=1.-exp(-pow(D/135.,2.2)); c=mix(c,skyCol(normalize(vec3(v.x,.015,v.z))),f); gl_FragColor=vec4(c,1.); }`,
    });
    const s = new THREE.Mesh(g, m);
    s.frustumCulled = false;
    s.renderOrder = 4;
    group.add(s);
  }
  // peaks: [x, z, radius, height, ruggedness, snow, haze]
  {
    const PK = [
      [-92, -118, 42, 50, 1, 1, 0.52],
      [-52, -135, 30, 30, 1, 0, 0.6],
      [-128, -78, 40, 34, 1, 0, 0.55],
      [-30, -160, 46, 40, 1, 0.6, 0.72],
      [22, -150, 36, 33, 1, 0, 0.66],
      [62, -128, 40, 46, 1, 0.8, 0.58],
      [104, -92, 38, 36, 1, 0, 0.52],
      [-150, -20, 50, 38, 1, 0.3, 0.7],
      [146, -30, 46, 40, 1, 0.5, 0.7],
      [-44, -56, 8.5, 17, 0.6, 0, 0.2],
      [-57, -66, 7, 24, 0.6, 0, 0.28],
      [-30, -80, 7, 15, 0.6, 0, 0.33],
      [-66, -46, 9, 14, 0.6, 0, 0.24],
      [40, -62, 8, 18, 0.6, 0, 0.26],
      [52, -54, 7, 12, 0.6, 0, 0.22],
      [10, -84, 7, 15, 0.6, 0, 0.36],
    ];
    const n = [18, 24, 30][quality],
      p = [],
      a = [],
      ix = [],
      nv = new THREE.Vector3();
    PK.forEach(([X, Z, R, Hh, rug, sn, hz], k) => {
      const far = R > 20,
        b0 = p.length / 3,
        na = n + 10;
      const f = (r, an) => {
        const x = Math.cos(an) * r,
          z = Math.sin(an) * r;
        if (far) {
          const s = (1 / R) * 3.2;
          const rd = 1 - Math.abs(noise3(x * s + k * 7, 1, z * s));
          const r2 = 1 - Math.abs(noise3(x * s * 2.4 + k * 3, 4, z * s * 2.4));
          const c = Math.pow(1 - r / R, 1.35);
          return (
            Hh * (c * (0.62 + 0.5 * rd * rd) + 0.13 * r2 * r2 * Math.sqrt(c) + 0.035 * noise3(x * s * 6, k, z * s * 6))
          );
        }
        const q = clamp(r / R);
        return (
          Hh * (1 - Math.pow(q, 3.6)) * (0.86 + 0.2 * noise3(x * 0.28 + k * 5, 2, z * 0.28)) +
          Hh * 0.05 * noise3(x * 0.9, k, z * 0.9)
        );
      };
      for (let j = 0; j <= n; j++)
        for (let i = 0; i < na; i++) {
          const an = (i / na) * 6.28318,
            r = Math.pow(j / n, far ? 1.1 : 0.6) * R;
          const rr = far ? r : r * (1 + 0.22 * noise3(Math.cos(an) * 1.6 + k, 0, Math.sin(an) * 1.6));
          p.push(X + Math.cos(an) * rr, SEA_Y - 3 + f(r, an), Z + Math.sin(an) * rr);
          a.push(sn, hz, Hh, far ? 0 : 1);
        }
      for (let j = 0; j < n; j++)
        for (let i = 0; i < na; i++) {
          const q = b0 + j * na + i,
            w = b0 + j * na + ((i + 1) % na);
          ix.push(q, w, q + na, w, w + na, q + na);
        }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('aP', new THREE.Float32BufferAttribute(a, 4));
    g.setIndex(ix);
    g.computeVertexNormals();
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: u(
        'uSkyTop',
        'uSkyMid',
        'uSkyHor',
        'uGlowDir',
        'uGlowCol',
        'uNoise',
        'uSunDir',
        'uSunCol',
        'uAmb',
        'uCloudLit',
        'uCloudShade',
      ),
      vertexShader:
        'attribute vec4 aP; varying vec4 vA; varying vec3 vP,vN; void main(){ vA=aP; vP=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec4 vA; varying vec3 vP,vN; uniform sampler2D uNoise; uniform vec3 uSkyTop,uSkyMid,uSkyHor,uGlowDir,uGlowCol,uSunDir,uSunCol,uAmb,uCloudLit,uCloudShade; ${HAZE}
      void main(){ vec3 n=normalize(vN); if(n.y<0.) n=-n; vec3 v=normalize(vP-cameraPosition); float y=(vP.y-(${(SEA_Y - 3).toFixed(1)}))/vA.z; float sc=vA.w>.5?.09:.03; vec4 t=texture2D(uNoise,vec2(vP.x+vP.z*.6,vP.y*1.3)*sc); vec4 t2=texture2D(uNoise,vec2(vP.x-vP.z*.4,vP.y*.8)*sc*3.3);
        n=normalize(n+vec3(t.r-.5,0.,t2.a-.5)*.55); vec3 L=normalize(uSunDir*vec3(1.,.55,1.)); float l=smoothstep(-.15,.75,dot(n,L));
        vec3 rock=mix(vec3(.30,.27,.36),vec3(.62,.54,.52),t2.r); vec3 veg=mix(vec3(.10,.24,.17),vec3(.30,.46,.20),t2.a); vec3 c=mix(rock,veg,smoothstep(.35,.62,n.y+(t.a-.5)*.5)*(vA.w>.5?1.:.75)*smoothstep(.95,.5,y*(1.-vA.w)));
        float sn=vA.x*smoothstep(.50,.62,y+(t.r-.5)*.22+(t2.a-.5)*.12)*smoothstep(.2,.55,n.y); c=mix(c,vec3(.95,.96,1.),sn); c*=(uAmb*.75+uSunCol*l)*.318;
        vec3 hz=skyCol(normalize(vec3(v.x,max(v.y,.03),v.z))); c=mix(c,hz*vec3(.93,.96,1.02),vA.y); float mist=smoothstep(.62,.14,y+(t.r-.5)*.18); c=mix(c,mix(uCloudLit,hz,.45),mist*.94); gl_FragColor=vec4(c,1.); }`,
    });
    const s = new THREE.Mesh(g, m);
    s.frustumCulled = false;
    s.renderOrder = 3;
    group.add(s);
  }
  // soft puffs wrapping the terrace
  {
    const N = [26, 46, 70][quality],
      r = rng(5),
      g = new THREE.InstancedBufferGeometry(),
      pl = new THREE.PlaneGeometry(1, 1);
    g.index = pl.index;
    g.setAttribute('position', pl.attributes.position);
    g.setAttribute('uv', pl.attributes.uv);
    const a = [],
      b = [];
    for (let i = 0; i < N; i++) {
      const an = (i / N) * 6.283 + r() * 0.3,
        k = i % 3;
      const R = [0.94, 1.3, 2.0][k] + r() * 0.22;
      a.push(
        Math.cos(an) * 13.2 * R,
        [-5.2, -5.2, -4.6][k] + r() * 1.5,
        -3 + Math.sin(an) * 10.6 * R,
        5 + r() * 5 + k * 2.2,
      );
      b.push((r() * 4) | 0, r(), 0.5 + r() * 0.4, r());
    }
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(a), 4));
    g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(b), 4));
    g.instanceCount = N;
    const S = 256,
      cv = document.createElement('canvas');
    cv.width = cv.height = S * 2;
    const x = cv.getContext('2d');
    for (let c = 0; c < 4; c++) {
      x.save();
      x.beginPath();
      x.rect((c % 2) * S, (c >> 1) * S, S, S);
      x.clip();
      x.translate((c % 2) * S + S / 2, (c >> 1) * S + S * 0.56);
      for (let i = 0; i < 34; i++) {
        const t = r() * 2 - 1,
          R = (30 + r() * 26) * (1 - t * t * 0.55),
          px = t * 74,
          py = -r() * 46 * (1 - t * t) + 16;
        const gr = x.createRadialGradient(px, py, 0, px, py, R);
        const L = Math.round(lerp(70, 255, clamp(0.62 - py / 60)));
        gr.addColorStop(0, `rgba(${L},${L},${L},.5)`);
        gr.addColorStop(0.55, `rgba(${L},${L},${L},.24)`);
        gr.addColorStop(1, `rgba(${L},${L},${L},0)`);
        x.fillStyle = gr;
        x.beginPath();
        x.arc(px, py, R, 0, 7);
        x.fill();
      }
      x.restore();
    }
    const tx = new THREE.CanvasTexture(cv);
    const un = u('uTime', 'uCloudLit', 'uCloudShade', 'uGlowCol');
    un.uTex = { value: tx };
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: un,
      vertexShader: `attribute vec4 aA,aB; uniform float uTime; varying vec2 vUv; varying float vA; void main(){ vec3 p=aA.xyz; float t=uTime*.012*(.5+aB.y)+aB.w*6.283; p.x+=sin(t)*2.2; p.z+=cos(t*.8)*1.; p.y+=sin(uTime*.12+aB.w*20.)*.18; vec4 m=viewMatrix*vec4(p,1.); m.xy+=position.xy*vec2(aA.w,aA.w*.72)*(aB.y>.5?vec2(1.):vec2(-1.,1.)); vUv=(uv+vec2(mod(aB.x,2.),floor(aB.x*.5)))*.5; vA=aB.z; gl_Position=projectionMatrix*m; }`,
      fragmentShader:
        'varying vec2 vUv; varying float vA; uniform sampler2D uTex; uniform vec3 uCloudLit,uCloudShade; void main(){ vec4 t=texture2D(uTex,vUv); float a=t.a*vA; if(a<.004) discard; gl_FragColor=vec4(mix(uCloudShade,uCloudLit,smoothstep(.35,1.,t.r))*.88,a*.7); }',
    });
    const s = new THREE.Mesh(g, m);
    s.frustumCulled = false;
    s.renderOrder = -4;
    group.add(s);
  }
  return { group };
}
