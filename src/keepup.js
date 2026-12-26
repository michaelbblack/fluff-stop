// How far the "In step" helper has picked up its pace: 0 is easy-going, 1 is brisk. It follows the useful things the
// person finishes, never the score, and never goes below easy-going. No graphics, and only plain sums, so the same presses give the same day.
import { planHere } from './plans/index.js';
import { DT } from './sim.js';
export const KEEPUP = {
  fade: 35, // seconds a useful step goes on counting
  start: 15, // seconds of easy-going pace each day begins with
  low: 0.18, // useful seconds per second at which it begins to pick up
  high: 0.46, // and at which it is as brisk as it gets
  rise: 0.015, // most it changes in a second, going up
  fall: 0.005, // and coming down
  think: [1.2, 0.25],
  walk: [0.84, 0.97],
};
const clamp = v => Math.min(1, Math.max(0, v));
/** Watches one person. Call it after every step(S), before the events are cleared. Leaves the pace in S.pace, 0 to 1. */
export function createKeepup() {
  const once = new Set(),
    towel = [null, null];
  let before = new Map(),
    warm = [],
    done = 0,
    secs = 0,
    start = KEEPUP.start;
  /** what person i just finished, in seconds of useful work */
  function credit(S, i) {
    let sum = 0;
    const first = (key, who, v) => {
      if (once.has(key)) return;
      once.add(key);
      if (who === i) sum += v;
    };
    const about = [...S.players.map(p => p.item), ...S.tables, ...S.floor.map(f => f.item)],
      count = (kind, type, places) =>
        places.filter(q => q.item === type).length + about.filter(t => t?.kind === kind && t.type === type).length,
      bathers = scent => S.guests.filter(g => g.scent === scent && !g.soaked && g.state !== 'leave').length,
      wearers = type => S.guests.filter(g => g.wantCrown === type && !g.crown).length;
    for (const g of S.guests) {
      const was = before.get(g.id);
      if (was && was.state !== g.state)
        for (const [state, name] of [
          ['in', 'in'],
          ['toMat', 'mat'],
          ['toSpot', 'spot'],
        ])
          if (g.state === state) first(g.id + name, was.leader, 1.5);
      if (g.leader >= 0 && was?.leader !== g.leader && g.state !== 'out')
        first(g.id + 'call' + !!g.soaked, g.leader, 1);
    }
    const own = planHere().credit || {},
      paw = S.events.some(e => e.type === 'hipaw' && e.full); // it wakes everybody: nobody's own work
    for (const e of S.events) {
      const mine = e.p === i;
      if (e.type === 'out') first(e.g + 'out', e.p, 1);
      else if (e.type === 'crown') first(e.g + 'crown', e.p, 1.5);
      else if (e.type === 'braver') first(e.g + 'brave', e.p, 1.5);
      else if (e.type === 'floof') sum += towel[i] === e.g ? 3.5 : 0;
      else if (!mine || (paw && e.type === 'woke')) continue;
      else if (own[e.type])
        sum += own[e.type]; // work that only this garden has
      else if (e.type === 'pressDone') sum += count('fizz', e.item, S.mortars) <= bathers(e.item) ? 4 : 0;
      else if (e.type === 'weaveDone') sum += count('crown', e.item, S.benches) <= wearers(e.item) ? 5 : 0;
      else if (e.type === 'pour') sum += bathers(e.scent) ? (S.mortars.some(m => m.pot !== null) ? 3.5 : 1.5) : 0;
      else if (['shutter', 'mopped', 'brushed', 'woke'].includes(e.type) || (e.type === 'pet' && e.up)) sum += 1.5;
      else if (e.type === 'hung') sum += 0.3;
      else if (e.type === 'stoke') sum += (warm[e.i] ?? 1) < 0.6 ? 2.5 : 0;
    }
    before = new Map(S.guests.map(g => [g.id, { state: g.state, leader: g.leader }]));
    warm = S.pools.map(P => P.warm);
    S.players.forEach((p, k) => (towel[k] = p.work?.kind === 'towel' ? p.work.g : null));
    return sum;
  }
  return (S, i) => {
    if (S.kind || S.over) return;
    const K = KEEPUP,
      v = credit(S, i);
    done += v;
    if (!S.tram?.shut && !S.players[i].dip) {
      const keep = 1 - DT / K.fade;
      done *= keep;
      secs = secs * keep + DT;
      start *= keep;
    }
    const goal = clamp(((done + start * K.low) / (secs + start) - K.low) / (K.high - K.low)),
      was = S.pace || 0;
    S.pace = was + Math.max(-K.fall * DT, Math.min(K.rise * DT, goal - was));
  };
}
