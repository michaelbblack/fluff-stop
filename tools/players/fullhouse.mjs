import { full, shutter } from './common.mjs';
export default {
  // in another garden: nobody presses the camera before the arch is full
  plan: () => ({ job: (S, p, i, v, j) => (shutter(j) && !full(S) && S.time < 232 ? null : v) }),
  // at home: three will do
  half: () => ({
    job: (S, p, i, v, j) => (shutter(j) && S.photo.spots.filter(x => x !== null).length < 3 && S.time < 232 ? null : v),
  }),
};
