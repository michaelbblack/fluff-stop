// What a plan puts in the world: built with the garden, cleared away with it. See games/stages.js for the days off.
import { LEVEL } from '../level.js';
import * as fullhouse from './fullhouse/stage.js';
import * as garland from './garland/stage.js';
import * as glowbelt from './glowbelt/stage.js';
import * as postcards from './postcards/stage.js';
import * as rings from './rings/stage.js';
import * as steam from './steam/stage.js';
import * as sunlight from './sunlight/stage.js';
import * as tide from './tide/stage.js';
import * as trail from './trail/stage.js';
const STAGES = { fullhouse, garland, glowbelt, postcards, rings, steam, sunlight, tide, trail };
/** Gives update(dt, S, o), dispose() and, if it wants the events, handle(e, S): true keeps the usual sound and sparkle away. */
export const createPlanStage = (scene, o) => STAGES[LEVEL.plan]?.createStage?.(scene, o) ?? null;
