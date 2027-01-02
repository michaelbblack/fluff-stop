// Sunset Rooftop: three times a day the low sun finds its way between the towers to the arch. Pictures taken then are gold.
import { LEVEL as L } from '../../level.js';
import { ev } from '../../sim/events.js';
import { isFriend, kept } from '../../sim/friends.js';
import { RULES } from '../../sim/numbers.js';

/** When the light is on the arch, in seconds from opening. The same every day, and the last one stays until closing. */
export const LIGHT = [
  [70, 90],
  [140, 160],
  [215, 240],
];
export const COMING = 20, // seconds it takes to cross the roof, so that is how long you can see it coming
  GOING = 3.5, // and to slip off again
  GOLD = 220; // for everybody in a gold picture
const PAY = { base: 20, heart: 20, crown: 20, group: [0] },
  HAPPY = PAY.base + 3 * PAY.heart; // a guest with every heart in the shade
const ENDS = 5, // seconds before it goes that it says so
  HELD = 13, // the helper lets you press first, so it has to stop waiting for one more friend sooner
  LAST_CALL = 8, // seconds before closing when any picture is a good one
  A_WHILE = 0.1, // the closing bell rings a hair late, and still counts
  START = -11.5, // where the strip climbs over the edge of the roof
  DRIFT = 0.45; // and how far it creeps to either side of the arch while it is there
/** A day without closing time (practice) goes round and round, so that the sun always comes back. */
const ROUNDS = 40,
  AGAIN = Array.from({ length: ROUNDS }, (_, i) => LIGHT.map(q => q.map(t => t + i * 240))).flat();
const spells = S => S.sunlight?.light || LIGHT;
/** The light that is on now or comes next, as [from, to], or null when there is no more today. */
export const nextLight = S => spells(S).find(([, to]) => S.time <= to + A_WHILE) || null;
const from = S => nextLight(S)?.[0] ?? Infinity;
/** Is the light on the arch? */
export const lit = S => S.time >= from(S);
/** Would a press now make a gold picture? The press or the flash in the light: either will do, so what you see is what you get. */
export const goldNow = S => S.time + RULES.photo >= from(S);
/** Where the strip of light lies: x at the places under the arch, k how strong it is (0 to 1), u how far through its spell, near how close. */
export function strip(S) {
  const at = L.photo.arch.x,
    q = spells(S).findLast(([a]) => S.time >= a - COMING);
  if (!q) return { x: START, k: 0, on: false, u: 0, near: 0 };
  const [a, b] = q,
    t = S.photo.t !== null && S.sunlight?.pressed ? Math.min(S.time, b) : S.time; // it waits for a flash that is on its way
  if (t < a) {
    const near = 1 - (a - t) / COMING;
    return { x: START + (at - DRIFT - START) * near, k: Math.min(1, near * 8), on: false, u: 0, near };
  }
  const u = (t - a) / (b - a);
  if (t <= b + A_WHILE) return { x: at + DRIFT * (2 * u - 1), k: 1, on: true, u, near: 0 };
  const v = Math.min(1, (t - b) / GOING);
  return { x: at + DRIFT + 7 * v * v, k: 1 - v, on: false, u: 1, near: 0 };
}
/** What the light is doing, in a word. Whenever it changes, everybody hears about it (tick). */
const phase = S => {
  const w = nextLight(S);
  if (!w || S.time < w[0] - COMING) return 'away';
  if (S.time < w[0]) return 'coming';
  return S.time > w[1] - ENDS && w[1] < S.dayLength ? 'ending' : 'here';
};
const dry = g => g.soaked && g.wet === 0,
  places = S => S.photo.spots.filter(id => id === null).length,
  closing = S => S.dayLength - S.time < LAST_CALL;
/** Room under the arch for one more, counting those already being led there. While the camera counts, it is as good as empty. */
const roomFor = S =>
  (S.photo.t !== null ? L.photo.spots.length : places(S)) >
  S.guests.filter(g => g.state === 'follow' && dry(g) && !(g.wantCrown && !g.crown)).length;
/** Somebody dry who could still be brought into the picture before this light goes. */
const joining = S =>
  places(S) > 0 && S.guests.some(g => g.state === 'toSpot' || (dry(g) && ['follow', 'mat', 'idle'].includes(g.state)));

export default {
  hook: 'Three times a day the low sun turns pictures to gold.',
  words: 'No pictures until the light comes. Get six ready, then it’s picture, picture, picture.',
  /** When to press the camera, for the plan page: this is where the gardens differ most. */
  when: 'Wait for the golden light. Then press as soon as one guest is ready',
  trick: {
    icon: 'sunlight',
    name: 'Golden light',
    text: `Three times a day the sun finds the arch: the clock shows when. Everybody in a picture taken then is worth ${HAPPY + GOLD} instead of ${HAPPY}.`,
  },
  pay: PAY,
  labels: { gold: 'Golden light' },
  visit: [
    ['two', 'Invite a guest'],
    ['yuzu', 'Grind a herb, scent the pool'],
    ['dryer', 'Dry on a warm-air mat'],
    ['peony', 'Weave a crown'],
    ['sunlight', 'Wait for the sun, then the photo'],
  ],
  tips: {
    photo: {
      usual: 40,
      text: 'dry, waiting for a crown or the sun',
      tip: 'Start the slow ones a minute before the light, and a bunny half a minute before.',
    },
  },
  /** The day's own clock shows when: a thicker, brighter piece for each spell. */
  dial: S => (S.sunlight?.light === LIGHT ? LIGHT.map(q => q.map(t => t / S.dayLength)) : []),
  results(S) {
    const n = S.photos.filter(p => p.gold).length;
    return S.photos.length ? [['Gold pictures', `${n} of ${S.photos.length}`]] : [];
  },
  /** What the day could still have paid, for the line about the next star. */
  missed(S) {
    const lost = S.served.filter(g => !g.parts.gold).length * GOLD;
    return lost ? [[lost, 'pictures out of the light']] : [];
  },
  next: (S, { gap, star, fmt }) =>
    `Three friends in the light pay about ${fmt(3 * (HAPPY + GOLD))}, out of it about ${3 * HAPPY}. ${star[0].toUpperCase()}${star.slice(1)} was ${gap} away.`,
  /** Nothing to praise about the pace when most pictures were taken in the shade. */
  praise: S => (S.photos.filter(p => p.gold).length * 2 < S.photos.length ? null : ''),
  cheer(e, S) {
    const n = ['', 'Lovely!', 'Two together', 'Three together'][e.n];
    return S.photos[e.index]?.gold
      ? [`Golden! +${e.total}`, e.bonus ? 'Both of you in it!' : n]
      : [`${n} +${e.total}`, e.bonus ? 'Both of you in it!' : ''];
  },
  album: photo => (photo.gold ? 'sunlight' : null),
  bonus: S => ({ gold: S.sunlight?.pressed || lit(S) ? GOLD : 0 }),
  begin(S) {
    S.sunlight = { light: S.dayLength > L.dayLength ? AGAIN : LIGHT, pressed: false, phase: 'away' };
  },
  tick(S) {
    const now = phase(S);
    if (now === S.sunlight.phase) return;
    S.sunlight.phase = now;
    ev(S, 'light', L.photo.arch, { phase: now });
  },
  on(S, e) {
    if (e.type === 'shutter') S.sunlight.pressed = lit(S);
    if (e.type === 'photo') {
      S.photos[e.index].gold = S.sunlight.pressed || lit(S);
      S.sunlight.pressed = false;
    }
  },
  early(S, p, t) {
    if (t.act !== 'shutter' || goldNow(S) || closing(S)) return null;
    return from(S) - S.time > COMING ? 'No sun here yet. Take it now?' : 'The light is coming. Take it now?';
  },
  /** Seconds one may still wait for the third of three friends: in the light every moment is a picture. */
  until: S => (lit(S) && !closing(S) ? Math.min(8, nextLight(S)[1] - S.time - 5) : Infinity),
  trio: 1, // when to press is all in job() here
  /** Finished guests are parked under the arch and on the dryers. Nobody presses before the light, and then it goes quickly. */
  job(S, p, i, v, j) {
    const act = j.acts?.[0];
    if (act === 'shutter') {
      if (closing(S)) return v + 20;
      if (!goldNow(S)) return null;
      const left = nextLight(S)[1] - S.time;
      return joining(S) && left > (j.as === 'helper' ? HELD : 6) ? null : v + 20;
    }
    if (act === 'invite') {
      const g = S.guests.find(g => g.x === j.fx && g.z === j.fz);
      if (!g || !dry(g) || (g.wantCrown && !g.crown)) return v;
      // a friend whose place is being kept needs no other room (sim/friends.js)
      if (!roomFor(S) && !(kept(S) && isFriend(S, g))) return null;
      return goldNow(S) ? v + 20 : v;
    }
    return v;
  },
  why: S =>
    joining(S) && goldNow(S) ? 'Bring one more, quickly' : 'Everybody waits for the sun. What can be ready by then?',
  say: (S, i, j) => (j.acts?.[0] === 'shutter' && lit(S) ? 'Golden light! Take the photo' : null),
  /** Somebody who is done and has to wait for a place under the arch is waiting for the sun too. */
  bubble: (S, g) =>
    ['mat', 'idle'].includes(g.state) && dry(g) && !(g.wantCrown && !g.crown) && !goldNow(S) && !places(S)
      ? { icon: 'sunlight', cls: 'mid' }
      : null,
  /** Whoever poses watches the light come across the roof. */
  look(S, g) {
    const q = strip(S);
    return g.state === 'spot' && q.near ? { x: q.x, y: 0.4, z: 2.6 } : null;
  },
};
