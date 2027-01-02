// Willow Springs: a full house. Four friends fit under the arch, and a picture with all four pays far more than any other.
// The worked example for README.md, so it stays short.
import { LEVEL as L } from '../../level.js';
import { guestById } from '../../sim/events.js';

const LAST_CALL = 8, // seconds before closing when any picture is a good one
  COUNT = ['Nobody', 'One', 'Two', 'Three', 'Four'];
const places = () => L.photo.spots.length;
/** Guests standing under the arch, ready for the picture. */
export const posing = S => S.photo.spots.filter(id => guestById(S, id)?.state === 'spot').length;
const short = S => posing(S) < places() && S.dayLength - S.time > LAST_CALL;

export default {
  hook: 'Four friends fit under the arch. A full picture pays far more.',
  words: 'Two of yours, two of mine, and nobody presses the camera until all four are there.',
  /** When to press the camera, for the plan page: this is where the gardens differ most. */
  when: 'Wait for four. Only this garden pays more for a full picture',
  trick: {
    icon: 'fullhouse',
    name: 'Full house',
    text: 'Four friends fit under the arch. A picture of all four pays far more than any other.',
  },
  pay: { base: 40, heart: 20, crown: 20, group: [0, 0, 10, 30, 200] },
  labels: { group: 'Together in the picture' },
  visit: [
    ['two', 'Invite a guest'],
    ['yuzu', 'Grind a herb, scent the pool'],
    ['towel', 'Towel dry on a mat'],
    ['peony', 'Weave a crown'],
    ['camera', 'Wait for four, then the photo'],
  ],
  tips: {
    photo: {
      usual: 40,
      text: 'dry, waiting for a crown or for friends',
      tip: 'Start four together: the slow ones first, a bunny last.',
    },
  },
  /** A line of its own on the results page. */
  results(S) {
    const n = S.photos.filter(p => p.full).length;
    return S.photos.length ? [['Full pictures', `${n} of ${S.photos.length}`]] : [];
  },
  /** What the day could still have paid, for the line about the next star. */
  missed(S) {
    const full = this.pay.group.at(-1),
      lost = S.served.reduce((a, g) => a + full - g.parts.group, 0);
    return lost ? [[lost, 'pictures with an empty place']] : [];
  },
  /** The first line of advice when empty places were the dearest thing missed today. */
  next(S, { gap, star, fmt }) {
    const { base, heart, group } = this.pay,
      each = base + 3 * heart,
      most = places(),
      near = S.photos.some(p => p.n === most - 1);
    return (
      (near
        ? `One more friend in a picture of three would have added about ${fmt(each + group[most] + (most - 1) * (group[most] - group[most - 1]))}.`
        : `Four friends in one picture pay about ${fmt(most * (each + group[most]))}.`) +
      ` ${star[0].toUpperCase()}${star.slice(1)} was ${gap} away.`
    );
  },
  /** Nothing to praise about the pace when most pictures were taken too soon. */
  praise: S => (S.photos.filter(p => p.full).length * 2 < S.photos.length ? null : ''),
  early: (S, p, t) =>
    t.act === 'shutter' && short(S) ? `${COUNT[posing(S)]} of ${COUNT[places()].toLowerCase()}. Take it now?` : null,
  /** Nobody who works for you presses the camera while a place is empty. Whoever is nearest to finished comes first. */
  job(S, p, i, v, j) {
    const act = j.acts?.[0];
    if (act === 'shutter') return short(S) ? null : v + 20;
    if (act === 'spot') return v + 12;
    return v;
  },
  /** What the picture is called when it is taken, and what it says underneath. */
  cheer: e => [
    ['', 'Lovely!', 'Two together', 'Three together', 'A full house!'][e.n] + ` +${e.total}`,
    e.bonus ? 'Both of you in it!' : '',
  ],
  album: photo => (photo.full ? 'fullhouse' : null),
  why(S) {
    const gap = places() - posing(S);
    return gap === 1 ? 'One place left. Who can be the fourth?' : `${gap} places left under the arch`;
  },
  /** Friends under the arch look at the empty place, as if to say: who is still missing? */
  look(S, g) {
    if (g.state !== 'spot' || S.photo.t !== null) return null;
    const free = L.photo.spots.filter((_, i) => S.photo.spots[i] === null);
    return free.sort((a, b) => Math.abs(a.x - g.x) - Math.abs(b.x - g.x))[0] || null;
  },
};
