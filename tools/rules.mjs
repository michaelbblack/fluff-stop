import { LEVEL as LV } from '../src/level.js';
// focused checks for rules that were once wrong
import { cap, createSim, step, canPour } from '../src/sim.js';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
const N = {},
  run = (S, a = N, b = N, n = 1) => {
    while (n--) step(S, [a, b]);
  };
const guest = (S, o) => {
  run(S, N, N, 2);
  const g = S.guests[0];
  Object.assign(g, o);
  return g;
};
{
  const S = createSim();
  const g = guest(S, { scent: 'mint' });
  S.pools[0].seats[0] = g.id;
  Object.assign(g, { state: 'soak', pool: 0, spot: 0, x: -3.25, z: -3.3, cushion: -1 });
  ok('wrong fizz refused while someone waits', !canPour(S, 0, 'yuzu') && canPour(S, 0, 'mint'));
  S.pools[1].scent = 'lavender';
  ok('empty scented pool can change', canPour(S, 1, 'mint'));
}
{
  const S = createSim();
  const g = guest(S, { scent: null });
  S.pools[0].seats[0] = g.id;
  Object.assign(g, { state: 'ready', soaked: true, glow: 3, pool: 0, spot: 0, x: -3.25, z: -3.3, cushion: -1 });
  S.pools[0].scent = 'yuzu';
  const p = S.players[0];
  p.x = -2.6;
  p.z = -1.8;
  p.heading = Math.PI;
  run(S);
  run(S, { a: 1 });
  ok('plain guest leaves, fizz stays', g.state === 'out' && S.pools[0].scent === 'yuzu');
}
{
  const S = createSim();
  run(S, N, N, 2);
  const p = S.players[0];
  p.x = -7.4;
  p.z = -2.75;
  p.heading = 0;
  p.item = { kind: 'herb', type: 'mint' };
  run(S, { mz: 1 }, N, 5);
  run(S, { mz: 1, a: 1 }, N, 30);
  ok('holding A keeps working', p.work?.kind === 'press');
  const x = p.x,
    z = p.z;
  run(S, { mz: -1, a: 1 }, N, 30);
  ok('pulling away with A held goes nowhere', p.work && Math.hypot(p.x - x, p.z - z) < 0.01 && p.strain > 0.3);
  const done = S.mortars.find(m => m.item).p;
  run(S, { mz: -1 }, N, 20);
  ok('letting go frees you', !p.work && p.z < z - 0.5);
  run(S, N, N, 300);
  ok('and the job waits just as far along', done > 0.1 && Math.abs(S.mortars.find(m => m.item).p - done) < 0.01);
  p.x = x;
  p.z = z;
  p.heading = 0;
  run(S);
  run(S, { a: 1 }, N, 600);
  ok('holding again finishes it', p.item?.kind === 'fizz');
}
{
  const S = createSim();
  S.tapWork = true;
  run(S, N, N, 2);
  const p = S.players[0];
  Object.assign(p, { x: -7.4, z: -2.75, heading: 0, item: { kind: 'herb', type: 'mint' } });
  run(S);
  run(S, { a: 1 });
  run(S, N, N, 60);
  ok('one-press setting: carries on by itself', p.work?.kind === 'press');
  run(S, { mz: -1 }, N, 3);
  ok('one-press setting: walking away stops', !p.work);
}
{
  const S = createSim();
  const g = guest(S, { species: 'bunny', soaked: true, wet: 1, state: 'mat', spot: 0, x: 5, z: -1.7, cushion: -1 });
  S.mats[0] = g.id;
  const p = S.players[0];
  p.x = 5;
  p.z = -0.9;
  p.heading = Math.PI;
  p.item = { kind: 'towel', type: 'damp' };
  S.pegs[0] = { state: 'empty', p: 0 };
  run(S);
  run(S, { x: 1 });
  ok('damp towel is not tossed at a wet guest', p.item?.type === 'damp' && S.events.some(e => e.type === 'hint'));
}
{
  const S = createSim();
  const g = guest(S, { state: 'follow', leader: 0, cushion: -1 });
  const [p, o] = S.players;
  o.x = p.x + 1;
  o.z = p.z;
  S.hipawCd = 10;
  run(S);
  run(S, { y: 1 });
  ok('Y beside partner keeps the parade', g.state === 'follow');
}
{
  let good = 0,
    tot = 0;
  for (const dir of [1, -1])
    for (let z = -4.4; z < 5; z += 0.2) {
      if (Math.abs(z + 1) < 1 || Math.abs(z - 3.3) < 1) continue;
      const S = createSim();
      const p = S.players[0];
      run(S, N, N, 2);
      p.x = 3.2 - dir * 1;
      p.z = z;
      run(S);
      if (Math.abs(p.x - (3.2 - dir)) > 0.25) continue;
      tot++;
      run(S, { mx: dir, b: 1 });
      run(S, { mx: dir }, N, 40);
      if ((p.x - 3.2) * dir > 0.5) good++;
      else console.log('  no hop', dir, z.toFixed(1));
    }
  ok(`hops land ${good}/${tot}`, good / tot > 0.9);
}
// the three named cats
const press = t => {
  const S = createSim({ roles: ['host', 'host'], traits: [t] });
  run(S, N, N, 2);
  const p = S.players[0];
  p.x = -7.4;
  p.z = -2.75;
  p.heading = 0;
  p.item = { kind: 'herb', type: 'mint' };
  run(S, { a: 1 });
  let n = 0;
  while (p.work && n < 999) {
    run(S, { a: 1 });
    n++;
  }
  return n;
};
{
  const a = press(),
    b = press('bee');
  ok(
    `Bee grinds much faster (${a} -> ${b} ticks)`,
    Math.abs(a / b - 1.6) < 0.05 && press('pj') > a && press('patches') > a,
  );
}
const pets = t => {
  const S = createSim({ traits: [t] });
  const a = guest(S, { state: 'idle', hearts: 1, x: 0, z: 3, cushion: -1 }),
    more = (id, x) => {
      const g = { ...a, id, x, log: {} };
      S.guests.push(g);
      return g;
    },
    b = more(91, 1.4),
    c = more(92, 5);
  const p = S.players[0];
  p.x = 0;
  p.z = 3.9;
  p.heading = Math.PI;
  run(S);
  run(S, { x: 1 });
  let n = 0;
  while (p.work && n < 999) {
    run(S, { x: 1 });
    n++;
  }
  return [n, a.hearts, b.hearts, c.hearts];
};
{
  const a = pets(),
    b = pets('pj'),
    c = pets('ranger');
  ok(
    `PJ pets twice as fast and cheers up neighbours (${a} -> ${b})`,
    a.slice(1).join() === '2,1,1' &&
      b.slice(1).join() === '2,2,1' &&
      Math.abs(a[0] / b[0] - 2) < 0.1 &&
      c[0] > 1.9 * a[0],
  );
}
const hop = t => {
  const S = createSim({ traits: [t] });
  run(S, N, N, 2);
  const p = S.players[0];
  p.x = 2.2;
  p.z = 1;
  run(S);
  run(S, { mx: 1, b: 1 });
  run(S, { mx: 1 }, N, 30);
  return [p.x > 3.2, p.buff > 2.5];
};
ok(
  'Kiko gets zoomies from a leap, others do not',
  hop('kiko').join() === 'true,true' && hop('bee').join() === 'true,false' && hop().join() === 'true,false',
);
// falling in: only by walking straight at the water for a moment, and only ever a short pause
{
  const at = (z, I, n, o = {}) => {
    const S = createSim();
    run(S, N, N, 2);
    const p = S.players[0];
    p.x = 2.2;
    p.z = z;
    Object.assign(p, o);
    const seen = {};
    let first = 0,
      back = 0;
    for (let k = 0; k < n; k++) {
      run(S, I);
      for (const e of S.events) {
        seen[e.type] ??= k;
      }
      S.events.length = 0;
      if (p.dip && !first) first = k;
      if (first && !p.dip && !back) back = k;
    }
    return { S, p, seen, first, back };
  };
  const a = at(1, { mx: 1 }, 45, { item: { kind: 'towel', type: 'dry' } });
  ok(`walking into the stream ends in a splash (${a.first} ticks)`, a.first > 15 && a.seen.dip);
  const b = createSim();
  run(b, N, N, 2);
  const q = b.players[0];
  q.x = 2.2;
  q.z = 1;
  q.item = { kind: 'towel', type: 'dry' };
  let t = 0;
  while (!q.dip && t++ < 99) run(b, { mx: 1 });
  t = 0;
  while (q.dip && t++ < 999) run(b, { mx: 1, a: 1 });
  ok(
    `out again after ${(t / 60).toFixed(1)} s, same bank, towel damp but still held`,
    t < 125 && q.x < 2.5 && q.item?.type === 'damp',
  );
  ok('sliding along the bank towards a bridge is safe', !at(1, { mx: 0.7, mz: 0.7 }, 200).seen.dip);
  ok(
    'a dash still leaps',
    (() => {
      const c = at(1, { mx: 1, b: 1 }, 20);
      return c.seen.hop !== undefined && !c.seen.dip && c.p.x > 3.2;
    })(),
  );
  ok('crossing by the bridge is safe', !at(-1, { mx: 1 }, 90).seen.dip);
}
// the other eight
const put = (p, x, z, h = 0) => {
  p.x = x;
  p.z = z;
  p.heading = h;
};
const peg = t => {
  const S = createSim({ traits: [t] });
  run(S, N, N, 2);
  const p = S.players[0];
  S.pegs[0] = { state: 'empty', p: 0 };
  put(p, 4.9, -3.5, Math.PI);
  p.item = { kind: 'towel', type: 'damp' };
  run(S);
  run(S, { a: 1 });
  let n = 0;
  while (S.pegs[0].state !== 'dry' && n < 9999) {
    run(S);
    n++;
  }
  return n;
};
ok(
  `Marmalade's towels dry three times as fast (${peg()} -> ${peg('marmalade')})`,
  Math.abs(peg() / peg('marmalade') - 3) < 0.05,
);
const photo = (t, crowner) => {
  const S = createSim({ traits: [t] });
  const g = guest(S, {
    state: 'mat',
    spot: 0,
    x: 5,
    z: -1.7,
    cushion: -1,
    soaked: true,
    wet: 0,
    hearts: 2,
    wantCrown: 'daisy',
  });
  S.mats[0] = g.id;
  const p = S.players[0];
  if (crowner) {
    put(p, 5, -0.9, Math.PI);
    p.item = { kind: 'crown', type: 'daisy' };
    run(S);
    run(S, { a: 1 });
    run(S);
  }
  S.mats[0] = null;
  Object.assign(g, { state: 'spot', spot: 0, x: 5.8, z: 2.1 });
  S.photo.spots[0] = g.id;
  put(p, 6.9, 3.7);
  p.item = null;
  run(S);
  run(S, { a: 1 });
  run(S, N, N, 200);
  return [S.served[0]?.parts.gift, S.served[0]?.hearts];
};
ok(`Ranger's photos score 20 extra (${photo()} -> ${photo('ranger')})`, photo()[0] === 0 && photo('ranger')[0] === 20);
ok(
  `Patches's crowns mend a heart and score 20 (${photo(null, 1)} -> ${photo('patches', 1)})`,
  photo(null, 1).join() === '0,2' && photo('patches', 1).join() === '20,3',
);
const calm = (t, x) => {
  const S = createSim({ traits: [t] });
  const g = guest(S, { species: 'bunny', state: 'idle', cushion: -1, x: 0, z: 3 });
  put(S.players[0], x, 3);
  let n = 0;
  while (g.hearts === 3 && n < 9999) {
    run(S);
    n++;
  }
  return n;
};
ok(
  `guests near Juniper wait longer (${calm(null, 1)} -> ${calm('juniper', 1)}, far away ${calm('juniper', 7)})`,
  calm('juniper', 1) > 2 * calm(null, 1) && calm('juniper', 7) === calm(null, 1),
);
const fetch = t => {
  const S = createSim({ traits: [t, t] });
  run(S, N, N, 2);
  const [p, o] = S.players;
  put(p, -6, 3.7, Math.PI / 2);
  put(o, 7, 3.7);
  p.item = { kind: 'herb', type: 'mint' };
  run(S);
  run(S, { x: 1 });
  run(S, N, N, 90);
  return [o.item?.type === 'mint', o.buff > 1.5];
};
ok(
  `Sunny throws across the garden and zooms on a catch (${fetch()} -> ${fetch('sunny')})`,
  fetch().join() === 'false,false' && fetch('sunny').join() === 'true,true',
);
const herd = t => {
  const S = createSim({ roles: ['runner', 'runner'], traits: [t] });
  const g = guest(S, { species: 'capybara', state: 'follow', leader: 0, cushion: -1, x: -6, z: 3.8 });
  const p = S.players[0];
  put(p, 1.6, 3.8);
  p.trail = [];
  run(S, N, N, 60);
  return g.x + 6;
};
ok(
  `Crumpet's guests trot faster (${herd().toFixed(1)} -> ${herd('crumpet').toFixed(1)} m)`,
  Math.abs(herd('crumpet') / herd() - 1.5) < 0.05,
);
const dashes = t => {
  const S = createSim({ traits: [t] });
  run(S, N, N, 2);
  put(S.players[0], -5, 3);
  let n = 0;
  for (let k = 0; k < 300; k++) {
    run(S, { b: k % 2 });
    n += S.events.filter(e => e.type === 'dash').length;
    S.events.length = 0;
  }
  return n;
};
{
  // Cocoa swims over where others would climb back out; Marmalade's guests dry alone; Crumpet leads one more; nobody dozes beside Juniper
  const swim = t => {
    const S = createSim({ traits: [t] });
    run(S, N, N, 2);
    const p = S.players[0];
    put(p, 2.2, 1);
    p.item = { kind: 'towel', type: 'dry' };
    let k = 0;
    while (!p.dip && k++ < 99) run(S, { mx: 1 });
    while (p.dip && k++ < 400) run(S);
    return [p.x > 3.2, p.item.type].join();
  };
  ok(`Cocoa swims across (${swim()} -> ${swim('cocoa')})`, swim() === 'false,damp' && swim('cocoa') === 'true,dry');
  const sun = t => {
    const S = createSim({ traits: [t] }),
      m = LV.mats[0];
    const g = guest(S, {
      species: 'bunny',
      soaked: true,
      wet: 1,
      state: 'follow',
      leader: 0,
      cushion: -1,
      x: m.x,
      z: m.z + 1.4,
    });
    put(S.players[0], m.x, m.z + 0.8, Math.PI);
    run(S);
    run(S, { a: 1 });
    run(S, N, N, 60 * 14);
    return g.state === 'mat' && g.wet === 0;
  };
  ok('Marmalade’s guests dry by themselves, others wait for a towel', sun('marmalade') && !sun());
  const nap = t => {
    const S = createSim({ traits: [t] }),
      s = LV.pools[0].seats[0];
    const g = guest(S, {
      species: 'bunny',
      soaked: true,
      state: 'ready',
      glow: 0,
      pool: 0,
      spot: 0,
      x: s.x,
      z: s.z,
      cushion: -1,
    });
    S.pools[0].seats[0] = g.id;
    put(S.players[0], LV.pools[0].door.x, LV.pools[0].door.z);
    run(S, N, N, 60 * 20);
    return !!g.asleep;
  };
  ok('nobody nods off beside Juniper', nap() && !nap('juniper'));
  const S = createSim({ roles: ['runner', 'runner'], traits: ['crumpet'] });
  ok('Crumpet leads three without the Host apron', cap(S.players[0]) === 3 && cap(S.players[1]) === 2);
}
ok(`Koda dashes more often (${dashes()} -> ${dashes('koda')} in 5 s)`, dashes('koda') > 1.7 * dashes());
const glow = t => {
  const S = createSim({ traits: [t] });
  const g = guest(S, { species: 'bunny', scent: null, state: 'follow', leader: 0, cushion: -1, x: -2.6, z: -1.2 });
  put(S.players[0], -2.6, -1.8, Math.PI);
  run(S);
  run(S, { a: 1 });
  let n = 0;
  while (g.state !== 'ready' && n < 9999) {
    run(S);
    n++;
  }
  n = 0;
  while (g.glow > 0 && n < 9999) {
    run(S);
    n++;
  }
  return n;
};
ok(`Cocoa's guests glow twice as long (${glow()} -> ${glow('cocoa')})`, Math.abs(glow('cocoa') / glow() - 2) < 0.05);
{
  const S = createSim();
  run(S, N, N, 60 * 90);
  const n = S.guests.length;
  ok(`nobody is swamped: ${n} guests after 90 s of doing nothing`, n === 3);
  S.served.length = 20;
  run(S, N, N, 60 * 90);
  ok(`and a quick pair fills up (${S.guests.length})`, S.guests.length > 3);
}
{
  // which button does what: A for every job, X never throws away what you meant to use
  const M = LV.mortars[0],
    at = (dz, item, inp) => {
      const S = createSim({});
      run(S, N, N, 2);
      const p = S.players[0],
        o = S.players[1];
      o.x = 8;
      o.z = 4;
      p.x = M.x;
      p.z = M.z - dz;
      p.heading = 0;
      p.item = item;
      run(S);
      run(S, inp);
      return S;
    };
  for (const b of ['a', 'x']) {
    const S = at(0.85, { kind: 'herb', type: 'mint' }, { [b]: 1 });
    ok(`${b.toUpperCase()} at the mortar starts grinding`, S.players[0].work?.kind === 'press' && !S.tosses.length);
  }
  {
    const S = at(1.5, { kind: 'herb', type: 'mint' }, { x: 1 });
    ok(
      'X just short of the mortar keeps hold of the herb',
      (S.players[0].item || S.players[0].work) && !S.tosses.length,
    );
  }
  for (const b of ['a', 'x']) {
    const S = createSim({});
    const g = guest(S, {
      species: 'bunny',
      soaked: true,
      wet: 1,
      state: 'mat',
      spot: 0,
      x: LV.mats[0].x,
      z: LV.mats[0].z,
      cushion: -1,
    });
    S.mats[0] = g.id;
    const p = S.players[0];
    p.x = g.x;
    p.z = g.z + 0.8;
    p.heading = Math.PI;
    p.item = { kind: 'towel', type: 'dry' };
    run(S);
    run(S, { [b]: 1 });
    ok(`${b.toUpperCase()} with a dry towel dries the guest`, p.work?.kind === 'towel');
  }
}
process.exit(f ? 1 : 0);
