import { act } from './common.mjs';
const KITCHEN = new Set(
  'takeHerb putMortar work takeMortar pour takeFlower putBench takeBench crown takeLog stoke putBack takeTable putTable DROP takeFloor'.split(
    ' ',
  ),
);
export default {
  // the second player makes things, the first looks after the guests, and neither helps the other
  plan: () => ({ trio: 1, job: (S, p, i, v, j) => (!act(j) || KITCHEN.has(act(j)) === (i === 1) ? v : null) }),
  half: () => ({ trio: 1 }),
};
