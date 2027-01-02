// What the day came to.
import { EARLY } from './rules.js';
import { BALL, CUDDLE, DUO, VISIT, WHOLE } from './friends.js';

export function tally(S) {
  const n = S.finished,
    of = S.book.length,
    placed = S.placed.reduce((a, q, i) => a + q * BALL[i], 0),
    whole = S.friends.filter(f => f.done).reduce((a, f) => a + WHOLE[f.species], 0),
    could = S.friends.filter(f => f.done).reduce((a, f) => a + 2 * VISIT[f.species], 0),
    left = [];
  const waiting = S.friends.filter(f => !f.done);
  const missed = S.book.slice(S.finished).length;
  if (missed)
    left.push([
      missed === 1 ? 'One friend still a heap of snow' : `${missed} friends still to build`,
      waiting.length ? `+${rest(S)}` : '',
    ]);
  const shut = 2 * n - S.visits;
  if (shut > 0)
    left.push([
      S.roads.some(R => R.ever)
        ? `${shut} visitor${shut > 1 ? 's' : ''} found the path snowed in`
        : 'No green path to a gate yet, for visitors',
      `+${could - S.visitPts}`,
    ]);
  if (S.cuddles < n)
    left.push([
      `Cuddles for ${n - S.cuddles} awake friend${n - S.cuddles > 1 ? 's' : ''}`,
      `+${(n - S.cuddles) * CUDDLE}`,
    ]);
  const alone = S.placed[2] - S.duos;
  if (alone > 0) left.push([`${alone} big ball${alone > 1 ? 's' : ''} pushed alone. Two make it`, `+${alone * DUO}`]);
  const lines = [
    [`${n} of ${of} snow friends awake${S.cat?.done ? ', and a snow cat' : ''}`, `+${whole}`],
    [`${S.placed[0]} small, ${S.placed[1]} medium, ${S.placed[2]} large balls`, `+${placed}`],
  ];
  if (S.visits) lines.push([`${S.visits} visitor${S.visits > 1 ? 's' : ''} came down an open path`, `+${S.visitPts}`]);
  if (S.duos) lines.push([`${S.duos} big one${S.duos > 1 ? 's' : ''} pushed home together`, `+${S.duos * DUO}`]);
  // six lines at most: on a day with everything the gifts share a line with the cuddles
  const full = S.extra && S.cuddles && lines.length + (S.early ? 1 : 0) > 4;
  if (S.cuddles) lines.push([full ? 'Cuddles and gifts' : 'Cuddles', `+${S.cuddles * CUDDLE + (full ? S.extra : 0)}`]);
  if (S.early) lines.push([`Done with ${clock(S.early / EARLY)} to spare`, `+${S.early}`]);
  if (S.extra && !full) lines.push(['From your gifts', `+${S.extra}`]);
  return {
    title: S.cat?.done
      ? 'Everybody, and a cat!'
      : n >= of
        ? 'Everybody is here!'
        : n >= 8
          ? 'What a crowd'
          : n >= 4
            ? 'New friends'
            : 'A snowy start',
    caption: n ? `${S.cat?.done ? 13 : n} snow friend${n > 1 ? 's' : ''} by the pond` : 'First tracks in the snow',
    lines,
    left: left.slice(0, 3),
    note:
      S.waste > 25 && n < of
        ? `${Math.round(S.waste)} m² of snow went flat under balls that had stopped growing. Old green trails are the way to bring them home.`
        : n > 1 && S.visits < n
          ? 'Whenever a friend wakes, every green path from gate to pond brings a visitor. Roll one free again after each cloud.'
          : '',
  };
}
const clock = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
// what the unfinished ones on show were still worth
function rest(S) {
  return S.friends
    .filter(f => !f.done)
    .reduce((a, f) => a + WHOLE[f.species] + f.slots.reduce((q, s) => q + (s.on ? 0 : BALL[s.size]), 0), 0);
}
