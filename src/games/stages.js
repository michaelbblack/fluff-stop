// The look of each day off. One stage at a time, built with the garden and cleared away with it.
import { setCrowd } from '../chars.js';
import { LEVEL } from '../level.js';
import * as nap from './nap/stage.js';
import * as ribbon from './ribbon/stage.js';
import * as snowday from './snowday/stage.js';
/** Each has createStage(scene, { quality, ctx }), giving update(dt, S), handle(e, S) and dispose(). */
const STAGES = { snowday, nap, ribbon };
export function createStage(scene, o) {
  const s = STAGES[LEVEL.game];
  // up to two dozen friends at once, all seen from high up: their fur is only a few pixels deep
  setCrowd(s ? 0.8 : 1);
  return s?.createStage(scene, o) ?? null;
}
