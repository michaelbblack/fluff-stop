// Willow Springs, one small go at it: three friends are posing, bring the fourth, then take the picture.
import { LEVEL as L } from '../../level.js';
import { RULES, pose } from '../../sim.js';

const FRIENDS = [
  ['duck', 0, 'Waffles', null, null],
  ['sheep', 0, 'Nimbus', null, null],
  ['panda', 0, 'Maple', null, null],
];
export default {
  fullhouse({ S, m, seen, st, wait, lead, near, seat }) {
    if (!m.set) {
      m.set = true;
      FRIENDS.forEach((q, i) => pose(S, i, q));
      const k = 0,
        mat = L.mats[k];
      seat(S.mats, k, { x: mat.x, z: mat.z, state: 'mat', spot: k, soaked: true, fluff: 1, dryP: 1 });
      m.photos = S.photos.length;
    }
    if (S.photos.length > m.photos) {
      if (seen.photo && S.photos.at(-1).full) return null;
      m.set = false; // taken early: set it up once more
      S.guests.forEach(g => g.state !== 'wave' && (g.state = 'leave'));
      S.mats.fill(null);
      return wait('again', 'A sweet picture, with a place to spare. Let’s fill all four.');
    }
    if (S.photo.t !== null) return wait('smile', `Smile! The camera counts to ${RULES.photo}.`);
    const g = S.guests.find(g => g.id === m.g);
    if (g.state === 'spot')
      return st('snap', 'shutter', 'a', L.photo.camera, 'All four are there. Press {a} at the camera, just a tap.');
    if (g.state === 'toSpot') return wait('move', 'On the way…');
    if (g.state === 'mat')
      return st(
        'invite',
        'invite',
        'a',
        g,
        'Three friends are posing and one paw print shines: a place is free. Press {a} beside Mochi to bring them along.',
      );
    return lead(
      'spot',
      'spot',
      near(L.photo.spots.filter((_, i) => S.photo.spots[i] === null)),
      'Lead Mochi under the arch and press {a}. Four in a picture pays far more than three.',
    );
  },
};
