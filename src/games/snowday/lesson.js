// The coach for snowballs: a duck that is one ball short, then a medium for the bunny, then a big one for two.
import { makeLesson } from '../common.js';
import { NEED, RAD } from './balls.js';
import { openNext, openOnes } from './friends.js';
import { create } from './rules.js';
import { BED } from './snow.js';

const BOOK = [
  { species: 'duck', spot: 7, name: 'Waffles', variant: 0 },
  { species: 'bunny', spot: 5, name: 'Mochi', variant: 0 },
  { species: 'capybara', spot: 3, name: 'Gus', variant: 0 },
];
const at = (S, species) => S.friends.find(f => f.species === species && !f.done),
  open = (S, species) => {
    while (!S.friends.some(f => f.species === species) && S.next < S.book.length) openNext(S);
  };
/** The ball a step is about: one of the right size that somebody pushes, or any that lies there. */
const ball = (S, size) =>
  S.balls.filter(b => b.size === size).sort((a, b) => b.by.length - a.by.length || a.idle - b.idle)[0];

export function lesson({ roles, traits, people = [0] } = {}) {
  const S = create({ roles, traits, order: BOOK, lesson: true });
  const duck = S.friends[0],
    base = duck.slots[0];
  Object.assign(base, { on: true, t: 9, from: null });
  Object.assign(duck, { n: 1, r: RAD[base.size] });
  return makeLesson(S, {
    people,
    trick: 'roll',
    title: 'Snowballs',
    before: S => {
      // practice never runs out of snow: it creeps back everywhere, all the time
      if (S.tick % 30) return;
      const a = S.snow.a;
      for (let k = 0; k < a.length; k++) if (a[k] < BED[k]) a[k] = Math.fround(Math.min(1, a[k] + 0.02));
      Object.assign(S.snowV, { v: S.snowV.v + 1, i0: 0, j0: 0, i1: S.snow.w - 1, j1: S.snow.h - 1 });
    },
    steps: [
      {
        key: 'pat',
        text: 'Hold {a} on white snow. A little ball appears.',
        target: S => ({ x: S.players[people[0]].x < 0 ? -2 : 2, z: 4.2 }),
        done: (S, seen) => seen.patted || S.balls.length > 0,
      },
      {
        key: 'roll',
        text: 'Keep holding {a} and walk with {m}. Roll over white snow until it chimes.',
        done: S => S.balls.some(b => b.size >= 0) || S.placed[0] > 0,
      },
      {
        key: 'stack',
        text: 'The duck needs one more small ball. Push it into the glow and let go.',
        target: S => at(S, 'duck'),
        done: S => S.friends[0].n === 2,
      },
      {
        key: 'bigger',
        text: 'Now a medium ball for the bunny. When it chimes, press {b} and keep rolling.',
        setup: S => open(S, 'bunny'),
        target: S => at(S, 'bunny'),
        done: S => S.balls.some(b => b.size >= 1) || S.placed[1] > 0,
      },
      {
        key: 'together',
        text: 'Big balls are slow alone. Both hold {a} beside this one and push it into the glow.',
        when: C => C.people.length > 1,
        setup: S => {
          open(S, 'capybara');
          for (const p of S.players) p.ball = null;
          S.balls.length = 0;
          const x = 5.2,
            z = 3.1;
          S.balls.push({
            id: ++S.ids,
            x,
            z,
            r: RAD[2],
            m: NEED[2],
            size: 2,
            goal: 2,
            heading: Math.PI,
            v: 0,
            roll: 0,
            by: [],
            at: [-99, -99],
            last: [0],
            drop: false,
            idle: 0,
            near: null,
            side: 0,
            moved: 0,
            jam: 0,
          });
        },
        target: S => {
          const b = ball(S, 2);
          return b && !b.by.length ? b : at(S, 'capybara') || openOnes(S)[0];
        },
        // a moment to see it hop on; and whoever cannot get it home has still learnt it after a while
        done: (S, seen) => {
          if (seen.together) S.pairAt ??= S.tick;
          if (S.placed[2] > 0) S.homeAt ??= S.tick;
          return S.tick - S.homeAt > 75 || S.tick - S.pairAt > 60 * 25;
        },
      },
    ],
  });
}
