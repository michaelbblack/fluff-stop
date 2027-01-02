// Moonlight Lagoon: the firefly trail. Fireflies wait over the pool that is next: right pool, tub, left pool, and round again.
// A bath that starts there lights a lantern, and each lantern makes every later bath worth more, all evening long. So it pays to
// look two pools ahead: who fits in the tub, which fizz has to be ready by then. Six lit lanterns float off across the water.
import { LEVEL as L } from '../../level.js';
import { canPour, isUp, whoEnters } from '../../sim/actions.js';
import { ev, guestById } from '../../sim/events.js';
import { cap, followersOf, parade } from '../../sim/guests.js';
import { SPECIES } from '../../sim/numbers.js';

export const EACH = 20, // for a bath, for every lantern that glows when it starts
  LANTERNS = 6, // on the string. All lit, they float off on the streams, where nothing dims them, and new ones go up
  DIM = 3, // lanterns on the string that breathe out when the fireflies have to come over to another pool
  ROUND = [1, 2, 0]; // right pool, tub, left pool
export const after = k => ROUND[(ROUND.indexOf(k) + 1) % ROUND.length];
const NAME = ['the left pool', 'the right pool', 'the tub'];

const inPool = (S, k) => S.pools[k].seats.map(id => guestById(S, id)).filter(Boolean),
  bathing = g => g.state === 'ready' || (g.state === 'soak' && g.soakP > 0),
  /** A friend still has their bath to come or to finish here: joining them is always fine. */
  friendIn = (S, k, not) => inPool(S, k).some(g => !g.soaked && g.id !== not),
  /** An empty pool, and the fireflies are at another one. */
  astray = (S, k) => S.fly >= 0 && S.fly !== k && !friendIn(S, k),
  toBathe = (S, i) => followersOf(S, i).filter(g => !g.soaked),
  poolAt = o => L.pools.findIndex(q => q.x === o.x && q.z === o.z),
  names = a => a.map(g => g.name).join(' and '),
  /** A dry towel is of no use to anybody just now. */
  allDry = S => !S.guests.some(g => g.soaked && g.wet > 0 && !SPECIES[g.species].selfDry),
  isTowel = it => it?.kind === 'towel' && it.type === 'dry',
  same = (q, j) => q.x === j.fx && q.z === j.fz;

/* ---- looking ahead ---- */
/**
 * The next three pools in turn: who suits each one best, and the scent that takes. need: nobody has made that fizz yet.
 * sits: somebody is in there already and still waits for it, which comes before anybody else.
 */
export function ahead(S) {
  const free = S.guests.filter(g => !g.soaked && ['wait', 'idle', 'follow', 'arrive'].includes(g.state)),
    // what somebody has held on to for long is not on its way to any pool
    carried = S.players.map(p => (S.time - S.trail.since[p.i] < 12 ? p.item : null)),
    // and a herb that lies about still has to be ground by somebody
    made = [...carried, ...[...S.tables, ...S.floor.map(f => f.item)].filter(it => it?.kind === 'fizz')]
      .filter(it => it?.kind === 'fizz' || it?.kind === 'herb')
      .map(it => it.type)
      .concat(S.mortars.map(m => m.item).filter(Boolean)),
    order = [S.fly, after(S.fly), after(after(S.fly))],
    // somebody with no place left behind them, and the wrong water where the fireflies are: then that pool is for those guests,
    // unless somebody else can go in there and doesn't take forever
    fits = S.players.map(p => whoEnters(S, p, S.fly).length > 0),
    led =
      fits.includes(true) && S.time - S.trail.at < 25
        ? []
        : S.players.filter(p => !fits[p.i] && parade(S, p.i) >= cap(p)).flatMap(p => toBathe(S, p.i)),
    plan = {};
  // the tub has one place, and whoever sits there sets the pace, so it chooses first
  for (const k of [...order].sort((a, b) => L.pools[a].seats.length - L.pools[b].seats.length)) {
    const P = S.pools[k],
      inside = inPool(S, k).filter(g => !g.soaked),
      fixed = inside.find(g => g.scent)?.scent,
      room = P.seats.length - inside.length;
    let best = null;
    for (const g of room ? free : []) {
      if (k === S.fly && led.length && !led.includes(g)) continue;
      if (fixed && g.scent && g.scent !== fixed) continue;
      const who = [g];
      let scent = g.scent || fixed || null;
      for (const q of free)
        if (who.length < room && q !== g && (!q.scent || !scent || q.scent === scent)) {
          who.push(q);
          scent ||= q.scent;
        }
      const slowest = Math.max(...who.map(q => SPECIES[q.species].soak)),
        near = who.reduce((a, q) => a + (q.state === 'follow' ? 4 : q.state === 'arrive' ? -5 : 0), 0) / who.length,
        ready = !scent ? 0 : P.scent === scent ? 3 : made.includes(scent) ? 0 : -6,
        v = 5 * who.length + near + ready - slowest * (P.seats.length > 1 ? 0.3 : 1);
      if (!best || v > best.v) best = { k, who, scent, v };
    }
    if (!best) continue;
    plan[k] = best;
    for (const g of best.who) free.splice(free.indexOf(g), 1);
  }
  const sits = S.pools.flatMap((P, k) => {
      const who = inPool(S, k).filter(g => !g.soaked && g.scent && g.scent !== P.scent);
      return who.length ? [{ k, who, scent: who[0].scent, sits: true }] : [];
    }),
    list = [...sits, ...order.map(k => plan[k]).filter(Boolean)];
  for (const q of list) {
    q.turn = order.indexOf(q.k);
    q.pour = !!q.scent && S.pools[q.k].scent !== q.scent && (q.sits || !sits.some(o => o.k === q.k));
    if (!q.pour) continue;
    const i = made.indexOf(q.scent);
    q.need = i < 0;
    if (i >= 0) made.splice(i, 1);
  }
  return list;
}

export default {
  hook: 'Follow the fireflies. Every lantern makes baths pay more.',
  words: 'Right, tub, left, all night. The tub is next, so grind yuzu for the bunny now.',
  /** When to press the camera, for the plan page: this is where the gardens differ most. */
  when: 'Take it as soon as one guest is ready. Company adds nothing here',
  trick: {
    icon: 'trail',
    name: 'Firefly trail',
    text: `A bath where the fireflies are lights a lantern, and they fly on: right pool, tub, left pool. Every lantern adds ${EACH} to each bath after it.`,
  },
  fireflies: true,
  pay: { base: 40, heart: 20, crown: 0, group: [0] },
  bonus: (S, g) => ({ trail: EACH * (g.lit || 0) }),
  labels: { trail: 'Lantern light' },
  visit: [
    ['two', 'Invite a guest'],
    ['yuzu', 'Grind a herb for the next pool'],
    ['trail', 'Bathe where the fireflies are'],
    ['towel', 'Towel dry on a mat'],
    ['camera', 'Take the photo'],
  ],
  tips: {
    wait: { usual: 18, tip: 'Look two pools ahead: have that fizz ready before the fireflies get there.' },
    pool: { tip: 'Clear the pool the fireflies are at first.' },
  },
  trio: 1,
  /** Nobody grows flowers here: everybody gets a water lily after the bath instead of a crown. */
  guests: book => book.map(g => [...g.slice(0, 4), null]),
  wears: (S, g) => (g.soaked ? 'wear:flower' : null),

  begin(S) {
    S.trail = { lit: 0, away: 0, best: 0, steps: 0, slips: 0, at: 0, proud: false, hand: [], since: [0, 0] };
    S.fly = ROUND[0];
  },
  on(S, e) {
    const T = S.trail;
    // whoever lit the last lantern on a string is in this picture
    if (e.type === 'score') T.proud ||= !!guestById(S, e.g).sixth;
    if (e.type === 'photo') {
      S.photos[e.index].proud = T.proud;
      T.proud = false;
    }
    if (e.type !== 'enter' || e.nth || S.fly < 0 || e.i === S.fly || friendIn(S, e.i, e.g)) return;
    // an empty pool of your own choice: they fly over, some lanterns breathe out, and the round goes on from there
    const was = T.lit;
    T.lit = Math.max(0, was - DIM);
    T.slips++;
    S.fly = e.i;
    ev(S, 'astray', L.pools[e.i], { p: e.p, i: e.i, was, lit: T.lit });
  },
  /** A bath starts when somebody sits in water with the right scent. The fireflies wait for that, however long it takes. */
  tick(S) {
    const T = S.trail;
    for (const p of S.players)
      if (p.item !== T.hand[p.i]) {
        T.hand[p.i] = p.item;
        T.since[p.i] = S.time;
      }
    for (let k = 0; k < S.pools.length; k++) {
      const fresh = inPool(S, k).filter(g => g.lit === undefined && bathing(g));
      if (!fresh.length) continue;
      const step = k === S.fly,
        full = step && T.lit === LANTERNS - 1;
      if (step) {
        T.lit++;
        T.steps++;
        T.at = S.time;
        T.best = Math.max(T.best, T.away + T.lit);
        S.fly = after(k);
      }
      const lit = T.away + T.lit;
      for (const g of fresh) {
        g.lit = lit;
        g.log.steps = T.steps; // had none ever dimmed
      }
      // step: on the trail. n: its place on the string. full: that was the last one there, and they float off
      ev(S, 'bath', L.pools[k], { i: k, n: T.lit, guests: fresh.length, pts: EACH * lit, lit, step, full });
      if (!full) continue;
      for (const g of fresh) g.sixth = true;
      T.away += LANTERNS;
      T.lit = 0;
      T.full ??= S.time;
    }
  },

  /* ---- the question ---- */
  waits: (S, p, i) => astray(S, i),
  early(S, p, t) {
    if (t.act !== 'pool' || !astray(S, t.i) || !toBathe(S, p.i).length) return null;
    // a tap here still brings out whoever is ready
    const tap = parade(S, p.i) < cap(p) && inPool(S, t.i).some(isUp);
    return tap ? null : `The fireflies are at ${NAME[S.fly]}. Here instead?`;
  },

  /* ---- the helper, the hints and the demo ---- */
  job(S, p, i, v, j) {
    const act = j.acts?.[0];
    if (S.fly < 0) return v;
    if (act === 'takeHerb' || act === 'pour') return j.trail ? v : null; // jobs() below knows better which one is next
    // a spare towel stays where it is, or the helper would carry it about for the rest of the day
    if (act === 'takeTable' && allDry(S) && isTowel(S.tables[L.tables.findIndex(q => same(q, j))])) return null;
    if (act === 'takeFloor' && allDry(S) && isTowel(S.floor.find(q => same(q, j))?.item)) return null;
    if (act === 'putTable' && allDry(S) && isTowel(p.item)) return v + 25;
    // both bowls taken: whatever is in them has to go before the right herb can go in
    if (act === 'work' && S.mortars.every(m => m.item)) return v + 12;
    if (act === 'pool') {
      const k = poolAt({ x: j.fx, z: j.fz }),
        up = inPool(S, k).some(isUp);
      // empty the pool the fireflies are at before any other
      if (!toBathe(S, i).length) return v + (k === S.fly ? 24 : k === after(S.fly) ? 6 : 0);
      if (astray(S, k)) return up && parade(S, i) < cap(p) ? v - 6 : null;
      const who = whoEnters(S, p, k),
        best = ahead(S).find(q => !q.sits && q.k === k)?.who || [];
      return v + (!who.length ? 0 : who.some(g => best.includes(g)) ? 24 : 10);
    }
    if (act === 'invite') {
      const g = S.guests.find(g => g.x === j.fx && g.z === j.fz);
      if (!g || g.soaked) return v;
      const q = ahead(S).find(q => q.who.includes(g));
      // no place for them on the next three pools: they come last, but nobody is left out
      if (!q) return v - 20;
      return v + [22, 4, -10][q.turn];
    }
    return v;
  },
  jobs(S, p, i, add, J, at) {
    if (S.fly < 0) return;
    // the usual list forgets that a pool runs clear when everybody changes places
    const D = L.pools[S.fly];
    if (whoEnters(S, p, S.fly).length) add(78, J(D.door.x, D.door.z, 'a', ['pool'], 0.3, D));
    for (const q of ahead(S)) {
      const P = L.pools[q.k];
      if (p.item?.kind === 'fizz' && q.pour && p.item.type === q.scent && canPour(S, q.k, q.scent))
        add(q.sits ? 122 : [112, 96, 84][q.turn], {
          ...J(P.door.x, P.door.z, 'a', ['pour'], 0.3, P),
          trail: q,
        });
      if (!p.item && q.need && S.mortars.some(m => !m.item))
        add(q.sits ? 78 : [66, 56, 46][q.turn], {
          ...at(L.herbs.find(h => h.type === q.scent)),
          acts: ['takeHerb'],
          trail: q,
        });
    }
  },
  say(S, i, j) {
    const act = j.acts?.[0],
      q = j.trail;
    if (q) {
      const who = names(q.who),
        pool = NAME[q.k];
      if (act === 'pour') return `Pour the ${q.scent} fizz in ${pool}, ${q.sits ? '' : 'ready '}for ${who}`;
      return `Pick ${q.scent} for ${who}${q.sits ? `, waiting in ${pool}` : `: ${pool} ${['is next', 'comes after', 'comes soon'][q.turn]}`}`;
    }
    if (act !== 'pool') return null;
    const k = poolAt({ x: j.fx, z: j.fz }),
      who = whoEnters(S, S.players[i], k);
    if (!who.length || astray(S, k)) return null;
    return k === S.fly
      ? `Bring ${names(who)} to ${NAME[k]}. The fireflies are waiting there`
      : `${names(who)} can join in at ${NAME[k]}`;
  },
  why(S) {
    const g = inPool(S, S.fly).find(g => !g.soaked);
    return !g
      ? `The fireflies are at ${NAME[S.fly]}`
      : g.scent && g.scent !== S.pools[S.fly].scent
        ? `${g.name} is waiting for ${g.scent} in ${NAME[S.fly]}`
        : `${g.name} is nearly done in ${NAME[S.fly]}. What will the next pool need?`;
  },

  /* ---- words afterwards ---- */
  results(S) {
    const n = S.served.length,
      T = S.trail;
    return n ? [['Lanterns lit', String(T.best)]] : [];
  },
  /** What the same baths would have paid if no lantern had ever dimmed. */
  missed(S) {
    const lost = S.served.reduce((a, g) => a + EACH * (g.steps || 0) - (g.parts.trail || 0), 0);
    return lost > 0 ? [[lost, 'lanterns that dimmed for a while']] : [];
  },
  next(S, { gap, star }) {
    const n = S.trail.slips;
    return (
      (n > 1
        ? `The fireflies came along after you ${n} times. In their own order, `
        : 'With the next fizz ready before the fireflies get there, ') +
      `more lanterns glow, and each one adds ${EACH} to every bath after it. ${star[0].toUpperCase()}${star.slice(1)} was ${gap} away.`
    );
  },
  praise(S) {
    const n = S.trail.away;
    return n < LANTERNS ? null : `${n} lanterns out on the water, all aglow. The fireflies had a lovely evening too.`;
  },
  album: photo => (photo.proud ? 'trail' : null),
  /** Everybody with nothing better to do watches the fireflies. */
  look(S, g) {
    if (S.fly < 0 || !['wait', 'soak', 'ready'].includes(g.state)) return null;
    if (g.state === 'wait' && S.players.some(p => Math.hypot(p.x - g.x, p.z - g.z) < 3.2)) return null;
    const P = L.pools[S.fly];
    return { x: P.x, y: 1, z: g.pool === S.fly ? P.z + 0.6 : P.z };
  },
};
