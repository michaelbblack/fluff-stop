// The days off: gardens where there is no spa, and something else to do together. LEVEL.game says which one is on.
import { LEVEL } from '../level.js';
import * as nap from './nap/rules.js';
import * as ribbon from './ribbon/rules.js';
import * as snowday from './snowday/rules.js';
/** Each has create, step, energy, createBot, lesson, hint and tally. */
export const GAMES = { snowday, nap, ribbon };
export const gameHere = () => GAMES[LEVEL.game];
