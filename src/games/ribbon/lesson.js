// The coach: two ribbons, one rug, no clock.
import { makeLesson } from '../common.js';
import { lastEnd } from './plan.js';
import { crossing, len } from './lines.js';
import { layDown } from './ends.js';
import { create } from './rules.js';
const RUG = 1, // the pair in the west of the garden
  BEND = 3, // the post beside the first spool
  OVER = [2, 6]; // a line between these two goes right over the rug
/** Two ribbons are enough; if somebody ties the gold one somewhere else, more keep coming. */
const night = {
  colors: ['red', ...Array(9).fill('gold')],
  blankets: Array(6).fill(['red', 'gold']),
  come: [9e9, 0, 9e9, 9e9, 9e9, 9e9],
  cast: Array(6).fill(['bunny', 0, 'Mochi', 'bunny', 2, 'Biscuit']),
};
// Whoever has an end. Somebody who only stands there with theirs does not count while the other one has free paws.
const held = S => {
    const l = S.players.filter(p => p.end);
    return l.length === 1 && S.duo && l[0].stood > 4 && stand(S) ? [] : l.sort((a, b) => a.stood - b.stood);
  },
  stand = S => S.stands.find(q => S.ribbons[q.ribbon]?.ends.some(e => e.at === 'stand')),
  at = q => q && { x: q.x, z: q.z, act: 'high' };
const halfTied = r => r.ends.some(e => e.at === 'post') && r.ends.some(e => e.at === 'stand');
/** A ribbon that is out, or else the next spool, or else a tied end that could move. */
function next(S) {
  const p = held(S)[0];
  if (!p) return at(stand(S));
  return null;
}
export const lesson = o => {
  const S = create({ ...o, night });
  S.lesson = true;
  S.duo = (o.people || [0]).length > 1;
  let tip = null;
  // the red one has to be over the rug before gold can cross it there
  const redOver = () => {
    const r = S.ribbons[0],
      q = S.rugs[RUG],
      a = r.path;
    // in somebody's paws: fine, as long as they are getting somewhere with it
    if (S.players.some(p => p.end?.r === 0 && p.stood < 4)) return;
    for (let i = 1; r.state === 'done' && i < a.length; i++)
      for (const [x, z] of [
        [0.7, 0],
        [0, 0.7],
      ])
        if (crossing(a[i - 1], a[i], { x: q.x - x, z: q.z - z }, { x: q.x + x, z: q.z + z }) && len(a[i - 1], a[i]) > 4)
          return;
    layDown(S, r, OVER);
  };
  // where the end in somebody's paws would open the star over the rug
  const best = () => {
    const p = held(S)[0],
      r = S.ribbons[p.end.r],
      far = r.ends[1 - p.end.e],
      sig = [r.id, p.end.e, far.at, far.post, S.finished].join();
    if (tip?.sig !== sig) {
      const free = far.at !== 'post' && { ...r, ends: r.ends.map(q => (q === far ? { ...q, post: -9 } : q)) };
      tip = { sig, plan: lastEnd(S, free || r, p.end.e) };
    }
    return tip.plan;
  };
  return makeLesson(S, {
    people: o.people,
    trick: 'ribbon',
    title: 'Ribbons',
    steps: [
      {
        key: 'take',
        text: (_, C) =>
          C.duo
            ? 'Take an end each. Press {a} at the glowing spool.'
            : 'Press {a} at the glowing spool to take an end.',
        target: q => at(stand(q)),
        done: (q, seen) => seen.take > 0 || held(q).length > 0,
      },
      {
        key: 'bend',
        // with an end each, one of them stays where they are: two walking round together bend nothing
        text: q =>
          held(q).length > 1
            ? 'One of you walk round this post while the other waits. The ribbon catches and bends.'
            : 'Walk round this post, as if to wrap it. The ribbon catches and bends.',
        setup: q => (q.since = q.tick),
        target: q => {
          const l = held(q);
          return l.length ? { ...at(q.posts[BEND]), p: Math.min(...l.map(p => p.i)) } : at(stand(q));
        },
        done: (q, seen) => seen.catch > 0 || q.finished > 0 || q.tick - q.since > 60 * 40,
      },
      {
        key: 'tie',
        text: q =>
          held(q).length
            ? 'Stop at any post and hold {a} to tie your end.'
            : 'Now the other end. Press {a} at the spool, then tie it at another post.',
        target: q => next(q),
        // a moment to look at it, before the next card
        done: q => {
          if (!q.finished) return false;
          q.tiedAt ??= q.tick;
          return q.tick - q.tiedAt > 75;
        },
      },
      {
        key: 'cross',
        setup: () => {
          S.point = RUG; // this rug shows its two halves for as long as the step lasts
          if (S.ribbons[0].state !== 'done') layDown(S, S.ribbons[0], OVER);
          redOver();
        },
        text: q =>
          !held(q).length && q.ribbons.some(halfTied)
            ? 'Now the other end. Press {a} at the spool, then tie it across the red one.'
            : q.finished > 1 && !held(q).length
              ? 'Not quite. Take another ribbon, or hold {a} at a tied end to lift it.'
              : 'Red is over the rug. Cross it there with gold: a star opens, and they fall asleep.',
        target: q => {
          redOver();
          if (!held(q).length) return next(q) || at(q.rugs[RUG]);
          const mine = q.ribbons[0].ends.findIndex(e => e.at === 'paw');
          if (mine >= 0) return at(q.posts[OVER.find(k => k !== q.ribbons[0].ends[1 - mine].post)]);
          const w = best();
          return w?.sleeps.length ? at(q.posts[w.id]) : { x: q.rugs[RUG].x, z: q.rugs[RUG].z };
        },
        done: q => q.rugs[RUG].asleep,
      },
      {
        key: 'lift',
        setup: () => (S.point = -1),
        text: 'Changed your mind? Hold {a} at a tied end to lift it again.',
        target: q => {
          const r = q.ribbons.find(k => k.state === 'done');
          return r && at(r.ends[0]);
        },
        done: (q, seen) => seen.lift > 0 || held(q).some(p => q.ribbons[p.end.r].lifted),
      },
    ],
  });
};
