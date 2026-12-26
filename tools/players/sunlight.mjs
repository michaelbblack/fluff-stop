// Sunset Rooftop's plan: a rule about when to press.
import { shutter } from './common.mjs';
const LIGHT = [
    [70, 90],
    [140, 160],
    [215, 240],
  ],
  next = S => LIGHT.find(w => S.time <= w[1])[0];
export default {
  // pictures only in the three spells of light
  plan: () => ({ trio: 1, job: (S, p, i, v, j) => (!shutter(j) ? v : S.time >= next(S) - 2.5 ? v + 20 : null) }),
  // at home: pictures whenever, but not just before the light
  half: () => ({
    trio: 1,
    job: (S, p, i, v, j) => (shutter(j) && S.time < next(S) - 2.5 && S.time > next(S) - 20 ? null : v),
  }),
};
