// Nobody walks through anybody.
import { LEVEL as L } from '../level.js';
import { ev, gave } from './events.js';
import { cell, inStream, solid } from './paths.js';
import { collide } from './players.js';
import { DT, GIFT } from './rules.js';
/* ---------- nobody walks through anybody ---------- */
export const WIDE = { bunny: 0.27, duck: 0.28, sheep: 0.37, capybara: 0.37, panda: 0.33 },
  PR = 0.32,
  WALK = { arrive: 1, idle: 1, follow: 1, toMat: 1, toSpot: 1, toPlot: 1, wave: 1, leave: 1 },
  SEAT = { wait: 1, mat: 1, spot: 1, plot: 1 },
  GOING = { toMat: 1, toSpot: 1, toPlot: 1, leave: 1 };
export const free = (x, z) => !solid[cell(x, z)],
  wet = (x, z) => inStream(x, z, -0.15) || L.pools.some(P => ((x - P.x) / P.rx) ** 2 + ((z - P.z) / P.rz) ** 2 < 0.8);
export function nudge(o, dx, dz) {
  // move somebody aside, but never into a wall or the water
  if (o.stats) {
    o.x += dx;
    o.z += dz;
    collide(o, 0.3);
    return;
  }
  const x = o.x + dx,
    z = o.z + dz;
  if (free(x, z) || !free(o.x, o.z)) {
    o.x = x;
    o.z = z;
  } else if (free(x, o.z)) o.x = x;
  else if (free(o.x, z)) o.z = z;
}
export function bump(S) {
  const B = [];
  for (const p of S.players) if (!p.dip) B.push(p);
  for (const g of S.guests)
    if (g.ride) continue;
    else if (WALK[g.state] || SEAT[g.state] || (g.state === 'in' && g.stage !== 1)) B.push(g);
  if (S.bumpCd > 0) S.bumpCd -= DT;
  for (let pass = 0; pass < 3; pass++)
    for (let i = 0; i < B.length; i++)
      for (let j = i + 1; j < B.length; j++) {
        const a = B[i],
          b = B[j],
          pa = !!a.stats,
          pb = !!b.stats,
          R = (pa ? PR : WIDE[a.species]) + (pb ? PR : WIDE[b.species]);
        let dx = b.x - a.x,
          dz = b.z - a.z;
        if (Math.abs(dx) > R || Math.abs(dz) > R) continue;
        let d = Math.hypot(dx, dz);
        if (d >= R) continue;
        if (d < 0.001) {
          dx = 1;
          dz = 0;
          d = 1;
        }
        const nx = dx / d,
          nz = dz / d,
          over = Math.min(0.2, R - d);
        if (!pass && (!a.leap || !b.leap)) meet(S, a, b, nx, nz);
        // who gives way: seated guests and anyone busy hold still, a parade makes room for its leader, everybody else shares
        if (a.leap || b.leap) {
          if (!pa || !pb) continue;
          if (a.leap && b.leap) {
            const k = (nz < 0 ? -1 : 1) * Math.min(0.08, (R - d) * 0.5);
            a.leap.z0 -= k;
            a.leap.z1 -= k;
            b.leap.z0 += k;
            b.leap.z1 += k;
            a.z -= k;
            b.z += k;
            continue;
          }
        } // over the water: whoever is flying keeps flying, whoever is standing there makes room
        const fixed = o => (o.stats ? !!o.work || !!o.leap : !!SEAT[o.state] && o.state !== 'spot');
        let wa = fixed(a)
            ? 0
            : pa && !pb
              ? b.leader === a.i
                ? 0.02
                : 0.3
              : pb && !pa
                ? a.leader === b.i
                  ? 0.98
                  : 0.7
                : 0.5,
          wb = fixed(b)
            ? 0
            : pa && !pb
              ? 1 - (b.leader === a.i ? 0.02 : 0.3)
              : pb && !pa
                ? a.leader === b.i
                  ? 0.02
                  : 0.3
                : 0.5;
        if (pa !== pb) {
          const p = pa ? a : b,
            g = pa ? b : a;
          if (GOING[g.state] && !p.work && p.speed < 0.3) {
            wa = pa ? 1 : 0;
            wb = 1 - wa;
          }
        }
        const w = wa + wb;
        if (!w) continue;
        wa /= w;
        wb /= w;
        const t = !pa || !pb ? 0.45 : 0.12; // always a little to the same side, so two who meet head on slip past each other
        const push = () => {
          const q = R - Math.hypot(b.x - a.x, b.z - a.z);
          return Math.min(over, q);
        };
        if (wa) nudge(a, -(nx - nz * t) * over * wa, -(nz + nx * t) * over * wa);
        if (wb && push() > 0)
          nudge(b, (nx - nz * t) * Math.max(over * wb, push()), (nz + nx * t) * Math.max(over * wb, push()));
        if (wa && push() > 0.004) nudge(a, -nx * push(), -nz * push());
      }
}
function meet(S, a, b, nx, nz) {
  // the first touch: a soft bump, or a proper boing when somebody was dashing
  const [p, o] = a.stats ? [a, b] : [b, a];
  if (!p.stats) return;
  const s = p === a ? 1 : -1,
    ux = nx * s,
    uz = nz * s; // from p towards o
  if (o.stats) {
    const v = (p.vx - o.vx) * ux + (p.vz - o.vz) * uz,
      dash = p.dash > 0 || o.dash > 0;
    if (v < 2 || S.bumpCd > 0) return;
    if (dash && (p.trait === 'kiko' || o.trait === 'kiko')) return hipBump(S, p, o);
    S.bumpCd = dash ? 0.5 : 0.8;
    ev(S, 'bump', { x: (p.x + o.x) / 2, z: (p.z + o.z) / 2 }, { dash, by: p.dash > 0 ? p.i : o.i });
    if (!dash) {
      p.boop = o.boop = 0.25;
      return;
    }
    for (const [q, k] of [
      [p, -1],
      [o, 1],
    ]) {
      const hit = q.dash > 0;
      q.dash = 0;
      q.boop = 0.55;
      if (!q.work && !q.leap) q.knock = { x: ux * k * (hit ? 3.6 : 7.5), z: uz * k * (hit ? 3.6 : 7.5), t: 0.26 };
    }
  } else if (p.dash > 0 && !p.leap && o.leader !== p.i && !(o.oops > S.time)) {
    o.oops = S.time + 1;
    p.dash = 0;
    p.boop = 0.4;
    p.knock = { x: -ux * 3.2, z: -uz * 3.2, t: 0.18 };
    ev(S, 'excuse', o, { p: p.i, g: o.id, species: o.species });
    if (WALK[o.state]) o.scoot = { x: ux * 3, z: uz * 3, t: 0.25 };
  }
}
/** Kiko's way: nobody is knocked anywhere, both of you get the zoomies, and then his hips want a rest. Work goes on. */
function hipBump(S, p, o) {
  const his = [p, o].filter(q => q.trait === 'kiko'),
    zoom = !his.some(q => q.rest > 0),
    by = p.dash > 0 ? p.i : o.i;
  S.bumpCd = 0.5;
  for (const q of [p, o]) {
    q.dash = 0;
    q.vx = q.vz = 0;
    q.hip = zoom ? 0.5 : 0.3;
    if (zoom) q.buff = Math.max(q.buff, GIFT.zoom);
  }
  ev(S, 'bump', { x: (p.x + o.x) / 2, z: (p.z + o.z) / 2 }, { dash: false, hip: true, zoom, by });
  if (!zoom) return;
  for (const q of his) q.rest = GIFT.hipRest;
  const k = his.find(q => q.i === by) || his[0];
  gave(S, k, k, { hips: 1 });
}
