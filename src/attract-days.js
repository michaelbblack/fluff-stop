// What the title screen plays while nobody touches anything: proven days for each spa garden, the parts of them worth showing, and
// one plain line of words at a time. No graphics, no clock, no Math.random. Two bots play by the real rules, so the score is real.
// tools/attract-days.mjs plays every day here and fails when one no longer makes three stars or a line no longer comes true.
//
// How to use it, once setLevel(garden) has been called:
//   const day = attractDays(garden)[k];          { garden, seed, roles, traits, scenes: [[from, to], ...] }, in seconds of the day
//   const S = createSim(setupOf(day));           roles, traits, guest list, choice
//   const bots = botsOf(day);                    each tick: step(S, [bots[0](S), bots[1](S)]), as in app/loop.js
//   const teller = createTeller(day);            each tick of a scene, after step and before S.events is emptied:
//   teller.tell(S, S.events);                    the line to show now, or ''. It changes three times a scene at most
//   sceneAt(day, S.time);                        0, 1, 2 inside a scene, or -1 between two of them
//   skipTo(S, bots, day.scenes[n][0], ticks);    out of sight: plays at most that many ticks, true once it is there
// S.tapWork has to stay false ("one press per job" is a setting of the player's, and the proof below was made without it).
// The last scene ends with the closing bell (S.over). HOLD is how long the stars it earned may stand before the title comes back.
import { createBot } from './bot.js';
import { LEVEL as L } from './level.js';
import { THE } from './plans/postcards/plan.js';
import { DT, dropIns, regulars, step } from './sim.js';

export const HOLD = 4; // seconds for the final score
/** A good pair of people: a moment's thought after every press, and they walk. Dashing everywhere is what bots do. */
export const PAIR = { think: 0.5, walk: 1, w: { dist: 2.2 } };
const MIN = 4, // seconds a line stands at least
  STAY = 7.5, // and at most
  PATIENT = 2.5; // how long the next one may wait for that. After this it is no longer about what you see

/* ---- the words ---- */
// A line: on an event of the rules, or after so many seconds of the scene, and only if what it says is true just then.
// later: seconds between the event and the words. within: how long the moment for an 'after' lasts. Lines come in this order; one whose moment has passed is left out.
const posing = S => S.guests.filter(g => g.state === 'spot'),
  left = S => S.dayLength - S.time,
  trioPoses = S => posing(S).some(g => g.friends && !S.friends[g.friends].split && !S.friends[g.friends].done),
  photo = S => S.photos.at(-1),
  /** The postcard they are filling, and the one animal it still needs, or null when it needs more. */
  card = S => S.tour.cards.findIndex(c => Object.keys(c).length < 5),
  needed = S => {
    const c = S.tour.cards[card(S)],
      who = c ? Object.keys(THE).filter(k => !c[k]) : [];
    return who.length === 1 ? THE[who[0]] : null;
  },
  NTH = ['first', 'second', 'third'];
const LAST = {
    on: 'shutter',
    if: S => left(S) < 12.5 && !trioPoses(S),
    text: 'One last photo before closing.',
  },
  TRIO = [
    { after: 0.8, if: trioPoses, text: 'Three friends in matching scarves want one photo together.' },
    { on: 'photo', if: S => photo(S).more?.friends, text: 'All three in one photo! The best one counts twice.' },
    LAST,
  ];
export const WORDS = {
  springs: [
    [
      { after: 1, text: 'Guests come for a warm bath and a photo.' },
      { on: 'pour', text: 'Most guests want a certain herb in the water.' },
    ],
    [
      {
        after: 1,
        if: S => posing(S).length > 0 && posing(S).length < 4,
        text: 'The camera waits until four friends stand under the arch.',
      },
      { on: 'crown', text: 'Some guests would like a flower crown too.' },
      { on: 'photo', if: S => photo(S).full, text: 'All four! A full photo pays far more than any other.' },
    ],
    [
      { after: 1, if: S => left(S) > 20, text: 'The spa closes soon. Is there time for four more?' },
      { on: 'photo', if: S => photo(S).full, text: 'Four again, just in time.' },
    ],
  ],
  lagoon: [
    [
      { on: 'bath', if: (S, e) => e.step, text: 'A bath where the fireflies are lights a lantern.' },
      { on: 'bath', if: (S, e) => e.step, text: 'Every lantern makes the next baths pay more.' },
    ],
    [
      { after: 0.6, if: S => S.trail.lit === 5, text: 'Five lanterns glow. One more bath lights the sixth.' },
      { on: 'bath', if: (S, e) => e.full, text: 'Six lanterns! They float off across the water.' },
      { on: 'photo', if: S => S.trail.away > 0, text: 'The more lanterns, the more a photo pays.' },
    ],
    TRIO,
  ],
  maple: [
    [
      { after: 1, if: S => !S.garland.n, text: 'Before the fair, they dress the arch with flowers.' },
      { on: 'hang', if: (S, e) => e.n === 2, text: 'Three garlands fill a row, and every row pays.' },
    ],
    [
      { after: 0.8, if: S => !S.garland.open, text: 'No photos yet: they want a third full row first.' },
      { on: 'fair', if: (S, e) => e.rows >= 3, text: 'A high paw opens the fair, and now the camera works.' },
      { on: 'photo', later: 0.8, text: 'With three full rows, every guest pays far more.' },
    ],
    TRIO,
  ],
  square: [
    [
      {
        after: 0.5,
        if: S => S.tour.phase === 'stand',
        text: 'Every tram has five guests, but only three may get off.',
      },
      { after: 9, text: 'One photo of each of the five animals fills a postcard.' },
    ],
    [
      {
        after: 0.8,
        within: 14,
        if: needed,
        text: S => `The ${NTH[card(S)]} postcard only needs a ${needed(S)}.`,
      },
      {
        on: 'tram',
        if: (S, e) => e.phase === 'stand' && S.tour.left === 3,
        text: 'Here comes the next tram, with three more tickets.',
      },
      { on: 'pinned', if: (S, e) => e.full, text: 'All five animals on one postcard! That pays the most.' },
    ],
    [
      { after: 0.8, within: 14, if: needed, text: S => `Now the ${NTH[card(S)]} postcard only needs a ${needed(S)}.` },
      { on: 'pinned', if: (S, e) => e.full && card(S) === 2, text: 'Two postcards are full. One to go.' },
      { on: 'pinned', if: (S, e) => e.full && card(S) < 0, text: 'All three postcards are full!' },
    ],
  ],
  rooftop: [
    [
      { after: 1, text: 'Three times a day the low sun reaches the arch.' },
      { after: 10, if: S => !S.photos.length, text: 'Until then, guests get their bath and dry off.' },
    ],
    [
      {
        after: 0.8,
        if: S => S.sunlight.phase === 'coming' && posing(S).length > 0,
        text: 'The sun is on its way, and the camera waits for it.',
      },
      { on: 'photo', if: S => photo(S).gold, text: 'Golden light! Now every guest pays far more.' },
    ],
    TRIO,
  ],
  snow: [
    [
      { after: 1, text: 'Guests who stay in the warm water earn steam rings.' },
      { on: 'stoke', text: 'A log on the fire keeps the water warm.' },
    ],
    [
      {
        on: 'pet',
        if: (S, e) => S.guests.some(g => g.id === e.g && g.state === 'ready'),
        text: 'Petting a guest adds one ring.',
      },
      {
        on: 'ring',
        if: (S, e) => e.n === 3 || e.n === 4,
        text: 'They leave guests in until all five rings are up.',
      },
      { on: 'ring', if: (S, e) => e.n === 5, text: 'Five rings! The last one pays the most.' },
    ],
    TRIO,
  ],
  neon: [
    [
      { after: 1, text: 'One of them cooks. The other looks after the guests.' },
      { on: 'belt', if: (S, e) => e.p === S.choice, text: 'The cook sends fizz for the bath across by belt.' },
      { on: 'aglow', text: 'Picked up by the partner, it glows and pays more.' },
    ],
    [
      { on: 'crown', if: (S, e) => e.item?.lit, text: 'A crown that came by belt glows and pays more too.' },
      { on: 'photo', if: S => photo(S).aglow, text: 'Glowing guests make a photo pay far more.' },
    ],
    TRIO,
  ],
};

/* ---- the days ---- */
// seed: the drop-ins of that number, or 0 for the garden's regulars. scenes: the opening, the plan paying off, the last stretch.
// Every cut stays clear of the camera's countdown and of the picture that comes out of it.
const day = (seed, roles, traits, ...scenes) => ({ seed, roles, traits, scenes });
const DAYS = {
  springs: [
    day(2381, ['host', 'herbalist'], ['pj', 'bee'], [0, 22], [136, 162], [215, 240]),
    day(2310, ['host', 'fluffer'], ['koda', 'patches'], [0, 21.5], [132, 153], [213, 240]),
    day(723, ['fluffer', 'host'], ['kiko', 'marmalade'], [0, 21.5], [143, 166], [213, 240]),
  ],
  lagoon: [
    day(2236, ['host', 'herbalist'], ['sunny', 'bee'], [0, 22.5], [82, 109.2], [214.4, 240]),
    day(2052, ['runner', 'herbalist'], ['marmalade', 'pj'], [0, 22], [83.5, 106], [213, 240]),
    day(2010, ['host', 'fluffer'], ['crumpet', 'pj'], [0, 22], [109, 135], [213.5, 240]),
  ],
  maple: [
    day(0, ['host', 'fluffer'], ['bee', 'cocoa'], [0, 22], [70, 90.2], [211, 240]),
    day(0, ['fluffer', 'host'], ['koda', 'patches'], [0, 22], [57, 77.5], [209.5, 240]),
    day(2085, ['host', 'fluffer'], ['kiko', 'marmalade'], [0, 21.5], [80, 101.5], [211, 240]),
  ],
  square: [
    day(2161, ['host', 'herbalist'], ['kiko', 'marmalade'], [0, 21], [114, 137], [210.5, 240]),
    day(2371, ['host', 'herbalist'], ['crumpet', 'pj'], [0, 21], [109.5, 134], [216.5, 240]),
    day(2193, ['fluffer', 'host'], ['bee', 'marmalade'], [0, 21], [111, 134], [212.5, 240]),
  ],
  rooftop: [
    day(2007, ['runner', 'herbalist'], ['ranger', 'crumpet'], [0, 22.5], [132, 153], [211, 240]),
    day(2209, ['host', 'runner'], ['bee', 'kiko'], [0, 22], [133, 157.5], [211.5, 240]),
    day(2287, ['runner', 'herbalist'], ['kiko', 'pj'], [0, 22], [135, 157.8], [210, 240]),
  ],
  snow: [
    day(2218, ['fluffer', 'host'], ['kiko', 'marmalade'], [0, 23.8], [147, 170], [211.8, 240]),
    day(2393, ['fluffer', 'host'], ['patches', 'koda'], [0, 23.8], [117, 135.8], [214, 240]),
    day(2304, ['host', 'runner'], ['bee', 'kiko'], [0, 24], [118, 139.8], [214, 240]),
  ],
  neon: [
    day(5144, ['host', 'fluffer'], ['pj', 'bee'], [0, 22], [120.5, 144], [213, 240]),
    day(5272, ['runner', 'herbalist'], ['kiko', 'cocoa'], [0, 22], [135, 160.5], [217, 240]),
    day(5118, ['host', 'runner'], ['sunny', 'bee'], [0, 22], [130, 150], [208, 240]),
  ],
};
export const ATTRACT = Object.fromEntries(
  Object.entries(DAYS).map(([garden, list]) => [garden, list.map(d => ({ garden, ...d }))]),
);
export const attractDays = garden => ATTRACT[garden];

/* ---- for whoever puts it on the screen ---- */
/** What createSim wants to know. The garden has to be the one everybody is standing in (setLevel). */
export const setupOf = d => ({
  roles: d.roles,
  traits: d.traits,
  book: d.seed ? dropIns(d.seed) : regulars(),
  seed: d.seed,
  dayLength: L.dayLength,
  choice: null, // whatever is first on offer: the second player weaves in Maple Hollow and cooks in Neon Lane
});
export const botsOf = () => [0, 1].map(i => createBot(i, PAIR));
/** Which scene is on at this second of the day, or -1 while the time between two of them goes by out of sight. */
export const sceneAt = (d, t) => d.scenes.findIndex(([a, b]) => t >= a - DT / 2 && t < b - DT / 2);
/** How long the whole thing is on screen, without the cuts between the scenes. */
export const lengthOf = d => d.scenes.reduce((s, [a, b]) => s + b - a, HOLD);
/** Plays on out of sight, at most so many ticks, and true once it is there. each: hears every event, for things that have to keep up. */
export function skipTo(S, bots, to, ticks = Infinity, each = null) {
  for (let n = 0; n < ticks && !S.over && S.time < to - DT / 2; n++) {
    step(S, [bots[0](S), bots[1](S)]);
    if (each) for (const e of S.events) each(e);
    S.events.length = 0;
  }
  return S.over || S.time >= to - DT / 2;
}
/** One line at a time. tell() wants every tick of a scene, with its events, and gives the words that belong on screen now. */
export function createTeller(d) {
  const T = { text: '', scene: -1 };
  let next = 0,
    since = 0,
    due = null; // { text, t }: heard, and waiting for its turn
  T.tell = (S, events) => {
    const n = sceneAt(d, S.time);
    if (n !== T.scene) {
      Object.assign(T, { scene: n, text: '' });
      next = 0;
      since = -1e9;
      due = null;
    }
    if (n < 0) return '';
    const lines = WORDS[d.garden][n],
      into = S.time - d.scenes[n][0];
    for (let i = next; i < lines.length; i++) {
      const q = lines[i],
        soon = T.text && S.time - since < MIN,
        // a line that would come too late anyway is left for the next time it happens
        late = q.on && T.text && since + MIN - S.time - (q.later || 0) > PATIENT,
        e = q.on && !late ? events.find(e => e.type === q.on && (!q.if || q.if(S, e))) : null;
      if (q.on ? !e : soon || into < q.after || into > q.after + (q.within ?? PATIENT) || (q.if && !q.if(S))) continue;
      due = { text: typeof q.text === 'function' ? q.text(S, e) : q.text, t: S.time + (q.later || 0) };
      next = i + 1;
      break;
    }
    if (due && S.time >= due.t && (!T.text || S.time - since >= MIN)) {
      if (S.time - due.t <= PATIENT) {
        T.text = due.text;
        since = S.time;
      }
      due = null;
    } else if (T.text && S.time - since > STAY) T.text = '';
    return T.text;
  };
  return T;
}
