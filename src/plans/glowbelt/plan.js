// Neon Lane: a kitchen on one side of the canal, the baths on the other. Whatever one of you sends over by belt glows once the
// other one picks it up, and a glowing bath or crown pays far more. So: one cooks, one hosts, and nobody crosses the bridge.
import { FLOWER, LEVEL as L, SCENT } from '../../level.js';
import { ev, gave, guestById } from '../../sim/events.js';
import { followersOf } from '../../sim/guests.js';
import { rate } from '../../sim/gifts.js';
import { steer } from '../../sim/paths.js';
import { DT, GIFT, RULES, SPECIES } from '../../sim/rules.js';

export const GLOW = 120; // for a glowing bath, and the same again for a glowing crown
const CANAL = -0.5,
  FLOWERS = Object.keys(FLOWER),
  CUDDLE = 4, // seconds one cuddle takes off a bath or the drying
  AWAY = 2, // seconds on the other side before a partner takes over the side you left
  GONE = 25, // seconds without touching anything before a helper looks after both sides
  MOVED = 12, // seconds at work on the other side before a helper takes the one you left
  REACH = 1.2, // how far back from its end a belt can be reached on the bath side
  NOTHING = 'Nothing to do on your side';
/** Who has the kitchen today. */
export const cookOf = S => S.choice ?? 1;
/** Whether player i has the kitchen as things stand: as decided, until one of you has clearly moved over (moved, in tick). */
export const cooks = (S, i) => (i === cookOf(S)) !== !!S.glowbelt?.moved[1 - i];
export const inKitchen = x => x < CANAL;
const thing = it =>
    it.kind === 'fizz' ? `${SCENT[it.type].name} fizz` : `A ${FLOWER[it.type].name.toLowerCase()} crown`,
  made = it => it?.kind === 'fizz' || it?.kind === 'crown',
  rightWater = (S, g) => !g.scent || S.pools[g.pool].scent === g.scent;

export default {
  hook: 'One cooks, one hosts. What comes over by belt glows.',
  words: 'You cook, I look after the guests. Tell me who’s next! And if you cross the bridge, so do I.',
  /** When to press the camera, for the plan page: this is where the gardens differ most. */
  when: 'Take it as soon as one guest is ready. Company adds nothing here',
  trick: {
    icon: 'glowbelt',
    name: 'Glow belts',
    text: `Pick up what your partner sent by belt, and it glows. A glowing bath pays ${GLOW} more for everybody in it, a glowing crown ${GLOW} too.`,
  },
  pay: { base: 40, heart: 20, crown: 20, group: [0] },
  labels: { bath: 'Glowing baths', petals: 'Glowing crowns' },
  bonus: (S, g) => ({ bath: g.lit ? GLOW : 0, petals: g.litCrown ? GLOW : 0 }),
  choice: {
    key: 'cook',
    question: 'Who cooks today? Take turns!',
    options: [
      [1, '{1} cooks, {0} has the guests'],
      [0, '{0} cooks, {1} has the guests'],
    ],
  },
  visit: [
    ['yuzu', 'One of you makes fizz and crowns'],
    ['belt', 'and sends them over by belt'],
    ['glowbelt', 'The other picks them up: they glow'],
    ['heart', 'Pet guests, and they are ready sooner'],
    ['camera', 'Dry, then the photo'],
  ],
  /** Every second guest wants a crown: enough for the cook to work ahead, few enough that nobody waits long. */
  guests: book =>
    book.map(([species, variant, name, scent, crown], k) => [
      species,
      variant,
      name,
      scent,
      k && k % 2 === 0 ? crown || FLOWERS[(k / 2) % 3] : null,
    ]),
  tips: {
    wait: { usual: 18, tip: 'Call the next two names across the canal before you need them.' },
    photo: {
      usual: 16,
      text: 'dry, waiting for a crown or a photo',
      tip: 'Weave their crown while they are still in the bath.',
    },
  },
  results(S) {
    const n = S.glowbelt.sent;
    return n ? [['Sent over the canal', `${n} time${n > 1 ? 's' : ''}`]] : [];
  },
  missed(S) {
    const baths = S.served.filter(g => g.scent && !g.parts.bath).length * GLOW,
      crowns = S.served.filter(g => g.parts.crown && !g.parts.petals).length * GLOW;
    return [
      [baths, 'baths that did not glow'],
      [crowns, 'crowns that did not glow'],
    ].filter(q => q[0]);
  },
  next(S, { gap, star }) {
    const n = S.served.filter(g => g.scent && !g.parts.bath).length,
      m = S.served.filter(g => g.parts.crown && !g.parts.petals).length;
    return (
      (n >= m ? `${n} bath${n > 1 ? 's' : ''} did not glow.` : `${m} crown${m > 1 ? 's' : ''} did not glow.`) +
      ` Send it by belt, let the other one pick it up, and each is worth ${GLOW} more. ${star[0].toUpperCase()}${star.slice(1)} was ${gap} away.`
    );
  },
  praise: S =>
    S.served.filter(g => g.parts.bath).length * 2 < S.served.length
      ? null
      : 'The kitchen kept up. Two guests who want the same herb can share one glowing bath.',
  cheer: (e, S) => {
    const all = S.photos.at(-1)?.aglow;
    return [`${all ? 'All aglow!' : 'Lovely!'} +${e.total}`, e.bonus ? 'Both of you in it!' : ''];
  },
  album: q => (q.aglow ? 'glowbelt' : null),

  begin(S) {
    S.glowbelt = {
      pools: S.pools.map(() => false),
      away: [0, 0],
      quiet: [0, 0],
      over: [0, 0], // how long somebody has been at work on the side that is not theirs any more
      moved: [false, false],
      sent: 0,
    };
    if (cookOf(S) === 1) return;
    const [a, b] = S.players; // everybody begins on their own side
    [a.x, a.z, b.x, b.z] = [b.x, b.z, a.x, a.z];
  },
  tick(S) {
    const { away, quiet, over, moved } = S.glowbelt;
    for (const p of S.players) {
      quiet[p.i] += DT;
      const here = inKitchen(p.x) === (p.i === cookOf(S));
      away[p.i] = here ? Math.max(0, away[p.i] - DT * 2) : Math.min(AWAY * 2, away[p.i] + DT);
      // The helper takes the other side, so it has to know which one is yours. A quick trip over the bridge changes nothing.
      over[p.i] = here !== moved[p.i] ? Math.max(0, over[p.i] - DT * 2) : over[p.i] + (quiet[p.i] < 10 ? DT : 0);
      if (over[p.i] < MOVED) continue;
      moved[p.i] = !moved[p.i];
      over[p.i] = 0;
      ev(S, 'sides', p, { by: p.i });
    }
    for (const g of S.guests) {
      g.mood = 0; // nobody minds waiting here
      if (g.state !== 'arrive') continue;
      if (g.petT > 0 && g.at) {
        Object.assign(g, g.at, { speed: 0 }); // said hello to on the way in: they stop for it
      } else if (g.greeted && Math.abs(g.x - CANAL) > 1.2) {
        const c = L.cushions[g.cushion]; // and skip the rest of the way
        steer(g, c.x, c.z, SPECIES[g.species].walk * 0.7);
      }
      g.at = { x: g.x, z: g.z };
    }
  },
  on(S, e) {
    const B = S.glowbelt;
    if (e.p !== undefined) B.quiet[e.p] = 0;
    if (e.type === 'offBelt') {
      const it = S.players[e.p].item;
      if (e.by === e.p || it.lit) return;
      if (!made(it)) return; // a herb is not a bath yet
      it.lit = true;
      B.sent++;
      ev(S, 'aglow', e, { p: e.p, item: it });
    } else if (e.type === 'pour') B.pools[e.i] = !!e.item?.lit;
    else if (e.type === 'clear') B.pools[e.i] = false;
    else if (e.type === 'ready') {
      const g = guestById(S, e.g);
      g.lit = B.pools[g.pool];
    } else if (e.type === 'crown') guestById(S, e.g).litCrown = !!e.item.lit;
    else if (e.type === 'photo') {
      const q = S.photos.at(-1);
      q.aglow = S.served.filter(g => g.photo === q.time).every(g => g.parts.bath || g.parts.petals);
    }
  },

  offer(S, p, t) {
    if (t.act === 'takeBelt' && S.belts[t.i].find(q => q.id === t.id)?.by === p.i) return { ...t, label: 'Take back' };
    if (t.act === 'pour' && p.item.lit) return { ...t, label: 'Add glowing fizz' };
    return t;
  },
  /** X on anybody in the water, on a warm seat or just walking in. */
  actions(S, p, c, near, button) {
    if (button !== 'x' || p.item) return;
    for (const g of S.guests) {
      if (!cuddly(g)) continue;
      const P = g.state === 'soak' && L.pools[g.pool], // from the edge of the pool, not from the middle of it
        d = near(g) - (P ? Math.min(P.rx, P.rz) : 0);
      c(
        d,
        { kind: 'guest', i: g.id, x: g.x, z: g.z, act: 'pet', label: g.state === 'arrive' ? 'Say hello' : 'Pet' },
        0.1,
      );
    }
  },
  work(S, p, w) {
    const g = w.kind === 'pet' && guestById(S, w.g);
    if (!g || !cuddly(g)) return false;
    const by = (DT * rate(p, 'pet')) / RULES.petTime;
    g.petT = 0.25;
    g.happy = 1;
    p.pet += by;
    p.workP = p.pet;
    if (g.state === 'soak' && rightWater(S, g)) g.soakP += (by * CUDDLE) / g.soakNeed;
    else if (g.state === 'mat') g.dryP += (by * CUDDLE) / SPECIES[g.species].dry;
    if (p.pet < 1) return true;
    p.pet = 0;
    p.work = null;
    p.stats.pets++;
    if (g.state === 'arrive') g.greeted = true;
    ev(S, 'pet', g, { p: p.i, g: g.id, up: false, species: g.species });
    if (p.trait === 'pj') {
      const pts = g.cuddled ? 0 : GIFT.cuddle;
      g.cuddled = true;
      g.extra = (g.extra || 0) + pts;
      gave(S, p, p, { hearts: 0, pts });
    }
    return true;
  },

  /**
   * Everybody keeps to a side. A person takes over the side the other one left. A helper stays where it belongs, unless the
   * other one has put the controller down: then it sees to both, until they are back and whoever follows it is looked after.
   * And if you have clearly changed sides, so does the helper.
   */
  job(S, p, i, v, j) {
    if (j.acts?.[0] === 'DROP') return v;
    if (j.as === 'helper') {
      const kitchen = cooks(S, i);
      j.mine = inKitchen(j.fx) === kitchen; // nobody else is there to do it
      return j.mine || S.glowbelt.quiet[1 - i] > GONE || (kitchen && followersOf(S, i).length) ? v : null;
    }
    const mine = inKitchen(j.fx) === (i === cookOf(S));
    if (S.glowbelt.away[1 - i] < AWAY) return mine ? v : null;
    return mine ? v - 100 : v; // swap with them: their side first, whatever there is to do on this one
  },
  jobs(S, p, i, add, J) {
    send(S, p, add, J, 130);
    untangle(S, p, add, J);
    fuss(S, p, add, J, 26);
    greet(S, p, add, J, 24);
  },
  stroll: (S, p, i) =>
    cooks(S, i)
      ? [
          { x: -4.3, z: -0.2 },
          { x: -3.2, z: 2.3 },
          { x: -6.4, z: -0.4 },
        ]
      : [
          { x: 1.95, z: -0.2 },
          { x: 4.6, z: -1.35 },
          { x: 5.7, z: 3.4 },
        ],
  credit: { belt: 1.5, aglow: 1, pet: 1 },
  say(S, i, j) {
    const a = j.acts?.[0];
    if (a === 'putBelt') return 'Send it over on the belt. It glows for your partner';
    if (a === 'takeBelt') {
      const q = S.belts.flat().find(q => Math.abs(q.x - j.fx) < 0.3 && made(q.item)),
        who = q && whoFor(S, q.item);
      if (q && !who && S.belts.some(B => B.length > 1 && B[0] === q))
        return 'Nobody asked for this one. Take it off, so the rest can come through';
      return q ? `${thing(q.item)}${who ? ` for ${who}` : ''}. Pick it up, it glows` : null;
    }
    if (a === 'pet') {
      const g = S.guests.find(g => cuddly(g) && Math.hypot(g.x - j.fx, g.z - j.fz) < 0.6);
      return g ? `Pet ${g.name} while you wait. They will be ready sooner` : null;
    }
    return null;
  },
  why: (S, p) => `${NOTHING}. ${p.i === cookOf(S) ? 'Look who is on the way in' : 'Call out who is next'}`,
  trio: 1,
};
const cuddly = g =>
  g.state === 'soak' ||
  (g.state === 'mat' && g.wet > 0) ||
  (g.state === 'arrive' && !g.greeted && g.x > L.bounds.x0 && inKitchen(g.x));
/** What a guest is still waiting for from the kitchen, oldest guest first, and who may share it: what the order slips say. */
const wants = (S, g) => ({
  fizz:
    g.scent && !g.soaked && !(['in', 'soak'].includes(g.state) && S.pools[g.pool].scent === g.scent) ? g.scent : null,
  crown: g.wantCrown && !g.crown ? g.wantCrown : null,
});
const whoFor = (S, it) =>
  orders(S)
    .filter(o => o.at?.item === it)
    .map(o => o.g.name)
    .join(' and ');
/**
 * The order slips. One for every fizz and crown somebody still wants: { g, kind, type, at }. at says where the thing is by now
 * ({ item, x, y, z, front, size }, for its slip), or null while nobody has begun. A fizz is for two when two want the same; a crown for one.
 */
export function orders(S) {
  const have = [],
    // y: how high its slip hangs, front: how far in front
    put = (it, x, y, z, front, size = 1, item = it) => {
      const kind = { herb: 'fizz', flower: 'crown' }[it?.kind] || it?.kind;
      if (kind === 'fizz' || kind === 'crown')
        have.push({ kind, type: it.type, room: kind === 'fizz' ? 2 : 1, at: { item, x, y, z, front, size } });
    };
  // whatever is nearest to being used comes first
  S.pools.forEach((P, i) => {
    const free = P.seats.filter(id => id === null).length;
    if (P.scent && free) have.push({ kind: 'fizz', type: P.scent, room: free, at: { pool: i } });
  });
  const hands = done => {
    for (const p of S.players) if (p.item && made(p.item) === done) put(p.item, p.x, 2.35, p.z, 0);
  };
  hands(true);
  S.tosses.forEach(t => put(t.item, t.x, t.y + 1, t.z, 0));
  S.belts.forEach((B, i) => B.forEach(q => put(q.item, q.x, 0.62, L.belts[i].z, 0.34, 0.8)));
  S.tables.forEach((t, i) => t && put(t, L.tables[i].x, 0.72, L.tables[i].z, 0.42));
  S.floor.forEach(f => put(f.item, f.x, 1.2, f.z, 0.01));
  S.mortars.forEach(
    (m, i) => m.item && put({ kind: 'fizz', type: m.item }, L.mortars[i].x, 0.78, L.mortars[i].z, 0.48),
  );
  S.benches.forEach(
    (m, i) => m.item && put({ kind: 'crown', type: m.item }, L.benches[i].x, 0.8, L.benches[i].z, 0.42),
  );
  hands(false);
  const out = [];
  for (const g of S.guests) {
    if (['wave', 'leave', 'gone'].includes(g.state)) continue;
    const w = wants(S, g);
    for (const kind of ['fizz', 'crown']) {
      if (!w[kind]) continue;
      const q = have.find(q => q.kind === kind && q.type === w[kind] && q.room > 0);
      if (q) q.room--;
      if (q?.at.pool === undefined) out.push({ g, kind, type: w[kind], at: q?.at || null });
    }
  }
  return out;
}
/** Something finished in hand on the kitchen side: a belt goes that way. For the job lists of helpers, hints and players. */
export function send(S, p, add, J, v) {
  if (!made(p.item) || !inKitchen(p.x)) return;
  const along = p.x > -3 ? Math.min(3.6, Math.max(0, p.x + 3.1)) : 0; // near the start, or straight ahead of somebody further along
  L.belts.forEach((B, k) => {
    const x = B.x0 + 0.4 + along;
    if (S.belts[k].some(q => Math.abs(q.x - x) < 0.55)) return;
    add(v, J(x, B.z + (p.z < B.z ? -0.75 : 0.75), 'a', ['putBelt'], 0.35, { x, z: B.z }));
  });
}
/**
 * What the usual list leaves lying, which with two sides would hold up the whole day: something wanted far back on a full belt,
 * herbs and flowers that ended up on the bath side (they count as fizz on the way, but nobody grinds them there), three baths
 * poured for nobody, and full paws with no table left on this side.
 */
function untangle(S, p, add, J) {
  const host = !inKitchen(p.x),
    asked = orders(S),
    spoilt = S.pools.every(P => P.scent)
      ? L.pools.filter(
          (_, k) =>
            S.pools[k].seats.every(s => s === null) && !S.guests.some(g => !g.soaked && g.scent === S.pools[k].scent),
        )
      : [],
    now = it =>
      it.kind === 'fizz'
        ? (spoilt.length || S.pools.some(P => !P.scent)) && asked.some(o => o.kind === 'fizz' && o.type === it.type)
        : S.guests.some(g => g.wantCrown === it.type && !g.crown && g.soaked && g.wet === 0);
  if (p.item) {
    if (p.item.kind === 'fizz' && now(p.item))
      for (const P of spoilt) add(85, J(P.door.x, P.door.z, 'a', ['pour'], 0.3, P));
    if (L.tables.every((t, k) => S.tables[k] || inKitchen(t.x) === host)) add(12, J(p.x, p.z, 'a', ['DROP'], 9));
    return;
  }
  for (const { g, kind, type, at } of asked) {
    const stray = ['herb', 'flower'].includes(at?.item?.kind) && at.front && at.x > CANAL;
    if (kind === 'fizz' && (stray || (spoilt.length && !at)) && S.mortars.some(m => !m.item)) {
      const h = L.herbs.find(h => h.type === type);
      add(46, J(h.x, h.z + 0.85, 'a', ['takeHerb'], 0.3, h));
    } else if (kind === 'crown' && stray && (g.soaked || g.state === 'soak') && S.benches.some(m => !m.item)) {
      const h = L.flowers.find(h => h.type === type);
      add(48, J(h.x, h.z - 0.85, 'a', ['takeFlower'], 0.3, h));
    }
  }
  if (!host) return;
  S.belts.forEach((B, k) => {
    if (!B[0]?.there) return;
    const { x1, z } = L.belts[k],
      take = (v, q) =>
        add(v, J(Math.max(0.6, q.x), z + (p.z < z ? -0.75 : 0.75), 'a', ['takeBelt'], 0.3, { x: q.x, z }));
    let any = false;
    for (const q of B)
      if (x1 - q.x < REACH && made(q.item) && now(q.item)) {
        any = true;
        if (x1 - q.x >= 0.7 || spoilt.length) take(84, q);
      }
    if (!any && (B.length > 4 || B.some(q => made(q.item) && now(q.item)))) take(45, B[0]);
  });
}
/** A cuddle for whoever is in the bath or drying: something kind to do while you wait. */
export function fuss(S, p, add, J, v) {
  if (p.item) return;
  for (const g of S.guests) {
    if (g.petT > 0 || !cuddly(g) || g.state === 'arrive') continue;
    if (g.state === 'soak' && (!rightWater(S, g) || (1 - g.soakP) * g.soakNeed < 3)) continue;
    const D = g.state === 'soak' && L.pools[g.pool].door;
    if (D) add(v, J(g.x + (D.x - g.x) * 0.3, D.z, 'x', ['pet'], 0.35, g));
    else add(v, J(g.x, g.z + 0.8, 'x', ['pet'], 0.35, g));
  }
}
/** And a hello for whoever is on the way in. They walk right through the kitchen, so the cook meets everybody too. */
function greet(S, p, add, J, v) {
  if (p.item) return;
  for (const g of S.guests)
    if (g.state === 'arrive' && cuddly(g) && !(g.petT > 0) && inKitchen(g.x + 2))
      add(v, J(g.x + 0.9, g.z + 0.5, 'x', ['pet'], 0.35, g));
}
