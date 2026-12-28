// The scarf trio, one small go at it, in whichever garden has it: two of three friends are posing, bring the third, take the picture.
import { LEVEL as L } from '../level.js';
import { RULES, pose } from '../sim.js';
import { SIZE } from '../sim/friends.js';

const POSING = [
    ['panda', 0, 'Fern', null, null],
    ['bunny', 0, 'Pip', null, null],
  ],
  LAST = ['capybara', 0, 'Gus', null, null],
  READ = 60 * 5, // time for the last few words
  NEVER = 1e9;
/** What this garden's own plan asks of a picture is settled already, so that there is only one new thing here. */
function anyTime(S) {
  if (S.sunlight) S.sunlight.light = [[0, NEVER]];
  const G = S.garland;
  if (!G || G.open) return;
  G.hung.fill('poppy', 0, 3);
  Object.assign(G, { n: 3, rows: 1, open: true, at: S.time });
}
export default {
  scarves({ S, m, st, wait, near, admit }) {
    if (!m.set) {
      m.set = true;
      m.id = (m.id || 0) + 1;
      m.photos = S.photos.length;
      m.t = 0;
      anyTime(S);
      (S.friends ||= {})[m.id] = { n: SIZE, t: S.time };
      const mat = L.mats[0],
        gus = admit(S, LAST, { x: mat.x, z: mat.z, state: 'mat', spot: 0, soaked: true, fluff: 1, dryP: 1 });
      S.mats[0] = m.g = gus.id;
      for (const g of [...POSING.map((q, i) => pose(S, i, q)), gus]) g.friends = g.log.friends = m.id;
    }
    if (S.photos.length > m.photos) {
      const all = S.photos.at(-1).more.friends;
      if (m.t++ < READ)
        return all
          ? wait('trio', 'The whole scarf trio! The best of the three counts twice.')
          : wait(
              'again',
              'A lovely picture too, and nobody minds. But they wanted one of all three. Let’s try once more.',
            );
      if (all) return null;
      m.set = false;
      S.guests.forEach(g => g.state !== 'wave' && (g.state = 'leave'));
      S.mats.fill(null);
      S.photo.spots.fill(null); // Gus may have been on the way to one
      return wait('again', 'Here they come again…');
    }
    if (S.photo.t !== null) return wait('smile', `Smile! The camera counts to ${RULES.photo}.`);
    // on a real day a place is not kept for ever, but here there is no hurry
    for (const g of S.guests) if (g.state === 'spot' && g.t > 30) g.t = 10;
    const g = S.guests.find(g => g.id === m.g);
    if (g.state === 'spot')
      return st('snap', 'shutter', 'a', L.photo.camera, 'All three are there. Press {a} at the camera, just a tap.');
    if (g.state === 'follow')
      return st(
        'spot',
        'spot',
        'a',
        near(L.photo.spots.filter((_, i) => S.photo.spots[i] === null)) || L.photo.arch,
        'The last place is kept for Gus. Go there and press {a}.',
      );
    if (['mat', 'idle', 'wait'].includes(g.state))
      return st(
        'invite',
        'invite',
        'a',
        g,
        'Three friends in matching scarves came together, and they want one picture. Gus is still missing. Press {a} beside Gus.',
      );
    return wait('move', 'On the way…');
  },
};
