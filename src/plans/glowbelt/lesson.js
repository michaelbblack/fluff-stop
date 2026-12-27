// Neon Lane, one small go at it: Mochi sits in clear water and wants yuzu. One makes it and sends it over, the other picks it up,
// and it glows. Somebody alone learns the side with the guests, and the helper does the cooking.
import { LEVEL as L } from '../../level.js';
import { GLOW } from './plan.js';

const SCENT = 'yuzu',
  is = (kind, lit) => q => q?.kind === kind && q.type === SCENT && (lit === undefined || !!q.lit === lit);
export default {
  glowbelt({ S, C, m, st, wait, holder, hands, guest, seat, near }) {
    const P = S.pools[0],
      pool = L.pools[0],
      helper = !C.duo && S.players[1 - C.people[0]];
    if (!m.set) {
      m.set = true;
      const q = pool.seats[0];
      seat(P.seats, 0, { x: q.x, z: q.z, state: 'soak', pool: 0, spot: 0, scent: SCENT, wet: 1, sink: 1 });
    }
    // poured in next door: the pools share their water today, so nobody has to start again
    S.pools.forEach((Q, k) => {
      if (!k || Q.scent !== SCENT || !S.glowbelt.pools[k]) return;
      P.scent = SCENT;
      Q.scent = null;
      S.glowbelt.pools = [true, false, false];
    });
    const g = guest(),
      lit = S.glowbelt.pools[0];
    if (g.lit || g.state !== 'soak') return null; // led out already: they know their way about
    if (P.scent === SCENT && !lit) {
      P.scent = null; // carried over by hand: clear water, and once more
      g.soakP = 0;
      m.again = S.time + 3.5;
    }
    if (m.again > S.time) return wait('again', 'A lovely bath, but it does not glow. Send it by belt, and let the other one pick it up.'); // prettier-ignore
    if (P.scent === SCENT)
      return (
        hands(() => false) ||
        st('pet', 'pet', 'x', g, `The whole pool glows, and pays ${GLOW} more for everybody in it. Hold {x} beside Mochi: whoever gets a cuddle is ready sooner.`) // prettier-ignore
      );
    if (P.scent) P.scent = null; // some other herb. Mochi will wait for yuzu
    if (holder(is('fizz', true)))
      return st('pour', 'pour', 'a', pool, 'It glows, because your partner sent it! Pour it into Mochi’s pool {a}.');
    for (const [k, B] of S.belts.entries()) {
      if (B[0]?.there && B.length > 1 && !is('fizz')(B[0].item)) B.shift(); // nothing in the way of the yuzu
      const q = B.find(q => is('fizz')(q.item));
      if (!q) continue;
      if (helper && q.there) q.by = helper.i; // alone, whatever comes over counts as sent
      const end = { x: q.x, z: L.belts[k].z };
      return q.there
        ? hands(() => false) ||
            st('take', 'takeBelt', 'a', end, `${helper ? 'Your helper sent it over. Pick it up' : 'Now the other one of you picks it up'} here {a}, and watch.`) // prettier-ignore
        : wait('ride', 'There it goes, over the canal. It lights up as it rides…');
    }
    if (S.tosses.length) return wait('fly', 'There it goes…');
    if (holder(is('fizz')))
      return st('put', 'putBelt', 'a', near(L.belts.map(b => ({ x: b.x0 + 0.4, z: b.z }))), 'Now send it over: stand at the start of a belt and press {a}. Both belts run to the baths.'); // prettier-ignore
    const t = S.tables.findIndex(is('fizz')),
      f = S.floor.find(q => is('fizz')(q.item)),
      done = S.mortars.findIndex(q => q.item === SCENT && q.done),
      busy = S.mortars.findIndex(q => q.item === SCENT && !q.done),
      other = S.mortars.findIndex(q => q.item && q.item !== SCENT);
    if (holder(is('herb')))
      return st('mortar', 'putMortar', 'a', near(L.mortars.filter((_, i) => !S.mortars[i].item)) || L.mortars[0], 'Drop it in a bowl {a}.'); // prettier-ignore
    const free = () => hands(is('herb'));
    if (t >= 0) return free() || st('lift', 'takeTable', 'a', L.tables[t], 'Pick it up again {a}.');
    if (f) return free() || st('lift', 'takeFloor', 'a', f, 'Pick it up again {a}.');
    if (done >= 0) return free() || st('fizz', 'takeMortar', 'a', L.mortars[done], 'Yuzu fizz! Pick it up {a}.');
    if (busy >= 0) return free() || st('grind', 'work', 'a', L.mortars[busy], 'Hold {a} until it is ground.');
    if (helper) {
      m.cook ??= S.time + 2.5;
      if (S.time >= m.cook && !S.belts[0].some(q => q.x < L.belts[0].x0 + 1)) {
        m.cook = null;
        S.belts[0].push({ id: ++S.ids, item: { kind: 'fizz', type: SCENT }, x: L.belts[0].x0 + 0.4, by: helper.i });
      }
      return wait(
        'cook',
        'You look after the guests, your helper cooks. Mochi wants a yuzu bath, and it is on its way.',
      );
    }
    if (other >= 0 && S.mortars.every(q => q.item)) S.mortars[other].item = null; // both bowls full of something else
    return (
      free() ||
      st('herb', 'takeHerb', 'a', L.herbs.find(q => q.type === SCENT), 'The kitchen is left of the canal, the guests are on the right. Mochi wants a yuzu bath, so one of you cooks: pick some yuzu {a}.') // prettier-ignore
    );
  },
};
