// The machines that belong to one garden or another: kettles, warm-air dryers, firesides, a tram and conveyor belts.
import * as THREE from 'three';
import { LEVEL, SCENT, has } from './level.js';
import { Builder, CELL, M, TAU, rbox, ball, lathe, tube, blob, getKit } from './props-kit.js';
import { log } from './props-items.js';
const WOOD = ['#8a5230', '#c98a55'],
  IRON = ['#4b3f4e', '#6d6072'],
  BRASS = ['#c98a2e', '#ffd982'];
const ease = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt));

export function kettleStand(b, m) {
  // a little clay stove with a coal glow in its mouth
  b.at(M(m.x, 0, m.z), b => {
    b.add(
      lathe(
        [
          [0, 0],
          [0.4, 0],
          [0.43, 0.05],
          [0.4, 0.14],
          [0.41, 0.3],
          [0.38, 0.4],
          [0.3, 0.43],
          [0.26, 0.4],
          [0, 0.39],
        ],
        36,
        2,
      ),
      ['#b8573a', '#f0a070'],
      { cell: CELL.stone, rough: 0.85, fuzz: 0.5 },
    );
    b.add(
      lathe(
        [
          [0.4, 0.3],
          [0.435, 0.32],
          [0.435, 0.36],
          [0.39, 0.38],
        ],
        36,
        2,
      ),
      CREAMY,
      { rough: 0.7 },
    );
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU;
      b.add(ball(0.028, 8, 6), '#fff1d6', {
        m: M(Math.cos(a) * 0.425, 0.2, Math.sin(a) * 0.425, 0, 0, 0, [1, 1, 0.5]),
      });
    }
    b.add(new THREE.CircleGeometry(0.15, 24, 0, Math.PI), '#ff8a3a', { m: M(0, 0.06, 0.418, -0.06, 0, 0), emis: 1 });
    b.add(new THREE.TorusGeometry(0.155, 0.022, 8, 20, Math.PI), '#8c3f2c', { m: M(0, 0.06, 0.42, -0.06, 0, 0) });
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU + 0.5;
      b.add(rbox(0.07, 0.07, 0.07, 0.02, 1), IRON, { m: M(Math.cos(a) * 0.24, 0.45, Math.sin(a) * 0.24, 0, -a, 0) });
    }
  });
}
const CREAMY = ['#ffe9c9', '#fff8ea'];
function kettleGeo(c) {
  // round enamel kettle, spout to the right
  const b = new Builder();
  b.add(
    lathe(
      [
        [0, 0],
        [0.2, 0],
        [0.27, 0.05],
        [0.295, 0.14],
        [0.26, 0.24],
        [0.17, 0.3],
        [0.12, 0.31],
        [0, 0.31],
      ],
      36,
      3,
    ),
    c,
    { rough: 0.28, vary: 0.01 },
  );
  b.add(
    lathe(
      [
        [0.205, 0.262],
        [0.222, 0.27],
        [0.2, 0.29],
        [0.19, 0.28],
      ],
      32,
      2,
    ),
    '#fff4dc',
    { rough: 0.4 },
  );
  b.add(
    tube(
      [
        [0.22, 0.12, 0],
        [0.34, 0.16, 0],
        [0.38, 0.26, 0],
        [0.45, 0.31, 0],
      ],
      0.05,
      14,
      10,
      false,
      0.6,
    ),
    c,
    { rough: 0.28 },
  );
  b.add(
    tube(
      [
        [-0.2, 0.26, 0],
        [-0.18, 0.42, 0],
        [0, 0.5, 0],
        [0.18, 0.42, 0],
        [0.2, 0.26, 0],
      ],
      0.022,
      20,
      8,
    ),
    IRON,
    { rough: 0.5 },
  );
  b.add(
    tube(
      [
        [-0.09, 0.487, 0],
        [0, 0.503, 0],
        [0.09, 0.487, 0],
      ],
      0.036,
      8,
      8,
    ),
    WOOD,
    { cell: CELL.wood },
  );
  for (const [x, y, k] of [
    [-0.13, 0.15, 0],
    [0, 0.11, 1],
    [0.12, 0.16, 0],
  ])
    b.add(ball(0.034, 10, 8), k ? '#ffd23f' : '#fff4dc', {
      m: M(x, y, 0.262 - Math.abs(x) * 0.22, 0, 0, 0, [1, 1, 0.35]),
    });
  return b.build();
}
const lidGeo = c => {
  const b = new Builder();
  b.add(
    lathe(
      [
        [0, 0.0],
        [0.16, 0],
        [0.165, 0.02],
        [0.1, 0.06],
        [0, 0.07],
      ],
      28,
      2,
    ),
    c,
    { rough: 0.28 },
  );
  b.add(ball(0.035, 12, 8), BRASS, { m: M(0, 0.09, 0), rough: 0.3 });
  return b.build();
};
export function dryerPad(b, m, i) {
  // a warm grille to sit on, with two swan-necked blowers behind it
  const c = [
    ['#ff7a6b', '#ffa394'],
    ['#38b3b0', '#7adcd4'],
    ['#f0a02c', '#ffcf6e'],
  ][i % 3];
  b.at(M(m.x, 0, m.z), b => {
    b.add(rbox(1.4, 0.09, 1.12, 0.04, 3), ['#e9e2ea', '#fffaf6'], { m: M(0, 0.045, 0), rough: 0.5 });
    b.add(rbox(1.18, 0.03, 0.9, 0.015, 2), c, { m: M(0, 0.092, 0), rough: 0.6 });
    for (let k = -4; k <= 4; k++)
      b.add(rbox(0.05, 0.02, 0.74, 0.01, 1), '#7a4d5a', { m: M(k * 0.12, 0.106, 0), rough: 0.8 });
    for (const s of [-1, 1]) {
      b.add(
        lathe(
          [
            [0, 0],
            [0.1, 0],
            [0.11, 0.04],
            [0.06, 0.08],
            [0.045, 0.12],
          ],
          18,
          2,
        ),
        c,
        { m: M(s * 0.56, 0.09, -0.44), rough: 0.4 },
      );
      b.add(
        tube(
          [
            [s * 0.56, 0.14, -0.44],
            [s * 0.58, 0.6, -0.47],
            [s * 0.5, 0.92, -0.4],
            [s * 0.36, 0.98, -0.22],
          ],
          0.04,
          18,
          8,
        ),
        ['#d8cfe0', '#fff'],
        { rough: 0.3 },
      );
      b.at(M(s * 0.33, 0.965, -0.17, 0.55, s * -0.35, 0), b => {
        b.add(
          lathe(
            [
              [0.05, -0.1],
              [0.08, -0.06],
              [0.15, 0.02],
              [0.17, 0.1],
              [0.15, 0.1],
              [0.1, 0.02],
            ],
            22,
            2,
          ).rotateX(Math.PI / 2),
          c,
          { rough: 0.35 },
        );
        b.add(new THREE.CircleGeometry(0.13, 20), '#ffcf8a', { m: M(0, 0, 0.06), emis: 0.7 });
      });
    }
  });
}
function woodpile(b, w) {
  b.at(M(w.x, 0, w.z), b => {
    for (const [x, y, k] of [
      [-0.27, 0, 0],
      [0, 0, 1],
      [0.27, 0, 2],
      [-0.14, 0.19, 3],
      [0.14, 0.19, 4],
      [0, 0.37, 5],
    ])
      log(b, M(x, y + 0.1, ((k % 3) - 1) * 0.03, 0, Math.PI / 2 + ((k % 2) - 0.5) * 0.1, 0));
    for (const s of [-1, 1]) {
      b.add(rbox(0.06, 0.5, 0.06, 0.02, 2), WOOD, {
        m: M(s * 0.44, 0.25, 0.16, 0, 0, s * -0.06),
        cell: CELL.wood,
        uv: 'long',
      });
      b.add(rbox(0.06, 0.5, 0.06, 0.02, 2), WOOD, {
        m: M(s * 0.44, 0.25, -0.16, 0, 0, s * -0.06),
        cell: CELL.wood,
        uv: 'long',
      });
    }
    b.add(rbox(1.0, 0.06, 0.5, 0.02, 2), WOOD, { m: M(0, 0.02, 0), cell: CELL.wood, uv: 'long' });
  });
}
function hearth(b, x, z) {
  b.at(M(x, 0, z), b => {
    b.add(
      lathe(
        [
          [0, 0],
          [0.25, 0],
          [0.28, 0.05],
          [0.25, 0.15],
          [0.21, 0.17],
          [0.17, 0.1],
          [0, 0.09],
        ],
        24,
        2,
      ),
      ['#8d8594', '#cfc6d2'],
      { cell: CELL.stone, rough: 0.9, fuzz: 0.5 },
    );
    for (const a of [0.4, 2.5, 4.6]) log(b, M(Math.cos(a) * 0.06, 0.15, Math.sin(a) * 0.06, 0, a, 0.25, 0.62));
  });
}
function flameGeo() {
  const b = new Builder();
  for (const [x, z, s, c] of [
    [0, 0, 1, '#ff8a2a'],
    [0.07, 0.03, 0.7, '#ffb03a'],
    [-0.07, 0.02, 0.75, '#ff9a30'],
    [0, 0.05, 0.62, '#ffe27a'],
  ])
    b.add(
      lathe(
        [
          [0, 0],
          [0.07, 0.03],
          [0.085, 0.1],
          [0.05, 0.2],
          [0, 0.32],
        ],
        12,
        3,
      ),
      c,
      { m: M(x, 0, z, 0, 0, x * -1.5, s), emis: 1, vary: 0 },
    );
  return b.build();
}
// a rounded little tram with a sleepy smile at both ends
function tramGeo() {
  const b = new Builder(),
    C = ['#e8604f', '#ff8d77'],
    W = '#fff4e2';
  b.add(rbox(0.98, 0.62, 3.7, 0.2, 4), C, { m: M(0, 0.52, 0), rough: 0.35, vary: 0.01 });
  b.add(rbox(0.99, 0.1, 3.72, 0.05, 2), W, { m: M(0, 0.66, 0), rough: 0.5 });
  b.add(rbox(0.9, 0.56, 3.5, 0.2, 4), W, { m: M(0, 1.02, 0), rough: 0.4, vary: 0.01 });
  b.add(rbox(0.96, 0.13, 3.6, 0.06, 3), ['#c94c40', '#ff9a83'], { m: M(0, 1.33, 0), rough: 0.4 });
  b.add(rbox(0.5, 0.1, 1.7, 0.04, 2), W, { m: M(0, 1.43, 0) });
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++)
      b.add(rbox(0.03, 0.32, 0.62, 0.014, 2), ['#ffd98a', '#fff0bd'], {
        m: M(s * 0.452, 1.04, (k - 1.5) * 0.8),
        emis: 0.55,
        rough: 0.2,
      });
    b.add(rbox(0.66, 0.32, 0.03, 0.014, 2), ['#ffd98a', '#fff0bd'], {
      m: M(0, 1.05, s * 1.752),
      emis: 0.5,
      rough: 0.2,
    });
    for (const x of [-1, 1]) {
      b.add(ball(0.085, 16, 10), '#fff3bf', { m: M(x * 0.28, 0.56, s * 1.86, 0, 0, 0, [1, 1, 0.5]), emis: 1 });
      b.add(ball(0.05, 10, 8), '#ff9fb0', { m: M(x * 0.39, 0.46, s * 1.83, 0, 0, 0, [1.3, 0.8, 0.4]) });
    }
    b.add(
      tube(
        [
          [-0.1, 0.5, s * 1.862],
          [0, 0.45, s * 1.872],
          [0.1, 0.5, s * 1.862],
        ],
        0.016,
        10,
        6,
      ),
      '#7a3b30',
    );
    b.add(rbox(0.9, 0.12, 0.12, 0.04, 2), '#8c3f38', { m: M(0, 0.26, s * 1.82) });
  }
  for (const z of [-1.1, 1.1])
    for (const s of [-1, 1])
      for (const d of [-0.24, 0.24])
        b.add(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 18).rotateZ(Math.PI / 2), IRON, {
          m: M(s * 0.36, 0.16, z + d),
        });
  return b.build();
}
const barGeo = len => {
  const b = new Builder();
  for (let k = 0; k < 6; k++)
    b.add(rbox(0.06, 0.075, len / 6 - 0.004, 0.015, 1), k % 2 ? '#fff6e8' : '#ff7a6b', {
      m: M(0, 0, ((k + 0.5) * len) / 6),
      rough: 0.5,
    });
  b.add(rbox(0.1, 0.15, 0.16, 0.03, 2), '#7a4d5a', { m: M(0, 0, -0.05) });
  return b.build();
};
function beltFrame(b, q) {
  const w = Math.abs(q.x1 - q.x0) + 0.5,
    x = (q.x0 + q.x1) / 2,
    d = Math.sign(q.x1 - q.x0);
  b.at(M(x, 0, q.z), b => {
    b.add(rbox(w, 0.1, 0.46, 0.045, 3), ['#3e3850', '#544c6a'], { m: M(0, 0.4, 0), rough: 0.9 });
    for (const s of [-1, 1]) {
      b.add(rbox(w + 0.04, 0.12, 0.07, 0.03, 2), ['#d9668f', '#ff9cc2'], { m: M(0, 0.42, s * 0.255), rough: 0.4 });
      for (const e of [-1, 0, 1])
        b.add(rbox(0.08, 0.4, 0.08, 0.02, 2), ['#6a5a80', '#8f80a8'], { m: M(e * (w / 2 - 0.22), 0.2, s * 0.2) });
    }
    b.add(rbox(0.07, 0.2, 0.5, 0.03, 2), '#ffd23f', { m: M(d * (w / 2 + 0.02), 0.47, 0), emis: 0.25 });
    b.add(ball(0.05, 12, 8), '#8df0c0', { m: M(-d * (w / 2 - 0.02), 0.52, 0.255), emis: 0.9 });
  });
}
const chevron = () => {
  const s = new THREE.Shape();
  s.moveTo(-0.07, -0.15);
  s.lineTo(0.03, -0.15);
  s.lineTo(0.11, 0);
  s.lineTo(0.03, 0.15);
  s.lineTo(-0.07, 0.15);
  s.lineTo(0.01, 0);
  return new Builder()
    .add(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), '#ffd98a', { emis: 0.35, vary: 0 })
    .build();
};
export const BELT_Y = 0.455;

export function createGadgets(root, quality) {
  const kit = getKit(quality),
    parts = [],
    b = new Builder(),
    mk = (g, shadow = true, to = root) => {
      const m = new THREE.Mesh(g, kit.mat);
      m.castShadow = shadow;
      m.receiveShadow = true;
      to.add(m);
      return m;
    };
  let built = false;
  const base = f => {
    f(b);
    built = true;
  };
  if (has('kettle')) {
    const foamG = (() => {
      const f = new Builder(),
        R = [
          [0, 0, 0.2],
          [0.2, 0.05, 0.15],
          [-0.19, 0.08, 0.16],
          [0.06, 0.21, 0.15],
          [-0.1, -0.19, 0.14],
          [0.27, 0.22, 0.1],
          [-0.28, -0.1, 0.1],
          [0.14, -0.2, 0.13],
        ];
      for (const [x, z, r] of R)
        f.add(blob(r, 0.08, 5, x * 9, 14, 9), ['#e9dcf5', '#ffffff'], {
          m: M(x * 1.5, 0.0, z * 1.5, 0, 0, 0, [1, 0.62, 1]),
          rough: 0.9,
          fuzz: 0.9,
          emis: 0.06,
        });
      return f.build();
    })();
    LEVEL.mortars.forEach((q, i) => {
      const c = [
          ['#3f8f9a', '#7fd0d2'],
          ['#d86a7e', '#ff9fae'],
        ][i % 2],
        g = new THREE.Group();
      g.position.set(q.x, 0.475, q.z);
      root.add(g);
      const body = mk(kettleGeo(c), true, g),
        lid = mk(lidGeo(c), true, g),
        foam = mk(foamG, false);
      foam.position.set(q.x, 0.44, q.z);
      lid.position.y = 0.305;
      let t = i,
        f = 0,
        h = 0;
      parts.push((dt, S, fx) => {
        const s = S?.mortars?.[i];
        if (!s) return;
        t += dt;
        h = ease(h, s.item ? (s.done ? 1 : 0.35 + 0.4 * s.p) : 0, 6, dt);
        f = ease(f, s.foam ? 0.35 + 0.65 * s.foam : 0, s.foam ? 9 : 7, dt);
        const w = h > 0.9 ? 1 : h * 0.5;
        g.rotation.set(Math.sin(t * 31) * 0.025 * w, i ? 0.5 : -0.4, Math.sin(t * 37) * 0.03 * w);
        lid.position.y = 0.305 + Math.abs(Math.sin(t * 17)) * 0.045 * w * (s.item ? 1 : 0);
        g.position.y = 0.475 + Math.abs(Math.sin(t * 21)) * 0.012 * w;
        foam.visible = f > 0.02;
        foam.scale.set(f, f * (1 + 0.06 * Math.sin(t * 4)), f);
        if (s.item && (g.puff = (g.puff || 0) - dt) <= 0) {
          g.puff = s.done ? 0.09 : 0.34;
          fx?.burst('puff', q.x + Math.cos(-g.rotation.y) * 0.5, 0.84, q.z + Math.sin(-g.rotation.y) * 0.5, {
            color: s.done ? '#ffffff' : SCENT[s.item].color,
            size: s.done ? 0.42 : 0.26,
          });
        }
      });
    });
    parts.push(() => {});
  }
  if (has('dryer'))
    LEVEL.mats.forEach((q, i) => {
      let n = 0;
      parts.push((dt, S, fx) => {
        const g = S?.mats?.[i] != null && S.guests.find(o => o.id === S.mats[i]);
        if (!g || g.state !== 'mat' || (n -= dt) > 0) return;
        n = 0.16;
        for (const s of [-1, 1]) fx?.burst('warm', q.x + s * 0.3, 0.8, q.z - 0.1, { side: -s });
      });
    });
  if (has('stove')) {
    base(b => {
      woodpile(b, LEVEL.wood);
      LEVEL.pools.forEach(p => {
        hearth(b, p.x + p.rx * 0.86, p.z + p.rz * 0.98);
      });
    });
    const fg = flameGeo();
    LEVEL.pools.forEach((p, i) => {
      const f = mk(fg, false);
      f.position.set(p.x + p.rx * 0.86, 0.13, p.z + p.rz * 0.98);
      let t = i * 2,
        k = 1;
      parts.push((dt, S, fx) => {
        const w = S?.pools?.[i]?.warm ?? 1;
        t += dt;
        k = ease(k, w <= 0 ? 0 : 0.35 + 0.85 * w, 4, dt);
        f.visible = k > 0.03;
        f.scale.set(
          k * (1 + 0.08 * Math.sin(t * 13)),
          k * (1 + 0.2 * Math.sin(t * 9) * Math.sin(t * 5.3)),
          k * (1 + 0.08 * Math.cos(t * 11)),
        );
        f.rotation.y = Math.sin(t * 2) * 0.5;
      });
    });
  }
  if (has('belt')) {
    const cg = chevron();
    LEVEL.belts.forEach(q => {
      base(b => beltFrame(b, q));
      const len = Math.abs(q.x1 - q.x0) + 0.3,
        n = Math.floor(len / 0.55),
        d = Math.sign(q.x1 - q.x0),
        im = new THREE.InstancedMesh(cg, kit.mat, n),
        m = new THREE.Matrix4();
      im.receiveShadow = true;
      im.frustumCulled = false;
      root.add(im);
      let t = 0;
      parts.push((dt, S) => {
        t = (t + dt * 1.5) % 0.55;
        for (let k = 0; k < n; k++) {
          const u = (k * 0.55 + t) % (n * 0.55),
            e = Math.min(1, Math.min(u, n * 0.55 - u) / 0.2);
          m.makeScale(d * e, 1, e);
          m.setPosition(q.x0 + d * (u - 0.12), BELT_Y - 0.001, q.z);
          im.setMatrixAt(k, m);
        }
        im.instanceMatrix.needsUpdate = true;
      });
    });
  }
  if (LEVEL.tram) {
    const T = mk(tramGeo()),
      s = LEVEL.streams[0],
      G = 11.5;
    T.position.x = s.x;
    T.visible = false;
    const bars = [],
      lamps = [];
    const amber = new THREE.MeshStandardMaterial({
      color: '#ffdf9a',
      emissive: '#ff8a2a',
      emissiveIntensity: 0,
      roughness: 0.3,
    });
    for (const q of s.bridges)
      for (const k of [-1, 1]) {
        const x = s.x + k * (s.half + 0.17),
          len = q.half * 2,
          bar = mk(barGeo(len));
        bar.position.set(x, 0.5, q.z - q.half);
        bars.push(bar);
        base(b => {
          b.add(rbox(0.13, 0.62, 0.13, 0.04, 2), ['#5d4a66', '#8b7592'], { m: M(x, 0.31, q.z - q.half - 0.1) });
        });
        const l = new THREE.Mesh(ball(0.075, 14, 10), amber);
        l.position.set(x, 0.7, q.z - q.half - 0.1);
        root.add(l);
      }
    let a = 0,
      t = 0;
    parts.push((dt, S) => {
      const R = S?.tram;
      if (!R) return;
      t += dt;
      const shut = R.phase !== 'open';
      a = ease(a, R.shut ? 1 : R.phase === 'bell' ? 0.25 : 0, 7, dt);
      for (const o of bars) o.rotation.x = -(1 - a) * 1.36;
      amber.emissiveIntensity = shut ? 1.2 + 1.2 * Math.sin(t * 9) : 0.1;
      T.visible = R.phase === 'shut';
      if (T.visible) {
        const u = 1 - R.t / LEVEL.tram.pass,
          dir = R.n % 2 ? 1 : -1;
        T.position.z = dir * (u * 2 - 1) * G;
        T.position.y = Math.abs(Math.sin(t * 11)) * 0.012;
      }
    });
  }
  if (built) mk(b.build());
  return (dt, S, fx) => {
    for (const f of parts) f(Math.min(dt, 0.1), S, fx);
  };
}
