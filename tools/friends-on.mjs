// Any browser-free test with friends about in every garden: node --import ./tools/friends-on.mjs tools/helper.mjs all 8
import { LEVEL, onLevel } from '../src/level.js';
import { OUTINGS } from '../src/sim/friends.js';
onLevel(() => {
  if (OUTINGS[LEVEL.id]) LEVEL.friends ??= OUTINGS[LEVEL.id];
});
