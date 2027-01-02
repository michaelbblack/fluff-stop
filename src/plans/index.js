// What makes each spa garden its own game: one module per garden, and nothing about any of them anywhere else.
// Pure rules, no three.js. A level names its plan (level.js); README.md here says what a plan can hold.
import { LEVEL, LEVELS } from '../level.js';
import { friendly } from '../sim/friends.js';
import fullhouse from './fullhouse/plan.js';
import garland from './garland/plan.js';
import glowbelt from './glowbelt/plan.js';
import postcards from './postcards/plan.js';
import rings from './rings/plan.js';
import steam from './steam/plan.js';
import sunlight from './sunlight/plan.js';
import tide from './tide/plan.js';
import trail from './trail/plan.js';

export const PLANS = { fullhouse, garland, glowbelt, postcards, rings, steam, sunlight, tide, trail };
const NONE = {};
/** The plan of the garden everyone is standing in. Always an object: on a day off it is an empty one. */
export const planHere = () => PLANS[LEVEL.plan] || NONE;
/** What the pair decided before the day began (plans/: choice): what was asked for if it is on offer, or else the first option. */
export const choiceOf = (P, value) =>
  P.choice ? (P.choice.options.find(q => q[0] === value) || P.choice.options[0])[0] : null;
export const planOf = id => PLANS[LEVELS[id]?.plan] || NONE;

const PAY = { base: 40, heart: 20, crown: 20, group: [0] };
/** What a guest photographed with n - 1 others is worth, piece by piece. Every part has a label in partLabels(). */
export function payFor(S, g, n) {
  const P = planHere(),
    T = P.pay || PAY;
  return {
    base: T.base,
    hearts: g.hearts * T.heart,
    crown: g.crown ? T.crown : 0,
    group: T.group[Math.min(n, T.group.length - 1)] || 0,
    ...P.bonus?.(S, g, n),
  };
}
/** What each part of the pay is called on the results page. A plan adds or renames parts in its own labels. */
export const partLabels = (P = planHere()) => ({
  hearts: 'Hearts kept',
  crown: 'Flower crowns',
  group: 'Sharing a picture',
  friends: 'Scarf trio',
  ...P.labels,
});
/** A guest list the way this garden wants it: some gardens have no use for scents or crowns, and in some a few friends come together. */
export const guestBook = book => friendly(planHere().guests?.(book) ?? book);
