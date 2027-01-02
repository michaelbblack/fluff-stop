// Starfish Bay: the sea is the bath. It comes up the sand five times a day, further or less far, and the same wave is toes-deep on
// its highest row, tummy-deep one row lower and chin-deep below that. Where somebody sits is what pays.
import { LEVEL as L } from '../../level.js';
import { ev, guestById } from '../../sim/events.js';
import { cap, followersOf, soothe } from '../../sim/guests.js';
import { DT } from '../../sim/rules.js';
import { dryerRate, rate } from '../../sim/gifts.js';
import { startWork } from '../../sim/actions.js';

export const LIKES = { bunny: 1, panda: 2, sheep: 2, duck: 3, capybara: 3 }, // which depth is just right
  DEPTH = ['', 'toes', 'tummy', 'chin'],
  RIGHT = 150;
// The sea stands high from each of these times for STAND seconds. It takes UP to get there and DOWN to go out again.
export const HIGH = [36, 76, 116, 156, 196],
  UP = 6,
  STAND = 7,
  DOWN = 8,
  DIG = 4.5;
export const LOW = 5.9; // where the edge of the water rests in between
// How far up each of the five comes: the row it just reaches. Never two in a row that have something for everybody.
const DAYS = [
  [2, 4, 1, 3, 2],
  [2, 3, 1, 4, 2],
  [2, 4, 2, 3, 1],
  [2, 3, 2, 4, 1],
];
const hash = book => book.slice(0, 12).reduce((a, g) => (a * 31 + g[2].length * 7 + g[2].charCodeAt(0)) % 9973, 7);
export const topsOf = book => DAYS[hash(book) % DAYS.length];
export const rowZ = r => L.sand.rows[r - 1],
  edgeAt = top => rowZ(top) - 0.55;
const smooth = u => u * u * (3 - 2 * u);
/** Where the edge of the water is at this time of the day: the smaller z, the further up the beach. */
export function seaAt(S, t = S.time) {
  const H = S.tide.high;
  for (let k = 0; k < H.length; k++) {
    const u = t - H[k];
    if (u < -UP || u > STAND + DOWN) continue;
    const full = edgeAt(S.tide.tops[k]),
      q = u < 0 ? 1 + u / UP : u < STAND ? 1 : 1 - (u - STAND) / DOWN;
    return LOW + (full - LOW) * smooth(q);
  }
  return LOW;
}
/** How deep the water stands at z, in rows: 1 is about the toes. 0 on dry sand. */
export const deepAt = (S, z) => Math.max(0, (z - S.tide.sea) / 1.15 + 0.52) * (z > S.tide.sea ? 1 : 0);
/** The next time the sea comes over this row, or null: { k, depth, in: seconds until it is there }. */
export function nextAt(S, r, from = S.time) {
  const H = S.tide.high;
  for (let k = 0; k < H.length; k++)
    if (S.tide.tops[k] <= r && from < H[k] - 1.5) return { k, depth: r - S.tide.tops[k] + 1, in: H[k] - 1.5 - from };
  return null;
}
/** The one on the post: the next high water that is still to come. */
export const coming = S => S.tide.high.findIndex(h => S.time < h + STAND);
const spots = () => L.sand.spots,
  spotZ = q => rowZ(q.r),
  dryNow = (S, r) => S.tide.sea > rowZ(r) + 0.5;
const word = d => (d > 3 ? 'Swim ring' : `${DEPTH[d][0].toUpperCase()}${DEPTH[d].slice(1)} deep`);
/** Who of the guests behind you would take this place: whoever likes it best there, or else the first. */
function taker(S, p, q) {
  const fl = followersOf(S, p.i).filter(g => !g.soaked),
    n = nextAt(S, q.r);
  return n && (fl.find(g => LIKES[g.species] === n.depth) || fl[0]);
}
const suits = (S, g, r) => nextAt(S, r)?.depth === LIKES[g.species];

export default {
  hook: 'Toes, tummy or chin? The sea decides how deep, you decide where.',
  words: 'The sea comes up to the starfish. Bunnies there, sheep one row lower, ducks below that.',
  /** When to press the camera, for the plan page: this is where the gardens differ most. */
  when: 'Take it as soon as one guest is ready. Company adds nothing here',
  trick: {
    icon: 'tide',
    name: 'The tide',
    text: 'Dig a hollow in the sand and seat a guest before the sea comes. At the depth they like best they pay 150 more.',
  },
  visit: [
    ['tide', 'Look how far the sea will come'],
    ['dig', 'Dig a hollow on the right row'],
    ['tummy', 'Seat a guest before the wave'],
    ['sun', 'Dry them in the sun'],
    ['camera', 'Then the photo'],
  ],
  pay: { base: 40, heart: 20, crown: 0, group: [0] },
  labels: { right: 'Just the right depth' },
  drying: 'sun',
  kinds: {
    bunny: 'Likes wet toes. Dries in no time.',
    panda: 'Likes it up to the tummy.',
    sheep: 'Likes it up to the tummy. So much wool to dry!',
    duck: 'Likes it up to the chin, of course.',
    capybara: 'Likes it up to the chin. Very zen about waiting.',
  },
  rules: { dryer: 1.15 },
  pace: { room: 5, most: 7 },
  bonus: (S, g) => ({ right: g.right ? RIGHT : 0 }),
  guests: book => book.map(([species, variant, name]) => [species, variant, name, null, null]),

  /** High water, on the clock. */
  dial: S => (S.tide?.high === HIGH ? HIGH.map(h => [(h - 1.5) / S.dayLength, (h + STAND) / S.dayLength]) : []),
  results(S) {
    const n = S.served.filter(g => g.parts.right).length;
    return S.served.length ? [['Guests at the depth they like', `${n} of ${S.served.length}`]] : [];
  },
  missed(S) {
    const lost = S.served.filter(g => !g.parts.right).length * RIGHT;
    return lost ? [[lost, 'guests at another depth']] : [];
  },
  next(S, { gap, star }) {
    const no = S.served.filter(g => !g.parts.right),
      dry = no.filter(g => !g.bath).length;
    return (
      (dry * 2 > no.length
        ? `${dry} guest${dry > 1 ? 's' : ''} had the warm pool instead of the sea. Dig for the next wave as soon as one goes out.`
        : `The right depth pays ${RIGHT} more, and ${no.length} guest${no.length === 1 ? '' : 's'} sat on another row.`) +
      ` ${star[0].toUpperCase()}${star.slice(1)} was ${gap} away.`
    );
  },
  praise: S =>
    S.served.filter(g => g.parts.right).length * 4 < S.served.length * 3
      ? null
      : 'Nearly everybody had just the depth they like.',
  tips: {
    wait: null, // they wait for the sea, and that is no trouble to anybody
    pool: null,
    photo: { text: 'dry, waiting for a photo', tip: 'Nobody pays more for company here. Take the photo at once.' },
  },
  cheer: (e, S) => {
    const now = S.served.filter(g => g.photo === S.photos.at(-1)?.time);
    return [
      `${now.length && now.every(g => g.parts.right) ? 'Just right!' : 'Lovely!'} +${e.total}`,
      e.bonus ? 'Both of you in it!' : '',
    ];
  },
  album: q => (q.right ? 'tide' : null),
  /** The depth they like, until they have had it. */
  want(S, g) {
    if (!g.soaked) return [DEPTH[LIKES[g.species]], ['', 'Toes deep', 'Tummy deep', 'Chin deep'][LIKES[g.species]]];
    return g.wet > 0 ? ['sun', 'Dry in the sun'] : null;
  },
  bubble(S, g) {
    if (g.state === 'plot') {
      if (g.soaked) return { icon: 'sun', text: 'Into the sun' };
      if (g.bath) return false;
      return { icon: DEPTH[LIKES[g.species]], cls: 'small' };
    }
    if (g.state === 'toPlot') return { icon: DEPTH[LIKES[g.species]], cls: 'small' };
    if (g.soaked || !['wait', 'idle', 'follow', 'arrive'].includes(g.state)) return null;
    const d = LIKES[g.species];
    return g.state === 'idle'
      ? { icon: DEPTH[d], text: ['', 'Toes', 'Tummy', 'Chin'][d] }
      : { icon: DEPTH[d], cls: 'small' };
  },
  look: (S, g) => (g.state === 'plot' && !g.bath ? { x: g.x, y: 0, z: 12 } : null),
  /** How much higher than the sand they sit: a little down in a hollow, and up to where they like it in the sea. */
  stand(S, g, ch) {
    if (g.state !== 'plot') return 0;
    const sand = -L.slope.k * (g.z - L.slope.z0),
      sea = -L.slope.k * (S.tide.sea - L.slope.z0);
    if (!g.bath || g.soaked || S.tide.sea > g.z) return -0.07;
    return sea - sand - ch.waterline * [0, 0.26, 0.62, 1, 0.8][g.bath] + 0.02 * Math.sin(S.time * 1.9 + g.id);
  },
  say(S, i, j) {
    const a = j.acts?.[0],
      n = Number.isFinite(j.fz) ? nextAt(S, L.sand.rows.findIndex(z => z === j.fz) + 1) : null;
    if (a === 'dig' && n) return `Dig here: the next wave is ${DEPTH[Math.min(3, n.depth)]} deep on this row`;
    if (a === 'seat' && n) return 'Seat them here before the sea comes';
    return null;
  },
  why: () => 'The sea is on its way. Somebody can sit in the warm pool meanwhile',

  begin(S) {
    S.tide = { high: HIGH, tops: topsOf(S.book), sea: LOW, dug: spots().map(() => 0), who: spots().map(() => null) };
  },
  tick(S) {
    const T = S.tide,
      was = T.sea;
    T.sea = seaAt(S);
    const up = T.sea < was;
    if (up && was >= LOW) ev(S, 'tide', { x: 0, z: LOW }, { top: T.tops[coming(S)] });
    spots().forEach((q, i) => {
      const z = spotZ(q),
        g = guestById(S, T.who[i]);
      if (T.who[i] !== null && (!g || !['toPlot', 'plot'].includes(g.state) || g.plot?.i !== i)) T.who[i] = null;
      const over = T.sea < z;
      if (g?.state === 'plot' && g.plot.i === i && !g.soaked) {
        g.mood = 0;
        if (over && !g.bath) {
          g.bath = Math.min(4, q.r - T.tops[coming(S)] + 1);
          g.soakP = 0.01;
          g.log.soak = S.time;
          g.right = g.bath === LIKES[g.species];
          ev(S, 'wave', g, { g: g.id, right: g.right, depth: g.bath });
        }
        if (g.bath && over) {
          g.wet = Math.min(1, g.wet + DT * 1.5);
          g.soakP = Math.min(0.99, g.soakP + DT / 16);
          g.happy = 1;
        } else if (g.bath) {
          g.soaked = true;
          g.soakP = 1;
          g.wet = 1;
          g.log.ready = S.time;
          ev(S, 'ready', g, { g: g.id });
        }
      }
      if (g?.state === 'plot') g.free = !over;
      // the wave takes the hollow with it once it goes out
      if (!over && !up && was < z) {
        T.dug[i] = 0;
        ev(S, 'smooth', { x: q.x, z }, { i });
      }
    });
  },
  /** Nobody minds waiting for the sea. */
  dries: (S, g) => (dryerRate(S.players[g.sat ?? 0]) * soothe(S, g)) / DRY[g.species],
  on(S, e) {
    if (e.type === 'out') guestById(S, e.g).log.out = S.time;
    if (e.type === 'photo') {
      const q = S.photos.at(-1);
      q.right = S.served.filter(g => g.photo === q.time).every(g => g.parts.right);
    }
    if (e.type === 'place') {
      const g = guestById(S, S.mats[L.mats.findIndex(m => m.x === e.x && m.z === e.z)]);
      if (g) g.sat = e.p; // whose towel it was
    }
  },

  actions(S, p, c, near, button) {
    if (button !== 'a') return;
    spots().forEach((q, i) => {
      const at = { x: q.x, z: spotZ(q) },
        d = near(at);
      if (d > 1.3 || S.tide.who[i] !== null || !dryNow(S, q.r)) return;
      const n = nextAt(S, q.r);
      if (!n) return;
      const g = taker(S, p, q);
      if (S.tide.dug[i] >= 1) {
        if (g) c(d, { kind: 'plot', i, ...at, act: 'seat', label: word(n.depth), words: true }, -0.3);
      } else
        c(
          d,
          { kind: 'plot', i, ...at, act: 'dig', label: `Dig: ${word(n.depth).toLowerCase()}`, hold: true, words: true },
          0.1,
        );
    });
  },
  act(S, p, t) {
    if (t.act === 'dig') {
      startWork(p, { kind: 'dig', i: t.i, x: t.x, z: t.z }, S.tick);
      return true;
    }
    if (t.act !== 'seat') return false;
    const g = taker(S, p, spots()[t.i]);
    if (!g || S.tide.who[t.i] !== null) return true;
    S.tide.who[t.i] = g.id;
    g.state = 'toPlot';
    g.plot = { i: t.i, x: t.x, z: t.z };
    g.leader = -1;
    g.path = null;
    g.swift = p.trait === 'cocoa';
    ev(S, 'place', t, { p: p.i, g: g.id });
    return true;
  },
  busy: { dig: 'Digging' },
  strokes: { dig: { gap: 0.42, rumble: [0.3, 0.14, 80], bits: 'dash', sound: 'towel' } },
  work(S, p, w) {
    if (w.kind !== 'dig') return false;
    const T = S.tide;
    if (T.dug[w.i] >= 1 || !dryNow(S, spots()[w.i].r)) {
      p.work = null;
      return true;
    }
    T.dug[w.i] = Math.min(1, T.dug[w.i] + (DT * rate(p, 'press', p.role === 'herbalist')) / DIG);
    p.workP = T.dug[w.i];
    if (T.dug[w.i] >= 1) {
      p.work = null;
      ev(S, 'dug', w, { p: p.i, i: w.i });
    }
    return true;
  },
  credit: { dug: 4, place: 2 },

  jobs(S, p, i, add, J) {
    const o = S.players[1 - i],
      fl = followersOf(S, i),
      sea = plansFor(S);
    spots().forEach((q, k) => {
      const at = { x: q.x, z: spotZ(q) },
        n = nextAt(S, q.r);
      if (!n || S.tide.who[k] !== null || !dryNow(S, q.r)) return;
      if (S.tide.dug[k] >= 1) {
        const g = fl.find(g => !g.soaked && suits(S, g, q.r));
        if (g) add(93, J(at.x, at.z - 0.7, 'a', ['seat'], 0.35, at));
      } else if (sea.dig.has(k) && n.in > DIG + 2 && !(o.work?.kind === 'dig' && o.work.i === k))
        add(fl.some(g => !g.soaked && suits(S, g, q.r)) ? 88 : 62, J(at.x, at.z - 0.7, 'a', ['dig'], 0.35, at));
    });
    const room = cap(p) - fl.length;
    if (room <= 0) return;
    for (const g of S.guests) {
      if (g.state === 'plot' && g.free && g.soaked && S.mats.some(m => m === null || guestById(S, m)?.wet === 0))
        add(74, J(g.x + 0.8, g.z, 'a', ['invite'], 0.35, g));
      if ((g.state === 'wait' || g.state === 'idle') && !g.soaked && fl.every(f => !f.soaked)) {
        if (sea.seat.has(g.id)) add(56, J(g.x + 0.8, g.z, 'a', ['invite'], 0.3, g));
        else if (sea.pool.has(g.id)) add(50, J(g.x + 0.8, g.z, 'a', ['invite'], 0.3, g));
      }
    }
  },
  job(S, p, i, v, j) {
    const a = j.acts?.[0];
    if (a === 'invite') {
      const g = S.guests.find(g => g.x === j.fx && g.z === j.fz);
      if (g && !g.soaked && ['wait', 'idle'].includes(g.state)) {
        const sea = plansFor(S);
        return sea.seat.has(g.id) || sea.pool.has(g.id) ? v : null;
      }
    }
    if (a === 'pool') {
      const fl = followersOf(S, i).filter(g => !g.soaked),
        k = L.pools.findIndex(q => q.x === j.fx && q.z === j.fz),
        up = S.pools[k].seats.some(id => guestById(S, id)?.state === 'ready');
      if (!fl.length || up) return v;
      const sea = plansFor(S);
      return fl.some(g => sea.pool.has(g.id)) ? v - 10 : null;
    }
    return v;
  },
  trio: 1,
};
/** Seconds in the sun. Everybody is quick here: the day belongs to the sea. */
const DRY = { bunny: 7, duck: 9, sheep: 10, capybara: 8, panda: 8 };
/** Who goes where: the good places for the next tides, whom to keep for a better one, and whom the warm pool takes. */
let memo = null;
export function plansFor(S) {
  // everybody asks several times a tick
  if (memo?.S === S && memo.tick === S.tick) return memo.out;
  const out = sortOut(S);
  memo = { S, tick: S.tick, out };
  return out;
}
function sortOut(S) {
  const T = S.tide,
    dig = new Set(),
    seat = new Set(),
    pool = new Set(),
    used = new Set();
  const here = S.guests
    .filter(g => !g.soaked && ['wait', 'idle', 'arrive', 'follow'].includes(g.state))
    .sort((a, b) => a.id - b.id);
  for (const g of here) {
    let best = null;
    spots().forEach((q, i) => {
      if (used.has(i) || T.who[i] !== null || !dryNow(S, q.r)) return;
      const n = nextAt(S, q.r);
      if (!n || n.depth !== LIKES[g.species] || n.in < (T.dug[i] >= 1 ? 2.5 : DIG + 3)) return;
      const cost = n.in + (T.dug[i] >= 1 ? -6 : 0) + Math.abs(q.x - -3) * 0.3;
      if (!best || cost < best[0]) best = [cost, i, n];
    });
    if (best && best[2].in < 62) {
      used.add(best[1]);
      seat.add(g.id);
      if (T.dug[best[1]] < 1) dig.add(best[1]);
    } else {
      // no place of theirs in the next wave or two: a later one, if it comes soon enough, or the warm pool
      const later = T.high.findIndex((h, k) => h - 8 > S.time && T.tops[k] + LIKES[g.species] - 1 <= 4),
        soon = later >= 0 && T.high[later] - S.time < 50;
      if (!soon || here.length > 5) pool.add(g.id);
    }
  }
  // dig ahead for whoever is next on the list
  for (let k = S.next; k < S.next + 2; k++) {
    const sp = S.book[k % S.book.length][0];
    const i = spots().findIndex((q, i) => {
      const n = nextAt(S, q.r);
      return (
        !used.has(i) && T.who[i] === null && dryNow(S, q.r) && n && n.depth === LIKES[sp] && n.in > DIG + 8 && n.in < 45
      );
    });
    if (i >= 0) {
      used.add(i);
      if (T.dug[i] < 1) dig.add(i);
    }
  }
  return { dig, seat, pool };
}
