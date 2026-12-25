// The helper, and the pair who play by themselves on the title screen: picks the next sensible ball, rolls it over good snow and brings it home.
import { DT, dice, dist } from '../common.js';
import { NEED, angle, ballOf, growing, pace } from './balls.js';
import { cuddly, ringOf } from './friends.js';
import { far, field, lane, line, onward, starts, white, whitest, whiteness } from './plan.js';
import { WAYS, isBot, missing, options, seat, worth } from './choices.js';

export function createBot(i, { think = 0, grace = 0, walk = 1, slack = 0, w: own, seed = 1 } = {}) {
  // beside a person it is quicker to lend a paw
  const w = { ...WAYS, hands: grace, ...(grace ? { heavy: 7, reach: 18 } : {}), ...own },
    r = dice(seed * 31 + i),
    slow = think || slack * 0.1;
  let job = null,
    way = null,
    F = null, // distances to where we are going
    re = 0,
    rest = 0,
    flat = 0,
    stuck = 0,
    tap = false,
    off = 0,
    still = 0,
    held = 0, // the ball our plan is about
    maybe = [], // lines still to compare
    best = null,
    stage = false, // grown enough: on the way to its friend
    shun = null, // a ball just put down on purpose
    gate = 0, // rolling in from this side's gate, to open the road
    was = null;
  const drop = () => {
    held = 0;
    maybe = [];
    job = way = F = null;
    re = 0;
    flat = stuck = 0;
  };
  const steer = (I, p, q, k = 1) => {
    const d = Math.hypot(q.x - p.x, q.z - p.z) || 1;
    I.mx = ((q.x - p.x) / d) * k * walk;
    I.mz = ((q.z - p.z) / d) * k * walk;
  };
  /** Is the other one a bot too? A person's ball is left alone for a while, however keen this helper is. */
  const mate = S => isBot(S, 1 - i);
  const choices = S => {
    const me = seat(S, i);
    me.tick = S.tick;
    me.lane = job?.lane || gate;
    me.size = job?.d && job.do !== 'help' ? job.d.size : -1;
    const p = S.players[i],
      o = S.players[1 - i],
      I = { mx: 0, mz: 0, a: false, b: false, x: false, y: false };
    if (was !== S) {
      was = S;
      drop();
      rest = 0;
    }
    tap = !tap; // presses every other tick, so each one counts
    re -= DT;
    // paws up? Meet them
    if (S.spirit >= 1 && tap && dist(p, o) < 1.75) I.y = !(p.raise > 0) || o.raise > 0;
    if (p.work) {
      I.a = true;
      return I;
    }
    if (p.ball !== null) return push(S, p, o, I);
    if (rest > 0) {
      rest -= DT;
      if (cuddly(S, p)) I.x = tap;
      return I;
    }
    if (cuddly(S, p) && !(job?.do === 'bring')) {
      I.x = tap;
      return I;
    }
    if (S.spirit >= 1 && o.raise > 0 && dist(p, o) < 9) {
      if (dist(p, o) > 1.4) steer(I, p, dist(p, o) < 2.5 ? o : onward(field(S, { x: o.x, z: o.z }), p.x, p.z));
      return I;
    }
    if (S.spirit >= 1 && !(p.raise > 0) && tap && dist(p, o) < 5) I.y = true;
    if (!job || re <= 0) {
      const { list, V, on } = options(S, i, mate(S) ? w : { ...w, hands: Math.max(w.hands, 5) }, r, shun),
        q = list[0];
      re = 1.1;
      if (!q) {
        job = null;
        return idle(S, p, I, V);
      }
      if (
        !job ||
        job.do !== q.do ||
        job.b !== q.b ||
        job.f !== q.f ||
        job.d?.f !== q.d?.f ||
        job.d?.k !== q.d?.k ||
        job.lane !== q.lane
      ) {
        // only change plans for something clearly better
        const same =
          job &&
          list.find(
            k =>
              k.do === job.do &&
              k.b === job.b &&
              k.f === job.f &&
              k.lane === job.lane &&
              k.d?.f === job.d?.f &&
              k.d?.k === job.d?.k,
          );
        if (!same || same.v < q.v * 0.75) {
          job = q;
          way = null;
          F = null;
          maybe = [];
        }
      }
      if (job.do === 'make' && job.lane && !way) {
        way = lane(job.lane);
        F = field(S, { x: way[0].x - job.lane * 0.45, z: way[0].z });
        maybe = [];
        re = 3;
      }
      if (job.do === 'make' && !way) {
        // compare a few lines, one a tick, while already setting off for the likeliest
        const from = starts(S, p, NEED[job.d.size], job.D, V, on, { n: w.tries });
        if (!from.length) {
          drop();
          return idle(S, p, I, V);
        }
        maybe = from.flatMap(s => [0.4, 1.97, 3.54, 5.11].map(h => ({ s, h, on: far(on, s.x, s.z) / 4.4 })));
        job.V = V;
        best = null;
        F = field(S, from[0]);
        re = 3;
      }
    }
    if (maybe.length && job?.do === 'make') {
      const { s, h, on } = maybe.shift(),
        L = line(S, { x: s.x, z: s.z, heading: h, m: 0.2 }, NEED[job.d.size], job.D, job.V, {
          keep: w.keep > 5 ? 4 : 3,
        });
      if (L && (!best || on + L.t < best.t)) best = { t: on + L.t, way: L.way, h };
      if (!maybe.length) {
        if (!best) {
          drop();
          return I;
        }
        way = best.way;
        F = field(S, { x: way[0].x - Math.sin(best.h) * 0.45, z: way[0].z - Math.cos(best.h) * 0.45 });
      }
    }
    // walking and getting nowhere, against the other one or a ball: think again
    still = p.speed < 0.15 ? still + DT : 0;
    if (still > 1.8 && job?.do !== 'stroll') {
      still = 0;
      if (job?.lane) shun = { id: 0, until: 0, lane: S.time + 12 };
      drop();
      return I;
    }
    return walkTo(S, p, I);
  };
  return choices;
  function idle(S, p, I, V) {
    // nothing to roll: wander to where it is whitest, or to where it will be
    let best = null;
    for (let x = -8; x <= 8; x += 2)
      for (const z of [-4, 0, 4]) {
        if (Math.abs(x) < 5 && !z) continue;
        const k = white(V, x, z) - Math.hypot(x - p.x, z - p.z) * 0.01;
        if (!best || k > best.k) best = { x, z, k };
      }
    // in the last seconds no ball gets home any more: go and stand by the other one instead of staring at the snow
    const o = S.players[1 - i];
    if (S.dayLength - S.time < 12) best = { x: o.x, z: o.z };
    F = field(S, best);
    job = { do: 'stroll' };
    if (dist(p, best) > (S.dayLength - S.time < 12 ? 1.4 : 0.8)) steer(I, p, onward(F, p.x, p.z), 0.7);
    return I;
  }
  function walkTo(S, p, I) {
    if (job.do === 'stroll') {
      if (far(F, p.x, p.z) > 0.8) steer(I, p, onward(F, p.x, p.z), 0.7);
      return I;
    }
    if (job.do === 'cuddle') {
      if (job.f.cuddled) {
        drop();
        return I;
      }
      F ||= field(S, job.f);
      steer(I, p, onward(F, p.x, p.z));
      return I;
    }
    if (job.do === 'make') {
      const s = F.to,
        d = dist(p, s);
      if (!way) {
        if (d > 0.3) steer(I, p, onward(F, p.x, p.z));
        return I;
      }
      if (d < 0.35 || (d < 0.8 && Math.abs(angle(Math.atan2(way[1].x - p.x, way[1].z - p.z) - p.heading)) < 0.5)) {
        // turn to where it is going, then pat
        const h = way[Math.min(2, way.length - 1)];
        if (Math.abs(angle(Math.atan2(h.x - p.x, h.z - p.z) - p.heading)) > 0.35) steer(I, p, h, 0.5);
        I.a = tap;
        return I;
      }
      steer(I, p, d < 1.2 ? s : onward(F, p.x, p.z));
      return I;
    }
    const b = S.balls.find(q => q.id === job.b);
    if (!b || b.by.length > (job.do === 'help' ? 1 : 0) || (job.do === 'help' && !b.by.length)) {
      drop();
      return I;
    }
    if (!F || dist(F.to, b) > 0.8) F = field(S, { x: b.x, z: b.z }, { skip: b });
    const d = dist(p, b) - b.r - 0.3;
    if (d < 0.35 && Math.abs(angle(Math.atan2(b.x - p.x, b.z - p.z) - p.heading)) < 0.9) I.a = tap;
    else steer(I, p, d < 1 ? b : onward(F, p.x, p.z));
    if (d < 0.1) I.a = tap;
    return I;
  }
  function push(S, p, o, I) {
    const b = ballOf(S, p);
    I.a = true;
    if (!b) return I;
    if (b.by.length > 1 && b.by[0] !== i) {
      // second pair of paws: go along with whoever leads
      off = b.moved < 0.3 ? off + DT : 0;
      if (off > 2.2 || (b.size < 1 && !growing(b))) {
        I.a = false;
        rest = 0.4 + slow;
        off = 0;
        shun = { id: b.id, until: S.time + 6 };
        drop();
        return I;
      }
      I.mx = Math.sin(b.heading) * walk;
      I.mz = Math.cos(b.heading) * walk;
      return I;
    }
    let d = job?.d;
    let valid = d && !d.f.done && d.f.n <= d.k && d.size >= b.size;
    if (valid && b.size < d.size && S.tick % 30 === 0) {
      // both rolling for the same place? Whoever is further along keeps it, if there is something else to do
      const t = ballOf(S, o),
        same = missing(S, i).find(q => q.f === d.f && q.k === d.k);
      if (same?.by?.who === 1 - i && t && t !== b && t.m > b.m && choose(S, b)) valid = false;
    }
    if (!valid) {
      d = choose(S, b);
      if (!d) {
        // nobody wants one like this: leave it for later
        shun = { id: b.id, until: S.time + 6 };
        return leave(I);
      }
    }
    if (!valid || held !== b.id || stage !== b.size >= d.size) {
      // new plan for this ball: to where it goes, by way of good snow if it still has to grow
      const planned = held !== b.id && job?.do === 'make' && way;
      gate = planned ? job.lane || 0 : 0;
      held = b.id;
      stage = b.size >= d.size;
      F = planned ? job.D : field(S, d.f, { ball: 0.3 + d.size * 0.15, waste: w.waste, skip: b });
      if (!planned) way = null;
      job = { do: 'bring', b: b.id, d };
      re = 2.5;
      flat = 0;
    }
    if (re <= 0 && stage) {
      F = field(S, d.f, { ball: b.r, waste: w.waste, skip: b });
      re = 1.5;
    }
    if (gate && (way?.length < 2 || R(S, gate).open)) gate = 0;
    if (
      !stage &&
      (!gate || !way || dist(way[0], b) > 1.6) &&
      (re <= 0 || !way || way.length < 2 || dist(way[0], b) > 1.3)
    ) {
      const L = line(S, b, NEED[d.size], F, whiteness(S), { two: b.by.length > 1, keep: w.keep });
      way = L?.way || [whitest(S, b)];
      way.length > 1 && way.shift();
      re = way.length > 1 ? 2.5 : 1;
      flat = L?.full ? 0 : flat + 1;
      if (flat > 5 && !S.cloud) {
        // not enough snow for this just now
        shun = { id: b.id, until: S.time + 8 };
        return leave(I);
      }
    }
    stuck = b.moved < 0.15 ? stuck + DT : Math.max(0, stuck - DT * 2);
    if (stuck > 1.6) {
      // jammed against something: let go, and take hold again from another side
      I.a = false;
      shun = { id: b.id, until: S.time + 3 };
      stuck = 0;
      rest = 0.3;
      drop();
      return I;
    }
    if (!stage) {
      if (b.goal < d.size && b.goal <= Math.max(b.size, 0)) I.b = tap;
      // out at the gate it has to go all the way, or the path stops just short of it
      const near = () => dist(way[0], b) < (gate && Math.abs(way[0].x) > 8 ? 0.3 : 0.5);
      while (way.length > 1 && near()) way.shift();
      steer(I, b, way[0]);
      return I;
    }
    const f = d.f;
    if (b.near?.fits || (d.k > f.n && dist(b, f) < ringOf(f, b) - 0.05)) {
      return leave(I);
    }
    steer(I, b, dist(b, f) < 1.8 ? f : onward(F, b.x, b.z));
    return I;
  }
  function leave(I) {
    I.a = false;
    rest = slow * (0.6 + 0.8 * r());
    drop();
    return I;
  }
  /** Where the ball in our paws should go: the friend who needs one like it, or a bigger one. */
  function choose(S, b) {
    let best = null;
    for (const d of missing(S, i)) {
      if (d.by || d.size < b.size) {
        if (!(d.by?.who === -1 && d.by.b !== b && d.size >= b.size)) continue;
      }
      if (d.by) continue;
      const t = Math.max(0, NEED[d.size] - b.m) / 1.2 + dist(d.f, b) / pace(NEED[d.size], false, false),
        v =
          (worth(d, w) * (t * 1.15 > S.dayLength - S.time ? 0.1 : 1)) / (t + 2) +
          (job?.d?.f === d.f && job.d.k === d.k ? 1.5 : 0);
      if (!best || v > best.v) best = { ...d, v };
    }
    return best;
  }
}

const R = (S, side) => S.roads.find(q => q.side === side);
