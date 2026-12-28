// The days the title screen plays by itself (src/attract-days.js), without a browser: three stars at least and never above the lantern,
// scenes that cut nothing in half, words that come true. node tools/attract-days.mjs [garden] [verbose]
import {
  ATTRACT,
  HOLD,
  WORDS,
  attractDays,
  botsOf,
  createTeller,
  lengthOf,
  sceneAt,
  setupOf,
  skipTo,
} from '../src/attract-days.js';
import { LEVEL as L, SPAS, setLevel } from '../src/level.js';
import { DT, createSim, step } from '../src/sim.js';

const args = process.argv.slice(2),
  loud = args.includes('verbose'),
  only = args.find(a => a !== 'verbose');
const CLEAR = 3.4, // seconds a picture has before a cut
  READ = 3.9, // seconds a line stands at least
  LONG = 62, // letters: one line on a television
  STALE = 0.5, // seconds a line may stand after it has stopped being true
  // seconds before closing by which the last points come. In the Square nothing is left to win once all postcards are full
  LAST = g => (g === 'square' ? 8.1 : 14);
// when a line about how things stand is wrong, worked out here once more and not taken from the days
const at = (S, state) => S.guests.filter(g => g.state === state),
  WRONG = [
    [/^The camera waits/, S => at(S, 'spot').length >= 4],
    [/^Five lanterns glow/, S => S.trail.lit !== 5],
    [/^No photos yet/, S => S.garland.open || S.garland.hung.filter(Boolean).length >= 9],
    [/^Before the fair/, S => S.garland.open],
    [/^Until then/, S => S.sunlight.phase === 'here'],
    [/^The sun is on its way/, S => S.sunlight.phase !== 'coming'],
    [/^Three friends/, S => !at(S, 'spot').some(g => g.friends)],
    [/^Steam rings/, S => !S.guests.some(g => g.steam >= 1)],
    [
      /postcard (only|still) needs/,
      (S, text) => {
        const c = S.tour.cards.find(c => Object.keys(c).length < 5),
          names = text.match(/needs a (.*)\./)[1].split(' and a ');
        return !c || Object.keys(c).length + names.length !== 5 || names.some(n => c[n.split(' ').at(-1)]);
      },
    ],
  ];
let failed = 0;
const ok = (name, v) => {
  if (!v) failed++;
  if (!v || loud) console.log(v ? 'ok  ' : 'FAIL', name);
};
/** A whole day the way the screen plays it: scenes tick by tick, the time between them in slices. */
function watch(d, slice = 120) {
  setLevel(d.garden);
  const S = createSim(setupOf(d)),
    bots = botsOf(),
    teller = createTeller(d),
    out = { S, lines: [], photos: [], counting: [], hearts: 0, hidden: 0, ms: 0, worst: 0, stale: {}, last: 0 };
  let score = 0;
  const note = e => e.type === 'photo' && out.photos.push({ t: S.time, trio: !!S.photos.at(-1).more?.friends });
  d.scenes.forEach(([from, to], n) => {
    const start = S.time;
    for (let there = false; !there;) {
      const t = performance.now();
      there = skipTo(S, bots, from, slice, note);
      const ms = performance.now() - t;
      out.ms += ms;
      out.worst = Math.max(out.worst, ms);
    }
    out.hidden += S.time - start;
    if (n && S.photo.t !== null) out.counting.push(from);
    while (!S.over && sceneAt(d, S.time) !== -1) {
      step(S, [bots[0](S), bots[1](S)]);
      S.events.forEach(note);
      out.hearts += S.events.filter(e => e.type === 'heartDown').length;
      const text = teller.tell(S, S.events),
        was = out.lines.at(-1);
      S.events.length = 0;
      if (S.score !== score) out.last = S.time;
      score = S.score;
      if (WRONG.some(([q, wrong]) => q.test(text) && wrong(S, text))) out.stale[text] = (out.stale[text] || 0) + DT;
      if (text && (was?.text !== text || was.n !== n)) out.lines.push({ n, text, from: S.time, to: S.time });
      else if (text) was.to = S.time;
    }
    if (!S.over && S.photo.t !== null) out.counting.push(to);
  });
  return out;
}
const seen = new Set(),
  cast = new Set();
let ms = 0,
  hidden = 0,
  worst = 0;
for (const garden of only ? [only] : SPAS) {
  const days = attractDays(garden) || [];
  ok(`${garden}: two or three days`, days.length === 2 || days.length === 3);
  ok(`${garden}: other animals every time`, new Set(days.map(d => [...d.traits].sort().join())).size === days.length);
  for (const d of days) {
    const r = watch(d),
      { S, lines, photos } = r,
      stars = L.stars.filter(s => S.score >= s).length,
      name = `${garden} ${d.traits.join(' and ')}:`;
    d.traits.forEach(t => cast.add(t));
    ms += r.ms;
    hidden += r.hidden;
    worst = Math.max(worst, r.worst);
    console.log(
      `${name} ${S.score}, ${stars} stars, ${lengthOf(d).toFixed(1)} s, ${r.hidden.toFixed(0)} s out of sight in ${r.ms.toFixed(0)} ms`,
    );
    if (loud) for (const l of lines) console.log(`     ${l.from.toFixed(1)} to ${l.to.toFixed(1)}  ${l.text}`);
    ok(`${name} three stars or four`, stars >= 3);
    ok(`${name} the golden lantern is left to the players`, S.score < L.lantern);
    ok(`${name} 70 to 80 seconds`, lengthOf(d) >= 70 && lengthOf(d) <= 80);
    ok(`${name} from opening to closing`, d.scenes[0][0] === 0 && d.scenes.at(-1)[1] === S.dayLength && S.over);
    ok(`${name} no cut while the camera counts ${r.counting}`, !r.counting.length);
    const cuts = d.scenes.map(q => q[1]),
      short = photos.filter(p => sceneAt(d, p.t) >= 0 && cuts.some(c => c >= p.t && c - p.t < CLEAR)).map(p => p.t);
    ok(`${name} every picture has its moment ${short}`, !short.length);
    ok(
      `${name} a picture in the plan's scene or the last`,
      photos.some(p => sceneAt(d, p.t) === 2),
    );
    ok(
      `${name} something to win until the end, not only until ${r.last.toFixed(1)}`,
      S.dayLength - r.last < LAST(garden),
    );
    for (const l in r.stale) ok(`${name} "${l}" is wrong for ${r.stale[l].toFixed(1)} s`, r.stale[l] <= STALE);
    ok(`${name} nobody loses a heart on screen`, !r.hearts);
    for (let n = 0; n < 3; n++) {
      const mine = lines.filter(l => l.n === n).length;
      ok(`${name} scene ${n + 1} has one to three lines, not ${mine}`, mine > 0 && mine <= 3);
    }
    for (const l of lines) {
      seen.add(l.text);
      ok(`${name} time to read "${l.text}"`, l.to - l.from >= READ);
      ok(`${name} one line: "${l.text}"`, l.text.length <= LONG);
      const after = photos.filter(p => p.t > l.from);
      if (l.text.startsWith('One last photo')) ok(`${name} it really was the last photo`, after.length === 1);
      if (l.text.startsWith('Three friends')) ok(`${name} the three friends get their photo`, after[0]?.trio);
    }
    // the same day in other slices, and after other gardens: nothing may depend on how it was played
    setLevel('nap');
    createSim();
    ok(`${name} the same every time`, watch(d, 7).S.score === S.score);
  }
}
if (!only) {
  ok(
    'the three real cats all play',
    ['bee', 'pj', 'kiko'].every(t => cast.has(t)),
  );
  const idle = Object.values(WORDS)
    .flat(2)
    .filter(q => typeof q.text === 'string' && !seen.has(q.text));
  ok(`every line is used ${idle.map(q => q.text)}`, !idle.length);
  ok(
    'no garden too many',
    Object.keys(ATTRACT).every(g => SPAS.includes(g)),
  );
}
console.log(
  `Out of sight: ${(ms / hidden).toFixed(2)} ms for a second of the day, at most ${worst.toFixed(1)} ms for two of them. ${HOLD} s for the score.`,
);
console.log(failed ? `${failed} failed` : 'All good');
process.exit(failed ? 1 : 0);
