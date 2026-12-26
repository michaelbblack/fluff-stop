import { shutter } from './common.mjs';
export default {
  // in another garden: get everything ready first, and open late
  plan: () => ({ trio: 1, job: (S, p, i, v, j) => (shutter(j) && !S.photos.length && S.time < 75 ? null : v) }),
  half: () => ({ trio: 1 }),
};
