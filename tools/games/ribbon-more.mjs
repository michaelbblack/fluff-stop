// More tests for Ribbon Night: two people at once, odd habits, first-timers. Run by ribbon.mjs.
import { createHints } from '../../src/hint.js';
import * as G from '../../src/games/ribbon/rules.js';
import { dice, dist } from '../../src/games/common.js';
import { moveEnd, tieEnd, tighten } from '../../src/games/ribbon/lines.js';
import { grab, layDown } from '../../src/games/ribbon/ends.js';
import { steer } from '../../src/games/ribbon/steer.js';
import { play } from './ribbon-play.mjs';
import { PLAN, walkers } from './ribbon-walk.mjs';
import { couples } from './ribbon-couple.mjs';
export const line = (ax, az, bx, bz) => ({
  ends: [
    { x: ax, z: az, post: -1 },
    { x: bx, z: bz, post: -2 },
  ],
  bends: [],
  near: [],
});
export function more(ok) {
  const put = (p, x, z) => Object.assign(p, { x, z, vx: 0, vz: 0 }),
    ticks = (S, n, a = {}, b = {}) => {
      const out = [];
      for (let t = 0; t < n; t++) {
        G.step(S, [a, b]);
        out.push(...S.events);
        S.events.length = 0;
      }
      return out;
    },
    stroll = (S, i, q, secs = 4) => {
      for (let t = 0; t < secs * 60 && dist(S.players[i], q) > 0.3; t++) {
        const u = steer(S, S.players[i], q),
          I = [{}, {}];
        I[i] = { mx: u.x, mz: u.z };
        ticks(S, 1, ...I);
      }
    },
    tiedUp = (plan = PLAN) => {
      const S = G.create({});
      play({ lesson: S, bots: walkers(plan, { bell: false }), secs: 110 });
      ticks(S, 100);
      return S;
    };
  {
    // both hold an end, one stands still: the ribbon must not jump, and stays inside its length
    let jump = 0,
      long = 0,
      bent = 0;
    for (let k = 0; k < 40; k++) {
      const S = G.create({}),
        r = dice(k + 3),
        q = S.stands[0],
        R = S.ribbons[0];
      put(S.players[0], q.x - 0.8, q.z);
      ticks(S, 1, { a: true });
      put(S.players[1], q.x + 0.8, q.z);
      ticks(S, 1, {}, { a: true });
      let was = R.length;
      for (let j = 0; j < 6; j++) {
        const to = { x: r() * 16 - 8, z: r() * 9 - 4.5 },
          i = j & 1;
        for (let t = 0; t < 180 && dist(S.players[i], to) > 0.3; t++) {
          const u = steer(S, S.players[i], to),
            I = [{}, {}];
          I[i] = { mx: u.x, mz: u.z };
          ticks(S, 1, ...I);
          jump = Math.max(jump, R.length - was);
          long = Math.max(long, R.length);
          bent = Math.max(bent, R.bends.length);
          was = R.length;
        }
      }
    }
    ok(
      'with an end each, the ribbon never jumps to a far post',
      jump < 1 && long < 16.8 && bent > 1,
      `${jump.toFixed(2)} m at most, ${long.toFixed(1)} m long`,
    );
  }
  {
    const r = line(-4, 0, 4, 0),
      one = [{ x: 0, z: 0.6 }];
    r.bends = [{ post: 0, side: 1 }];
    tighten(one, r);
    const slight = r.bends.length;
    r.bends = [{ post: 0, side: 1 }];
    one[0].z = 1;
    tighten(one, r);
    ok('a finished line pulls straight past a slight bend and keeps a real one', !slight && r.bends.length === 1);
  }
  {
    // an unsteady walk from either spool to a post, the other end tied: how often does something else catch?
    const S = G.create({});
    let n = 0,
      odd = 0;
    S.posts.forEach((a, k) =>
      S.posts.forEach((b, m) => {
        if (k === m || dist(a, b) > 15) return;
        for (const q of S.stands) {
          const r = dice(k * 14 + m),
            l = line(a.x, a.z, q.x, q.z),
            p = { ...q };
          l.ends[0].post = k;
          let off = 0;
          for (let t = 0; t < 900 && dist(p, b) > 0.8; t++) {
            if (t % 24 === 0) off = (r() - 0.5) * 0.7;
            const u = steer(S, p, b),
              h = Math.atan2(u.x, u.z) + off;
            p.x += Math.sin(h) * 0.073;
            p.z += Math.cos(h) * 0.073;
            moveEnd(S.posts, l, 1, p.x, p.z);
          }
          tieEnd(S.posts, l, 1, b, m);
          tighten(S.posts, l);
          n++;
          if (l.bends.length) odd++;
        }
      }),
    );
    ok('aim for a straight line and it nearly always comes out straight', odd < n * 0.1, `${n - odd} of ${n}`);
  }
  {
    const S = tiedUp(),
      [p, q] = S.players,
      E = S.ribbons[0].ends[0],
      open = S.bell.open;
    put(p, S.bell.x, S.bell.z + 0.6);
    put(q, E.x + 0.5, E.z + 0.5);
    ticks(S, 100);
    ticks(S, 20, { a: true });
    const e = ticks(S, 70, { a: true }, { a: true });
    ok(
      'the bell does not ring once somebody has lifted an end',
      open && !S.over && !!q.end && !e.some(k => k.type === 'rung'),
    );
  }
  {
    let n = 0,
      same = 0;
    const S = tiedUp(),
      p = S.players[0],
      r = dice(4);
    for (let k = 0; k < 24; k++) {
      const R = S.ribbons[k % 8],
        e = (k >> 3) & 1,
        was = S.score,
        lay = JSON.stringify(R.path);
      S.time = 60;
      put(S.players[1], 8.5, 5);
      put(p, R.ends[e].x, R.ends[e].z + 0.6);
      R.lifted = true;
      grab(S, p, R, e);
      for (let j = 0; j < 3; j++) stroll(S, 0, { x: r() * 16 - 8, z: r() * 9 - 4.5 });
      ticks(S, 2);
      ticks(S, 1, { x: true });
      n++;
      if (!p.end && S.score === was && JSON.stringify(R.path) === lay) same++;
    }
    ok('put back after any walk, a ribbon lies exactly as it did', same === n, `${same} of ${n}`);
  }
  {
    // one person carries an end about all night: the other one still gets every other ribbon and the bell
    const hog = S => {
      const p = S.players[0],
        q = S.stands[0];
      if (p.end) return { mx: Math.sin(S.time * 0.7), mz: Math.cos(S.time * 0.7) };
      const u = steer(S, p, q);
      return dist(p, q) < 0.9 ? { a: S.tick % 16 < 8 } : { mx: u.x, mz: u.z };
    };
    let quiet = 0,
      bell = false,
      done = 0;
    play({
      bots: [hog, G.createBot(1)],
      watch: S => {
        if (S.over) return;
        if (S.tick % 30 === 0 && !G.hint(S, 1)) quiet++;
        bell ||= S.bell.open;
        done = S.finished;
      },
    });
    ok(
      'somebody who never ties their end does not hold up the other one',
      done === 7 && bell && !quiet,
      `${done} ribbons beside it`,
    );
  }
  {
    const S = G.create({}),
      h = createHints(),
      q = S.stands[0],
      p = S.players[0];
    put(p, q.x - 0.8, q.z);
    ticks(S, 1, { a: true });
    stroll(S, 0, { x: -3, z: -1 });
    const say = p.lines.map(l => l.say || l.label).join();
    ticks(S, 60);
    const back = p.lines.some(l => l.b === 'x');
    let shown = 0;
    for (let t = 0; t < 600; t++) {
      ticks(S, 1);
      if (h.update(S, 1 / 60, [true, true], true)[0]?.text) shown++;
    }
    ok('somebody standing about with an end is told where to take it', /post/.test(say) && back && shown > 200, say);
    ok('and the rugs that want that color are marked', S.rugs.some(k => k.wanted) && S.rugs.some(k => !k.wanted));
  }
  {
    let twice = 0;
    for (let seed = 0; seed <= 10; seed++) {
      const S = G.create({ seed }),
        q = S.stands[0];
      put(S.players[0], q.x - 0.8, q.z);
      ticks(S, 1, { a: true });
      put(S.players[1], q.x + 0.8, q.z);
      ticks(S, 1, {}, { a: true });
      const [a, b] = [0, 1].map(i => G.hint(S, i));
      if (!S.players[1].end || (a.x === b.x && a.z === b.z)) twice++;
    }
    ok('an end each, a post each in the hints', !twice);
    {
      // one free end and one new spool: the nearer one gets the end, and with nothing else out only one is sent
      const S = G.create({ seed: 0 }),
        [a, b] = S.players;
      put(a, S.stands[0].x - 0.8, S.stands[0].z);
      ticks(S, 1, { a: true });
      stroll(S, 0, S.posts[3]);
      ticks(S, 50, { a: true });
      ticks(S, 60);
      put(a, -5.6, 1);
      put(b, -1, 2);
      const l = [0, 1].map(i => G.hint(S, i));
      S.stands[1].ribbon = -1;
      const m = [0, 1].map(i => G.hint(S, i));
      ok(
        'two people are never sent to the same end',
        l.every(q => /^Take/.test(q.text)) && l[0].x !== l[1].x && m.filter(q => /^Take/.test(q?.text)).length === 1,
        l.map(q => q.text).join(' / '),
      );
    }
    const late = plan => {
      const S = tiedUp(plan);
      let w = null;
      for (let t = 0; t < 12 && w?.act !== 'high'; t++) w = G.hint(S, 0); // it thinks for a moment
      return w?.act === 'high' ? w.text : '';
    };
    const poor = late([
        [0, 1],
        [9, 11],
        [2, 3],
        [10, 13],
        [4, 6],
        [11, 12],
        [3, 4],
        [8, 10],
      ]),
      good = late();
    ok('later on a hint points at an end to lift, or at the bell', /^Lift/.test(poor) && /bell/.test(good), poor);
  }
  {
    // A held down all the time, by somebody who does stop where they mean to
    const S = G.create({}),
      p = S.players[0],
      go = q => {
        for (let t = 0; t < 400 && dist(p, q) > 0.9; t++) {
          const u = steer(S, p, q);
          ticks(S, 1, { mx: u.x, mz: u.z, a: true });
        }
        ticks(S, 50, { a: true });
      };
    go(S.stands[0]);
    const took = !!p.end;
    go(S.posts[3]);
    ok(
      'never letting go of A still takes an end and ties it',
      took && !p.end && S.ribbons[0].ends.some(E => E.post === 3),
    );
    const M = G.create({});
    put(M.players[0], M.stands[0].x - 0.8, M.stands[0].z);
    ticks(M, 1, { a: true });
    stroll(M, 0, { x: -2.6, z: 1.6 });
    let n = 0;
    for (let t = 0; t < 600; t++) n += ticks(M, 1, { a: t % 20 < 10 }).filter(e => e.type === 'hint').length;
    ok('hammering A says so now and then, not all the time', n > 0 && n < 5, `${n} in 10 s`);
  }
  {
    // a red line, then gold across it well beside the rug of the sheep: they look at it and stay awake
    const S = G.create({}),
      lay = (r, a, b) => {
        S.ribbons[r].state = 'ready';
        layDown(S, S.ribbons[r], [a, b]);
      };
    lay(0, 2, 10);
    lay(1, 1, 8);
    const e = S.events.filter(q => q.type === 'close').length;
    S.events.length = 0;
    ticks(S, 90);
    ok(
      'a star in the right colors, just too far off, is looked at',
      e === 1 && S.rugs[2].closeT > 0 && !S.rugs[2].asleep,
    );
    const p = S.players[0],
      q = S.stands[0];
    S.ribbons[0].state = 'done';
    put(p, q.x - 0.8, q.z);
    const M = G.create({});
    put(M.players[0], M.stands[0].x - 0.8, M.stands[0].z);
    ticks(M, 1, { a: true });
    ticks(M, 5);
    const w = M.players[0],
      k = M.posts[6];
    put(w, k.x, k.z - 1.7);
    ticks(M, 60, { a: true });
    const said = w.lines.map(l => l.say).join();
    put(w, k.x, k.z - 1.2);
    ticks(M, 60, { a: true });
    ok('a step too far off says so, half a step ties', /closer/.test(said) && !w.end, said);
  }
  {
    // everybody ties whatever is nearest and runs for the bell
    const S = G.create({});
    S.ribbons.forEach(r => (r.state = 'done'));
    ticks(S, 1);
    const poor = S.bell.pts;
    S.sky = { ...S.sky, asleep: [0, 1, 2, 3] };
    ticks(S, 1);
    ok(
      'an early night pays only over a garden that is mostly asleep, and never much',
      S.bell.open && poor === 0 && S.bell.pts === 360,
    );
    const worst = [];
    for (const seed of [0, 2, 3]) {
      const q = couples(seed ? 7 : 12, () => G.create({ seed }));
      worst.push([Math.round(q.none * 100), Math.round(q.first), q.pts]);
    }
    ok(
      'couples who aim for a rug see somebody fall asleep, and soon',
      worst.every(q => q[0] <= 17 && q[1] < 40) && worst[0][0] <= 9,
      worst.map(q => `${q[0]}% never, ${q[1]} s, ${q[2]} points`).join('; '),
    );
  }
}
