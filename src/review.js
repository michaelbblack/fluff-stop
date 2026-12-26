// What the results page says about a day: what the next star would have taken, and which step kept guests the longest.
import { RULES } from './sim/rules.js';

const STARS = ['the first star', 'the second star', 'the third star', 'the fourth star', 'the golden lantern'];

// usual: seconds a guest spends at each step on an ordinary day, from simulated pairs in all seven gardens.
// slack: how much longer than that is worth a mention
export const STEPS = [
  {
    key: 'wait',
    from: 'arrive',
    to: 'soak',
    usual: 12,
    text: 'waiting for a bath',
    tip: 'Start the next bath while others soak or dry.',
  },
  {
    key: 'pool',
    from: 'ready',
    to: 'out',
    usual: 3,
    text: 'ready but still in the pool',
    tip: 'Lead them out as soon as they glow.',
  },
  {
    key: 'wet',
    from: 'out',
    to: 'dry1',
    usual: 17,
    text: 'wet before they were dry',
    tip: 'Dry them before starting something new.',
  },
  {
    key: 'photo',
    from: 'dry1',
    to: 'photo',
    usual: 24,
    text: 'dry, waiting for a crown or a photo',
    tip: 'Have crowns ready, or take the photo with fewer.',
  },
];
const SLACK = 6,
  FEWEST = 3; // guests, before an average means anything

const fmt = n => Math.round(n).toLocaleString('en-US');

/** The step that ran furthest past its usual time, or null when none did by much. */
export function slowest(served) {
  if (served.length < FEWEST) return null;
  let worst = null;
  for (const s of STEPS) {
    const times = served.filter(g => g[s.from] != null && g[s.to] != null).map(g => g[s.to] - g[s.from]);
    if (times.length < FEWEST) continue;
    const mean = times.reduce((a, b) => a + b, 0) / times.length,
      over = mean - s.usual;
    if (over >= SLACK && over > (worst?.over ?? 0)) worst = { ...s, mean, over };
  }
  return worst;
}

export function reviewDay(S, { stars, lantern }) {
  const n = S.served.length,
    sum = k => S.served.reduce((a, g) => a + (g.parts[k] || 0), 0),
    hearts = n * 3 * RULES.heart - sum('hearts'),
    glow = n * RULES.perfect - sum('perfect'),
    trios = n * RULES.group[3] - sum('group'),
    extras = hearts + glow + trios,
    goals = [...stars, lantern],
    i = goals.findIndex(g => S.score < g),
    missed = [
      [hearts, 'hearts'],
      [glow, 'pool glow'],
      [trios, 'photos of three'],
    ].filter(m => m[0] > 0),
    out = {
      more: 0,
      next: '',
      slow: '',
      missed: missed.length ? `Points missed: ${missed.map(([v, t]) => `${fmt(v)} for ${t}`).join(', ')}.` : '',
    };
  if (i < 0) return out;
  const gap = goals[i] - S.score;
  if (!n) out.next = `Send guests home happy to reach ${STARS[i]}.`;
  else {
    out.more = Math.ceil(gap / (S.score / n));
    out.next = `About ${out.more} more guest${out.more > 1 ? 's' : ''} would have reached ${STARS[i]}${extras >= gap ? '. So would the points you missed.' : '.'}`;
  }
  const s = slowest(S.served);
  if (s) out.slow = `Guests spent ${Math.round(s.mean)} seconds ${s.text}. About ${s.usual} is usual. ${s.tip}`;
  else if (n >= FEWEST)
    out.slow = 'No step kept guests long. Pick your next job while you’re still holding A on this one.';
  return out;
}
