// Stations and items for The Fluff Stop. See DESIGN.md "Module contracts".
import * as THREE from 'three';
import { LEVEL, SCENT, floorAt, onLevel, has as rule } from './level.js';
import { kettleStand, dryerPad } from './gadgets.js';
import {
  Builder,
  CELL,
  M,
  TAU,
  rng,
  rbox,
  ball,
  lathe,
  tube,
  warp,
  blob,
  petal,
  along,
  bow,
  getKit,
  smooth,
} from './props-kit.js';
import {
  itemGeometry,
  createItem,
  ITEM_KEYS,
  blossom,
  blossomWhite,
  leaf,
  mintLeaf,
  lavSpike,
  yuzuFruit,
  crownBase,
  crownSlot,
  crownBloom,
  CROWN_N,
} from './props-items.js';
export { createItem };
// Handy surface heights for other modules (metres)
export const PROP_Y = { cushion: 0.2, mat: 0.05, table: 0.5, bench: 0.5, mortar: 0.72, line: 1.72 };
const CEDAR = ['#a9643a', '#d08a56'],
  CEDAR_D = ['#7f4a2c', '#a9683f'],
  CREAM = '#fff3dd';

// ---------------------------------------------------------------- static stations
function cushion(b, i, x, z) {
  const S = 0.47,
    H = 0.27,
    n = 3.4,
    seg = 40,
    ring = 10;
  const rad = a => Math.pow(Math.pow(Math.abs(Math.cos(a)), n) + Math.pow(Math.abs(Math.sin(a)), n), -1 / n);
  const g = new THREE.BufferGeometry(),
    p = [],
    ix = []; // rings: centre top -> rim -> underside
  for (let r = 0; r <= ring; r++) {
    const t = r / ring,
      ph = t * Math.PI * 0.5;
    for (let s = 0; s < seg; s++) {
      const a = (s / seg) * TAU,
        q = Math.sin(ph),
        corner = Math.pow(Math.abs(Math.sin(a * 2)), 3);
      const R = rad(a) * S * q;
      const y =
        H * (0.42 + 0.58 * Math.pow(Math.cos(ph), 0.75) * (1 - 0.2 * corner * t)) -
        0.075 * Math.exp(-Math.pow(q / 0.17, 2)) +
        0.008 * Math.sin(a * 14 + 1) * smooth(0.4, 0.95, t) * smooth(1, 0.9, t);
      p.push(Math.cos(a) * R, y, Math.sin(a) * R);
    }
  }
  for (let r = 0; r < ring; r++)
    for (let s = 0; s < seg; s++) {
      const a = r * seg + s,
        c = r * seg + ((s + 1) % seg);
      ix.push(a, c, a + seg, c, c + seg, a + seg);
    }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  const trim = ['#ff7a6b', '#1f8f9c', '#f08a2c', '#6a4cc4'][i % 4],
    back = ['#ffe6d2', '#2a9a9a', '#f3b23a', '#8468d2'][i % 4];
  b.at(M(x, 0, z, 0, [0.08, -0.1, 0.06, -0.07][i % 4], 0), b => {
    b.add(g, '#ffffff', { cell: CELL.cush0 + i, uv: 'xz', rough: 0.95, fuzz: 0.7, vary: 0.015 });
    const lo = warp(g.clone(), v => {
      v.y = 0.115 - (v.y - H * 0.42) * 0.62;
    });
    b.add(lo, back, { cell: CELL.linen, uv: 'xz', rough: 0.95 });
    const pipe = [];
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * TAU,
        R = rad(a) * (S + 0.004);
      pipe.push([Math.cos(a) * R, H * 0.42, Math.sin(a) * R]);
    }
    b.add(tube(pipe, 0.021, 60, 5, true), trim, { rough: 0.7, fuzz: 0.5 });
    b.add(ball(0.045, 12, 8), trim, { m: M(0, H - 0.062, 0, 0, 0, 0, [1, 0.55, 1]), rough: 0.5 });
    for (let k = 0; k < 4; k++) {
      const a = ((k + 0.5) / 4) * TAU,
        R = rad(a) * S;
      b.at(M(Math.cos(a) * R, H * 0.4, Math.sin(a) * R, 0, Math.PI / 2 - a, 0), b => {
        b.add(ball(0.034, 7, 5), trim, { m: M(0, 0, 0.02) });
        b.add(
          lathe(
            [
              [0, 0.0],
              [0.03, 0.01],
              [0.036, 0.05],
              [0.05, 0.11],
              [0.0, 0.115],
            ],
            9,
            1,
          ),
          [trim, CREAM],
          { m: M(0, -0.005, 0.035, 1.95, 0, 0) },
        );
      });
    }
  });
}
function planter(b, w, h, d, trim, slats) {
  const t = 0.055,
    sh = h / slats;
  const plank = (lx, y, x, z, ry, k) =>
    b.add(rbox(lx, sh * 0.93, t, 0.022, 1), k % 2 ? CEDAR : ['#b56f42', '#dc9862'], {
      m: M(x, y, z, 0, ry, 0),
      cell: CELL.wood,
      uv: 'long',
      rough: 0.8,
    });
  for (let k = 0; k < slats; k++) {
    const y = sh * (k + 0.5) + 0.02;
    plank(w - 0.06, y, 0, d / 2 - t / 2, 0, k);
    plank(w - 0.06, y, 0, -d / 2 + t / 2, 0, k + 1);
    plank(d - 0.06, y, w / 2 - t / 2, 0, Math.PI / 2, k + 1);
    plank(d - 0.06, y, -w / 2 + t / 2, 0, Math.PI / 2, k);
  }
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      b.add(rbox(0.11, h + 0.07, 0.11, 0.028, 1), CEDAR_D, {
        m: M(x * (w / 2 - 0.025), (h + 0.07) / 2, z * (d / 2 - 0.025)),
        cell: CELL.wood,
        uv: 'long',
      });
      b.add(ball(0.054, 9, 6), trim, { m: M(x * (w / 2 - 0.025), h + 0.085, z * (d / 2 - 0.025)), rough: 0.5 });
    }
  for (const z of [-1, 1])
    b.add(rbox(w - 0.1, 0.045, 0.085, 0.02, 1), trim, {
      m: M(0, h + 0.035, z * (d / 2 - 0.03)),
      rough: 0.6,
      cell: CELL.wood,
      uv: 'long',
    });
  for (const x of [-1, 1])
    b.add(rbox(0.085, 0.045, d - 0.1, 0.02, 1), trim, {
      m: M(x * (w / 2 - 0.03), h + 0.035, 0),
      rough: 0.6,
      cell: CELL.wood,
      uv: 'long',
    });
  const soil = new THREE.SphereGeometry(1, 20, 8, 0, TAU, 0, Math.PI / 2);
  warp(soil, v => {
    const s = Math.max(Math.abs(v.x), Math.abs(v.z)) || 1,
      l = Math.hypot(v.x, v.z) / s;
    v.x *= l > 0 ? (1 / Math.pow(l, 0.0)) * 1.0 : 1;
    v.x *= (w / 2 - 0.06) * 1.12;
    v.z *= (d / 2 - 0.06) * 1.12;
    v.x = Math.max(-w / 2 + 0.05, Math.min(w / 2 - 0.05, v.x));
    v.z = Math.max(-d / 2 + 0.05, Math.min(d / 2 - 0.05, v.z));
    v.y *= 0.1;
  });
  b.add(soil, ['#6d4230', '#8a5a40'], { m: M(0, h - 0.035, 0), rough: 1, vary: 0.2, cell: CELL.stone });
  b.add(new THREE.PlaneGeometry(w - 0.08, d - 0.08).rotateX(-Math.PI / 2), '#6d4230', { m: M(0, h - 0.04, 0) });
}
const swayFrom = (y0, k) => (x, y) => Math.max(0, y - y0) * k;
function herbBed(b, h) {
  const R = rng(h.type.length * 31 + 5),
    W = 1.16,
    D = 0.78,
    H = 0.36;
  const trim = { lavender: '#b18cf5', mint: '#5fdca6', yuzu: '#ffcf3a' }[h.type];
  b.at(M(h.x, 0, h.z), b => {
    planter(b, W, H, D, trim, 2);
    if (h.type === 'lavender') {
      const sw = swayFrom(H, 0.075);
      for (let r = 0; r < 4; r++)
        for (let k = 0; k < 8 - (r % 2); k++) {
          const x = (k - (7 - (r % 2)) / 2) * 0.132 + (R() - 0.5) * 0.05,
            z = (r - 1.5) * 0.165 + (R() - 0.5) * 0.05;
          lavSpike(
            b,
            M(x, H - 0.02, z, z * 0.5 + (R() - 0.5) * 0.1, 0, -x * 0.55 + (R() - 0.5) * 0.14),
            0.54 + R() * 0.15,
            0.05,
            true,
            { sway: sw },
          );
        }
      const blade = petal(0.25, 0.045, { rise: 1.05, curl: -0.5, tip: 2, nu: 1, nv: 3 });
      for (let k = 0; k < 70; k++)
        b.add(blade, along('#5b8f5a', '#a8cf96'), {
          m: M((R() - 0.5) * W * 0.8, H, (R() - 0.5) * D * 0.75, 0, R() * TAU, 0, 0.8 + R() * 0.5),
          sway: sw,
          nUp: 0.3,
        });
    } else if (h.type === 'mint') {
      const sw = swayFrom(H, 0.06);
      for (let k = 0; k < 24; k++) {
        const x = ((k % 6) - 2.5) * 0.175 + (R() - 0.5) * 0.07,
          z = (Math.floor(k / 6) - 1.5) * 0.17 + (R() - 0.5) * 0.05,
          hh = 0.16 + R() * 0.17 + 0.08 * (1 - Math.abs(x)),
          rot = R() * TAU;
        b.at(M(x, H - 0.02, z, z * 0.5, 0, -x * 0.45), b => {
          b.add(
            tube(
              [
                [0, 0, 0],
                [0, hh, 0],
              ],
              0.013,
              1,
              4,
            ),
            '#2f9a63',
            { sway: sw },
          );
          for (let q = 0; q < 3; q++)
            for (let j = 0; j < 4; j++)
              mintLeaf(
                b,
                M(
                  0,
                  hh * (0.4 + q * 0.3),
                  0,
                  [0, -0.25, -0.6][q],
                  rot + ((j + q * 0.5) / 4) * TAU,
                  0,
                  [0.19, 0.165, 0.11][q] * (0.9 + R() * 0.25),
                ),
                q,
                true,
                { sway: sw, nUp: 0.25 },
              );
        });
      }
      for (let k = 0; k < 6; k++)
        b.add(blob(0.035, 0.15, 4, k, 8, 6), '#fbeaff', {
          m: M((k - 2.5) * 0.18 + (R() - 0.5) * 0.06, H + 0.37 + R() * 0.05, (R() - 0.5) * 0.4, 0, 0, 0, [1, 1.7, 1]),
          sway: sw,
        });
    } else {
      const sw = swayFrom(H + 0.35, 0.05);
      b.add(
        tube(
          [
            [-0.05, H - 0.04, 0],
            [0.03, H + 0.18, 0.02],
            [-0.02, H + 0.34, 0],
            [0, H + 0.62, 0],
          ],
          0.065,
          10,
          8,
          false,
          0.55,
        ),
        ['#7d5236', '#a87850'],
        { cell: CELL.wood },
      );
      b.add(
        tube(
          [
            [0, H + 0.24, 0],
            [0.16, H + 0.42, 0.03],
            [0.27, H + 0.52, 0.04],
          ],
          0.035,
          5,
          6,
          false,
          0.5,
        ),
        '#9a6b45',
      );
      b.add(
        tube(
          [
            [0, H + 0.3, 0],
            [-0.16, H + 0.44, 0.02],
            [-0.26, H + 0.56, 0],
          ],
          0.032,
          5,
          6,
          false,
          0.5,
        ),
        '#9a6b45',
      );
      const lobes = [
        [0, H + 0.74, -0.05, 0.3],
        [-0.27, H + 0.6, 0.02, 0.235],
        [0.28, H + 0.58, 0.02, 0.235],
        [0.02, H + 0.57, 0.2, 0.22],
        [0.0, H + 0.95, -0.06, 0.2],
      ];
      lobes.forEach(([x, y, z, r], q) => {
        b.add(blob(r * 0.93, 0.08, 5, q, 16, 12), ['#2c7d46', '#6fc255'], {
          m: M(x, y, z, 0, 0, 0, [1, 0.86, 1]),
          sway: sw,
          rough: 0.8,
          cell: CELL.leaf,
        });
        const n = Math.round(r * 175);
        for (let k = 0; k < n; k++) {
          const v = 1 - (1.55 * (k + 0.5)) / n,
            a = k * 2.39996 + q,
            s = Math.sqrt(1 - v * v);
          const px = Math.cos(a) * s,
            pz = Math.sin(a) * s;
          leaf(
            b,
            M(
              x + px * r * 0.9,
              y + v * r * 0.78,
              z + pz * r * 0.9,
              0.25 - v * 0.75,
              Math.atan2(px, pz),
              0,
              0.125 + R() * 0.04,
            ),
            '#3a9448',
            R() < 0.3 ? '#c0ea70' : '#8dd45f',
            { sway: sw, nUp: 0.2 },
          );
        }
      });
      for (const [x, y, z, r] of [
        [-0.3, 0.47, 0.2, 0.095],
        [0.06, 0.5, 0.39, 0.1],
        [0.36, 0.5, 0.17, 0.092],
        [-0.1, 0.73, 0.27, 0.09],
        [0.2, 0.78, 0.2, 0.092],
        [-0.36, 0.7, 0.08, 0.08],
        [0.08, 1.02, 0.1, 0.085],
        [-0.18, 0.97, 0.06, 0.078],
        [0.42, 0.68, -0.02, 0.078],
      ])
        yuzuFruit(b, M(x * 1.06, H + y, z + 0.045, 0.25, 0, (R() - 0.5) * 0.5), r, { sway: sw });
      for (const [x, y, z] of [
        [0.17, 0.97, 0.08],
        [-0.18, 0.62, 0.24],
        [0.24, 0.6, 0.28],
      ])
        blossomWhite(b, M(x, H + y, z, 0.7, 0, 0), 0.06);
      for (let k = 0; k < 44; k++) {
        const x = (R() - 0.5) * W * 0.84,
          z = (R() - 0.5) * D * 0.78;
        leaf(b, M(x, H + 0.01, z, -0.5 - R() * 0.4, R() * TAU, 0, 0.11 + R() * 0.05), '#3f8f45', '#93d56c', {
          nUp: 0.3,
        });
      }
    }
  });
}
function flowerBed(b, f) {
  const R = rng(f.type.length * 97 + f.type.charCodeAt(0)),
    W = 1.08,
    D = 0.62,
    H = 0.2;
  const trim = { peony: '#ff9cc2', daisy: '#ffe27a', poppy: '#ff8a5c' }[f.type];
  b.at(M(f.x, 0, f.z), b => {
    planter(b, W, H, D, trim, 1);
    const sw = swayFrom(H, 0.06);
    for (let k = 0; k < 46; k++)
      leaf(
        b,
        M(
          (R() - 0.5) * W * 0.84,
          H + 0.0 + R() * 0.03,
          (R() - 0.5) * D * 0.74,
          -0.55 - R() * 0.5,
          R() * TAU,
          0,
          0.15 + R() * 0.06,
        ),
        '#3f8f45',
        R() < 0.5 ? '#8fd06a' : '#6fbd5a',
        { sway: sw, nUp: 0.3 },
      );
    const n = f.type === 'daisy' ? 10 : 8,
      r = { peony: 0.148, daisy: 0.142, poppy: 0.15 }[f.type];
    for (let k = 0; k < n; k++) {
      const row = k % 2,
        x = ((k + 0.5) / n - 0.5) * W * 0.88,
        z = row ? 0.125 : -0.13,
        y = H + (row ? 0.12 : 0.2) + R() * 0.05;
      b.add(
        tube(
          [
            [x * 0.9, H - 0.02, z * 0.8],
            [x, y, z],
          ],
          0.013,
          1,
          4,
        ),
        '#5aa04a',
        { sway: sw },
      );
      blossom(b, f.type, r * (0.92 + R() * 0.2), M(x, y, z + 0.02, 0.32 + R() * 0.22, (R() - 0.5) * 0.6, -x * 0.3), 1, {
        sway: sw,
      });
    }
    for (let k = 0; k < 3; k++)
      b.add(ball(0.032, 8, 6), ['#6fae50', trim], {
        m: M((k - 1) * 0.3 + 0.08, H + 0.21 + R() * 0.04, (R() - 0.5) * 0.3, 0, 0, 0, [1, 1.3, 1]),
        sway: sw,
      });
  });
}
function mortarStand(b, m, i) {
  b.at(M(m.x, 0, m.z, 0, i * 2.1, 0), b => {
    if (LEVEL.city) {
      // in town: a tiled plinth with a brass rim, not a tree stump
      b.add(
        lathe(
          [
            [0, 0],
            [0.42, 0],
            [0.43, 0.04],
            [0.36, 0.08],
            [0.33, 0.12],
            [0.33, 0.36],
            [0.37, 0.4],
            [0.37, 0.445],
            [0, 0.447],
          ],
          40,
          2,
        ),
        ['#d9795a', '#ffd9b8'],
        { cell: CELL.stone, rough: 0.6, fuzz: 0.2 },
      );
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * TAU;
        b.add(rbox(0.1, 0.15, 0.02, 0.008, 1), k % 2 ? '#3fa7a3' : '#fff1dc', {
          m: M(Math.sin(a) * 0.335, 0.24, Math.cos(a) * 0.335, 0, a, 0),
          rough: 0.3,
        });
      }
      b.add(new THREE.TorusGeometry(0.365, 0.018, 8, 40).rotateX(Math.PI / 2), '#e8b04a', {
        m: M(0, 0.43, 0),
        rough: 0.35,
      });
    } else {
      const g = lathe(
        [
          [0.0, 0],
          [0.47, 0],
          [0.4, 0.07],
          [0.345, 0.2],
          [0.335, 0.34],
          [0.36, 0.4],
          [0.345, 0.435],
          [0.3, 0.445],
        ],
        40,
        2,
      );
      warp(g, v => {
        const a = Math.atan2(v.z, v.x),
          k = 1 - smooth(0.33, 0.43, v.y);
        const q =
          1 +
          k * (0.035 * Math.abs(Math.sin(a * 9 + v.y * 3)) - 0.02) +
          (1 - smooth(0, 0.16, v.y)) * 0.13 * Math.pow(0.5 + 0.5 * Math.sin(a * 5), 2);
        v.x *= q;
        v.z *= q;
      });
      b.add(
        g,
        (x, y, z, u, v, c) => {
          const a = Math.atan2(z, x);
          c.set('#754429').lerp(
            new THREE.Color('#b07a4e'),
            0.35 + 0.4 * Math.abs(Math.sin(a * 9 + y * 3)) + 0.25 * smooth(0, 0.4, y),
          );
        },
        { rough: 0.95, vary: 0.05, cell: CELL.wood, uv: 'swap' },
      );
      b.add(new THREE.CircleGeometry(0.335, 32).rotateX(-Math.PI / 2), '#f3c990', {
        m: M(0, 0.447, 0),
        cell: CELL.rings,
        rough: 0.85,
      });
      for (const [a, s] of [
        [0.6, 1],
        [1.05, 0.65],
        [3.6, 0.8],
      ]) {
        b.at(M(Math.cos(a) * 0.43, 0, Math.sin(a) * 0.43, 0, 0, 0, s), b => {
          b.add(
            lathe(
              [
                [0, 0],
                [0.03, 0],
                [0.024, 0.08],
                [0, 0.1],
              ],
              8,
              2,
            ),
            CREAM,
          );
          b.add(
            lathe(
              [
                [0, 0.085],
                [0.085, 0.08],
                [0.07, 0.125],
                [0, 0.155],
              ],
              12,
              2,
            ),
            ['#ff7a6b', '#ff9c84'],
            { rough: 0.5 },
          );
          for (const [x, z] of [
            [0.03, 0.03],
            [-0.04, 0.01],
            [0.01, -0.045],
          ])
            b.add(ball(0.014, 6, 4), CREAM, { m: M(x, 0.138, z, 0, 0, 0, [1, 0.5, 1]) });
        });
      }
      const moss = blob(0.13, 0.1, 4, i, 14, 9);
      for (const a of [2.2, 4.8, 5.3])
        b.add(moss, ['#6d9f4c', '#a9d46b'], {
          m: M(Math.cos(a) * 0.41, 0.02, Math.sin(a) * 0.41, 0, a, 0, [1, 0.55, 1]),
          rough: 1,
        });
    }
    // stone bowl: chunky, warm, with a carved leaf-green band
    b.at(M(0, 0.445, 0), b => {
      const st = (x, y, z, u, v, c) => c.set('#c9b8a8').lerp(new THREE.Color('#f6ead6'), smooth(0, 0.24, y));
      b.add(
        lathe(
          [
            [0, 0],
            [0.15, 0],
            [0.165, 0.02],
            [0.135, 0.055],
            [0.2, 0.11],
            [0.265, 0.2],
            [0.275, 0.255],
            [0.25, 0.275],
            [0.222, 0.255],
            [0.2, 0.19],
            [0.13, 0.11],
            [0, 0.085],
          ],
          28,
          2,
        ),
        st,
        { cell: CELL.stone, rough: 0.8, fuzz: 0.5, vary: 0.02 },
      );
      b.add(new THREE.TorusGeometry(0.248, 0.014, 6, 36).rotateX(Math.PI / 2), '#58b7ab', {
        m: M(0, 0.175, 0),
        rough: 0.5,
      });
      for (const s of [-1, 1])
        b.add(blob(0.05, 0.0, 1, 0, 10, 8), '#e6d8c4', {
          m: M(s * 0.275, 0.2, 0, 0, 0, 0, [0.9, 0.7, 1.1]),
          cell: CELL.stone,
        });
    });
  });
}
function sideTable(b, t, i) {
  b.at(M(t.x, 0, t.z, 0, i * 1.3, 0), b => {
    b.add(
      lathe(
        [
          [0, 0.405],
          [0.36, 0.405],
          [0.415, 0.42],
          [0.43, 0.452],
          [0.415, 0.484],
          [0.38, 0.495],
          [0, 0.495],
        ],
        32,
        2,
      ),
      '#d79561',
      { cell: CELL.wood, uv: 'xz', rough: 0.6 },
    );
    b.add(
      lathe(
        [
          [0.0, 0.33],
          [0.28, 0.33],
          [0.3, 0.37],
          [0.29, 0.41],
        ],
        28,
        2,
      ),
      CEDAR_D[1],
    );
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + 0.4;
      b.add(
        lathe(
          [
            [0, 0],
            [0.045, 0.0],
            [0.05, 0.03],
            [0.033, 0.09],
            [0.05, 0.2],
            [0.036, 0.3],
            [0.052, 0.38],
            [0, 0.4],
          ],
          8,
          2,
        ),
        CEDAR,
        {
          m: M(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3, -Math.sin(a) * -0.16, 0, Math.cos(a) * 0.16),
          cell: CELL.wood,
          rough: 0.7,
        },
      );
    }
    b.add(new THREE.TorusGeometry(0.265, 0.02, 6, 28).rotateX(Math.PI / 2), CEDAR[0], { m: M(0, 0.15, 0) });
    const n = 72,
      d = lathe(
        [
          [0.33, 0.004],
          [0.28, 0.01],
          [0.2, 0.012],
          [0.1, 0.012],
          [0, 0.012],
        ],
        n,
        1,
      );
    warp(d, v => {
      const a = Math.atan2(v.z, v.x),
        r = Math.hypot(v.x, v.z);
      if (r > 0.25) {
        const q = 1 + 0.055 * Math.abs(Math.sin(a * 9));
        v.x *= q;
        v.z *= q;
      }
    });
    b.add(d, '#ffffff', { m: M(0, 0.492, 0), cell: CELL.doily, uv: 'xz', rough: 0.95, vary: 0.01 });
  });
}
const BENCH_WREATH = i => M(LEVEL.benches[i].x, 0.56, LEVEL.benches[i].z + 0.02, 0.3, 0, 0);
function weaveBench(b, w, i) {
  b.at(M(w.x, 0, w.z), b => {
    for (const z of [-1, 0, 1])
      b.add(rbox(1.04, 0.075, 0.215, 0.028, 2), z ? CEDAR : ['#b56f42', '#e0a06a'], {
        m: M(z * 0.012, 0.455, z * 0.218),
        cell: CELL.wood,
        uv: 'long',
        rough: 0.65,
      });
    for (const x of [-1, 1]) {
      b.add(rbox(0.09, 0.06, 0.6, 0.02, 2), CEDAR_D, { m: M(x * 0.39, 0.39, 0), cell: CELL.wood, uv: 'long' });
      for (const z of [-1, 1])
        b.add(rbox(0.1, 0.42, 0.1, 0.035, 2), CEDAR_D, {
          m: M(x * 0.41, 0.2, z * 0.22, z * -0.1, 0, x * 0.1),
          cell: CELL.wood,
          uv: 'long',
        });
    }
    b.add(rbox(0.8, 0.06, 0.06, 0.02, 2), CEDAR_D, { m: M(0, 0.17, 0), cell: CELL.wood, uv: 'long' });
    // gingham runner hanging over the front
    const r = new THREE.BoxGeometry(0.6, 0.014, 0.86, 6, 1, 26);
    warp(r, v => {
      const z = v.z,
        e = 0.335;
      if (Math.abs(z) > e) {
        const k = Math.abs(z) - e;
        v.z = Math.sign(z) * (e + Math.min(k, 0.02) + (v.y > 0 ? 0.006 : 0));
        v.y -= k;
      }
    });
    b.add(r, '#ffffff', { m: M(0, 0.5, 0), cell: CELL.gingham, uv: 'xz', rough: 0.95 });
    // ribbon spool, twine and little leaf basket
    b.at(M(-0.41, 0.492, 0.16), b => {
      for (const y of [0.012, 0.1])
        b.add(
          lathe(
            [
              [0, 0],
              [0.07, 0],
              [0.075, 0.01],
              [0.07, 0.02],
              [0, 0.02],
            ],
            16,
            1,
          ),
          '#e8b988',
          { m: M(0, y - 0.01, 0) },
        );
      b.add(
        lathe(
          [
            [0.05, 0.012],
            [0.058, 0.055],
            [0.05, 0.098],
          ],
          16,
          2,
        ),
        i ? '#ff9cc2' : '#ff7a6b',
        { rough: 0.45 },
      );
    });
    b.at(M(0.41, 0.492, -0.14), b => {
      b.add(
        lathe(
          [
            [0, 0],
            [0.085, 0],
            [0.105, 0.06],
            [0.115, 0.11],
            [0.095, 0.11],
            [0.08, 0.04],
            [0, 0.03],
          ],
          18,
          2,
        ),
        '#e9bd74',
        { cell: CELL.straw, rough: 0.9 },
      );
      for (let k = 0; k < 9; k++)
        leaf(b, M(0, 0.07, 0, -0.75 + 0.15 * (k % 3), (k / 9) * TAU, 0, 0.16), '#4f9d47', '#a6dc70');
    });
    b.at(M(0.4, 0.5, 0.17, 0, 0.5, 0), b => {
      b.add(ball(0.05, 12, 8), '#c9e58f', { m: M(0, 0.035, 0) });
      b.add(new THREE.TorusGeometry(0.045, 0.01, 5, 16), '#9fc963', { m: M(0, 0.035, 0, 0.6, 0.5, 0) });
    });
  });
  b.at(BENCH_WREATH(i), b => {
    crownBase(b);
  });
  b.at(M(w.x, 0.5, w.z - 0.16), b => {
    b.add(rbox(0.34, 0.1, 0.05, 0.02, 2), CEDAR_D, { m: M(0, 0.05, 0), cell: CELL.wood, uv: 'long' });
  });
}
function sunMat(b, m, i) {
  const c = [
    ['#ff7a6b', '#ff9a88'],
    ['#38b3b0', '#6fd6cf'],
    ['#f0a02c', '#ffc65a'],
  ][i % 3];
  b.at(M(m.x, 0, m.z, 0, [0.03, -0.025, 0.02][i % 3], 0), b => {
    const e = rbox(1.46, 0.06, 1.16, 0.028, 2);
    b.add(e, c[0], { m: M(0, 0.03, 0), cell: CELL.linen, uv: 'xz', rough: 0.95, fuzz: 0.4 });
    b.add(rbox(1.22, 0.03, 0.92, 0.012, 2), '#ffffff', {
      m: M(0, 0.057, 0),
      cell: CELL.mat,
      uv: 'xz',
      rough: 0.9,
      vary: 0.02,
    });
    const st = new THREE.BoxGeometry(0.05, 0.012, 0.016);
    for (let k = 0; k < 16; k++)
      for (const s of [-1, 1]) b.add(st, CREAM, { m: M((k - 7.5) * 0.083, 0.063, s * 0.52) });
    for (let k = 0; k < 12; k++)
      for (const s of [-1, 1]) b.add(st, CREAM, { m: M(s * 0.67, 0.063, (k - 5.5) * 0.083, 0, Math.PI / 2, 0) });
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        b.add(rbox(0.17, 0.035, 0.17, 0.02, 2), c[1], { m: M(x * 0.65, 0.052, z * 0.5) });
        b.add(ball(0.028, 8, 6), CREAM, { m: M(x * 0.65, 0.075, z * 0.5, 0, 0, 0, [1, 0.6, 1]) });
      }
    const fr = tube(
      [
        [0, 0.02, 0],
        [0.05, 0.015, 0],
        [0.09, 0.012, 0],
      ],
      0.013,
      2,
      5,
    );
    for (let k = 0; k < 13; k++)
      for (const s of [0, 1]) b.add(fr, CREAM, { m: M(s ? -0.72 : 0.72, 0, (k - 6) * 0.085, 0, s * Math.PI, 0) });
  });
}
const LINE = { x0: 4.2, x1: 8.9, z: -4.4 };
onLevel(() => {
  const a = LEVEL.pegs;
  if (!a.length) return;
  LINE.x0 = a[0].x - 0.7;
  LINE.x1 = a[3].x + 0.7;
  LINE.z = a[0].z;
});
const lineY = x => 1.72 - 0.15 * (1 - Math.pow(((x - (LINE.x0 + LINE.x1) / 2) / (LINE.x1 - LINE.x0)) * 2, 2));
function clothesline(b) {
  if (!LEVEL.pegs.length) return;
  for (const x of [LINE.x0, LINE.x1])
    b.at(M(x, 0, LINE.z), b => {
      const s = x === LINE.x0 ? 1 : -1;
      b.add(
        lathe(
          [
            [0, 0],
            [0.12, 0],
            [0.115, 0.1],
            [0.075, 0.2],
            [0.07, 1.7],
            [0.08, 1.8],
            [0, 1.82],
          ],
          14,
          2,
        ),
        CEDAR,
        { cell: CELL.wood, m: M(0, 0, 0, 0, 0, s * 0.035), rough: 0.75 },
      );
      b.add(rbox(0.1, 0.1, 0.62, 0.035, 2), CEDAR_D, { m: M(-s * 0.06, 1.7, 0), cell: CELL.wood, uv: 'long' });
      b.add(ball(0.085, 14, 10), '#ff7a6b', { m: M(-s * 0.065, 1.88, 0), rough: 0.45 });
      b.add(
        tube(
          [
            [-s * 0.42, 0.0, 0],
            [-s * 0.06, 1.62, 0],
          ],
          0.014,
          2,
          5,
        ),
        CREAM,
      );
      b.add(
        lathe(
          [
            [0, 0],
            [0.05, 0],
            [0.03, 0.09],
            [0, 0.12],
          ],
          8,
          2,
        ),
        CEDAR_D[0],
        { m: M(-s * 0.42, 0, 0) },
      );
      b.add(blob(0.15, 0.2, 4, x, 12, 8), ['#6d9f4c', '#a9d46b'], { m: M(0.05, 0, 0.04, 0, 0, 0, [1.3, 0.5, 1.1]) });
      for (const [dx, dz, t] of [
        [0.15, 0.12, 'daisy'],
        [-0.12, 0.16, 'daisy'],
        [0.02, 0.2, 'peony'],
      ])
        blossom(b, t, 0.065, M(dx, 0.1, dz, 0.5, 0, 0), 0);
      b.add(new THREE.TorusGeometry(0.078, 0.02, 6, 16).rotateX(Math.PI / 2), CREAM, { m: M(-s * 0.055, 1.66, 0) });
      bow(b, M(-s * 0.055, 1.5, 0.08, 0, 0, 0), 0.15, '#ffb7cf', '#ff8fb4');
    });
  const p = [];
  for (let k = 0; k <= 12; k++) {
    const x = LINE.x0 + ((LINE.x1 - LINE.x0) * k) / 12;
    p.push([x, lineY(x), LINE.z]);
  }
  b.add(tube(p, 0.021, 40, 6), '#fff0cf', { rough: 0.95 });
  LEVEL.pegs.forEach((q, i) => {
    for (const s of [-1, 1]) {
      const x = q.x + s * 0.29;
      b.at(M(x, lineY(x), q.z, 0, 0, s * -0.04), b => {
        for (const z of [-1, 1])
          b.add(rbox(0.055, 0.19, 0.03, 0.012, 1), ['#e6a765', '#ffd59a'], {
            m: M(0, -0.015, z * 0.03, z * 0.12, 0, 0),
          });
        b.add(rbox(0.065, 0.025, 0.09, 0.01, 1), ['#ff7a6b', '#38b3b0', '#ffc845', '#a678f0'][i], { m: M(0, 0.02, 0) });
      });
    }
  });
}
export const PHOTO_LAMP = new THREE.Vector3(0, 1.62, 0.06);
function photoCamera(b) {
  const c = LEVEL.photo.camera;
  b.at(M(c.x, 0, c.z), b => {
    // lens points to -z, back faces the player
    for (const a of [0.0, 2.2, -2.2]) {
      const s = Math.sin(a),
        k = Math.cos(a);
      b.add(
        tube(
          [
            [s * 0.06, 0.98, k * 0.06],
            [s * 0.36, 0.03, k * 0.3],
          ],
          0.034,
          4,
          8,
          false,
          0.72,
        ),
        ['#8a5232', '#cf8a55'],
        { cell: CELL.wood },
      );
      b.add(ball(0.04, 10, 7), '#f2c25a', { m: M(s * 0.36, 0.035, k * 0.3), rough: 0.3 });
      b.add(
        tube(
          [
            [s * 0.2, 0.54, k * 0.17],
            [s * 0.178, 0.61, k * 0.152],
          ],
          0.042,
          1,
          10,
        ),
        '#f2c25a',
        { rough: 0.3 },
      );
    }
    b.add(
      lathe(
        [
          [0, 0.93],
          [0.09, 0.94],
          [0.12, 0.98],
          [0.1, 1.02],
          [0, 1.03],
        ],
        16,
        2,
      ),
      '#f2c25a',
      { rough: 0.3 },
    );
    b.at(M(0, 1.23, 0), b => {
      b.add(rbox(0.34, 0.05, 0.56, 0.02, 2), CEDAR_D, { m: M(0, -0.195, -0.1), cell: CELL.wood, uv: 'long' });
      b.add(rbox(0.5, 0.42, 0.24, 0.055, 3), ['#a9573a', '#d8885a'], {
        m: M(0, 0.02, 0.08),
        cell: CELL.wood,
        uv: 'long',
        rough: 0.5,
      });
      b.add(rbox(0.4, 0.32, 0.05, 0.03, 2), '#fff0d6', { m: M(0, 0.02, 0.2), rough: 0.5 });
      b.add(rbox(0.32, 0.24, 0.03, 0.02, 2), ['#5fc3c4', '#c9f3ec'], { m: M(0, 0.02, 0.22), rough: 0.12, emis: 0.08 });
      for (const x of [-1, 1])
        for (const y of [-1, 1])
          b.add(ball(0.028, 8, 6), '#f2c25a', { m: M(x * 0.215, 0.02 + y * 0.175, 0.195), rough: 0.3 });
      // bellows
      const N = 7,
        rings = [],
        seg = 32;
      for (let k = 0; k <= N * 2; k++) {
        const t = k / (N * 2),
          s = (0.19 - 0.055 * t) * (k % 2 ? 1 : 0.84);
        rings.push([s, -0.04 - t * 0.29]);
      }
      const p = [],
        ix = [];
      rings.forEach(([s, z]) => {
        for (let q = 0; q < seg; q++) {
          const a = (q / seg) * TAU,
            r = s * Math.pow(Math.pow(Math.abs(Math.cos(a)), 6) + Math.pow(Math.abs(Math.sin(a)), 6), -1 / 6);
          p.push(Math.cos(a) * r, Math.sin(a) * r + 0.0, z);
        }
      });
      for (let k = 0; k < rings.length - 1; k++)
        for (let q = 0; q < seg; q++) {
          const a = k * seg + q,
            c = k * seg + ((q + 1) % seg);
          ix.push(a, a + seg, c, c, a + seg, c + seg);
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      b.add(
        g,
        (x, y, z, u, v, o) => {
          const k = Math.round(((-0.04 - z) / 0.29) * N * 2);
          o.set(k % 2 ? '#ff8f80' : '#b8404e');
        },
        { rough: 0.7 },
      );
      b.add(rbox(0.32, 0.32, 0.05, 0.03, 2), CEDAR, { m: M(0, 0, -0.35), cell: CELL.wood });
      const lens = lathe(
        [
          [0, 0],
          [0.105, 0],
          [0.11, 0.03],
          [0.095, 0.05],
          [0.095, 0.1],
          [0.115, 0.11],
          [0.115, 0.15],
          [0.085, 0.15],
          [0.08, 0.11],
          [0, 0.1],
        ],
        24,
        1,
      );
      b.add(lens, '#f2c25a', { m: M(0, 0, -0.37, -Math.PI / 2, 0, 0), rough: 0.28 });
      b.add(ball(0.08, 16, 8), ['#2c6f9c', '#8fe2ef'], {
        m: M(0, 0, -0.475, 0, 0, 0, [1, 1, 0.4]),
        rough: 0.08,
        emis: 0.1,
      });
      // velvet focusing cloth thrown over the top, trimmed cream
      const cl = new THREE.BoxGeometry(0.66, 0.03, 0.27, 26, 1, 12);
      {
        const U = cl.attributes.uv,
          Q = cl.attributes.position;
        for (let k = 0; k < Q.count; k++) U.setXY(k, Q.getX(k) * 1.1 + 0.5, Q.getZ(k) * 1.1 + 0.5);
      }
      warp(cl, v => {
        const e = 0.255,
          a = Math.abs(v.x);
        if (a > e) {
          const k = a - e;
          v.y -= k * 3.0 + (v.y > 0 ? 0 : 0);
          v.x = Math.sign(v.x) * (e + 0.02 + k * 0.35 + 0.012 * Math.sin(v.z * 40));
        }
        v.y += 0.006 * Math.sin(v.x * 30 + v.z * 18);
      });
      b.add(cl, (x, y, z, u, v, o) => o.set('#ffffff'), {
        m: M(0, 0.255, 0.1),
        rough: 1,
        fuzz: 0.9,
        vary: 0.01,
        cell: CELL.cush1,
      });
      bow(b, M(0, 0.275, 0.235, 0.75, 0, 0), 0.19, '#ff9cc2', '#ee5f95'); // the bow, facing the player
      b.add(
        lathe(
          [
            [0, 0],
            [0.055, 0],
            [0.05, 0.03],
            [0.02, 0.05],
            [0.02, 0.075],
            [0.05, 0.085],
            [0, 0.09],
          ],
          12,
          1,
        ),
        '#f2c25a',
        { m: M(0, 0.27, 0.06), rough: 0.3 },
      );
    });
  });
}
// soft violet contact shadows so everything sits on the ground
const CAMERA_CONTACT = 28 * 3 + 3 * 28 * 6; // index count of one patch; the camera's is added last
function contactShadows() {
  const pos = [],
    al = [],
    ix = [];
  const add = (x, z, rx, rz, n, a) => {
    const o = pos.length / 3,
      S = 28;
    pos.push(x, 0.012, z);
    al.push(a);
    for (const [k, q] of [
      [0.5, a * 0.92],
      [0.72, a * 0.5],
      [0.88, a * 0.15],
      [1, 0],
    ])
      for (let s = 0; s < S; s++) {
        const t = (s / S) * TAU,
          r = Math.pow(Math.pow(Math.abs(Math.cos(t)), n) + Math.pow(Math.abs(Math.sin(t)), n), -1 / n) * k;
        pos.push(x + Math.cos(t) * r * rx, 0.012, z + Math.sin(t) * r * rz);
        al.push(q);
      }
    for (let s = 0; s < S; s++) {
      const c = (s + 1) % S;
      ix.push(o, o + 1 + c, o + 1 + s);
      for (let r = 0; r < 3; r++) {
        const q = o + 1 + r * S;
        ix.push(q + s, q + c, q + S + s, q + c, q + S + c, q + S + s);
      }
    }
  };
  const L = LEVEL;
  L.cushions.forEach(p => add(p.x, p.z, 0.72, 0.7, 3, 0.5));
  L.herbs.forEach(p => add(p.x, p.z + 0.04, 0.84, 0.62, 5, 0.55));
  L.flowers.forEach(p => add(p.x, p.z + 0.03, 0.76, 0.52, 5, 0.5));
  L.mortars.forEach(p => add(p.x, p.z, 0.7, 0.66, 2, 0.55));
  L.benches.forEach(p => add(p.x, p.z, 0.72, 0.52, 4, 0.42));
  L.tables.forEach(p => add(p.x, p.z, 0.62, 0.58, 2, 0.42));
  L.mats.forEach(p => add(p.x, p.z, 0.92, 0.76, 6, 0.4));
  for (const x of [LINE.x0, LINE.x1]) add(x, LINE.z, 0.34, 0.3, 2, 0.45);
  add(L.photo.camera.x, L.photo.camera.z, 0.55, 0.5, 2, 0.32);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('al', new THREE.Float32BufferAttribute(al, 1));
  g.setIndex(ix);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.DstColorFactor,
      blendDst: THREE.ZeroFactor,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexShader:
        'attribute float al; varying float a; void main(){ a=al; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader:
        'varying float a; void main(){ gl_FragColor=vec4(mix(vec3(1.),vec3(.46,.42,.62),min(1.,a*1.3)),1.); }',
    }),
  );
  m.renderOrder = 1;
  return m;
}

// ---------------------------------------------------------------- highlight ring: flat glowing band + a short curtain of light
const RCOL = ['#ff7a48', '#35b4ff'];
function ringGeometry() {
  const S = 96,
    R = 7,
    p = [],
    ix = [];
  for (let r = 0; r < R; r++) for (let s = 0; s < S; s++) p.push((s / S) * TAU, r, 0);
  for (let r = 0; r < R - 1; r++)
    for (let s = 0; s < S; s++) {
      const c = (s + 1) % S,
        a = r * S;
      ix.push(a + s, a + c, a + S + s, a + c, a + S + c, a + S + s);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  return g;
}
function ringMesh(geo, i, uTime) {
  const u = {
    uTime,
    half: { value: new THREE.Vector4(0.5, 0.5, 2, 0) },
    col: { value: new THREE.Color(RCOL[i]) },
    amt: { value: 0 },
    pull: { value: 0.12 },
  };
  const m = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `uniform vec4 half_; uniform float uTime,amt,pull; varying float vA,vC,vT; void main(){ float t=position.x; int r=int(position.y+.5); float n=half_.z; float k=pow(pow(abs(cos(t)),n)+pow(abs(sin(t)),n),-1./n); float pul=.5+.5*sin(uTime*3.4);
      float o=0.,y=.03; vA=0.; vC=0.; if(r==0){o=-.17;} else if(r==1){o=-.035;vA=.62;} else if(r==2){o=-.03;vA=1.;vC=1.;} else if(r==3){o=.032;vA=1.;vC=1.;} else if(r==4){o=.037;vA=.62;} else if(r==5){o=.10;vA=.28;} else {o=.26;}
      o+=half_.w+(1.-amt)*.35+pul*.025; vec2 h=half_.xy+o; vT=t; vA*=amt*(.82+.18*pul); vec4 mv=modelViewMatrix*vec4(cos(t)*k*h.x,y,sin(t)*k*h.y,1.); gl_Position=projectionMatrix*mv; vec4 d=projectionMatrix*vec4(mv.xy,mv.z+pull,1.); gl_Position.z=d.z/d.w*gl_Position.w; }`,
      fragmentShader: `uniform vec3 col; uniform float uTime; varying float vA,vC,vT; void main(){ float run=.5+.5*sin(vT*3.-uTime*2.2); vec3 c=mix(col,mix(col,vec3(1.),.1)*1.35,smoothstep(.2,1.,vC)*(.4+.6*run)); gl_FragColor=vec4(c*vA,vA*.92); }`,
    }),
  );
  m.material.uniforms.half_ = u.half;
  m.frustumCulled = false;
  m.renderOrder = 3;
  m.visible = false;
  return m;
}
// footprint per target kind: [halfX, halfZ, superellipse exponent]
const FOOT = {
  cushion: [0.58, 0.58, 3.2],
  herb: [0.68, 0.5, 7],
  flower: [0.63, 0.42, 7],
  mortar: [0.62, 0.6, 2],
  bench: [0.62, 0.43, 6],
  table: [0.52, 0.52, 2],
  peg: [0.48, 0.3, 3],
  mat: [0.82, 0.67, 7],
  wood: [0.62, 0.5, 6],
  belt: [0.42, 0.36, 4],
  camera: [0.5, 0.46, 2],
  photo: [0.5, 0.46, 2],
  guest: [0.46, 0.46, 2],
};
const LISTS = {
  cushion: 'cushions',
  herb: 'herbs',
  flower: 'flowers',
  mortar: 'mortars',
  bench: 'benches',
  table: 'tables',
  peg: 'pegs',
  mat: 'mats',
};

// ---------------------------------------------------------------- createProps
export function createProps(scene, { quality = 2 } = {}) {
  const kit = getKit(quality),
    root = new THREE.Group();
  root.name = 'props';
  scene.add(root);
  for (const k of ITEM_KEYS) {
    const [kind, type] = k.split(':');
    itemGeometry({ kind, type });
  } // prebuild so spawning is free
  const mk = (g, shadow = true) => {
    const m = new THREE.Mesh(g, kit.mat);
    m.castShadow = shadow;
    m.receiveShadow = true;
    root.add(m);
    return m;
  };
  const L = LEVEL;
  const b = new Builder(); // two merged halves (left / right) keep culling useful in close-ups
  const on = (q, f) => b.at(M(0, floorAt(q.x, q.z), 0), f); // on whatever floor that is
  L.cushions.forEach((c, i) => on(c, b => cushion(b, i, c.x, c.z)));
  L.herbs.forEach(h => on(h, b => herbBed(b, h)));
  L.mortars.forEach((m, i) => (rule('kettle') ? kettleStand(b, m) : mortarStand(b, m, i)));
  const left = mk(b.build());
  L.flowers.forEach(f => flowerBed(b, f));
  L.benches.forEach((w, i) => weaveBench(b, w, i));
  L.tables.forEach((t, i) => on(t, b => sideTable(b, t, i)));
  const mid = mk(b.build());
  if (!L.sofas) L.mats.forEach((m, i) => (rule('dryer') ? dryerPad(b, m, i) : sunMat(b, m, i)));
  clothesline(b);
  const right = mk(b.build());
  on(L.photo.camera, b => photoCamera(b));
  const tripod = mk(b.build());
  void left;
  void mid;
  void right;
  const contact = contactShadows(),
    contactN = contact.geometry.index.count;
  root.add(contact);
  // towels
  const tg = (() => {
    const w = 0.84,
      h = 1.02;
    const g = new THREE.BoxGeometry(w, h, 0.05, 14, 16, 1).translate(0, -h / 2, 0);
    warp(g, v => {
      const ex = Math.min(1, (w / 2 - Math.abs(v.x)) / 0.05),
        ey = Math.min(1, Math.min(-v.y, h + v.y) / 0.05);
      v.z *= 0.35 + 0.65 * Math.sqrt(Math.max(0, Math.min(ex, ey)));
    });
    const bb = new Builder();
    const U = g.attributes.uv,
      P = g.attributes.position;
    for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / w + 0.5, 1 + P.getY(i) / h);
    bb.add(g, '#ffffff', { cell: CELL.towel, rough: 1, fuzz: 0.9, emis: 0.04, vary: 0.012 });
    return bb.build();
  })();
  const towels = new THREE.InstancedMesh(tg, kit.cloth, 4);
  const iDamp = new THREE.InstancedBufferAttribute(new Float32Array(4), 1);
  iDamp.setUsage(THREE.DynamicDrawUsage);
  tg.setAttribute('iDamp', iDamp);
  towels.customDepthMaterial = kit.clothDepth;
  towels.castShadow = towels.receiveShadow = true;
  towels.frustumCulled = false;
  towels.count = L.pegs.length;
  if (towels.count) root.add(towels);
  const tw = L.pegs.map(() => ({ s: 1, damp: 0 }));
  // mortars
  const pg = new Builder()
    .add(
      lathe(
        [
          [0, 0],
          [0.055, 0.005],
          [0.068, 0.045],
          [0.05, 0.1],
          [0.032, 0.17],
          [0.034, 0.32],
          [0.05, 0.38],
          [0.046, 0.43],
          [0, 0.45],
        ],
        14,
        3,
      ),
      ['#b06a3c', '#eab07a'],
      { cell: CELL.wood, rough: 0.5 },
    )
    .add(new THREE.TorusGeometry(0.038, 0.011, 6, 14).rotateX(Math.PI / 2), '#ff7a6b', { m: M(0, 0.34, 0) })
    .build();
  const paste = {};
  for (const t in SCENT) {
    const R = rng(9),
      pb = new Builder();
    pb.add(blob(0.17, 0.07, 6, 1, 14, 8), [SCENT[t].deep, SCENT[t].color], {
      m: M(0, 0, 0, 0, 0, 0, [1, 0.45, 1]),
      cell: CELL.fizz,
      emis: 0.25,
    });
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4,
        r = 0.05 + 0.1 * R();
      if (t === 'lavender') pb.add(ball(0.026, 6, 5), '#cda6ff', { m: M(Math.cos(a) * r, 0.07, Math.sin(a) * r) });
      else if (t === 'mint') mintLeaf(pb, M(Math.cos(a) * r, 0.065, Math.sin(a) * r, -0.2, a, 0, 0.09), 2);
      else pb.add(ball(0.026, 6, 5), k % 2 ? '#fff3b0' : '#ff9f1c', { m: M(Math.cos(a) * r, 0.07, Math.sin(a) * r) });
    }
    paste[t] = pb.build();
  }
  const mort = L.mortars.map((m, i) => {
    const o = {
      pestle: mk(pg),
      sprig: mk(itemGeometry({ kind: 'herb', type: 'mint' })),
      paste: mk(paste.mint, false),
      ball: mk(itemGeometry({ kind: 'fizz', type: 'mint' })),
      lastP: 0,
      act: 0,
      ph: i,
      pop: 0,
    };
    o.pestle.rotation.order = 'YXZ';
    return o;
  });
  // benches: blossoms appear one by one around the wreath, then the finished crown lifts off with a little spin
  const bloomG = {};
  for (const t of ['peony', 'daisy', 'poppy']) {
    const bb = new Builder();
    crownBloom(bb, t);
    leaf(bb, M(-0.04, -0.02, 0, 0.1, -1.7, 0, 0.15), '#4f9d47', '#a6dc70');
    leaf(bb, M(0.04, -0.02, 0, 0.1, 1.7, 0, 0.13), '#4f9d47', '#a6dc70');
    bloomG[t] = bb.build();
  }
  const slots = Array.from({ length: CROWN_N }, (_, k) => crownSlot(k));
  const mat4 = new THREE.Matrix4(),
    sc = new THREE.Vector3();
  const ben = L.benches.map((w, i) => {
    const f = new THREE.InstancedMesh(bloomG.peony, kit.mat, CROWN_N);
    f.castShadow = f.receiveShadow = true;
    f.frustumCulled = false;
    f.matrixAutoUpdate = false;
    f.matrix.copy(BENCH_WREATH(i));
    root.add(f);
    return {
      f,
      crown: mk(itemGeometry({ kind: 'crown', type: 'peony' })),
      src: mk(itemGeometry({ kind: 'flower', type: 'peony' })),
      pop: 0,
    };
  });
  const tab = L.tables.map(t => {
    const m = mk(itemGeometry({ kind: 'towel', type: 'dry' }));
    m.position.set(t.x, PROP_Y.table + 0.005, t.z);
    m.visible = false;
    return { m, pop: 0, key: null };
  });
  // photo lamp: a small globe that ticks while the self-timer runs
  const lampM = new THREE.MeshStandardMaterial({
    color: '#ffe2b0',
    emissive: '#ff7a3c',
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });
  const lamp = new THREE.Mesh(ball(0.075, 18, 12), lampM);
  lamp.position.set(
    L.photo.camera.x,
    PHOTO_LAMP.y + 0.02 + floorAt(L.photo.camera.x, L.photo.camera.z),
    L.photo.camera.z + PHOTO_LAMP.z,
  );
  // no shadow of its own: nobody would see it, and in a garden without stoves it was the first of its kind mid-day (a hitch)
  root.add(lamp);
  const ringG = ringGeometry();
  const rings = [0, 1].map(i => {
    const m = ringMesh(ringG, i, kit.uTime);
    root.add(m);
    return { m, target: null, amt: 0, off: 0 };
  });
  const same = (a, c) =>
    a &&
    c &&
    a.kind === c.kind &&
    (a.kind === 'guest' ? Math.hypot(a.x - c.x, a.z - c.z) < 0.3 : (a.i || 0) === (c.i || 0));
  const placeRing = r => {
    const t = r.target,
      h = r.m.material.uniforms.half.value;
    if (!t) return;
    let f, x, z;
    if (t.kind === 'pool') {
      const p = L.pools[t.i || 0];
      x = p.x;
      z = p.z;
      const q = p.kind === 'tub' ? 0.22 : 0.42;
      h.set(p.rx + q, p.rz + q, 2, 0);
    } else {
      f = FOOT[t.kind] || FOOT.guest;
      const s = LISTS[t.kind] ? L[LISTS[t.kind]][t.i || 0] : t.kind === 'camera' ? L.photo.camera : t;
      x = s.x;
      z = s.z;
      h.set(f[0], f[1], f[2], 0);
    }
    r.m.material.uniforms.pull.value = t.kind === 'pool' ? 0.6 : 0.12;
    r.m.position.set(x, (t.y || 0) + floorAt(x, z), z);
  };
  const ease = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt));
  const backOut = x => {
    const c = 1.9;
    x = Math.min(1, x) - 1;
    return 1 + (c + 1) * x * x * x + c * x * x;
  };

  function update(dt, S) {
    const T = (kit.uTime.value = S.time !== undefined ? S.time : kit.uTime.value + dt);
    let i;
    for (i = 0; i < tw.length; i++) {
      const p = S.pegs[i],
        t = tw[i],
        q = L.pegs[i];
      const on = p.state !== 'empty';
      t.s = ease(t.s, on ? 1 : 0, 12, dt);
      const d = p.state === 'damp' ? 1 - 0.92 * p.p : 0;
      t.damp = t.s < 0.2 ? d : ease(t.damp, on ? d : t.damp, 7, dt);
      const k = t.s < 0.02 ? 0 : t.s;
      mat4.makeScale(0.6 * k + 0.4 * (k > 0 ? 1 : 0), k, k);
      mat4.setPosition(q.x, lineY(q.x) + 0.015, q.z);
      towels.setMatrixAt(i, mat4);
      iDamp.array[i] = t.damp;
    }
    towels.instanceMatrix.needsUpdate = true;
    iDamp.needsUpdate = true;
    for (i = 0; i < mort.length; i++) {
      if (rule('kettle')) {
        mort[i].pestle.visible = mort[i].sprig.visible = mort[i].paste.visible = mort[i].ball.visible = false;
        continue;
      }
      const s = S.mortars[i],
        o = mort[i],
        q = L.mortars[i],
        y = 0.445;
      const moving = s.item && !s.done && s.p > o.lastP + 1e-5;
      o.act = ease(o.act, moving ? 1 : 0, moving ? 14 : 5, dt);
      o.lastP = s.p;
      o.ph += dt * 7.5 * o.act;
      const has = !!s.item,
        done = has && s.done;
      const a = o.ph,
        w = 0.3 + 0.06 * Math.sin(a * 2); // rests against the lip, stirs + presses when worked
      const st = o.act,
        ry = 0.8 + i * 0.5;
      o.pestle.rotation.set((1 - st) * 0.62 + st * 0.3, (1 - st) * ry + st * a, 0);
      o.pestle.position.set(
        q.x - Math.sin(o.pestle.rotation.y) * 0.05,
        y + 0.1 + (has && !done ? 0.04 : 0) + st * 0.045 * Math.max(0, Math.sin(a * 2)),
        q.z - Math.cos(o.pestle.rotation.y) * 0.05,
      );
      void w;
      if (done) {
        o.pestle.rotation.set(1.15, 0.9 - i * 0.2, 0);
        o.pestle.position.set(q.x + 0.09, y + 0.24, q.z - 0.03);
      }
      o.sprig.visible = has && !done;
      o.paste.visible = has && !done && s.p > 0.04;
      o.ball.visible = done;
      if (has && !done) {
        o.sprig.geometry = itemGeometry(HERB[s.item]);
        o.paste.geometry = paste[s.item];
        const k = 1 - s.p;
        o.sprig.scale.setScalar(0.2 + 0.62 * k);
        o.sprig.position.set(q.x, y + 0.09 - 0.02 * s.p, q.z - 0.02);
        o.sprig.rotation.set(-0.12, st * Math.sin(a) * 0.25, st * Math.sin(a * 1.3) * 0.16);
        o.paste.position.set(q.x, y + 0.11 + 0.06 * s.p, q.z);
        o.paste.scale.setScalar(0.45 + 0.6 * s.p);
        o.paste.rotation.y = a * 0.35;
      }
      if (done) {
        o.pop = Math.min(1, o.pop + dt * 2.6);
        o.ball.geometry = itemGeometry(FIZZ[s.item]);
        o.ball.position.set(q.x, y + 0.17 + 0.1 * backOut(o.pop) + 0.025 * Math.sin(T * 2.4 + i), q.z + 0.02);
        o.ball.scale.setScalar(0.4 + 0.68 * backOut(o.pop));
        o.ball.rotation.y = Math.sin(T * 0.9 + i) * 0.35;
      } else o.pop = 0;
    }
    for (i = 0; i < ben.length; i++) {
      const s = S.benches[i],
        o = ben[i],
        q = L.benches[i];
      const has = !!s.item,
        done = has && s.done;
      o.f.visible = has && !done && s.p > 0.02;
      o.crown.visible = done;
      o.src.visible = has && !done && s.p < 0.97;
      if (has && !done) {
        o.f.geometry = bloomG[s.item];
        for (let k = 0; k < CROWN_N; k++) {
          const g = Math.max(0, Math.min(1, s.p * (CROWN_N + 0.5) - k));
          const v = g <= 0 ? 0 : backOut(g);
          mat4.copy(slots[k]).scale(sc.setScalar(Math.max(v, 0.0001)));
          o.f.setMatrixAt(k, mat4);
        }
        o.f.instanceMatrix.needsUpdate = true;
        o.src.geometry = itemGeometry(CUT[s.item]);
        const k = 0.85 - 0.55 * s.p;
        o.src.scale.setScalar(k);
        o.src.position.set(q.x, 0.53, q.z + 0.02);
        o.src.rotation.y = Math.sin(T * 3) * 0.1;
      }
      if (done) {
        o.pop = Math.min(1, o.pop + dt * 2.2);
        o.crown.geometry = itemGeometry(CROWN[s.item]);
        const e = backOut(o.pop);
        o.crown.position.set(q.x, 0.56 + 0.13 * e + 0.02 * Math.sin(T * 2.2 + i), q.z + 0.02);
        o.crown.rotation.set(0.3 - 0.05 * e, 0, 0);
        o.crown.rotateY(o.pop * TAU * 0.5 + T * 0.25);
        o.crown.scale.setScalar(1 + 0.12 * Math.sin(o.pop * Math.PI) + 0.08);
      } else o.pop = 0;
    }
    for (i = 0; i < tab.length; i++) {
      const it = S.tables[i],
        o = tab[i];
      const g = it ? itemGeometry(it) : null;
      if (g !== o.key) {
        o.key = g;
        o.pop = 0;
        if (g) o.m.geometry = g;
      }
      o.m.visible = !!g;
      if (g) {
        o.pop = Math.min(1, o.pop + dt * 4.5);
        const e = backOut(o.pop);
        o.m.scale.set(1.04 * (1.12 - 0.12 * e), 1.04 * (0.72 + 0.28 * e), 1.04 * (1.12 - 0.12 * e));
      }
    }
    {
      const t = S.photo && S.photo.t;
      if (t != null) {
        const f = t % 1,
          on = t < 0.6 ? 1 : smooth(0.35, 0.75, f);
        lampM.emissive.setHex(t < 1 ? 0xfff0c0 : 0xffa24a);
        lampM.emissiveIntensity = 0.25 + 2.6 * on;
        lamp.scale.setScalar(1 + 0.28 * on);
      } else {
        lampM.emissive.setHex(0xff9a4a);
        lampM.emissiveIntensity = 0.18;
        lamp.scale.setScalar(1);
      }
    }
    const both = same(rings[0].target, rings[1].target);
    for (i = 0; i < 2; i++) {
      const r = rings[i];
      r.amt = ease(r.amt, r.target ? 1 : 0, 13, dt);
      r.off = ease(r.off, both && i === 1 ? 0.15 : 0, 12, dt);
      r.m.visible = r.amt > 0.02;
      if (r.target) placeRing(r);
      r.m.material.uniforms.half.value.w = r.off;
      r.m.material.uniforms.amt.value = r.amt;
    }
  }
  function setHighlight(pi, target) {
    const r = rings[pi];
    if (target && !same(target, r.target)) r.amt = Math.min(r.amt, 0.35);
    r.target = target || null;
  }
  // hides the whole tripod (body, lamp, cast + contact shadow) for shots taken from where it stands
  function setCameraVisible(v) {
    tripod.visible = lamp.visible = !!v;
    contact.geometry.setDrawRange(0, v ? Infinity : contactN - CAMERA_CONTACT);
  }
  function dispose() {
    scene.remove(root);
    root.traverse(o => {
      if (
        o.isMesh &&
        !ITEM_KEYS.some(k => o.geometry === itemGeometry({ kind: k.split(':')[0], type: k.split(':')[1] }))
      )
        o.geometry.dispose();
    });
    for (const g of [...Object.values(paste), ...Object.values(bloomG)]) g.dispose(); // only the one in use hangs in the garden
  }
  return { root, update, setHighlight, setCameraVisible, dispose };
}
const map3 = (kind, types) => Object.fromEntries(types.map(type => [type, { kind, type }]));
const HERB = map3('herb', ['lavender', 'mint', 'yuzu']),
  FIZZ = map3('fizz', ['lavender', 'mint', 'yuzu']),
  CUT = map3('flower', ['peony', 'daisy', 'poppy']),
  CROWN = map3('crown', ['peony', 'daisy', 'poppy']);
