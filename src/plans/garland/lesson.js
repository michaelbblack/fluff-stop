// Maple Hollow, one small go at it: two garlands are up already. Weave the third, hang it, and open the fair together.
import { FLOWER, LEVEL as L } from '../../level.js';
import { RULES, pose } from '../../sim.js';
import { ROW, WORTH, legs } from './plan.js';

const FRIENDS = [
  ['duck', 0, 'Waffles', null, null],
  ['panda', 0, 'Maple', null, null],
];
export default {
  garland({ S, C, m, seen, st, wait, holder, hands, near }) {
    const G = S.garland,
      A = L.photo.arch,
      here = { x: A.x, z: A.z + 1.15 };
    if (!m.set) {
      m.set = true;
      FRIENDS.forEach((q, i) => pose(S, i, q));
      G.hung[0] = 'poppy';
      G.hung[2] = 'poppy';
      G.n = 2;
    }
    const helper = !C.duo && S.players[1 - C.people[0]];
    if (seen.photo) return null;
    if (S.photo.t !== null) return wait('smile', `Smile! The camera counts to ${RULES.photo}.`);
    if (G.open) {
      if (S.photo.spots.every(q => q === null)) return null;
      return st(
        'snap',
        'shutter',
        'a',
        L.photo.camera,
        `The cover is off the camera. With one full row every guest is worth ${WORTH[1]} more, with three rows ${WORTH[3]} more. Take their picture {a}.`,
      );
    }
    if (G.n >= ROW) {
      if (helper) {
        // the helper is there already, with a paw up
        if (Math.hypot(helper.x - here.x, helper.z - here.z) > 1.2)
          Object.assign(helper, { x: here.x + 0.7, z: here.z });
        helper.raise = 1;
      }
      return st(
        'open',
        'paw',
        'y',
        helper ? { x: here.x - 0.3, z: here.z } : here,
        `A full row, and its lantern lights up! ${helper ? 'Walk up to your helper at the arch and press {y}' : 'Now stand together at the arch and both press {y}'}. A high paw opens the fair.`,
      );
    }
    const woven = q => q.kind === 'crown',
      picked = q => q.kind === 'flower';
    if (holder(woven))
      return st('hang', 'hang', 'a', near(legs()), 'Hang it on the arch {a}. Either leg will do. Three garlands make a row.'); // prettier-ignore
    const done = S.benches.findIndex(q => q.done),
      busy = S.benches.findIndex(q => q.item && !q.done);
    if (done >= 0) return hands(woven) || st('take', 'takeBench', 'a', L.benches[done], 'A garland! Pick it up {a}.');
    if (busy >= 0)
      return (
        hands(() => false) ||
        st('weave', 'work', 'a', L.benches[busy], 'Hold {a} until it is woven. It takes a moment.')
      );
    // put down somewhere on the way
    const t = S.tables.findIndex(q => q && (woven(q) || picked(q))),
      f = S.floor.find(q => woven(q.item) || picked(q.item));
    if (holder(picked))
      return st('bench', 'putBench', 'a', near(L.benches), 'Bring the flower to a bench {a} and weave it there.');
    if (S.tosses.length) return wait('fly', 'There it goes…');
    const free = hands(() => false);
    if (free) return free;
    if (t >= 0) return st('lift', 'takeTable', 'a', L.tables[t], 'Pick it up again {a}.');
    if (f) return st('lift', 'takeFloor', 'a', f, 'Pick it up again {a}.');
    return st(
      'pick',
      'takeFlower',
      'a',
      near(L.flowers),
      `The arch needs one more garland for this row. Pick any flower you like {a}: ${Object.keys(FLOWER).join(', ')}, they all count the same.`,
    );
  },
};
