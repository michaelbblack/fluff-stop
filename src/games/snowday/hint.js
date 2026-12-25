// "What next?" in plain words, for somebody who asks or has come to a halt.
import { dist } from '../common.js';
import { WAYS, missing, options } from './choices.js';
import { SIZES, ballOf, growing } from './balls.js';
import { NAMED } from './friends.js';
import { whitest } from './plan.js';

const name = f => NAMED[f.species].toLowerCase();
export function hint(S, i) {
  const p = S.players[i],
    b = ballOf(S, p),
    pet = S.friends.find(f => f.done && !f.cuddled && dist(f, p) < 3);
  const at = (text, q, act = 'floor') => ({ text, x: q.x, z: q.z, act });
  if (b) {
    if (b.by[0] !== i) return at('Lovely. Keep pushing together', b);
    if (b.size < 0) return at('Keep rolling over white snow until it chimes', whitest(S, b));
    const D = missing(S, i),
      d = D.filter(q => q.size === b.size && (!q.by || q.by.b === b)).sort(
        (a, c) => a.ahead * 9 + dist(a.f, b) - c.ahead * 9 - dist(c.f, b),
      )[0];
    if (growing(b)) return at(`Roll on over white snow until it is ${SIZES[b.goal]}`, whitest(S, b));
    if (d && !d.ahead) return at(`Push this ball to the ${name(d.f)} and let go`, d.f, 'high');
    // what is wanted right now first, and only then what comes on top later
    const more = D.filter(q => q.size > b.size && !q.by),
      now = more.filter(q => !q.ahead),
      up = Math.min(...(now.length ? now : more).map(q => q.size));
    if (up < 3) return { text: `Make this one bigger. Somebody needs a ${SIZES[up]} ball` };
    if (d) return at(`Leave this ball beside the ${name(d.f)}. It hops on when its turn comes`, d.f, 'high');
    return { text: 'Nobody needs this one yet. Let go and leave it for later' };
  }
  // paths only mean something once a friend has woken; before that it is about balls
  const { list } = options(S, i, { ...WAYS, heavy: 13, hands: 2 }),
    q = pet ? null : list.find(k => !k.lane || (S.finished > 0 && p.pats > 0));
  if (pet) return at(`Give the ${name(pet)} a cuddle`, pet, 'high');
  if (!q) return { text: S.cloud ? 'More snow is on its way. Wait for the cloud' : 'Look for a patch of white snow' };
  // until the first friend has woken, the quick win: a small ball, and not the same friend for both
  if (q.do === 'make' && !S.finished) {
    const easy = missing(S, i)
      .filter(d => !d.by && !d.ahead)
      .sort((a, c) => a.size - c.size || a.f.id - c.f.id);
    const small = easy.filter(d => d.size === easy[0].size),
      d = small[i % small.length];
    if (d) return at(`Roll a ${SIZES[d.size]} ball here for the ${name(d.f)}`, whitest(S, p));
  }
  const ball = S.balls.find(k => k.id === q.b);
  if (q.do === 'help') return at('Help push the big ball. Two are much faster', ball);
  if (q.do === 'cuddle') return at(`Give the ${name(q.f)} a cuddle`, q.f, 'high');
  if (q.do === 'bring') return at(`Push this ball to the ${name(q.d.f)}`, ball);
  if (q.do === 'grow') return at(`Roll this ball bigger for the ${name(q.d.f)}`, ball);
  if (q.lane) {
    const ever = S.roads.some(R => R.ever);
    return at(
      ever
        ? 'Roll the next ball from the gate: visitors need a green path'
        : 'Roll from the gate to the pond. A green path brings visitors',
      { x: q.lane * 7.4, z: 0 },
    );
  }
  if (q.d.size && !p.grew) return at(`Roll a ball here. After the chime, make it ${SIZES[q.d.size]}`, whitest(S, p));
  return at(`Roll a ${SIZES[q.d.size]} ball here for the ${name(q.d.f)}`, whitest(S, p));
}
