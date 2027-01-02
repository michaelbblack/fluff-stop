// Maple Hollow: dress the arch before the fair opens. Twelve garlands, three to a row, and every full row pays for every guest
// photographed afterwards. A high paw at the arch opens the fair: then the camera works and the hanging is over.
import { LEVEL as L } from '../../level.js';
import { ev } from '../../sim/events.js';
import { empty } from '../../sim/state.js';
import { timeOf } from '../../sim/rules.js';

export const HOOKS = 12,
  ROW = 3,
  ROWS = HOOKS / ROW,
  WORTH = [0, 20, 80, 180, 210], // for each guest, by full rows
  OPENS = 140; // seconds: if nobody has opened the fair by now, it opens by itself
const LEG = 1.95,
  SHARE = { pair: 140, spare: 34 }, // what weaving is worth to whoever has taken it on, and to the other one
  FOR_GUESTS = { invite: 1, enter: 1, out: 1, place: 1, pet: 1 },
  COUNT = ['no', 'one', 'two', 'three', 'four'];
export const count = n => COUNT[n];
export const rowsWord = n => (n === 1 ? 'one row' : `${COUNT[n]} rows`);
/** The two legs of the arch, left and right: a garland can be hung on either. */
export const legs = () => [-1, 1].map(s => ({ x: L.photo.arch.x + s * LEG, z: L.photo.arch.z }));
/** Seconds until the fair opens by itself. A shorter day has it sooner; lessons and the garden behind a menu never do. */
export const opensIn = S => (S.arriveIn > 1e6 ? 1e9 : Math.min(OPENS, (S.dayLength * OPENS) / 240) - S.time);
export const rowsUp = S => Math.floor(S.garland.n / ROW);
const loose = t => t?.kind === 'flower' || t?.kind === 'crown';
/** Around the arch and its camera: where a high paw means "open the fair". */
const atArch = (p, more = 0) => {
  const A = L.photo.arch;
  return Math.abs(p.x - A.x) < 2.7 + more && p.z > A.z - 1.2 - more && p.z < L.photo.camera.z + 1 + more;
};
/** Whoever is at the arch with a finished garland in their paws hangs it up before the ribbon falls. */
const lastMinute = S => S.players.filter(p => p.item?.kind === 'crown' && atArch(p, 1.8));
/** How many rows the fair would open with right now. */
export const wouldOpen = S => Math.floor(Math.min(HOOKS, S.garland.n + lastMinute(S).length) / ROW);
/** Which hook of the row in hand this leg reaches first: its own side, then the top, then the far side. */
const hookFor = (G, leg) => {
  const first = Math.floor(G.n / ROW) * ROW;
  return (leg ? [2, 1, 0] : [0, 1, 2]).map(k => first + k).find(k => G.hung[k] === null);
};
/** Garlands hung, being woven, lying about or on their way. */
const underWay = S =>
  S.garland.n +
  S.benches.filter(m => m.item).length +
  [...S.players.map(p => p.item), ...S.tables, ...S.floor.map(f => f.item), ...S.tosses.map(t => t.item)].filter(loose)
    .length;

function hang(S, p, t, last = false) {
  const G = S.garland,
    slot = hookFor(G, t.i),
    flower = p.item.type;
  G.hung[slot] = flower;
  G.n++;
  G.by[p.i]++;
  G.look = { t: S.time, x: t.x, z: t.z };
  p.item = null;
  const rows = rowsUp(S),
    full = G.n % ROW === 0;
  ev(S, 'hang', t, { p: p.i, slot, flower, n: G.n, row: Math.floor(slot / ROW), full, rows, worth: WORTH[rows], last });
}
/** Ribbon off, lanterns on. Every flower still lying about goes up in the air, so nobody is left holding one. */
function openFair(S, by) {
  const G = S.garland;
  for (const p of lastMinute(S)) {
    const i = p.x < L.photo.arch.x ? 0 : 1;
    if (G.n < HOOKS) hang(S, p, { i, ...legs()[i] }, true);
  }
  G.open = true;
  G.at = S.time;
  G.rows = rowsUp(S);
  G.byPaw = by;
  const spare = [];
  S.benches.forEach((m, i) => {
    if (m.item) spare.push({ ...L.benches[i], type: m.item });
    S.benches[i] = empty();
  });
  for (const p of S.players)
    if (loose(p.item)) {
      spare.push({ x: p.x, z: p.z, type: p.item.type });
      p.item = null;
    }
  S.tables.forEach((t, i) => {
    if (!loose(t)) return;
    spare.push({ ...L.tables[i], type: t.type });
    S.tables[i] = null;
  });
  for (const list of [S.floor, S.tosses])
    for (let i = list.length - 1; i >= 0; i--)
      if (loose(list[i].item)) spare.push({ x: list[i].x, z: list[i].z, type: list.splice(i, 1)[0].item.type });
  for (const g of S.guests) g.happy = 1;
  ev(S, 'fair', { x: L.photo.arch.x, z: L.photo.arch.z + 1 }, { rows: G.rows, worth: WORTH[G.rows], by, spare });
}
/** Who weaves: as agreed on the plan page. But a helper looks at what you are really doing and takes the other half. */
function weaver(S, i, as) {
  const o = 1 - i,
    G = S.garland,
    agreed = S.choice === i;
  if (!as) return agreed;
  const idle = S.time - G.last[o]; // seconds since the other one last had to do with flowers
  return agreed ? !(G.last[o] > 0 && idle < 14) : idle > 22 && S.time > 22;
}
/** Nobody is seeing to the guests: the other one has done nothing for them in a good while. */
const forgotten = (S, i) => S.time - S.garland.kind[1 - i] > 24;
/** Seconds one more garland would take a pair like this, judged by how it has gone so far. */
const pace = S => (S.garland.n ? S.time / (S.garland.n + 0.5) : 14);
/** Enough rows are up for a good fair, or there is no time left to finish another. */
export function dressed(S) {
  const G = S.garland,
    r = rowsUp(S);
  if (G.n >= HOOKS) return true;
  if (r < 3) return false;
  return S.time + (HOOKS - G.n) * pace(S) > 84; // the fourth row is only worth it to somebody quick
}
/** Is there still time to start on one more, and would it still count? */
const timeFor = S => {
  const left = ROW - (underWay(S) % ROW), // how many it takes to fill the row it would belong to
    need = left * Math.min(12, pace(S));
  return opensIn(S) > Math.max(timeOf('weave') + 6, need);
};
const ready = S => S.guests.filter(g => g.state === 'spot' || g.state === 'toSpot').length;

export default {
  hook: 'Dress the arch, then open the fair. Full rows pay all day.',
  words: 'You weave, I get the first guests washed and dry, and we open together when the third row is up.',
  /** When to press the camera, for the plan page: this is where the gardens differ most. */
  when: 'None before the fair opens. After that, take it as soon as one guest is ready',
  trick: {
    icon: 'garland',
    name: 'Dress the arch',
    text: 'Three garlands make a row. More rows pay more for every guest. No photos until a high paw at the arch opens the fair.',
  },
  choice: {
    key: 'weaver',
    question: 'Who weaves?',
    options: [
      [1, '{1} weaves, {0} sees to the guests'],
      [0, '{0} weaves, {1} sees to the guests'],
    ],
  },
  pay: { base: 40, heart: 20, crown: 0, group: [0] },
  labels: { rows: 'Rows on the arch' },
  bonus: S => ({ rows: WORTH[S.garland.rows] }),
  visit: [
    ['peony', 'Weave and hang garlands'],
    ['two', 'Guests: any pool'],
    ['towel', 'Dry on a mat'],
    ['paw', 'High paw: open the fair'],
    ['camera', 'Photo at the arch'],
  ],
  rules: { weave: 6 },
  /** Nobody here asks for a scent or a crown: they came for the fair. */
  guests: book => book.map(([species, variant, name]) => [species, variant, name, null, null]),
  wears: (S, g) => (g.soaked && g.wet === 0 && !['in', 'soak', 'ready', 'out'].includes(g.state) ? 'wear:leaf' : null),

  tips: {
    // everybody waits for the opening: that is the plan, not a slow step
    photo: null,
    wait: { usual: 16 },
  },
  /** How the day opened, in its own two lines on the results page. */
  results(S) {
    const G = S.garland,
      total = G.by[0] + G.by[1];
    if (!G.open) return [];
    const when = `${Math.floor(G.at / 60)}:${String(Math.floor(G.at % 60)).padStart(2, '0')}`,
      out = [[`Opened with ${rowsWord(G.rows)}`, `after ${when}`]];
    if (total) out.push(['Garlands woven into the arch', `${total}`]);
    return out;
  },
  /** What the day could still have paid: the next row, as long as it was a big one. */
  missed(S) {
    const { rows } = S.garland;
    return rows < 3 && S.served.length
      ? [[(WORTH[3] - WORTH[rows]) * S.served.length, `rows that were not up yet`]]
      : [];
  },
  next(S, { gap, star, fmt }) {
    const { rows, byPaw } = S.garland,
      n = 3 - rows,
      more = (WORTH[3] - WORTH[rows]) * S.served.length;
    return (
      `${n === 1 ? 'A third row' : `${n === 2 ? 'Two' : 'Three'} more rows`} before the opening would have added about ${fmt(more)}. ` +
      `${star[0].toUpperCase()}${star.slice(1)} was ${gap} away.` +
      (byPaw === 'itself' && rows ? ' And a high paw at the arch opens the fair as soon as you like.' : '')
    );
  },
  praise: S => (S.garland.rows < 3 ? null : ''),
  /** The arch is what there is to see until the opening: whoever waits beside a full one keeps quiet about it. */
  bubble: (S, g) =>
    !S.garland.open && !S.photo.spots.includes(null) && g.state === 'idle' && g.soaked && g.wet === 0 && atArch(g)
      ? false
      : null,
  /** Everybody under the arch turns to look when a garland goes up. */
  look(S, g) {
    const q = S.garland.look;
    return q && !S.garland.open && S.time - q.t < 2.4 && g.state === 'spot' ? { x: q.x, y: 1.1, z: q.z } : null;
  },

  begin(S) {
    // hung: the flower on each hook, row by row (left, top, right). last: when each of you last had to do with flowers.
    // kind: and when with a guest
    S.garland = {
      hung: Array(HOOKS).fill(null),
      n: 0,
      open: false,
      at: 0,
      rows: 0,
      by: [0, 0],
      last: [0, 0],
      kind: [0, 0],
    };
  },
  tick(S) {
    const G = S.garland;
    if (G.open) return;
    for (const p of S.players) {
      if (loose(p.item) || p.work?.kind === 'weave') G.last[p.i] = S.time;
      if (p.raise > 0 && S.spirit < 1 && !atArch(p)) p.raise = 0; // walked away: it was not meant after all
    }
    if (opensIn(S) <= 0) openFair(S, 'itself');
  },
  on(S, e) {
    if (FOR_GUESTS[e.type]) S.garland.kind[e.p] = S.time;
    if (e.type === 'hipaw' && e.plan && !S.garland.open) openFair(S, 'paw');
  },
  /** The camera has its cover on until the fair opens. */
  shut: S => !S.garland.open,
  paw(S, p) {
    if (S.garland.open || !atArch(p)) return null;
    return `Open the fair with ${rowsWord(wouldOpen(S))}`;
  },
  /** Opening is for good. With fewer rows than it could be, a helper waits a little, in case that paw was only a hello. */
  doubt: S => wouldOpen(S) < 3 && opensIn(S) > 20 && opensIn(S) < 1e6,
  sorry(S, p) {
    if (S.garland.open || !atArch(p)) return null;
    if (p.item?.kind === 'flower') return 'Weave it at a bench first';
    const full = !S.photo.spots.includes(null);
    return full && S.guests.some(g => g.state === 'follow' && g.leader === p.i && g.soaked && g.wet === 0)
      ? 'Full. They can wait here until the fair opens'
      : null;
  },
  actions(S, p, c, near, button) {
    const G = S.garland;
    if (button !== 'a' || G.open || G.n >= HOOKS || p.item?.kind !== 'crown') return;
    legs().forEach((q, i) =>
      c(near(q) - 0.25, { kind: 'arch', i, x: q.x, z: q.z, act: 'hang', label: 'Hang it up' }, -0.6),
    );
  },
  /** Once the fair is open the flowers are only there to look at. */
  offer(S, p, t) {
    if (t.act === 'putBench') return { ...t, label: 'Weave a garland' };
    return S.garland.open && t.act === 'takeFlower' ? null : t;
  },
  act(S, p, t) {
    if (t.act !== 'hang') return false;
    if (!S.garland.open && p.item?.kind === 'crown' && S.garland.n < HOOKS) hang(S, p, t);
    return true;
  },

  credit: { hang: 5 },
  trio: 1, // after the opening nothing is gained by waiting for a full picture
  job(S, p, i, v, j) {
    const act = j.acts?.[0];
    if (j.weave) {
      // a helper with nobody beside it stops at two rows: there are guests waiting
      const enough = j.as === 'helper' && (S.garland.n >= 9 || (S.garland.n >= 6 && S.time > 80)) && forgotten(S, i);
      return enough ? v : v + (weaver(S, i, j.as) ? SHARE.pair : SHARE.spare);
    }
    if (act !== 'shutter') return v;
    if (S.garland.open) return v + 6;
    return dressed(S) ? v + 70 : null;
  },
  jobs(S, p, i, add, J, at) {
    const G = S.garland;
    if (G.open) return;
    const it = p.item,
      weave = true; // worth more to whoever has taken on the weaving: see job
    if (it?.kind === 'crown' && G.n < HOOKS) for (const q of legs()) add(120, { ...at(q), acts: ['hang'] });
    if (it) return;
    S.benches.forEach((m, k) => m.done && add(12, { ...at(L.benches[k], -0.85), acts: ['takeBench'], weave }));
    S.tables.forEach((t, k) => t?.kind === 'crown' && add(8, { ...at(L.tables[k]), acts: ['takeTable'], weave }));
    S.floor.forEach(f => f.item.kind === 'crown' && add(8, { ...J(f.x, f.z, 'a', ['takeFloor'], 0.4), weave }));
    const n = underWay(S);
    if (n >= HOOKS || !timeFor(S) || !S.benches.some(m => !m.item)) return;
    const h = L.flowers[Math.floor(n / ROW) % L.flowers.length]; // one flower to a row looks tidy
    add(0, { ...at(h, -0.85), acts: ['takeFlower'], weave });
  },
  why(S) {
    const G = S.garland,
      gap = ROW - (G.n % ROW);
    return `${gap === ROW ? 'Three more garlands make' : `${gap === 1 ? 'One more garland finishes' : 'Two more garlands finish'}`} ${gap === ROW ? 'the next row' : 'this row'}`;
  },
  say(S, i, j) {
    const at = q => Math.hypot(q.x - j.fx, q.z - j.fz) < 0.1;
    switch (j.acts?.[0]) {
      case 'takeFlower':
        return 'Pick a flower for the arch, any you like';
      case 'putBench':
        return 'Weave it into a garland at a bench';
      case 'work':
        return 'Finish weaving this garland';
      case 'takeBench':
      case 'takeTable':
      case 'takeFloor':
        if (j.acts[0] === 'takeTable' && S.tables[L.tables.findIndex(at)]?.kind !== 'crown') return null;
        if (j.acts[0] === 'takeFloor' && S.floor.find(at)?.item.kind !== 'crown') return null;
        return 'Take this garland to the arch';
      case 'hang':
        return 'Hang the garland on the arch, either leg will do';
      case 'shutter':
        if (S.garland.open) return null;
        return `${ready(S) ? 'Everybody is waiting. ' : ''}Meet here for a high paw and open the fair`;
    }
    return null;
  },
};
