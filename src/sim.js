// The rules of the game: pure and deterministic. No three.js, no Date, no Math.random, so the same presses always give the same day.
// The rest of the game and the tests import from here. The parts are in src/sim/.
export {
  DT,
  SPECIES,
  RULES,
  ROLES,
  PACE,
  roomFor,
  TRAITS,
  GIFT,
  REGULARS,
  dropIns,
  regulars,
  shyAt,
} from './sim/rules.js';
export { streamAt, onIce, inStream, clearLine, findPath, around, steer } from './sim/paths.js';
export { knack, rate } from './sim/gifts.js';
export { createSim } from './sim/state.js';
export { guestById } from './sim/events.js';
export { REST, cap, followersOf, needOf, admit } from './sim/guests.js';
export { canPour, poolAccepts, resolveA, resolveX } from './sim/actions.js';
export { bustle, neglect, step } from './sim/tick.js';
