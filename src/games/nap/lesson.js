// Learning to tuck in, on the real quilt with no clock: tuck, side by side, turn, three hearts, golden sleep.
import { makeLesson } from '../common.js';
import { at, spot, spots, tryOut } from './grid.js';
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
  let turned = 0; // tucks to wait for, once the duck has been turned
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
    steps: [
      {
        key: 'tuck',
        text: S =>
          led(S)
            ? 'Walk onto the quilt. Hold {a} to tuck your bunny in.'
            : 'Press {a} beside a sleepy bunny. It hops along with you.',
        setup: () => porchOf(S, 'B', 'bunny'),
        target: () => here(() => MIDDLE),
        done: (S, seen) => seen.tucked > 0,
      },
      {
        key: 'heart',
        text: 'Now a second bunny right beside the first. Friends make hearts!',
        target: () => here(() => cosy(1) || MIDDLE),
        done: S => S.guests.some(g => g.at === 'asleep' && g.friend),
      },
      {
        key: 'turn',
        text: S =>
          !led(S)
            ? 'Fetch a duck. Ducks need two squares.'
            : turned
              ? 'It fits both ways. Now hold {a} to tuck your duck in.'
              : 'On the quilt, {y} turns the duck the other way.',
        setup: () => {
          turned = 0;
          porchOf(S, 'D', 'duck');
        },
        target: () => here(duckSpot),
        // they see it turn and tuck it in themselves before anything else happens
        done: (S, seen) => {
          if (seen.turn && !turned) turned = 1 + (seen.tucked || 0);
          return turned > 0 && (seen.tucked || 0) >= turned;
        },
      },
      {
        key: 'three',
        text: 'Sheep are pillows, capybaras are warm. Find the spot with three hearts!',
        setup: () => {
          porchOf(S, 'B', 'bunny');
          scene(S, WARM);
        },
        target: () => here(() => cosy(3)),
        done: S => S.guests.some(g => g.at === 'asleep' && g.hearts === 3),
      },
      {
        key: 'gold',
        text: S =>
          S.guests.some(g => g.golden)
            ? 'Snug on every side: golden! Soon they wake up rested and leave a space.'
            : 'One gap left. Tuck a bunny in there and see who glows.',
        setup: () => {
          porchOf(S, 'B', 'bunny');
          scene(S, COSY);
        },
        target: () => (S.guests.some(g => g.golden) ? null : here(() => (S.cells[at(GAP.c, GAP.r)] ? null : GAP))),
        done: (S, seen) => seen.rested > 0,
      },
    ],
  });
}
