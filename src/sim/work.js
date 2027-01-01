// Jobs that take time: grinding, weaving, drying, brushing, petting.
import { asleepIn, doA, resolveA, resolveX } from './actions.js';
import { ev, gave, guestById } from './events.js';
import { REST, follow, soothe } from './guests.js';
import { planHere } from '../plans/index.js';
import { turn } from './paths.js';
import { knack, rate, spared } from './gifts.js';
import { DT, GIFT, RULES, SPECIES, timeOf } from './rules.js';
export function doWork(S, p) {
  const w = p.work,
    paws = p.trait === 'bee' ? 2 : 1,
    fluffer = p.role === 'fluffer';
  turn(p, Math.atan2(w.x - p.x, w.z - p.z), 14);
  if (w.kind === 'ask') return askWork(S, p, w);
  if (planHere().work?.(S, p, w)) return;
  if (w.kind === 'mop') {
    const m = S.mortars[w.i];
    m.foam = Math.max(0, m.foam - (DT * rate(p, 'mop')) / RULES.mop);
    p.workP = 1 - m.foam;
    if (!m.foam) {
      p.work = null;
      ev(S, 'mopped', w, { p: p.i });
      if (paws > 1) gave(S, p, w, { sec: spared(p, 'mop', RULES.mop) });
    }
    return;
  }
  if (w.kind === 'wake') {
    const P = S.pools[w.i];
    if (!asleepIn(S, w.i)) {
      P.wakeP = 0;
      p.work = null;
      return;
    }
    P.wakeP += (DT * rate(p, 'wake')) / RULES.wake;
    p.workP = P.wakeP;
    if (P.wakeP >= 1) {
      P.wakeP = 0;
      p.work = null;
      for (const id of P.seats) {
        const g = guestById(S, id);
        if (g?.asleep) {
          g.asleep = false;
          g.late = 0;
          g.happy = 1;
          ev(S, 'woke', g, { p: p.i, g: g.id, species: g.species });
        }
      }
      if (p.trait === 'pj') gave(S, p, w, { sec: spared(p, 'wake', RULES.wake) });
    }
    return;
  }
  if (w.kind === 'brush') {
    const g = guestById(S, w.g);
    if (!g?.poof) {
      p.work = null;
      return;
    }
    g.poof = Math.max(0, g.poof - (DT * rate(p, 'brush', fluffer)) / RULES.brush);
    g.petT = 0.25;
    g.mood = 0;
    p.workP = 1 - g.poof;
    if (!g.poof) {
      p.work = null;
      g.happy = 1;
      ev(S, 'brushed', g, { p: p.i, g: g.id, species: g.species });
      if (paws > 1) gave(S, p, g, { sec: spared(p, 'brush', RULES.brush, fluffer) });
    }
    return;
  }
  if (w.kind === 'press' || w.kind === 'weave') {
    const press = w.kind === 'press',
      m = (press ? S.mortars : S.benches)[w.i],
      herbalist = p.role === 'herbalist',
      whole = timeOf(w.kind);
    if (!m.item || m.done) {
      p.work = null;
      return;
    }
    m.p += (DT * rate(p, w.kind, herbalist)) / whole;
    p.workP = m.p;
    if (m.p >= 1) {
      m.p = 1;
      m.done = true;
      p.work = null;
      p.stats[press ? 'fizz' : 'crowns']++;
      ev(S, press ? 'pressDone' : 'weaveDone', w, { p: p.i, item: m.item });
      if (knack(p, w.kind) > 1) gave(S, p, w, { sec: spared(p, w.kind, whole, herbalist) });
      if (!p.item) {
        doA(S, p, { act: press ? 'takeMortar' : 'takeBench', i: w.i });
      }
    }
  } else {
    const g = guestById(S, w.g);
    if (!g) {
      p.work = null;
      return;
    }
    if (w.kind === 'towel') {
      if (g.state !== 'mat' || g.wet === 0 || (!w.main && !(S.players[1 - p.i].work?.kind === 'towel'))) {
        if (g.wet === 0 && w.main) usedUp(S, p);
        p.work = null;
        return;
      }
      g.dryP += (DT * rate(p, 'towel', fluffer) * soothe(S, g)) / SPECIES[g.species].dry;
      g.dryBy = 2;
      p.workP = g.dryP;
      g.log.dry0 ??= S.time;
      if (g.dryP >= 1) {
        finishDry(S, g);
        p.stats.dried++;
        if (paws > 1) gave(S, p, g, { sec: spared(p, 'towel', SPECIES[g.species].dry, fluffer) });
        if (w.main) usedUp(S, p);
        p.work = null;
      }
    } else {
      // petting: at rest on land, or in the water where a plan offers it
      if (!REST[g.state] && g.state !== 'ready') {
        p.work = null;
        return;
      }
      g.petT = 0.25;
      p.pet += DT * rate(p, 'pet');
      p.workP = p.pet / RULES.petTime;
      g.mood = 0;
      if (p.pet >= RULES.petTime) {
        p.pet = 0;
        p.work = null;
        p.stats.pets++;
        const up = g.hearts < 3;
        g.hearts = Math.min(3, g.hearts + 1);
        g.happy = 1;
        ev(S, 'pet', g, { p: p.i, g: g.id, up, species: g.species });
        const braver = o => {
          o.shy = false;
          ev(S, 'braver', o, { p: p.i, g: o.id });
        };
        if (g.shy) {
          braver(g);
          follow(S, p, g);
        }
        let cheered = 0;
        if (p.trait === 'pj')
          for (const o of S.guests)
            if (o !== g && REST[o.state] && Math.hypot(o.x - p.x, o.z - p.z) < GIFT.petReach) {
              const more = o.hearts < 3;
              o.hearts = Math.min(3, o.hearts + 1);
              o.mood = 0;
              o.happy = 1;
              if (o.shy) braver(o);
              ev(S, 'cheerup', o, { g: o.id, up: more });
              if (more) cheered++;
            }
        if (p.trait === 'pj') {
          const pts = g.cuddled ? 0 : GIFT.cuddle;
          g.cuddled = true;
          g.extra = (g.extra || 0) + pts;
          gave(S, p, p, { hearts: cheered, pts });
        }
      }
    }
  }
  if (!p.work || p.work.kind !== 'pet') p.pet = 0;
}
// An early press: a second to think about it, the same for everybody. Then it does what the press asked for.
function askWork(S, p, w) {
  const q = w.t,
    t = w.btn === 'a' ? resolveA(S, p) : resolveX(S, p);
  if (t?.act !== q.act || t.kind !== q.kind || t.i !== q.i) {
    p.work = null; // somebody else saw to it, or it has gone
    return;
  }
  p.workP += DT / RULES.ask;
  if (p.workP < 1) return;
  p.work = null;
  doA(S, p, { ...t, forced: true });
}
export const dampen = p => {
  if (p.item?.kind === 'towel') p.item = { kind: 'towel', type: 'damp' };
  if (p.spare) p.spare = { kind: 'towel', type: 'damp' };
};
/** This towel has done its job. A dry one on his back comes straight to Kiko's paws, and the damp one goes there. */
function usedUp(S, p) {
  const damp = { kind: 'towel', type: 'damp' };
  if (p.item?.kind !== 'towel') return;
  p.item = damp;
  if (p.spare?.type !== 'dry') return;
  p.item = p.spare;
  p.spare = damp;
  gave(S, p, p, { spares: 1 });
}
export function finishDry(S, g) {
  g.wet = 0;
  g.dryP = 1;
  g.fluff = 1;
  g.happy = 1;
  g.log.dry1 = S.time;
  ev(S, 'floof', g, { g: g.id, species: g.species });
}
