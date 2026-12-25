// What stands in the garden at night: posts, spool stands, the bell by the steps, and the rugs with their blankets.
import * as THREE from 'three';
import { Builder, M, along, ball, blob, getKit, lathe, petal, rbox, rng, tube } from '../../props-kit.js';
import { BELL, POSTS, STANDS } from './night.js';
import { SILK } from './stage-silk.js';
export const TOP = 1.34, // how high the posts are
  LAMP = 1.62; // and the middle of the lantern on top
const RED = '#c2453d',
  DARK = '#6d2a2e',
  WOOD = '#b06a3c',
  GOLD = '#f2b544';
function post(b, r) {
  b.add(
    lathe([
      [0.115, 0],
      [0.1, 0.12],
      [0.07, 0.26],
      [0.062, 0.6],
      [0.06, 1],
      [0.075, TOP - 0.04],
      [0.05, TOP],
    ]),
    [DARK, RED],
    { cell: 1, uv: 'long', rough: 0.5 },
  );
  for (const y of [0.28, 0.86])
    b.add(new THREE.TorusGeometry(0.072, 0.02, 6, 16), GOLD, { m: M(0, y, 0, Math.PI / 2), rough: 0.35, emis: 0.12 });
  // a ring of round stones and a few leaves at the foot
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + r() * 0.5,
      s = 0.075 + r() * 0.045;
    b.add(blob(s, 0.12, 3, i + r() * 9, 9, 7), ['#6f6a90', '#aaa3c8'], {
      m: M(Math.cos(a) * 0.17, 0.03, Math.sin(a) * 0.17, 0, r() * 6, 0, [1, 0.7, 1]),
      cell: 2,
    });
  }
  for (let i = 0; i < 5; i++)
    b.add(petal(0.24 + r() * 0.1, 0.075, { rise: 1.05, curl: -0.9, tip: 3 }), along('#1f5a55', '#58a08c'), {
      m: M(0, 0.02, 0, 0, r() * 6.283, 0),
      cell: 12,
      sway: 0.008,
    });
}
function stand(b, r) {
  b.add(rbox(1.02, 0.12, 0.66, 0.05), ['#7a3f2c', WOOD], { m: M(0, 0.06, 0.03), cell: 1, uv: 'long' });
  for (const s of [-1, 1]) {
    b.add(
      lathe([
        [0.075, 0],
        [0.055, 0.12],
        [0.05, 0.5],
        [0.062, 0.62],
        [0.03, 0.7],
      ]),
      [DARK, RED],
      { m: M(s * 0.42, 0.1, -0.06), cell: 1, uv: 'long', rough: 0.5 },
    );
    b.add(ball(0.062, 12, 9), GOLD, { m: M(s * 0.42, 0.82, -0.06), rough: 0.3, emis: 0.15 });
  }
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.88, 8), WOOD, {
    m: M(0, 0.6, -0.06, 0, 0, Math.PI / 2),
    cell: 1,
    uv: 'long',
  });
  for (let i = 0; i < 6; i++)
    b.add(petal(0.2 + r() * 0.1, 0.07, { rise: 0.9, curl: -0.8 }), along('#1f5a55', '#58a08c'), {
      m: M((r() - 0.5) * 1.05, 0.02, r() < 0.5 ? -0.32 : 0.36, 0, r() * 6.283),
      cell: 12,
      sway: 0.008,
    });
}
const BX = 0.36;
function bellFrame(b) {
  for (const s of [-1, 1])
    b.add(
      lathe([
        [0.07, 0],
        [0.05, 0.1],
        [0.045, 1.2],
        [0.05, 1.3],
      ]),
      [DARK, RED],
      { m: M(s * BX, 0, 0), cell: 1, uv: 'long', rough: 0.5 },
    );
  b.add(
    tube(
      [
        [-0.56, 1.37, 0],
        [-0.3, 1.3, 0],
        [0, 1.28, 0],
        [0.3, 1.3, 0],
        [0.56, 1.37, 0],
      ],
      0.05,
      14,
      8,
    ),
    RED,
    { rough: 0.5 },
  );
  b.add(rbox(0.8, 0.045, 0.05, 0.02), RED, { m: M(0, 1.12, 0), rough: 0.5 });
}
/** The bell itself hangs from the bar, so it can swing. */
function bell(b) {
  b.add(
    lathe([
      [0.02, 0],
      [0.09, -0.02],
      [0.13, -0.1],
      [0.15, -0.24],
      [0.2, -0.36],
      [0.185, -0.38],
      [0.12, -0.26],
    ]),
    ['#e08a28', '#ffd670'],
    { rough: 0.25, emis: 0.22 },
  );
  b.add(ball(0.045, 10, 8), '#9a4b22', { m: M(0, -0.38, 0) });
  b.add(new THREE.TorusGeometry(0.035, 0.012, 6, 12), GOLD, { m: M(0, 0.02, 0) });
  b.add(
    tube(
      [
        [0, -0.4, 0],
        [0.01, -0.52, 0.02],
        [0, -0.66, 0.02],
      ],
      0.014,
      8,
      5,
    ),
    '#ff7a6b',
    { sway: 0.01 },
  );
}
// ---- rugs: one half in each of the two colors that send this pair to sleep, with the same weave as the ribbons
function rugShape(blanket, quality) {
  const N = [32, 48, 64, 80][quality],
    p = [],
    e = [],
    ix = [],
    rows = blanket
      ? [
          [0, 0.4, 0],
          [0.3, 0.385, 0],
          [0.6, 0.31, 0],
          [0.82, 0.2, 0],
          [0.97, 0.09, 0],
          [1.06, 0.04, 1],
        ]
      : [
          [0, 0.075, 0],
          [0.5, 0.08, 0],
          [0.86, 0.095, 0],
          [0.93, 0.07, 0],
          [0.99, 0.105, 1],
          [1.05, 0.07, 1],
          [1.07, 0.01, 1],
        ];
  rows.forEach(([r, y, edge], j) => {
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2,
        w = edge ? 1 + 0.028 * Math.abs(Math.sin(a * 9)) : 1;
      if (blanket) p.push(Math.cos(a) * r * 0.86 * w, y * 1.5, Math.sin(a) * r * 0.5 * w - 0.16);
      else p.push(Math.cos(a) * r * w * 1.02, y, Math.sin(a) * r * w * 0.92);
      e.push(edge);
      if (j && i < N) {
        const o = (j - 1) * (N + 1) + i;
        ix.push(o, o + 1, o + N + 1, o + 1, o + N + 2, o + N + 1);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 1));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
function cloth(state) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aE; attribute vec4 aRug; varying vec4 vRug; varying vec3 vQ;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRug=aRug; vQ=vec3(position.xz,aE);')
      // over the blades of grass, under whoever sits on it
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nmvPosition.z+=.13; gl_Position=projectionMatrix*mvPosition;',
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vRug; varying vec3 vQ; ${SILK}`)
      .replace(
        '#include <color_fragment>',
        `float sd=step(0.,vQ.x+.05*sin(vQ.y*9.)),kc=mix(vRug.x,vRug.y,sd); float seam=abs(vQ.x+.05*sin(vQ.y*9.));
         vec2 qq=kc<.5?vec2(0.,fract(length(vQ.xy)*2.7)*2.-1.):kc<1.5?vec2(vQ.y*.95,fract(vQ.x*3.1)*2.-1.):vec2((vQ.y+vQ.x*.8)*1.25,0.);
         vec2 px=fwidth(vQ.xy); float pat=weave(kc,qq,kc<.5?.2:.17,kc<.5?vec2(0.,(px.x+px.y)*3.8):vec2(px.y+px.x*.5,px.x*6.2)); vec3 ink=mix(dye(kc)*.82,dyeLight(kc),pat*.8);
         float quilt=.88+.12*sin(length(vQ.xy)*34.); vec3 cream=vec3(1.,.88,.72); ink*=quilt;
         float zz=vRug.w>1.5?vRug.w-2.:0.,ask=vRug.w>1.5?0.:max(0.,vRug.w*(sd<.5?1.:-1.)); // asleep: the pattern steps back and lamplight comes up from below
         ink=mix(ink,ink*.5+vec3(.34,.15,.05),zz*.22); ink=mix(ink,cream,1.-smoothstep(.028,.042,seam)); ink=mix(ink,mix(cream,vec3(1.,.66,.2),zz),vQ.z*.92); diffuseColor.rgb=ink;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(vRug.z+ask*.75+zz*vQ.z*1.1);',
      );
  };
  m.customProgramCacheKey = () => 'ribbon rug';
  const n = 6;
  const make = (g, name) => {
    const mesh = new THREE.InstancedMesh(g, m, n),
      a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    g.setAttribute('aRug', a);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    return mesh;
  };
  return [make(rugShape(false, state), 'rugs'), make(rugShape(true, state), 'blankets')];
}
export function createSet(root, quality) {
  const kit = getKit(quality),
    r = rng(41),
    b = new Builder(),
    c = new Builder();
  for (const q of POSTS) b.at(M(q.x, 0, q.z), k => post(k, r));
  for (const q of STANDS) b.at(M(q.x, 0, q.z), k => stand(k, r));
  b.at(M(BELL.x, 0, BELL.z), bellFrame);
  bell(c);
  const set = new THREE.Mesh(b.build(), kit.mat),
    ding = new THREE.Mesh(c.build(), kit.mat);
  set.name = 'posts and stands';
  ding.name = 'bell';
  ding.position.set(BELL.x, 1.1, BELL.z);
  set.castShadow = set.receiveShadow = ding.receiveShadow = true;
  // the lawn is deeper in shade than whoever stands on it, so ribbons and faces both stand out; and a warm lamp on every sleeping pair does the opposite
  const quad = new THREE.InstancedBufferGeometry(),
    lamps = new THREE.InstancedBufferAttribute(new Float32Array(28), 4),
    power = new THREE.InstancedBufferAttribute(new Float32Array(7), 1);
  quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  quad.setAttribute('aQ', lamps);
  quad.setAttribute('aL', power);
  quad.instanceCount = 7;
  power.array[0] = -1;
  const late = { uFin: { value: 0 } };
  const shade = new THREE.Mesh(
    quad,
    new THREE.ShaderMaterial({
      uniforms: late,
      vertexShader: `attribute vec4 aQ; attribute float aL; varying vec2 p; varying float k; void main(){ p=position.xy; k=aL; vec4 mv;
        if(aL<0.){ mv=viewMatrix*vec4(p.x*12.5,.04,-p.y*8.+.2,1.); mv.z+=.12; } else { mv=viewMatrix*vec4(aQ.xyz,1.); mv.xy+=p*vec2(1.,.72)*aQ.w; mv.z+=.55; } gl_Position=projectionMatrix*mv; }`,
      // twice this times what is there already: a half leaves it alone
      fragmentShader: `uniform float uFin; varying vec2 p; varying float k; void main(){ if(k<0.){ float r=length(p*p); gl_FragColor=vec4(.5*mix(vec3(.34,.48,.70)*(1.-.5*uFin),vec3(1.),smoothstep(.45+.15*uFin,1.,r)),.5); }
        else { float g=1.-smoothstep(.35,1.,length(p)); gl_FragColor=vec4(.5*(1.+vec3(1.15,.9,.62)*g*k),.5); } }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.DstColorFactor,
      blendDst: THREE.SrcColorFactor,
    }),
  );
  shade.name = 'shade and lamplight';
  shade.frustumCulled = false;
  shade.renderOrder = -1;
  root.add(shade);
  const [rugs, blankets] = cloth(quality),
    m = new THREE.Matrix4();
  root.add(set, ding, rugs, blankets);
  return {
    ding,
    /** 0..1: the last look, with the lawn darker still. */
    late: v => (late.uFin.value = v),
    /** k: which rug. grow: 0..1, how far the blanket is over them. mode: 0..1 the left half is asked for, -1..0 the right one, 2..3 asleep. */
    rug(k, q, c1, c2, glow, grow, mode) {
      rugs.setMatrixAt(k, m.makeTranslation(q.x, 0, q.z));
      m.makeScale(0.6 + 0.4 * grow, Math.max(0.001, grow), 0.6 + 0.4 * grow).setPosition(
        q.x,
        grow > 0.01 ? 0 : -5,
        q.z,
      );
      blankets.setMatrixAt(k, m);
      rugs.geometry.attributes.aRug.setXYZW(k, c1, c2, glow, mode);
      blankets.geometry.attributes.aRug.setXYZW(k, c2, c1, glow + 0.08, 0); // the other way round, to show against the rug
    },
    /** Warm light on the two who sleep there. */
    lift(k, q, much) {
      lamps.setXYZW(k + 1, q.x + q.lean, 0.42, q.z, 1.15);
      power.setX(k + 1, much);
    },
    done() {
      lamps.needsUpdate = power.needsUpdate = true;
      for (const o of [rugs, blankets]) o.instanceMatrix.needsUpdate = o.geometry.attributes.aRug.needsUpdate = true;
    },
    /** The shared kit stays; the rest goes. */
    keep: kit.mat,
  };
}
