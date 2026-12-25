// What Ribbon Night sounds and feels like: every post is a note, every star a chord, and a finished ribbon plays its own tune.
import { HEX } from './stage-silk.js';
import { len } from './lines.js';
import { POSTS } from './night.js';
// the scale of the music that is already playing, so nothing can ever sound wrong
const SCALE = [-12, -10, -7, -5, -3, 0, 2, 5, 7, 9, 12],
  up = n => 2 ** (n / 12),
  order = POSTS.map((q, i) => [q.x, i]).sort((a, b) => a[0] - b[0]),
  NOTE = [];
order.forEach(([, i], k) => (NOTE[i] = SCALE[Math.round((k / (POSTS.length - 1)) * (SCALE.length - 1))]));
const CHORD = { goldred: [-7, -3, 0], bluegold: [-10, -7, -3], bluered: [-5, 0, 2] };
/** The last look: when the first ribbon lights up again, how long until the next, and how fast each one runs. */
export const FIN = { from: 0.9, step: 0.34, speed: 26 };
export const SPEED = 9; // metres a second, for the light that runs along a new ribbon
/** How far along a path the point q is. */
export function along(path, q) {
  let s = 0,
    best = 9,
    at = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i],
      l = len(a, b) || 1e-6,
      t = Math.min(1, Math.max(0, ((q.x - a.x) * (b.x - a.x) + (q.z - a.z) * (b.z - a.z)) / (l * l))),
      d = Math.hypot(a.x + (b.x - a.x) * t - q.x, a.z + (b.z - a.z) * t - q.z);
    if (d < best) {
      best = d;
      at = s + l * t;
    }
    s += l;
  }
  return at;
}
export function createCues({ audio, ui, fx, hap, pan }) {
  let later = [],
    stars = [];
  const wait = (t, f) => (t > 0 ? later.push({ t, f }) : f()),
    note = (post, x, gain = 1, o = 0) => audio.play('do_wake', { pitch: up(NOTE[post] + o), pan: pan(x), gain }),
    both = (a, b, ms) => {
      hap(0, a, b, ms);
      hap(1, a, b, ms);
    },
    chord = (e, gain = 1) => {
      const c = CHORD[[e.c1, e.c2].sort().join('')] || CHORD.goldred;
      ['countdown', 'do_wake', 'score'].forEach((n, i) =>
        audio.play(n, { pitch: up(c[i] + (i === 2 ? 0 : 12)), pan: pan(e.x), gain: gain * [0.8, 1, 0.7][i] }),
      );
    };
  const ON = {
    take(e) {
      audio.play('pickup', { pan: pan(e.x) });
      audio.play('do_weave', { pan: pan(e.x), gain: 1.2 });
      fx.burst('sparkle', e.x, 0.8, e.z, { count: 7, color: HEX[e.color] });
      hap(e.p, 0.08, 0.35, 70);
    },
    // the pluck of a taut band against wood
    catch(e) {
      note(e.post, e.x, 1.3);
      audio.play('thunk', { pan: pan(e.x), gain: 0.3, pitch: 1.4 });
      fx.burst('sparkle', e.x, 1.2, e.z, { count: 5, color: HEX[e.color] });
      hap(e.p, 0.3, 0.45, 60);
    },
    free(e) {
      note(e.post, e.x, 0.5, -5);
      hap(e.p, 0, 0.2, 40);
    },
    tied(e) {
      note(e.post, e.x, 1.4);
      audio.play('place', { pan: pan(e.x), gain: 0.7 });
      fx.burst('sparkle', e.x, 1.3, e.z, { count: 8, color: HEX[e.color] });
      hap(e.p, 0.4, 0.5, 110);
    },
    lift(e) {
      note(e.post, e.x, 0.7, -5);
      audio.play('do_weave', { pan: pan(e.x) });
      hap(e.p, 0.05, 0.3, 70);
    },
    back(e) {
      audio.play('place', { pan: pan(e.x), gain: 0.6 });
      hap(e.p, 0.1, 0.2, 50);
    },
    laid: () => {},
    // stars wait for the light to reach them
    star: e => stars.push(e),
    lantern: () => {},
    lanternOut: () => {},
    starOut: () => {},
    finished(e, S) {
      const r = S.ribbons[e.r],
        list = stars;
      stars = [];
      S.posts.forEach((q, id) => {
        const s = along(r.path, q);
        if (r.path.some((_, i) => i && near(r.path[i - 1], r.path[i], q))) wait(s / SPEED, () => note(id, q.x, 1.1));
      });
      for (const q of list) {
        if (r.path.length < 2) break;
        wait(along(r.path, q) / SPEED, () => {
          chord(q);
          fx.burst('sparkle', q.x, 1.4, q.z, { count: 7, color: HEX[q.c1] });
          fx.burst('sparkle', q.x, 1.4, q.z, { count: 7, color: HEX[q.c2] });
          both(0.12, 0.45, 90);
        });
      }
    },
    asleep(e, S) {
      if (!S.rugs[e.rug].here) return;
      wait(0.9, () => {
        audio.play('ready', { pitch: up(-12), gain: 0.8, pan: pan(e.x) });
        audio.play('pet', { gain: 0.6, pan: pan(e.x) });
        fx.burst('hearts', e.x, 0.9, e.z, { count: 4 });
        both(0.18, 0.12, 320);
      });
    },
    stir(e) {
      audio.play('ui_back', { gain: 0.5, pitch: 0.8, pan: pan(e.x) });
    },
    // two heads turned
    close(e) {
      wait(1.2, () => audio.play('ui_move', { gain: 0.4, pitch: 1.5, pan: pan(e.x) }));
    },
    // two heads shaken
    miss(e) {
      wait(1.2, () => audio.play('ui_back', { gain: 0.35, pitch: 1.25, pan: pan(e.x) }));
    },
    spool(e, S) {
      if (S.waiting) return;
      audio.play('ui_move', { gain: 0.8, pitch: 0.75, pan: pan(e.x) });
      fx.burst('sparkle', e.x, 0.8, e.z, { count: 6, color: HEX[e.color] });
    },
    pairComes(e) {
      audio.play('arrive', { gain: 0.6, pan: pan(e.x) });
    },
    petted(e) {
      audio.play('pet', { pan: pan(e.x) });
      fx.burst('hearts', e.x, 1, e.z, { count: 5 });
      hap(e.p, 0.05, 0.25, 160);
    },
    limit(e) {
      audio.play('do_weave', { pitch: 0.6, gain: 0.8, pan: pan(e.x) });
      hap(e.p, 0.25, 0.1, 120);
    },
    rung(e) {
      for (let i = 0; i < 3; i++) wait(i * 0.42, () => audio.play('bell', { gain: 1 - i * 0.25, pan: pan(e.x) }));
      fx.burst('wave', e.x, 0.2, e.z, { r: 3, color: '#ffd45e', life: 1.4 });
      both(0.5, 0.4, 260);
    },
    knack(e) {
      ui.float(e.x, 1.9, e.z, e.say, '', 1.7, 'gift', 1);
      audio.play('star', { gain: 0.35 });
    },
    less(e) {
      ui.float(e.x, 1.6, e.z, '\u2212' + e.pts, '', 1.4);
      audio.play('droop', { gain: 0.35, pan: pan(e.x) });
    },
  };
  let stretch = 0;
  return {
    handle(e, S) {
      if (e.type === 'closing') return ((stars = []), false);
      const f = ON[e.type];
      if (!f) return false;
      f(e, S);
      return true;
    },
    /** For the pull of a ribbon that is nearly out: a soft tremble, quicker and quicker. */
    update(dt, S, play) {
      for (let i = later.length - 1; i >= 0; i--) {
        if ((later[i].t -= dt) > 0) continue;
        const [q] = later.splice(i, 1);
        q.f();
      }
      if (!play || (stretch -= dt) > 0) return;
      stretch = 0.13;
      for (const p of S.players) if (p.end && p.taut > 0.35 && p.speed > 0.4) hap(p.i, 0, 0.1 + 0.22 * p.taut, 45);
    },
    /** One ribbon after another plays its tune while everybody looks at what they made. */
    finale(S) {
      let t = FIN.from;
      for (const r of S.ribbons.filter(q => q.set).sort((a, b) => a.seq - b.seq)) {
        const ids = S.posts.map((q, id) => ({ id, q, s: along(r.set.path, q) })).filter(o => o.q.lit);
        for (const { id, q, s } of ids)
          if (r.set.path.some((_, i) => i && near(r.set.path[i - 1], r.set.path[i], q)))
            wait(t + s / FIN.speed, () => note(id, q.x, 0.75));
        t += FIN.step;
      }
      wait(t + 0.6, () => S.sky.stars.slice(0, 1).forEach(q => chord(q, 1.2)));
    },
    clear() {
      later = [];
      stars = [];
    },
  };
}
export function near(a, b, q, room = 0.3) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    t = Math.min(1, Math.max(0, ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z) <= room;
}
