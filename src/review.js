// What the results page says about a day: what the next star would have taken, and which step kept guests the longest.
import { planHere } from './plans/index.js';
import { secsOf } from './sim/friends.js';

const STARS = ['the first star', 'the second star', 'the third star', 'the fourth star', 'the golden lantern'];

// usual: seconds a guest spends at each step on an ordinary day, from simulated pairs in all seven gardens.
// slack: how much longer than that is worth a mention. A plan can put its own words and numbers over these with
// tips: { photo: { usual, text, tip }, pool: null }: null when that wait is part of the plan.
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
    tip: 'Lead them out as soon as they are ready.',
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
const SOONER = 4, // seconds: a later start than that made a difference
  SLACK = 6,
  FEWEST = 3; // guests, before an average means anything

const fmt = n => Math.round(n).toLocaleString('en-US');

/** Why this one of three different animals is the slow one. A red panda or a bunny never is. */
const SLOW = {
  capybara: 'capybaras bathe the longest',
  sheep: 'sheep take the longest to dry',
  duck: 'ducks take their time to dry',
};
/** One line about the first scarf trio that went home in different pictures: what to do next time. Nothing if none did. */
export function partedTrio(S) {
  const id = Object.keys(S.friends || {}).find(k => S.friends[k].split);
  if (!id) return '';
  const all = [...S.served, ...S.leftovers].filter(g => g.friends === +id),
    from = g => g.soak ?? Infinity,
    first = Math.min(...all.map(from)),
    home = g => g.photo ?? Infinity,
    slow = all.reduce((a, g) => (secsOf(g) > secsOf(a) ? g : a)),
    late = all.reduce((a, g) => (home(g) > home(a) ? g : a));
  // only if the slow one is who was missing, and could have started sooner
  return SLOW[slow.species] && home(slow) > Math.min(...all.map(home)) && from(slow) > first + SOONER
    ? `Next time, start ${slow.name} first: ${SLOW[slow.species]}.`
    : `Next time, wait for ${late.name}: the scarf trio wants one picture.`;
}

/** The step that ran furthest past its usual time, or null when none did by much. */
export function slowest(served) {
  if (served.length < FEWEST) return null;
  let worst = null;
  const own = planHere().tips || {};
  for (const step of STEPS) {
    if (own[step.key] === null) continue;
    const s = { ...step, ...own[step.key] };
    // friends wait for one another, and that is no fault of anybody's (sim/friends.js)
    const times = served
      .filter(g => g[s.from] != null && g[s.to] != null && !(step.key === 'photo' && g.friends))
      .map(g => g[s.to] - g[s.from]);
    if (times.length < FEWEST) continue;
    const mean = times.reduce((a, b) => a + b, 0) / times.length,
      over = mean - s.usual;
    if (over >= SLACK && over > (worst?.over ?? 0)) worst = { ...s, mean, over };
  }
  return worst;
}

export function reviewDay(S, { stars, lantern }) {
  const P = planHere(),
    n = S.served.length,
    hearts = n * 3 * P.pay.heart - S.served.reduce((a, g) => a + g.parts.hearts, 0),
    goals = [...stars, lantern],
    i = goals.findIndex(g => S.score < g),
    // what else the plan could have paid today, dearest first
    missed = [[hearts, 'hearts'], ...(P.missed?.(S) || [])].filter(m => m[0] > 0).sort((a, b) => b[0] - a[0]),
    extras = missed.reduce((a, m) => a + m[0], 0),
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
  // a day that mostly missed what this garden is about: say that first, not 'more guests'
  if (missed.length && missed[0][1] !== 'hearts')
    out.next = P.next?.(S, { gap: fmt(gap), star: STARS[i], fmt }) || out.next;
  const s = slowest(S.served),
    praise = typeof P.praise === 'function' ? P.praise(S) : P.praise;
  if (s) out.slow = `Guests spent ${Math.round(s.mean)} seconds ${s.text}. About ${s.usual} is usual. ${s.tip}`;
  else if (n >= FEWEST && praise !== null)
    out.slow = praise || 'No step kept guests long. Pick your next job while you’re still holding A on this one.';
  // one line of advice is plenty, and this one is about somebody they met today
  out.slow = partedTrio(S) || out.slow;
  return out;
}
