// The try-out of Ribbon Night with real key presses, from the title page on: SOLO=1 for one player.
// node tools/game.mjs tools/games/ribbon-tryout.mjs "manual&quality=0&garden=ribbon&all" 1280x720 ; it must end in mode "learnt"
export default async (p, shot) => {
  const ev = (f, a) => p.evaluate(f, a),
    mode = () => ev(() => __game.mode);
  const k = async (c, after = 0.3) => {
    await p.keyboard.down(c);
    await ev(() => __game.adv(0.05));
    await p.keyboard.up(c);
    await ev(a => __game.adv(a), after);
  };
  const solo = !!process.env.SOLO;
  await ev(() => localStorage.setItem('fluff.seenLearn', 'true'));
  await p.reload();
  await p.waitForFunction('window.__ready', null, { timeout: 60000 });
  await k('KeyF');
  await k(solo ? 'KeyR' : 'KeyJ');
  await k('Space');
  if (!solo) await k('Enter');
  await p.waitForTimeout(800);
  await ev(() => __game.adv(1));
  if ((await mode()) === 'garden') {
    await k('Space', 1);
    await p.waitForTimeout(700);
    await ev(() => __game.adv(1));
  }
  console.log('mode', await mode(), await ev(() => document.querySelector('.menu')?.innerText));
  if ((await mode()) === 'plan') {
    await k('KeyR');
  }
  await k('KeyF', 1.5);
  console.log('mode', await mode(), await ev(() => JSON.stringify([!!__game.prac, __game.prac?.now])));
  await ev(() => {
    const set = (c, v) => dispatchEvent(new KeyboardEvent(v ? 'keydown' : 'keyup', { code: c, bubbles: true }));
    let held = {};
    const key = (c, v) => {
      if (!!held[c] !== !!v) {
        held[c] = v;
        set(c, v);
      }
    };
    window.__log = [];
    let ang = 0,
      n = 0,
      last = '';
    window.__run = sec => {
      for (let f = 0; f < sec * 60; f++, n++) {
        const C = __game.prac;
        if (!C || __game.mode !== 'play') break;
        const now = C.now;
        if (!now) break;
        const S = C.S,
          q = S.players[0];
        if (now.key !== last) {
          last = now.key;
          window.__log.push([
            now.key,
            +(n / 60).toFixed(1),
            now.text,
            now.marks[0] && [now.marks[0].x, now.marks[0].z],
          ]);
        }
        const m = now.marks[0];
        let oth = q.end ? S.ribbons[q.end.r].ends[1 - q.end.e].post : -9;
        let np = S.posts
          .filter((_, id) => id !== oth)
          .sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0];
        let tx = m?.x ?? np.x,
          tz = m?.z ?? np.z,
          a = false,
          stop = 0.8;
        if (now.key === 'bend') {
          if (m && q.end) {
            if (Math.hypot(q.x - m.x, q.z - m.z) < 1.8) ang += 0.025;
            tx = m.x + Math.cos(ang) * 1.2;
            tz = m.z + Math.sin(ang) * 1.2;
            stop = 0.1;
          }
        }
        const d = Math.hypot(tx - q.x, tz - q.z);
        let mx = d > stop ? (tx - q.x) / d : 0,
          mz = d > stop ? (tz - q.z) / d : 0;
        if (d > stop && q.speed < 1) {
          const x = mx;
          mx = mx * 0.3 - mz;
          mz = mz * 0.3 + x;
        }
        if (now.key === 'take') a = d < 1 && n % 30 < 6;
        if (now.key === 'tie') {
          if (!q.end) a = d < 1 && n % 40 < 6;
          else a = q.spot !== null && d < 1;
        }
        if (now.key === 'cross') {
          a = d < 1 && (q.end ? q.spot !== null : n % 40 < 6);
          if (!q.end && q.pick) a = true;
        }
        if (now.key === 'lift') a = d < 1;
        key('KeyW', mz < -0.38);
        key('KeyS', mz > 0.38);
        key('KeyA', mx < -0.38);
        key('KeyD', mx > 0.38);
        key('KeyF', a);
        __game.adv(1 / 60);
      }
      return {
        m: __game.mode,
        key: __game.prac?.now?.key,
        stage: __game.prac?.stage,
        p: [+__game.S.players[0].x.toFixed(1), +__game.S.players[0].z.toFixed(1)],
        end: __game.S.players[0].end,
        spot: __game.S.players[0].spot,
      };
    };
  });
  const t0 = Date.now();
  let r,
    n = 0,
    seen = {};
  while (Date.now() - t0 < 40000) {
    r = await ev(() => __run(3));
    if (r.key && !seen[r.key]) {
      seen[r.key] = 1;
      await ev(() => __game.adv(0.3));
      await shot('ribbon-try-' + r.key);
    }
    if (r.m !== 'play' || ++n > 40) break;
  }
  console.log(JSON.stringify(r));
  console.log(JSON.stringify(await ev(() => window.__log)));
  console.log(
    await ev(() => {
      const S = __game.S;
      return JSON.stringify({
        now: __game.prac?.now,
        rib: S.ribbons
          .slice(0, 4)
          .map(r => [
            r.id,
            r.color,
            r.state,
            r.ends.map(e => e.at + e.post),
            r.bends.map(b => b.post),
            r.length.toFixed(1),
          ]),
        q: [S.players[0].stuck, S.players[0].lines],
        stands: S.stands.map(s => s.ribbon),
        stars: S.sky.stars.length,
      });
    }),
  );
  console.log('end mode', await mode(), await ev(() => document.querySelector('.menu')?.innerText || ''));
  await ev(() => __game.adv(1.5));
  await shot('ribbon-try-end');
};
