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
export { guestById } from './sim/events.js';
export { REST, cap, followersOf, needOf, admit, pose } from './sim/guests.js';
export { asks, canPour, noPlace, poolAccepts, resolveA, resolveX } from './sim/actions.js';
// A day off has rules of its own (see games/); everything else asks for a day in the same way.
import { GAMES, gameHere } from './games/index.js';
import { createSim as spaDay } from './sim/state.js';
import * as spa from './sim/tick.js';
export const createSim = (o = {}) => gameHere()?.create(o) ?? spaDay(o);
export const step = (S, inputs) => (S.kind ? GAMES[S.kind] : spa).step(S, inputs);
/** How busy it feels, 0 to 1, for the music. */
export const bustle = S => (S.kind ? GAMES[S.kind].energy(S) : spa.bustle(S));
/** How far things have slipped, 0 to 1. Nothing slips on a day off. */
export const neglect = S => (S.kind ? 0 : spa.neglect(S));
