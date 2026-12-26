import { poolOf, readyIn } from './common.mjs';
const stay = (secs, some) => () => ({
  trio: 1,
  job(S, p, i, v, j) {
    const k = poolOf(j);
    if (k < 0 || S.time >= 218) return v;
    const up = readyIn(S, k);
    return up.length && up[some ? 'some' : 'every'](g => S.time - g.log.ready < secs) ? null : v;
  },
});
export default {
  // in another garden: leave them in for as long as five rings would take
  plan: stay(30),
  // at home: three rings will do
  half: stay(15, true),
};
