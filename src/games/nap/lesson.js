// Learning to tuck in, on the real quilt with no clock: tuck, side by side, turn, three hearts, golden sleep.
import { makeLesson } from '../common.js';
import { at, lie, spot, spots, tryOut } from './grid.js';
import { callNext, dropGuest, guest, makeGuest, sendHome } from './guests.js';
import { layDown } from './pile.js';
import { create } from './rules.js';

/** Everybody waiting trots off and these come instead. */
function porchOf(S, letter, species) {
  // whoever is being led goes home on their own feet: nobody vanishes out of your paws
  for (const g of S.guests) if (g.at === 'led') sendHome(g);
  for (const p of S.players) {
    p.lead.length = 0;
    p.work = null;
    p.workP = 0;
    p.ghost = p.last = p.took = null;
  }
  for (const g of [...S.guests]) if (g.at !== 'asleep' && g.at !== 'leaving') dropGuest(S, g);
  S.queues = [letter, letter];
  for (const P of S.porch) {
    P.held = null;
    callNext(S, P, species);
  }
}
/** The sleepers so far get up, and these take their place. */
function scene(S, list) {
  for (const g of S.guests)
    if (g.at === 'asleep')
      Object.assign(g, {
        at: 'leaving',
        t: 0,
        spot: null,
        golden: false,
        pose: undefined,
        hearts: 0,
        friend: false,
        pillow: false,
        warm: false,
      });
  S.cells.fill(0);
  for (const [species, turn, c, r] of list) {
    const q = spot(species, turn, c, r);
    layDown(S, makeGuest(S, species, { x: q.x, z: q.z, size: 0.5 }), q);
  }
}
const MIDDLE = spot('bunny', 0, 4, 2),
  GAP = spot('bunny', 0, 5, 2),
  // a pile with one gap in the middle
  COSY = [
    ['sheep', 0, 3, 1],
    ['bunny', 0, 5, 1],
    ['duck', 1, 6, 2],
    ['bunny', 0, 5, 3],
    ['duck', 0, 4, 4],
  ],
  // a sheep, a capybara and a friend, with a place between them that has it all
  WARM = [
    ['sheep', 0, 3, 2],
    ['bunny', 0, 5, 2],
    ['capybara', 0, 6, 2],
  ];
const waiting = S => {
    const p = S.players[0];
    return S.porch
      .filter(P => guest(S, P.id)?.at === 'porch')
      .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
  },
  led = S => S.players.find(p => p.lead.length),
  mark = (q, act) => q && { x: q.x, z: q.z, act };

export function lesson({ roles, traits, people } = {}) {
  const S = create({ roles, traits, lesson: true });
  let turned = null, // how many were tucked in when they first turned one
    won = null; // when the step came right: a moment to look at it before the next card
  const ENOUGH = 3, // tucks in other places before the lesson moves on by itself: it never keeps anybody
    linger = ok => {
      if (ok) won ??= S.tick;
      return won !== null && S.tick - won > 130;
    },
    fresh = f => () => {
      won = null;
      f?.();
    },
    golden = () => S.guests.some(g => g.golden),
    best = n => S.guests.some(g => g.at === 'asleep' && g.hearts >= n);
  // where a bunny would win this many hearts
  const cosy = n => spots(S.cells, 'bunny').find(q => tryOut(S.cells, 'bunny', q, id => guest(S, id)).own >= n);
  // for the duck, whichever way round it is just now: a free place near the middle
  const off = q => Math.hypot(q.x - MIDDLE.x, q.z - MIDDLE.z),
    duckSpot = p =>
      spots(S.cells, 'duck')
        .filter(q => q.turn === (p.ghost?.turn ?? 0))
        .sort((a, b) => off(a) - off(b))[0];
  const here = f => {
    const p = led(S);
    return p ? { ...mark(f(p), 'floor'), p: p.i } : mark(waiting(S), 'high');
  };
  return makeLesson(S, {
    people,
    trick: 'nap',
    title: 'Tucking in',
    // somebody cuddled part of the scene awake: set it again
    before: (S, C) => {
      if (won !== null || golden() || S.players.some(p => p.work)) return;
      const key = C.now?.key,
        [list, whole] =
          key === 'three'
            ? [WARM, () => cosy(3)]
            : key === 'gold'
              ? [COSY, () => !S.cells[at(GAP.c, GAP.r)] && !lie(S.cells, GAP).open]
              : [];
      if (!list || whole()) return;
      porchOf(S, 'B', 'bunny');
      scene(S, list);
    },
    steps: [
      {
        key: 'tuck',
        title: 'Tuck somebody in',
        text: S =>
          led(S)
            ? 'Walk onto the quilt. Hold {a} to tuck your bunny in.'
            : 'Fill the quilt with sleepy guests! Press {a} beside a bunny and it hops along.',
        setup: fresh(() => porchOf(S, 'B', 'bunny')),
        target: () => here(() => MIDDLE),
        done: (S, seen) => seen.tucked > 0,
      },
      {
        key: 'heart',
        title: 'Make a heart',
        text: (S, C, seen) =>
          won !== null
            ? 'A heart each! Every heart on the quilt earns points.'
            : seen.tucked
              ? 'Not touching yet. Tuck the next one right beside another bunny, at the arrow.'
              : 'Now a second bunny right beside the first. Friends make hearts!',
        setup: fresh(),
        target: () => (won !== null ? null : here(() => cosy(1) || MIDDLE)),
        done: (S, seen) => linger(best(1)) || (won === null && seen.tucked >= ENOUGH),
      },
      {
        key: 'turn',
        title: 'Ducks need two squares',
        text: (S, C, seen) =>
          won !== null
            ? 'Sweet dreams, duck!'
            : led(S)
              ? turned !== null
                ? 'It fits both ways. Now hold {a} to tuck your duck in.'
                : 'Press {y} to turn your duck the other way, then hold {a} to tuck it in.'
              : seen.tucked
                ? 'That works too! Fetch one more, and press {y} to turn it first.'
                : 'Fetch a duck. The tile above it shows the two squares it needs.',
        setup: fresh(() => {
          turned = null;
          porchOf(S, 'D', 'duck');
        }),
        target: () => (won !== null ? null : here(duckSpot)),
        // turned and tucked in; or tucked in twice without turning, which is a fine way to put ducks to bed too
        done: (S, seen) => {
          const n = seen.tucked || 0;
          if (seen.turn) turned ??= n;
          return linger(n > (turned ?? 1));
        },
      },
      {
        key: 'three',
        title: 'Three hearts',
        text: (S, C, seen) =>
          won !== null
            ? 'Three hearts: a friend, a pillow and a warm neighbour. As good as it gets!'
            : seen.tucked
              ? 'Not all three there. Follow the arrow: beside the sheep, the bunny and the capybara.'
              : 'Sheep are pillows, capybaras are warm. Find the spot with three hearts!',
        setup: fresh(() => {
          porchOf(S, 'B', 'bunny');
          scene(S, WARM);
        }),
        target: () => (won !== null ? null : here(() => cosy(3))),
        done: (S, seen) => linger(best(3)) || (won === null && seen.tucked >= ENOUGH),
      },
      {
        key: 'gold',
        title: 'Golden sleep',
        text: (S, C, seen) =>
          golden()
            ? 'Snug on every side: golden! Soon they wake up rested, earn points and leave a space.'
            : seen.tucked
              ? 'Still one gap in the middle. Tuck a bunny in there, at the arrow.'
              : 'One gap left. Tuck a bunny in there and see who glows.',
        setup: fresh(() => {
          porchOf(S, 'B', 'bunny');
          scene(S, COSY);
        }),
        target: () => (golden() ? null : here(() => (S.cells[at(GAP.c, GAP.r)] ? null : GAP))),
        done: (S, seen) => seen.rested > 0 || (seen.tucked >= ENOUGH && !golden()),
      },
    ],
  });
}
