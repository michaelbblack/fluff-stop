// The look of the snow day: a lawn of snow with the day's trails in it, balls, snow friends, clouds and lantern-lit paths.
import { ballOf, growing, strip } from './balls.js';
import { snowAt, snowSeen } from './snow.js';
import { createCloud } from './stage-cloud.js';
import { createFigures } from './stage-friends.js';
import { POOL, addStyle, createMarks, lead, signs } from './stage-marks.js';
import { createRoads } from './stage-road.js';
import { createSnow } from './stage-snow.js';
import { react } from './stage-sound.js';
import { stuff } from './stage-stuff.js';

const PAWS = ['#ff8f6b', '#4fc3ff'],
  LIVE = { play: 1, intro: 1, pause: 1, demo: 1, learn: 1, report: 1, book: 1 };

export function createStage(scene, { quality, ctx }) {
  addStyle();
  const { audio, ui, fx, hap, pan } = ctx,
    mat = stuff(),
    snow = createSnow(scene, quality, PAWS),
    cloud = createCloud(scene, quality),
    marks = createMarks(scene, quality),
    figs = createFigures(scene, quality, mat),
    // each pair of posts that lights up is one more note, until the whole path sings
    roads = createRoads(scene, mat, (o, k) => {
      audio.play('hung', { pan: pan(o.x), gain: 0.35, pitch: 0.8 * 2 ** ((k * 2) / 12) });
      fx.burst('sparkle', o.x, 0.6, o.z, { count: 4, color: '#ffc46b' });
    }),
    look = document.body.classList;
  look.add('sd-day');
  let day = null,
    soon = [], // [seconds left, what then]
    crunch = [0, 0],
    walked = new Map(),
    dusk = 0, // seconds since the day ended
    T = 0,
    bag = {}, // visitors not announced yet
    side = 0; // who stands on the right in the last picture
  const later = (t, f) => soon.push([t, f]);
  function begin(S) {
    day = S;
    soon = [];
    bag = {};
    crunch = [0, 0];
    dusk = 0;
    walked = new Map();
    for (const q of [figs, roads, cloud]) q.clear();
    snow.reset(S);
    snowSeen(S);
  }
  /** Feet press the snow down for as long as somebody stands there, and leave paw prints. */
  function tread(S, live, al) {
    S.players.forEach((p, i) => {
      const x = p._x === undefined ? p.x : p._x + (p.x - p._x) * al,
        z = p._z === undefined ? p.z : p._z + (p.z - p._z) * al;
      snow.uni.uPl.value[i].set(x, z, live ? (p.buff > 0 ? 1.14 : 1) : 0, p.y > 0.05 ? 0 : 1);
    });
    for (const list of [S.players, S.guests])
      for (const g of list) {
        let w = walked.get(g);
        if (!w) walked.set(g, (w = { x: g.x, z: g.z, foot: 1 }));
        const d = Math.hypot(g.x - w.x, g.z - w.z);
        if (d < 0.3) continue;
        const h = Math.atan2(g.x - w.x, g.z - w.z);
        w.x = g.x;
        w.z = g.z;
        w.foot = -w.foot;
        if (d > 1 || g.y > 0.1) continue;
        const x = g.x + Math.cos(h) * 0.095 * w.foot,
          z = g.z - Math.sin(h) * 0.095 * w.foot;
        if (snowAt(S, x, z) < 0.5) continue;
        // a pad and the toes in front of it
        snow.print(x, z, 0.105);
        snow.print(x + Math.sin(h) * 0.085, z + Math.cos(h) * 0.085, 0.07, 0.9);
      }
    if (walked.size > 40) walked.clear();
  }
  /** The day is done: the two of them hop round to the front and wave from the last picture. */
  function gather(S, dt) {
    S.players.forEach((p, i) => {
      const to = S.cat ? 1.6 : 0.62,
        x = i === side ? to : -to,
        z = S.cat ? 4.1 : 3.55,
        dx = x - p.x,
        dz = z - p.z,
        d = Math.hypot(dx, dz),
        step = Math.min(d, dt * 6.5);
      p.work = null;
      p.lines = [];
      p.y = 0;
      if (d < 0.03) {
        p.speed = 0;
        p.pose = Math.sin(S.time + dusk * 1.6 + i * 2) > -0.2 ? 'cheer' : 'wave';
        p.heading += (0 - p.heading) * Math.min(1, dt * 9);
        return;
      }
      p.pose = undefined;
      // round the outside of the ring, whichever way is shorter
      let hx = dx,
        hz = dz;
      if (p.z < 2.6 && Math.abs(p.x) < 5.4) {
        const s = Math.sign(p.x || x);
        if (Math.abs(p.x) < 4.7 && p.z < 1) {
          hx = s;
          hz = p.z < -2.9 ? 0 : -1.2; // behind the ring: out to the side first
        } else {
          hx = p.z < 0.6 ? s * 0.15 : -s;
          hz = 1;
        }
      }
      const h = Math.hypot(hx, hz) || 1;
      p.x += (hx / h) * step;
      p.z += (hz / h) * step;
      p.heading = Math.atan2(hx, hz);
      p.speed = 4.4;
    });
  }
  /** Whoever is in the water looks out from between the friends at the front, not from behind them. */
  function bathers(S, dt) {
    const list = S.guests.filter(g => g.sink > 0.5).sort((a, b) => a.x - b.x || a.id - b.id),
      k = 1 - Math.exp(-dt * 2.5);
    list.forEach((g, i) => {
      g.x += ((list.length > 1 ? (i / (list.length - 1) - 0.5) * 3.3 : -0.75) - g.x) * k;
      g.z += (-0.38 - g.z) * k;
      g.heading += Math.atan2(Math.sin(-g.heading), Math.cos(-g.heading)) * k;
      g.speed = 0;
      g.pose = 'soak';
    });
  }
  /** A ball at work: snow creaks, crumbs fly, and the paws feel its weight. */
  function rolling(S, dt) {
    for (const p of S.players) {
      const b = ballOf(S, p);
      if (!b || b.by[0] !== p.i || b.moved < 0.3) continue;
      crunch[p.i] += b.moved * dt;
      if (crunch[p.i] < 0.34) continue;
      crunch[p.i] = 0;
      const r = strip(b.m),
        fx0 = b.x + Math.sin(b.heading) * r,
        fz0 = b.z + Math.cos(b.heading) * r,
        soft = growing(b) && snowAt(S, fx0, fz0) > 0.4,
        big = b.r / 0.65;
      audio.play(soft ? 'do_towel' : 'do_mop', { pan: pan(b.x), gain: soft ? 0.34 : 0.14, pitch: 1.25 - big * 0.6 });
      if (soft) fx.burst('dash', fx0, 0.1, fz0, { color: '#ffffff', heading: b.heading });
      for (const i of b.by) hap(i, 0.05 + 0.14 * big, soft ? 0.1 : 0.03, 45);
    }
  }
  return {
    update(dt, S, { tod = 0, mode = 'title', al = 1 } = {}) {
      if (S?.kind !== 'snowday') return;
      if (S !== day) begin(S);
      T += dt;
      look.toggle('sd-end', mode === 'outro');
      if (S.over && (mode === 'outro' || mode === 'results')) {
        if (!dusk) side = S.players[0].x > S.players[1].x ? 0 : 1;
        dusk += dt;
        gather(S, dt);
        bathers(S, dt);
        for (const p of S.players) marks.add(POOL, p.x, 0.09, p.z + 0.15, 1.5, Math.min(0.8, dusk * 0.4));
      }
      const live = !!LIVE[mode],
        moving = mode === 'play' || mode === 'title' || mode === 'demo',
        k = moving ? al : 1,
        end = mode === 'outro' || mode === 'results',
        night = Math.min(1, Math.max(0, (tod - 0.62) / 0.3));
      for (let i = soon.length - 1; i >= 0; i--)
        if ((soon[i][0] -= dt) <= 0) {
          const f = soon[i][1];
          soon.splice(i, 1);
          f();
        }
      snow.update(dt, S);
      snowSeen(S);
      cloud.update(dt, S.cloud);
      tread(S, live, k);
      if (moving && mode !== 'title') rolling(S, dt);
      figs.update(dt, S, marks, { al: k, night, end, signs: !end });
      roads.update(dt, S, marks, night, end);
      if (live && !S.over) for (const p of S.players) if (ctx.human(p.i)) lead(marks, S, ballOf(S, p), T);
      marks.done();
      if (!live || S.over || mode === 'intro') return; // the greeting has the screen first
      let held = -1,
        aim = -1;
      for (const p of S.players) {
        const b = ctx.human(p.i) && ballOf(S, p);
        if (!b) continue;
        if (growing(b)) aim = b.goal;
        else held = b.size;
      }
      signs(ui, S, held, aim, ctx.human, dt);
    },
    handle: (e, S) => S.kind === 'snowday' && react(e, S, ctx, { figs, roads, later, bag }),
    dispose() {
      for (const q of [snow, cloud, marks, figs, roads]) q.dispose();
      mat.dispose();
      look.remove('sd-day', 'sd-end');
      day = null;
      soon = [];
      walked.clear();
    },
  };
}
