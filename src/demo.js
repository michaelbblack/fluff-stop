// "How to play": a scripted visit performed by the real game rules, then a real day at high speed.
// Everything is driven by step(), so what the demo shows is exactly what the buttons do.
import { LEVEL as L } from './level.js';
import { createSim, pose, step, findPath, clearLine, DT } from './sim.js';
import { createBot } from './bot.js';
import DAY from './demo-day.json' with { type: 'json' };

// {a} {x} {b} {y} become button pictures. cam: what to frame (d = distance). hud: which parts of the display to reveal.
export const BEATS = [
  {
    t: 'Send guests home happy',
    p: 'You two run the spa. Every guest who gets their photo taken scores points.',
    hud: '',
  },
  {
    t: 'Invite a guest',
    p: 'The bubble shows what they want next. Stand close and press {a}. They follow you.',
    hud: '',
  },
  {
    t: 'Make their bath',
    p: 'Pick the herb in the bubble {a}, hold {a} to crush it in the bowl, then pour it in a pool {a}.',
    hud: '',
  },
  { t: 'Into the pool', p: 'Walk your guest to that pool and press {a}. The scent has to match.', hud: '' },
  {
    t: 'Make a crown while they soak',
    p: 'Their card lists everything they want. Pick that flower {a}, then hold {a} at the bench to weave it.',
    hud: 'cards',
  },
  {
    t: 'Sparkle means ready',
    p: 'Press {a} at the pool to bring them out. They are happy to wait if you are busy.',
    hud: 'cards',
  },
  {
    t: 'Towel dry',
    p: 'Sit them on a mat {a}. Take a towel from the line {a}, then hold {a} to dry them.',
    hud: 'cards',
  },
  { t: 'Crown on', p: 'Bring the crown over and press {a}. Now they are ready for their photo.', hud: 'cards' },
  {
    t: 'Photo time!',
    p: 'Lead them under the arch {a}. All four places are full now, so press {a} at the camera. This is how you score.',
    hud: 'score', // no cards: they would cover the four faces
  },
  {
    t: 'Now keep it going',
    p: 'One day is 4 minutes. Split the jobs. Here in Willow Springs, save the camera for four: a full picture pays far more.',
    hud: 'cards score clock',
  },
  {
    t: 'Four stars is a win',
    p: 'Every garden has a plan of its own. You see it before the day begins.',
    hud: 'end',
    end: true,
  },
];
const FRIENDS = [
  ['duck', 0, 'Waffles', null, null],
  ['sheep', 0, 'Nimbus', null, null],
  ['panda', 0, 'Maple', null, null],
];
const SPEED = 20,
  FROM = 52; // the fast day: how fast, and where in the day it starts

export function createDemo() {
  const D = {
    S: null,
    beat: 0,
    beatT: 0,
    done: false,
    focus: { x: -5, z: 1, d: 13 },
    fast: false,
    dayScore: 0,
    press: [0, 0],
    cue: [null, null],
  };
  const io = [0, 1].map(() => ({ mx: 0, mz: 0, a: false, x: false, b: false, y: false })),
    paths = [null, null];
  let bots = null;
  const P = i => D.S.players[i];
  /* ---- little acting vocabulary ---- */
  function* wait(s) {
    for (let t = 0; t < s; t += DT) yield;
  }
  function* until(f, max = 20) {
    for (let t = 0; t < max && !f(); t += DT) yield;
  }
  function* walk(i, x, z, r = 0.16, gait = 0.92) {
    let re = 0;
    paths[i] = null;
    for (let n = 0; n < 60 * 14; n++) {
      const p = P(i),
        d = Math.hypot(x - p.x, z - p.z);
      if (d < r) return;
      if (!paths[i] || (re -= DT) < 0) {
        paths[i] = findPath(p.x, p.z, x, z, true, 9);
        re = 0.5;
      }
      const w = paths[i];
      while (w.length > 1 && (Math.hypot(w[0].x - p.x, w[0].z - p.z) < 0.3 || clearLine(p.x, p.z, w[1].x, w[1].z)))
        w.shift();
      const q = d < 1 && clearLine(p.x, p.z, x, z) ? { x, z } : w[0] || { x, z },
        dx = q.x - p.x,
        dz = q.z - p.z,
        l = Math.hypot(dx, dz) || 1,
        k = Math.min(gait, d < 0.7 ? 0.35 + d * 0.8 : 1);
      io[i].mx = (dx / l) * k;
      io[i].mz = (dz / l) * k;
      yield;
    }
  }
  function* face(i, o) {
    for (let n = 0; n < 40; n++) {
      const p = P(i),
        h = Math.atan2(o.x - p.x, o.z - p.z);
      let d = Math.abs((h - p.heading) % (Math.PI * 2));
      if (d > Math.PI) d = Math.PI * 2 - d;
      if (d < 0.3) return;
      io[i].mx = Math.sin(h) * 0.22;
      io[i].mz = Math.cos(h) * 0.22;
      yield;
    }
  }
  // stop, let the viewer see the button, press it
  function* press(i, b, act, hold = 0.75) {
    const tg = () => (b === 'x' ? P(i).xtarget : P(i).target)?.act;
    yield* until(() => tg() === act, 3);
    if (tg() !== act) D.lost = `${D.beat}: ${act} but had ${tg()}`;
    D.cue[i] = b;
    yield* wait(hold);
    D.press[i] = 0.3;
    yield* wait(0.16);
    io[i][b] = true;
    yield;
    D.cue[i] = null;
    yield* wait(0.12);
  }
  function* act(i, x, z, o, b, name, hold) {
    yield* walk(i, x, z);
    yield* face(i, o);
    yield* press(i, b, name, hold);
  }
  function* par(...gs) {
    const live = new Set(gs);
    while (live.size) {
      for (const g of live) if (g.next().done) live.delete(g);
      if (live.size) yield;
    }
  }
  function* beat(n, min, ...gs) {
    D.beat = n;
    D.beatT = 0;
    yield* par(wait(min), ...gs);
  }
  const see = (x, z, d) => {
    D.focus = { x, z, d };
  };

  function* script() {
    /* one guest, start to finish */
    const S = (D.S = createSim({
      roles: ['host', 'herbalist'],
      book: [['bunny', 1, 'Pip', 'yuzu', 'poppy']],
      dayLength: 1e4,
    }));
    D.fast = false;
    bots = null;
    Object.assign(P(0), { x: -4.6, z: 2.4, heading: -Math.PI / 2 });
    Object.assign(P(1), { x: -4.9, z: 0.4, heading: -1.9 });
    const hold = () => {
      S.arriveIn = 1e9;
    };
    yield* until(() => S.guests.length > 0);
    hold();
    const g = S.guests[0],
      pool = L.pools[0],
      herb = L.herbs[2],
      bowl = L.mortars[1],
      flower = L.flowers[2],
      bench = L.benches[0],
      mat = L.mats[0],
      peg = L.pegs[0];
    g.hearts = 3;
    const keep = () => {
      hold();
      g.mood = 0;
    };
    D.each = keep;
    see(-5.6, 1.2, 15);
    yield* beat(0, 5.2);
    see(-6.4, 0.9, 9.5);
    yield* beat(
      1,
      6.6,
      (function* () {
        yield* wait(1.6);
        yield* act(0, g.x + 0.95, g.z + 0.1, g, 'a', 'invite', 1.5);
        yield* wait(0.6);
        yield* walk(0, -5.3, 1.3);
      })(),
    );
    see(-5.5, -2.9, 10.5);
    yield* beat(
      2,
      8,
      (function* () {
        yield* act(1, herb.x, herb.z + 0.95, herb, 'a', 'takeHerb', 1);
        yield* act(1, bowl.x, bowl.z - 0.85, bowl, 'a', 'putMortar', 0.7);
        yield* until(() => !P(1).work);
        yield* wait(0.7);
        see(-3.5, -2.4, 10.5);
        yield* act(1, pool.x - 0.55, pool.door.z - 0.05, pool, 'a', 'pour', 0.8);
        yield* wait(1.1);
      })(),
    );
    see(-3, -1.5, 11);
    yield* beat(
      3,
      6,
      (function* () {
        yield* par(walk(1, -0.4, -1.2), act(0, pool.x + 0.1, pool.door.z - 0.05, pool, 'a', 'pool', 1));
        yield* until(() => g.state === 'soak');
        yield* wait(1.2);
      })(),
    );
    see(-0.1, 3.4, 10);
    yield* beat(
      4,
      7,
      (function* () {
        g.soakNeed = 60;
        yield* act(1, flower.x, flower.z - 0.85, flower, 'a', 'takeFlower', 1);
        yield* act(1, bench.x, bench.z - 0.85, bench, 'a', 'putBench', 0.7);
        yield* until(() => !P(1).work);
        yield* wait(1.4);
      })(),
    );
    see(-2.6, -2.2, 9);
    // three friends are finished already, and pose out of sight until the camera gets there
    FRIENDS.forEach((q, i) => pose(S, i, q));
    yield* beat(
      5,
      6.2,
      walk(1, 4.6, 3.1),
      (function* () {
        yield* wait(1.3);
        g.soakP = 0.999;
        yield* until(() => g.state === 'ready');
        yield* wait(0.4);
        yield* press(0, 'a', 'pool', 1.6);
        yield* until(() => g.state === 'follow');
        yield* wait(1.3);
      })(),
    );
    see(5.2, -2.4, 11);
    yield* beat(
      6,
      8.5,
      (function* () {
        const T2 = L.tables[2];
        yield* act(1, T2.x - 0.75, T2.z + 0.5, T2, 'a', 'putTable', 0.1);
        yield* act(1, peg.x, peg.z + 0.9, peg, 'a', 'takePeg', 1);
        yield* until(() => g.state === 'mat');
        yield* act(1, mat.x - 0.75, mat.z + 0.55, g, 'a', 'towel', 0.9);
        yield* until(() => g.wet === 0, 8);
        yield* wait(1.2);
      })(),
      (function* () {
        yield* act(0, mat.x + 0.25, mat.z + 0.85, mat, 'a', 'mat', 0.7);
        yield* wait(0.2);
        yield* walk(0, mat.x + 1.5, mat.z + 1.2);
      })(),
    );
    see(5, -0.6, 9);
    yield* beat(
      7,
      5.6,
      (function* () {
        yield* act(0, L.tables[2].x + 0.75, L.tables[2].z - 0.45, L.tables[2], 'a', 'takeTable', 0.4);
        yield* act(0, mat.x + 0.35, mat.z + 0.8, g, 'a', 'crown', 1.1);
        yield* wait(1.3);
      })(),
      (function* () {
        yield* act(1, peg.x, peg.z + 0.9, peg, 'a', 'putPeg', 0.1);
        yield* walk(1, 6.4, -3.1);
      })(),
    );
    see(6.8, 2.6, 11.5);
    yield* beat(
      8,
      8,
      (function* () {
        const sp = L.photo.spots.at(-1),
          c = L.photo.camera;
        yield* wait(0.2);
        yield* press(0, 'a', 'invite', 0.5);
        yield* wait(0.3);
        yield* act(0, sp.x - 0.1, sp.z + 0.65, sp, 'a', 'spot', 0.8);
        yield* act(0, c.x - 0.75, c.z - 0.5, c, 'a', 'shutter', 0.8);
        yield* until(() => S.photos.length > 0, 6);
        yield* wait(2.4);
      })(),
      (function* () {
        yield* wait(1);
        yield* walk(1, 8.7, 3.9);
        yield* face(1, L.photo.arch);
      })(),
    );
    /* a whole day, fast */
    D.each = null;
    D.S = createSim({ roles: DAY.roles });
    bots = [0, 1].map(i => createBot(i, { slack: 2, w: DAY.w[i] }));
    D.fast = false;
    D.beat = 9;
    D.beatT = 0;
    while (D.S.time < FROM) {
      run();
      D.S.events.length = 0;
    }
    see(0, 0, 0);
    D.fast = true;
    yield* until(() => D.S.over, 1e4);
    D.fast = false;
    D.dayScore = D.S.score;
    yield* wait(1.6);
    D.beat = 10;
    D.beatT = 0;
    yield* wait(3);
    D.done = true;
    for (;;) yield;
  }
  const run = () => step(D.S, [bots[0](D.S), bots[1](D.S)]);
  let main = script();
  main.next();
  // one 60 Hz tick of the demo. `before` is called ahead of every sim step so the renderer can interpolate.
  D.tick = before => {
    D.beatT += DT;
    for (let i = 0; i < 2; i++) {
      if (D.press[i] > 0) D.press[i] -= DT;
      Object.assign(io[i], { mx: 0, mz: 0, a: false, x: false, b: false, y: false });
    }
    if (D.fast) {
      for (let k = 0; k < SPEED - 1 && !D.S.over; k++) {
        before();
        run();
      }
    }
    main.next();
    D.each?.();
    if (!bots)
      D.S.players.forEach((p, i) => {
        if (!p.work) return;
        io[i].a = true;
        D.press[i] = 0.1;
      }); // jobs are held, not tapped
    before();
    if (!D.S.over) bots ? run() : step(D.S, io);
  };
  // jump to a step by replaying from the start: same rules, same result
  D.seek = n => {
    n = Math.max(0, Math.min(BEATS.length - 1, n));
    if (n < D.beat || (n === D.beat && D.beatT > 0)) {
      D.beat = 0;
      D.beatT = 0;
      D.done = false;
      D.lost = null;
      D.press[0] = D.press[1] = 0;
      D.cue[0] = D.cue[1] = null;
      main = script();
      main.next();
    }
    for (let k = 0; k < 60 * 400 && D.beat < n; k++) {
      D.tick(() => {});
      D.S.events.length = 0;
    }
  };
  return D;
}
