// Players: walking, dashing, leaping and falling in.
import { LEVEL as L } from '../level.js';
import { ASIDE, aim, doA, missed, resolveA, resolveX, startWork, toss, whyNot } from './actions.js';
import { planHere } from '../plans/index.js';
import { ev, gave } from './events.js';
import { knack } from './gifts.js';
import { follow, followersOf, inviteable } from './guests.js';
import { canLeap, cell, circles, onIce, rects, solid, streamAt, turn, under } from './paths.js';
import { DT, GIFT, RULES, SPECIES } from './rules.js';
import { dampen, doWork } from './work.js';
export function stepPlayer(S, p, I) {
  let mx = I.mx || 0,
    mz = I.mz || 0,
    m = Math.hypot(mx, mz);
  if (m > 1) {
    mx /= m;
    mz /= m;
    m = 1;
  }
  if (m < 0.18) mx = mz = m = 0;
  const bits = (I.a ? 1 : 0) | (I.x ? 2 : 0) | (I.b ? 4 : 0) | (I.y ? 8 : 0),
    hit = bits & ~p.prev;
  p.prev = bits;
  const o = S.players[1 - p.i],
    run = p.role === 'runner';
  for (const k of ['dashCd', 'call', 'buff', 'cheer', 'xLock', 'boop', 'raise', 'power', 'gold', 'hip'])
    if (p[k] > 0) p[k] -= DT;
  if (p.rest > 0 && (p.rest -= DT) <= 0) ev(S, 'rump', p, { p: p.i });
  if (p.dip) {
    stepDip(S, p);
    return;
  }
  if (p.knock && (p.knock.t -= DT) <= 0) p.knock = null;
  if (p.knock) mx = mz = m = 0;
  if (!p.work) p.strain = 0;
  if (p.work) {
    const w = p.work,
      d = Math.hypot(w.x - p.x, w.z - p.z) || 1;
    if (m < 0.3) p.workFree = true;
    const toward = m ? ((w.x - p.x) * mx + (w.z - p.z) * mz) / (d * m) : 1;
    // a question is answered by holding, whatever the setting for work says
    const quit = S.tapWork && w.kind !== 'ask' ? m > 0.45 && (p.workFree || toward < 0.1) : !(bits & 3);
    if (quit || hit & 4) {
      ev(S, 'pause', w, {
        p: p.i,
        kind: w.kind,
        early: w.kind !== 'ask' && !S.tapWork && !(hit & 4) && S.tick - w.from < 24,
      });
      p.work = null;
      p.xLock = 0.3;
    } else {
      p.strain = m > 0.5 ? Math.min(1, p.strain + DT) : 0; // pulling at the stick with the button still held
      mx = mz = m = 0;
    }
  }
  const boost = p.buff > 0 ? (p.trait === 'kiko' ? GIFT.zoomRun : 1.22) : 1,
    max = 4.4 * (run ? 1.15 : 1) * boost * knack(p, 'walk');
  if (hit & 4 && p.dashCd <= 0 && !p.work && !p.knock) {
    p.dash = 0.2;
    p.dashCd = (run ? 0.38 : 0.7) / knack(p, 'dash');
    if (p.trait === 'koda') gave(S, p, p);
    if (m) {
      p.heading = Math.atan2(mx, mz);
    }
    ev(S, 'dash', p, { p: p.i });
  }
  if (p.dash > 0) {
    p.dash -= DT;
    const v = 10.5 * (run ? 1.08 : 1);
    p.vx = Math.sin(p.heading) * v;
    p.vz = Math.cos(p.heading) * v;
  } else if (p.knock) {
    const k = p.knock.t / 0.26;
    p.vx = p.knock.x * k;
    p.vz = p.knock.z * k;
  } else {
    const k = Math.min(1, DT * (onIce(p.x) ? 2.6 : 16));
    p.vx += (mx * max - p.vx) * k;
    p.vz += (mz * max - p.vz) * k;
  }
  if (m && p.dash <= 0) turn(p, Math.atan2(mx, mz), 16);
  // move + slide; a dash towards the stream becomes one clean leap to a clear landing spot
  const ox = p.x,
    oz = p.z,
    R = 0.3;
  if (p.leap) {
    const q = p.leap;
    q.t += DT;
    const u = Math.min(1, q.t / 0.26);
    p.x = q.x0 + (q.x1 - q.x0) * u;
    p.z = q.z0 + (q.z1 - q.z0) * u;
    p.y = Math.sin(u * Math.PI) * 0.6;
    p.heading = Math.atan2(q.x1 - q.x0, q.z1 - q.z0);
    if (u >= 1) {
      p.leap = null;
      p.hop = false;
      p.y = 0;
      p.dash = 0;
      if (p.trait === 'kiko') zoomies(S, p);
    }
  } else {
    p.x += p.vx * DT;
    p.z += p.vz * DT;
    // no leaping on a frozen river, so a dash over the middle counts
    if (
      p.trait === 'kiko' &&
      p.dash > 0 &&
      L.water === 'ice' &&
      L.streams.some(s => (ox - s.x) * (p.x - s.x) <= 0 && ox !== p.x)
    )
      zoomies(S, p);
    const dir = Math.sign(p.vx),
      st = L.water !== 'ice' && streamAt(p.x, R * 0.8 + 0.1),
      bank = st && st.half + R * 0.8;
    if (st && p.dash > 0 && Math.abs(p.vx) > 4 && (ox - st.x) * dir < 0 && !under(st, p.z) && !S.tram?.shut) {
      const z1 = Math.max(
        L.bounds.z0 + 0.5,
        Math.min(L.bounds.z1 - 0.5, p.z + Math.max(-0.6, Math.min(0.6, p.vz * 0.1))),
      );
      let zz = null;
      for (let k = 0; k <= 9 && zz === null; k++)
        for (const q of [z1 + k * 0.15, z1 - k * 0.15])
          if (q > L.bounds.z0 + 0.45 && q < L.bounds.z1 - 0.45 && canLeap(st, q, dir)) {
            zz = q;
            break;
          }
      if (zz === null) {
        p.dash = 0;
        ev(S, 'hint', p, { text: 'Too narrow to land' });
      } else {
        p.leap = { x0: p.x, z0: p.z, x1: st.x + dir * (bank + 0.3), z1: zz, t: 0 };
        p.hop = true;
        ev(S, 'hop', p, { p: p.i });
      }
    }
    if (!p.leap) {
      const wx = p.x;
      collide(p, R); // leaning out over the water: a moment to think better of it, then in you go
      const w =
        !p.work &&
        m > 0.5 &&
        Math.abs(mx) > 0.82 * m &&
        p.dash <= 0 &&
        L.water === 'stream' &&
        streamAt(p.x + Math.sign(mx) * 0.3, R * 0.8);
      if (w && (p.x - w.x) * mx < 0 && !under(w, p.z, 0.25) && Math.abs(wx - p.x) > 0.004) {
        p.lean += DT;
        if (p.lean > RULES.teeter) fallIn(S, p, w);
      } else p.lean = Math.max(0, p.lean - DT * 3);
    }
  }
  p.speed = Math.hypot(p.x - ox, p.z - oz) / DT;
  p.stats.dist += p.speed * DT;
  const tr = p.trail;
  if (!tr.length || Math.hypot(tr[0].x - p.x, tr[0].z - p.z) > 0.2) {
    tr.unshift({ x: p.x, z: p.z });
    if (tr.length > 34) tr.pop();
  }
  if (p.work) {
    doWork(S, p);
    if (!p.work) p.xLock = 0.9;
  }
  if (!p.work) {
    const beside = Math.hypot(o.x - p.x, o.z - p.z) < 1.8;
    p.ytarget =
      pawFor(S, p, o, beside) || (beside && (S.spirit >= 1 || (S.hipawCd <= 0 && m === 0)) ? 'High paw' : null);
    p.target = resolveA(S, p);
    p.why = whyNot(S, p);
    if (p.whyT > 0) p.whyT -= DT;
    p.xtarget = resolveX(S, p);
    p.aim = p.item && !p.xtarget && (!p.target || ASIDE.has(p.target.act)) ? aim(S, p) : null;
    if (hit & 1) {
      if (p.target) {
        const q = p.target;
        press(S, p, q, 'a');
        if (q.kind !== 'photo' && q.kind !== 'mat' && !p.work?.g) p.heading = Math.atan2(q.x - p.x, q.z - p.z);
      } else if (p.why && p.item && !(p.whyT > 0)) {
        // they were trying to hand somebody over, not to litter. Press again to put it down all the same.
        p.whyT = 3;
        ev(S, 'nope', p, { p: p.i });
      } else if (p.item && !solid[cell(p.x + Math.sin(p.heading) * 0.6, p.z + Math.cos(p.heading) * 0.6)]) {
        S.floor.push({
          id: ++S.ids,
          item: p.item,
          x: p.x + Math.sin(p.heading) * 0.6,
          z: p.z + Math.cos(p.heading) * 0.6,
        });
        ev(S, 'drop', p, { p: p.i, item: p.item });
        p.item = null;
      } else if (p.xtarget?.act === 'pet')
        startWork(p, { kind: 'pet', g: p.xtarget.i, x: p.xtarget.x, z: p.xtarget.z }, S.tick); // A beside somebody shy: say hello
    } else if (hit & 2 && p.xLock <= 0) {
      const q = p.xtarget;
      if (q) {
        p.heading = Math.atan2(q.x - p.x, q.z - p.z);
        if (q.act !== 'pet') press(S, p, q, 'x');
        else startWork(p, { kind: 'pet', g: q.i, x: q.x, z: q.z, low: q.low }, S.tick);
      } else if (p.target && !ASIDE.has(p.target.act)) {
        const q = p.target;
        press(S, p, q, 'a');
        if (q.kind !== 'photo' && q.kind !== 'mat' && !p.work?.g) p.heading = Math.atan2(q.x - p.x, q.z - p.z);
      } // X where only A means anything: do what was meant
      else if (p.item && missed(S, p, o)) ev(S, 'hint', p, { text: 'A little closer' });
      else if (p.item) {
        const wet =
          p.item.kind === 'towel' &&
          S.guests.find(g => g.state === 'mat' && g.wet > 0 && Math.hypot(g.x - p.x, g.z - p.z) < 1.9);
        const shy = S.guests.find(
          g => g.shy && (g.state === 'wait' || g.state === 'idle') && Math.hypot(g.x - p.x, g.z - p.z) < 1.3,
        );
        if (shy) ev(S, 'hint', shy, { text: 'Needs an empty paw' });
        else if (wet)
          ev(S, 'hint', wet, {
            text: SPECIES[wet.species].selfDry
              ? 'Happy in the sun'
              : p.item.type === 'damp'
                ? 'Needs a dry towel'
                : 'A little closer',
          });
        else toss(S, p);
      }
    }
    if (hit & 8) {
      p.call = 0.9;
      ev(S, 'call', p, { p: p.i });
      const full = S.spirit >= 1,
        plan = pawFor(S, p, o, beside),
        up = full || !!plan; // a paw that counts can go up first and wait
      if (beside && (up ? o.call > 0 || o.raise > 0 : o.call > 0 && S.hipawCd <= 0)) {
        S.hipawCd = 4;
        const gold = full && S.golden;
        if (full) powerUp(S);
        p.raise = o.raise = 0;
        p.cheer = o.cheer = 0.7;
        p.heading = Math.atan2(o.x - p.x, o.z - p.z);
        o.heading = p.heading + Math.PI;
        ev(S, 'hipaw', { x: (p.x + o.x) / 2, z: (p.z + o.z) / 2 }, { p: p.i, full, gold, plan: !!plan });
      } else {
        if (up) p.raise = RULES.raise; // paw up: it waits for the other one
        planHere().call?.(S, p);
        const c = S.guests
          .filter(g => inviteable(g) && Math.hypot(g.x - p.x, g.z - p.z) < 3)
          .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
        let any = false;
        for (const g of c) any = follow(S, p, g) || any;
        if (!any && !beside && !up && !p.leap)
          for (const g of followersOf(S, p.i)) {
            g.state = 'idle';
            g.leader = -1;
            g.t = 0;
            g.speed = 0;
          }
      }
    }
  } else {
    p.target = null;
    p.why = null;
    p.xtarget = null;
    p.ytarget = null;
    p.aim = null;
  }
}
/** What a high paw would do here by the garden's own rules, in a word or two. It is enough for one of the two to stand in the right place, with the other one beside. */
const pawFor = (S, p, o, beside) => planHere().paw?.(S, p) || (beside && o.raise > 0 && planHere().paw?.(S, o)) || null;
/** A good press happens at once. An early one becomes a question first (plans/: early). */
function press(S, p, t, btn) {
  if (!t.ask) return doA(S, p, t);
  startWork(p, { kind: 'ask', t, btn, x: t.x, z: t.z }, S.tick);
  ev(S, 'ask', t, { p: p.i, act: t.act });
}
// A full high paw picks everybody up: both of you quicker, every guest a heart happier, every sleeper awake.
function powerUp(S) {
  const secs = S.golden ? RULES.golden : RULES.power;
  if (S.golden) S.golds++;
  for (const p of S.players) if (S.golden) p.gold = secs;
  S.golden = S.plain = false;
  S.spirit = 0;
  S.hipaws++;
  for (const p of S.players) {
    p.power = Math.max(p.power, secs);
    p.buff = Math.max(p.buff, secs);
  }
  for (const g of S.guests) {
    if (g.state === 'wave' || g.state === 'leave') continue;
    const up = g.hearts < 3;
    g.hearts = Math.min(3, g.hearts + 1);
    g.mood = 0;
    g.happy = 1;
    if (g.asleep) {
      g.asleep = false;
      ev(S, 'woke', g, { p: 0, g: g.id, species: g.species });
    }
    if (g.state === 'ready') g.late = 0;
    ev(S, 'cheerup', g, { g: g.id, up });
  }
}
function zoomies(S, p) {
  p.buff = Math.max(p.buff, GIFT.zoom);
  ev(S, 'zoom', p, { p: p.i });
  gave(S, p, p);
}
// A dip in the stream. Only ever the players: guests keep to the bridges. You bob about, climb out where you came from and shake dry.
// Whatever you were carrying stays held up high, though a dry towel does not stay dry.
function fallIn(S, p, st) {
  const side = Math.sign(p.x - st.x) || 1;
  p.lean = 0;
  p.work = null;
  p.dash = 0;
  p.vx = p.vz = 0;
  p.speed = 0;
  p.target = p.xtarget = p.ytarget = p.aim = null;
  S.dips++;
  // Cocoa was going that way anyway: out on the far bank, paws held high
  const drift =
    p.trait === 'cocoa' && !S.tram && [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2].find(k => canLeap(st, p.z + k, -side));
  const over = Number.isFinite(drift);
  if (over) gave(S, p, p, { swim: true });
  p.dip = {
    swim: over,
    t: 0,
    x0: p.x,
    z0: p.z,
    x1: st.x + side * 0.08,
    x2: over ? st.x - side * (st.half + 0.54) : p.x,
    z1: p.z,
    z2: over ? p.z + drift : p.z,
    heading: (-side * Math.PI) / 2,
    splash: false,
    out: false,
  };
  ev(S, 'teeter', p, { p: p.i });
}
function stepDip(S, p) {
  const d = p.dip,
    T = d.swim ? 1.35 : RULES.dip;
  d.t += DT;
  const u = (a, b) => {
    const k = Math.min(1, Math.max(0, (d.t - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  if (d.t < 0.3) {
    p.x = d.x0 + (d.x1 - d.x0) * u(0, 0.3);
    p.y = Math.sin(Math.min(1, d.t / 0.3) * Math.PI) * 0.3 - 0.5 * u(0.12, 0.3);
    p.heading = d.heading;
  } else if (d.t < T - 0.65) {
    if (!d.splash) {
      d.splash = true;
      ev(S, 'dip', { x: d.x1, z: p.z }, { p: p.i });
      if (!d.swim) dampen(p);
    }
    p.x = d.x1;
    p.y = -0.5;
    p.heading = d.heading + (d.swim ? 0 : Math.PI * u(0.7, T - 0.7));
  } else if (d.t < T - 0.35) {
    const k = u(T - 0.65, T - 0.35);
    p.x = d.x1 + (d.x2 - d.x1) * k;
    p.z = d.z1 + (d.z2 - d.z1) * k;
    p.y = -0.5 * (1 - k) + Math.sin(k * Math.PI) * 0.45;
  } else {
    if (!d.out) {
      d.out = true;
      ev(S, 'dipOut', p, { p: p.i });
    }
    p.x = d.x2;
    p.z = d.z2;
    p.y = 0;
  }
  if (d.t >= T) {
    p.dip = null;
    p.y = 0;
  }
  p.trail.unshift({ x: d.x2, z: p.z });
  if (p.trail.length > 60) p.trail.pop();
}
export function collide(p, R) {
  if (p.leap) return;
  const push = (dx, dz, d, q) => {
    p.x += (dx / d) * q;
    p.z += (dz / d) * q;
  };
  for (const c of circles) {
    const dx = p.x - c[0],
      dz = p.z - c[1],
      d = Math.hypot(dx, dz) || 0.01,
      q = c[2] + R - d;
    if (q > 0) push(dx, dz, d, q);
  }
  for (const c of rects) {
    const cx = Math.max(c[0] - c[2], Math.min(c[0] + c[2], p.x)),
      cz = Math.max(c[1] - c[3], Math.min(c[1] + c[3], p.z)),
      dx = p.x - cx,
      dz = p.z - cz,
      d = Math.hypot(dx, dz);
    if (d < R) {
      if (d > 0.001) push(dx, dz, d, R - d);
      else p.z = c[1] + Math.sign(p.z - c[1] || 1) * (c[3] + R);
    }
  }
  for (const P of L.pools) {
    const a = P.rx + R,
      b = P.rz + R,
      u = (p.x - P.x) / a,
      v = (p.z - P.z) / b,
      d = Math.hypot(u, v);
    if (d < 1) {
      const k = 1 / (d || 0.01);
      p.x = P.x + (p.x - P.x) * k;
      p.z = P.z + (p.z - P.z) * k;
    }
  }
  if (L.water !== 'ice')
    for (const st of L.streams) {
      const dx = p.x - st.x,
        q = st.half + R * 0.8 - Math.abs(dx);
      if (q <= 0) continue;
      const b = under(st, p.z, 0.05);
      if (!b) {
        const nb = st.bridges.reduce(
          (m, b) => {
            const e = Math.abs(p.z - b.z) - b.half;
            return e < m.e ? { e, b } : m;
          },
          { e: 9 },
        );
        if (Math.abs(dx) < st.half && nb.e < 0.4) p.z = nb.b.z + Math.sign(p.z - nb.b.z) * nb.b.half;
        else p.x += (Math.sign(dx) || 1) * q;
      } else if (Math.abs(dx) < st.half) {
        const lim = b.half - 0.12;
        p.z = b.z + Math.max(-lim, Math.min(lim, p.z - b.z));
      }
    }
  p.x = Math.max(L.bounds.x0 + R, Math.min(L.bounds.x1 - R, p.x));
  p.z = Math.max(L.bounds.z0 + R, Math.min(L.bounds.z1 - R, p.z));
}
