// Architecture, rocks, trees: fills a solid Bag, a cloth Bag and the leaf-card batch.
import * as THREE from 'three';
import { LEVEL, floorAt } from './level.js';
import { U, Bag, KIND, mat, rng, lerp, sstep, limb } from './env-core.js';
import { H, HOUSE, loop, edgeDist, cliffs, streamHalf } from './env-ground.js';
import { Leaves, CELL } from './env-plants.js';
import { STONES } from './env-water.js';

const CEDAR = '#b9764a',
  CEDAR2 = '#8a5232',
  CREAM = '#f3e6cd',
  TEAL = '#3f8f93',
  TEAL2 = '#2c6474',
  GOLD = '#e9b45a',
  CORAL = '#ee7565';
const WOOD = { kind: KIND.wood, c: CEDAR, c2: CEDAR2 };

export function roof(B, cx, cy, cz, o) {
  // cy = eave height
  const { hw, hd, rw, h, lift = 0.3, tile = 0.25, c = TEAL, th = 0.1, ry = 0 } = o;
  const M = mat(cx, cy, cz, 0, ry);
  const Y = (v, u) => h * Math.pow(1 - v, 1.55) + lift * Math.pow(Math.abs(u), 3.5) * v * v * v;
  const face = (side, along, lo) => {
    const L = along ? hw : hd,
      n = lo || Math.max(12, Math.round(((L * 2) / tile) * 5)),
      R = lo ? 6 : (o.rows ?? 10),
      p = [],
      ix = [],
      uv = [];
    for (let j = 0; j <= R; j++)
      for (let i = 0; i <= n; i++) {
        const u = (i / n) * 2 - 1,
          v = j / R;
        let x, z;
        if (along) {
          x = u * lerp(rw, hw, v);
          z = side * v * hd;
        } else {
          x = side * lerp(rw, hw, v);
          z = u * v * hd;
        }
        const s = Math.abs(Math.sin(((along ? x : z) / tile) * Math.PI));

        const y = Y(v, u) + 0.045 * Math.pow(1 - s, 0.55) * (v > 0.02 && !lo ? 1 : 0);
        p.push(x, y, z);
        uv.push(u, v);
      }
    for (let j = 0; j < R; j++)
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i,
          b = a + 1,
          d = a + n + 1,
          e = d + 1;
        const f = along ? side > 0 : side < 0;
        f ? ix.push(a, d, b, b, d, e) : ix.push(a, b, d, b, e, d);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  };
  const under = g => {
    const q = g.clone();
    const a = q.attributes.position;
    for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) - th);
    const k = q.index.array;
    for (let i = 0; i < k.length; i += 3) {
      const t = k[i + 1];
      k[i + 1] = k[i + 2];
      k[i + 2] = t;
    }
    q.computeVertexNormals();
    return q;
  };
  const A = new THREE.Color(c),
    D = new THREE.Color(o.c2 || TEAL2);
  for (const s of [1, -1])
    for (const al of [true, false]) {
      const g = face(s, al);
      const uv = g.attributes.uv;
      let i = 0;
      B.add(g, M, {
        kind: KIND.roof,
        jitter: 0.05,
        fn: (P, N, C) => {
          const v = uv.getY(i++);
          C.copy(D).lerp(A, 0.25 + 0.75 * v);
          const r = (v * 9) % 1;
          C.multiplyScalar(r < 0.16 ? 0.72 : 1);
        },
      });
      if (s > 0 || !o.cheap) B.add(under(face(s, al, 14)), M, { noShadow: true, ...WOOD, c: '#a5653f', c2: '#7c4a30' });
    }
  const ln = (pts, r, op) => {
    B.add(limb(pts, r, r, 6, 10), M, { ...op, noShadow: true });
  };

  for (const s of [1, -1]) {
    const e = [],
      e2 = [];
    for (let i = 0; i <= 14; i++) {
      const u = (i / 14) * 2 - 1;
      e.push([u * hw, Y(1, u) - th * 0.5, s * hd]);
      e2.push([s * hw, Y(1, u) - th * 0.5, u * hd]);
    }
    ln(e, th * 0.55, { ...WOOD, c: '#c98a58' });
    ln(e2, th * 0.55, { ...WOOD, c: '#c98a58' });
    for (const t of [1, -1]) {
      const q = [];
      for (let i = 0; i <= 8; i++) {
        const v = i / 8;
        q.push([s * lerp(rw, hw * 1.02, v), Y(v, 1) + 0.06, t * v * hd * 1.02]);
      }
      ln(q, 0.06, { kind: KIND.roof, c: '#54a3a3' });
    }
  }
  if (rw > 0.05) {
    const q = [];
    for (let i = 0; i <= 10; i++) {
      const u = (i / 10) * 2 - 1;
      q.push([u * rw * 1.08, h + 0.07 + 0.16 * u ** 4, 0]);
    }
    ln(q, 0.1, { kind: KIND.roof, c: '#54a3a3' });
    for (const s of [1, -1])
      B.add(
        new THREE.SphereGeometry(0.12, 12, 8),
        new THREE.Matrix4().multiplyMatrices(M, mat(s * rw * 1.1, h + 0.28, 0)),
        { c: GOLD, emis: 0.12 },
      );
  } else
    B.add(
      new THREE.SphereGeometry(o.fin ?? 0.1, 12, 8),
      new THREE.Matrix4().multiplyMatrices(M, mat(0, h + 0.08, 0, 0, 0, 0, 1, 1.5, 1)),
      { c: GOLD, emis: 0.12 },
    );
}

export function photoArch({ B, Cl, L, r, ao, lamps, paper, rockAt }) {
  {
    const A = LEVEL.photo.arch,
      rx = 1.92,
      ry = 1.5,
      up = floorAt(A.x, A.z),
      y0 = 0.42 + up;
    const pt = (a, k = 1) => [A.x + Math.cos(a) * rx * k, y0 + Math.sin(a) * ry * k, A.z];
    for (const [dz, k] of [
      [-0.11, 1],
      [0.11, 1],
    ]) {
      const q = [];
      for (let i = 0; i <= 26; i++) {
        const a = -0.29 + (i / 26) * (3.1416 + 0.58);
        const w = pt(a, k);
        w[2] += dz;
        q.push(w);
      }
      B.tube(q, 0.055, 0.055, { ...WOOD, c: '#d6935c', c2: '#a5633a', steps: 44, seg: 8 });
    }
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * 3.1416,
        w = pt(a);
      B.box(w[0], w[1], w[2], 0.06, 0.06, 0.3, { ...WOOD, c: '#d6935c', rz: a });
    }
    const F = [
      ['#ff9fc0', '#f06a9c', CELL.hydra],
      ['#fff3ea', '#ffd0d8', CELL.blossom],
      ['#ff8a72', '#e85f58', CELL.hydra],
      ['#ffd98a', '#f7b45a', CELL.hydra],
      ['#cdb4ff', '#a284ec', CELL.hydra],
    ];
    // photo: { bare: true } leaves flowers, bunting and lanterns off, for a garden that dresses the arch itself
    const bare = LEVEL.photo.bare;
    for (let i = bare ? 47 : 0; i <= 46; i++) {
      const a = -0.2 + (i / 46) * 3.54,
        w = pt(a, 1.03),
        low = Math.sin(a);
      const n = 5;
      for (let k = 0; k < n; k++) {
        const t = r() * 6.28,
          R = 0.13 + r() * 0.08,
          dx = Math.cos(a) * Math.cos(t),
          dy = Math.sin(a) * Math.cos(t),
          dz = Math.sin(t);
        L.card(
          w[0] + dx * R,
          w[1] + dy * R,
          w[2] + dz * R,
          dx,
          dy + 0.2,
          dz,
          0.26,
          0.26,
          CELL.leaf,
          new THREE.Color(r() < 0.5 ? '#7db255' : '#4f8f48'),
          0.012,
        );
      }
      const fl = 3 + (low < 0.3 ? 2 : 0) + (i % 5 === 0 ? 2 : 0);
      for (let k = 0; k < fl; k++) {
        const c = F[(Math.floor(i / 3.2) + (r() < 0.25 ? 1 : 0)) % F.length],
          t = -0.4 + r() * 2.6,
          R = 0.2 + r() * 0.09,
          dx = Math.cos(a) * Math.cos(t),
          dy = Math.sin(a) * Math.cos(t),
          dz = Math.sin(t),
          s = 0.23 + r() * 0.12;
        L.card(
          w[0] + dx * R,
          w[1] + dy * R,
          w[2] + dz * R,
          dx,
          dy + 0.15,
          dz + 0.3,
          s,
          s,
          c[2],
          new THREE.Color(c[0]).lerp(new THREE.Color(c[1]), r() * 0.7),
          0.012,
          [dx * 0.6, dy * 0.6 + 0.35, 0.8],
        );
      }
    }
    for (const s of [-1, 1]) {
      const x = A.x + s * 1.9;
      rockAt?.(x + s * 0.15, A.z - 0.15, 0.2);
      ao.push([x, A.z, 0.38, 0.5]);
      L.blob(x + s * 0.08, up + 0.16, A.z + 0.02, 0.34, 0.24, 0.3, {
        n: 60,
        cell: CELL.leaf,
        c: '#8cc25e',
        c2: '#3e7a40',
        size: 0.26,
        sway: 0.015,
      });
      if (bare) continue;
      L.blob(x + s * 0.05, up + 0.3, A.z + 0.1, 0.27, 0.2, 0.25, {
        n: 24,
        cell: CELL.hydra,
        c: s > 0 ? '#ffb1cc' : '#fff0e6',
        c2: s > 0 ? '#f078a4' : '#ffd0d8',
        size: 0.24,
        sway: 0.015,
      });
    }
    lamps.push({ x: A.x, y: up + 1.2, z: A.z + 0.7, p: 1.2 });
    if (bare) return;
    // bunting under the crown of the arch
    const bun = (a, b, sag, n) => {
      const P = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)];
      B.tube([0, 0.25, 0.5, 0.75, 1].map(P), 0.009, 0.009, { c: '#fff4e2', seg: 4, steps: 12 });
      const cs = ['#ff8f7e', '#ffd36b', '#8fd6cd', '#ffb7cf', '#fff6e6', '#b79bf0'];
      for (let i = 0; i < n; i++) {
        const p = P((i + 0.5) / n),
          g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute([-0.085, 0, 0, 0.085, 0, 0, 0, -0.2, 0], 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute([0.9, 0.1, 0.9, 0.1, 0.9, 0.1], 2));
        g.setIndex([0, 2, 1]);
        Cl.add(g, mat(p[0], p[1], p[2], 0, Math.atan2(-(b[2] - a[2]), b[0] - a[0])), {
          kind: 4,
          c: cs[i % cs.length],
          jitter: 0,
          sway: (_, t) => (1 - t) * 0.03,
        });
      }
    };
    bun([A.x - 1.45, up + 1.42, A.z + 0.16], [A.x + 1.45, up + 1.42, A.z + 0.16], 0.22, 13);
    if (A.x > 5 && !LEVEL.city) bun([A.x + 1.75, 1.0, A.z], [10.25, 1.5, -0.1], 0.16, 8);
    paper.push([A.x - 1.02, up + 1.36, A.z + 0.12, 0.2, 2], [A.x + 1.02, up + 1.36, A.z + 0.12, 0.2, 0]);
  }
}
export function buildAll(quality) {
  const B = new Bag(),
    Cl = new Bag(),
    L = new Leaves(),
    r = rng(1234),
    ao = [],
    lamps = [],
    paper = [];
  const g0 = (x, z) => H(x, z, Math.max(0, edgeDist(x, z)));
  cliffs(B);
  const SS = LEVEL.streams,
    ice = LEVEL.water === 'ice',
    nearS = (x, d) => SS.some(q => Math.abs(x - q.x) < d + q.half - 0.55);
  // rim planting was laid out by hand around the first garden's house and stream; where this garden has them elsewhere, swap the two spots over
  const mv = ([x, z, ...o]) => {
      for (let k = 0; k < 3; k++) {
        if (z < -5.2 && z > -10 && Math.abs(x - HOUSE.x) < 3.1 && HOUSE.x !== -0.85) {
          x += -0.85 - HOUSE.x + (HOUSE.x < -3 ? 0 : HOUSE.x > 0 ? -1.2 : 0);
          continue;
        }
        const q = SS.find(q => q.x !== 3.2 && Math.abs(x - q.x) < q.half + 1.1 && (z > 5 || z < -4.6));
        if (!q) break;
        x =
          z > 5
            ? q.x + Math.sign(x - q.x || 1) * (q.half + 1.3)
            : x + (3.2 - q.x) * (Math.abs(3.2 - q.x) < 2 ? -1.6 : 1);
      }
      return [x, z, ...o];
    },
    bad = (x, z) =>
      (z < -5.3 && z > -10 && Math.abs(x - HOUSE.x) < 2.9) ||
      ((z > 5 || z < -4.6) && z > -9 && nearS(x, 0.95)) ||
      LEVEL.walls.some(w => z > -5.6 && z < -4 && Math.abs(x - w[0]) < w[2] - 0.3 && LEVEL.id !== 'springs');
  const place = a => (LEVEL.id === 'springs' ? a : a.map(mv).filter(q => !bad(q[0], q[1])));
  // contact shade under other modules' objects
  for (const p of LEVEL.cushions) ao.push([p.x, p.z, 0.38, 0.45]);
  for (const p of LEVEL.herbs) ao.push([p.x, p.z, 0.55, 0.5]);
  for (const p of LEVEL.mortars) ao.push([p.x, p.z, 0.4, 0.5]);
  for (const p of LEVEL.flowers) ao.push([p.x, p.z, 0.5, 0.5]);
  for (const p of LEVEL.benches) ao.push([p.x, p.z, 0.45, 0.5]);
  for (const p of LEVEL.tables) ao.push([p.x, p.z, 0.4, 0.5]);
  for (const p of LEVEL.posts || []) ao.push([p.x, p.z, p.r * 0.95, 0.5]);
  for (const p of LEVEL.mats) ao.push([p.x, p.z, 0.55, 0.3]);
  ao.push([LEVEL.photo.camera.x, LEVEL.photo.camera.z, 0.25, 0.35]);
  for (const p of LEVEL.pegs) ao.push([p.x, p.z, 0.15, 0.25]);
  const rockAt = (x, z, s, o = {}) => {
    const y = g0(x, z);
    B.rock(
      x,
      y + s * (o.up ?? 0.18),
      z,
      s * (1 + r() * 0.35),
      s * (o.h ?? 0.7 + r() * 0.25),
      s * (0.85 + r() * 0.3),
      o,
    );
    ao.push([x, z, s * 0.9, 0.5]);
  };

  // ---- rock pools
  LEVEL.pools.forEach((P, k) => {
    if (P.kind !== 'rock' || P.off) return;
    const n = 19;
    for (let i = 0; i < n; i++) {
      const a = ((i + (r() - 0.5) * 0.3) / n) * 6.28318,
        s = Math.sin(a),
        front = sstep(0.55, 0.98, s);
      const q = 1.115 + 0.03 * r();
      const sz = lerp(0.27, 0.24, front) * (0.88 + r() * 0.32),
        x = P.x + Math.cos(a) * P.rx * q,
        z = P.z + s * P.rz * (q + 0.035);
      const h = lerp(0.27 + 0.07 * r() + 0.12 * sstep(-0.3, -1, s) * r(), 0.17, front);
      B.rock(x, lerp(0.05, 0.0, front), z, sz * 1.2, h, sz * 0.98, {
        c: i % 3 ? '#b3a69f' : '#a59aa6',
        c2: '#6d6676',
        rx: (r() - 0.5) * 0.2,
        rz: (r() - 0.5) * 0.2,
        ry: -a + r() * 0.8,
      });
      ao.push([x, z, 0.2, 0.35]);
    }
    for (let i = 0; i < 9; i++) {
      const a = r() * 6.28;
      if (Math.sin(a) > 0.3) continue;
      const q = 1.36 + r() * 0.1;
      rockAt(P.x + Math.cos(a) * P.rx * q, P.z + Math.sin(a) * P.rz * q, 0.11 + r() * 0.08, { noShadow: true });
    }
    if (P.plain) return;
    // bamboo spout out of a mossy boulder
    const x = P.x + (k ? 0.55 : -0.55);
    rockAt(x + 0.05, P.z - 1.62, 0.46, { h: 0.95, up: 0.35, c: '#a99f9b' });
    rockAt(x + 0.62, P.z - 1.6, 0.27);
    rockAt(x - 0.55, P.z - 1.66, 0.3);
    B.tube(
      [
        [x + 0.02, 1.02, -5.05],
        [x, 0.97, -4.75],
        [x, 0.91, -4.5],
      ],
      0.062,
      0.055,
      { kind: KIND.wood, c: '#a9bf6a', c2: '#7f9a4a', steps: 5, seg: 9 },
    );
    B.cyl(x, 0.93, -4.6, 0.068, 0.068, 0.05, { rx: 1.4, c: '#8aa352', seg: 9 });
  });
  // ---- cedar tub
  if (!LEVEL.pools[2].off) {
    const P = LEVEL.pools[2],
      n = 24;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28318;
      B.box(P.x + Math.cos(a) * 0.86, 0.29, P.z + Math.sin(a) * 0.86, 0.235, 0.64 + (i % 2) * 0.015, 0.11, {
        ...WOOD,
        c: '#d6935c',
        c2: '#a5633a',
        ry: -a + 1.5708,
        r: 0.03,
        jitter: 0.22,
      });
    }
    for (const y of [0.16, 0.46])
      B.add(new THREE.TorusGeometry(0.925, 0.022, 6, 44), mat(P.x, y, P.z, 1.5708), {
        c: '#e0a95c',
        jitter: 0,
        noShadow: true,
      });
    B.add(new THREE.CylinderGeometry(0.8, 0.78, 1.0, 40, 1, true).scale(-1, 1, 1), mat(P.x, 0.1, P.z), {
      ...WOOD,
      c: '#c98a58',
      c2: '#4f6d66',
    });
    ao.push([P.x, P.z, 0.98, 0.6]);
    B.box(P.x, 0.1, P.z + 1.12, 0.72, 0.2, 0.3, { ...WOOD, c: '#cf9160' });
    ao.push([P.x, P.z + 1.12, 0.32, 0.4]);
    B.tube(
      [
        [P.x, 0, P.z - 1],
        [P.x, 0.7, P.z - 1],
        [P.x, 1.22, P.z - 0.98],
      ],
      0.06,
      0.055,
      { kind: KIND.wood, c: '#a9bf6a', c2: '#738d44', seg: 9 },
    );
    B.tube(
      [
        [P.x, 1.18, P.z - 1.06],
        [P.x, 1.12, P.z - 0.75],
        [P.x, 1.07, P.z - 0.5],
      ],
      0.055,
      0.05,
      { kind: KIND.wood, c: '#b4c873', c2: '#7f9a4a', seg: 9, steps: 5 },
    );
    for (const y of [0.35, 0.8]) B.cyl(P.x, y, P.z - 1, 0.068, 0.068, 0.035, { c: '#7f9a4a', seg: 9 });
    ao.push([P.x, P.z - 1, 0.14, 0.4]);
  }
  // ---- stream stones and banks
  for (const s of STONES)
    B.rock(s[0], -0.12, s[1], s[2] * 1.15, s[2] * 0.85, s[2] * 1.1, { c: '#aaa0a2', c2: '#5e6370' });
  for (const ST of SS)
    for (const sd of [-1, 1])
      for (let z = -5.1; z < 5.7; z += 0.27 + r() * 0.14) {
        if (ST.bridges.some(b => Math.abs(z - b.z) < b.half - 0.02) || (ice && r() < 0.55)) continue;
        const x = ST.x + sd * (streamHalf(z, ST) + 0.07 + r() * 0.07),
          s = (0.1 + r() * 0.085) * (ice ? 0.55 : 1);
        B.rock(x, 0.0, z, s * 1.25, s * 0.85, s * 1.2, {
          noShadow: true,
          c: r() < 0.5 ? '#b7aaa0' : '#9c94a0',
          c2: '#665f6c',
        });
        if (r() < 0.4) B.rock(x + sd * 0.19, 0.01, z + 0.1, s * 0.6, s * 0.5, s * 0.6, { c: '#b7aaa0' });
        ao.push([x, z, 0.1, 0.3]);
      }
  // ---- bridges
  for (const ST of SS)
    for (const b of ST.bridges) {
      const X0 = ST.x,
        top = x => {
          const u = (x - X0) / 0.98;
          return 0.165 * (1 - u * u);
        };
      const n = 13;
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n) * 2 - 1,
          x = X0 + u * 0.98,
          y = top(x);
        B.box(x, y - 0.035, b.z, 0.142, 0.07, b.half * 2 - 0.06 + (i % 3) * 0.02, {
          ...WOOD,
          c: '#d79a66',
          c2: '#b87a4b',
          rz: -0.33 * u,
          r: 0.018,
          jitter: 0.24,
        });
      }
      for (const s of [-1, 1]) {
        const Z = b.z + s * (b.half - 0.06);
        B.tube(
          [
            [X0 - 1, -0.12, Z],
            [X0 - 0.45, 0.02, Z],
            [X0, 0.06, Z],
            [X0 + 0.45, 0.02, Z],
            [X0 + 1, -0.12, Z],
          ],
          0.07,
          0.07,
          { ...WOOD, c: CORAL, c2: '#b34b45', seg: 8 },
        );
        const hh = s > 0 ? 0.3 : 0.4;
        B.tube(
          [
            [X0 - 0.94, hh - 0.08, Z],
            [X0 - 0.48, hh + 0.06, Z],
            [X0, hh + 0.12, Z],
            [X0 + 0.48, hh + 0.06, Z],
            [X0 + 0.94, hh - 0.08, Z],
          ],
          0.038,
          0.038,
          { ...WOOD, c: '#f58a78', c2: '#d4605a', seg: 8, steps: 14 },
        );
        for (const x of [X0 - 0.88, X0, X0 + 0.88]) {
          const e = x !== X0;
          B.cyl(x, -0.05, Z, 0.045, 0.052, hh + (e ? 0.06 : 0.14), { ...WOOD, c: '#ee7565', c2: '#c4544d', seg: 10 });
          if (e) B.add(new THREE.SphereGeometry(0.062, 10, 8), mat(x, hh + 0.05, Z), { c: GOLD, emis: 0.08 });
        }
      }
      ao.push([X0 - 0.95, b.z, 0.3, 0.2], [X0 + 0.95, b.z, 0.3, 0.2]);
    }

  // ---- spring knoll and waterfall
  for (const ST of SS) {
    const X0 = ST.x,
      wd = (ST.half - 0.55) * 0.55;
    for (const s of [-1, 1]) {
      const X = X0 + s * (0.92 + wd);
      for (let i = 0; i < 5; i++) {
        const y = i * 0.47;
        B.rock(X + s * (r() - 0.4) * 0.2, y + 0.12, -6.35 - i * 0.1 + (r() - 0.5) * 0.15, 0.46 + r() * 0.1, 0.38, 0.5, {
          c: i % 2 ? '#ad9f9a' : '#9b92a0',
          c2: '#6a6272',
        });
        B.rock(X + s * (0.55 + r() * 0.2), y * 0.85 + 0.05, -6.4 - i * 0.15, 0.5, 0.4, 0.5, { c: '#a99c95' });
      }
      rockAt(X0 + s * (1.15 + wd), -5.6, 0.33);
      rockAt(X0 + s * (1.6 + wd), -5.75, 0.24);
      rockAt(X0 + s * (1.0 + wd), -5.05, 0.16);
    }
    for (let i = 0; i < 4; i++)
      B.rock(X0 - 0.45 + i * 0.3, 0.25 + (i % 2) * 0.5, -6.62, 0.4, 0.7, 0.3, { c: '#7f7a88', c2: '#565365' });
    B.rock(X0, 1.35, -6.75, 0.75, 0.62, 0.42, { c: '#837d8a', c2: '#5a5768' });
  }

  // ---- bathhouse
  {
    const { x, z, y } = HOUSE,
      W = 2.25,
      zf = z + 1.35,
      zb = z - 1.4;
    B.box(x, y - 0.12, z + 0.42, 5.5, 0.3, 3.9, { c: '#cbb9a2', c2: '#8f8088', r: 0.08 });
    for (let i = 0; i < 17; i++)
      B.box(x - 2.6 + i * 0.325, y + 0.07, z + 1.82, 0.305, 0.06, 1.02, {
        ...WOOD,
        c: '#c98a58',
        r: 0.015,
        jitter: 0.25,
      });
    for (let i = 0; i < 2; i++)
      B.box(x, 0.1 + i * 0.13, -5.42 - i * 0.24, 1.9 - i * 0.15, 0.2, 0.34, { c: '#d8c6ab', c2: '#9a8a8c', r: 0.05 });
    B.box(x, y + 0.95, zf - 0.1, W * 2, 1.85, 0.14, { c: CREAM, c2: '#e0c8a2', r: 0.02 });
    B.box(x, y + 0.95, zb, W * 2, 1.85, 0.14, { c: CREAM, c2: '#e0c8a2', r: 0.02 });
    for (const s of [-1, 1]) B.box(x + s * W, y + 0.95, z, 0.14, 1.85, 2.7, { c: CREAM, c2: '#e0c8a2', r: 0.02 });
    B.box(x, y + 0.32, zf - 0.06, W * 2 + 0.04, 0.5, 0.16, { ...WOOD, c: '#a5653f', r: 0.02 });
    for (const s of [-1, 1])
      B.box(x + s * (W + 0.01), y + 0.32, z, 0.16, 0.5, 2.75, { ...WOOD, c: '#a5653f', r: 0.02 });
    for (const px of [-W, -0.82, 0.82, W])
      for (const pz of [zf, zb]) B.box(x + px, y + 0.95, pz, 0.17, 1.95, 0.17, { ...WOOD, r: 0.03 });
    for (const s of [-1, 1]) B.box(x + s * (W + 0.03), y + 1.35, z, 0.1, 0.1, 2.8, WOOD);
    B.box(x, y + 1.78, zf, W * 2 + 0.3, 0.17, 0.19, WOOD);
    // glowing doorway, round windows with lattice
    B.box(x, y + 0.85, zf - 0.0, 1.5, 1.6, 0.06, { c: '#ffd9a0', c2: '#f0a860', emis: 1, r: 0.02 });
    for (const s of [-1, 1]) {
      const wx = x + s * 1.53;
      B.cyl(wx, y + 1.12, zf - 0.04, 0.43, 0.43, 0.06, { rx: 1.5708, c: '#ffe7bd', emis: 1.05, seg: 28 });
      B.add(new THREE.TorusGeometry(0.44, 0.05, 8, 32), mat(wx, y + 1.12, zf + 0.02), { ...WOOD, c: '#9b5c3a' });
      for (const q of [-0.2, 0, 0.2]) {
        B.box(wx + q, y + 1.12, zf + 0.03, 0.028, Math.sqrt(0.17 - q * q) * 2, 0.03, {
          ...WOOD,
          c: '#9b5c3a',
          r: 0.008,
        });
        B.box(wx, y + 1.12 + q, zf + 0.03, Math.sqrt(0.17 - q * q) * 2, 0.028, 0.03, {
          ...WOOD,
          c: '#9b5c3a',
          r: 0.008,
        });
      }
      B.box(x + s * W + s * 0.08, y + 1.1, z, 0.04, 0.7, 1.3, { c: '#ffe7bd', emis: 1, r: 0.01 });
      for (const q of [-0.4, 0, 0.4]) B.box(x + s * (W + 0.1), y + 1.1, z + q, 0.05, 0.72, 0.05, WOOD);
      B.box(x + s * (W + 0.1), y + 1.1, z, 0.05, 0.05, 1.3, WOOD);
    }
    for (const px of [-2.55, -1.12, 1.12, 2.55]) {
      B.cyl(x + px, y + 0.08, -6.12, 0.075, 0.085, 1.62, { ...WOOD, c: '#c07d4f', seg: 12 });
      B.cyl(x + px, y - 0.04, -6.12, 0.13, 0.16, 0.16, { kind: KIND.rock, c: '#c4b8ac', seg: 12 });
    }
    B.box(x, y + 1.62, -6.12, 5.5, 0.13, 0.13, { ...WOOD, c: '#c07d4f' });
    roof(B, x, y + 1.78, z + 0.1, { hw: 3.15, hd: 2.4, rw: 1.75, h: 1.5, lift: 0.42, tile: 0.27 });
    const ty = y + 3.02;
    B.box(x, ty, z + 0.1, 1.5, 0.62, 0.95, { c: CREAM, c2: '#e2c59b', r: 0.03 });
    for (const s of [-1, 1]) {
      B.box(x + s * 0.75, ty, z + 0.57, 0.1, 0.66, 0.1, WOOD);
      B.box(x + s * 0.36, ty + 0.02, z + 0.59, 0.5, 0.36, 0.03, { c: '#ffe2b0', emis: 1, r: 0.01 });
      B.box(x + s * 0.36, ty + 0.02, z + 0.61, 0.03, 0.36, 0.03, WOOD);
    }
    roof(B, x, ty + 0.34, z + 0.1, { hw: 1.25, hd: 0.95, rw: 0.6, h: 0.72, lift: 0.22, tile: 0.24, th: 0.07 });
    // noren
    const g = new THREE.PlaneGeometry(2.05, 0.82, 24, 8);
    {
      const a = g.attributes.uv,
        p = g.attributes.position;
      for (let i = 0; i < a.count; i++) {
        a.setXY(i, a.getX(i) * 0.75, 0.25 + a.getY(i) * 0.75);
        p.setZ(i, 0.03 * Math.sin(p.getX(i) * 9) * (1 - a.getY(i)));
      }
    }
    g.computeVertexNormals();
    Cl.add(g, mat(x, y + 1.18, -6.02), { kind: 4, jitter: 0, sway: (P, t) => (1 - t) * 0.055 });
    ao.push([x, z + 0.5, 2.7, 0.55], [x - 1.8, z + 1, 1.6, 0.5], [x + 1.8, z + 1, 1.6, 0.5]);
    // porch clutter: stacked buckets, towels basket, potted shrubs
    for (const [bx, by, s] of [
      [2.2, 0, 1],
      [1.86, 0, 0.9],
      [2.03, 0.2, 0.85],
    ]) {
      B.cyl(x + bx, y + 0.1 + by, -5.98, 0.15 * s, 0.12 * s, 0.19 * s, {
        ...WOOD,
        c: '#dba06b',
        c2: '#b87a4b',
        seg: 14,
      });
      B.add(new THREE.TorusGeometry(0.142 * s, 0.012, 5, 18), mat(x + bx, y + 0.1 + by + 0.1, -5.98, 1.57), {
        c: GOLD,
      });
    }
    for (const s of [-2.15]) {
      B.cyl(x + s, y + 0.1, -5.95, 0.19, 0.14, 0.26, { c: '#7fb8b4', c2: '#4d8f92', seg: 14 });
      L.blob(x + s, y + 0.56, -5.95, 0.27, 0.27, 0.27, {
        n: 60,
        cell: CELL.box,
        c: '#8fc25a',
        c2: '#3f7a3c',
        size: 0.2,
        sway: 0.01,
      });
    }
    for (const s of [-1, 1]) paper.push([x + s * 1.12, y + 1.4, -5.98, 0.27, 0]);
    lamps.push({ x: x, y: 0.9, z: -5.5, p: 1.5 });
  }

  // ---- entry gate and landing
  {
    const G = LEVEL.gate,
      x = G.x,
      z = G.z - 0.02;
    for (const s of [-1, 1]) {
      const Z = z + s * 1.02;
      B.cyl(x, 0, Z, 0.085, 0.11, 1.85, { ...WOOD, c: '#ee7565', c2: '#b9504a', seg: 14 });
      B.cyl(x, -0.03, Z, 0.15, 0.19, 0.2, { kind: KIND.rock, c: '#c4b8ac', seg: 14 });
      ao.push([x, Z, 0.22, 0.55]);
    }
    B.box(x, 1.5, z, 0.11, 0.12, 2.4, { ...WOOD, c: '#ee7565', c2: '#c9584f' });
    roof(B, x, 1.78, z, { hw: 1.5, hd: 0.52, rw: 1.05, h: 0.42, lift: 0.2, tile: 0.2, th: 0.06, ry: 1.5708, rows: 8 });
    const g = new THREE.PlaneGeometry(0.86, 0.32);
    {
      const a = g.attributes.uv;
      for (let i = 0; i < 4; i++) a.setXY(i, 0.76 + a.getX(i) * 0.23, 0.72 + a.getY(i) * 0.26);
    }
    B.box(x + 0.02, 1.3, z, 0.06, 0.36, 0.92, { ...WOOD, c: '#a5653f' });
    Cl.add(g, mat(x + 0.06, 1.3, z, 0, 1.5708), { kind: 4, jitter: 0 });
    Cl.add(g, mat(x - 0.03, 1.3, z, 0, -1.5708), { kind: 4, jitter: 0 });
    paper.push([x + 0.1, 1.36, z + 0.74, 0.2, 1], [x + 0.1, 1.36, z - 0.74, 0.2, 1]);
    lamps.push({ x: x + 0.2, y: 1, z, p: 1.1 });
    for (let i = 0; i < 5; i++) {
      B.box(-13.75 - i * 0.42, -0.12 - i * 0.24, 2.45, 0.5, 0.16, 1.3, {
        kind: KIND.rock,
        c: '#cdbda6',
        c2: '#8d7f88',
        r: 0.04,
      });
      B.box(13.75 + i * 0.42, -0.12 - i * 0.24, 2.9, 0.5, 0.16, 1.3, {
        kind: KIND.rock,
        c: '#cdbda6',
        c2: '#8d7f88',
        r: 0.04,
      });
    }
  }

  // ---- photo moon arch
  L.keep = true;
  if (!LEVEL.game) photoArch({ B, Cl, L, r, ao, lamps, paper, rockAt });

  L.keep = false;
  // ---- lantern strings: around the rim only so the play area stays open
  const pole = (x, z, h) => {
    const y = g0(x, z);
    B.cyl(x, y - 0.1, z, 0.045, 0.065, h + 0.1 - y, { ...WOOD, seg: 10 });
    B.add(new THREE.SphereGeometry(0.07, 10, 8), mat(x, h + 0.03, z), { c: GOLD, emis: 0.1 });
    rockAt(x + 0.1, z + 0.08, 0.15);
    return [x, h, z];
  };
  const string = (a, b, sag, n, sz = 0.25) => {
    const P = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)];
    const pts = [];
    for (let i = 0; i <= 10; i++) pts.push(P(i / 10));
    B.tube(pts, 0.011, 0.011, { c: '#5a3b33', seg: 4, steps: 20 });
    for (let i = 0; i < n; i++) {
      const p = P((i + 0.5) / n);
      paper.push([p[0], p[1] - 0.02, p[2], sz * (0.9 + 0.2 * r()), (i * 7 + paper.length) % 3]);
      lamps.push({ x: p[0], y: p[1] - 0.4, z: p[2], p: 0.42 });
    }
  };
  {
    const p1 = pole(-10.15, -2.9, 2.35),
      p2 = pole(10.15, -4.95, 2.5),
      p3 = pole(10.25, -0.15, 2.1),
      p0 = [-9.62, 1.95, 1.3],
      p4 = pole(-9.9, 5.15, 1.75),
      p5 = pole(9.85, 5.2, 1.6),
      p6 = pole(10.45, 1.75, 1.95);
    string(p1, p0, 0.3, 5);
    string(p1, [HOUSE.x - 3.1, 2.25, -6.0], 0.42, Math.round(HOUSE.x + 7));
    string([HOUSE.x + 3.1, 2.25, -6.0], p2, 0.55, Math.round(7 - (HOUSE.x + 0.85) * 0.9));
    string(p2, p3, 0.3, 5);
    string([-9.62, 1.9, 3.75], p4, 0.12, 2);
    string(p6, p5, 0.2, 3);
  }
  // stone lanterns
  const stone = (x, z, s) => {
    const y = g0(x, z),
      R = { kind: KIND.rock, c: '#c6bbb2', c2: '#8d8490', jitter: 0.06 };
    B.cyl(x, y - 0.04, z, 0.2 * s, 0.25 * s, 0.13 * s, { ...R, seg: 6 });
    B.cyl(x, y + 0.08 * s, z, 0.085 * s, 0.11 * s, 0.36 * s, { ...R, seg: 10 });
    B.cyl(x, y + 0.43 * s, z, 0.2 * s, 0.14 * s, 0.08 * s, { ...R, seg: 6 });
    B.cyl(x, y + 0.5 * s, z, 0.125 * s, 0.125 * s, 0.2 * s, { c: '#ffe0a8', emis: 1.15, seg: 6 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283;
      B.box(x + Math.cos(a) * 0.135 * s, y + 0.6 * s, z + Math.sin(a) * 0.135 * s, 0.04 * s, 0.2 * s, 0.04 * s, {
        ...R,
        ry: -a,
      });
    }
    B.cyl(x, y + 0.68 * s, z, 0.1 * s, 0.27 * s, 0.15 * s, { ...R, seg: 6 });
    B.add(new THREE.SphereGeometry(0.065 * s, 10, 8), mat(x, y + 0.87 * s, z), R);
    ao.push([x, z, 0.24 * s, 0.6]);
    lamps.push({ x, y: 0.5, z, p: 0.85, halo: y + 0.6 * s });
  };
  if (LEVEL.id === 'springs') {
    stone(-9.75, -4.2, 1);
    LEVEL.lamps.forEach(q => stone(...q));
  } else {
    stone(-9.95, -4.2, 1);
    LEVEL.lamps.forEach(q => stone(...q));
  }
  for (const q of place([
    [4.02, 5.35, 0.8],
    [9.95, 3.95, 0.9],
    [-5.55, 5.4, 0.85],
    [-11.9, 3.7, 1],
    [12.2, 1.95, 1],
    [4.6, -5.45, 0.85],
  ]))
    stone(...q);

  // ---- rim fence: low posts and rope, open at the paths and stream
  {
    let prev = null,
      acc = 9;
    for (let i = 0; i < loop.length + 1; i++) {
      const [px, pz] = loop[i % loop.length],
        [qx, qz] = loop[(i + 1) % loop.length];
      const l = Math.hypot(qx - px, qz - pz);
      let nx = -(qz - pz) / l,
        nz = (qx - px) / l;
      if (edgeDist(px + nx * 0.3, pz + nz * 0.3) < 0) {
        nx = -nx;
        nz = -nz;
      }
      const x = px + nx * 0.3,
        z = pz + nz * 0.3;
      const skip = z < -5 || nearS(x, 0.95);
      if (skip) {
        prev = null;
        acc = 9;
        continue;
      }
      acc += l;
      if (acc < 1.02) continue;
      acc = 0;
      const y = g0(x, z),
        h = z > 4.4 ? 0.36 : 0.5;
      B.cyl(x, y - 0.05, z, 0.05, 0.06, h + 0.05, { ...WOOD, c: '#c98a58', c2: '#8a5232', seg: 9 });
      B.add(new THREE.SphereGeometry(0.058, 9, 6), mat(x, y + h, z, 0, 0, 0, 1, 0.7, 1), { ...WOOD, c: '#d99b68' });
      ao.push([x, z, 0.08, 0.35]);
      if (prev)
        for (const k of [0.82, 0.45]) {
          const a = [prev[0], prev[1] + prev[3] * k, prev[2]],
            b = [x, y + h * k, z];
          B.tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.05, (a[2] + b[2]) / 2], b], 0.019, 0.019, {
            noShadow: true,
            c: '#f0dfbd',
            c2: '#d9bf92',
            seg: 5,
            steps: 5,
          });
        }
      prev = [x, y, z, h];
    }
  }
  // deck border beams
  {
    const c = { ...WOOD, c: '#a9683f', c2: '#7c4a30', r: 0.025 };
    const D = LEVEL.deck,
      w = D.hx * 2 - 0.02;
    B.box(D.x, 0.02, D.z + (D.hz - 0.03), w, 0.09, 0.12, c);
    B.box(D.x, 0.02, D.z - (D.hz - 0.03), w, 0.09, 0.12, c);
    B.box(D.x - D.hx + 0.04, 0.02, D.z, 0.12, 0.09, D.hz * 2 + 0.06, c);
    B.box(D.x + D.hx - 0.03, 0.02, D.z, 0.12, 0.09, D.hz * 2 + 0.06, c);
  }

  // ---- boulders and shrubs. keep clear of the play area
  for (const [x, z, s] of place([
    [-10.3, -5.6, 0.7],
    [-9.5, -5.75, 0.45],
    [-6.0, -5.7, 0.42],
    [-5.3, -5.95, 0.6],
    [-4.6, -5.6, 0.3],
    [5.2, -5.85, 0.4],
    [7.9, -6.1, 0.6],
    [8.7, -5.85, 0.35],
    [10.6, -5.9, 0.75],
    [11.2, -3.2, 0.5],
    [-11.2, -4.8, 0.55],
    [-10.35, 0.55, 0.3],
    [10.55, 0.9, 0.28],
    [-10.4, 4.25, 0.33],
    [-7.1, 5.75, 0.26],
    [7.4, 5.8, 0.24],
    [9.4, 5.55, 0.3],
    [-0.2, 5.7, 0.2],
    [1.75, 5.72, 0.26],
    [4.7, 5.72, 0.22],
    [-3.4, 5.6, 0.2],
    [-11.8, -8, 0.9],
    [9.5, -8.5, 0.8],
    [6.2, -8.6, 0.9],
    [12, -7, 0.7],
    [-7.5, -8, 0.7],
    [-4.8, -9, 0.8],
    [5.4, -10.5, 1],
    [-9, -11, 1],
  ]))
    rockAt(x, z, s);
  const bush = (x, z, s, c, c2, o = {}) => {
    const y = g0(x, z);
    B.add(new THREE.SphereGeometry(1, 8, 6), mat(x, y + s * 0.5, z, 0, 0, 0, s * 0.76, s * 0.62, s * 0.76), {
      c: c2,
      jitter: 0,
      noShadow: true,
      leaf: true,
      fn: (P, N, C) => C.lerp(new THREE.Color(c), 0.25),
    });
    L.blob(x, y + s * 0.5, z, s, s * 0.85, s, {
      cell: CELL.box,
      c,
      c2,
      size: 0.26,
      dens: o.dens ?? 26,
      sway: 0.012,
      rough: 0.05,
      ...o,
    });
    ao.push([x, z, s * 0.95, 0.6]);
  };
  const G1 = ['#a5cf63', '#477f3e'],
    G2 = ['#86bd68', '#2f6b48'],
    HY = [
      ['#a9b6ff', '#6f78d8'],
      ['#e3a9ee', '#a568cc'],
      ['#ffc0d6', '#e07fa8'],
      ['#ffffff', '#cfd6f2'],
    ];
  for (const [x, z, s, k] of place([
    [-10.5, -3.5, 0.42, 0],
    [-7.35, -5.75, 0.5, 1],
    [-6.75, -6.35, 0.6, 0],
    [-8.3, -6.0, 0.62, 0],
    [6.2, -5.75, 0.4, 0],
    [6.9, -6.15, 0.6, 1],
    [9.4, -6.2, 0.55, 0],
    [10.75, -2.2, 0.36, 1],
    [10.75, -0.9, 0.28, 0],
    [-10.35, 5.0, 0.27, 1],
    [9.0, 5.75, 0.25, 0],
    [-8.35, 5.65, 0.27, 0],
    [6.4, 5.72, 0.24, 1],
    [-12, 1.75, 0.36, 0],
    [12.1, 3.6, 0.33, 1],
    [-5.6, -7.4, 0.7, 1],
    [5.7, -7.3, 0.7, 0],
    [8.6, -7.3, 0.8, 1],
    [-10, -7.8, 0.8, 0],
    [-4.3, -6.5, 0.4, 0],
    [2.2, -5.95, 0.28, 1],
  ]))
    bush(x, z, s, ...(k ? G2 : G1));
  for (const [x, z, s, k] of place([
    [-4.05, -5.5, 0.36, 0],
    [-9.0, -5.55, 0.34, 2],
    [2.05, -5.35, 0.3, 1],
    [4.45, -5.95, 0.36, 0],
    [8.35, -5.65, 0.3, 2],
    [10.4, -1.55, 0.27, 1],
    [-10.45, -1.7, 0.32, 0],
    [-10.45, -0.85, 0.28, 1],
    [-6.35, 5.68, 0.25, 0],
    [-2.6, 5.75, 0.24, 2],
    [0.75, 5.65, 0.22, 3],
    [5.6, 5.75, 0.24, 1],
    [10.0, 4.75, 0.26, 0],
    [-10.6, 3.95, 0.26, 2],
    [2.42, 5.55, 0.2, 0],
    [-3.3, -6.3, 0.4, 1],
    [1.7, -6.6, 0.42, 3],
  ])) {
    bush(x, z, s, '#7fb562', '#386f42', { cell: CELL.leaf, dens: 16, size: 0.24 });
    const y = g0(x, z);
    L.blob(x, y + s * 0.62, z, s * 0.98, s * 0.86, s * 0.98, {
      n: Math.round(16 + s * 46),
      cell: CELL.hydra,
      c: HY[k][0],
      c2: HY[k][1],
      size: 0.27,
      cut: 1.15,
      sway: 0.015,
      rough: 0.04,
    });
  }
  // ferns and vines
  for (const [x, z, s] of place([
    [-4.9, -5.3, 0.5],
    [2.35, -4.95, 0.42],
    [4.05, -5.2, 0.42],
    [4.3, -4.8, 0.3],
    [-0.85 + 0.4, -5.3, 0.3],
    [-9.9, -5.2, 0.5],
    [9.9, -5.5, 0.5],
    [-10.6, -0.2, 0.4],
    [2.45, 5.9, 0.3],
    [3.95, 5.9, 0.3],
    [-1.0, -4.95, 0.36],
    [10.9, 0.35, 0.4],
    [-7.9, -5.5, 0.4],
    [7.5, -5.6, 0.4],
  ])) {
    const y = g0(x, z);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.28 + r();
      L.card(
        x + Math.cos(a) * s * 0.32,
        y + s * 0.34,
        z + Math.sin(a) * s * 0.32,
        Math.cos(a) * 0.5,
        0.8,
        Math.sin(a) * 0.5,
        s * 0.8,
        s,
        CELL.fern,
        new THREE.Color(r() < 0.5 ? '#8cc65a' : '#5fa352'),
        0.03,
        [Math.cos(a) * 0.7, 0.62, Math.sin(a) * 0.7],
        0,
      );
    }
    ao.push([x, z, s * 0.4, 0.3]);
  }
  for (let i = 0; i < loop.length; i++) {
    const [x, z] = loop[i];
    if (nearS(x, 0.8) && z > 4) continue;
    const o = 1.012,
      y = g0(x, z);
    for (let k = 0; k < 2; k++)
      if (r() < 0.72) {
        const s = 0.22 + r() * 0.2,
          X = x * o + (r() - 0.5) * 0.3,
          Z = z * o + (r() - 0.5) * 0.2,
          l = Math.hypot(x, z);
        L.card(
          X,
          y - 0.08 - r() * 0.3,
          Z,
          x / l,
          0.6,
          z / l,
          s,
          s,
          r() < 0.75 ? CELL.ivy : CELL.box,
          new THREE.Color().lerpColors(new THREE.Color('#4e8a45'), new THREE.Color('#86b455'), r()),
          0.02,
        );
      }
  }
  // ledge tufts down the cliff
  for (let i = 0; i < 60; i++) {
    const [x, z] = loop[(r() * loop.length) | 0];
    if (nearS(x, 1) && z > 4) continue;
    const d = r(),
      l = Math.hypot(x, z),
      k = 1 + (0.1 - d * 0.25) / l;
    L.card(
      x * k,
      -0.3 - d * 0.3,
      z * k,
      x / l,
      0.9,
      z / l,
      0.35 + r() * 0.3,
      0.3 + r() * 0.3,
      r() < 0.5 ? CELL.ivy : CELL.box,
      new THREE.Color().lerpColors(new THREE.Color('#3f7a48'), new THREE.Color('#8fbf5a'), r()),
      0.015,
    );
  }

  // ---- trees
  const BARK = { kind: KIND.wood, c: '#7d5a4e', c2: '#5b4045', jitter: 0.1 };
  const tree = (x, z, blobs, o) => {
    if (LEVEL.id !== 'springs') {
      for (let k = 0; k < 8 && ((z > -10.3 && Math.abs(x - HOUSE.x) < 3.9) || nearS(x, 1.5)); k++)
        x += (x < HOUSE.x && x > -8 ? -1 : 1) * 0.9;
    }
    const y = o.y ?? g0(x, z),
      s = o.s ?? 1,
      lx = o.lean ?? 0,
      th = (o.trunk ?? 1.5) * s;
    B.tube(
      [
        [x, y - 0.2, z],
        [x + lx * 0.25 * s, y + th * 0.4, z + 0.06 * s],
        [x + lx * 0.8 * s, y + th * 0.75, z - 0.05 * s],
        [x + lx * s, y + th, z],
      ],
      0.2 * s,
      0.11 * s,
      { ...BARK, ...(o.bark || {}), wob: 0.3, seg: 9, steps: 12 },
    );
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.5;
      B.tube(
        [
          [x + Math.cos(a) * 0.05, y + 0.16 * s, z + Math.sin(a) * 0.05],
          [x + Math.cos(a) * 0.2 * s, y + 0.05 * s, z + Math.sin(a) * 0.2 * s],
          [x + Math.cos(a) * 0.42 * s, y - 0.08, z + Math.sin(a) * 0.42 * s],
        ],
        0.1 * s,
        0.03 * s,
        { ...BARK, ...(o.bark || {}), seg: 6, steps: 4 },
      );
    }
    ao.push([x, z, 0.5 * s, 0.5]);
    ao.push([x + lx * s, z, 1.3 * s, 0.25]);
    for (const b of blobs) {
      const bx = x + b[0] * s,
        by = y + b[1] * s,
        bz = z + b[2] * s,
        R = b[3] * s;
      B.tube(
        [
          [x + lx * 0.8 * s, y + th * 0.75, z],
          [lerp(x + lx * s, bx, 0.5), lerp(y + th, by, 0.42), lerp(z, bz, 0.5)],
          [bx, by - R * 0.1, bz],
        ],
        0.085 * s,
        0.03 * s,
        { ...BARK, ...(o.bark || {}), seg: 6, steps: 7 },
      );
      if (o.core)
        B.add(new THREE.SphereGeometry(1, 8, 6), mat(bx, by, bz, 0, 0, 0, R * 0.7, R * 0.46, R * 0.7), {
          c: o.core,
          jitter: 0.05,
          noShadow: true,
          leaf: true,
        });
      L.blob(bx, by, bz, R, R * (o.flat ?? 0.72), R, {
        cell: o.cell,
        c: o.c,
        c2: o.c2,
        c3: o.c3,
        size: (o.size ?? 0.5) * Math.sqrt(s),
        dens: (o.dens ?? 12) / s,
        sway: 0.05,
        cut: 1.85,
        rough: 0.16,
      });
    }
  };
  const CH = { cell: CELL.blossom, c: '#ffe3ec', c2: '#f598b8', c3: '#ffffff', core: '#e58aa8', lean: 0.35 },
    MA = { cell: CELL.maple, c: '#ffb057', c2: '#dd5536', c3: '#ffd27a', core: '#c4512f', lean: -0.3 };
  const crown = [
    [0, 2.15, 0.0, 0.95],
    [-0.95, 1.75, 0.25, 0.72],
    [1.05, 1.85, 0.15, 0.78],
    [0.35, 1.7, 0.85, 0.66],
    [-0.35, 1.75, -0.8, 0.7],
    [0.7, 2.35, -0.55, 0.7],
    [-0.6, 2.4, -0.1, 0.66],
  ];
  tree(-10.75, -5.0, crown, { ...CH, s: 1.22 });
  tree(
    10.95,
    -4.6,
    crown.map(b => [-b[0], b[1], b[2], b[3]]),
    { ...MA, s: 1.12 },
  );
  tree(-6.6, -9.3, crown, { ...CH, s: 1.35, c: '#ffd3e0', lean: 0.2 });
  tree(3.4, -10.4, crown, { ...CH, s: 1.5, lean: -0.3 });
  tree(9.0, -9.9, crown, { ...MA, s: 1.35, c: '#ffc56a', c2: '#e87a3e' });
  tree(-11, -8.9, crown, { cell: CELL.leaf, c: '#a8d06a', c2: '#4a8548', core: '#3f7440', s: 1.3 });
  tree(12, 3.35 - 3.4, crown, { ...CH, s: 0.8, lean: -0.2 });
  tree(-12.6, 1.35, crown, { ...MA, s: 0.72, lean: 0.1 });
  // willow over the falls, or by the bathhouse where there are none
  {
    const x = LEVEL.id === 'springs' || !SS.length ? 5.55 : Math.max(...SS.map(q => q.x + q.half)) + 1.9,
      z = -7.6,
      y = g0(x, z);
    const cb = [
      [0, 3.0, 0, 1.0],
      [-1.15, 2.75, 0.45, 0.78],
      [1.0, 2.7, 0.35, 0.8],
      [-0.3, 2.6, -0.9, 0.8],
    ];
    tree(x, z, cb, { cell: CELL.leaf, c: '#c3dc74', c2: '#6ba04c', core: '#5c9148', trunk: 2.1, lean: -0.35, s: 1 });
    for (let i = 0; i < 64; i++) {
      const a = i * 2.39996,
        b = cb[i % 4],
        R = b[3] * (0.72 + r() * 0.36);
      L.strand(
        x + b[0] + Math.cos(a) * R,
        y + b[1] - 0.1 + r() * 0.15,
        z + b[2] + Math.sin(a) * R,
        0.8 + r() * 1.0,
        0.42,
        { c: '#d3e67f', c2: '#7fb055', out: a },
      );
    }
  }
  // cloud-pruned pine beside the bathhouse
  {
    const P = {
      cell: CELL.box,
      c: '#7fbf7a',
      c2: '#23614c',
      core: '#24594a',
      flat: 0.42,
      size: 0.3,
      dens: 24,
      trunk: 1.2,
      lean: 0.5,
      bark: { c: '#8d6552', c2: '#5e4044' },
    };
    tree(
      -4.9,
      -7.0,
      [
        [0.55, 1.85, 0, 0.55],
        [-0.35, 1.35, 0.3, 0.48],
        [1.15, 1.35, 0.35, 0.45],
        [0.1, 1.0, 0.6, 0.35],
      ],
      P,
    );
    tree(
      11.4,
      -8.2,
      [
        [0.4, 1.9, 0, 0.75],
        [-0.55, 1.35, 0.3, 0.62],
        [1.2, 1.4, 0.3, 0.55],
      ],
      { ...P, s: 1.4 },
    );
  }
  // far islets: tufts of trees and a tiny pagoda
  {
    const isl = [
      [-44, -56, 17, 8.5],
      [-57, -66, 24, 7],
      [-30, -80, 15, 7],
      [-66, -46, 14, 9],
      [40, -62, 18, 8],
      [52, -54, 12, 7],
    ];
    const top = h => -12.5 + h * 0.93;
    for (const [x, z, h, R] of isl)
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          d = Math.sqrt(i / 9) * R * 0.72,
          c = i % 4 === 1 ? ['#ffd3e0', '#ee9fb9'] : ['#8fbb6a', '#3d7550'];
        L.blob(x + Math.cos(a) * d, top(h) - 0.9 * (d / R) ** 2 * 3 + 0.7, z + Math.sin(a) * d, 1.5, 1.25, 1.5, {
          n: 26,
          cell: i % 4 === 1 ? 0 : 1,
          c: c[0],
          c2: c[1],
          size: 1.9,
          sway: 0.03,
        });
      }
    const X = -44,
      Z = -55,
      Y0 = top(17) + 0.3;
    for (let i = 0; i < 3; i++) {
      const s = 1 - i * 0.2,
        y = Y0 + i * 1.7;
      B.box(X, y + 0.5, Z, 2.4 * s, 1.5, 2.4 * s, { c: CREAM, r: 0.05, noShadow: true });
      B.box(X, y + 0.55, Z + 1.21 * s, 1.1 * s, 0.7, 0.05, { c: '#ffe0a8', emis: 1.2 });
      roof(B, X, y + 1.2, Z, {
        hw: 2.2 * s,
        hd: 2.2 * s,
        rw: i === 2 ? 0.01 : 0.5,
        h: 0.9,
        lift: 0.5,
        tile: 0.7,
        cheap: true,
        c: '#c9685a',
        c2: '#8f4550',
        rows: 6,
        fin: 0.25,
      });
    }
  }
  return { solid: B.build(), cloth: Cl.build(), leaves: L, ao, lamps, paper };
}

export function clothTexture() {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 512;
  const x = cv.getContext('2d');
  x.clearRect(0, 0, 1024, 512);
  const NW = 768,
    NH = 384;
  const paw = (cx, cy, s, c) => {
    x.fillStyle = c;
    x.beginPath();
    x.moveTo(cx, cy - 20 * s);
    x.bezierCurveTo(cx + 34 * s, cy - 24 * s, cx + 52 * s, cy + 14 * s, cx + 34 * s, cy + 32 * s);
    x.bezierCurveTo(cx + 18 * s, cy + 42 * s, cx - 18 * s, cy + 42 * s, cx - 34 * s, cy + 32 * s);
    x.bezierCurveTo(cx - 52 * s, cy + 14 * s, cx - 34 * s, cy - 24 * s, cx, cy - 20 * s);
    x.fill();
    for (const [a, b, q, w] of [
      [-48, -20, -0.5, 13],
      [-19, -46, -0.15, 15],
      [19, -46, 0.15, 15],
      [48, -20, 0.5, 13],
    ]) {
      x.beginPath();
      x.ellipse(cx + a * s, cy + b * s, w * s, w * 1.35 * s, q, 0, 7);
      x.fill();
    }
  };
  for (let i = 0; i < 3; i++) {
    const w = NW / 3,
      g = x.createLinearGradient(0, 0, 0, NH);
    g.addColorStop(0, '#d9534e');
    g.addColorStop(1, '#f07f6c');
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(i * w + 3, 0);
    x.lineTo((i + 1) * w - 3, 0);
    x.lineTo((i + 1) * w - 7, NH - 14);
    x.quadraticCurveTo((i + 0.5) * w, NH + 2, i * w + 7, NH - 14);
    x.fill();
    x.fillStyle = 'rgba(255,240,220,.92)';
    x.fillRect(i * w + 6, NH - 44, w - 13, 7);
  }
  x.fillStyle = '#d9534e';
  x.fillRect(0, 0, NW, 60);
  x.fillStyle = 'rgba(255,240,220,.92)';
  x.fillRect(0, 22, NW, 6);
  paw(NW / 2, 236, 1.7, '#fff3e0');
  x.strokeStyle = '#fff3e0';
  x.lineWidth = 13;
  x.lineCap = 'round';
  for (const k of [-1, 0, 1]) {
    const X = NW / 2 + k * 44,
      y = 118 - (k ? 0 : 10);
    x.beginPath();
    x.moveTo(X, y);
    x.bezierCurveTo(X - 20, y - 18, X + 20, y - 34, X, y - 54);
    x.stroke();
  }
  for (const s of [-1, 1]) {
    x.save();
    x.globalAlpha = 0.9;
    paw(NW / 2 + s * 258, 200, 0.8, '#ffd9c4');
    x.restore();
  }
  x.fillStyle = '#fff3df';
  x.fillRect(770, 0, 254, 160);
  x.fillStyle = '#d9534e';
  x.fillRect(784, 12, 226, 116);
  x.fillStyle = '#fff3df';
  x.fillRect(790, 18, 214, 104);
  paw(897, 74, 0.85, '#d9534e');
  x.fillStyle = '#ffffff';
  x.fillRect(800, 300, 224, 212);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const LC = ['#fff0d2', '#ff9c86', '#ffd0dc'];
export function createLanterns(paper, lamps, glows = null) {
  // glows: coloured halos of a city's signs, [x, y, z, size, colour]
  const group = new THREE.Group();
  const b = new Bag();
  const pr = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12,
      a = t * Math.PI,
      R = 0.5 * Math.pow(Math.sin(a * 0.84 + 0.25), 0.62) * (i % 2 ? 1 : 0.955);
    pr.push(new THREE.Vector2(R, -0.12 - t * 0.92));
  }
  const body = new THREE.LatheGeometry(pr.reverse(), 14);
  b.add(body, null, { c: '#ffffff', jitter: 0, emis: (l, t) => 0.62 + 0.5 * Math.sin(t * 3.14) });
  for (const [y, h] of [
    [-0.14, 0.09],
    [-1.12, 0.09],
  ])
    b.cyl(0, y, 0, 0.25, 0.25, h, { c: '#4a2f2c', seg: 8 });
  b.cyl(0, -0.06, 0, 0.02, 0.02, 0.12, { c: '#4a2f2c', seg: 5 });
  b.cyl(0, -1.36, 0, 0.03, 0.05, 0.24, { c: '#d9534e', seg: 6 });
  const g = b.build();
  const n = paper.length,
    m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  m.onBeforeCompile = s => {
    for (const k of ['uTime', 'uGlow', 'uLamp', 'uSunCol']) s.uniforms[k] = U[k];
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aK; uniform float uTime; varying float vE;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvE=aK.y; { float ph=instanceMatrix[3].x*1.7+instanceMatrix[3].z; float a=sin(uTime*1.25+ph)*.09,b=sin(uTime*.95+ph*1.3)*.07; transformed.x+=transformed.y*a; transformed.z+=transformed.y*b; }',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vE; uniform float uGlow; uniform vec3 uLamp,uSunCol;',
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance+=vE*diffuseColor.rgb*(uSunCol*.07+vec3(.05)+uLamp*uGlow*3.4*vE);',
      );
  };
  const mesh = new THREE.InstancedMesh(g, m, n),
    o = new THREE.Object3D(),
    c = new THREE.Color();
  paper.forEach((p, i) => {
    o.position.set(p[0], p[1], p[2]);
    o.scale.setScalar(p[3]);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, c.set(p[5] || LC[p[4] % 3]));
  });
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  group.add(mesh);
  // halos
  const H = [
    ...(glows || []).map(g => g.slice(0, 4)),
    ...paper.map(p => [p[0], p[1] - p[3] * 0.6, p[2], p[3] * 5.2]),
    ...lamps.filter(l => l.halo).map(l => [l.x, l.halo, l.z, 1.25]),
  ];
  const q = new THREE.InstancedBufferGeometry(),
    pl = new THREE.PlaneGeometry(1, 1);
  q.index = pl.index;
  q.setAttribute('position', pl.attributes.position);
  q.setAttribute('uv', pl.attributes.uv);
  q.setAttribute('aH', new THREE.InstancedBufferAttribute(new Float32Array(H.flat()), 4));
  q.instanceCount = H.length;
  if (glows) {
    const w = U.uLamp.value;
    q.setAttribute(
      'aC',
      new THREE.InstancedBufferAttribute(
        new Float32Array(
          H.flatMap((_, i) => {
            if (glows[i]) c.set(glows[i][4]);
            else c.copy(w);
            return [c.r, c.g, c.b];
          }),
        ),
        3,
      ),
    );
  }
  const hm = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uGlow: U.uGlow, uLamp: U.uLamp, uTime: U.uTime },
    vertexShader: `attribute vec4 aH; varying vec2 vUv; varying float vF; uniform float uTime;${glows ? ' attribute vec3 aC; varying vec3 vC;' : ''} void main(){ ${glows ? 'vC=aC;' : ''} vUv=uv-.5; vF=.92+.08*sin(uTime*2.+aH.x*5.); vec4 m=viewMatrix*vec4(aH.xyz,1.); m.xy+=position.xy*aH.w; m.z+=.25; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec2 vUv; varying float vF; uniform float uGlow; uniform vec3 uLamp;${glows ? ' varying vec3 vC;' : ''} void main(){ float d=length(vUv)*2.; float a=pow(max(1.-d,0.),2.4); gl_FragColor=vec4(${glows ? 'vC' : 'uLamp'}*a*uGlow*${LEVEL.theme === 'neon' ? '.30' : '.42'}*vF,1.); }`,
  });
  const h = new THREE.Mesh(q, hm);
  h.frustumCulled = false;
  h.renderOrder = 6;
  h.onBeforeRender = () => {};
  group.add(h);
  group.userData.halo = h;
  return group;
}
