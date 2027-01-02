// Hotel Waterlily: steam rises. Every bath warms the sofa right above it for as long as somebody soaks there, so today's bather dries
// the last one. A bath has so many buds of steam, a coat needs so many to dry: who goes under whom is what pays.
import { LEVEL as L } from '../../level.js';
import { whoEnters } from '../../sim/actions.js';
import { ev, guestById } from '../../sim/events.js';
import { admit, cap, follow, followersOf, needOf, soothe } from '../../sim/guests.js';
import { DT } from '../../sim/rules.js';
import { dryerRate } from '../../sim/gifts.js';

export const BUDS = { bunny: 3, duck: 5, sheep: 5, panda: 5, capybara: 7 }, // steam somebody's bath gives
  NEEDS = { bunny: 2, panda: 3, capybara: 4, duck: 5, sheep: 7 }; // and what their coat takes
export const BUD = 3, // seconds
  GRACE = 1.6, // the steam hangs about a little longer than the buds say
  PER = 25, // points a bud
  BLOOM = 90,
  FIRE = 16, // seconds by the fire, for anybody
  LAST_CALL = 26;
export const over = m => (m < 6 ? m % 3 : -1); // which bath a place on a sofa stands over. The armchairs are by the fire
export const lastCall = S => S.dayLength - S.time <= LAST_CALL;
const onSofa = (S, i) =>
  [i, i + 3]
    .map(m => guestById(S, S.mats[m]))
    .filter(g => g && g.wet > 0 && (g.state === 'mat' || g.state === 'toMat'));
/** What is left of the steam over this bath, in buds. */
export const left = (S, i) => Math.max(0, S.steam[i].t / BUD);
const bather = (S, i) => S.pools[i].seats.map(id => guestById(S, id)).find(g => g && !g.soaked);
/** The best use of so many buds for these coats: [points, buds used]. Two at most, one after the other. */
function best(buds, needs) {
  let b = [0, 0];
  const see = (...n) => {
    const s = n.reduce((a, c) => a + c, 0);
    if (s > buds + GRACE / BUD - 0.05) return;
    const pts = s * PER + (Math.abs(s - buds) < 0.01 ? BLOOM : 0);
    if (pts > b[0]) b = [pts, s];
  };
  needs.forEach((n, i) => {
    see(n);
    needs.slice(i + 1).forEach(m => see(n, m));
  });
  return b;
}

export default {
  hook: 'Steam rises. Who goes under whom?',
  words: 'The sheep is on the sofa. Put the capybara under her, then pour.',
  /** When to press the camera, for the plan page: this is where the gardens differ most. */
  when: 'Take it as soon as one guest is ready. Company adds nothing here',
  trick: {
    icon: 'steam',
    name: 'Warm steam',
    text: 'A bath warms the sofa right above it. Every bud of steam that dries a coat pays 25, and using up every bud pays more.',
  },
  pay: { base: 40, heart: 20, crown: 0, group: [0] },
  labels: { steam: 'Steam on a damp coat', bloom: 'Every bud used' },
  drying: 'steam',
  /** The same for everybody: what their bath gives, and what their coat needs. */
  kinds: Object.fromEntries(
    Object.keys(BUDS).map(k => [k, `Bath gives ${BUDS[k]} buds of steam. Coat needs ${NEEDS[k]}.`]),
  ),
  rules: { press: 2.5 },
  pace: { room: 5, most: 7 },
  visit: [
    ['water', 'Seat a guest under a damp one'],
    ['yuzu', 'Pour, and the steam rises'],
    ['steam', 'It dries whoever is on the sofa'],
    ['camera', 'Then the photo on the roof'],
  ],
  results(S) {
    const all = S.served.length,
      n = S.served.filter(g => g.parts.steam).length,
      b = S.served.filter(g => g.parts.bloom).length;
    return all
      ? [
          ['Guests dried by steam', `${n} of ${all}`],
          ['Lilies in full bloom', `${b}`],
        ]
      : [];
  },
  missed(S) {
    const fire = S.served.filter(g => !g.parts.steam),
      waste = S.steam.wasted || 0;
    return [
      [fire.reduce((a, g) => a + NEEDS[g.species] * PER, 0), 'coats dried without steam'],
      [waste * PER, 'steam that dried nobody'],
    ].filter(q => q[0] > 0);
  },
  next(S, { gap, star }) {
    const w = S.steam.wasted || 0;
    return (
      (w > 4
        ? `${w} buds of steam dried nobody. Have somebody on the sofa before you pour.`
        : `Look for a bath and coats with the same number of buds: using them all pays ${BLOOM} more.`) +
      ` ${star[0].toUpperCase()}${star.slice(1)} was ${gap} away.`
    );
  },
  praise: S =>
    S.served.length && S.steam.wasted * 2 <= S.served.length
      ? 'Hardly any steam was lost.'
      : S.served.filter(g => g.parts.bloom).length >= 6
        ? 'So many lilies in full bloom!'
        : null,
  tips: {
    pool: null,
    wet: null, // waiting on a sofa for the right bath is what this house is for
    photo: { text: 'dry, waiting for a photo', tip: 'Nobody pays more for company here. Take the photo at once.' },
  },
  cheer: (e, S) => {
    const now = S.served.filter(g => g.photo === S.photos.at(-1)?.time);
    return [
      `${now.some(g => g.parts.bloom) ? 'In full bloom!' : 'Lovely!'} +${e.total}`,
      e.bonus ? 'Both of you in it!' : '',
    ];
  },
  album: q => (q.bloom ? 'steam' : null),
  want(S, g) {
    if (g.soaked && g.wet > 0) return ['steam', `Needs ${NEEDS[g.species]} buds`];
    return null;
  },
  /** What a coat needs stands in the world as a row of buds (stage.js). */
  bubble(S, g) {
    if (g.soaked && g.wet > 0 && g.state !== 'soak') return false;
    if (!g.soaked && g.state === 'follow') return { icon: g.scent, cls: 'small side', x: g.x + 0.42, y: 0.62 };
    return null;
  },
  bonus: (S, g) => ({ steam: (g.buds || 0) * PER, bloom: g.bloom ? BLOOM : 0 }),
  seated: true, // fizz goes in with somebody in the water, never before
  guests: book => {
    let last = 'mint';
    return book.map(([species, variant, name, scent]) => [species, variant, name, (last = scent || last), null]);
  },
  begin(S) {
    // t: seconds of steam left. n: buds this bath has. used: buds that dried somebody. g: who is drying
    S.steam = L.pools.map(() => ({ t: 0, n: 0, used: 0, g: null }));
    S.steam.guest = false;
  },
  tick(S) {
    if (!S.steam.guest && S.arriveIn < 1e6) {
      // somebody from last night is on the sofa already
      S.steam.guest = true;
      const g = admit(S, ['panda', 1, 'Madame Fig', 'mint', null], {
        x: L.mats[1].x,
        z: L.mats[1].z,
        state: 'mat',
        spot: 1,
        soaked: true,
        wet: 1,
        soakP: 1,
      });
      S.mats[1] = g.id;
    }
    S.steam.forEach((T, i) => {
      const b = bather(S, i);
      if (b && b.state === 'soak' && S.pools[i].scent === b.scent && T.by !== b.id) {
        Object.assign(T, { by: b.id, n: BUDS[b.species], t: BUDS[b.species] * BUD + GRACE, used: 0, g: null });
        ev(S, 'steam', L.pools[i], { i, n: T.n });
      }
      if (T.t > 0 && (T.t = Math.max(0, T.t - DT)) === 0) {
        T.end = S.time;
        S.steam.wasted =
          (S.steam.wasted || 0) +
          Math.max(0, T.n - T.used - (T.g === null ? 0 : NEEDS[guestById(S, T.g)?.species] || 0));
      }
      const on = guestById(S, T.g);
      if (T.g !== null && (!on || on.state !== 'mat' || on.wet === 0)) {
        if (on?.wet === 0 && !on.buds) {
          on.buds = NEEDS[on.species];
          T.used += on.buds;
          if (T.used === T.n) on.bloom = true;
          ev(S, 'pressed', on, { g: on.id, n: on.buds, bloom: !!on.bloom, i });
        }
        T.g = null;
      }
      // the steam only starts on a coat it can finish: nobody is left half dry
      if (T.g === null && T.t > 0) {
        const q = onSofa(S, i)
          .filter(g => g.state === 'mat' && NEEDS[g.species] * BUD <= T.t + 0.001 && T.used + NEEDS[g.species] <= T.n)
          .sort((a, b) => NEEDS[b.species] - NEEDS[a.species])[0];
        if (q) {
          T.g = q.id;
          q.dryP = 0;
        }
      }
    });
    for (const g of S.guests) if (g.state === 'soak' || (g.state === 'mat' && g.wet > 0)) g.mood = 0;
  },
  /** Steam dries whoever it has chosen. The fire dries anybody, and near closing the whole house is warm. */
  dries(S, g) {
    const i = over(g.spot);
    const who = dryerRate(S.players[g.sat ?? 0]);
    // a good hand makes the steam quicker; nobody makes it slower, or a coat would be left half dry
    if (i >= 0 && S.steam[i].g === g.id) return (Math.max(1, who) * soothe(S, g)) / (NEEDS[g.species] * BUD);
    if (i >= 0 && !lastCall(S)) return 0;
    return (who * soothe(S, g)) / (i < 0 ? FIRE : 9);
  },
  on(S, e) {
    if (e.type === 'photo') {
      const q = S.photos.at(-1);
      q.bloom = S.served.some(g => g.photo === q.time && g.parts.bloom);
    }
    if (e.type !== 'place') return;
    const g = guestById(S, S.mats[L.mats.findIndex(m => m.x === e.x && m.z === e.z)]);
    if (g) g.sat = e.p;
  },
  early(S, p, t) {
    if (t.act !== 'pour' || lastCall(S)) return null;
    const b = bather(S, t.i);
    if (!b || onSofa(S, t.i).length) return null;
    return S.guests.some(g => g.soaked && g.wet > 0 && (g.state === 'follow' || g.state === 'ready'))
      ? 'Nobody on the sofa yet. Pour now?'
      : null;
  },
  /** The fizz starts a bath, so it takes somebody in the water. With nobody there yet, whoever is behind you goes first. */
  offer(S, p, t) {
    if (t.act === 'mat') return { ...t, label: this.fitsOn(S, p, t) || t.label, words: true };
    if (t.act !== 'pool' && (t.act !== 'pour' || bather(S, t.i))) return t;
    const g = whoEnters(S, p, t.i)[0];
    if (!g) return t.act === 'pool' ? t : null;
    const on = onSofa(S, t.i)
        .filter(q => S.steam[t.i].g !== q.id)
        .map(q => NEEDS[q.species]),
      n = BUDS[g.species],
      used = Math.round(best(n, on)[1]);
    // what this bath would do for whoever lies over it
    const fits = !on.length
      ? 'Hop in: sofa empty'
      : used === n
        ? `Hop in: all ${n} buds!`
        : `Hop in: ${used} of ${n} buds`;
    return {
      ...t,
      act: 'pool',
      label: t.act === 'pool' && t.label === 'Swap' ? fits.replace('Hop in', 'Swap') : fits,
      words: true,
    };
  },
  /** The same from the other side: a damp guest and a sofa with a bath already going under it. */
  fitsOn(S, p, t) {
    const i = over(t.i),
      g = followersOf(S, p.i).find(g => needOf(g) === 'dry');
    if (!g) return null;
    if (i < 0) return 'By the fire';
    const b = bather(S, i);
    if (!b || S.steam[i].by === b.id) return null;
    const on = onSofa(S, i).map(q => NEEDS[q.species]),
      n = BUDS[b.species],
      used = Math.round(best(n, [...on, NEEDS[g.species]])[1]);
    return used === n ? `Sit here: all ${n} buds!` : `Sit here: ${used} of ${n} buds`;
  },
  actions(S, p, c, near, button) {
    if (button !== 'a' || followersOf(S, p.i).length >= cap(p)) return;
    for (const g of S.guests)
      if (g.state === 'mat' && g.wet > 0 && !S.steam.some(T => T.g === g.id))
        c(near(g), { kind: 'guest', i: g.id, x: g.x, z: g.z, act: 'lift', label: 'Move along' }, 0.45);
  },
  act(S, p, t) {
    if (t.act !== 'lift') return false;
    const g = guestById(S, t.i);
    if (g) follow(S, p, g);
    return true;
  },

  trio: 1,
  job(S, p, i, v, j) {
    const a = j.acts?.[0],
      late = lastCall(S);
    if (a === 'pour') {
      if (late) return v;
      const k = poolAt(j),
        b = bather(S, k);
      if (!b) return null; // pour when somebody sits there
      const on = onSofa(S, k).map(g => NEEDS[g.species]),
        now = worth(BUDS[b.species], on),
        then = worth(BUDS[b.species], [...on, ...onTheWay(S)]),
        waited = S.time - Math.max(b.log.soak || 0, S.steam[k].end || 0);
      // somebody who fits better is nearly there
      if (then > now + 40 && waited < (on.length ? 5 : 9)) return null;
      return v + now / 8 - (on.length ? 0 : 30);
    }
    if (a === 'pool') {
      const k = poolAt(j),
        g = followersOf(S, i).find(g => !g.soaked),
        up = S.pools[k].seats.some(id => guestById(S, id)?.state === 'ready');
      if (!g) return v;
      return v + fitUnder(S, k, g) / 6 - 12 + (up ? 4 : 0);
    }
    if (a === 'mat' || a === 'matSwap') {
      const k = over(L.mats.findIndex(q => q.x === j.fx && q.z === j.fz)),
        g = followersOf(S, i).find(g => needOf(g) === 'dry');
      if (!g || late) return v;
      if (k < 0) return S.time > 30 && waitsLong(S, g) ? v - 6 : null;
      const there = onSofa(S, k)
          .filter(q => S.steam[k].g !== q.id)
          .map(g => NEEDS[g.species]),
        room = roomOver(S, k),
        n = NEEDS[g.species];
      // full places, or no bath that could ever do: somewhere else is better
      const gain = worth(room, [...there, n]) - worth(room, there);
      return v - 20 + gain / 7;
    }
    if (a === 'invite') {
      const g = S.guests.find(g => g.x === j.fx && g.z === j.fz);
      if (g && !g.soaked) {
        const open = [0, 1, 2].filter(k => S.pools[k].seats[0] === null);
        if (!open.length) return null;
        return v + Math.max(...open.map(k => fitUnder(S, k, g))) / 8;
      }
    }
    return v;
  },
};
const poolAt = j => L.pools.findIndex(q => q.x === j.fx && q.z === j.fz),
  worth = (buds, needs) => best(buds, needs)[0],
  /** What this guest's bath would do for whoever sits over bath k, less what it would waste. */
  fitUnder = (S, k, g) => {
    const on = onSofa(S, k)
        .filter(q => S.steam[k].g !== q.id)
        .map(g => NEEDS[g.species]),
      n = BUDS[g.species];
    if (!on.length) return 30 - n * 3; // keep the long baths for somebody who needs them
    const [pts, used] = best(n, on);
    return pts - (n - used) * 12;
  },
  /** Coats that will want a sofa in the next few seconds. */
  onTheWay = S =>
    S.guests
      .filter(
        g =>
          (g.soaked && g.wet > 0 && ['follow', 'out', 'ready'].includes(g.state)) ||
          (g.state === 'soak' && g.soakP > 0.85),
      )
      .map(g => NEEDS[g.species]),
  /** Buds still to come over bath k that nobody has yet. */
  roomOver = (S, k) => {
    const b = bather(S, k),
      T = S.steam[k],
      on = guestById(S, T.g);
    if (T.t > 3) return Math.floor(T.t / BUD - (on ? NEEDS[on.species] * (1 - on.dryP) : 0) - 0.9);
    return b ? BUDS[b.species] : 5;
  };
const waitsLong = (S, g) => NEEDS[g.species] === 7 && !S.guests.some(q => q.species === 'capybara' && !q.soaked);
