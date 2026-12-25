// The two spool stands and the bell by the steps.
import { GLOW, RING } from './stage-glow.js';
import { RGB, dyeOf } from './stage-silk.js';
export const SPOOL = 0.6; // how high the spools hang
const MOONC = [1, 0.88, 0.55],
  clamp = v => Math.min(1, Math.max(0, v));
export function createStands({ set, silk, glow, spools }) {
  let ding = 0;
  /** Before the first ribbon: a loose end of silk waves at whoever looks for something to do. */
  function wave(q, c, T) {
    let s = 0,
      px = q.x + 0.1,
      py = SPOOL + 0.38,
      pz = q.z;
    for (let i = 1; i < 6; i++) {
      const t = i / 5,
        x = q.x + 0.1 + t * 1.15,
        y = SPOOL + 0.38 + Math.sin(t * 2.4) * 0.5 + Math.sin(T * 3.2 - t * 5) * 0.17 * t,
        z = q.z + Math.sin(T * 2.3 - t * 4) * 0.12 * t;
      s = silk.stretch(px, py, pz, x, y, z, s, c, 1.1, -99, 0, i, 1.1, 0);
      px = x;
      py = y;
      pz = z;
    }
  }
  function drawStands(S, ribbons, playing, T) {
    for (const q of S.stands) {
      let shelf = 0; // how many of the queue are up on the stand already
      const r = S.ribbons[q.ribbon];
      if (r) {
        const c = dyeOf(r.color),
          ends = r.ends.filter(E => E.at === 'stand').length,
          v = ribbons[r.id],
          hot = ends ? 1 : 0,
          beat = 0.5 + 0.5 * Math.sin(T * 3);
        v.turn = -r.length * 1.6;
        spools.put(
          q.x,
          SPOOL + 0.14 * hot,
          q.z - 0.06 - 0.12 * hot,
          hot ? 0.5 : 0.36,
          c,
          0.95 + 0.25 * beat * hot,
          1 - clamp(r.length / r.max) * 0.75,
          v.turn,
        );
        if (hot && playing) {
          const k = S.waiting ? 1 : r.state === 'loose' ? 0.85 : 0.6;
          glow.floor(RING, q.x, q.z, 0.78 + 0.1 * beat, RGB[c], k * (0.75 + 0.25 * beat), 0, 0.045);
          glow.floor(GLOW, q.x, q.z, 1.7, RGB[c], k * 0.55);
        }
        glow.face(GLOW, q.x, SPOOL, q.z, hot ? 1.25 : 0.95, RGB[c], 0.22 + 0.2 * beat * hot, 0, 0.6);
        if (S.waiting && r.state === 'ready') wave(q, c, T);
      } else if (q.queue.length && playing) {
        // the next one is still asleep
        const c = dyeOf(S.ribbons[q.queue[0]].color),
          breath = 0.5 + 0.5 * Math.sin(T * 1.2);
        spools.put(q.x, SPOOL, q.z - 0.06, 0.34, c, 0.3 + 0.1 * breath, 1, 0);
        glow.face(GLOW, q.x, SPOOL, q.z, 0.8, RGB[c], 0.1 + 0.08 * breath, 0, 0.4);
        shelf = 1;
      }
      // the next ones wait on the shelf in front
      for (let i = 0; i < Math.min(3, q.queue.length - shelf); i++) {
        const c = dyeOf(S.ribbons[q.queue[i + shelf]].color);
        spools.put(q.x + (i - 1) * 0.31, 0.23, q.z + 0.33, 0.135, c, 0.72, 1, 0.6 + i);
      }
    }
  }
  function drawBell(S, dt, playing, T) {
    const q = S.bell;
    ding = Math.max(0, ding - dt * 0.4);
    set.ding.rotation.z = Math.sin(T * 9) * 0.55 * ding * ding + Math.sin(T * 1.1) * 0.03;
    if (!q.open || !playing) return;
    const beat = 0.5 + 0.5 * Math.sin(T * 3.4);
    glow.floor(RING, q.x, q.z, 0.72 + 0.08 * beat, MOONC, 0.9, 0, 0.05);
    glow.face(GLOW, q.x, 0.95, q.z, 0.95, MOONC, 0.35 + 0.25 * beat, 0, 0.8);
  }
  return {
    ring: (v = 1) => (ding = v),
    draw(S, ribbons, dt, playing, T) {
      drawStands(S, ribbons, playing, T);
      drawBell(S, dt, playing, T);
    },
  };
}
