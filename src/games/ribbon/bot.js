// The helper. It takes the end nobody has, ties it somewhere promising and leaves the clever half of the ribbon to its partner.
import { DT, dist } from '../common.js';
import { mender, planFor } from './plan.js';
import { steer } from './steer.js';
// a mend must be worth this much: between two helpers, and beside a person
const ENOUGH = 40,
  WORTH = 20,
  COMPANY = 25; // seconds since a person last tied something, after which the easy helper stops drawing for them
/** think: seconds of dawdling between jobs. walk: how fast it goes, 1 is full speed. A slow thinker only sees straight lines.
 * grace: how many seconds it leaves the other end of its own ribbon to a person. The easy helper is as clever as its company:
 * beside somebody who ties no ends it only lights lanterns. */
export function createBot(i, { think = 0.25, walk = 1, grace = 0 } = {}) {
  const easy = think > 1;
  let m = null;
  const fresh = S => ({
    S,
    tick: S.tick,
    goal: null,
    pause: 0.4,
    t: 0,
    still: 0,
    dodge: 0,
    side: 1,
    paw: 0,
    mends: 0,
    bell: 0,
    knots: 0, // how many knots the person has tied, and how long ago the last one was
    alone: 0,
    since: {}, // by ribbon: when it tied one end and left the other
    asked: null, // the end a person called it to
    both: mender(ENOUGH),
    fine: mender(WORTH),
    bad: new Set(), // mends that did not work out on the lawn
    mine: mender(WORTH, mayMove, easy),
    next: null,
    seen: -1,
  });
  const isAsked = (r, e) => m.asked?.r === r.id && m.asked.e === e;
  const mayMove = (S, r, e) => (r.ends.every(E => E.by === i) && !quiet(S.players[1 - i])) || isAsked(r, e);
  const sig = (S, p) => {
    const r = S.ribbons[p.end.r],
      o = r.ends[1 - p.end.e];
    return `${r.id} ${o.at} ${o.at === 'post' ? o.post : ''} ${S.finished}`;
  };
  const quiet = o => easy && !o.helper && m.alone > COMPANY;
  /** An end it tied itself, with the other still on the spool: that one is for the person, for a while. */
  const left = (S, r, o) => {
    if (!grace || o.helper || !r.ends.some(e => e.at === 'post' && e.by === i)) return false;
    m.since[r.id] ??= S.tick;
    return S.tick - m.since[r.id] < grace * 60;
  };
  /** The spools with an end to take. */
  const open = (S, o) =>
    S.stands
      .map((q, k) => ({ q, k, r: S.ribbons[q.ribbon] }))
      .filter(w => w.r && w.r.ends.some(e => e.at === 'stand') && !left(S, w.r, o));
  function decide(S, p, o) {
    if (p.end) {
      const r = S.ribbons[p.end.r],
        plan = m.next ||
          (quiet(o) && r.ends[1 - p.end.e].by === i && lampFor(S, p, r.ends[1 - p.end.e].post)) ||
          planFor(S, r, p.end.e, easy) || { points: [], id: near(S, p, r.ends[1 - p.end.e].post), gain: 0 };
      m.next = null;
      return { do: 'tie', plan, k: 0, sig: sig(S, p) };
    }
    if (S.spirit >= 1 && m.paw <= 0) return { do: 'paw' };
    // the clock starts with the first ribbon, and that is not for a helper to decide
    if (S.waiting && !o.helper) return greet(S);
    const ends = open(S, o)
      .map(w => {
        const half = w.r.state === 'loose',
          mate = w.r.ends.some(e => e.p === o.i && e.at === 'paw');
        // an end left over beats a new spool; leave the spool a partner is standing at to the partner
        return {
          ...w,
          v: dist(p, w.q) - (half ? 6 : 0) - (mate ? 3 : 0) + (!half && !o.end && dist(o, w.q) < dist(p, w.q) ? 3 : 0),
        };
      })
      .sort((a, b) => a.v - b.v);
    if (ends.length) return { do: 'take', at: ends[0].q };
    const rug = S.rugs.find(q => q.here && !q.asleep && !q.petted);
    if (rug) return { do: 'pet', at: rug };
    // Nothing left to draw: better what is there. Beside a person only its own ribbons, or an end they called it to.
    if (
      m.mends < (o.helper ? 14 : 4) &&
      S.dayLength - S.time > 13 &&
      !(o.helper && (i || !(S.bell.open || S.nextIn > 3)))
    ) {
      const works = q => !m.bad.has(`${q.r} ${q.plan.id}`);
      let l = (o.helper ? m.both : m.mine)(S, 1)?.filter(works);
      if (l && !l.length && o.helper && S.bell.open) l = m.fine(S, 1)?.filter(works);
      if (!l) return null; // still looking
      if (l.length) {
        m.mends++;
        const q = l.find(k => isAsked(S.ribbons[k.r], k.e)) || l[0];
        m.asked = null;
        return { do: 'lift', ...q };
      }
    }
    // two helpers with nothing left to mend do not sit the night out
    if (S.bell.open && (o.helper || (m.bell <= 0 && dist(o, S.bell) < 2))) return { do: 'bell', at: S.bell };
    return greet(S);
  }
  /** Nothing to tie: go and see how everybody is getting on. */
  function greet(S) {
    const l = S.rugs.filter(q => q.here);
    for (let k = 0; k < l.length; k++) {
      m.seen = (m.seen + 1) % l.length;
      if (dist(S.players[i], l[m.seen]) > 2.4) break;
    }
    return { do: 'greet', at: l[m.seen] };
  }
  return S => {
    const I = { mx: 0, mz: 0, a: false, x: false, b: false, y: false },
      p = S.players[i],
      o = S.players[1 - i];
    p.helper = true;
    if (!m || m.S !== S || S.tick < m.tick) m = fresh(S);
    m.tick = S.tick;
    if (!p.end) p.aim = null;
    if (S.over) return I;
    m.paw -= DT;
    m.alone = o.knots > m.knots ? 0 : m.alone + DT;
    m.knots = o.knots;
    m.bell -= DT;
    // a person calls beside a tied end: have a look at that one, whoever tied it
    if (!o.helper && o.call > 0 && o.pick && S.spirit < 1 && !isAsked(S.ribbons[o.pick.r], o.pick.e)) {
      m.asked = { ...o.pick };
      m.mine = mender(WORTH, mayMove, easy);
    }
    m.t += DT;
    if (o.raise > 0 && dist(p, o) < 1.7 && !(p.call > 0)) I.y = S.tick % 20 < 3;
    if (p.work) {
      I[p.work.act === 'pet' ? 'x' : 'a'] = true;
      return I;
    }
    let g = m.goal;
    if (g && !!p.end !== (g.do === 'tie')) g = null; // done, or somebody got there first
    if (g?.do === 'tie' && g.sig !== sig(S, p) && !p.work) g = null;
    if (g && m.t > ({ greet: 4, paw: 3.5, bell: o.helper ? 11 : 4 }[g.do] || 11)) {
      if (g.do === 'bell') m.bell = 20;
      if (g.do === 'paw') m.paw = 25;
      g = null;
    }
    if (!g) {
      if (m.goal) {
        m.pause = p.end ? think * 0.5 : m.goal.do === 'greet' ? 0.2 : think;
        m.goal = null;
      }
      if ((m.pause -= DT) > 0) return I;
      g = m.goal = decide(S, p, o);
      m.t = m.still = 0;
      if (!g) return I;
    }
    p.aim = g.do === 'tie' ? g.plan.id : null;
    const press = b => ((I[b] = S.tick % 16 < 8), I);
    const go = (q, stop) => {
      if (dist(p, q) <= stop) return true;
      const u = steer(S, p, q);
      // held up: sidle round whatever it is
      m.still = p.speed < 0.5 ? m.still + DT : 0;
      if (m.still > 0.5) {
        m.dodge = 0.35;
        m.side = -m.side;
        m.still = 0;
      }
      m.dodge -= DT;
      const k = m.dodge > 0 ? m.side : 0;
      I.mx = (u.x * (k ? 0.3 : 1) - u.z * k) * walk;
      I.mz = (u.z * (k ? 0.3 : 1) + u.x * k) * walk;
      return false;
    };
    if (g.do === 'tie') {
      const { points, id } = g.plan;
      if (g.k < points.length) {
        if (go(points[g.k], 0.25) || p.stuck) g.k++;
        return I;
      }
      const q = S.posts[id];
      if (!go(q, 0.8) && !(p.stuck && p.spot !== null)) return I;
      I.mx = I.mz = 0;
      if (p.spot === null) return I;
      // with a partner on the other end: a moment for them to see where this one is going
      g.wait = (g.wait || 0) + DT;
      // a mend that went round the wrong side of something: back it goes
      if (S.ribbons[p.end.r].lifted && !((S.previews.find(v => v.ribbon === p.end.r)?.gain ?? 1) > 0)) {
        m.bad.add(`${p.end.r} ${id}`);
        return press('x');
      }
      const mate = S.ribbons[p.end.r].ends[1 - p.end.e].at === 'paw';
      if (g.wait > (mate ? 0.5 + think : 0.05)) return press('a');
      return I;
    }
    if (g.do === 'take') {
      if (!g.at || S.ribbons[g.at.ribbon]?.ends.every(e => e.at !== 'stand') || g.at.ribbon < 0) m.goal = null;
      else if (go(g.at, 0.95)) press('a');
      return I;
    }
    if (g.do === 'paw') {
      if (S.spirit < 1) m.goal = null;
      else if (go(o, 1.2) && !(p.call > 0.3)) press('y');
      return I;
    }
    if (g.do === 'pet') {
      if (g.at.asleep || g.at.petted) m.goal = null;
      else if (go(g.at, 1.3)) press('x');
      return I;
    }
    if (g.do === 'lift') {
      const r = S.ribbons[g.r],
        E = r.ends[g.e];
      if (r.state !== 'done') m.goal = null;
      else {
        const n = g.e ? r.path[r.path.length - 2] : r.path[1],
          l = dist(n, E);
        if (go({ x: E.x + ((n.x - E.x) / l) * 0.62, z: E.z + ((n.z - E.z) / l) * 0.62 }, 0.16)) {
          if (p.pick?.r === g.r && p.pick.e === g.e) {
            m.next = g.plan;
            press('a');
          } else m.goal = null;
        }
      }
      return I;
    }
    if (g.do === 'bell') {
      if (!S.bell.open) m.goal = null;
      else if (go({ x: S.bell.x + (i ? 0.7 : -0.7), z: S.bell.z + 0.3 }, 0.3) && o.helper && dist(o, S.bell) < 1.6)
        press('a');
      return I;
    }
    if (go(g.at, 1.35)) m.t = Math.max(m.t, 3.3);
    if (!S.waiting && open(S, o).length) m.goal = null;
    return I;
  };
}
/** Somewhere close by for the other end of its own ribbon: a dark lantern if there is one. No thought of stars. */
function lampFor(S, p, not) {
  const cost = q => dist(p, q) + (q.lit || q.glow ? 4 : 0) + (dist(q, S.posts[not]) < 2.5 ? 3 : 0);
  const id = S.posts.reduce((b, q, k) => (k !== not && (b < 0 || cost(q) < cost(S.posts[b])) ? k : b), -1);
  return { points: [], id, gain: 0 };
}
const near = (S, p, not) =>
  S.posts.reduce((b, q, k) => (k !== not && (b < 0 || dist(p, q) < dist(p, S.posts[b])) ? k : b), -1);
