// The paper stars: those that are open, the closed ones without room, and what a ribbon in somebody's paws would open.
import { FIN, near } from './stage-cues.js';
import { GLOW, PLATE, RING } from './stage-glow.js';
import { RGB, dyeOf } from './stage-silk.js';
const CREAM = [1, 0.93, 0.8],
  DOT = [0.94, 0.92, 1],
  FOLDED = 2, // the look of a star without room: see FSTAR
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  smooth = t => t * t * (3 - 2 * t),
  back = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2, // a little too far, then home
  lean = q => (q.by.x > q.x ? 0.75 : -0.75);
/** now: {S, T, F, fin, over, calm, rugs}, kept up to date by the stage. lamp(at): 1 lit, 0 out. veil(x, y, z, r): lower while a player stands behind. */
export function createStars({ stars, glow, now, high, lamp, veil }) {
  let open = []; // the stars on show, with how far they have opened
  const top = q => Math.max(high(q.r1), high(q.r2)) + 0.16;
  /** The sky has changed. late(q): seconds until the light of the new ribbon gets there. */
  function reckon(sky, late) {
    const was = open;
    open = sky.stars.map(q => {
      const o = was.find(k => k.x === q.x && k.z === q.z && !k.bud);
      if (o) return ((o.pair = q.pair), o);
      return {
        x: q.x,
        z: q.z,
        a: dyeOf(q.c1),
        b: dyeOf(q.c2),
        y: top(q),
        t: -late(q),
        pair: q.pair,
        bud: false,
        gone: 0,
        room: 1, // no larger than this, or it would cover its neighbor
        up: 0,
      };
    });
    for (const q of sky.buds) {
      const o = was.find(k => k.bud && k.x === q.x && k.z === q.z);
      open.push(
        o || {
          x: q.x,
          z: q.z,
          a: dyeOf(q.c1),
          b: dyeOf(q.c2),
          y: top(q),
          t: 0.4,
          pair: -1,
          bud: true,
          gone: 0,
          lean: lean(q),
        },
      );
    }
    for (const o of was)
      if (!o.bud && !o.gone && o.t > 0 && !open.includes(o)) open.push(Object.assign(o, { gone: 0.001 }));
    // of all the stars over one rug, one is theirs
    open.forEach((o, i) => (o.mine = o.pair >= 0 && !open.some((q, k) => k < i && q.pair === o.pair)));
  }
  /** For the last look: when the light has reached both ribbons of each star. */
  function plan(ribbons, when) {
    for (const o of open) {
      const l = ribbons.filter(r => r.set?.path.some((_, i, a) => i && near(a[i - 1], a[i], o, 0.06)));
      o.at = l.length ? Math.max(...l.map(r => when(r, o))) : FIN.from;
    }
  }
  const full = o => (o.mine ? 0.58 : 0.34) * (1 + now.fin * (o.mine ? 0.1 : 0.32));
  /** How large each star may be, so that no two of them overlap as the camera sees them. */
  function space(dt) {
    // which way is up on screen, on the lawn and in the air: the last look is from much higher
    const uy = 0.656 - 0.3 * now.fin,
      uz = -0.755 - 0.18 * now.fin;
    for (const o of open) if (!o.bud) o.up = (o.py ?? o.y) * uy + (o.pz ?? o.z) * uz;
    for (const o of open) {
      if (o.bud) continue;
      let r = 1;
      for (const q of open) {
        if (q === o || q.bud || q.t < 0) continue;
        const d = Math.hypot(q.x - o.x, q.up - o.up),
          mine = full(o) * (o.mine ? 1.25 : 1),
          other = full(q) * (q.mine ? 1.25 : 1);
        r = Math.min(r, (d * 1.04 * mine) / (mine + other));
      }
      o.room += (Math.max(0.17, r) - o.room) * (o.t < 0 ? 1 : Math.min(1, dt * 4));
    }
  }
  function draw(dt) {
    const { S, T, F, fin, over, calm, rugs } = now;
    let lost = null;
    for (const v of S.previews) if (v.lost.length) lost = v.lost;
    space(dt);
    for (let i = open.length - 1; i >= 0; i--) {
      const o = open[i];
      o.t += dt;
      if (o.gone && (o.gone += dt * 3) >= 1) {
        open.splice(i, 1);
        continue;
      }
      if (o.t <= 0) continue;
      if (o.bud) {
        // no room to open: folded, leaning away from what is in its way, and soon only a small bud
        const size = 0.19 + 0.25 * Math.exp(-(o.t - 0.4) * 1.3);
        stars.put(
          o.x,
          o.y,
          o.z,
          size * lamp(o.at),
          o.a,
          o.b,
          0.1,
          0.8,
          o.lean + 0.05 * Math.sin(T + o.x),
          0,
          veil(o.x, o.y, o.z, size),
          FOLDED,
        );
        continue;
      }
      const lit = lamp(o.at),
        k = back(clamp(o.t / 0.75)) * (1 - o.gone) * (0.45 + 0.55 * (over ? back(lit) : 1)),
        nap = o.mine ? smooth(rugs.list[o.pair].sleep) : 0,
        // a few seconds of glory; then the plain ones step back, and those with a pair to watch over stay large and bright
        rest = o.mine ? 0 : smooth(clamp((o.t - 3) / 1.5)) * (1 - fin),
        beat = 0.5 + 0.5 * Math.sin(T * 1.7 + o.x * 3 + o.z),
        fade = (lost?.some(q => q.x === o.x && q.z === o.z) ? 0.45 : 1) * (0.2 + 0.8 * lit),
        size = Math.min(o.room, full(o)) * k * (1 - 0.22 * rest) * (1 + fin * 0.04 * beat),
        fresh = Math.exp(-(over ? F - o.at : o.t) * 2.2) * lit,
        turn = (1 - clamp(o.t / 0.9)) ** 2 * 4 + Math.sin(T * 0.6 + o.x) * 0.09;
      // over a sleeping pair it goes up, until it no longer stands in front of them
      let y = o.y;
      if (nap) y += (clamp((o.z - S.rugs[o.pair].z + 1.5) / 0.87, y, 2.7) - y) * nap;
      // seen from above it has to move aside as well
      const z = o.z - nap * fin * clamp(o.z - S.rugs[o.mine ? o.pair : 0].z + 0.95, 0, 1.3),
        shine = (o.mine ? 1 : 0.8 - 0.1 * rest + 0.2 * fin) + 0.08 * beat + fresh * 0.8,
        clear = veil(o.x, y, z, size);
      o.py = y;
      o.pz = z;
      stars.put(o.x, y, z, size, o.a, o.b, clamp(o.t / 0.5), shine * fade, turn, 0, clear, rest);
      const l = ((o.mine ? 0.32 : 0.17 - 0.09 * rest + 0.12 * fin) + 0.06 * beat + fresh * 0.5) * k * fade * calm,
        w = o.mine ? 1.25 : 0.8;
      glow.face(GLOW, o.x - 0.2, y - 0.05, z, w, RGB[o.a], l * 0.75 * clear, -0.35, 1);
      glow.face(GLOW, o.x + 0.2, y - 0.05, z, w, RGB[o.b], l * 0.75 * clear, -0.35, 1);
      if (o.mine) glow.face(GLOW, o.x, y, z, 1.05, CREAM, 0.3 * k * fade * clear, -0.3, 0.4);
      // and its light on the grass, exactly under it; next to nothing where somebody sleeps, or their colors would drown in it
      const f = l * (1.5 - 1.2 * nap);
      glow.floor(GLOW, o.x - 0.22, o.z, 1.3 * w, RGB[o.a], f);
      glow.floor(GLOW, o.x + 0.22, o.z, 1.3 * w, RGB[o.b], f);
    }
  }
  /** A short row of dots from one place to another. n: how many, grow: 0..1, how many of them are there yet. */
  function dots(ax, ay, az, bx, by, bz, n, size, a, grow = 1) {
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 1),
        k = clamp(grow * n - i + 1);
      if (k > 0)
        glow.face(PLATE, ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t, size * k, DOT, a * k, 0.38);
    }
  }
  /** What a loose ribbon would do if it were tied right now: pale paper stars, with a ring on the lawn below each. */
  function preview() {
    const { S, T } = now,
      beat = 0.5 + 0.5 * Math.sin(T * 2.6);
    for (const v of S.previews) {
      for (const q of v.stars) {
        const sure = q.pair >= 0 && v.sleeps.includes(q.pair);
        stars.put(
          q.x,
          top(q),
          q.z,
          sure ? 0.52 + 0.04 * beat : 0.35 + 0.05 * beat,
          dyeOf(q.c1),
          dyeOf(q.c2),
          1,
          1,
          Math.sin(T * 0.6 + q.x) * 0.09,
          sure ? 0.4 : 1,
          1,
          0,
        );
        glow.floor(RING, q.x, q.z, 0.3, CREAM, 0.55, 0, 0.07);
        if (sure) glow.face(GLOW, q.x, top(q), q.z, 1.1, CREAM, 0.3 + 0.2 * beat, -0.35, 1);
      }
      // no room there: just as large, but gray and folded, with a dotted line to the post or star that is in its way
      for (const q of v.buds) {
        const y = top(q);
        stars.put(q.x, y, q.z, 0.62, dyeOf(q.c1), dyeOf(q.c2), 0.3, 1, lean(q) * (0.8 + 0.2 * beat), 0.3, 1, FOLDED);
        dots(q.x, y, q.z, q.by.x, y, q.by.z, 4, 0.05, 0.95);
      }
    }
  }
  /** Their own star, but too far off: a dotted line from the star to the pair that looks up at it. */
  function nearly() {
    for (const q of now.S.rugs) {
      if (!q.close || q.closeT <= 0.3 || q.closeT > 3 || q.asleep) continue;
      const t = 3 - q.closeT;
      dots(q.close.x, top(q.close), q.close.z, q.x, 0.55, q.z, 9, 0.065, clamp((q.closeT - 0.3) * 3), clamp(t / 0.6));
    }
  }
  return {
    clear: () => (open = []),
    list: () => open,
    reckon,
    plan,
    draw,
    preview,
    nearly,
  };
}
