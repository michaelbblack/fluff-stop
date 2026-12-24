// What each member of staff wears besides the apron: one small thing that suits their gift and reads from the high play camera.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
    Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s),
  );
const A = new THREE.Color(),
  B = new THREE.Color(),
  C = new THREE.Color();
class Kit {
  parts = [];
  // color: css, [low, high] along y, or (x,y,z,out) => out; rough is kept per vertex so felt, straw and brass can share a draw
  add(geo, color, m = null, rough = 0.85) {
    let g = geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (!g.index) g = mergeVertices(g, 1e-5);
    g.computeBoundingBox();
    const p = g.attributes.position,
      b = g.boundingBox,
      c = new Float32Array(p.count * 3),
      r = new Float32Array(p.count).fill(rough);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      if (typeof color === 'function') color(x, y, z, C);
      else if (Array.isArray(color))
        C.copy(A.set(color[0])).lerp(B.set(color[1]), (y - b.min.y) / Math.max(1e-5, b.max.y - b.min.y));
      else C.set(color);
      C.toArray(c, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.setAttribute('aR', new THREE.BufferAttribute(r, 1));
    if (m) g.applyMatrix4(m);
    this.parts.push(g);
    return this;
  }
  done() {
    const g = mergeGeometries(this.parts);
    g.computeBoundingSphere();
    return g;
  }
}
const lathe = (pts, seg = 36) =>
    new THREE.LatheGeometry(
      new THREE.SplineCurve(pts.map(p => new THREE.Vector2(Math.max(p[0], 1e-4), p[1]))).getPoints(pts.length * 5),
      seg,
    ),
  ball = (r, n = 20) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7)),
  ring = (r, t, n = 40) => new THREE.TorusGeometry(r, t, 12, n).rotateX(Math.PI / 2);
const rope = (r, t, twist, bump) => {
  // two strands wound round each other, laid in a circle
  const a = [];
  for (const o of [0, Math.PI]) {
    const p = [];
    for (let i = 0; i < 90; i++) {
      const u = (i / 90) * Math.PI * 2,
        w = u * twist + o;
      p.push(
        new THREE.Vector3(
          Math.sin(u) * (r + Math.cos(w) * bump),
          Math.sin(w) * bump,
          Math.cos(u) * (r + Math.cos(w) * bump),
        ),
      );
    }
    a.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 140, t, 8, true));
  }
  return a;
};
const flower = (k, m, petals, size, color, heart) => {
  for (let i = 0; i < petals; i++)
    k.add(
      ball(size, 12),
      color,
      m
        .clone()
        .multiply(M(0, 0, 0, 0, (i / petals) * 6.283, 0))
        .multiply(M(0, 0.005, size * 1.05, -0.35, 0, 0, [0.62, 0.22, 1])),
      0.6,
    );
  k.add(ball(size * 0.5, 12), heart, m.clone().multiply(M(0, size * 0.22, 0, 0, 0, 0, [1, 0.7, 1])), 0.7);
};
const leaf = (k, m, l) =>
  k.add(ball(l, 10), ['#3f7a3c', '#7fb858'], m.clone().multiply(M(0, 0, l * 0.8, 0, 0, 0, [0.42, 0.1, 1])), 0.6);
const bow = (k, y, z, s, a, b) => {
  for (const d of [1, -1]) {
    k.add(ball(0.05 * s, 16), [b, a], M(d * 0.052 * s, y, z, 0, 0, d * 0.16, [1.05, 0.78, 0.42]), 0.7);
    k.add(ball(0.016 * s, 10), b, M(d * 0.03 * s, y, z + 0.016 * s, 0, 0, 0, [1.3, 0.5, 0.6]), 0.7);
  }
  k.add(ball(0.021 * s, 12), a, M(0, y, z + 0.012 * s, 0, 0, 0, [0.9, 1.1, 0.9]), 0.7);
};
const bell = (k, y, z) => {
  k.add(ball(0.026, 20), ['#c98a1e', '#ffd766'], M(0, y, z), 0.24);
  k.add(ring(0.0262, 0.0022, 28), '#b87a18', M(0, y, z), 0.3);
  k.add(ball(0.006, 8), '#5a3a14', M(0, y - 0.011, z + 0.0225), 0.6);
};

// 'head': origin on top of the skull between the ears, +Z forward. 'neck': the animal's own coordinates.
const WEAR = {
  marmalade: {
    at: 'head', // a wash-day headband, knotted at the side
    make(k) {
      const m = M(0, -0.022, -0.01, -0.06);
      rope(0.246, 0.021, 9, 0.013).forEach((g, i) => k.add(g, i ? '#4f8fd0' : '#fbf6ea', m, 0.9));
      for (const [a, l] of [
        [0.5, 0.055],
        [-0.45, 0.05],
      ])
        k.add(
          ball(l, 14),
          ['#dfe8f2', '#fbf6ea'],
          m
            .clone()
            .multiply(
              M(0.112 + (a > 0 ? 0.04 : -0.03), 0.03 + (a > 0 ? 0.03 : -0.012), 0.232, 0, 0.45, a, [1.1, 0.42, 0.5]),
            ),
          0.9,
        );
      k.add(ball(0.03, 14), '#4f8fd0', m.clone().multiply(M(0.112, 0.016, 0.232)), 0.9);
    },
  },
  patches: {
    at: 'head', // straight from the workbench
    make(k) {
      const m = M(0.11, 0.034, 0.12, 0.6, 0.45, -0.3, 1.25);
      leaf(k, m.clone().multiply(M(0.01, -0.006, 0, 0, 2.0)), 0.05);
      leaf(k, m.clone().multiply(M(0, -0.006, 0, 0, -1.5)), 0.045);
      flower(k, m, 7, 0.046, ['#f0547f', '#ff9db8'], '#ffc845');
      flower(k, m.clone().multiply(M(-0.082, -0.004, 0.022, 0, 0, 0.25)), 6, 0.029, '#fbeedd', '#ffb52e');
      flower(k, m.clone().multiply(M(0.05, -0.012, 0.075, 0.25)), 6, 0.025, '#b99cf0', '#ffe08a');
    },
  },
  juniper: {
    at: 'head', // a midnight beret with one brass star
    make(k) {
      const m = M(-0.02, -0.03, -0.01, 0.1, 0, 0.13);
      k.add(
        lathe([
          [0.12, 0],
          [0.15, 0.012],
          [0.2, 0.034],
          [0.196, 0.066],
          [0.13, 0.09],
          [0.05, 0.098],
          [0, 0.099],
        ]),
        ['#2b3a78', '#5267b8'],
        m,
        0.95,
      );
      k.add(ring(0.128, 0.014), '#26326a', m.clone().multiply(M(0, 0.004, 0)), 0.95);
      k.add(ball(0.013, 10), '#5267b8', m.clone().multiply(M(0, 0.108, 0, 0, 0, 0, [0.7, 1.5, 0.7])), 0.95);
      const s = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 6.283 + 1.5708,
          r = i % 2 ? 0.014 : 0.032;
        s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
      }
      k.add(
        new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelSize: 0.003, bevelThickness: 0.004, bevelSegments: 2 }),
        ['#e0a030', '#ffe08a'],
        m.clone().multiply(M(0.07, 0.05, 0.176, -0.35, 0.36)),
        0.25,
      );
    },
  },
  sunny: {
    at: 'head', // straw hat, ribbon, one daisy
    make(k) {
      const m = M(0, -0.012, -0.03, -0.2, 0, 0.05),
        straw = (x, y, z, c) => {
          const r = Math.hypot(x, z),
            w = 0.5 + 0.5 * Math.sin((r + y * 1.4) * 420);
          return c.set('#dcb25a').lerp(B.set('#fff2c4'), 0.45 + 0.55 * w);
        };
      k.add(
        lathe(
          [
            [0.3, -0.026],
            [0.292, -0.012],
            [0.22, 0.004],
            [0.155, 0.012],
            [0.15, 0.05],
            [0.138, 0.1],
            [0.09, 0.125],
            [0, 0.128],
          ],
          44,
        ),
        straw,
        m,
        0.8,
      );
      k.add(
        lathe(
          [
            [0.15, 0.008],
            [0.215, -0.002],
            [0.296, -0.03],
          ],
          44,
        ),
        '#c08f3a',
        m,
        0.9,
      );
      k.add(
        new THREE.CylinderGeometry(0.15, 0.158, 0.036, 40, 1, true),
        ['#c93f3f', '#f06a5a'],
        m.clone().multiply(M(0, 0.034, 0)),
        0.7,
      );
      flower(k, m.clone().multiply(M(0.1, 0.045, 0.128, 1.35, 0.66)), 8, 0.026, '#fffaf0', '#ffb52e');
    },
  },
  crumpet: {
    at: 'head', // the bellhop's cap: this one shows you to your bath
    make(k) {
      const m = M(0.03, -0.022, 0.0, 0.06, 0, -0.16);
      k.add(
        lathe([
          [0.116, 0],
          [0.121, 0.01],
          [0.128, 0.05],
          [0.132, 0.088],
          [0.122, 0.1],
          [0.06, 0.106],
          [0, 0.107],
        ]),
        ['#b52b34', '#ea5450'],
        m,
        0.85,
      );
      k.add(ring(0.122, 0.0075), '#f2be4c', m.clone().multiply(M(0, 0.014, 0)), 0.3);
      k.add(ring(0.131, 0.0055), '#f2be4c', m.clone().multiply(M(0, 0.088, 0)), 0.3);
      k.add(ball(0.017, 14), '#f2be4c', m.clone().multiply(M(0, 0.114, 0, 0, 0, 0, [1, 0.8, 1])), 0.25);
      for (const a of [-0.32, 0, 0.32])
        k.add(ball(0.0095, 10), '#ffd977', m.clone().multiply(M(Math.sin(a) * 0.129, 0.05, Math.cos(a) * 0.129)), 0.25);
    },
  },
  koda: {
    at: 'head', // a knitted hat with a bobble
    make(k) {
      const m = M(0, -0.03, -0.01, -0.1),
        knit = (x, y, z, c) => {
          const a = Math.atan2(x, z),
            band = y > 0.05 && y < 0.082;
          return c
            .set(band ? '#ffffff' : '#3f8fd6')
            .multiplyScalar(0.84 + 0.16 * Math.abs(Math.sin(a * 14 + Math.sin(y * 260) * 0.5)));
        };
      k.add(
        lathe(
          [
            [0.15, 0.01],
            [0.152, 0.05],
            [0.138, 0.095],
            [0.095, 0.13],
            [0.04, 0.146],
            [0, 0.148],
          ],
          64,
        ),
        knit,
        m,
        0.95,
      );
      k.add(
        ring(0.146, 0.024, 64),
        (x, y, z, c) => c.set('#eaf2fb').multiplyScalar(0.82 + 0.18 * Math.abs(Math.sin(Math.atan2(x, z) * 16))),
        m.clone().multiply(M(0, 0.014, 0)),
        0.95,
      );
      const p = new THREE.IcosahedronGeometry(0.047, 4),
        v = p.attributes.position;
      for (let i = 0; i < v.count; i++) {
        const q = 1 + 0.13 * Math.sin(v.getX(i) * 190) * Math.sin(v.getY(i) * 170) * Math.cos(v.getZ(i) * 180);
        v.setXYZ(i, v.getX(i) * q, v.getY(i) * q, v.getZ(i) * q);
      }
      const pg = mergeVertices(p.deleteAttribute('normal').deleteAttribute('uv'), 1e-4);
      pg.computeVertexNormals();
      k.add(pg, ['#cfdcec', '#ffffff'], m.clone().multiply(M(0, 0.176, 0)), 1);
    },
  },
  cocoa: {
    at: 'head', // the folded towel every bather balances on their head
    make(k) {
      const m = M(0, -0.008, 0.0, -0.06, 0.22);
      [
        [0, 0.236, 0.15],
        [0.034, 0.226, 0.144],
        [0.068, 0.216, 0.136],
      ].forEach(([y, w, d], i) => {
        const g = new RoundedBoxGeometry(w, 0.036, d, 4, 0.0165);
        k.add(
          g,
          (x, _, z, c) => {
            const s = Math.abs(x);
            return c.set(
              (s > 0.062 && s < 0.074) || (s > 0.081 && s < 0.087) ? '#ef7a66' : i === 1 ? '#f1e6d4' : '#fffaf0',
            );
          },
          m.clone().multiply(M(0, y, 0, 0, 0, (i - 1) * 0.02)),
          1,
        );
      });
    },
  },
  ranger: {
    at: 'head', // a park ranger's broad hat
    make(k) {
      const m = M(0, 0.006, -0.0, -0.16, 0, 0.07, 0.84);
      k.add(
        lathe([
          [0.268, 0.0],
          [0.262, 0.012],
          [0.2, 0.008],
          [0.142, 0.012],
          [0.134, 0.05],
          [0.122, 0.105],
          [0.078, 0.132],
          [0.028, 0.116],
          [0, 0.112],
        ]),
        ['#7a5a34', '#b08a55'],
        m,
        0.9,
      );
      k.add(
        lathe([
          [0.14, 0.006],
          [0.2, -0.001],
          [0.266, -0.004],
        ]),
        '#6b4c2a',
        m,
        0.95,
      );
      k.add(
        new THREE.CylinderGeometry(0.133, 0.141, 0.024, 40, 1, true),
        '#3f6b3a',
        m.clone().multiply(M(0, 0.03, 0)),
        0.7,
      );
      k.add(
        ball(0.02, 18),
        ['#c98a1e', '#ffd766'],
        m.clone().multiply(M(0, 0.034, 0.139, 0, 0, 0, [1, 1.1, 0.35])),
        0.25,
      );
    },
  },
  bee: {
    at: 'neck',
    make(k, n) {
      k.add(ring(1, 0.075, 48), '#d8434e', M(0, n.y, n.z, 0.16, 0, 0, [n.r, n.r, n.r * n.d]), 0.55);
      bell(k, n.y - 0.034, n.z + n.r * n.d + 0.014);
    },
  },
  pj: { at: 'neck', make: (k, n) => bow(k, n.y - 0.022, n.z + n.r * n.d + 0.012, 1.05, '#ff6f61', '#c93f44') },
  kiko: {
    at: 'neck',
    make(k, n) {
      k.add(ring(1, 0.075, 48), '#f0b63e', M(0, n.y, n.z, 0.16, 0, 0, [n.r, n.r, n.r * n.d]), 0.55);
      bell(k, n.y - 0.034, n.z + n.r * n.d + 0.014);
    },
  },
};
const LIB = {};
let mat = null;
const material = () => {
  if (mat) return mat;
  mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aR; varying float vR; varying vec3 vOP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aR; vOP=position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vR; varying vec3 vOP;')
      .replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor=vR; { float f=smoothstep(.5,.7,vR); vec3 q=vOP*520.; float w=sin(q.x)*sin(q.y)*sin(q.z); diffuseColor.rgb*=1.+f*.07*w*smoothstep(3.,1.,length(fwidth(q))); }`,
      )
      .replace(
        '#include <opaque_fragment>',
        `{ vec3 V=normalize(vViewPosition); float fr=pow(1.-saturate(dot(normal,V)),3.); float brass=1.-smoothstep(.2,.45,vR); vec3 R=reflect(-V,normal); outgoingLight+=diffuseColor.rgb*(fr*.2+brass*(smoothstep(-.1,.9,R.y)*.9+.15)); }\n#include <opaque_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => 'flair';
  return mat;
};
/** neck: where a collar sits on this animal: height, depth, radius, and how deep the neck is for its width. */
export function createFlair(who, neck) {
  const W = WEAR[who];
  if (!W) return null;
  if (!LIB[who]) {
    const k = new Kit();
    W.make(k, neck);
    LIB[who] = k.done();
  }
  const mesh = new THREE.Mesh(LIB[who], material());
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData.at = W.at;
  return mesh;
}
