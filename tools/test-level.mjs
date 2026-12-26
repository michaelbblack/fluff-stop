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
LEVELS.lab = { ...LEVELS.maple, plan: 'lab', tricks: ['doze', 'shy', 'flit', 'wilt'], fresh: [] };
LEVELS.labDry = { ...LEVELS.rooftop, plan: 'lab', tricks: ['dryer', 'poof'], fresh: [] };
