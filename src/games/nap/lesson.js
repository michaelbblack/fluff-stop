// Learning to tuck in, on the real quilt with no clock: tuck in, leave no gap, hearts pay more, three hearts.
import { makeLesson } from '../common.js';
import { PAY, at, lie, spot } from './grid.js';
import { callNext, dropGuest, guest, makeGuest, sendHome } from './guests.js';
import { layDown, lift } from './pile.js';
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
  for (const g of [...S.guests]) if (g.at === 'asleep') lift(S, g);
  for (const [species, turn, c, r] of list) {
    const q = spot(species, turn, c, r);
    layDown(S, makeGuest(S, species, { x: q.x, z: q.z, size: 0.5 }), q);
  }
}
const MIDDLE = spot('bunny', 0, 4, 2),
  GAP = spot('bunny', 0, 5, 2),
  // the same gap three times, with better and better company around it
  SCENE = {
    gap: [
      ['duck', 1, 5, 0],
      ['duck', 0, 3, 2],
      ['duck', 0, 6, 2],
      ['duck', 1, 5, 3],
    ],
    heart: [
      ['bunny', 0, 5, 1],
      ['duck', 0, 3, 2],
      ['duck', 0, 6, 2],
      ['sheep', 0, 5, 3],
    ],
    three: [
      ['bunny', 0, 5, 1],
      ['sheep', 0, 3, 2],
      ['capybara', 0, 6, 2],
      ['duck', 1, 5, 3],
    ],
  };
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
  let won = null; // when the step came right: a moment to look at it before the next card
  const ENOUGH = 3, // tucks in other places before the lesson moves on by itself: it never keeps anybody
    paid = n => S.guests.some(g => g.paid && g.hearts >= n),
    here = q => {
      const p = led(S);
      return p ? { ...mark(q, 'floor'), p: p.i } : mark(waiting(S), 'high');
    };
  /** One gap in the middle of a scene. n: hearts that a bunny has there. text: before, and once it has paid. */
  const gap = (key, n, title, text, after) => ({
    key,
    title,
    text: (S, C, seen) =>
      won !== null ? after : seen.tucked ? 'That is not the gap yet. Tuck a bunny in at the arrow.' : text,
    setup: () => {
      won = null;
      porchOf(S, 'B', 'bunny');
      scene(S, SCENE[key]);
    },
    target: () => (won !== null ? null : here(GAP)),
    done: (S, seen) => {
      if (paid(n)) won ??= S.tick;
      return won !== null ? S.tick - won > 230 : seen.tucked >= ENOUGH;
    },
  });
  return makeLesson(S, {
    people,
    trick: 'quilt',
    title: 'Tucking in',
    // somebody cuddled part of the scene awake: set it again
    before: (S, C) => {
      const list = SCENE[C.now?.key];
      if (!list || won !== null || paid(0) || S.players.some(p => p.work)) return;
      if (!S.cells[at(GAP.c, GAP.r)] && !lie(S.cells, GAP).open) return;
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
            : 'Press {a} beside a bunny and it hops along.',
        setup: () => porchOf(S, 'B', 'bunny'),
        target: () => here(MIDDLE),
        done: (S, seen) => seen.tucked > 0,
      },
      gap(
        'gap',
        0,
        'Leave no gap',
        'One gap left. Tuck a bunny in there and watch.',
        'No gap beside it, so it pays! That is how you earn points.',
      ),
      gap(
        'heart',
        2,
        'Hearts pay more',
        'The same gap, now beside a bunny and a sheep. Each gives a heart.',
        `Two hearts: ${PAY[2]} points instead of ${PAY[0]}!`,
      ),
      gap(
        'three',
        3,
        'Three hearts',
        'Now a bunny, a sheep and a capybara: all three hearts!',
        `Three hearts pay ${PAY[3]}! Whoever has paid soon gets up and leaves room.`,
      ),
    ],
  });
}
