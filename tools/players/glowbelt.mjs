import { fuss, send } from '../../src/plans/glowbelt/plan.js';
import { act } from './common.mjs';
const KITCHEN = new Set(
  'takeHerb putMortar work takeMortar pour takeFlower putBench takeBench crown takeLog stoke putBack takeTable putTable DROP takeFloor'.split(
    ' ',
  ),
);
export default {
  // in another garden: the second player makes things, the first looks after the guests, and neither helps the other
  plan: () => ({ trio: 1, job: (S, p, i, v, j) => (!act(j) || KITCHEN.has(act(j)) === (i === 1) ? v : null) }),
  // at home: always the belt, but nobody keeps to a side
  half: () => ({ trio: 1, jobs: (S, p, i, add, J) => send(S, p, add, J, 130) }),
  // anybody at all: the belt when it is handy, and a cuddle in a spare moment
  ordinary: () => ({
    jobs(S, p, i, add, J) {
      send(S, p, add, J, 80);
      fuss(S, p, add, J, 20);
    },
  }),
};
