// How fast each person does each job. Everybody is good at something and not so good at something else.
import { LEVEL as L } from '../level.js';
import { APRON_EXTRA, GIFT, HANDS, RULES, SPECIES, TRAITS, timeOf } from './rules.js';

const DRYING = new Set(['towel', 'dryer', 'brush']);

/** The person's own speed at a job, apart from aprons and zoomies. 1 is ordinary. */
export function knack(p, job) {
  const own = TRAITS[p?.trait]?.pace;
  if (!own) return 1;
  if (p.trait === 'patches' && !L.flowers.length && DRYING.has(job)) return GIFT.dry;
  return own[job] ?? (HANDS.has(job) ? (own.hands ?? 1) : 1);
}

/** How fast p does a job right now. Good things add up rather than multiply, so no pairing runs away with the day. */
export function rate(p, job, role) {
  const k = knack(p, job),
    extra =
      (role ? APRON_EXTRA : 0) +
      (p.buff > 0 ? (p.trait === 'kiko' ? GIFT.zoomWork : 0.22) : 0) +
      (p.power > 0 ? RULES.powerWork : 0);
  return k >= 1 ? k + extra : k * (1 + extra);
}

/** Seconds a knack took off a job of this length. */
export const spared = (p, job, secs, role) => {
  const k = knack(p, job);
  if (k <= 1) return 0;
  const base = 1 + (role ? APRON_EXTRA : 0);
  return secs / base - secs / (base + k - 1);
};

/** How long a fire lasts that p has lit. */
export const embers = p => (p.role === 'herbalist' ? GIFT.embers : 1);
export const brewRate = p => (p ? rate(p, 'brew', p.role === 'herbalist') : 1);
/** Where nobody holds a towel, whoever seats a guest decides how soon they are dry. */
export const dryerRate = p => rate(p, 'dryer', p.role === 'fluffer');
export const dryerTime = g => SPECIES[g.species].dry * timeOf('dryer');
