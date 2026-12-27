// Snowdrop Ridge: rings of steam over whoever stays in, fires that burn as low as the pool is cool, and snow friends looking on.
import { groundY, WATER_Y } from '../../env.js';
import { LEVEL as L, hearthOf } from '../../level.js';
import { FULL, ringsOf } from './plan.js';
import { createFriends } from './stage-friends.js';
import { CRYSTAL, GLOW, HALO, NEXT, PUFF, SLOT, createSigns } from './stage-rings.js';

const RISE = 0.75, // seconds a ring takes from the water to its place
  JOIN = 0.45, // and all five take to become a crystal
  TUNE = [0, 1, 1.122, 1.26, 1.498, 1.682], // each ring hums a step higher
  BOW = 0.8, // how far from the head they stand
  STEP = 0.64; // and how far apart, as an angle
const ss = (a, b, x) => {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
/** Where ring k stands: a bow round the head, left to right, leaning away from whoever sits next to them. */
const bow = (k, lean) => {
  const a = Math.PI / 2 - lean - (k - 2) * STEP;
  return [Math.cos(a) * BOW, Math.sin(a) * BOW];
};

export function createStage(scene, { quality, ctx }) {
  const { audio, fx, ui, pan } = ctx,
    signs = createSigns(scene),
    friends = createFriends(scene, quality),
    seen = new Map(), // guest id: { born: when each ring came, full, shown }
    fires = L.pools.map((p, i) => ({ ...hearthOf(p), k: 1, spark: i, breath: 0 }));
  let T = 0,
    day = null;
  const viewOf = g => {
    let v = seen.get(g.id);
    if (!v) seen.set(g.id, (v = { born: [], full: null, shown: 0, last: 0 }));
    return v;
  };
  function rings(S, g, top, dt) {
    const v = viewOf(g),
      n = ringsOf(g);
    v.last = T;
    // a ring nobody saw arrive (a lesson, a day already under way) is simply there
    while (v.born.length < n) v.born.push(T - (v.shown > 0 ? 0 : 9));
    v.born.length = n;
    if (n >= FULL) v.full ??= T;
    else v.full = null;
    v.shown = Math.min(1, v.shown + dt * 4);
    const lean = 0.5 * Math.sign(Math.round((g.x - L.pools[g.pool].x) * 5)),
      y0 = top - 0.2 + 0.015 * Math.sin(T * 1.7 + g.id),
      water = WATER_Y[g.pool] + 0.1,
      join = v.full === null ? 0 : ss(RISE * 0.8, RISE * 0.8 + JOIN, T - v.full);
    if (join < 1)
      for (let k = 0; k < FULL; k++) {
        const [dx, dy] = bow(k, lean),
          x = g.x + dx * (1 - join),
          y = y0 + dy * (1 - join) + join * 0.5;
        if (k < n) {
          const t = Math.min(1, (T - v.born[k]) / RISE),
            up = ss(0, 1, t),
            pop = t < 1 ? 1 + 0.35 * Math.sin(up * Math.PI) : 1;
          signs.add(
            PUFF,
            g.x + dx * up * (1 - join),
            water + (y - water) * up,
            g.z,
            0.31 * (0.5 + 0.5 * up) * pop * (1 - 0.3 * join),
            Math.min(1, t * 5) * (1 - ss(0.6, 1, join)),
            0,
            g.id * 1.7 + k * 2.3,
          );
        } else if (k === n) signs.add(NEXT, x, y, g.z, 0.27, v.shown, (g.steam || 0) - n);
        else signs.add(SLOT, x, y, g.z, 0.17, v.shown);
      }
    if (join > 0) {
      const t = T - v.full - RISE * 0.8 - JOIN * 0.5,
        pop = t < 0 ? 0 : 1 + 0.55 * Math.exp(-t * 5) * Math.cos(t * 13) - Math.exp(-t * 14);
      signs.add(
        CRYSTAL,
        g.x,
        y0 + 0.66 + 0.03 * Math.sin(T * 2.2 + g.id),
        g.z,
        0.5 * pop * (1 + 0.05 * Math.sin(T * 4)),
        Math.min(1, join * 2),
        0,
        0.22 * Math.sin(T * 0.8 + g.id),
      );
    }
  }
  function burning(S, dt, night) {
    let any = false;
    fires.forEach((f, i) => {
      const warm = S.pools?.[i]?.warm ?? 1;
      f.k += (warm - f.k) * Math.min(1, dt * 4);
      if (warm <= 0) return;
      any = true;
      const flick = 1 + 0.06 * Math.sin(T * 9 + i * 2) + 0.05 * Math.sin(T * 14.3 + i),
        low = 0.3 + 0.7 * f.k;
      signs.add(GLOW, f.x, groundY(f.x, f.z) + 0.05, f.z + 0.1, (0.75 + 0.8 * f.k) * flick, low * (0.3 + 0.55 * night));
      if ((f.spark -= dt) <= 0) {
        f.spark = (0.35 + Math.random() * 0.5) / low / Math.max(1, quality);
        fx.burst('ember', f.x, 0.4, f.z);
      }
    });
    audio.loop('fire', any);
  }
  return {
    update(dt, S, { tod = 0, mode = 'title', heights } = {}) {
      T += dt;
      if (S !== day) {
        day = S;
        seen.clear();
      }
      const night = Math.min(1, Math.max(0, (tod - 0.6) / 0.3)),
        live = mode !== 'choose' && mode !== 'plan' && mode !== 'garden';
      if (live)
        for (const g of S.guests || []) {
          if (g.state === 'ready') rings(S, g, (heights?.get(g.id) ?? 1.2) - 0.32, dt);
          // somebody warm right through keeps a twinkle about them all the way to the photo
          else if (ringsOf(g) >= FULL && !['out', 'leave', 'gone'].includes(g.state) && Math.random() < dt * 0.9)
            fx.burst('sparkle', g.x, groundY(g.x, g.z) + 0.9, g.z, { count: 1, color: '#bfeaff' });
        }
      for (const [id, v] of seen) if (T - v.last > 2) seen.delete(id);
      burning(S, dt, night);
      for (const q of friends.lamps) {
        signs.add(
          HALO,
          q.x,
          groundY(q.x, q.z) + 0.3,
          q.z + 0.2,
          0.8,
          (0.12 + 0.75 * night) * (0.95 + 0.05 * Math.sin(T * 8.3 + q.x * 3)),
        );
        signs.add(GLOW, q.x, groundY(q.x, q.z) + 0.05, q.z, 0.95 + 0.05 * Math.sin(T * 7 + q.x), 0.12 + 0.75 * night);
      }
      friends.update(dt, S, night);
      signs.done();
    },
    handle(e) {
      const o = { pan: pan(e.x) };
      switch (e.type) {
        case 'ready': // the bath is done, and the best part begins: nothing that sounds like 'come and get me'
          audio.play('ring', { ...o, gain: 0.45, pitch: 0.84 });
          fx.burst('bubbles', e.x, 0.3, e.z);
          return true;
        case 'ring':
          audio.play('ring', { ...o, pitch: TUNE[e.n], gain: 0.6 + 0.08 * e.n });
          fx.burst('puff', e.x - 0.2, 0.5, e.z + 0.15, { size: 0.4 });
          fx.burst('puff', e.x + 0.2, 0.5, e.z + 0.15, { size: 0.4 });
          if (e.n < FULL) return true;
          setTimeout(() => audio.play('crystal', o), 650);
          fx.burst('sparkle', e.x, 1.2, e.z, { count: 10, color: '#cfefff' });
          friends.cheer(e);
          return true;
        case 'out': {
          const g = day?.guests?.find(q => q.id === e.g),
            n = ringsOf(g);
          if (n)
            ui.float(
              e.x,
              1, // over the words beside whoever is at the edge
              e.z + 1.2,
              n >= FULL ? 'All five rings!' : `${n} ring${n > 1 ? 's' : ''}`,
              '',
              1.7,
              '',
              2,
            );
          for (let k = 0; k < n; k++) fx.burst('puff', e.x + (k - (n - 1) / 2) * 0.22, 1, e.z, { size: 0.3 });
          return false;
        }
        case 'photo':
          friends.cheer(e);
          return false;
        case 'stoke': {
          const f = fires[e.i];
          for (let k = 0; k < 5; k++) fx.burst('ember', f.x, 0.35 + k * 0.08, f.z);
          fx.burst('wave', L.pools[e.i].x, WATER_Y[e.i], L.pools[e.i].z, {
            r: 1.5,
            color: '#ffc98a',
            life: 1.3,
            a: 0.5,
          });
          for (const dx of [-0.6, 0, 0.6]) fx.burst('puff', L.pools[e.i].x + dx, 0.4, L.pools[e.i].z, { size: 0.6 });
          return false;
        }
      }
      return false;
    },
    dispose() {
      audio.loop('fire', false);
      signs.dispose();
      friends.dispose();
    },
  };
}
