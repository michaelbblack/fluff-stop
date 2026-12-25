// Things that come many at a time: paper stars, the lanterns on the posts, spools, knots. Each kind is one draw call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Builder, M, bow, lathe } from '../../props-kit.js';
import { LEAN, SILK } from './stage-silk.js';
/** Many copies of one shape. fields: names of vec4s, the first of them x, y, z, size. */
function many(root, name, geo, cap, fields, vertexShader, fragmentShader, o = {}) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = geo.index;
  for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  const data = fields.map(k => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(k, a);
    return a;
  });
  g.instanceCount = 0;
  const m = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader,
      fragmentShader,
      side: THREE.DoubleSide,
      ...o,
    }),
    mesh = new THREE.Mesh(g, m);
  mesh.name = name;
  mesh.frustumCulled = false;
  root.add(mesh);
  let n = 0;
  return {
    mesh,
    begin: () => (n = 0),
    put(...v) {
      if (n >= cap) return;
      for (let f = 0; f < data.length; f++) for (let i = 0; i < 4; i++) data[f].array[n * 4 + i] = v[f * 4 + i] || 0;
      n++;
    },
    end(T) {
      m.uniforms.uTime.value = T;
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
// night light from above, so bits that are not made of light still look round
const SHADE = `vec3 shade(vec3 c,vec3 n){ return c*(vec3(.30,.32,.62)*(.55+.45*n.y)+vec3(1.,.72,.5)*.55*max(0.,dot(n,normalize(vec3(-.4,.6,.7))))); }`;

// ---- stars: soft five-pointed paper stars. Each point is half one color and half the other
function starShape(seg) {
  const p = [],
    h = [],
    ix = [],
    R = i => {
      const w = (Math.PI * 2) / 5,
        a = Math.abs((((((i / seg) * Math.PI * 2 + w / 2) % w) + w) % w) - w / 2),
        v = 0.5, // the valley between two points
        t = Math.PI / 5,
        line = (v * Math.sin(t)) / (v * Math.sin(t - a) + Math.sin(a)) || 1;
      return line - 0.1 * Math.exp(-((a / 0.1) ** 2)) + 0.05 * Math.exp(-(((t - a) / 0.16) ** 2));
    };
  for (const s of [1, -1]) {
    const o = p.length / 3;
    p.push(0, 0, 0.36 * s);
    h.push(0);
    for (const [k, z] of [
      [0.45, 0.27],
      [0.82, 0.12],
      [1, 0],
    ])
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * Math.PI * 2 + Math.PI / 2;
        p.push(Math.cos(a) * R(i) * k, Math.sin(a) * R(i) * k, z * s);
        h.push(k);
      }
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      ix.push(o, o + 1 + i, o + 1 + j);
      for (let q = 0; q < 2; q++) {
        const a = o + 1 + q * seg;
        ix.push(a + i, a + seg + i, a + j, a + j, a + seg + i, a + seg + j);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('aH', new THREE.Float32BufferAttribute(h, 1));
  g.setIndex(ix);
  return g;
}
const VSTAR = `attribute vec4 aP,aC,aS; attribute float aH; uniform float uTime; ${LEAN} varying vec3 vL,vN0; varying vec4 vC,vS; varying float vH;
void main(){ vec3 q=position; float o=aC.z; float tip=smoothstep(.45,1.,length(q.xy)); q.xy*=mix(.55,1.,o)*mix(1.,mix(.5,1.,o),tip); q.z*=mix(1.5,1.,o);
  float a=aS.x,b=sin(uTime*.9+aP.x*2.+aP.z)*.16; vec2 c=vec2(cos(a),sin(a)); q.xy=vec2(q.x*c.x-q.y*c.y,q.x*c.y+q.y*c.x); q.xz=vec2(q.x*cos(b)+q.z*sin(b),q.z*cos(b)-q.x*sin(b));
  vec3 X=vec3(1.,0.,0.),Y=cross(LEAN,X); vec3 w=(X*q.x+Y*q.y+LEAN*q.z)*aP.w; vL=position; vN0=w; vC=aC; vS=aS; vH=aH; vec4 mv=viewMatrix*vec4(aP.xyz+w,1.); mv.z+=.12+.3*aS.y; gl_Position=projectionMatrix*mv; }`;
// vS.w: 0 plain, up to 1 without its light edge, 2 folded and gray, 3 and 4 the left or the right half still to come
const FSTAR = `${SILK} uniform float uTime; varying vec3 vL,vN0; varying vec4 vC,vS; varying float vH;
void main(){ float an=atan(vL.y,vL.x)-1.5708; float f=an/6.28319*10.; float side=mod(floor(f),2.); vec3 a=dye(vC.x),b=dye(vC.y); vec3 c=mix(a,b,side),h=mix(dyeLight(vC.x),dyeLight(vC.y),side); float w4=vS.w,ask=0.,bare=w4<1.5?w4:0.;
  if(w4>2.5){ side=step(0.,vL.x); c=mix(a,b,side); h=mix(dyeLight(vC.x),dyeLight(vC.y),side); ask=w4<3.5?1.-side:side; } else if(w4>1.5){ c=mix(vec3(.36,.35,.46),c,.22); h=vec3(.86,.85,.98); }
  vec3 n=normalize(cross(dFdx(vN0),dFdy(vN0))); if(n.y<0.) n=-n; float l=.62+.42*max(0.,dot(n,normalize(vec3(-.5,.75,.35))));
  float g=fract(f),w=min(fwidth(f)*1.1,.12); float rib=1.-smoothstep(.03,.03+w,min(g,1.-g));
  float core=pow(1.-clamp(length(vL.xy)*1.05,0.,1.),1.6); float rim=smoothstep(.83,.93,vH);
  vec3 o=c*l*1.2+h*core*.62; o=mix(o,h*1.12,max(rib*.3,rim*.95*(1.-bare))); o*=vC.w; float line=smoothstep(.60,.70,vH); vec3 pale=mix(c*.7,vec3(1.,.94,.8)*1.25,line); o=mix(o,pale*vC.w,vS.y); if(w4>2.5){ float on=.5+.5*sin(uTime*4.2); o=mix(o,mix(vec3(.62,.55,.5),c*1.15+h*.1,on*.95),ask); o=mix(o,vec3(.3,.1,.12),max(smoothstep(.86,.93,vH),1.-smoothstep(.02,.05,abs(vL.x)))*.75); } gl_FragColor=vec4(o,mix(1.,.45+.55*line,vS.y)*vS.z); }`;

// ---- the lanterns on the posts: dark paper until a ribbon touches the post, then lit in the color of every ribbon there
const VLAN = `attribute vec4 aP,aC,aG; attribute vec2 aK; uniform float uTime; varying vec3 vN,vL; varying vec4 vC,vG; varying vec2 vK;
void main(){ vec3 q=position; float a=sin(uTime*1.2+aP.x*1.7+aP.z)*.05*(1.+aG.w*3.); q.x+=q.y*a; vL=position; vN=normal; vC=aC; vG=aG; vK=aK; gl_Position=projectionMatrix*viewMatrix*vec4(aP.xyz+q*aP.w*(1.+aG.w*.16),1.); }`;
const FLAN = `${SILK} ${SHADE} varying vec3 vN,vL; varying vec4 vC,vG; varying vec2 vK;
void main(){ vec3 n=normalize(vN); if(vK.x>.5){ gl_FragColor=vec4(shade(vK.x>1.5?vec3(1.,.55,.16):vec3(.36,.13,.10),n)+vC.w*.05,1.); return; }
  float an=atan(vL.x,vL.z)/6.28319+.5; float p=floor(an*8.); vec3 lit=vC.rgb; float m=lit.r+lit.g+lit.b; float q=mod(p,max(1.,step(.02,lit.r)+step(.02,lit.g)+step(.02,lit.b))); float c=0.;
  if(lit.r>.02){ if(q<.5) c=0.; q-=1.; } if(lit.g>.02){ if(abs(q)<.5) c=1.; q-=1.; } if(lit.b>.02){ if(abs(q)<.5) c=2.; }
  float r=fract(an*8.),rib=1.-smoothstep(.0,.09,min(r,1.-r)); float v=vL.y,mid=1.-smoothstep(.1,.95,abs(v)); float on=clamp(m,0.,1.);
  vec3 dark=shade(vec3(.74,.68,.86),n)*(1.-.22*rib); dark+=dye(vG.x)*vG.y*(.35+.5*mid);
  vec3 col=dye(c)*(.8+.45*mid)+dyeLight(c)*(.06+.5*mid*mid); col*=1.-.26*rib; col*=.86+vC.w; vec3 o=mix(dark,col,on)+dyeLight(vG.x)*vG.w*.9; gl_FragColor=vec4(o,1.); }`;
function lanternShape(seg) {
  const part = (g, k, gold = 0) => {
    g.deleteAttribute('uv');
    const n = g.attributes.position.count,
      a = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) a[i * 2] = k + gold;
    g.setAttribute('aK', new THREE.BufferAttribute(a, 2));
    return g;
  };
  const b = [
    [0.42, -0.86],
    [0.78, -0.6],
    [1, -0.12],
    [0.96, 0.28],
    [0.7, 0.66],
    [0.4, 0.86],
  ];
  const at = (g, y) => g.translate(0, y, 0);
  const g = mergeGeometries([
    part(lathe(b, seg, 3), 0),
    part(at(new THREE.CylinderGeometry(0.3, 0.46, 0.17, 10), 0.92), 1),
    part(at(new THREE.CylinderGeometry(0.44, 0.36, 0.14, 10), -0.9), 1),
    part(at(new THREE.SphereGeometry(0.13, 8, 6), 1.08), 1, 1),
  ]);
  return g;
}

// ---- spools and knots: silk and wood
const VSPOOL = `attribute vec4 aP,aC; attribute float aW; varying vec3 vN,vL; varying vec4 vC; varying float vW;
void main(){ vec3 q=position; if(aW<.5) q.yz*=mix(.62,1.,aC.z); float a=aC.w; q.yz=vec2(q.y*cos(a)-q.z*sin(a),q.y*sin(a)+q.z*cos(a)); vec3 n=normal; n.yz=vec2(n.y*cos(a)-n.z*sin(a),n.y*sin(a)+n.z*cos(a)); vL=position; vN=n; vC=aC; vW=aW; gl_Position=projectionMatrix*viewMatrix*vec4(aP.xyz+q*aP.w,1.); }`;
const FSPOOL = `${SILK} ${SHADE} varying vec3 vN,vL; varying vec4 vC; varying float vW;
void main(){ vec3 n=normalize(vN); if(vW>.5){ float r=length(vL.yz); vec3 w=mix(vec3(.80,.42,.20),vec3(.98,.66,.36),.5+.5*sin(r*26.)); gl_FragColor=vec4(shade(w,n)*1.25,1.); return; }
  float an=atan(vL.y,vL.z); float k=weave(vC.x,vec2(an*.5,fract(vL.x*1.72)*2.-1.),.24,vec2(.02,fwidth(vL.x)*3.44)); vec3 c=mix(dye(vC.x),dyeLight(vC.x),k*.85); gl_FragColor=vec4(c*(.5+.5*max(0.,n.y+n.z*.5))*vC.y,1.); }`;
function spoolShape() {
  const tag = (g, w) => {
      g.deleteAttribute('uv');
      g.rotateZ(Math.PI / 2);
      g.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(w), 1));
      return g;
    },
    disc = x => {
      const g = tag(
        lathe(
          [
            [0, -0.07],
            [0.9, -0.07],
            [1.02, 0],
            [0.9, 0.07],
            [0, 0.07],
          ],
          24,
          2,
        ),
        1,
      );
      return g.translate(x, 0, 0);
    };
  return mergeGeometries([
    tag(
      lathe(
        [
          [0.72, -0.8],
          [0.8, -0.4],
          [0.82, 0],
          [0.8, 0.4],
          [0.72, 0.8],
        ],
        24,
        2,
      ),
      0,
    ),
    disc(-0.86),
    disc(0.86),
  ]);
}
const VKNOT = `attribute vec4 aP,aC; attribute vec2 aW; varying vec3 vN,vL; varying vec4 vC; varying float vS;
void main(){ vec3 q=position; q*=aW.x>.5?aC.z:1.; float c=cos(aP.w),s=sin(aP.w); q=vec3(q.x*c+q.z*s,q.y,q.z*c-q.x*s); vec3 n=vec3(normal.x*c+normal.z*s,normal.y,normal.z*c-normal.x*s); vN=n; vL=position; vS=aW.y; vC=aC; vec4 mv=viewMatrix*vec4(aP.xyz+q,1.); mv.z+=.05; gl_Position=projectionMatrix*mv; }`;
const FKNOT = `${SILK} varying vec3 vN,vL; varying vec4 vC; varying float vS;
void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; float l=.45+.55*max(0.,dot(n,normalize(vec3(-.3,.75,.55)))); float k=weave(vC.x,vec2(vL.x+vL.z*.5,fract(vL.y*3.6)*2.-1.),.11,fwidth(vL.xy)*vec2(1.,7.2)); vec3 c=mix(dye(vC.x),dyeLight(vC.x),k*.55+.18*pow(l,4.)); gl_FragColor=vec4(c*l*vS*vC.y*1.15,1.); }`;
function knotShape() {
  const b = new Builder();
  bow(b, M(0, 0, 0.13), 0.36, '#ffffff', '#c8c8c8');
  const g = b.build(),
    n = g.attributes.position.count,
    c = g.attributes.color,
    w = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    w[i * 2] = 1;
    w[i * 2 + 1] = Math.min(1, 0.55 + 0.45 * c.getX(i));
  }
  for (const k of ['color', 'aP', 'uv']) g.deleteAttribute(k);
  g.setAttribute('aW', new THREE.BufferAttribute(w, 2));
  const r = new THREE.CylinderGeometry(0.125, 0.125, 0.2, 14, 1, true);
  r.deleteAttribute('uv');
  r.setAttribute(
    'aW',
    new THREE.BufferAttribute(
      new Float32Array(r.attributes.position.count * 2).map((_, i) => i % 2),
      2,
    ),
  );
  return mergeGeometries([g, r]);
}
export function createBits(root, quality) {
  const seg = [30, 40, 60, 80][quality],
    stars = many(root, 'stars', starShape(seg), 70, ['aP', 'aC', 'aS'], VSTAR, FSTAR, { transparent: true }),
    lanterns = many(root, 'post lanterns', lanternShape(quality > 1 ? 24 : 16), 20, ['aP', 'aC', 'aG'], VLAN, FLAN),
    spools = many(root, 'spools', spoolShape(), 12, ['aP', 'aC'], VSPOOL, FSPOOL),
    knots = many(root, 'knots', knotShape(), 64, ['aP', 'aC'], VKNOT, FKNOT);
  stars.mesh.renderOrder = 5;
  return { stars, lanterns, spools, knots };
}
