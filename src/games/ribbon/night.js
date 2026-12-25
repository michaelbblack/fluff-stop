// The garden at night: where the posts, rugs and spools stand, and which colours come when.
import { dice } from '../common.js';
// Posts and spools were moved about by a search until a walk from either spool to any post seldom catches one on the way.
export const POSTS = [
  [-6.7, -3.6],
  [-4.3, -3.1],
  [-7.5, 0.5],
  [-5.1, -0.2],
  [-5.2, 3.1],
  [-1.5, -2.6],
  [-2.4, 3],
  [1.4, -3],
  [0.4, 3.4],
  [4.8, -2.9],
  [2.9, 3.4],
  [7.2, -2.3],
  [7.6, 0.7],
  [6.6, 3],
].map(([x, z]) => ({ x, z }));
// The third number moves the two who sit there a little to one side, so that no post hides a face.
export const RUGS = [
  [-6, -1.3, -0.24],
  [-4.7, 1.8, 0.16],
  [-1.3, 0.2],
  [3.4, -3.6],
  [5.6, 0.2],
  [1.5, 0.6],
].map(([x, z, lean = 0]) => ({ x, z, lean }));
export const STANDS = [
  { x: -3.4, z: 0.4 },
  { x: 3.6, z: 1 },
];
const MIDDLE = [2, 5]; // the rugs with the most open lines over them: these pairs always want the first two colors
export const BELL = { x: -0.85, z: -4.4 };
const R = 'red',
  G = 'gold',
  B = 'blue';
// Ribbons come from the two spools in turn: the first, third, fifth and seventh in the west, the others in the east.
const REGULAR = {
  colors: [R, G, R, B, G, B, R, G],
  // blankets, by rug. The first three pairs are there from the start, the last ones come late in the night
  blankets: [
    [R, B],
    [R, G],
    [R, G],
    [G, B],
    [G, B],
    [R, G],
  ],
  come: [4, 0, 0, 6, 2, 0],
};
// The last spools take their time, so that there is always something new ahead: not before so many seconds, by ribbon.
export const OUT = [0, 0, 0, 0, 0, 40, 60, 75];
const CAST = [
  ['bunny', 0, 'Mochi', 'bunny', 2, 'Biscuit'],
  ['duck', 0, 'Waffles', 'duck', 1, 'Pickle'],
  ['sheep', 0, 'Nimbus', 'sheep', 2, 'Fog'],
  ['capybara', 0, 'Gus', 'duck', 2, 'Noodle'],
  ['panda', 0, 'Maple', 'panda', 1, 'Rusty'],
  ['capybara', 1, 'Olive', 'bunny', 1, 'Pip'],
];
/** seed 0 is the regular night; any other deals new spools, blankets and guests. */
export function nightOf(seed) {
  if (!seed) return { ...REGULAR, out: OUT, cast: CAST };
  const r = dice(seed),
    mix = a => {
      const b = a.slice();
      for (let i = b.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [b[i], b[j]] = [b[j], b[i]];
      }
      return b;
    },
    [a, b, c] = mix([R, G, B]);
  // two different colours to begin with, and nothing but those two among the first three
  const third = r() < 0.5,
    colors = [...mix([a, b]), third ? a : b, ...mix([third ? b : a, a, b, c, c])],
    blankets = mix([
      [a, c],
      [a, c],
      [b, c],
      [b, c],
    ]);
  for (const k of MIDDLE) blankets.splice(k, 0, [a, b]);
  // the pairs who are there first can all be served by the first colours, as far as there are any
  const order = blankets
      .map((q, k) => [q.includes(c) ? 1 : 0, k])
      .sort((x, y) => x[0] - y[0] || x[1] - y[1])
      .map(q => q[1]),
    come = [];
  order.forEach((k, n) => (come[k] = Math.max(0, n - 2) * 2));
  return { colors, blankets, come, out: OUT, cast: mix(CAST) };
}
