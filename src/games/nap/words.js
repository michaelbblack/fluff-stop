// What the game says: the one sensible thing to do next, and how the day went.
import { guest } from './guests.js';
import { TASTE, bestSpots, fetches, theirSquares } from './plan.js';

const said = new WeakMap(); // the last spot pointed at, so that the mark does not wander while they walk
const KIND = { bunny: 'bunny', duck: 'duck', sheep: 'sheep', capybara: 'capybara' };
function why(S, g, t) {
  if (t.own === 3) return `Tuck ${g.name} here for three hearts`;
  if (t.gold.includes(0)) return `Tuck ${g.name} in this cosy gap`;
  const k = t.gold.map(id => guest(S, id))[0];
  if (k) return `Tuck ${g.name} in here and ${k.name} sleeps golden`;
  for (const id of t.L.beside)
    if (guest(S, id).species === g.species) return `Tuck ${g.name} in beside another ${KIND[g.species]}`;
  for (const id of t.L.beside) if (guest(S, id).species === 'sheep') return `Tuck ${g.name} in beside a soft sheep`;
  for (const id of t.L.near) if (guest(S, id).species === 'capybara') return `Tuck ${g.name} in near a warm capybara`;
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
      return { text: why(S, g, b.t), x: b.q.x, z: b.q.z, act: 'floor' };
    }
    const f = fetches(S, { ...p, lead: [] }, TASTE, avoid)[0];
    if (f) return { text: `No room for ${g.name}. Swap for ${f.g.name}`, x: f.P.x, z: f.P.z, act: 'high' };
    const P = S.porch.find(q => q.held);
    if (S.stay && !S.free) return { text: 'The quilt is full. Say good night together' };
    return P
      ? { text: `No room for ${g.name} yet. Back to the cushion`, x: P.x, z: P.z }
      : S.stay
        ? { text: `No room for ${g.name} now. They can go home from any cushion`, x: 7.6 * (p.x < 0 ? -1 : 1), z: -0.8 }
        : { text: 'A golden guest will make room soon' };
  }
  const { f, with: both } = errand(S, p, avoid);
  if (f) return { text: `Fetch ${f.g.name} the ${KIND[f.g.species]}`, x: f.P.x, z: f.P.z, act: 'high' };
  if (both)
    return { text: `Only ${both.g.name} fits now. Look for a spot together`, x: both.q.x, z: both.q.z, act: 'floor' };
  if (S.stay && !S.free) return { text: 'The quilt is full. Say good night together' };
  if (S.guests.some(k => k.at === 'asleep' && k.golden) && !S.stay)
    return { text: 'A golden guest will make room soon' };
  // nobody fits: the sleeper with the fewest hearts may like another spot
  const s = S.guests.filter(k => k.at === 'asleep' && !k.golden).sort((a, b) => a.hearts - b.hearts || a.id - b.id)[0];
  return s ? { text: `Cuddle ${s.name} awake to make room`, x: s.x, z: s.z, act: 'high' } : null;
}

const plural = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`,
  points = n => '+' + String(n).replace(/\B(?=(\d{3})+$)/g, ',');
const TIP = {
  pillow: 'Most two-heart sleepers missed a pillow. Try a sheep in the middle.',
  warm: 'Most two-heart sleepers missed a warm heart. One capybara warms everyone around it.',
  friend: 'Most two-heart sleepers missed a friend. Try two of a kind side by side.',
};
/** One thing to try next time, taken from what happened today. */
function tip(S) {
  if (S.tucks < 12) return 'Start next to somebody who is already asleep: neighbours make the hearts.';
  const [kind, n] = Object.entries(S.missed).sort((a, b) => b[1] - a[1])[0];
  if (n > 2) return TIP[kind];
  if (S.free) return 'Keep a few bunnies for the end: they fill the last single squares.';
  return S.dreams[3] > 5 ? 'Three hearts and snug all round: you two know how it is done.' : TIP.pillow;
}
// sewn onto the corner of the photograph when the quilt was full
const PATCH =
  '<b style="position:absolute;right:-1.1em;bottom:2.1em;width:5.6em;height:5.6em;border-radius:50%;display:grid;place-content:center;text-align:center;line-height:1.05;background:#ffcf5e;color:#5a2b1c;border:.28em solid #a53f6c;outline:.14em dashed #fff6e2;outline-offset:-.62em;rotate:9deg;box-shadow:0 .25em .6em rgba(60,20,40,.4)">Full<br>quilt!</b>';
/** Points carry a plus; everything else is a count. */
export function tally(S) {
  const best = Math.max(0, ...S.breaths),
    asleep = S.guests.filter(g => g.at === 'asleep').length;
  return {
    title: !S.tucks ? 'A quiet afternoon' : S.free ? 'Sweet dreams, everybody' : 'Not a square to spare!',
    caption: !asleep ? 'The quilt is ready for next time' : `${plural(asleep, 'guest')} in one big pile`,
    patch: S.free ? '' : PATCH,
    lines: [
      ['Guests tucked in', S.tucks],
      ['Sweetest dreams, three hearts', S.dreams[3]],
      ['Golden dreams, two hearts', S.dreams[2]],
      ['Rested guests', points(S.earned.gold)],
      [`Breaths (best: ${plural(best, 'heart')})`, points(S.earned.breath)],
      S.earned.full ? ['Full quilt', points(S.earned.full)] : ['Squares still free', S.free],
    ],
    left: [],
    note: tip(S),
  };
}
