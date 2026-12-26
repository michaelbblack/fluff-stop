// The rules every garden had before each got a plan of its own. A garden whose plan.js still says
//   export { old as default } from '../old.js';
// is waiting for its builder. When the last one is done, delete this file.
export const old = {
  old: true,
  glow: true, // leaving the pool while the guest still glows pays
  pay: { base: 100, heart: 20, crown: 40, group: [0, 0, 30, 60] },
  bonus: (S, g) => ({ perfect: g.perfect ? 40 : 0, fly: g.fly ? 30 : 0 }),
  labels: { perfect: 'Left the pool glowing', fly: 'Firefly baths', group: 'Group photos' },
  missed(S) {
    const sum = k => S.served.reduce((a, g) => a + g.parts[k], 0),
      n = S.served.length;
    return [
      [n * 40 - sum('perfect'), 'pool glow'],
      [n * 60 - sum('group'), 'photos of three'],
    ];
  },
};
