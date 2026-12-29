// The helper: fetches somebody, finds them a good spot, tucks them in. Keeps off the squares you are pointing at, leaves your
// guest on the cushion alone, comes to help with capybaras and never wakes anybody.
import { DT, dist } from '../common.js';
import { CELL, SHAPES, fits } from './grid.js';
import { guest } from './guests.js';
import { TASTE, bestSpots, fetches, theirSquares } from './plan.js';

const DIRS = [
  [0, -1],
  [1, 0],
  [-1, 0],
  [0, 1],
];
/** Where to stand so that the ghost lies exactly on q, and which way to look. */
export function standFor(p, q) {
  let best = null;
  for (const [dx, dz] of DIRS) {
    const reach = 0.45 + ((dx ? q.w : q.h) / 2) * CELL,
      s = { x: q.x - dx * reach, z: q.z - dz * reach, dx, dz };
    if (Math.abs(s.x) > 8.8 || s.z < -4.6 || s.z > 4.9) continue;
    s.d = Math.hypot(s.x - p.x, s.z - p.z);
    if (!best || s.d < best.d) best = s;
  }
  return best;
}
// Beside somebody who only watches, a gentle helper is company and does not play their day for them: long pauses near
// them, plain spots, and every three hearts left for them to finish. As soon as they join in it is all there again.
// Beside somebody who plays, a helper still leaves most three hearts for them to finish.
const HELPING = { ...TASTE, save: 130 },
  COMPANY = { after: 12, pause: 5, sit: 2.6, taste: { ...TASTE, save: 1000, pay: 0, later: 0 } };
/** as: 'helper' when it stands in for a missing player, whatever its pace. think: pause between jobs. walk: how far the stick is pushed. grace: how long it waits before finishing off a sheep or capybara beside you. */
export function createBot(
  i,
  { think = 0.12, walk = 1, grace = 0, as = '', taste: mine = as === 'helper' ? HELPING : TASTE } = {},
) {
  let wait = 0,
    more = 2, // patience left for fetching a second guest
    job = null,
    look = 0,
    stuck = 0,
    tapped = 0,
    side = 0,
    last = null,
    skip = ''; // a spot that would not come right: try another
  let quiet = 0, // seconds since the other one last fetched, tucked in or worked
    did = '',
    company = false;
  const fresh = () => ({ mx: 0, mz: 0, a: false, x: false, b: false, y: false });
  return S => {
    const p = S.players[i],
      o = S.players[1 - i],
      I = fresh();
    if (last !== S) {
      last = S;
      job = null;
      wait = i * 0.3;
      quiet = 0;
      did = '';
    }
    const doing = `${o.tucks} ${o.lead[0] || 0} ${!!o.work}`;
    quiet = doing === did ? quiet + DT : 0;
    did = doing;
    if (company !== (company = as === 'helper' && quiet > COMPANY.after && !S.lesson)) {
      wait = Math.min(wait, think);
      if (!p.lead.length) job = null;
    }
    const taste = company ? COMPANY.taste : mine;
    tapped -= DT;
    look -= DT;
    const steer = (x, z, stop) => {
        const dx = x - p.x,
          dz = z - p.z,
          d = Math.hypot(dx, dz);
        if (d < stop) return true;
        const k = Math.min(walk, Math.max(0.25, d * 2.2));
        I.mx = (dx / d) * k;
        I.mz = (dz / d) * k;
        // somebody in the way: step round them
        if (d > 0.4 && p.speed < 0.6) stuck += DT;
        else stuck = Math.max(0, stuck - DT * 2);
        if (stuck > 0.35) {
          side = side || (i ? 1 : -1);
          [I.mx, I.mz] = [I.mx * 0.4 - I.mz * side, I.mz * 0.4 + I.mx * side];
          if (stuck > 0.9) {
            stuck = 0;
            side = -side;
          }
        }
        return false;
      },
      press = b => {
        if (tapped > 0) return;
        I[b] = true;
        tapped = 0.25;
      };
    if (p.work) {
      I.a = true;
      wait = think * 1.8 * (0.7 + (0.6 * ((S.tucks * 7) % 5)) / 5);
      if (company) wait = COMPANY.pause;
      job = null;
      return I;
    }
    if (wait > 0) {
      wait -= DT;
      // keep them company, a little to one side, then sit still for a moment
      if (company && !p.lead.length && wait > think && wait < COMPANY.pause - 0.6) {
        const x = Math.max(-5, Math.min(5, o.x)) + (p.x < o.x ? -2 : 2);
        if (wait > COMPANY.sit) steer(x, Math.min(3.9, o.z + 0.4), 0.3);
        I.mx *= 0.7;
        I.mz *= 0.7;
      }
      return I;
    }
    // two pairs of paws for a capybara
    const w = o.work;
    if (
      !p.lead.length &&
      w?.kind === 'tuck' &&
      !w.help &&
      guest(S, w.g)?.species === 'capybara' &&
      dist(p, w) < 4.2 &&
      o.workP < 0.55
    ) {
      if (steer(w.x, w.z, 2.6)) I.a = true;
      return I;
    }
    if (S.stay && !S.free) {
      I.a = true;
      return I;
    }
    const g = guest(S, p.lead[0]),
      avoid = theirSquares(S, p);
    // Crumpet leads two: one more from the same porch, if there is somewhere for them too
    if (g && p.trait === 'crumpet' && p.lead.length === 1 && Math.abs(p.x) > 5.2) {
      const f = fetches(S, p, taste, avoid).find(k => dist(k.P, p) < 3 && k.v > 0);
      if (f && more > 0) {
        more -= DT;
        if (p.pick === f.P) press('a');
        steer(f.P.x - Math.sign(f.P.x) * 0.9, f.P.z, 0.25);
        return I;
      }
    } else more = 2;
    if (g) {
      if (look <= 0 || !job?.q || !fits(S.cells, job.q, avoid)) {
        look = 0.5;
        const two = bestSpots(S, g.species, p, taste, avoid, 2, g.id),
          // the only spot there is gets another try
          b = two.find(k => `${k.q.c},${k.q.r},${k.q.turn}` !== skip) || two[0],
          keep = job?.q && fits(S.cells, job.q, avoid);
        if (!keep || (b && b.s > job.s * 1.35)) job = b ? { q: b.q, s: b.s, t: job?.t } : null;
      }
      if (!job) return (away(S, p, steer, press, taste, avoid), I);
      const G = p.ghost,
        hit = G?.ok && G.spot.c === job.q.c && G.spot.r === job.q.r && G.turn === job.q.turn;
      if (hit && !p.pick) {
        press('a');
        return I;
      }
      const s = standFor(p, job.q);
      // once there, stand still and only look: walking and looking at the same time wobbles
      job.face = dist(p, s) < 0.16 ? 0.5 : (job.face || 0) - DT;
      if (job.face > 0 || steer(s.x, s.z, 0.1)) {
        I.mx = s.dx * 0.2;
        I.mz = s.dz * 0.2;
        if (G?.ok && G.turn !== job.q.turn && SHAPES[g.species].w !== SHAPES[g.species].h) press('y');
      }
      // walking straight through each other's guest helps nobody: a stuck plan is thought over again
      job.t = (job.t || 0) + DT;
      if (job.t > 3 + s.d) {
        skip = `${job.q.c},${job.q.r},${job.q.turn}`;
        job = null;
      }
      return I;
    }
    // empty paws: who next?
    if (look <= 0 || !job?.P || job.P.id !== job.g) {
      look = 0.45;
      const all = fetches(S, p, taste, avoid).filter(
          f => !(grace && f.t.pays.some(({ id }) => id && big(guest(S, id)) && dist(guest(S, id), o) < 3)),
        ),
        f = all[0],
        same = job?.P && all.find(k => k.P === job.P && k.g.id === job.g);
      if (!same || (f && f.s > same.s * 1.3 + 1)) job = f ? { P: f.P, g: f.g.id } : null;
    }
    if (job?.P) {
      if (p.pick && p.pick === job.P && guest(S, job.g)?.at !== 'led') press('a');
      steer(job.P.x - Math.sign(job.P.x) * 0.9, job.P.z, 0.25);
      return I;
    }
    job = null;
    // nothing fits: stroll along the front of the quilt until something does
    const t = Math.floor(S.time / 4) % 2;
    steer((i ? 2.4 : -2.4) + (t ? 1 : -1), 3.7, 0.3);
    I.mx *= 0.5;
    I.mz *= 0.5;
    return I;
  };
}
const big = g => g && (g.species === 'sheep' || g.species === 'capybara');
/** The guest along has nowhere to lie: change places with one who does, or go and wait beside the cushions. */
function away(S, p, steer, press, taste, avoid) {
  const f = fetches(S, { ...p, lead: [] }, taste, avoid)[0],
    P = f?.P || S.porch.filter(q => q.held).sort((a, b) => dist(a, p) - dist(b, p))[0];
  if (!P) return steer(0, 3.8, 0.4);
  if (p.pick === P) press('a');
  else steer(P.x, P.z, 0.1);
}
