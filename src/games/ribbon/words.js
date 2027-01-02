// What to say: the next sensible thing for somebody who asks, and the page at the end of the night.
import { endFor } from './rules.js';
import { firstEnd, mender, planFor } from './plan.js';
import { PTS as SMALL, UNIT } from './sky.js';
const PTS = Object.fromEntries(Object.entries(SMALL).map(([k, v]) => [k, v * UNIT]));
const names = (S, k) =>
  S.rugs[k].guests.length
    ? S.rugs[k].guests.map(id => S.guests.find(g => g.id === id).name).join(' and ')
    : S.cast[k][2] + ' and ' + S.cast[k][5];
const thought = new WeakMap(); // the plan behind a hint, kept until something changes
function planned(S, i) {
  const { r: id, e } = S.players[i].end,
    r = S.ribbons[id],
    o = r.ends[1 - e],
    mate = o.at === 'paw' && S.players[o.p],
    // two people with an end each get one plan between them, and a post each
    ours = mate && mate.aim === null,
    sig = [id, ours ? '' : e, o.at, o.at === 'post' ? o.post : mate && mate.aim, S.finished].join(),
    l = mind(S),
    k = ours ? 2 : i;
  if (l[k]?.sig !== sig) l[k] = { sig, plan: ours ? firstEnd(S, r, 0) : planFor(S, r, e) };
  const plan = l[k].plan;
  return ours && e && plan ? { ...plan, id: plan.to } : plan;
}
function mind(S) {
  let l = thought.get(S);
  if (!l) thought.set(S, (l = [null, null, null]));
  return l;
}
/** Every new ribbon is out: is there an end that would do better elsewhere? A different one for each of them. */
function better(S, i) {
  const l = mind(S);
  l.mend ||= mender(20);
  const found = l.mend(S, 6),
    list = S.rugs.filter(k => k.here && !k.asleep),
    up = list[Math.min(i, list.length - 1)];
  if (!found) {
    if (!up) return S.rugs.every(k => k.asleep) ? { text: 'Everybody is asleep. How about more stars?' } : null;
    const at = { x: up.x, z: up.z, act: 'floor' };
    // two people asking about the same pair: the second only needs to see where
    return i && list.length < 2
      ? { text: `Look for ${up.c1} and ${up.c2} here`, ...at }
      : { text: `${names(S, up.id)} are awake. They want ${up.c1} across ${up.c2}`, ...at };
  }
  const w = found[i] || found[0];
  if (!w || S.ribbons[w.r].state !== 'done') return null;
  const E = S.ribbons[w.r].ends[w.e];
  return {
    text: `Lift this end of the ${S.ribbons[w.r].color} ribbon, for a better place`,
    x: E.x,
    z: E.z,
    act: 'high',
  };
}
/** The spools with an end to take, as this player would go for them. */
function spools(S, p) {
  const at = endFor(S, p),
    v = q => (at && S.ribbons[at.r].stand === S.stands.indexOf(q) ? -99 : 0) - half(S, q) * 30 + away(p, q);
  return S.stands.filter(q => S.ribbons[q.ribbon]?.ends.some(e => e.at === 'stand')).sort((a, b) => v(a) - v(b));
}
/** One end, one player: whoever is nearer is sent there, and the other one to the next spool, if there is one. */
function spoolFor(S, i) {
  const p = S.players[i],
    o = S.players[1 - i],
    l = spools(S, p),
    q = l[0];
  // somebody who has been standing about for ages does not keep a spool to themselves
  if (!q || o.end || o.stood > 20) return q;
  const free = S.ribbons[q.ribbon].ends.filter(e => e.at === 'stand').length,
    first = away(p, q) - away(o, q) || i - (1 - i);
  return free > 1 || first < 0 || spools(S, o)[0] !== q ? q : l[1];
}
export function hint(S, i) {
  const p = S.players[i];
  if (p.end) {
    const w = planned(S, i),
      r = S.ribbons[p.end.r];
    if (!w) return { text: 'Tie your end at any post' };
    const round = r.bends.length && r.bends[p.end.e ? r.bends.length - 1 : 0].post === w.via;
    if (w.via >= 0 && !round)
      return {
        text: 'Walk round this post, so the ribbon bends',
        x: S.posts[w.via].x,
        z: S.posts[w.via].z,
        act: 'high',
      };
    return {
      text: w.sleeps.length ? `Tie your end here, for ${names(S, w.sleeps[0])}` : 'Tie your end at this post',
      x: S.posts[w.id].x,
      z: S.posts[w.id].z,
      act: 'high',
    };
  }
  const q = spoolFor(S, i);
  if (q) {
    const r = S.ribbons[q.ribbon];
    return {
      text: half(S, q) ? `Take the other ${r.color} end` : `Take a ${r.color} end`,
      x: q.x,
      z: q.z,
      act: 'high',
    };
  }
  if (S.dayLength - S.time > 20) {
    const w = better(S, i);
    if (w) return w;
  }
  if (S.bell.open) return { text: 'Happy with it? Ring the bell', x: S.bell.x, z: S.bell.z, act: 'high' };
  const rug = S.rugs.find(k => k.here && !k.asleep && !k.petted);
  if (rug) return { text: `Pet ${names(S, rug.id)}, they are still awake`, x: rug.x, z: rug.z };
  if (spools(S, p).length) return null; // the other one is nearer
  if (S.nextIn > 0) return { text: 'The next ribbon comes out in a moment' };
  return { text: 'Only the end in the other paws is left to tie' };
}
const away = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const half = (S, q) => (S.ribbons[q.ribbon].state === 'loose' ? 1 : 0);
export function tally(S) {
  const k = S.sky,
    n = S.posts.length - k.lit.length,
    up = S.rugs.filter(q => !k.asleep.includes(q.id)),
    lines = [
      [`${k.asleep.length} of ${S.rugs.length} pairs asleep`, k.asleep.length * PTS.pair],
      [`${k.stars.length} star${k.stars.length === 1 ? '' : 's'} open`, k.stars.length * PTS.star],
      [`${k.lit.length} of ${S.posts.length} lanterns lit`, k.lit.length * PTS.lantern],
    ],
    left = [];
  if (S.early) lines.push(['An early night', S.early]);
  if (up.length)
    left.push([
      `${names(S, up[0].id)}${up.length > 1 ? ` and ${up.length - 1} more pair${up.length > 2 ? 's' : ''}` : ''}, still awake`,
      up.length * PTS.pair,
    ]);
  if (n) left.push([`${n} dark lantern${n > 1 ? 's' : ''}`, n * PTS.lantern]);
  if (k.buds.length)
    left.push([`${k.buds.length} star${k.buds.length > 1 ? 's' : ''} without room to open`, k.buds.length * PTS.star]);
  return {
    title: !k.stars.length ? 'A quiet night' : up.length ? 'What a lovely sky' : 'Everybody is asleep',
    caption: !k.stars.length
      ? 'The stars are waiting'
      : `${k.stars.length} star${k.stars.length === 1 ? '' : 's'} over the garden`,
    lines,
    left,
    note: k.buds.length
      ? 'A star needs a little sky of its own, away from posts and other stars.'
      : 'Every ribbon can be lifted and tied again until the bell.',
  };
}
