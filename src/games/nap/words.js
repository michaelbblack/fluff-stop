// What the game says: the one sensible thing to do next, and how the day went.
import { heartRow } from '../../icons.js';
import { FULL, KINDS, PAY, givers } from './grid.js';
import { guest } from './guests.js';
import { TASTE, bestSpots, fetches, theirSquares } from './plan.js';

const said = new WeakMap(); // the last spot pointed at, so that the mark does not wander while they walk
const KIND = { bunny: 'bunny', duck: 'duck', sheep: 'sheep', capybara: 'capybara' };
const points = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
function why(S, g, { q, t }) {
  const pays = t.pays.reduce((a, k) => a + PAY[k.hearts], 0);
  if (pays) return `Tuck ${g.name} in here, no gap left: +${pays}`;
  if (t.own === 3) return `Tuck ${g.name} in here for three hearts`;
  const n = t.own === 2 ? 'two hearts' : 'a heart';
  const by = [...t.L.beside].map(id => guest(S, id).species);
  // one neighbour who gives both, or two who give one each
  if (t.own === 2 && new Set(Object.values(givers(g.species, q, t.L, id => guest(S, id))).filter(Boolean)).size > 1)
    return `Tuck ${g.name} in here for two hearts`;
  if (by.includes(g.species)) return `Tuck ${g.name} in beside another ${KIND[g.species]}: ${n}`;
  for (const s of ['sheep', 'capybara']) if (by.includes(s)) return `Tuck ${g.name} in beside a ${KIND[s]}: ${n}`;
  return `Tuck ${g.name} in here`;
}
/** Two pairs of empty paws never get the same errand: the nearer one keeps the best cushion, the other gets the best of the rest, sooner from the other side. */
function errand(S, p, avoid) {
  const o = S.players[1 - p.i],
    mine = fetches(S, p, TASTE, avoid);
  if (!mine.length || o.lead.length || o.work) return { f: mine[0] };
  const best = mine[0],
    theirs = fetches(S, o, TASTE, avoid)[0];
  if (theirs.P !== best.P) return { f: best };
  const far = q => Math.hypot(q.x - best.P.x, q.z - best.P.z),
    first = far(p) - far(o) || p.i - o.i;
  if (first < 0) return { f: best };
  const pull = f => f.s * (f.P.side === best.P.side ? 1 : 1.6);
  return { f: mine.slice(1).sort((a, b) => pull(b) - pull(a) || a.g.id - b.g.id)[0], with: best };
}
export function hint(S, i) {
  const p = S.players[i],
    g = guest(S, p.lead[0]),
    avoid = theirSquares(S, p);
  if (p.work || S.over) return null;
  if (g) {
    const all = bestSpots(S, g.species, p, TASTE, avoid, 60, g.id),
      was = said.get(p),
      old = was?.g === g.id && all.find(o => o.q.c === was.q.c && o.q.r === was.q.r && o.q.turn === was.q.turn),
      b = old && old.s > all[0].s * 0.7 ? old : all[0];
    if (b) {
      said.set(p, { g: g.id, q: b.q });
      return { text: why(S, g, b), x: b.q.x, z: b.q.z, act: 'floor' };
    }
    const f = fetches(S, { ...p, lead: [] }, TASTE, avoid)[0];
    if (f) return { text: `No room for ${g.name}. Swap for ${f.g.name}`, x: f.P.x, z: f.P.z, act: 'high' };
    const P = S.porch.find(q => q.held);
    if (S.stay && !S.free) return { text: 'The quilt is full. Say good night together' };
    return P
      ? { text: `No room for ${g.name} yet. Back to the cushion`, x: P.x, z: P.z }
      : S.stay
        ? { text: `No room for ${g.name} now. They can go home from any cushion`, x: 7.6 * (p.x < 0 ? -1 : 1), z: -0.8 }
        : { text: 'Somebody will get up soon and leave room' };
  }
  const { f, with: both } = errand(S, p, avoid);
  if (f) return { text: `Fetch ${f.g.name} the ${KIND[f.g.species]}`, x: f.P.x, z: f.P.z, act: 'high' };
  if (both)
    return { text: `Only ${both.g.name} fits now. Look for a spot together`, x: both.q.x, z: both.q.z, act: 'floor' };
  if (S.stay && !S.free) return { text: 'The quilt is full. Say good night together' };
  if (S.guests.some(k => k.at === 'asleep' && k.paid) && !S.stay)
    return { text: 'Somebody will get up soon and leave room' };
  // nobody fits: the sleeper with the fewest hearts may like another spot
  const s = S.guests.filter(k => k.at === 'asleep' && !k.paid).sort((a, b) => a.hearts - b.hearts || a.id - b.id)[0];
  return s ? { text: `Cuddle ${s.name} awake to make room`, x: s.x, z: s.z, act: 'high' } : null;
}

const plural = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`,
  GIVER = { friend: 'one of their own kind', pillow: 'a sheep', warm: 'a capybara' };
/** The one thing that would have brought the most today, with what it was worth. */
function tip(S) {
  if (S.tucks < 6) return `Leave no gap beside a guest and they pay: ${PAY[0]} points, or ${PAY[3]} with three hearts.`;
  const waiting = S.guests.filter(g => g.at === 'asleep' && !g.paid),
    ideas = KINDS.map(k => {
      const n = S.missed[k];
      return [n * (PAY[3] - PAY[2]), `With ${GIVER[k]} beside them, ${plural(n, 'guest')} would have paid`];
    });
  ideas.push([
    waiting.reduce((a, g) => a + PAY[g.hearts], 0),
    `Without the gaps beside them, the last ${plural(waiting.length, 'guest')} would have paid`,
  ]);
  if (S.free) ideas.push([FULL, 'A full quilt would have paid']);
  const [pts, text] = ideas.sort((a, b) => b[0] - a[0])[0];
  return pts
    ? `${text} ${points(pts)} more.`
    : `${S.pays[3]} guests with all three hearts. You two know how it is done.`;
}
// sewn onto the corner of the photograph when the quilt was full
const PATCH =
  '<b style="position:absolute;right:-1.1em;bottom:2.1em;width:5.6em;height:5.6em;border-radius:50%;display:grid;place-content:center;text-align:center;line-height:1.05;background:#ffcf5e;color:#5a2b1c;border:.28em solid #a53f6c;outline:.14em dashed #fff6e2;outline-offset:-.62em;rotate:9deg;box-shadow:0 .25em .6em rgba(60,20,40,.4)">Full<br>quilt!</b>';
/** Every line ends in points, and together they are the score. */
export function tally(S) {
  const paid = S.pays.reduce((a, n) => a + n);
  return {
    title: !S.tucks ? 'A quiet afternoon' : S.free ? 'Sweet dreams, everybody' : 'Not a gap to be seen!',
    caption: !paid ? 'The quilt is ready for next time' : `${plural(paid, 'guest')} had a good nap`,
    patch: S.free ? '' : PATCH,
    lines: [
      ...[3, 2, 1, 0].map(k => [
        `${heartRow(k)} ${plural(S.pays[k], 'guest')} × ${PAY[k]}`,
        points(S.pays[k] * PAY[k]),
      ]),
      ['Full quilt', points(S.earned.full)],
    ],
    left: [],
    roomy: true,
    note: tip(S),
  };
}
