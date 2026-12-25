// The rugs and whoever sleeps on them: which rug could use the ribbon in somebody's paws, what a wrong star answers, and the light over a sleeping pair.
import { MOON, PLATE, REACH, ZED, GLOW } from './stage-glow.js';
import { dyeOf } from './stage-silk.js';
const CREAM = [1, 0.93, 0.8],
  MOONC = [1, 0.88, 0.55],
  AMBER = [0.95, 0.55, 0.12],
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  smooth = t => t * t * (3 - 2 * t),
  MOST = 2; // rugs that light up for one ribbon
/** How far q is from the line a-b. */
const aside = (a, b, q) => {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    t = clamp(((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1));
  return Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z);
};
export const freshRug = () => ({
  lies: [0, 0, 0], // the colors that already lie over it
  ready: 0,
  sleep: 0,
  want: 0,
  half: 0, // the half that is asked for: 1 the left, -1 the right
  warm: 0,
  wait: 0,
  goal: 0,
  say: 0,
  doze: 9, // seconds since they dropped off
  mx: 1.02, // where the moon hangs, from the middle of the rug, and where it is going
  mz: -0.45,
  gx: 1.02,
  gz: -0.45,
});
// places for the moon, the usual one first
const SIDES = [
  [1.02, -0.45],
  [-1.02, -0.45],
  [1.2, 0.15],
  [-1.2, 0.15],
  [1.4, 0.75],
  [-1.4, 0.75],
  [1.15, 1.5],
  [-1.15, 1.5],
];
export function createRugs(S, set, glow, stars, silk, paper, veil) {
  const rugs = S.rugs.map(freshRug),
    held = S.players.map(() => ({ r: -1, sky: null })),
    aims = S.ribbons.map(() => []); // for each ribbon: the rugs it might go over
  // Chosen when an end is taken and when the sky changes, not all the time, so the light does not jump about under a walking player.
  function choose(p) {
    const h = held[p.i],
      r = p.end ? p.end.r : -1;
    if (h.r === r && h.sky === S.sky) return;
    h.r = r;
    h.sky = S.sky;
    if (r < 0) return;
    const c = S.ribbons[r].color,
      far = q => Math.hypot(q.x - p.x, q.z - p.z) - (rugs[q.id].lies[dyeOf(q.c1 === c ? q.c2 : q.c1)] ? 20 : 0);
    aims[r] = S.rugs
      .filter(q => q.here && !q.asleep && (q.c1 === c || q.c2 === c))
      .sort((a, b) => far(a) - far(b))
      .slice(0, MOST)
      .map(q => q.id);
  }
  /** The sky has changed: each moon goes to the side of its rug with the most room, off the ribbons and the stars. */
  function settle() {
    S.rugs.forEach((q, k) => {
      if (!q.asleep) return;
      let best = -1;
      for (const [x, z] of SIDES) {
        // the moon hangs as high as the ribbons do, so on screen they are as far apart as they are on the lawn
        const at = { x: q.x + x, z: q.z + z };
        let room = 0.6;
        for (const r of S.ribbons)
          r.set?.path.forEach((b, i, l) => i && (room = Math.min(room, aside(l[i - 1], b, at))));
        for (const o of paper.list()) if (!o.bud) room = Math.min(room, Math.hypot(o.x - at.x, o.z - at.z) - 0.2);
        for (const o of S.posts) room = Math.min(room, Math.hypot(o.x - at.x, o.z - 0.5 - at.z));
        for (const o of S.stands) room = Math.min(room, Math.hypot(o.x - at.x, o.z - at.z) - 0.2);
        S.rugs.forEach((o, i) => {
          if (i === k) return;
          room = Math.min(room, Math.hypot(o.x - at.x, o.z - at.z + 0.83) - 1.1); // where it seems to hang over the lawn
          if (o.asleep && i < k)
            room = Math.min(room, Math.hypot(o.x + rugs[i].gx - at.x, o.z + rugs[i].gz - at.z) - 0.4);
        });
        if (room > best + 0.04) {
          best = room;
          rugs[k].gx = x;
          rugs[k].gz = z;
        }
      }
    });
  }
  function draw(dt, playing, fin, T) {
    const ease = Math.min(1, dt * 5);
    for (const v of rugs) v.goal = 0;
    if (playing)
      for (const p of S.players) {
        choose(p);
        if (!p.end) continue;
        const c = S.ribbons[p.end.r].color;
        for (const k of aims[p.end.r]) {
          const q = S.rugs[k],
            left = q.c1 === c;
          rugs[k].half = left ? 1 : -1;
          // one more color would do it: only then the ring and the dream, so that few signs show and all of them matter
          rugs[k].goal = rugs[k].lies[dyeOf(left ? q.c2 : q.c1)] ? 2 : 1;
        }
      }
    S.rugs.forEach((q, k) => {
      const v = rugs[k],
        a = dyeOf(q.c1),
        b = dyeOf(q.c2),
        beat = 0.5 + 0.5 * Math.sin(T * 3.4),
        coach = playing && S.point === k && !q.asleep;
      if (v.wait > 0) v.wait -= dt;
      const sleep = q.asleep && v.wait <= 0,
        miss = playing && q.miss && q.missT > 0 && q.missT < 2.9 && !q.asleep;
      v.sleep = clamp(v.sleep + (sleep && q.here ? dt * 1.3 : -dt * 2.5));
      v.doze = v.sleep > 0 ? v.doze + dt : 0;
      const last = playing && S.nearly?.rug === k; // one lifted end away from sleep
      if (last) glow.floor(GLOW, q.x, q.z, 1.9, MOONC, 0.4 + 0.3 * beat);
      if (miss) v.half = q.miss === q.c1 ? 1 : -1;
      v.want += ((miss || v.goal ? 1 : coach ? 0.8 : 0) - v.want) * ease;
      v.ready += ((v.goal > 1 || (playing && q.warm) || coach ? 1 : 0) - v.ready) * ease;
      v.warm += ((playing && q.warm ? 1 : 0) - v.warm) * ease;
      v.say += ((miss || v.ready > 0.5 ? 1 : 0) - v.say) * ease;
      const s = smooth(v.sleep);
      set.rug(
        k,
        q,
        a,
        b,
        (S.waiting ? 0.05 : 0.15) + v.warm * 0.25 + s * 0.12 + fin * 0.06 + (last ? 0.3 + 0.45 * beat : 0),
        s,
        s > 0.01 ? 2 + s : coach && !miss && !v.goal ? 0 : v.half * v.want * (0.35 + 0.65 * beat),
      );
      set.lift(k, q, s * (0.62 + 0.15 * fin + 1.1 * Math.exp(-(((v.doze - 1.1) / 0.7) ** 2))));
      silk.quiet(k, q, q.here ? 0.42 + 0.33 * s : 0);
      if (v.ready > 0.02 && s < 0.02)
        // as high as the ribbons hang, so a star that looks inside is inside
        glow.flat(REACH, q.x, 1.12, q.z, q.reach / 0.95, CREAM, v.ready * (0.5 + 0.3 * v.warm + 0.14 * beat), T * 0.12);
      if (s > 0.01) {
        const bob = Math.sin(T * 1.1 + k) * 0.035,
          go = Math.min(1, dt * 3);
        v.mx += (v.gx - v.mx) * (v.sleep < 0.1 ? 1 : go);
        v.mz += (v.gz - v.mz) * (v.sleep < 0.1 ? 1 : go);
        const mx = q.x + v.mx,
          mz = q.z + v.mz;
        glow.face(MOON, mx, 0.95 + bob, mz, 0.42 * s, MOONC, s * veil(mx, 0.95, mz, 0.25), 0.4);
        // a few breaths, then only the moon says so
        const zed = s * Math.min(1, Math.max(0, 7 - v.doze));
        for (let i = 0; zed > 0 && i < 2; i++) {
          const t = (T * 0.3 + i * 0.5 + k * 0.3) % 1;
          glow.face(
            ZED,
            mx + 0.34 + t * 0.26,
            1.15 + t * 0.75,
            mz,
            0.1 + t * 0.08,
            CREAM,
            zed * Math.sin(t * Math.PI) * 0.95,
            0.4,
            0,
            -0.15,
          );
        }
      } else if (q.here && v.say > 0.05) {
        // what they dream of: a star in just these two colors, and the half that is still to come blinks
        const x = q.x + (miss ? 0.62 : 0), // beside the star that is not theirs
          y = 1.66 + Math.sin(T * 1.4 + k) * 0.035,
          n = v.say * (1 + 0.1 * v.warm * beat);
        glow.face(PLATE, x, y, q.z - 0.25, 0.47 * n, CREAM, 0.95, 0.02);
        glow.face(PLATE, x - 0.14, y - 0.44, q.z - 0.2, 0.09 * n, CREAM, 0.95, 0.02);
        if (v.warm > 0.4) glow.face(MOON, x, y, q.z - 0.2, 0.3 * n, AMBER, 1, 0.4);
        else
          stars.put(x, y, q.z - 0.27, 0.38 * n, a, b, 1, 0.9, 0, 0, 1, miss || v.goal > 1 ? (v.half > 0 ? 3 : 4) : 0);
      }
    });
    set.done();
  }
  return { list: rugs, draw, settle };
}
