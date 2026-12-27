// Tramline Square: postcards. A sightseeing tram stops every 40 seconds with five passengers and three tickets. Every guest you
// photograph fills their animal's place on the first postcard that still needs one, and only a card with all five pays well.
// So it is not about how many you serve but about whom you ask: who is still missing?
import { LEVEL as L } from '../../level.js';
import { KINDS, SEATS, TRAMS, cardsWorth, timetable } from './timetable.js';
import { ev, guestById } from '../../sim/events.js';
import { admit, cap, follow, followersOf, parade } from '../../sim/guests.js';
import { poolAccepts } from '../../sim/actions.js';
import { SIZE, friendsHere } from '../../sim/friends.js';
import { DT, SPECIES } from '../../sim/numbers.js';

export { KINDS, TRAMS } from './timetable.js';
export const EVERY = 40, // seconds from one tram to the next
  TICKETS = 3, // invitations for each
  CARDS = 3, // on the rack: fifteen places, and eighteen tickets a day
  WORTH = [0, 0, 0, 50, 150, 1000], // a card with this many different animals
  COME = 3.6, // seconds it takes to roll in
  GO = 3.2, // and to roll away
  STAY = 1.5, // seconds it still stands after the last ticket
  CALL = 6; // the bell for the last call, this long before it leaves
const FAR = 30, // metres up the street where it comes into view
  AFTER = 13, // and how far on it is out of sight
  EDGE = -7.25, // the kerb: as close as anybody gets
  CLEAR = 0.3, // and what a guest keeps from it
  BESIDE = -8.8, // bubbles go on the far side of the tram, where they cover no face
  LEAVE = 12, // seconds before it goes, when a helper no longer saves a ticket for you
  YOURS = [0, 14, 9, 4]; // so long a helper leaves the last ticket, the second and the first to you: choosing is the fun of it

/* ---- the rack ---- */
const empty = () => Array.from({ length: CARDS }, () => ({}));
/** The first card without this animal, or -1 when every card has one. */
export const placeFor = (cards, sp) => cards.findIndex(c => !c[sp]);
/** Guests in the garden whose picture is still to come. A place is as good as taken once they are invited. */
const onTheWay = S => S.guests.filter(g => !g.aboard && !['wave', 'leave', 'gone'].includes(g.state));
/** The rack as it will look: { photo } where a picture hangs, { soon } where somebody invited is still in the bath. */
export function sketched(S) {
  const cards = S.tour.cards.map(c => ({ ...c }));
  for (const g of onTheWay(S)) {
    const k = placeFor(cards, g.species);
    if (k >= 0) cards[k][g.species] = { soon: true, name: g.name, variant: g.variant };
  }
  return cards;
}
/** The card everybody is working on, and which animals it still needs. Nobody at all once the rack is full. */
export function missing(S) {
  const cards = sketched(S),
    k = cards.findIndex(c => KINDS.some(sp => !c[sp]));
  return { k, who: k < 0 ? [] : KINDS.filter(sp => !cards[k][sp]) };
}
/** How many cards ahead of the current one an animal already is: 0 for somebody who is missing. */
const ahead = (S, sp) => {
  const cards = sketched(S),
    k = cards.findIndex(c => KINDS.some(sp => !c[sp])),
    at = placeFor(cards, sp);
  return at < 0 ? 9 : at - k;
};

export const FULL = WORTH.at(-1).toLocaleString('en-US'); // as it is written everywhere
const worth = cards => cardsWorth(cards, WORTH);

/* ---- the tram ---- */
/** When a tram is due, as the clock in the corner will show it: that one counts down to closing. */
export function dueAt(n, day = L.dayLength) {
  const t = Math.max(0, day - n * EVERY);
  return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
}
/** When the tram that stands there now has to go. */
export const leavesAt = S => Math.min(EVERY * (S.tour.n + 1) - COME - GO, S.dayLength - GO - 0.5);
export const standing = S => S.tour.phase === 'stand';
export const passengers = S => S.guests.filter(g => g.aboard);
export const canBoard = S => standing(S) && S.tour.left > 0;
/** Where an arrow for a passenger points: over them, a little towards the kerb for the far seats. */
export const ticketAt = g => ({ x: Math.max(g.x, EDGE - 0.85), z: g.z });
/** A tram that stands there until somebody says otherwise, for the lesson. */
export function holdTram(S, who) {
  Object.assign(S.tour, { phase: 'stand', left: TICKETS, off: 0, was: 0 });
  return board(S, who, 0);
}
/** Is this tram a club on an outing? Then the three who get off here are friends (sim/friends.js). */
export const outing = n => !!friendsHere()?.trams?.includes(n);
const trip = (S, n) => S.book.slice(n * SEATS, (n + 1) * SEATS);
function board(S, list, off) {
  return list.map((who, i) => {
    const g = admit(S, who, { state: 'ride', aboard: true, seat: i, pose: 'sit', heading: 0.5, y: L.stop.floor });
    // they are sightseeing and ask for nothing. What they would like to bathe in shows when somebody comes over
    g.likes = g.scent;
    g.scent = null;
    seat(g, off);
    return g;
  });
}
function seat(g, off) {
  const s = L.stop.seats[g.seat];
  g.x = L.stop.x + s.x;
  g.z = L.stop.z + s.z + off;
}
/** How near this passenger is, counted from the kerb and not from the seat. */
const reach = (p, g) => {
  const x = p.x + Math.sin(p.heading) * 0.4,
    z = p.z + Math.cos(p.heading) * 0.4;
  return Math.hypot(Math.max(0, x - EDGE), z - g.z);
};
/** Off the tram and along with you. */
function alight(S, p, g) {
  if (!canBoard(S) || !g?.aboard || parade(S, p.i) >= cap(p)) return false;
  const T = S.tour,
    from = { x: g.x, z: g.z };
  g.aboard = false;
  g.scent = g.likes;
  g.pose = undefined;
  g.log.arrive = S.time;
  T.left--;
  if (g.friends) S.friends[g.friends].off++;
  T.since = 0;
  follow(S, p, g);
  Object.assign(g, { state: 'out', t: 0, fx: g.x, fz: g.z, fy: g.y, tx: EDGE + 0.45, tz: g.z });
  ev(S, 'alight', from, { p: p.i, g: g.id, species: g.species, left: T.left, n: T.n });
  return true;
}
function phase(S, name) {
  S.tour.phase = name;
  S.tour.t = 0;
  ev(S, 'tram', L.stop, { phase: name, n: S.tour.n });
}

/* ---- whom to ask ---- */
/** Seconds from the tram to the photo, on an ordinary day. */
const takes = g => SPECIES[g.species].soak + SPECIES[g.species].dry + 16;
const SLOW = { capybara: 8, panda: 6, sheep: 3, duck: 1, bunny: 0 };
/** Inviting somebody from the tram, for the list of jobs in bot.js. Anybody at all can do that, whatever their plan: tools/players too. */
export function inviting(S, p, i, add, J) {
  if (!canBoard(S) || parade(S, i) >= cap(p)) return;
  const fl = followersOf(S, i);
  if (fl.some(f => f.soaked)) return;
  for (const g of passengers(S)) {
    // with no pool free there is no hurry, but a last ticket is better used than lost
    if (!S.pools.some((_, k) => poolAccepts(S, k, { ...g, scent: g.likes })) && leavesAt(S) - S.time > LEAVE) continue;
    add(50, { ...J(EDGE + 0.38, g.z, 'a', ['invite'], 0.3, g), tram: g.id });
  }
}
/** The plan: whoever is missing from the card, the slow ones first. Somebody for a later card only when nobody missing is aboard. */
function choice(S, g, as) {
  const near = leavesAt(S) - S.time < LEAVE,
    left = S.dayLength - S.time,
    d = ahead(S, g.species),
    helper = as === 'helper' && !near,
    saved = helper && S.tour.left === 1; // the last ticket is for somebody who is missing, or yours
  if (helper && S.tour.t < YOURS[S.tour.left]) return null;
  if (takes(g) > left) return near ? 12 : null;
  if (!missing(S).who.length) return saved ? null : 60 - SLOW[g.species]; // every place is taken: quick guests are still a joy
  if (d <= 0) return 72 + SLOW[g.species];
  if (saved || passengers(S).some(q => takes(q) < left && ahead(S, q.species) <= 0)) return null;
  return d === 1 ? 34 : near ? 14 : null;
}
/** Somebody stands in front of this guest, as the photograph sees it. */
function hidden(S, g) {
  // where the photograph is taken from (app/photos.js): further back than the camera on its stand
  const { x } = L.photo.arch,
    z = L.photo.arch.z + 5.6;
  return S.players.some(p => {
    const u = (p.z - g.z) / (z - g.z);
    return u > 0.03 && u < 1 && Math.abs(p.x - (g.x + (x - g.x) * u)) < 0.45;
  });
}
export const THE = { bunny: 'bunny', duck: 'duck', sheep: 'sheep', capybara: 'capybara', panda: 'red panda' };
const NTH = ['first', 'second', 'third'],
  finished = S => S.tour.cards.filter(c => Object.keys(c).length === KINDS.length).length,
  /** Close enough for a chat: only then does a passenger show what they would like. */
  visited = (S, g) => S.players.some(p => p.target?.act === 'invite' && p.target.i === g.id);

export default {
  hook: 'Three tickets for every tram. Who is still missing?',
  words: 'We have two bunnies already. The capybara is on this tram: ask them first!',
  trick: {
    icon: 'postcards',
    name: 'Postcards',
    text: `Each photo fills that animal’s place on a postcard. All five animals on one card pay ${FULL}. Every tram brings five passengers and three tickets.`,
  },
  pay: { base: 40, heart: 20, crown: 0, group: [0] },
  labels: { cards: 'Postcards' },
  trio: 1,
  credit: { alight: 1 },
  guests: timetable,
  /** The timetable on the plan page. */
  rows: book => Array.from({ length: TRAMS }, (_, n) => [dueAt(n), book.slice(n * SEATS, (n + 1) * SEATS)]),
  visit: [
    ['postcards', 'See who is missing'],
    ['ticket', 'Ask them off the tram'],
    ['yuzu', 'Grind a herb, scent the pool'],
    ['towel', 'Towel dry on a mat'],
    ['camera', 'Their photo goes on the card'],
  ],
  wears: (S, g) => (g.soaked ? 'wear:stamp' : null),

  begin(S) {
    S.tour = { n: 0, phase: 'none', t: 0, off: 0, was: 0, left: 0, since: 9, called: false, cards: empty(), rode: 0 };
    if (S.book.length < TRAMS * SEATS) return;
    S.tour.phase = 'stand';
    S.tour.left = TICKETS;
    board(S, trip(S, 0), 0);
  },
  arrive() {}, // nobody comes in by the gate
  tick(S) {
    const T = S.tour;
    T.was = T.off; // so that it can be drawn between two ticks
    T.since += DT;
    // beside the tram the words stand away from it, so that they never cover the faces on board
    for (const p of S.players) p.side = p.x < EDGE + 2.4 ? 1 : 0;
    // whoever was jostled over the kerb steps back: nobody is ever in the tram's way
    for (const g of S.guests)
      if (['follow', 'idle'].includes(g.state) && g.x < EDGE + CLEAR) g.x = Math.min(EDGE + CLEAR, g.x + DT * 2.4);
    if (S.arriveIn > 1e6) return; // a lesson, or behind the menus: it just stands there
    T.t += DT;
    if (T.phase === 'stand') {
      const rest = leavesAt(S) - S.time;
      if (!T.called && T.left > 0 && rest < CALL) {
        T.called = true;
        ev(S, 'lastCall', L.stop, { left: T.left });
      }
      if (rest <= 0 || (!T.left && T.since > STAY)) {
        T.rode += passengers(S).length;
        phase(S, 'go');
      }
    } else if (T.phase === 'go') {
      const u = T.t / GO;
      T.off = AFTER * u * u;
      if (u >= 1) {
        S.guests = S.guests.filter(g => !g.aboard);
        T.phase = 'away';
      }
    } else if (T.phase === 'away') {
      if (T.n + 1 < TRAMS && S.time >= EVERY * (T.n + 1) - COME && S.dayLength - EVERY * (T.n + 1) > 12) {
        T.n++;
        T.off = T.was = -FAR;
        const all = board(S, trip(S, T.n), T.off);
        if (outing(T.n)) {
          S.friends[T.n] = { n: SIZE, t: S.time, off: 0 };
          for (const g of all) g.friends = g.log.friends = T.n;
        }
        phase(S, 'come');
      }
    } else if (T.phase === 'come') {
      const u = Math.min(1, T.t / COME);
      T.off = -FAR * (1 - u) * (1 - u);
      if (u >= 1) {
        T.off = 0;
        T.left = TICKETS;
        T.called = false;
        phase(S, 'stand');
      }
    }
    for (const g of passengers(S)) {
      seat(g, T.off);
      // a wave for everybody on the way out, and for whoever says hello
      g.pose = T.phase === 'go' || S.time < (g.hello || 0) ? 'wave' : 'sit';
    }
  },
  /** Hangs the new pictures on the rack. */
  after(S, gs) {
    const T = S.tour,
      was = worth(T.cards);
    for (const g of gs) {
      const k = placeFor(T.cards, g.species);
      if (k < 0) continue;
      const { name, variant, x, z } = g;
      T.cards[k][g.species] = { photo: S.photos.length, name, variant, x, z, hid: hidden(S, g) };
      const n = Object.keys(T.cards[k]).length;
      ev(S, 'pinned', L.rack, { k, species: g.species, n, pts: WORTH[n] - WORTH[n - 1], full: n === KINDS.length });
    }
    return { cards: worth(T.cards) - was };
  },

  /* ---- a press ---- */
  actions(S, p, c, near, button) {
    if (button !== 'a' || !canBoard(S) || p.x > EDGE + 1.6 || parade(S, p.i) >= cap(p)) return;
    for (const g of passengers(S)) {
      const t = {
        kind: 'guest',
        i: g.id,
        ...ticketAt(g),
        act: 'invite',
        label: `${S.tour.left === 1 ? 'Last ticket: ' : 'Invite '}${g.name}`,
      };
      if (this.early(S, p, t)) t.x = BESIDE; // the ring of the question must not cover whoever it is about
      c(reach(p, g), t, p.item ? 0.3 : 0);
    }
  },
  act(S, p, t) {
    return t.act === 'invite' && alight(S, p, guestById(S, t.i));
  },
  /** A tap is always fine, except for the last ticket while somebody who is missing still sits there. */
  early(S, p, t) {
    if (t.act !== 'invite' || S.tour.left !== 1 || S.tour.n === TRAMS - 1) return null;
    const g = guestById(S, t.i);
    if (!g?.aboard || ahead(S, g.species) <= 0) return null;
    const q = passengers(S).find(q => ahead(S, q.species) <= 0);
    return q ? `The postcard needs a ${THE[q.species]}. ${g.name} instead?` : null;
  },
  /** Calling beside the tram spends no ticket, for that would be too easy to do by accident. Passengers wave back. */
  call(S, p) {
    if (!standing(S) || p.x > EDGE + 2) return;
    for (const g of passengers(S)) if (reach(p, g) < 2) g.hello = S.time + 1.6;
  },

  /* ---- the helper, the hints and the demo ---- */
  jobs: (S, p, i, add, J) => inviting(S, p, i, add, J),
  job: (S, p, i, v, j) => (j.tram ? choice(S, guestById(S, j.tram), j.as) : v),
  /** With nothing better to do: over to the tram, or a look at the rack. */
  stroll: () => [
    { x: EDGE + 1, z: 1.2 },
    { x: L.pools[0].door.x, z: L.pools[0].door.z + 0.5 },
    { x: L.rack.x + 2.6, z: L.rack.z - 0.6 },
    { x: L.photo.camera.x - 1, z: L.photo.camera.z },
  ],
  say(S, i, j) {
    if (!j.tram) return null;
    const g = guestById(S, j.tram),
      d = ahead(S, g.species),
      k = placeFor(sketched(S), g.species);
    if (k < 0) return `There is a ticket left for ${g.name} the ${THE[g.species]}`;
    return d <= 0
      ? `Invite ${g.name}: the ${NTH[k]} postcard still needs a ${THE[g.species]}`
      : `Invite ${g.name}, for the ${NTH[k]} postcard`;
  },
  why(S, p, j) {
    if (!j.tram) return null;
    const { who } = missing(S);
    if (!who.length) return 'Every place on the postcards is taken. Anybody else is a bonus';
    return passengers(S).some(g => who.includes(g.species))
      ? `One ticket left. The postcard still needs a ${THE[who[0]]}`
      : `No ${THE[who[0]]} on this tram. The sign shows who comes next`;
  },

  /* ---- on screen ---- */
  bubble(S, g) {
    if (!g.aboard) return null;
    if (!canBoard(S) || !visited(S, g)) return false;
    return { icon: g.likes || 'water', cls: 'left', x: BESIDE, y: 0.95 };
  },
  look(S, g) {
    if (!g.aboard) return null;
    const p = standing(S) && S.players.find(p => reach(p, g) < 2.4);
    return p ? { x: p.x, y: 1.1, z: p.z } : null;
  },
  cheer(e) {
    const more = e.more?.cards || 0,
      words = more >= WORTH[5] - WORTH[4] ? 'A whole postcard!' : more ? 'On the postcard!' : 'Lovely!';
    return [`${words} +${e.total.toLocaleString('en-US')}`, e.bonus ? 'Both of you in it!' : ''];
  },

  /* ---- words afterwards ---- */
  results(S) {
    if (!S.served.length) return [];
    return [['Finished postcards', `${finished(S)} of ${CARDS}`]];
  },
  /** What the empty places on the cards would still have paid. */
  missed(S) {
    const lost = S.tour.cards.reduce((a, c) => {
      const n = Object.keys(c).length;
      return a + (n && n < KINDS.length ? WORTH[5] - WORTH[n] : 0);
    }, 0);
    return lost ? [[lost, 'empty places on a postcard']] : [];
  },
  next(S, { gap, star, fmt }) {
    const cards = S.tour.cards.filter(c => Object.keys(c).length),
      open = cards
        .filter(c => Object.keys(c).length < KINDS.length)
        .sort((a, b) => Object.keys(b).length - Object.keys(a).length)[0],
      need = open ? KINDS.filter(sp => !open[sp]) : [],
      end = ` ${star[0].toUpperCase()}${star.slice(1)} was ${gap} away.`;
    // a card that was only just begun is no near miss
    if (!open || need.length > 2) return `One more postcard with all five animals pays ${fmt(WORTH[5])}.${end}`;
    const list = need.map(sp => `a ${THE[sp]}`).join(' and ');
    return `The ${NTH[S.tour.cards.indexOf(open)]} postcard only missed ${list}: that would have added ${fmt(WORTH[5] - WORTH[KINDS.length - need.length])}.${end}`;
  },
  /** Whoever serves many but finishes no card has kept nobody waiting, but that was not the point here. */
  praise(S) {
    const n = finished(S);
    return !n ? null : n === CARDS ? 'All three postcards are full. They go out with the evening mail.' : '';
  },
  album: photo => (photo.more?.cards >= WORTH[5] - WORTH[4] ? 'postcards' : null),
};
