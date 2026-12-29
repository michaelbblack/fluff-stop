// A pretend person: sees the ghost a fifth of a second late, steers with a wobbly stick or four arrow keys, walks straight at the
// spot they have in mind and presses when it looks right. For measuring how the quilt feels in the paws.
import { bestSpots, fetches } from '../../src/games/nap/plan.js';
import { fitsSomewhere, spots } from '../../src/games/nap/grid.js';
import { dice } from '../../src/games/common.js';
import { TASTE } from '../../src/games/nap/plan.js';
/**
 * lazy: never thinks about where. Fetches whoever is nearest and fits, and presses at the first spot the ghost shows.
 * taste: what they think pays (plan.js).
 */
export function hand(
  i,
  { keys = false, seed = 1, think = 0.6, late = 0.2, wobble = 0.25, whim = 0, lazy = false, taste: own = TASTE } = {},
) {
  const roll = dice(seed * 31 + i),
    seen = [],
    log = { trips: [], aim: [], wrong: 0, right: 0, turns: 0 },
    taste = { ...own, whim };
  let want = null,
    slot = null,
    wait = 0,
    sway = 0,
    t0 = 0,
    wasLed = 0,
    back = false,
    pressT = 0,
    keyT = 0,
    held = [0, 0];
  const f = S => {
    const p = S.players[i],
      I = { mx: 0, mz: 0, a: false, x: false, b: false, y: false };
    seen.push(p.ghost && { ok: p.ghost.ok, ...p.ghost.spot });
    if (seen.length > late * 60) seen.shift();
    const G = seen[0];
    sway += (roll() - 0.5) * 0.3 - sway * 0.05;
    pressT -= 1 / 60;
    const go = (x, z) => {
        let dx = x - p.x,
          dz = z - p.z;
        const d = Math.hypot(dx, dz) || 1;
        if (keys) {
          // arrow keys: eight ways, and thumbs do not change their mind more than seven times a second
          if ((keyT -= 1 / 60) <= 0) {
            keyT = 0.14;
            held = [
              Math.abs(dx) > Math.min(0.25, Math.abs(dz)) ? Math.sign(dx) : 0,
              Math.abs(dz) > Math.min(0.25, Math.abs(dx)) ? Math.sign(dz) : 0,
            ];
          }
          [I.mx, I.mz] = held;
          return;
        }
        const h = Math.atan2(dx, dz) + sway * wobble * 4,
          k = d < 0.8 ? 0.6 : 1;
        I.mx = Math.sin(h) * k;
        I.mz = Math.cos(h) * k;
      },
      press = b => {
        if (pressT > 0) return;
        pressT = 0.35;
        I[b] = true;
      };
    if (p.work) {
      I.a = true;
      return I;
    }
    const id = p.lead[0] || 0;
    if (id !== wasLed) {
      if (!id && lazy) wait = think;
      if (!id && want) {
        const g = S.byId[wasLed],
          ok = g?.spot && g.spot.c === want.c && g.spot.r === want.r && g.spot.turn === want.turn;
        log[ok ? 'right' : 'wrong']++;
        log.trips.push(S.time - t0);
        wait = think;
      }
      wasLed = id;
      t0 = S.time;
      want = null;
      slot = null;
    }
    if (wait > 0) {
      wait -= 1 / 60;
      return I;
    }
    if (id) {
      const g = S.byId[id];
      if (lazy) {
        if (G?.ok && S.time - t0 > 0.3) press('a');
        else {
          const q = spots(S.cells, g.species).sort((a, b) => far(a, p) - far(b, p))[0],
            P = near(S, p);
          if (q) go(q.x, q.z);
          else if (p.pick) press('a');
          else if (P) go(P.x, P.z);
        }
        return I;
      }
      if (!want || S.cells.some((k, n) => k && k !== id && inside(want, n))) {
        const b = bestSpots(S, g.species, p, taste, null, 1, id)[0];
        want = b?.q || null;
      }
      if (!want) {
        // no room for this one: change places with somebody who fits, or sit them back down. Close by, stop and only look that way
        const P = near(S, p) || S.porch.find(q => q.held === id) || S.porch[0],
          d = far(P, p);
        if (p.pick === P) press('a');
        else if (d > (P.id ? 0.9 : 0.35)) go(P.x, P.z);
        else if (P.id) {
          I.mx = (P.x - p.x) * 0.3;
          I.mz = (P.z - p.z) * 0.3;
        }
        return I;
      }
      if (G?.ok && G.c === want.c && G.r === want.r && G.turn === want.turn) {
        if (pressT <= 0) {
          I.a = true;
          pressT = 0.35;
        }
        return I;
      }
      if (G?.ok && G.turn !== want.turn && Math.hypot(G.x - want.x, G.z - want.z) < 1.4 && pressT <= 0) {
        press('y');
        pressT = 0.6; // and wait to see what it did
        log.turns++;
        return I;
      }
      if (pressT > 0.35) return I;
      // they know the guest goes down in front of them, so they stop short of the spot
      const d = Math.hypot(want.x - p.x, want.z - p.z),
        r = 0.45 + Math.min(want.w, want.h) * 0.6;
      back = d < r * (back ? 1.1 : 0.7);
      if (back) go(p.x * 2 - want.x, p.z * 2 - want.z);
      else go(want.x, want.z);
      return I;
    }
    if (!slot || !slot.id) slot = lazy ? near(S, p) : fetches(S, p, taste)[0]?.P;
    if (slot) {
      if (p.pick === slot) press('a');
      else go(slot.x, slot.z);
    }
    return I;
  };
  f.log = log;
  f.want = () => want && [want.c, want.r, want.turn].join();
  return f;
}
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  near = (S, p) =>
    S.porch
      .filter(P => S.byId[P.id]?.at === 'porch' && fitsSomewhere(S.cells, S.byId[P.id].species))
      .sort((a, b) => far(a, p) - far(b, p))[0];
/** The same person, but A is never let go of, or drummed on four times a second. */
export const grip = (f, how) => S => {
  const I = f(S);
  I.a = how === 'hold' || S.tick % 15 < 7;
  return I;
};
const inside = (q, n) => {
  const c = n % 10,
    r = (n / 10) | 0;
  return c >= q.c && c < q.c + q.w && r >= q.r && r < q.r + q.h;
};
