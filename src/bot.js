// A sensible (not superhuman) pair of helpers. Used for automated testing, star tuning and the title-screen demo.
import { gameHere } from './games/index.js';
import { LEVEL as L, has as rule } from './level.js';
import { KEEPUP } from './keepup.js';
import { planHere } from './plans/index.js';
import { mindful } from './sim/friends.js';
import {
  around,
  asks,
  cap,
  findPath,
  clearLine,
  followersOf,
  noPlace,
  guestById,
  needOf,
  poolAccepts,
  SPECIES,
  RULES,
  DT,
} from './sim.js';
// The stand-in for a missing player. as: whom the jobs are for, so that a plan can tell (plans/: job). The stand-in and the hints
// never ask for a press the garden would question. An easy-going one takes its time and leaves things that went wrong, or are nearly done, for you to notice first.
export const HELPER = {
  easy: { as: 'helper', think: 1.2, grace: 10, walk: 0.84 },
  steady: { as: 'helper', think: 0.5, grace: 5, walk: 0.93 },
  keen: { as: 'helper' },
  instep: { as: 'helper', think: 1.2, grace: 10, walk: 0.84, keepup: true },
};
const YOURS = {
  wake: 1,
  mop: 1,
  brush: 1,
  pet: 1,
  freshen: 0.5,
  shutter: 0.5,
  takeMortar: 0.5,
  takeBench: 0.5,
  work: 0.5,
  pool: 0.3,
};
const POOL = ['pool', 'pour', 'stoke', 'freshen', 'wake'],
  GUEST = ['invite', 'crown', 'towel', 'pet', 'brush'];
/** What a press at the end of this job would find, as far as that can be told from here. */
function targetOf(S, j) {
  const act = j.acts?.[0],
    at = q => q.x === j.fx && q.z === j.fz,
    t = { act, kind: j.kind, i: j.i, x: j.fx, z: j.fz };
  if (POOL.includes(act)) return { ...t, kind: 'pool', i: L.pools.findIndex(at) };
  if (GUEST.includes(act)) return { ...t, kind: 'guest', i: S.guests.find(at)?.id };
  return act === 'shutter' ? { ...t, kind: 'camera', i: 0 } : t;
}
export function createBot(i, o = {}) {
  return gameHere()?.createBot(i, o) ?? spaBot(i, o);
}
// plan: whose rule sorts the jobs. By default the garden's own; false for somebody who never heard of it; or { trio, job, jobs }
// for somebody with a plan of their own (the comparison in tools/plans.mjs).
function spaBot(
  i,
  {
    slack = 6,
    w = null,
    think: think0 = 0,
    grace = 0,
    walk: walk0 = 1,
    keepup = false,
    plan = null,
    as = null,
    mates = plan !== false,
  },
) {
  const own = plan === false ? {} : plan || planHere();
  const mix = ([a, b], S) => a + (b - a) * (S.pace || 0);
  const since = new Map(); // when each job was first there to be done
  let goal = null,
    wait = 0,
    path = null,
    lx = 0,
    lz = 0,
    repath = 0,
    press = 0,
    still = 0,
    dodge = 0,
    side = 1,
    sig = '',
    stale = 0,
    oItem = null,
    oHeld = 0,
    spare = 0,
    stroll = null,
    wedged = 0,
    wx = 0,
    wz = 0,
    last = null,
    away = null,
    busy = 0;
  // patience: a job that gets nowhere for a while is put aside, so nothing can hold the helper up for long
  const banned = new Map(),
    keyOf = j => `${j.acts?.[0]}|${j.x.toFixed(0)}|${j.z.toFixed(0)}`,
    PATIENCE = 6;
  const out = { mx: 0, mz: 0, a: false, x: false, b: false, y: false };
  const go = (p, tx, tz, r) => {
    const d = Math.hypot(tx - p.x, tz - p.z);
    if (d < r) {
      path = null;
      return true;
    }
    if (!path || (repath -= DT) < 0) {
      path = findPath(p.x, p.z, tx, tz, true, 9);
      repath = 0.5;
    } // guests may step outside at the gates, staff may not
    while (
      path.length > 1 &&
      (Math.hypot(path[0].x - p.x, path[0].z - p.z) < 0.3 || clearLine(p.x, p.z, path[1].x, path[1].z))
    )
      path.shift();
    const q = path[0] || { x: tx, z: tz };
    let dx = q.x - p.x,
      dz = q.z - p.z;
    if (path.length <= 1 && Math.hypot(dx, dz) < 0.25) {
      dx = tx - p.x;
      dz = tz - p.z;
    }
    const l = Math.hypot(dx, dz) || 1;
    if (p.sideT > 0) p.sideT -= DT;
    out.mx = dx / l;
    out.mz = dz / l;
    if (d < 1) [out.mx, out.mz] = around(p, 0.32, out.mx, out.mz, l);
    if (
      w?.dash &&
      l > 1.9 &&
      p.dashCd <= 0 &&
      Math.abs(((Math.atan2(dx, dz) - p.heading + Math.PI * 9) % (Math.PI * 2)) - Math.PI) < 0.3
    )
      out.b = true;
    return false;
  };
  /** Somebody is in the way: step around them. */
  const blocked = (S, p) => {
    if (Math.hypot(p.x - lx, p.z - lz) > 0.35) {
      lx = p.x;
      lz = p.z;
      still = 0;
    } else if (Math.hypot(out.mx, out.mz) > 0.5 && !S.tram?.shut && (still += DT) > 1) {
      still = 0;
      dodge = 0.35;
      side = -side;
      path = null;
      return true;
    }
    return false;
  };
  // each job: {x,z, btn, act(s) expected, r}
  function jobsOf(S, p) {
    const o = S.players[1 - i],
      fl = followersOf(S, i),
      it = p.item,
      J = (x, z, btn, acts, r = 0.55, face) => ({ x, z, btn, acts, r, fx: face?.x ?? x, fz: face?.z ?? z });
    const jobs = [];
    jobs.held = null; // the best job the plan says to leave for now
    const trio = w?.trio ?? own.trio ?? 3,
      // could the camera be used as things are, as far as the garden's plan goes?
      may = () =>
        S.photo.t === null &&
        !planHere().shut?.(S) &&
        (own !== planHere() || own.job?.(S, p, i, 88, { acts: ['shutter'], as }) !== null);
    const add = (v, j) => {
      const d = Math.hypot(j.x - p.x, j.z - p.z);
      const k = (j.acts && j.acts[0]) || 'none';
      j.as = as;
      let u = own.job ? own.job(S, p, i, v, j) : v;
      if (as === 'helper' && (k === 'paw' || j.btn === 'y')) return; // answering a raised paw, yes; raising one first is for people
      if (u !== null && mates && S.friends) u = mindful(S, p, u, j, { trio, may: may() });
      if (as && u !== null && !j.sure && asks(S, p, targetOf(S, j))) u = null; // that would be too early
      if (u === null) {
        if (!(jobs.held?.[0] > v)) jobs.held = [v, j];
        return;
      }
      jobs.push([Math.round((u * (w ? w[k] || 1 : 1) - d * (w ? w.dist : 2.2)) * 1e4) / 1e4, j]);
    };
    const at = (q, dz = 0.85) => J(q.x, q.z + dz, 'a', null, 0.3, q);
    const has = (kind, type) =>
      (oHeld < PATIENCE && o.item?.kind === kind && o.item.type === type) ||
      S.tables.some(t => t?.kind === kind && t.type === type) ||
      (kind === 'fizz' ? S.mortars : S.benches).some(m => m.item === type) ||
      (oHeld < PATIENCE && o.item?.type === type) ||
      S.floor.some(f => f.item.type === type) ||
      S.belts.some(B => B.some(q => q.item.type === type && q.item.kind === kind));
    const wanted = t =>
      t.kind === 'log'
        ? false
        : t.kind === 'crown'
          ? S.guests.some(g => g.wantCrown === t.type && !g.crown && g.soaked && g.wet === 0)
          : t.kind === 'fizz'
            ? S.guests.some(g => g.scent === t.type && !g.soaked) && S.pools.some(P => !P.scent)
            : t.kind === 'herb'
              ? stale > 2 &&
                S.mortars.some(m => !m.item && !m.foam && !m.gone) &&
                S.guests.some(g => g.scent === t.type && !g.soaked)
              : t.kind === 'towel' || t.kind === 'pot';
    const rub = () =>
      S.mats.forEach(id => {
        const g = guestById(S, id);
        if (g && g.wet > 0 && !SPECIES[g.species].selfDry && (!o.work || o.work.g !== g.id))
          add(90, J(g.x, g.z + 0.8, 'x', ['towel'], 0.35, g));
      });
    if (it) {
      if (it.kind === 'herb')
        S.mortars.forEach(
          (m, k) => !m.item && !m.foam && !m.gone && add(80, { ...at(L.mortars[k], -0.85), acts: ['putMortar'] }),
        );
      if (it.kind === 'pot')
        S.mortars.forEach((m, k) => m.gone && add(86, { ...at(L.mortars[k], -0.85), acts: ['putPot'] }));
      if (it.kind === 'flower')
        S.benches.forEach((m, k) => !m.item && add(80, { ...at(L.benches[k], -0.85), acts: ['putBench'] }));
      if (it.kind === 'fizz')
        S.pools.forEach((P, k) => {
          if (!P.scent) {
            const w = P.seats.filter(id => guestById(S, id)?.scent === it.type).length;
            const mine = S.guests.some(g => !g.soaked && g.scent === it.type);
            if (w || (mine && !planHere().seated && P.seats.every(s => s === null)))
              add(80 + w * 30, { ...J(L.pools[k].door.x, L.pools[k].door.z, 'a', ['pour'], 0.3, L.pools[k]) });
          }
        });
      if (it.kind === 'log')
        S.pools.forEach(
          (P, k) =>
            P.warm < 0.9 &&
            add(92 - P.warm * 30, J(L.pools[k].door.x, L.pools[k].door.z, 'a', ['stoke'], 0.3, L.pools[k])),
        );
      if (it.wilt)
        S.pools.forEach((P, k) => add(92, J(L.pools[k].door.x, L.pools[k].door.z, 'a', ['freshen'], 0.3, L.pools[k])));
      if (it.kind === 'crown' && !it.wilt)
        for (const g of S.guests)
          if (
            g.wantCrown === it.type &&
            !g.crown &&
            g.soaked &&
            g.wet === 0 &&
            ['mat', 'follow', 'idle'].includes(g.state)
          )
            add(95, { ...J(g.x, g.z + 0.7, 'a', ['crown'], 0.4, g) });
      if (it.kind === 'towel' && it.type === 'damp')
        S.pegs.forEach((m, k) => m.state === 'empty' && add(85, { ...at(L.pegs[k]), acts: ['putPeg'] }));
      if (it.kind === 'towel' && it.type === 'dry') {
        rub();
        // the damp one on his back wants to go on the line, unless somebody will need this dry one in a moment
        if (p.spare) {
          const soon = S.guests.some(
            g =>
              g.wet > 0 && !SPECIES[g.species].selfDry && ['ready', 'out', 'follow', 'toMat', 'mat'].includes(g.state),
          );
          S.pegs.forEach((m, k) => m.state === 'empty' && add(soon ? 20 : 60, { ...at(L.pegs[k]), acts: ['putPeg'] }));
        }
        const m = L.mats[1] || L.mats[0];
        if (!jobs.length && m) add(stale > 3 ? 8 : 30, J(m.x, m.z + 1, null, null, 0.4));
      }
    } else {
      if (p.spare?.type === 'dry') rub();
      if (p.spare?.type === 'damp')
        S.pegs.forEach((m, k) => m.state === 'empty' && add(72, { ...at(L.pegs[k]), acts: ['putPeg'] }));
      S.mortars.forEach((m, k) => m.foam > 0 && add(56, { ...at(L.mortars[k], -0.85), acts: ['mop'] }));
      S.pools.forEach(
        (P, k) =>
          P.seats.some(id => guestById(S, id)?.asleep) &&
          o.work?.kind !== 'wake' &&
          add(80, J(L.pools[k].door.x, L.pools[k].door.z, 'x', ['wake'], 0.3, L.pools[k])),
      );
      for (const g of S.guests)
        if (g.poof && g.state === 'mat' && o.work?.g !== g.id) add(76, J(g.x, g.z + 0.8, 'x', ['brush'], 0.35, g));
      if (rule('stove') && !(oHeld < PATIENCE && o.item?.kind === 'log')) {
        const c = Math.min(...S.pools.map(P => P.warm));
        if (c < 0.3) add(66 + (c < 0.1 ? 24 : 0), J(L.wood.x, L.wood.z - 0.85, 'a', ['takeLog'], 0.3, L.wood));
      }
      S.belts.forEach((B, k) => {
        for (const q of B)
          if (Math.abs(q.x - L.belts[k].x1) < 0.7 && wanted(q.item))
            add(
              84,
              J(q.x, L.belts[k].z + (p.z < L.belts[k].z ? -0.75 : 0.75), 'a', ['takeBelt'], 0.3, {
                x: q.x,
                z: L.belts[k].z,
              }),
            );
      });
      if (!rule('dryer') && p.spare?.type !== 'dry')
        S.mats.forEach(id => {
          const g = guestById(S, id);
          if (
            g &&
            g.wet > 0 &&
            !SPECIES[g.species].selfDry &&
            !(oHeld < PATIENCE && o.item?.kind === 'towel' && o.item.type === 'dry')
          )
            S.pegs.forEach((m, k) => m.state === 'dry' && add(70, { ...at(L.pegs[k]), acts: ['takePeg'] }));
        });
      if (!rule('kettle'))
        S.mortars.forEach(
          (m, k) =>
            m.item &&
            !m.done &&
            o.work?.x !== L.mortars[k].x &&
            add(58, { ...at(L.mortars[k], -0.85), acts: ['work'] }),
        );
      S.benches.forEach(
        (m, k) =>
          m.item && !m.done && o.work?.x !== L.benches[k].x && add(58, { ...at(L.benches[k], -0.85), acts: ['work'] }),
      );
      S.mortars.forEach(
        (m, k) =>
          m.done &&
          add(60 + (rule('kettle') ? 12 + m.late * 2 : 0), { ...at(L.mortars[k], -0.85), acts: ['takeMortar'] }),
      );
      S.benches.forEach(
        (m, k) =>
          m.done &&
          S.guests.some(g => g.wantCrown === m.item && !g.crown && g.soaked) &&
          add(60, { ...at(L.benches[k], -0.85), acts: ['takeBench'] }),
      );
      for (const g of S.guests) {
        if (
          g.scent &&
          !g.soaked &&
          !(g.state === 'soak' && S.pools[g.pool].scent === g.scent) &&
          !has('fizz', g.scent) &&
          // a free seat in the right water is no help to somebody already sitting in the wrong one
          !(g.state !== 'soak' && S.pools.some(P => P.scent === g.scent && P.seats.includes(null)))
        ) {
          const h = L.herbs.find(h => h.type === g.scent);
          if (h && S.mortars.some(m => !m.item && !m.foam && !m.gone) && S.pools.some(P => !P.scent))
            add(46 + (g.state === 'soak' ? 25 : 0), { ...at(h), acts: ['takeHerb'] });
        }
        if (g.wantCrown && !g.crown && (g.soaked || g.state === 'soak') && !has('crown', g.wantCrown)) {
          const h = L.flowers.find(h => h.type === g.wantCrown);
          if (h && S.benches.some(m => !m.item))
            add(48 + (g.soaked ? 15 : 0), { ...at(h, -0.85), acts: ['takeFlower'] });
        }
      }
      if (S.benches.length && S.benches.every(m => m.item))
        S.benches.forEach((m, k) => m.done && add(30, { ...at(L.benches[k], -0.85), acts: ['takeBench'] })); // clear a crown nobody asked for
      S.tables.forEach((t, k) => t && wanted(t) && add(62, { ...at(L.tables[k]), acts: ['takeTable'] }));
      S.floor.forEach(f => wanted(f.item) && add(62, J(f.x, f.z, 'a', ['takeFloor'], 0.4)));
      for (const g of S.guests)
        if (['wait', 'idle', 'mat'].includes(g.state) && g.hearts < 3 && g.wet === 0)
          add(24, J(g.x + 0.75, g.z + 0.3, 'x', ['pet'], 0.35, g));
      for (const g of S.guests)
        if (g.shy && (g.state === 'wait' || g.state === 'idle') && fl.length < cap(p) && o.work?.g !== g.id)
          add(54, J(g.x + 0.75, g.z + 0.3, 'x', ['pet'], 0.35, g));
    }
    own.jobs?.(S, p, i, add, J, at);
    // leading guests works with full or empty paws
    if (fl.length) {
      if (fl.some(g => !g.soaked)) {
        S.pools.forEach((P, k) => {
          const up = P.seats.some(id => guestById(S, id)?.state === 'ready' && !guestById(S, id).asleep),
            g = fl.find(g => !g.soaked && (poolAccepts(S, k, g) || (up && (!g.scent || P.scent === g.scent))));
          if (g)
            add(
              78 + (P.scent === g.scent ? 12 : 0) + (g.scent ? 0 : k * 2),
              J(L.pools[k].door.x, L.pools[k].door.z, 'a', ['pool'], 0.3, L.pools[k]),
            );
        });
      }
      if (fl.some(g => needOf(g) === 'dry'))
        S.mats.forEach(
          (m, k) =>
            (m === null || (!S.mats.includes(null) && guestById(S, m)?.wet === 0 && !guestById(S, m)?.poof)) &&
            add(92, J(L.mats[k].x, L.mats[k].z + 0.5, 'a', ['mat', 'matSwap'], 0.4, L.mats[k])),
        );
      // no place for them, because it is being kept for somebody: they sit down again, and the paws are free
      if (S.friends && mates && noPlace(S, fl, it).length && !fl.some(g => needOf(g) === 'dry'))
        S.mats.forEach(
          (m, k) => m === null && add(40, J(L.mats[k].x, L.mats[k].z + 0.5, 'a', ['mat'], 0.4, L.mats[k])),
        );
      if (fl.some(g => needOf(g) === 'photo'))
        L.photo.spots.forEach((m, k) => S.photo.spots[k] === null && add(90, J(m.x, m.z + 0.5, 'a', ['spot'], 0.4, m)));
    }
    const cp = cap(p) - fl.length;
    if (cp > 0) {
      S.pools.forEach((P, k) => {
        const n = P.seats.filter(id => {
          const g = guestById(S, id);
          return g && g.state === 'ready' && !g.asleep;
        }).length;
        if (n) add(72 + n * 8, J(L.pools[k].door.x, L.pools[k].door.z, 'a', ['pool'], 0.3, L.pools[k]));
      });
      for (const g of S.guests) {
        if (
          g.state === 'mat' &&
          rule('poof') &&
          g.wet === 0 &&
          needOf(g) === 'crown' &&
          g.late > RULES.poof * 0.5 &&
          !g.poofed
        )
          add(74, J(g.x, g.z + 0.7, 'a', ['invite'], 0.35, g));
        if (
          (g.state === 'mat' && g.wet === 0 && needOf(g) === 'photo') ||
          (g.state === 'idle' && needOf(g) === 'photo')
        ) {
          // whoever rests on a mat stays there while they would only be sent back to it
          if (g.state === 'mat' && S.friends && mates && noPlace(S, [...fl, g], it).includes(g)) continue;
          add(66 + (rule('poof') && !g.poofed ? 14 : 0), J(g.x, g.z + 0.7, 'a', ['invite'], 0.35, g));
        }
        if (
          (g.state === 'wait' || g.state === 'idle') &&
          !g.shy &&
          !g.aboard &&
          !g.soaked &&
          S.pools.some((P, k) => poolAccepts(S, k, g)) &&
          fl.every(f => !f.soaked)
        )
          add(50, J(g.x + 0.8, g.z, 'a', ['invite'], 0.3, g));
        if (g.state === 'idle' && g.soaked && needOf(g) === 'dry') add(60, J(g.x + 0.8, g.z, 'a', ['invite'], 0.3, g));
      }
    }
    const posed = S.photo.spots.filter(id => guestById(S, id)?.state === 'spot').length,
      coming = S.guests.some(
        g => g.soaked && ((g.state === 'follow' && g.wet === 0) || g.state === 'toSpot' || g.state === 'mat'),
      );
    if (posed && S.photo.t === null && (posed >= trio || !coming || S.dayLength - S.time < 5))
      // while the garden keeps the camera covered, whoever would press it now raises a paw there instead (plans/: shut)
      add(
        88,
        J(
          L.photo.camera.x - 0.2,
          L.photo.camera.z - 0.75,
          planHere().shut?.(S) ? 'y' : 'a',
          ['shutter'],
          0.3,
          L.photo.camera,
        ),
      );
    if (it) {
      const useless =
        it.kind === 'crown'
          ? !S.guests.some(g => g.wantCrown === it.type && !g.crown)
          : it.kind === 'fizz'
            ? !S.guests.some(g => g.scent === it.type && !g.soaked)
            : false;
      const free = S.tables.map((t, k) => (t ? -1 : k)).filter(k => k >= 0);
      if (it.kind === 'log' && S.pools.every(P => P.warm > 0.85))
        add(30, J(L.wood.x, L.wood.z - 0.85, 'a', ['putBack'], 0.3, L.wood));
      if (useless && it.pot != null) L.herbs.forEach(h => add(40, { ...at(h), acts: ['tip'] }));
      if (free.length) free.forEach(k => add(it.type === 'dry' ? 5 : 22, { ...at(L.tables[k]), acts: ['putTable'] }));
      else if (!jobs.length || useless) add(12, { ...J(p.x, p.z, 'a', ['DROP'], 9) });
    }
    return jobs.sort((a, b) => b[0] - a[0]);
  }
  function choose(S, p) {
    const o = S.players[1 - i],
      other = S.tick - (o.botAt ?? -1e9) < 60 ? o.botGoal : null,
      jobs = jobsOf(S, p)
        .filter(([, j]) => {
          const u = banned.get(keyOf(j));
          return !u || u < S.tick;
        })
        .filter(([, j]) => {
          if (!grace || j.mine) return true; // nobody else would do it: no use in leaving it for them (plans/: job)
          const k = keyOf(j),
            y = YOURS[j.acts?.[0]],
            q = since.get(k);
          if (!q || S.tick - q.seen > 120) since.set(k, { t: S.tick, seen: S.tick });
          else q.seen = S.tick;
          return !y || (p.item && !['shutter', 'pool'].includes(j.acts[0])) || S.tick - since.get(k).t > y * grace * 60;
        });
    const j = jobs.find(
      ([, j]) =>
        !(other && other.fx === j.fx && other.fz === j.fz && other.btn === j.btn && !(j.acts || []).includes('towel')),
    );
    if (j) return j[1];
    return p.item && stale > 2 ? { x: p.x, z: p.z, btn: 'a', acts: ['DROP'], r: 9, fx: p.x, fz: p.z } : null; // better on the grass than in the way
  }
  function potter(S, p) {
    // nothing to do yet: wander over to whoever is closest to being ready, rather than standing like a statue
    if ((spare += DT) < 1.2) return;
    if (!stroll || (stroll.t -= DT) < 0) {
      const A = own.stroll
        ? own.stroll(S, p, i)
        : [...L.pools.filter(q => !q.off).map(q => q.door), L.photo.camera, L.tables[0]].filter(Boolean);
      if (!A?.length) return; // this one stays where it is
      const k = ((S.tick / 97) | 0) % A.length,
        q = Math.hypot(A[k].x - p.x, A[k].z - p.z) < 1.6 ? A[(k + 1) % A.length] : A[k];
      stroll = { x: q.x, z: q.z + (own.stroll ? 0 : 0.5), t: 4 };
      path = null;
    }
    if (go(p, stroll.x, stroll.z, 0.6)) stroll.t = Math.min(stroll.t, 1);
    else {
      // wedged between a guest and a bank: step around, as with any other errand
      if (Math.hypot(p.x - wx, p.z - wz) > 0.3) {
        wedged = 0;
        wx = p.x;
        wz = p.z;
      }
      if ((wedged += DT) > 1) {
        wedged = 0;
        dodge = 0.5;
        side = -side;
        stroll = null;
      }
      out.mx *= 0.7;
      out.mz *= 0.7;
    }
    out.b = false;
  }
  const act = S => {
    const p = S.players[i];
    out.mx = out.mz = 0;
    out.a = out.b = out.x = out.y = false;
    const o = S.players[1 - i];
    p.botAt = S.tick;
    if (o.item !== oItem) {
      oItem = o.item;
      oHeld = 0;
    } else if (oItem && !o.work) oHeld += DT;
    const now = `${p.item?.kind}${p.item?.type}${p.work?.kind}${followersOf(S, i).length}`;
    if (now !== sig || p.work) {
      sig = now;
      stale = 0;
    } else if (!spare) stale += DT;
    if (stale > PATIENCE && last) {
      if (last.acts?.[0] !== 'DROP') banned.set(keyOf(last), S.tick + 480);
      goal = last = null;
      stale = 3;
      path = null;
    }
    if (busy > 0) busy -= DT;
    if (o.raise > 0 && (S.spirit >= 1 || planHere().paw?.(S, o)) && !p.dip && dodge <= 0 && !(busy > 0)) {
      // a raised paw is never left hanging: drop everything and go
      goal = null;
      // where the plan has its doubts it comes along, but gives the paw a moment to come down again
      const hold = as === 'helper' && S.spirit < 1 && o.raise > RULES.raise - 4 && planHere().doubt?.(S, o);
      if (go(p, o.x, o.z, 1.3)) out.y = !hold && S.tick % 8 === 0;
      else if (blocked(S, p)) busy = 4; // no way through: do a job first, and that often clears it
      return out;
    }
    if (p.work) {
      still = 0;
      out.a = true; // keep holding
      return out;
    }
    if (dodge > 0) {
      dodge -= DT;
      const h = (away ??= p.heading + side * 1.7);
      out.mx = Math.sin(h);
      out.mz = Math.cos(h);
      if (L.water === 'stream' && L.streams.some(w => (w.x - p.x) * out.mx > 0 && Math.abs(w.x - p.x) < w.half + 1.1)) {
        out.mx = 0;
        out.mz = Math.sign(out.mz) || 1;
      }
      return out;
    }
    away = null;
    if (press > 0) {
      press--;
      return out;
    }
    if (wait > 0) {
      wait -= DT;
      return out;
    }
    if (!goal || (S.tick + i * 7) % 20 === 0) {
      const g = choose(S, p);
      if (!goal || !g || g.x !== goal.x || g.z !== goal.z) path = null;
      goal = g;
      last = g || last;
      p.botGoal = goal;
    }
    if (!goal) {
      potter(S, p);
      return out;
    }
    spare = 0;
    stroll = null;
    if (goal.acts?.[0] === 'DROP') {
      if (!p.target) out.a = true;
      dodge = 0.45;
      side = S.tick % 3 ? side : -side;
      goal = null;
      return out;
    }
    const aim = goal.btn === 'x' ? p.xtarget : p.target,
      live =
        (['towel', 'brush', 'pet', 'crown', 'invite'].includes(goal.acts?.[0]) &&
          Math.hypot(goal.fx - p.x, goal.fz - p.z) < 0.95) ||
        (goal.acts?.[0] === 'wake' && p.xtarget?.act === 'wake') ||
        (stale > 2 && aim && goal.acts?.includes(aim.act) && Math.hypot(aim.x - goal.fx, aim.z - goal.fz) < 0.3); // any side of a guest will do
    if (live || go(p, goal.x, goal.z, goal.r)) {
      const h = Math.atan2(goal.fx - p.x, goal.fz - p.z);
      let d = Math.abs((h - p.heading) % (Math.PI * 2));
      if (d > Math.PI) d = Math.PI * 2 - d;
      if (d > 0.5 && Math.hypot(goal.fx - p.x, goal.fz - p.z) > 0.15) {
        out.mx = Math.sin(h) * 0.3;
        out.mz = Math.cos(h) * 0.3;
        return out;
      }
      if (goal.btn === 'y') {
        // paw up, and wait for the other one
        if (p.ytarget && !(p.raise > 0)) out.y = true;
        return out;
      }
      const t = goal.btn === 'x' ? p.xtarget : p.target;
      if (as && t?.ask && !goal.sure) {
        banned.set(keyOf(goal), S.tick + 180); // the garden asks whether that is wise: come back later
        goal = null;
      } else if (
        goal.btn &&
        t &&
        (!goal.acts || goal.acts.includes(t.act) || (t.act === 'wake' && goal.acts[0] === 'pool'))
      ) {
        out[goal.btn] = true;
        const think = keepup ? mix(KEEPUP.think, S) : think0;
        press = slack + Math.round(think * (goal.mine ? 0.35 : 1) * 60 * (0.6 + ((S.tick * 37) % 100) / 125));
        goal = null;
      } else {
        wait = 0.1;
        goal = null;
      }
    }
    blocked(S, p);
    return out;
  };
  if (keepup || walk0 < 1) {
    const step = S => {
      const o = act(S),
        walk = keepup ? mix(KEEPUP.walk, S) : walk0;
      if (o.mx || o.mz) {
        o.mx *= walk;
        o.mz *= walk;
      }
      return o;
    };
    step.jobs = S => jobsOf(S, S.players[i]);
    return step;
  }
  act.jobs = S => jobsOf(S, S.players[i]);
  return act;
}
