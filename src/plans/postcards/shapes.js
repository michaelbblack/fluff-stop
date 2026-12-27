// What the tram stop in the square is built from: the shapes only, in the same painted material as every other prop.
import * as THREE from 'three';
import { Builder, CELL, M, TAU, ball, lathe, rbox, tube } from '../../props-kit.js';

const RED = ['#d9503f', '#f4705c'],
  CREAM = '#fff1d8',
  GOLD = '#f0b64a',
  TEAL = ['#2c8c8c', '#45aaa6'],
  DARK = '#5a3f4a',
  wood = { cell: CELL.wood, uv: 'long', rough: 0.85 };
export const FLAGS = ['#ff8f7e', '#ffd36b', '#8fd6cd', '#ffb7cf', '#fff6e6'];
/** A paw print lying flat, facing up, about 1 across. */
const paw = (b, c, m, o = {}) => {
  const dot = (x, z, a, d) =>
    b.add(new THREE.CylinderGeometry(1, 1, 0.02, 14), c, {
      m: new THREE.Matrix4().multiplyMatrices(m, M(x, 0, z, 0, 0, 0, [a, 1, d])),
      vary: 0,
      ...o,
    });
  dot(0, 0.16, 0.3, 0.24);
  for (const [x, z] of [
    [-0.37, -0.08],
    [-0.14, -0.3],
    [0.14, -0.3],
    [0.37, -0.08],
  ])
    dot(x, z, 0.11, 0.14);
};
/**
 * An open sightseeing tram: a bench for every seat, a low nose with a sleepy smile at the front, and a cabin with a striped roof at the
 * back, where it hides nobody. The middle stands at the origin, the nose points to +z.
 */
export function tram(seats, floor) {
  const b = new Builder(),
    H = 0.74, // half as wide as it is
    gloss = { rough: 0.36, vary: 0.012 };
  // the frame, wheels and floor
  b.add(rbox(1.3, 0.2, 5.0, 0.06, 2), DARK, { m: M(0, 0.2, 0), rough: 0.7 });
  for (const z of [-1.75, 1.6])
    for (const s of [-1, 1])
      for (const d of [-0.27, 0.27]) {
        const at = M(s * 0.62, 0.17, z + d, 0, 0, Math.PI / 2);
        b.add(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 18), '#6f6a78', { m: at, rough: 0.5 });
        b.add(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 12), GOLD, { m: at, rough: 0.4 });
      }
  b.add(rbox(1.36, 0.08, 4.9, 0.02, 2), ['#b9764a', '#d39a68'], { m: M(0, floor - 0.04, -0.1), ...wood });
  // the sides: a red skirt, a cream band, a golden rail
  for (const s of [-1, 1]) {
    b.add(rbox(0.09, 0.42, 4.5, 0.04, 3), RED, { m: M(s * H, 0.47, -0.15), ...gloss });
    b.add(rbox(0.1, 0.09, 4.5, 0.035, 2), CREAM, { m: M(s * (H + 0.012), 0.55, -0.15), ...gloss });
    b.add(
      tube(
        [
          [s * H, 0.72, -2.4],
          [s * H, 0.72, 0],
          [s * H, 0.72, 2.1],
        ],
        0.035,
        20,
        8,
      ),
      GOLD,
      { rough: 0.35 },
    );
    for (let i = 0; i < 9; i++) {
      const g = new THREE.CylinderGeometry(0.001, 0.085, 0.012, 3).rotateX(Math.PI / 2).rotateZ(Math.PI);
      b.add(g, FLAGS[i % FLAGS.length], {
        m: M(s * (H + 0.06), 0.56, -2.1 + i * 0.49, 0.12 * s, (s * Math.PI) / 2, 0, [1.25, 1.35, 1]),
        rough: 0.9,
        vary: 0,
      });
    }
  }
  // a bench for everybody, with a round back, and a small folding table in front
  for (const q of seats) {
    b.add(rbox(0.6, 0.1, 0.5, 0.045, 3), TEAL, { m: M(q.x, floor + 0.02, q.z), rough: 0.9, fuzz: 0.6 });
    b.add(rbox(0.58, 0.46, 0.08, 0.04, 3), ['#e9c79a', '#fbe3bd'], {
      m: M(q.x, floor + 0.3, q.z - 0.33, -0.16),
      ...wood,
    });
    b.add(rbox(0.5, 0.05, 0.08, 0.02, 2), GOLD, { m: M(q.x, floor + 0.55, q.z - 0.37, -0.16), rough: 0.4 });
  }
  // the nose: round, with a sloping top for the tickets
  b.add(rbox(1.56, 0.66, 0.72, 0.26, 5), RED, { m: M(0, 0.52, 2.32), ...gloss });
  b.add(rbox(1.58, 0.1, 0.74, 0.05, 2), CREAM, { m: M(0, 0.36, 2.32), ...gloss });
  b.add(rbox(1.3, 0.13, 0.16, 0.06, 2), '#8c3f48', { m: M(0, 0.17, 2.66), rough: 0.6 });
  for (const s of [-1, 1]) {
    b.add(ball(0.125, 18, 12), '#fff3bf', { m: M(s * 0.45, 0.58, 2.63, 0, 0, 0, [1, 1, 0.6]), emis: 0.9, vary: 0 });
    b.add(new THREE.TorusGeometry(0.13, 0.026, 8, 22), GOLD, { m: M(s * 0.45, 0.58, 2.66), rough: 0.35 });
    b.add(ball(0.075, 12, 8), '#ffb0b8', { m: M(s * 0.61, 0.42, 2.61, 0, 0, 0, [1.2, 0.8, 0.5]), vary: 0 });
  }
  b.add(
    tube(
      [
        [-0.17, 0.49, 2.675],
        [-0.09, 0.43, 2.69],
        [0, 0.41, 2.692],
        [0.09, 0.43, 2.69],
        [0.17, 0.49, 2.675],
      ],
      0.024,
      16,
      6,
    ),
    '#7a2f2c',
  );
  // the cabin at the back: windows all round, lamps, and a roof in red and white
  b.at(M(0, 0, -2.42), b => {
    b.add(rbox(1.52, 1.12, 0.62, 0.1, 3), ['#fbe0ba', CREAM], { m: M(0, 0.88, 0), ...gloss });
    b.add(rbox(1.54, 0.44, 0.64, 0.08, 3), RED, { m: M(0, 0.52, 0), ...gloss });
    b.add(rbox(1.16, 0.4, 0.03, 0.05, 2), ['#7fc4d0', '#c6ecec'], { m: M(0, 1.06, 0.31), rough: 0.18, emis: 0.12 });
    b.add(rbox(0.05, 0.42, 0.05, 0.01, 1), CREAM, { m: M(0, 1.06, 0.32) });
    for (let i = 0; i < 9; i++)
      b.add(rbox(1.7 / 9 + 0.002, 0.13, 0.86, 0.05, 2), i % 2 ? CREAM : RED, {
        m: M(((i + 0.5) / 9 - 0.5) * 1.7, 1.5, 0.04, 0.12),
        ...gloss,
      });
    for (const s of [-1, 1]) {
      b.add(
        tube(
          [
            [s * 0.68, 1.38, 0.36],
            [s * 0.7, 1.3, 0.42],
            [s * 0.7, 1.22, 0.42],
          ],
          0.014,
          8,
          5,
        ),
        GOLD,
      );
      b.add(ball(0.075, 12, 10), '#ffe2a0', { m: M(s * 0.7, 1.16, 0.42), emis: 1.1, vary: 0 });
    }
  });
  // a brass bell beside the last bench
  b.add(
    tube(
      [
        [-0.62, 0.7, 2.0],
        [-0.62, 1.12, 2.0],
        [-0.5, 1.2, 2.0],
        [-0.42, 1.14, 2.0],
      ],
      0.022,
      16,
      7,
    ),
    GOLD,
    {
      rough: 0.35,
    },
  );
  b.add(
    lathe(
      [
        [0.02, 0.1],
        [0.06, 0.09],
        [0.075, 0.02],
        [0.11, -0.05],
        [0.1, -0.055],
      ],
      18,
    ),
    '#ffc94f',
    { m: M(-0.42, 1.04, 2.0), rough: 0.25 },
  );
  return b.build();
}
/** One paper ticket, lying flat with its long side along x: a punched stub and a paw. */
export function ticket() {
  const b = new Builder();
  b.add(rbox(0.46, 0.025, 0.31, 0.012, 2), ['#ffd76a', '#ffe59a'], { rough: 0.95, vary: 0.01, emis: 0.12 });
  b.add(rbox(0.41, 0.03, 0.26, 0.012, 2), '#fff6d8', { rough: 0.95, vary: 0, emis: 0.1 });
  for (let i = 0; i < 5; i++)
    b.add(new THREE.CylinderGeometry(0.011, 0.011, 0.036, 6), '#d98a3a', { m: M(0.12, 0, -0.1 + i * 0.05), vary: 0 });
  paw(b, '#e8604f', M(-0.045, 0.012, 0, 0, 0, 0, [0.24, 1, 0.24]));
  return b.build();
}
/** Something nice to have on a tour: a croissant, a ring with icing, a map, a cup, a little cake. Each about .3 across. */
export const treats = [
  b => {
    for (let i = 0; i < 7; i++) {
      const a = -1.15 + (i / 6) * 2.3,
        r = 0.062 * (1 - 0.55 * Math.abs(i - 3) * 0.3);
      b.add(ball(r, 10, 8), i % 2 ? '#d98f3e' : '#eab063', {
        m: M(Math.sin(a) * 0.125, 0.05, Math.cos(a) * 0.1 - 0.05, 0, a, 0, [0.75, 0.9, 1.25]),
        rough: 0.55,
      });
    }
  },
  b => {
    b.add(new THREE.TorusGeometry(0.085, 0.048, 10, 20).rotateX(Math.PI / 2), '#e0a45c', { m: M(0, 0.045, 0) });
    b.add(new THREE.TorusGeometry(0.085, 0.043, 10, 20).rotateX(Math.PI / 2), '#ff9dbb', {
      m: M(0, 0.062, 0),
      rough: 0.35,
    });
    for (let i = 0; i < 9; i++)
      b.add(rbox(0.012, 0.012, 0.03, 0.004, 1), FLAGS[(i * 2) % 5], {
        m: M(Math.cos(i * 0.7) * 0.085, 0.107, Math.sin(i * 0.7) * 0.085, 0, i * 2.1),
        vary: 0,
      });
  },
  b => {
    for (let i = 0; i < 4; i++)
      b.add(rbox(0.095, 0.008, 0.25, 0.003, 1), i % 2 ? '#d9efe0' : '#f4f6dc', {
        m: M((i - 1.5) * 0.09, 0.05, 0, 0.5, 0, i % 2 ? 0.3 : -0.3),
        rough: 1,
        vary: 0,
      });
    b.add(
      tube(
        [
          [-0.14, 0.1, -0.06],
          [-0.05, 0.06, 0.02],
          [0.05, 0.09, -0.04],
          [0.13, 0.05, 0.05],
        ],
        0.009,
        14,
        5,
      ),
      '#e8604f',
    );
  },
  b => {
    const cup = [
      [0.045, 0],
      [0.06, 0.01],
      [0.075, 0.11],
      [0.066, 0.11],
      [0.05, 0.03],
    ];
    b.add(lathe(cup, 18), '#fff6e8', { rough: 0.3 });
    b.add(new THREE.CylinderGeometry(0.066, 0.066, 0.012, 16), '#8a5232', { m: M(0, 0.095, 0), vary: 0 });
    b.add(new THREE.TorusGeometry(0.032, 0.01, 6, 14), '#fff6e8', { m: M(0.09, 0.06, 0) });
    b.add(new THREE.CylinderGeometry(0.1, 0.085, 0.014, 18), '#8fd6cd', { m: M(0, 0.0, 0) });
  },
  b => {
    b.add(new THREE.CylinderGeometry(0.075, 0.055, 0.075, 14), '#4fb3b0', { m: M(0, 0.037, 0) });
    b.add(ball(0.078, 14, 10), '#fff1f3', { m: M(0, 0.085, 0, 0, 0, 0, [1, 0.72, 1]) });
    b.add(ball(0.048, 12, 8), '#fff8f8', { m: M(0, 0.135, 0, 0, 0, 0, [1, 0.8, 1]) });
    b.add(ball(0.024, 10, 8), '#e8453f', { m: M(0, 0.18, 0), rough: 0.25 });
  },
].map(f => () => {
  const b = new Builder();
  f(b);
  return b.build();
});
/** The stand the postcards hang on: a slanting board with a frame, on two trestles. Its board is w wide and h long, tilted by a. */
export function rack(w, h, a, low, back) {
  const b = new Builder(),
    mid = low + (Math.sin(a) * h) / 2;
  b.at(M(0, mid, 0, -(Math.PI / 2 - a)), b => {
    // in here y runs up the board and z out of it
    b.add(rbox(w + 0.12, h + 0.12, 0.07, 0.02, 2), ['#8a5a3c', '#a8714a'], { m: M(0, 0, -0.05), ...wood });
    for (const s of [-1, 1]) {
      b.add(rbox(0.14, h + 0.36, 0.17, 0.05, 3), ['#a9683f', '#d1935f'], {
        m: M(s * (w / 2 + 0.07), 0, 0),
        ...wood,
      });
      b.add(rbox(w + 0.36, 0.14, 0.17, 0.05, 3), ['#a9683f', '#d1935f'], {
        m: M(0, s * (h / 2 + 0.07), 0.01),
        ...wood,
      });
      b.add(ball(0.095, 14, 10), GOLD, { m: M(s * (w / 2 + 0.07), h / 2 + 0.2, 0.02), rough: 0.35 });
    }
    // a string of little flags along the top
    for (let i = 0; i < 13; i++) {
      const x = ((i + 0.5) / 13 - 0.5) * w;
      b.add(
        new THREE.CylinderGeometry(0.001, 0.1, 0.012, 3).rotateX(Math.PI / 2).rotateZ(Math.PI),
        FLAGS[i % FLAGS.length],
        { m: M(x, h / 2 + 0.03 - 0.03 * Math.cos((x / w) * TAU * 2), 0.11), vary: 0, rough: 0.9 },
      );
    }
  });
  const front = (Math.cos(a) * h) / 2;
  for (const s of [-1, 1]) {
    b.add(rbox(0.11, low + 0.16, 0.11, 0.03, 2), ['#8a5a3c', '#b57a50'], {
      m: M(s * (w / 2 - 0.05), low / 2, front - 0.06),
      ...wood,
    });
    b.add(rbox(0.11, back + 0.05, 0.11, 0.03, 2), ['#8a5a3c', '#b57a50'], {
      m: M(s * (w / 2 - 0.05), back / 2, -front + 0.05),
      ...wood,
    });
    b.add(rbox(0.07, 0.08, front * 2, 0.02, 1), '#9c6640', { m: M(s * (w / 2 - 0.05), 0.24, 0), ...wood });
    // a pot of flowers at each foot
    b.at(M(s * (w / 2 + 0.02), 0, front + 0.14), b => {
      b.add(new THREE.CylinderGeometry(0.13, 0.1, 0.18, 14), ['#c4573f', '#e8795c'], { m: M(0, 0.09, 0) });
      for (let i = 0; i < 8; i++) {
        const t = i * 2.4,
          r = 0.03 + 0.085 * Math.sqrt(i / 8);
        b.add(ball(0.05, 8, 6), i % 3 ? ['#ff9dbb', '#ffd36b'][i % 2] : '#7fb86a', {
          m: M(Math.cos(t) * r, 0.21 + 0.03 * (i % 2), Math.sin(t) * r),
          vary: 0.03,
        });
      }
    });
  }
  return b.build();
}
/** The sign over the track that shows who comes next: two posts close to the track and a board, w by h, with its middle at y. */
export function gantry(w, h, y, tilt) {
  const b = new Builder(),
    apart = 0.95;
  for (const s of [-1, 1])
    b.add(new THREE.CylinderGeometry(0.045, 0.06, y - 0.06, 12), ['#2f5d6b', '#3f7a88'], {
      m: M(s * apart, y / 2 - 0.03, 0),
      rough: 0.5,
    });
  b.at(M(0, y, 0.05, -tilt), b => {
    b.add(rbox(w + 0.14, h + 0.14, 0.07, 0.03, 3), ['#2f5d6b', '#3f7a88'], { rough: 0.5 });
    for (const s of [-1, 1])
      b.add(ball(0.085, 14, 10), GOLD, { m: M(s * (w / 2 + 0.05), h / 2 + 0.1, 0), rough: 0.35 });
  });
  return b.build();
}
/** A frame round one window of a card, w by h, lying in x and y. White: it is coloured one by one. */
export function frame(w, h) {
  const s = new THREE.Shape(),
    box = (q, w, h, r) => {
      const x = -w / 2,
        y = -h / 2;
      q.moveTo(x + r, y);
      q.lineTo(x + w - r, y);
      q.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
      q.lineTo(x + w, y + h - r);
      q.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
      q.lineTo(x + r, y + h);
      q.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
      q.lineTo(x, y + r);
      q.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
    };
  box(s, w + 0.1, h + 0.1, 0.1);
  const hole = new THREE.Path();
  box(hole, w, h, 0.06);
  s.holes.push(hole);
  return new THREE.ShapeGeometry(s, 6);
}
