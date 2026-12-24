// The enamel kettles: one on each stove, and the same one in your paws when you carry it off.
import { SCENT } from './level.js';
import { Builder, CELL, M, ball, lathe, tube } from './props-kit.js';
const WOOD = ['#8a5230', '#c98a55'],
  IRON = ['#4b3f4e', '#6d6072'],
  BRASS = ['#c98a2e', '#ffd982'];
export const POTS = [
  ['#3f8f9a', '#7fd0d2'],
  ['#d86a7e', '#ff9fae'],
];
function pot(b, c) {
  // round enamel kettle, spout to the right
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
}
export const kettleGeo = c => {
  const b = new Builder();
  pot(b, c);
  return b.build();
};
function lid(b, c) {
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
}
export const lidGeo = c => {
  const b = new Builder();
  lid(b, c);
  return b.build();
};
/** Carried: lid off and brim-full of colour when there is fizz in it, lid on when it is empty. */
export function carriedPot(b, item) {
  const c = POTS[item.pot % 2],
    s = SCENT[item.type];
  b.at(M(0, 0, 0, 0, -0.5, 0, 0.82), b => {
    pot(b, c);
    if (!s) {
      b.at(M(0, 0.305, 0), b => lid(b, c));
      return;
    }
    b.add(ball(0.155, 20, 12), [s.deep, s.color], {
      m: M(0, 0.3, 0, 0, 0, 0, [1, 0.62, 1]),
      cell: CELL.fizz,
      emis: 0.3,
    });
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4;
      b.add(ball(0.03 + 0.012 * (k % 3), 8, 6), k % 2 ? '#ffffff' : s.color, {
        m: M(Math.cos(a) * 0.1, 0.38 + 0.015 * (k % 2), Math.sin(a) * 0.1),
        emis: 0.3,
      });
    }
  });
}
