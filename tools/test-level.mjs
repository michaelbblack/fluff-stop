// A garden that is only for tests: Maple's ground with every old rule that the seven gardens no longer use, so the code for them
// stays right until somebody wants it again. Importing this adds it; setLevel('lab') goes there.
import { LEVELS } from '../src/level.js';
import { PLANS } from '../src/plans/index.js';
PLANS.lab = {
  glow: true,
  pay: { base: 100, heart: 20, crown: 40, group: [0, 0, 30, 60] },
  bonus: (S, g) => ({ perfect: g.perfect ? 40 : 0 }),
  missed(S) {
    const lost = (k, full) => S.served.reduce((a, g) => a + full - g.parts[k], 0);
    return [
      [lost('perfect', 40), 'pool glow'],
      [lost('group', 60), 'photos of three'],
    ];
  },
};
const old = {
  // Maple's herbs and stoves from before the fair moved in
  ...LEVELS.maple,
  plan: 'lab',
  fresh: [],
  walls: LEVELS.maple.walls.slice(0, 1),
  herbs: [
    { type: 'mint', x: 5.7, z: -4.5 },
    { type: 'yuzu', x: 7.05, z: -4.5 },
    { type: 'lavender', x: 8.4, z: -4.5 },
  ],
  mortars: [
    { x: 6.2, z: -1.9 },
    { x: 7.8, z: -1.9 },
  ],
};
LEVELS.lab = { ...old, tricks: ['doze', 'shy', 'flit', 'wilt'] };
LEVELS.labKettle = { ...old, tricks: ['kettle'] };
LEVELS.labDry = { ...LEVELS.rooftop, plan: 'lab', tricks: ['dryer', 'poof'], fresh: [] };
