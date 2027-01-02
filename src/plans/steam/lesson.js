// Hotel Waterlily, one small go at it: Madame Fig lies damp on the sofa, her coat needs three buds of steam, and Mochi's bath gives three.
import { LEVEL as L, SCENT } from '../../level.js';
import { guestById, pose } from '../../sim.js';

const AT = 1, // the bath in the middle, and the sofa over it
  WHAT = 'yuzu',
  fizz = q => q?.kind === 'fizz' && q.type === WHAT;
export default {
  steam({ S, C, m, st, wait, guest, lead, hands, holder, seat }) {
    const P = S.pools[AT];
    if (!m.set) {
      m.set = true;
      S.steam.guest = true;
      S.guests.length = 0;
      S.mats.fill(null);
      S.pools.forEach(q => q.seats.fill(null));
      Object.assign(S.steam[AT], { t: 0, used: 0, g: null, by: null });
      const mat = L.mats[AT];
      pose(S, 0, ['panda', 1, 'Madame Fig', null, null]); // a real guest, and then she lies down
      const f = S.guests.at(-1);
      S.photo.spots.fill(null);
      Object.assign(f, { x: mat.x, z: mat.z, state: 'mat', spot: AT, soaked: true, wet: 1, dryP: 0, fluff: 0 });
      S.mats[AT] = f.id;
      m.fig = f.id;
      const c = L.cushions[4];
      const g = seat(S.cushions || [], 4, { x: c.x, z: c.z, state: 'wait', cushion: 4 });
      g.scent = WHAT;
      P.scent = null;
    }
    const fig = guestById(S, m.fig),
      g = guest();
    if (fig?.bloom) return null;
    if (!g || !fig || fig.state !== 'mat' || fig.wet === 0 || (g.soaked && S.steam[AT].t <= 0)) {
      m.set = false; // somebody was led away, or the steam went up under an empty sofa
      for (const q of S.guests) if (q.state !== 'leave') q.state = 'leave';
      return wait('again', 'Let’s try that once more.');
    }
    const at = S.pools.findIndex(q => q.seats.includes(g.id));
    if (at < 0) {
      if (g.state === 'follow' || g.state === 'wait' || g.state === 'idle')
        return lead(
          'pool',
          'pool',
          L.pools[AT],
          'Madame Fig is damp, and her coat needs three drops of steam. Mochi’s bath gives three buds. So bring Mochi to the bath right under her {a}.',
        );
      return wait('move', 'On the way…');
    }
    if (at !== AT) {
      // next door: the sofa there is empty
      if (S.pools[at].scent) S.pools[at].scent = null;
      S.pools[at].seats.fill(null);
      g.state = 'follow';
      g.leader = C.people[0];
      Object.assign(g, { sink: 0, pool: -1, scent: WHAT });
      return wait('again', 'Nobody is on the sofa up there. The one in the middle!');
    }
    if (P.scent === WHAT)
      return wait(
        'rise',
        'Steam rises up the stem of the lily. Three buds, three drops: nothing is lost, and that pays most.',
      );
    if (P.scent) P.scent = null;
    if (g.state !== 'soak') return wait('move', 'In you go…');
    if (holder(fizz))
      return st(
        'pour',
        'pour',
        'a',
        L.pools[AT],
        'The bath starts when you pour, and not before: you choose the moment. Pour {a}.',
      );
    if (!S.tables.some(fizz) && !S.players.some(p => fizz(p.item)) && !S.floor.some(f => fizz(f.item))) {
      const t = S.tables.findIndex(q => !q);
      S.tables[Math.max(0, t)] = { kind: 'fizz', type: WHAT };
    }
    const t = S.tables.findIndex(fizz),
      f = S.floor.find(q => fizz(q.item));
    return (
      hands(() => false) ||
      (t >= 0
        ? st(
            'take',
            'takeTable',
            'a',
            L.tables[t],
            `${SCENT[WHAT].name} fizz stands ready on the table. Pick it up {a}.`,
          )
        : f
          ? st('take', 'takeFloor', 'a', f, 'Pick the fizz up again {a}.')
          : wait('hold', 'Your partner has the fizz.'))
    );
  },
};
