// Ribbon Night, tested without a browser. node tools/games/ribbon.mjs
import { setLevel } from '../../src/level.js';
import { TRAITS } from '../../src/sim/rules.js';
import * as G from '../../src/games/ribbon/rules.js';
import { dice, dist } from '../../src/games/common.js';
import { copyOf, len, lengthOf, moveEnd, pathOf, tieEnd } from '../../src/games/ribbon/lines.js';
import { POSTS, RUGS, STANDS, nightOf } from '../../src/games/ribbon/night.js';
import { UNIT, skyOf } from '../../src/games/ribbon/sky.js';
import { laid } from '../../src/games/ribbon/ends.js';
import { steer } from '../../src/games/ribbon/steer.js';
import { play } from './ribbon-play.mjs';
import { allLines, anneal, greedy, rugsOf } from './ribbon-search.mjs';
import { PLAN, walkers } from './ribbon-walk.mjs';
import { aimer } from './ribbon-couple.mjs';
import { EASY, oneKnot, starts } from './ribbon-easy.mjs';
import { line, more } from './ribbon-more.mjs';
setLevel('ribbon');
let bad = 0;
const ok = (name, yes, more = '') => {
    if (!yes) bad++;
    console.log(`${yes ? 'ok  ' : 'FAIL'} ${name}${more !== '' ? `  (${more})` : ''}`);
  },
  gifts = Object.keys(TRAITS),
  TARGET = { one: 600, two: 1500, three: 2900, lantern: 5600 };

// ---- the line itself
{
  const one = [{ x: 0, z: 0 }],
    r = line(-4, 0.2, 4, 0.2);
  moveEnd(one, r, 1, 4, -0.7);
  ok('a line brushing over a post does not catch', !r.bends.length);
  moveEnd(one, r, 1, 4, -3);
  ok('a line walked clearly past a post catches it', r.bends.length === 1);
  moveEnd(one, r, 1, 4, 0.5);
  ok('walking back lets it go', !r.bends.length && !r.near.length);
  moveEnd(one, r, 0, -4, -3);
  ok('the other end can bend it just the same', r.bends.length === 1);
  const q = line(-4, 0, 3, 0.5);
  for (let k = 0; k <= 200; k++) moveEnd(one, q, 1, Math.cos(k / 8) * 3, Math.sin(k / 8 + 0.2) * 3);
  ok('running rings round a post never winds the ribbon up', q.bends.length <= 1);
}
{
  // out and back again on a random walk gives the straight line back, as long as the other end stays put
  const r = dice(11);
  let same = 0,
    most = 0;
  for (let n = 0; n < 300; n++) {
    const a = POSTS[Math.floor(r() * 14)],
      q = line(a.x, a.z, a.x + 0.3, a.z + 0.3);
    q.ends[0].post = POSTS.indexOf(a);
    for (let k = 0; k < 12; k++) moveEnd(POSTS, q, 1, (r() - 0.5) * 17, (r() - 0.5) * 9);
    most = Math.max(most, q.bends.length);
    for (let k = 0; q.bends.length && k < 20; k++) {
      const b = POSTS[q.bends[q.bends.length - 1].post];
      moveEnd(POSTS, q, 1, b.x, b.z);
    }
    moveEnd(POSTS, q, 1, a.x + 0.3, a.z);
    if (!q.bends.length) same++;
  }
  ok('walked home along the ribbon, it always comes free', same === 300, `${same} of 300, up to ${most} bends`);
}

// ---- where things stand
{
  const all = [...POSTS, ...STANDS];
  let near = 9;
  all.forEach((a, i) => all.forEach((b, j) => j > i && (near = Math.min(near, len(a, b)))));
  ok('posts and spools stand well apart', near > 1.4, near.toFixed(2) + ' m');
  ok(
    'no post stands in a bench',
    POSTS.every(q => RUGS.every(k => len(q, k) > 1.35)),
  );
}

// ---- what always has to be true
function check(S) {
  for (const p of S.players) {
    if (![p.x, p.z, p.heading, p.speed, p.workP].every(Number.isFinite)) return 'not a number';
    if (Math.abs(p.x) > 9.2 || p.z < -5 || p.z > 5.3) return 'out of the garden';
    if (S.posts.some(q => dist(p, q) < 0.2)) return 'inside a post';
    if (S.rugs.some(q => dist(p, q) < 0.6)) return 'on a bench';
    if (p.end) {
      const E = S.ribbons[p.end.r].ends[p.end.e];
      if (E.at !== 'paw' || E.p !== p.i) return 'holding an end that is not theirs';
      if (Math.abs(E.x - p.x) + Math.abs(E.z - p.z) > 0.15) return 'an end left behind';
    }
    if (p.lines.length > 2) return 'too many lines';
  }
  for (const r of S.ribbons) {
    if (!Number.isFinite(r.length)) return 'a length that is not a number';
    if (r.length > r.max + 4.3) return 'a ribbon too long: ' + r.length.toFixed(1);
    const [a, b] = r.ends;
    if (a.at === 'post' && b.at === 'post' && a.post === b.post) return 'both ends on one post';
    if (r.state === 'done' && !(a.at === 'post' && b.at === 'post')) return 'finished with a loose end';
    for (const E of r.ends) if (E.at === 'paw' && S.players[E.p].end?.r !== r.id) return 'an end in nobody’s paws';
  }
  // one waiting at each spool, and one carried off by each of them
  if (S.ribbons.filter(r => r.state === 'loose' && !r.lifted).length > 4) return 'too many new ribbons out';
  if (
    S.ribbons.some(
      r => r.ends.some(E => E.at === 'stand') && /ready|loose/.test(r.state) && S.stands[r.stand].ribbon !== r.id,
    )
  )
    return 'an end left on a spool that has gone';
  if (S.ribbons.some(r => r.state === 'ready' && r.bends.length)) return 'a new ribbon that is bent already';
  if (S.score !== S.sky.pts * UNIT + S.early) return `score ${S.score}, sky ${S.sky.pts} and ${S.early}`;
  return '';
}
const masher = (seed, calm = 0) => {
  const r = dice(seed);
  let I = {},
    t = 0;
  return () => {
    if (--t <= 0) {
      const h = r() * 6.283,
        m = r() < 0.8 ? 1 : 0;
      t = 4 + r() * (20 + calm);
      I = { mx: Math.sin(h) * m, mz: Math.cos(h) * m, a: r() < 0.5, x: r() < 0.1, b: r() < 0.15, y: r() < 0.1 };
    }
    return I;
  };
};
{
  let why = '',
    tied = 0,
    lifts = 0;
  const S0 = Date.now?.() ?? 0;
  for (let k = 0; k < 8 && !why; k++) {
    const q = play({
      seed: k % 5,
      traits: [gifts[k % 11], gifts[(k * 3 + 1) % 11]],
      bots: [masher(k + 1, 40), k % 3 ? masher(k + 50, 90) : G.createBot(1)],
      watch: S => (why ||= check(S)),
      secs: 600, // some take their time to find the first spool
    });
    tied += q.S.finished;
    lifts += q.S.lifts;
    if (!q.S.over && !q.S.waiting) why ||= 'the night never ended';
  }
  ok(
    'eight nights of random buttons break nothing',
    !why,
    why || `${tied} ribbons, ${lifts} lifts, ${((Date.now() - S0) / 1000).toFixed(0)} s`,
  );
}

// ---- the same night twice, and what is shown is what counts
{
  const run = () => {
    let s = '';
    const q = play({
      traits: ['bee', 'koda'],
      bots: [masher(5, 60), G.createBot(1)],
      watch: S => S.tick % 60 || (s += S.players.map(p => p.x + ',' + p.z).join() + S.score),
    });
    return s + q.S.score;
  };
  ok('the same buttons give the same night', run() === run());
  let wrong = 0,
    n = 0,
    was = null;
  for (let seed = 0; seed < 4; seed++)
    play({
      seed,
      watch: (S, E) => {
        for (const e of E)
          if (e.type === 'finished' && was?.[e.r] !== undefined && !E.some(q => q.type === 'back')) {
            n++;
            // the other player can finish a ribbon in the same tick
            if (was[e.r] !== e.gain && E.filter(q => q.type === 'finished').length < 2) wrong++;
          }
        was = Object.fromEntries(S.previews.map(v => [v.ribbon, v.gain]));
      },
    });
  ok('the preview promises exactly what the knot pays', !wrong && n > 25, `${n - wrong} of ${n}`);
}

// ---- lifting costs nothing
{
  const S = G.create({});
  play({ lesson: S, bots: walkers(PLAN, { bell: false }), secs: 110 });
  const was = S.score,
    list = laid(S);
  let same = 0;
  for (const r of S.ribbons)
    for (const e of [0, 1]) {
      const c = copyOf(r),
        E = c.ends[e],
        o = c.ends[1 - e],
        home = { x: E.x, z: E.z, post: E.post };
      // half a metre towards the other end, and back
      const n = r.path[e ? r.path.length - 2 : 1],
        d = len(n, E);
      moveEnd(S.posts, c, e, E.x + ((n.x - E.x) / d) * 0.6, E.z + ((n.z - E.z) / d) * 0.6);
      tieEnd(S.posts, c, e, home, home.post);
      const path = pathOf(S.posts, c);
      if (
        o &&
        skyOf(
          S.posts,
          S.rugs,
          list.map(q => (q.id === r.id ? { ...q, path } : q)),
        ).pts *
          UNIT ===
          was
      )
        same++;
    }
  ok('lifted and tied again at the same post, it is worth the same', same === 16, `${same} of 16`);
  // for real: hold A at an end, let the button go, press X to put it back
  const p = S.players[0],
    E = S.ribbons[0].ends[0],
    n = S.ribbons[0].path[1],
    d = len(n, E);
  Object.assign(p, { x: E.x + ((n.x - E.x) / d) * 0.7, z: E.z + ((n.z - E.z) / d) * 0.7 });
  const go = (I, k) => {
    for (let t = 0; t < k; t++) G.step(S, [I, {}]);
  };
  go({}, 90);
  go({ a: true }, 40);
  const up = !!p.end && S.score === was;
  go({ a: true }, 60);
  const kept = !!p.end; // still holding A from the lift must not tie it down again
  go({ mx: 0.5, mz: 0.3 }, 30);
  go({}, 5);
  go({ x: true }, 2);
  ok(
    'lift with A, put it back with X, and the score never moved',
    up && kept && !p.end && S.score === was && S.ribbons[0].state === 'done',
  );
}

// ---- how far it goes
{
  const S = G.create({}),
    I = [{}, {}],
    go = (q, secs = 6) => {
      for (let t = 0; t < secs * 60; t++) {
        const p = S.players[0],
          u = steer(S, p, q);
        if (dist(p, q) < 0.2) return true;
        G.step(S, [{ mx: u.x, mz: u.z }, I[1]]);
      }
      return false;
    };
  go({ x: STANDS[0].x + 0.85, z: STANDS[0].z });
  G.step(S, [{ a: true }, {}]);
  ok('the clock waits for the first ribbon', S.time === 0 || S.time < 0.05);
  const held = !!S.players[0].end;
  go({ x: 8.9, z: 5 });
  G.step(S, [{ mx: 1, mz: 0.7 }, {}]);
  const r = S.ribbons[0];
  ok('one person can take an end across the garden alone', held && r.length > 12, r.length.toFixed(1) + ' m');
  // with the far end tied in one corner the ribbon runs out before the other corner, and lets you walk round
  Object.assign(r.ends[1], { at: 'post', post: 0, x: POSTS[0].x, z: POSTS[0].z });
  r.bends = [];
  go({ x: 6, z: 5 }, 3);
  go({ x: 9, z: 5 }, 3);
  // a post is close by all along the edge there, so listen the whole way
  let said = false;
  for (let t = 0; t < 120; t++) {
    G.step(S, [{ mx: 1, mz: t < 60 ? 0.4 : -0.5 }, {}]);
    said ||= S.players[0].lines.some(l => /as far/.test(l.say));
  }
  const x = S.players[0].x;
  for (let t = 0; t < 90; t++) G.step(S, [{ mx: -0.2, mz: -1 }, {}]);
  ok(
    'it stops at its full length, says so, and still lets you walk round',
    said && r.length < 16.7 && Math.hypot(S.players[0].x - x, S.players[0].z - 5) > 2,
    r.length.toFixed(2) + ' m',
  );
}

// ---- helpers
const scores = [];
{
  let still = 0,
    why = '',
    slow = 0;
  for (let seed = 0; seed <= 12; seed++) {
    const q = play({ seed, watch: S => S.tick % 5 || (why ||= check(S)) });
    scores.push(q.S.score);
    still = Math.max(still, q.still);
    slow = Math.max(slow, q.slow);
    if (q.S.finished < 8) why ||= 'ribbons left over on night ' + seed;
  }
  const mid = scores.slice().sort((a, b) => a - b)[6];
  ok('two helpers finish the regular night and twelve others', !why, why || scores.join(' '));
  ok(
    'and play them decently, without a perfect one',
    mid > 2700 && mid < 5100 && Math.min(...scores) > 1800 && scores[0] < TARGET.lantern,
    'middle ' + mid,
  );
  ok('no helper stands about', still < 5, still.toFixed(1) + ' s');
  ok('thinking never holds up the game', slow < 120, slow.toFixed(0) + ' ms at most');
}
{
  // somebody who takes one end and then stands there; one who wanders; one who mashes; one who never starts
  const people = {
    'stands holding an end': () => starts(() => () => ({})),
    wanders: () => starts(() => S => ({ mx: Math.sin(S.tick / 90), mz: Math.cos(S.tick / 70) })),
    'mashes buttons': () => starts(() => masher(9)),
  };
  for (const easy of [false, true])
    for (const [who, f] of Object.entries(people)) {
      let why = '',
        still = 0,
        worst = 0;
      const q = play({
        bots: [f(), G.createBot(1, easy ? EASY : {})],
        watch: S => {
          why ||= check(S);
          const p = S.players[1];
          still = p.speed > 0.3 || p.work ? 0 : still + 1 / 60;
          worst = Math.max(worst, still);
        },
      });
      ok(
        `${easy ? 'the easy' : 'a keen'} helper keeps going beside somebody who ${who}`,
        !why && q.S.finished >= 7 && worst < 7,
        why || `${q.S.finished} ribbons, ${q.S.score} points, still for ${worst.toFixed(1)} s`,
      );
    }
  // a partner, not a carry: about one star beside somebody who does nothing, and a real help to somebody who plays
  const nights = [0, 1, 2, 3],
    beside = (one, two) => nights.map(seed => play({ seed, bots: [one(seed), two(seed)] }).S.score),
    first = seed => aimer(0, { seed: seed + 1, react: 1, think: 4, after: 'stay' }),
    easy = () => G.createBot(1, EASY),
    idle = [...beside(() => starts(() => () => ({})), easy), ...beside(oneKnot, easy)],
    sum = l => l.reduce((a, b) => a + b, 0) / l.length,
    pair = sum(beside(first, easy)),
    solo = sum(beside(first, () => () => ({})));
  ok(
    'beside somebody idle the easy helper earns one star and not two',
    idle[0] >= TARGET.one && Math.max(...idle) < TARGET.two,
    idle.join(' '),
  );
  ok(
    'beside somebody who plays it is a real help',
    pair > solo + 300 && pair > sum(idle) * 1.5,
    `${pair.toFixed(0)} together, ${solo.toFixed(0)} alone`,
  );
  const S = G.create({});
  const q = play({ lesson: S, bots: [() => ({}), G.createBot(1)], secs: 60 });
  ok(
    'a helper never starts the clock, but does not stand still either',
    S.waiting && S.time === 0 && q.S.players[1].stats.dist > 25,
  );
}

more(ok);

// ---- how good a night can be
{
  const q = play({ bots: walkers(PLAN, { wobble: 0.6, slow: 1 }) });
  ok(
    'the best plan on paper can be walked, unsteady paws and all',
    q.S.score >= TARGET.lantern,
    `${q.S.score} in ${q.S.time.toFixed(0)} s`,
  );
  const lines = allLines(),
    easy = lines.filter(l => l.ids.length <= 3);
  let low = 9999,
    at = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const night = nightOf(seed),
      r = dice(seed),
      go = () =>
        anneal(rugsOf(night), night.colors, lines, greedy(rugsOf(night), night.colors, easy, 12, r).picks, 1500, r)
          .pts * UNIT;
    let got = 0;
    for (let k = 0; k < 9 && got < TARGET.three; k++) got = Math.max(got, go());
    if (got < low) [low, at] = [got, seed];
  }
  ok(
    'twenty other nights each have a plan worth three stars',
    low >= TARGET.three,
    `looking stops at three stars; the lowest: ${low}, night ${at}`,
  );
  const night = nightOf(0),
    r = dice(2),
    each = Array.from({ length: 4 }, () => greedy(rugsOf(night), night.colors, easy, 1e9, r).pts),
    whole = Array.from(
      { length: 6 },
      () =>
        anneal(rugsOf(night), night.colors, lines, greedy(rugsOf(night), night.colors, easy, 12, r).picks, 6000, r).pts,
    );
  ok(
    'planning the whole night beats the best next ribbon',
    Math.max(...whole) > Math.max(...each),
    `${Math.max(...whole)} against ${Math.max(...each)}`,
  );
}

// ---- something new to look forward to
{
  let last = 0,
    long = 0;
  const { S } = play({
    bots: [0, 1].map(i => aimer(i, { seed: 2, after: 'stay' })),
    watch: (S, E) =>
      E.forEach(e => {
        if (!/^(spool|pairComes|finished)$/.test(e.type) || S.over) return;
        long = Math.max(long, S.time - last);
        last = S.time;
      }),
  });
  ok(
    'even a quick couple has something new till well into the night, and time to mend after it',
    long < 25 && last > S.dayLength * 0.55 && last < S.dayLength * 0.75,
    `never more than ${long.toFixed(0)} s apart, the last at ${last.toFixed(0)} of ${S.dayLength}`,
  );
}

// ---- gifts
{
  const run = t => [0, 3].reduce((n, seed) => n + play({ seed, traits: [t, t] }).S.score, 0) / 2,
    plain = (scores[0] + scores[3]) / 2,
    l = ['crumpet', 'sunny', 'juniper', 'pj'].map(t => [t, Math.round(run(t) - plain)]);
  ok(
    'no gift that counts here runs away with the night',
    l.every(q => q[1] < 160),
    l.map(q => q.join(' ')).join(', '),
  );
}

// ---- the lesson
const pupil = i => C => {
  const S = C.S,
    p = S.players[i],
    I = { mx: 0, mz: 0 };
  if (p.work) return { a: true };
  const t = C.now?.marks[0];
  const go = (q, stop) => {
    if (dist(p, q) <= stop) return true;
    const u = steer(S, p, q);
    I.mx = u.x;
    I.mz = u.z;
    return false;
  };
  if (!t) {
    // told to tie: any post will do
    if (p.end) {
      const far = S.ribbons[p.end.r].ends[1 - p.end.e].post,
        q = S.posts.filter((_, k) => k !== far).sort((a, b) => dist(p, a) - dist(p, b))[0];
      if (go(q, 0.7)) I.a = S.tick % 16 < 8;
    }
    return I;
  }
  if (C.now.marks[0].p >= 0 && C.now.marks[0].p !== i) return I; // meant for the other one
  if (C.now.key === 'bend' && p.end) {
    const a = S.tick / 60;
    go({ x: t.x + Math.sin(a) * 1.5, z: t.z + Math.cos(a) * 1.5 }, 0.05);
    return I;
  }
  if (go(t, 0.85)) I.a = S.tick % 16 < 8;
  return I;
};
{
  // the other one takes the second red end and then just stands there
  const C = G.lesson({ people: [0, 1], tricks: ['ribbon'], traits: [] }),
    a = pupil(0),
    b = C => {
      const S = C.S,
        p = S.players[1],
        q = S.stands[0];
      if (p.end || !S.players[0].end || S.ribbons[0].ends.some(e => e.at === 'post')) return {};
      const u = steer(S, p, q);
      return dist(p, q) < 1 ? { a: S.tick % 16 < 8 } : { mx: u.x, mz: u.z };
    };
  let t = 0,
    both = false;
  for (; t < 60 * 120 && !C.done; t++) {
    C.before();
    G.step(C.S, [a(C), b(C)]);
    C.after(C.S.events);
    C.S.events.length = 0;
    both ||= C.S.players.every(p => p.end);
  }
  ok(
    'the lesson goes on beside somebody who holds an end and does nothing',
    C.done && both,
    `${(t / 60).toFixed(0)} s`,
  );
}
for (const [name, people, two] of [
  ['alone', [0], false],
  ['with the other one looking on', [0, 1], false],
  ['together', [0, 1], true],
]) {
  const C = G.lesson({ people, tricks: ['ribbon'], traits: [] });
  let t = 0,
    long = 0;
  const f = [pupil(0), pupil(1)];
  for (; t < 60 * 200 && !C.done; t++) {
    C.before();
    G.step(C.S, [f[0](C), two ? f[1](C) : {}]);
    C.after(C.S.events);
    C.S.events.length = 0;
    long = Math.max(long, (C.now?.text || '').split(' ').length);
  }
  ok(
    `the lesson can be finished ${name}`,
    C.done && t < 60 * 75 && long <= 18,
    C.done
      ? `${(t / 60).toFixed(0)} s, longest text ${long} words`
      : `stuck at ${C.now?.key}, ${JSON.stringify(C.now?.marks)} ${JSON.stringify(C.S.players.map(p => [p.x, p.z, p.end, p.spot]))} ${C.S.finished}`,
  );
}
{
  let done = 0,
    alone = 0;
  for (let k = 0; k < 8; k++) {
    const C = G.lesson({ people: [0, 1], tricks: ['ribbon'], traits: [] }),
      f = [masher(k + 70, 30), masher(k + 90, 30)];
    for (let t = 0; t < 60 * 150 && !C.done; t++) {
      C.before();
      G.step(
        C.S,
        f.map(q => q()),
      );
      C.after(C.S.events);
      C.S.events.length = 0;
      if (t % 1800 === 1799) C.skip();
      else alone = Math.max(alone, C.stage);
    }
    if (C.done) done++;
  }
  ok('random buttons and the skip button get through it too', done === 8, `${done} of 8`);
}

// ---- words
{
  let odd = '',
    n = 0;
  const words = q => {
    if (!q) return;
    n++;
    if (typeof q.text !== 'string' || /undefined|NaN|\{/.test(q.text) || q.text.split(' ').length > 16) odd = q.text;
  };
  const q = play({
      bots: [walkers(PLAN)[0], G.createBot(1)],
      watch: S => S.tick % 30 || [0, 1].forEach(i => words(G.hint(S, i))),
    }),
    T = G.tally(q.S);
  ok('hints make sense all night', !odd && n > 50, odd || n + ' hints');
  ok(
    'the last page adds up',
    T.lines.reduce((a, l) => a + l[1], 0) === q.S.score && T.lines.length <= 6 && T.left.length <= 3,
  );
  const e = G.tally(G.create({}));
  ok('even an empty night has a last page', e.lines.length === 3 && !/undefined/.test(JSON.stringify(e)));
  ok('energy stays between 0 and 1', G.energy(q.S) >= 0 && G.energy(q.S) <= 1);
  ok(
    'nobody is left holding a ribbon at the end',
    q.S.over && q.S.players.every(p => !p.end) && lengthOf(q.S.ribbons[0].path) > 0,
  );
}
process.exit(bad ? 1 : 0);
