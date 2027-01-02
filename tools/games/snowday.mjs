// Snow Day without a browser: same day twice, wild buttons, no ball ever stuck, bots alone and beside people, the lesson, new orders.
// node tools/games/snowday.mjs
import { LEVEL as L, setLevel } from '../../src/level.js';
setLevel('snowday');
const { TRAITS } = await import('../../src/sim/rules.js');
const { dice } = await import('../../src/games/common.js');
const G = await import('../../src/games/snowday/rules.js');
const { NEED, RAD, RING, SIZES } = await import('../../src/games/snowday/balls.js');
const { snowNear } = await import('../../src/games/snowday/snow.js');
const { DUO, VISIT, WHOLE, gapAt, spotAt } = await import('../../src/games/snowday/friends.js');
const { create, step, createBot, hint, lesson, tally, energy } = G;
let bad = 0;
const ok = (name, yes, more = '') => {
  if (!yes) bad++;
  console.log(`${yes ? 'ok  ' : 'FAIL'} ${name}${more ? '  ' + more : ''}`);
};
const EASY = { think: 1.2, grace: 10, walk: 0.84 },
  names = Object.keys(TRAITS),
  none = () => undefined;
const snowSum = S => S.snow.a.reduce((a, b) => a + b, 0) / 16;
/** The first thing wrong with a day, or ''. */
function wrong(S) {
  const B = L.bounds,
    num = Number.isFinite;
  for (const p of S.players) {
    if (![p.x, p.z, p.heading, p.speed, p.workP].every(num)) return 'player not a number';
    if (p.x < B.x0 + 0.29 || p.x > B.x1 - 0.29 || p.z < B.z0 + 0.29 || p.z > B.z1 - 0.29) return 'player out of bounds';
    if ((p.x / 2.89) ** 2 + (p.z / 1.29) ** 2 < 0.97) return 'player in the pond';
    if (p.lines.length > 2) return 'too many lines';
    if (p.ball !== null && !S.balls.some(b => b.id === p.ball && b.by.includes(p.i))) return 'pushing nothing';
    if (p.ball !== null && p.work) return 'two jobs at once';
  }
  if (S.balls.length > 6) return 'too many balls';
  for (const b of S.balls) {
    if (![b.x, b.z, b.r, b.m, b.heading, b.v].every(num)) return 'ball not a number';
    if (b.x < B.x0 + b.r - 0.01 || b.x > B.x1 - b.r + 0.01 || b.z < B.z0 + b.r - 0.01 || b.z > B.z1 - b.r + 0.01)
      return 'ball out of bounds';
    if (Math.hypot(b.x / (RING.rx - 0.12), b.z / (RING.rz - 0.12)) < 0.93) return 'ball inside the ring';
    if (b.m > NEED[2] + 0.01 || b.goal < b.size) return 'ball too big';
  }
  for (const f of S.friends) {
    if (f.n > f.slots.length || (f.done && f.n < f.slots.length)) return 'friend miscounted';
    if (f.slots.some((s, k) => s.on !== k < f.n)) return 'stack out of order';
  }
  for (const a of S.snow.a) if (!(a >= 0 && a <= 1)) return 'snow out of range';
  return '';
}
function play(S, B, { check = 0, each } = {}) {
  const move = [0, 0],
    worst = [0, 0],
    seen = {};
  let err = '';
  while (!S.over && !err) {
    step(
      S,
      B.map(b => b(S)),
    );
    for (const e of S.events) seen[e.type] = (seen[e.type] || 0) + 1;
    S.events.length = 0;
    S.players.forEach((p, i) => {
      // the last eight seconds do not count: no ball gets rolled and home in that time, so standing together is right
      move[i] = p.speed < 0.1 && !p.work && S.dayLength - S.time > 8 ? move[i] + 1 : 0;
      worst[i] = Math.max(worst[i], move[i] / 60);
    });
    if (check && S.tick % check === 0) err = wrong(S);
    each?.(S);
  }
  return { S, worst, seen, err };
}
const wild = (r, keen = 0.5) => {
  let mx = 0,
    mz = 0,
    a = false;
  return () => {
    if (r() < 0.03) {
      const h = r() * 6.283,
        k = r() < 0.15 ? 0 : 1;
      mx = Math.sin(h) * k;
      mz = Math.cos(h) * k;
    }
    if (r() < 0.02) a = r() < keen;
    return { mx, mz, a, b: r() < 0.03, x: r() < 0.05, y: r() < 0.02 };
  };
};

// ---- the same buttons give the same day
{
  const day = () => {
    const r = dice(7),
      q = play(create({ seed: 0, traits: ['bee', 'sunny'] }), [wild(r, 0.9), createBot(1, EASY)]);
    return JSON.stringify([q.S.score, q.S.players, q.S.balls, q.S.guests, q.S.friends]) + snowSum(q.S);
  };
  ok('the same buttons give the same day', day() === day());
}
{
  // the shell always hands over a guest list for the spa; it means nothing here
  const S = create({ book: [['bunny', 0, 'Mochi', null, null]], seed: 0 }),
    seats = new Set();
  let twice = 0;
  play(S, [createBot(0), createBot(1)], {
    each: S => {
      seats.clear();
      for (const g of S.guests) {
        if (g.seat === undefined) continue;
        if (seats.has(g.seat)) twice++;
        seats.add(g.seat);
      }
    },
  });
  ok('the pond has a seat for everybody, whatever book comes along', S.finished === 12 && !twice);
}
// ---- rolling by hand: late and wobbly paws
{
  const T = [[], [], []];
  let lost = 0;
  for (let s = 1; s <= 24; s++) {
    const r = dice(s),
      S = create({ lesson: true }),
      p = S.players[0];
    p.x = -7 + r() * 14;
    p.z = r() < 0.5 ? -3.9 : 4.1;
    let h = r() * 6.28,
      n = 0;
    const m0 = snowSum(S);
    for (let t = 0; t < 2000 && n < 3; t++) {
      const b = S.balls[0];
      if (b && t % 15 === 0) {
        let top = -1;
        const from = h;
        for (let k = -3; k <= 3; k++) {
          const a = from + k * 0.45,
            x = b.x + Math.sin(a) * 1.1,
            z = b.z + Math.cos(a) * 1.1,
            w = snowNear(S, x, z, 0.5) * (1 - Math.abs(k) * 0.04) - (Math.abs(x) > 8.7 || z > 4.8 || z < -4.6 ? 1 : 0);
          if (w > top) {
            top = w;
            h = a + (r() - 0.5) * 0.5;
          }
        }
      }
      step(S, [
        {
          a: true,
          mx: b ? Math.sin(h) : 0,
          mz: b ? Math.cos(h) : 0,
          b: b?.size >= 0 && t % 20 < 10 && b.goal <= b.size,
        },
      ]);
      for (const e of S.events) if (e.type === 'chime') T[n++].push(S.time);
      S.events.length = 0;
    }
    // what the ball weighs is what the lawn lost
    lost = Math.max(lost, Math.abs(m0 - snowSum(S) - S.waste - S.balls.reduce((a, b) => a + b.m, 0)));
  }
  const mid = T.map(a => a.sort((x, y) => x - y)[a.length >> 1]);
  ok(
    'a wobbly person alone: small, medium, large in time',
    T.every(a => a.length === 24) && mid[0] < 5 && mid[1] < 10 && mid[2] < 17 && mid[0] > 3,
    mid.map((t, i) => `${SIZES[i]} ${t.toFixed(1)} s`).join(', '),
  );
  ok('a ball grows by the snow it takes', lost < 0.1, `off by ${lost.toFixed(3)} m2 at most`);
}
// ---- never stuck: shove a ball at every edge, corner and gap for a while, then take it to the far side
{
  let worst = 0,
    fails = [];
  for (const size of [0, 1, 2])
    for (let k = 0; k < 32; k++) {
      const S = create({ lesson: true }),
        p = S.players[0],
        r = dice(k * 5 + size);
      S.snow.a.fill(0);
      // half of them in a garden full of friends, with other balls about
      if (k % 2)
        for (const [j, f] of S.friends.entries())
          Object.assign(f, { n: j ? 1 : f.n, r: f.slots[0].r, slots: f.slots.map((s, q) => ({ ...s, on: q < 1 })) });
      const h = (k / 32) * 6.283,
        ball = (id, x, z, z1) => ({
          id,
          x,
          z,
          r: RAD[z1],
          m: NEED[z1],
          size: z1,
          goal: z1,
          heading: 0,
          v: 0,
          roll: 0,
          by: [],
          at: [-99, -99],
          last: [0],
          idle: 0,
          near: null,
          side: 0,
          moved: 0,
          jam: 0,
          drop: false,
        });
      S.friends.forEach(f => (f.slots = f.slots.map(s => ({ ...s, size: 9 })))); // nobody takes it: it has to stay a ball
      S.balls.push(ball(900, 6, 3.4, size));
      if (k % 2)
        for (let q = 0; q < 4; q++) S.balls.push(ball(901 + q, -8 + r() * 16, r() < 0.5 ? -3.8 : 3.9, 1 + (q % 2)));
      p.x = 6;
      p.z = 3.4 - RAD[size] - 0.35;
      const b = S.balls[0];
      const go = (x, z, secs, stop) => {
        for (let t = 0; t < secs * 60; t++) {
          if (stop && Math.hypot(b.x - x, b.z - z) < 0.9) return t / 60;
          // round the pond, as anybody would: along the ring until it is out of the way
          let ax = x - b.x,
            az = z - b.z;
          if (stop && Math.hypot((b.x + ax * 0.35) / 4.6, (b.z + az * 0.35) / 3.2) < 1) {
            const s = b.x * az - b.z * ax > 0 ? 1 : -1;
            ax = -b.z * 2.2 * s + b.x * 0.1;
            az = b.x * 0.9 * s + b.z * 0.4;
          }
          const d = Math.hypot(ax, az) || 1;
          if (p.ball === null) {
            // let go or lost: walk up and take hold again
            const e = Math.hypot(b.x - p.x, b.z - p.z);
            step(S, [{ mx: (b.x - p.x) / e, mz: (b.z - p.z) / e, a: t % 2 === 0 }]);
          } else step(S, [{ mx: ax / d, mz: az / d, a: true }]);
          S.events.length = 0;
        }
        return stop ? null : 0;
      };
      go(0, 0, 1);
      go(Math.sin(h) * 30, Math.cos(h) * 30, 6); // hard against whatever is there
      const to = b.x > 0 ? -6 : 6,
        t = go(to, 3.4 * (k % 4 < 2 ? 1 : -0.9), 45, true);
      if (t === null) fails.push(`${SIZES[size]}/${k} at ${b.x.toFixed(1)},${b.z.toFixed(1)}`);
      else worst = Math.max(worst, t);
      const e = wrong(S);
      if (e && e !== 'stack out of order' && e !== 'too many balls') fails.push(e);
    }
  ok(
    '96 balls jammed into edges, corners and friends all come free again',
    !fails.length,
    fails.length ? fails.slice(0, 5).join('; ') : `slowest trip ${worst.toFixed(0)} s`,
  );
}
// ---- wild buttons
{
  let err = '',
    score = [];
  for (let s = 1; s <= 10 && !err; s++) {
    const r = dice(s * 13),
      q = play(
        create({ seed: s % 3, traits: [names[s % 11], names[(s * 4) % 11]] }),
        [wild(r, 0.4 + s * 0.05), wild(r, 0.9)],
        { check: 1 },
      );
    err = q.err && `day ${s} at ${q.S.time.toFixed(1)}: ${q.err}`;
    score.push(q.S.score);
    const T = tally(q.S);
    if (T.lines.length > 6 || T.left.length > 3 || !(energy(q.S) >= 0 && energy(q.S) <= 1)) err ||= 'tally or energy';
  }
  ok('wild buttons break nothing', !err, err || `scores ${score.join(' ')}`);
}
// ---- the pair on the title screen
{
  const q = play(create({}), [createBot(0), createBot(1)], { check: 10 });
  ok(
    'two bots fill the garden',
    !q.err && q.S.finished === 12 && q.S.score > 3800,
    `${q.S.score} points, ${q.S.finished} friends by ${q.S.doneAt.at(-1).toFixed(0)} s ${q.err}`,
  );
  const G2 = q.S.score,
    T = tally(q.S);
  const said = T.lines.reduce((a, l) => a + +l[1], 0);
  ok('the results page adds up', said === G2, `${said} of ${G2}`);
}
// ---- everybody awake with time to spare: the snow cat, and a day that ends with it
{
  let built = 0,
    offered = 0,
    err = '';
  for (let s = 0; s < 4; s++) {
    let inside = 0;
    const q = play(create({ seed: s }), [createBot(0), createBot(1)], {
      check: 30,
      each: S => {
        // whoever has come to rest never sits inside a snow friend
        for (const g of S.guests)
          if (!g.way.length) for (const f of S.friends) if (Math.hypot(f.x - g.x, f.z - g.z) < f.r + 0.2) inside++;
      },
    });
    if (q.err || inside) err ||= q.err || `animals inside friends for ${inside} ticks of day ${s}`;
    if (!q.S.cat) continue;
    offered++;
    if (q.S.cat.done) built++;
    const T = tally(q.S);
    if (T.lines.reduce((a, l) => a + +l[1], 0) !== q.S.score || q.S.finished !== 12) err ||= `day ${s} does not add up`;
  }
  ok('time to spare becomes a snow cat', !err && offered && built, err || `${built} built of ${offered} offered`);
}
{
  const { sculptAll } = await import('../../src/games/snowday/stage-figures.js');
  let odd = '';
  for (const q of [0, 1, 2, 3])
    for (const [k, g] of Object.entries(sculptAll(q)))
      for (const a in g.attributes) if (!g.attributes[a].array.every(Number.isFinite)) odd += ` ${k} ${a} at ${q}`;
  ok('the sculptures are all numbers at every quality', !odd, odd);
}
// ---- the easy helper beside all sorts
{
  const kinds = {
    idle: () => none,
    wandering: s => {
      const f = wild(dice(s), 0);
      return S => ({ ...f(S), a: false, b: false, x: false, y: false });
    },
    mashing: s => wild(dice(s), 0.6),
    'holding a ball': () => S => ({ a: S.tick > 20, mx: S.tick % 900 < 200 ? 1 : 0, mz: S.tick % 900 < 100 ? 1 : 0 }),
    'slow but willing': () => createBot(0, { think: 4, walk: 0.7, w: { tries: 1, noise: 1 } }),
  };
  for (const k in kinds) {
    let still = 0,
      least = 1e9,
      err = '';
    for (let s = 0; s < 3; s++) {
      const q = play(create({ seed: s }), [kinds[k](s + 1), createBot(1, EASY)], { check: 20 });
      err ||= q.err;
      still = Math.max(still, q.worst[1]);
      least = Math.min(least, q.S.score);
    }
    ok(
      `helper beside somebody ${k}`,
      !err && still < 7 && least > 200,
      `longest pause ${still.toFixed(1)} s, at least ${least} points ${err}`,
    );
  }
}
// ---- visitors, and the last cloud
{
  const S = create({}),
    f = S.friends[2], // a capybara
    before = S.score;
  const wakeUp = q => {
    for (const s of q.slots) s.on = true;
    q.n = q.slots.length;
    q.r = q.slots[0].r;
    q.wakeIn = 0.01;
    const was = S.score;
    step(S, []);
    return S.score - was;
  };
  const one = wakeUp(f);
  const green = side => {
    for (let j = 0; j < S.snow.h; j++)
      for (let i = 0; i < S.snow.w; i++) {
        const x = S.snow.x0 + (i + 0.5) * S.snow.cell;
        if (x * side > 4 && Math.abs(S.snow.z0 + (j + 0.5) * S.snow.cell) < 0.4) S.snow.a[j * S.snow.w + i] = 0;
      }
    S.roadCheck = true;
    for (let t = 0; t < 20; t++) step(S, []);
  };
  green(-1);
  const quiet = S.score === before + one;
  const duck = S.friends.find(q => q.species === 'duck' && !q.done),
    two = wakeUp(duck);
  green(1);
  const bunny = S.friends.find(q => q.species === 'bunny' && !q.done),
    three = wakeUp(bunny);
  ok(
    'every open road pays whenever somebody wakes, and only then',
    one === WHOLE.capybara &&
      quiet &&
      two === WHOLE.duck + VISIT.duck &&
      three === WHOLE.bunny + 2 * VISIT.bunny &&
      S.visits === 3,
    `${one}, ${two}, ${three}`,
  );
  let shown = 0,
    most = 0,
    lost = 0;
  const q = play(create({}), [none, createBot(1, EASY)], {
    each: S => {
      if (Math.abs(S.time - 171) < 0.01) shown = S.friends.length;
      most = Math.max(most, S.guests.length);
      if (S.time > 200)
        lost ||= S.guests.some(g => !Number.isFinite(g.x) || (g.mode === 'soak' && g.seat === undefined));
    },
  });
  ok(
    'the last cloud opens every spot that is left',
    shown === 12 && !lost && most <= 14,
    `at most ${most} animals about, ${q.S.finished} awake`,
  );
}
// ---- new orders
{
  let low = 1e9,
    err = '';
  for (let s = 1; s <= 20; s++) {
    const S = create({ seed: s }),
      kinds = S.book.map(b => b.species);
    if (
      new Set(S.book.map(b => b.spot)).size !== 12 ||
      ['duck', 'bunny', 'capybara', 'panda'].some(k => kinds.filter(q => q === k).length !== 3) ||
      kinds[0] !== 'duck'
    )
      err = `order ${s} is off`;
    if (s % 2) continue; // playing ten of them out is enough for one sitting
    low = Math.min(low, play(S, [createBot(0), createBot(1)]).S.score);
  }
  ok('drop-in days 1 to 20 are fair and playable', !err && low > 800, err || `lowest of ten ${low}`);
}
// ---- the lesson: a pupil who does what it says, alone and as a pair, and somebody who only mashes and skips
{
  const pupil = (C, i, t, slow) => {
    const S = C.S,
      p = S.players[i],
      key = C.now?.key,
      I = { a: false, b: false, mx: 0, mz: 0 };
    if (t < slow) return I;
    const m = C.now?.marks[0],
      b = S.balls.find(q => q.id === p.ball);
    const to = (x, z, from = p) => {
      const d = Math.hypot(x - from.x, z - from.z) || 1;
      I.mx = (x - from.x) / d;
      I.mz = (z - from.z) / d;
      return d;
    };
    if (p.work) return { ...I, a: true };
    if (key === 'together') {
      const q = S.balls.find(k => k.size === 2);
      if (!q) return I;
      if (!b) {
        const d = to(q.x, q.z);
        I.a = d < q.r + 0.6 && t % 20 < 10;
      } else {
        I.a = true;
        to(m.x, m.z, b);
      }
      return I;
    }
    if (!b) {
      const q = m && key === 'pat' ? m : { x: p.x < 0 ? -3 : 3, z: 4.4 };
      if (snowNear(S, p.x + Math.sin(p.heading) * 0.5, p.z + Math.cos(p.heading) * 0.5, 0.35) > 0.2) I.a = t % 20 < 18;
      else to(q.x + Math.sin(t * 0.002) * 4, q.z);
      return I;
    }
    I.a = true;
    if (key === 'bigger' && b.size === 0 && b.goal === 0) I.b = t % 20 < 10;
    if (key === 'stack' && b.size === 0) {
      if (p.lines[0]?.say === 'Let go!') I.a = false;
      else to(m.x, m.z, b);
    } else {
      // back and forth along the front, a little further out each time
      const u = t / 60;
      to(b.x + Math.sin(u * 0.9), 4.2 + Math.sin(u * 0.37) * 0.8 + Math.cos(u * 0.9) * 0.6, b);
    }
    return I;
  };
  const run = (C, f, secs) => {
    let t = 0;
    while (!C.done && t < secs * 60) {
      C.before();
      step(C.S, [f(0, t), f(1, t)]);
      const e = C.S.events.slice();
      C.S.events.length = 0;
      C.after(e);
      t++;
    }
    return C.done ? t / 60 : null;
  };
  const words = [];
  for (const [who, people, idle] of [
    ['alone', [0], 1],
    ['as a pair', [0, 1], -1],
    ['as a pair, with one of them only watching', [0, 1], 1],
  ]) {
    const C = lesson({ people });
    words.push(...[C.now.text]);
    const t = run(C, (i, t) => (i === idle ? undefined : pupil(C, i, t, 90 + i * 40)), 150);
    ok(`the lesson ${who}`, t !== null && t < 90, t === null ? `stuck at ${C.now?.key}` : `${t.toFixed(0)} s`);
  }
  let stuck = 0;
  for (let s = 1; s <= 8; s++) {
    const C = lesson({ people: s % 2 ? [0] : [0, 1] }),
      f = [wild(dice(s), 0.7), wild(dice(s + 50), 0.7)];
    const t = run(
      C,
      (i, t) => {
        if (i === 0 && t && t % 600 === 0 && !C.done) C.skip();
        return C.done ? undefined : f[i]();
      },
      90,
    );
    if (t === null || wrong(C.S)) stuck++;
  }
  ok('the lesson with wild buttons and skipping', !stuck);
}
// ---- past a finished friend: somebody who simply points at the next spot but one gets there
const newBall = (S, x, z, size, more) => {
  const b = {
    id: ++S.ids,
    x,
    z,
    r: RAD[size],
    m: NEED[size],
    size,
    goal: size,
    heading: 0,
    v: 0,
    roll: 0,
    by: [],
    at: [-99, -99],
    last: [0],
    idle: 0,
    near: null,
    side: 0,
    moved: 0,
    jam: 0,
    drop: false,
    ...more,
  };
  S.balls.push(b);
  return b;
};
const finished = (S, spot, size) => {
  const at = spotAt(spot);
  S.friends.push({
    id: ++S.ids,
    species: 'duck',
    name: 'x',
    ...at,
    slots: [size, 0].map(s => ({ size: s, on: true, t: 9, from: null })),
    n: 2,
    r: RAD[size],
    done: true,
    cuddled: true,
    wakeIn: 0,
    t: 9,
    by: [],
    guest: 0,
  });
};
const bare = () => {
  const S = create({ lesson: true });
  S.snow.a.fill(0);
  S.friends.length = S.guests.length = 0;
  return S;
};
{
  let worst = 0;
  const fails = [];
  for (let from = 0; from < 12; from++)
    for (const way of [1, 11])
      for (const size of [0, 1, 2]) {
        const S = bare(),
          to = spotAt((from + way * 2) % 12),
          at = spotAt(from),
          b = newBall(S, at.x * 1.15, at.z * 1.25, size),
          p = S.players[0],
          aim = () => Math.atan2(to.x - b.x, to.z - b.z);
        finished(S, (from + way) % 12, size);
        S.players[1].x = -at.x * 2;
        S.players[1].z = 4.5;
        p.x = b.x - Math.sin(aim()) * (b.r + 0.35);
        p.z = b.z - Math.cos(aim()) * (b.r + 0.35);
        p.heading = aim();
        let t = 0;
        for (; t < 600 && Math.hypot(b.x - to.x, b.z - to.z) > 1.15; t++) {
          step(S, [{ a: t > 0, mx: Math.sin(aim()), mz: Math.cos(aim()) }]);
          S.events.length = 0;
        }
        worst = Math.max(worst, t / 60);
        if (t >= 360)
          fails.push(`${SIZES[size]} ${from}: ${(t / 60).toFixed(1)} s at ${b.x.toFixed(1)},${b.z.toFixed(1)}`);
      }
  ok(
    'a ball pointed past a finished friend slips round it',
    !fails.length,
    fails.join(', ') || `${worst.toFixed(1)} s`,
  );
  // two big friends side by side, and a ball that was in between when they came to stand there
  let shut = 0;
  for (let k = 0; k < 12; k++) {
    const S = bare(),
      g = gapAt(k);
    finished(S, k, 2);
    finished(S, (k + 1) % 12, 2);
    const b = newBall(S, g.x, g.z, 0);
    for (let t = 0; t < 120; t++) step(S, []);
    if (S.friends.some(f => Math.hypot(f.x - b.x, f.z - b.z) < f.r + b.r - 0.03)) shut++;
  }
  ok('a ball between two friends is squeezed out', !shut);
}
// ---- what the buttons say and do
{
  const S = create({}),
    r = dice(5);
  let h = 0,
    empty = 0;
  play(S, [
    S => {
      if (S.tick % 50 === 1) h = r() * 6.28;
      if (S.players[0].ball === null && !S.players[0].work) empty++;
      return { a: true, mx: Math.sin(h), mz: Math.cos(h) };
    },
    none,
  ]);
  ok('holding A all day keeps working', empty / 60 < 12, `${(empty / 60).toFixed(1)} s of 240 with empty paws`);
}
{
  const S = bare(),
    p = S.players[0],
    friend = (sizes, spot) => {
      finished(S, spot, 0);
      Object.assign(S.friends.at(-1), {
        species: sizes.length > 1 ? 'capybara' : 'bunny',
        slots: sizes.map(size => ({ size, on: false, t: 0, from: null })),
        n: 0,
        r: 0,
        done: false,
        cuddled: false,
      });
    };
  const b = newBall(S, 6.5, 3.6, 0);
  friend([2, 1], 9);
  p.x = 6.5;
  p.z = 2.9;
  p.heading = 0;
  const go = (n, I) => {
    for (let t = 0; t < n; t++) {
      step(S, [I(t)]);
      S.events.length = 0;
    }
  };
  // round and round on green ground with a small ball only a large one is wanted for
  go(240, t => ({ a: t > 0, mx: Math.sin(t / 40), mz: Math.cos(t / 40) }));
  const L = p.lines.find(l => l.b === 'b');
  ok(
    'a ball nobody needs: B is offered in full size, and hints may speak',
    p.ball === b.id && L && !L.small && !p.busy,
  );
  ok('and the hint names the size that is wanted', /large/.test(hint(S, 0)?.text));
  // rolling past the wrong friend says nothing; stopping there says where it belongs
  friend([0], 3);
  S.friends[0].x = b.x + 1.6;
  S.friends[0].z = b.z;
  let passing = 0;
  Object.assign(b, { x: 5.2, z: 3.9, heading: Math.PI / 2 });
  S.friends[0].x = 7;
  S.friends[0].z = 2.9;
  go(50, () => {
    if (p.lines.some(l => /needs a \w+ ball|This one/.test(l.say))) passing++;
    return { a: true, mx: 1, mz: 0 };
  });
  S.friends[0].x = b.x + 0.3; // and now it comes to rest beside the same one
  S.friends[0].z = b.z - 1;
  go(90, () => ({ a: true, mx: 0, mz: 0 }));
  ok(
    'a word about the wrong ball only once it has stopped',
    !passing && p.lines.some(l => /This one is for/.test(l.say)),
  );
}
{
  // a day with everything in it still adds up
  const S = create({});
  Object.assign(S, {
    finished: 12,
    next: 12,
    placed: [10, 10, 10],
    duos: 2,
    cuddles: 3,
    early: 240,
    extra: 36,
    visits: 9,
    visitPts: 360,
  });
  S.friends = S.book.map(q => ({ done: true, species: q.species }));
  const want = 4 * (300 + 850 + 90 + 9 + 60 + 9) + 2 * DUO,
    T = tally(S);
  ok('the fullest results page adds up', T.lines.length <= 6 && T.lines.reduce((a, l) => a + +l[1], 0) === want);
}
{
  // the keenest helper leaves a person's ball alone, and does not lean on one that is being held still
  let taken = 0,
    leant = 0;
  for (let from = 5; from <= 45; from += 8) {
    const S = create({}),
      p = S.players[0],
      B = createBot(1);
    p.x = -6;
    p.z = 3.5;
    const run = (secs, I, each) => {
      for (let t = 0; t < secs * 60; t++) {
        step(S, [I(t), B(S)]);
        S.events.length = 0;
        each?.();
      }
    };
    run(from, none);
    const b = newBall(S, p.x + 1.1, p.z, 1);
    run(6, none, () => (taken += S.players[1].ball === b.id ? 1 : 0));
    if (from > 5) continue;
    S.balls.length = 0;
    for (const q of S.players) q.ball = null;
    newBall(S, p.x + 1.1, p.z, 2);
    p.heading = Math.PI / 2;
    run(
      30,
      t => ({ a: t > 0 }),
      () => (leant += S.balls.some(q => q.by.length > 1) ? 1 : 0),
    );
  }
  ok(
    'a keen helper keeps its paws off your ball',
    !taken && leant < 300,
    `leant on it for ${(leant / 60).toFixed(1)} s`,
  );
}
// ---- does thinking ahead pay, and does pushing together?
{
  const mean = w => {
    let n = 0;
    for (let s = 100; s < 105; s++) n += play(create({ seed: s }), [createBot(0, { w }), createBot(1, { w })]).S.score;
    return n / 5;
  };
  const plan = mean({}),
    blind = mean({ cloud: 0, waste: 0, tries: 1, road: 0, gates: 0 }),
    alone = mean({ help: 0, heavy: 99 }),
    more = q => `${plan.toFixed(0)} against ${q.toFixed(0)}, ${((plan / q - 1) * 100).toFixed(1)}% more`;
  ok('a planned day beats blind rolling clearly', plan > blind * 1.1, more(blind));
  ok('sharing the big ones beats pushing alone', plan > alone * 1.03, more(alone));
}
// ---- hints
{
  const S = create({}),
    say = [0, 1].map(i => hint(S, i)?.text);
  ok(
    'the first hints are small balls, the quick win',
    say.every(t => /small ball/.test(t)),
    say.join(' / '),
  );
}
{
  let n = 0,
    none = 0,
    paths = 0,
    long = '';
  const S = create({}),
    B = [createBot(0, EASY), createBot(1, EASY)];
  play(S, B, {
    each: S => {
      if (S.tick % 90) return;
      for (const i of [0, 1]) {
        const h = hint(S, i);
        n++;
        if (/green path/i.test(h?.text)) paths++;
        if (!h) none++;
        else if (
          !h.text ||
          h.text.length > 80 ||
          /press [abxy]\b/i.test(h.text) ||
          (h.x !== undefined && !Number.isFinite(h.x))
        )
          long = h.text || 'empty';
      }
    },
  });
  ok('there is always something to suggest', !none && !long, `${n} asked ${long}`);
  ok('and now and then it is a path', paths > 2 && paths < n * 0.4, `${paths} times`);
}
// ---- round the pond, and the visitor at the gate
(await import('./snowday-rim.mjs')).default(ok);
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
