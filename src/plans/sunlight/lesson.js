// Sunset Rooftop, one small go at it: two friends are posing in the shade, bring the third, wait for the sun, take the picture.
import { LEVEL as L } from '../../level.js';
import { RULES, pose } from '../../sim.js';
import { goldNow, lit } from './plan.js';

const FRIENDS = [
    ['duck', 0, 'Waffles', null, null],
    ['sheep', 0, 'Nimbus', null, null],
  ],
  NEVER = 1e8,
  SOON = 12; // seconds: long enough to look up and see it cross the roof
export default {
  sunlight({ S, m, seen, st, wait, lead, near, seat }) {
    if (!m.set) {
      m.set = true;
      FRIENDS.forEach((q, i) => pose(S, i, q));
      const mat = L.mats[0];
      seat(S.mats, 0, { x: mat.x, z: mat.z, state: 'mat', spot: 0, soaked: true, fluff: 1, dryP: 1 });
      S.sunlight.light = [[NEVER, 2 * NEVER]];
      m.photos = S.photos.length;
    }
    if (S.photos.length > m.photos) {
      if (seen.photo && S.photos.at(-1).gold) return null;
      m.set = false; // taken in the shade: set it up once more
      S.guests.forEach(g => g.state !== 'wave' && (g.state = 'leave'));
      S.mats.fill(null);
      return wait('again', 'A sweet picture, but in the shade. Let’s wait for the sun this time.');
    }
    if (S.photo.t !== null) return wait('smile', `Smile! The camera counts to ${RULES.photo}.`);
    const g = S.guests.find(g => g.id === m.g);
    if (g.state === 'spot') {
      if (S.sunlight.light[0][0] === NEVER) S.sunlight.light = [[S.time + SOON, 2 * NEVER]];
      return goldNow(S)
        ? st(
            'snap',
            'shutter',
            'a',
            L.photo.camera,
            lit(S)
              ? 'The arch is gold! Press {a} at the camera, just a tap.'
              : 'Here it is. Press {a} at the camera, just a tap.',
          )
        : wait('sun', 'Now nobody presses. See the strip of sun crossing the roof? Wait until it lights the arch.');
    }
    if (g.state === 'toSpot') return wait('move', 'On the way…');
    if (g.state === 'mat')
      return st(
        'invite',
        'invite',
        'a',
        g,
        'Mochi is dry, and stays happy on the dryer for as long as you like. Press {a} to bring them along.',
      );
    return lead(
      'spot',
      'spot',
      near(L.photo.spots.filter((_, i) => S.photo.spots[i] === null)),
      'Lead Mochi under the arch and press {a}. It is in the shade now, but the sun comes by three times a day.',
    );
  },
};
