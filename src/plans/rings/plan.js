// Snowdrop Ridge: steam rings. Once a bath is done, a guest who stays in warm water earns a ring every few seconds, and the last
// one is the best. Fewer guests, each worth far more: the only garden where leaving somebody be is the right thing to do.
import { LEVEL as L } from '../../level.js';
import { whoEnters } from '../../sim/actions.js';
import { ev, guestById } from '../../sim/events.js';
import { soothe } from '../../sim/guests.js';
import { DT, GIFT, timeOf } from '../../sim/rules.js';

export const FULL = 5; // rings
const PAYS = [0, 10, 30, 60, 100, 150], // for no ring, one, two ...
  LAST_CALL = 22, // seconds before closing when whoever is ready may as well come out
  HUSH = 1; // seconds after somebody has come out when the same pool only smiles at another press

/** Rings over this guest, 0 to 5. */
export const ringsOf = g => Math.min(FULL, Math.floor((g?.steam || 0) + 1e-6));
export const lastCall = S => S.dayLength - S.time <= LAST_CALL;
const stays = (S, g) => ringsOf(g) < FULL && !lastCall(S),
  readyIn = (S, i) => S.pools[i].seats.map(id => guestById(S, id)).filter(g => g?.state === 'ready'),
  poolAt = j => L.pools.findIndex(q => q.x === j.fx && q.z === j.fz),
  cold = (S, i) => S.pools[i].warm <= 0;
/** Would a tap at this pool do anything: somebody with every ring to bring out, or a free seat for somebody behind you? */
const taps = (S, p, i) => readyIn(S, i).some(g => !stays(S, g)) || whoEnters(S, p, i).length > 0;
/** Had their cuddle for today, or has no ring left to gain by it. */
const petted = g => g.ringPet || ringsOf(g) >= FULL;

export default {
  hook: 'They love to stay in. The fifth steam ring is the best.',
  words: 'Leave them in until all five rings are up. You keep the fires going, I look after the towels.',
  /** When to press the camera, for the plan page: this is where the gardens differ most. */
  when: 'Take it as soon as one guest is ready. Company adds nothing here',
  trick: {
    icon: 'rings',
    name: 'Steam rings',
    text: 'Guests who stay in after their bath earn a ring every 5 seconds, up to five. Pet them once for the next ring.',
  },
  pay: { base: 40, heart: 20, crown: 0, group: [0] },
  labels: { rings: 'Steam rings' },
  rules: { cool: 60, ring: 5 },
  bonus: (S, g) => ({ rings: PAYS[ringsOf(g)] }),
  guests: book => book.map(([species, variant, name]) => [species, variant, name, null, null]),
  visit: [
    ['two', 'Invite a guest to any pool'],
    ['log', 'Keep the fires going'],
    ['rings', 'Wait for five rings'],
    ['towel', 'Towel dry on a mat'],
    ['camera', 'Then the photo'],
  ],
  tips: {
    pool: null, // staying in is what this garden is for
    photo: {
      text: 'dry, waiting for a photo',
      tip: 'Except for the scarf trio, nobody pays more for company here. Take the photo at once.',
    },
  },
  /** Lines of its own on the results page. */
  results(S) {
    const n = S.served.filter(g => g.rings >= FULL).length;
    return S.served.length ? [['Guests with all five rings', `${n} of ${S.served.length}`]] : [];
  },
  /** What the day could still have paid, for the line about the next star. */
  missed(S) {
    const lost = S.served.reduce((a, g) => a + PAYS[FULL] - g.parts.rings, 0);
    return lost ? [[lost, 'rings they never got']] : [];
  },
  /** The first line of advice when rings were the dearest thing missed today. */
  next(S, { gap, star, fmt }) {
    const most = S.served.reduce((a, g) => Math.max(a, g.parts.rings), 0),
      early = S.served.filter(g => g.rings < FULL).length;
    return (
      (most < PAYS[FULL]
        ? `A guest with all five rings pays ${fmt(PAYS[FULL])} more.`
        : `${early} guest${early === 1 ? '' : 's'} left before the fifth ring. It is worth ${PAYS[FULL] - PAYS[FULL - 1]} by itself.`) +
      ` ${star[0].toUpperCase()}${star.slice(1)} was ${gap} away.`
    );
  },
  praise: S =>
    S.served.filter(g => g.rings >= FULL).length * 2 < S.served.length
      ? null
      : 'Nobody was hurried. Put two of the same kind in one pool, and they finish together.',
  cheer(e, S) {
    const now = S.served.filter(g => g.photo === S.photos.at(-1)?.time),
      all = now.length && now.every(g => g.rings >= FULL);
    return [`${all ? 'Warm all the way through!' : 'Lovely!'} +${e.total}`, e.bonus ? 'Both of you in it!' : ''];
  },

  begin(S) {
    S.rings = { hush: S.pools.map(() => 0) };
  },
  /** Every ring takes a warm pool. A cold one keeps what they have, and nobody minds the wait. */
  tick(S) {
    const H = S.rings.hush;
    for (let i = 0; i < H.length; i++) if (H[i] > 0) H[i] -= DT;
    for (const g of S.guests) {
      if (g.state === 'soak') g.mood = 0;
      if (g.state !== 'ready' || cold(S, g.pool) || g.steam >= FULL) continue;
      rise(S, g, (DT * soothe(S, g) * (g.swift ? GIFT.water : 1)) / timeOf('ring'));
    }
  },
  on(S, e) {
    if (e.type === 'out') {
      const g = guestById(S, e.g);
      S.rings.hush[e.i] = HUSH;
      g.log.rings = ringsOf(g);
    } else if (e.type === 'photo') {
      const q = S.photos.at(-1);
      q.rings = S.served.filter(g => g.photo === q.time).every(g => g.rings >= FULL);
    } else if (e.type === 'pet') {
      const g = guestById(S, e.g);
      if (g.state !== 'ready' || petted(g)) return;
      g.ringPet = true;
      rise(S, g, 1);
    }
  },

  stays,
  early(S, p, t) {
    if (t.act !== 'pool') return null;
    const up = readyIn(S, t.i);
    if (!up.length || taps(S, p, t.i)) return null;
    return up.some(ringsOf)
      ? `Come out, ${up.map(ringsOf).join(' and ')} of ${FULL} rings?`
      : 'Come out, no rings yet?';
  },
  offer(S, p, t) {
    if (t.act !== 'pool') return t;
    if (!taps(S, p, t.i) && S.rings.hush[t.i] > 0)
      return {
        ...t,
        held: false,
        act: 'linger',
        label: `${readyIn(S, t.i)[0]?.name || 'Your friend'} stays in`,
        words: true,
      };
    if (this.early(S, p, t))
      return { ...t, label: whoEnters(S, p, t.i, true).length ? 'Swap early' : 'Come out early' };
    // a friend who is staying does not have to move over for somebody new
    if (t.label === 'Swap' && !readyIn(S, t.i).some(g => !stays(S, g)) && whoEnters(S, p, t.i).length)
      return { ...t, label: 'Hop in' };
    return t;
  },
  act: (S, p, t) => t.act === 'linger',
  actions(S, p, c, near, button) {
    if (button !== 'x' || p.item) return;
    for (const g of S.guests) {
      if (g.state !== 'ready') continue;
      const P = L.pools[g.pool], // from the edge of the pool, not from the middle of it
        more = !petted(g);
      // whoever has had theirs may still be petted, just for love: X at a pool never becomes the question about coming out
      c(
        near(g) - Math.min(P.rx, P.rz),
        {
          kind: 'guest',
          i: g.id,
          x: g.x,
          z: g.z,
          act: 'pet',
          label: more ? 'Pet for a ring' : 'Pet',
          low: true,
          words: more,
          quiet: !more,
        },
        more ? -0.3 : 0.6,
      );
    }
  },

  /** Whoever works for you leaves them in, keeps the fires going and has a paw free for a cuddle. */
  job(S, p, i, v, j) {
    if (j.acts?.[0] !== 'pool') return v;
    const k = poolAt(j);
    return taps(S, p, k) ? v : null;
  },
  jobs(S, p, i, add, J) {
    if (p.item) return;
    for (const g of S.guests) {
      if (g.state !== 'ready' || petted(g)) continue;
      const D = L.pools[g.pool].door;
      add(34, J(g.x + (D.x - g.x) * 0.3, D.z, 'x', ['pet'], 0.35, g));
    }
  },
  say(S, i, j) {
    const a = j.acts?.[0];
    if (a === 'pet') {
      const g = S.guests.find(g => g.state === 'ready' && !petted(g) && Math.hypot(g.x - j.fx, g.z - j.fz) < 2);
      return g ? `Pet ${g.name} for the next ring` : null;
    }
    const k = a === 'pool' ? poolAt(j) : -1,
      up = k < 0 ? [] : readyIn(S, k),
      out = up.filter(g => !stays(S, g)).map(g => g.name);
    if (out.length)
      return ringsOf(up.find(g => !stays(S, g))) < FULL
        ? `Closing soon. ${out.join(' and ')} can come out now`
        : `${out.join(' and ')} ${out.length > 1 ? 'have' : 'has'} all five rings. Time to come out`;
    return up.length ? 'There is a free seat in this pool' : null;
  },
  why: () => 'The rings are still rising. Leave them to it',
  /** The badge on a picture of somebody with every ring. */
  album: q => (q.rings ? 'snow' : null),
  /** Whoever comes along to the photo has been in the warm: a knitted cap for the way home. */
  wears: (S, g) => (g.soaked && g.wet === 0 ? 'wear:cap' : null),
  /** The rings over their heads are in the world (stage.js). In a cold pool only the fire matters, and that has a sign of its own. */
  bubble: (S, g) => (g.state === 'ready' ? false : null),
  want(S, g) {
    if (g.state !== 'ready') return null;
    const n = ringsOf(g);
    return n >= FULL ? ['snow', 'All five!'] : ['rings', `${n} of ${FULL} rings`];
  },
  trio: 1,
};

function rise(S, g, by) {
  const was = ringsOf(g);
  g.steam = Math.min(FULL, (g.steam || 0) + by);
  const n = ringsOf(g);
  if (n > was) ev(S, 'ring', g, { g: g.id, n, species: g.species });
}
