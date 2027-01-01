import { createBot, HELPER } from '../src/bot.js';
import { createHints } from '../src/hint.js';
import { LEVEL as L, LEVEL as LV, SPAS, hooks, setLevel } from '../src/level.js';
// focused checks for rules that were once wrong
import './test-level.mjs';
import { admit, cap, createSim, step, canPour, pose, rate, RULES, SPECIES } from '../src/sim.js';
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
  Object.assign(g, { state: 'ready', soaked: true, pool: 0, spot: 0, x: -3.25, z: -3.3, cushion: -1 });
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
// Kiko's rump: a dash into each other sends both of them off, nobody is knocked anywhere, and then his hips rest
{
  const meet = (traits, by = 0, set = () => {}) => {
    const S = createSim({ traits });
    S.arriveIn = 1e9;
    run(S, N, N, 2);
    S.guests.length = 0;
    const [a, b] = S.players;
    Object.assign(a, { x: -1.6, z: 3.2, heading: Math.PI / 2 });
    Object.assign(b, { x: -0.3, z: 3.2, heading: -Math.PI / 2 });
    set(S, a, b);
    const at = S.players.map(p => p.x),
      seen = [];
    for (let k = 0; k < 40; k++) {
      const go = { mx: by ? -1 : 1, b: 1 };
      const on = !seen.includes('bump'); // let go of the stick when it happens
      run(S, by || !on ? N : go, by && on ? go : N);
      seen.push(...S.events.map(e => e.type));
      S.events.length = 0;
    }
    return { S, a, b, seen, moved: Math.abs(S.players[1 - by].x - at[1 - by]) };
  };
  const zoomed = r => r.a.buff > 6 && r.b.buff > 6,
    calm = r => r.moved < 0.3 && !r.a.knock && !r.b.knock;
  for (const [n, t, by] of [
    ['Kiko dashes', ['kiko', 'bee'], 0],
    ['his partner dashes', ['kiko', 'bee'], 1],
    ['he is player two', ['pj', 'kiko'], 0],
    ['two of him', ['kiko', 'kiko'], 0],
  ]) {
    const r = meet(t, by);
    ok(
      `hip bump, ${n}: zoomies for both, nobody knocked back (${r.moved.toFixed(2)} m)`,
      zoomed(r) && calm(r) && r.S.players.every(p => p.trait !== 'kiko' || p.rest > 12),
    );
  }
  const plain = meet(['bee', 'pj']);
  ok('anybody else still bounces', !(plain.a.buff > 0) && plain.moved > 0.4);
  const tired = meet(['kiko', 'bee'], 0, (S, a) => (a.rest = 5));
  ok('hips at rest: a soft bump and no zoomies', !(tired.a.buff > 0) && !(tired.b.buff > 0) && calm(tired));
  const busy = meet(['kiko', 'bee'], 0, (S, a, b) => {
    S.mortars[0].item = 'mint';
    S.tapWork = true;
    b.work = { kind: 'press', i: 0, x: b.x, z: b.z, from: 0 };
  });
  ok('a hip bump does not stop anybody’s work', busy.b.work?.kind === 'press' && busy.b.buff > 6);
  // at it for two minutes on end
  const S = createSim({ traits: ['kiko', 'bee'] });
  S.arriveIn = 1e9;
  let on = 0,
    bumps = 0,
    ready = 0;
  for (let k = 0; k < 7200; k++) {
    const [a, b] = S.players,
      dx = b.x - a.x,
      dz = b.z - a.z,
      d = Math.hypot(dx, dz) || 1;
    run(S, { mx: dx / d, mz: dz / d, b: k % 2 }, { b: 0 });
    for (const e of S.events) {
      if (e.type === 'bump' && e.zoom) bumps++;
      if (e.type === 'rump') ready++;
    }
    S.events.length = 0;
    if (b.buff > 0) on++;
  }
  ok(
    `dashing at each other all the time: ${bumps} real bumps in two minutes, zoomies ${Math.round(on / 72)}% of the time`,
    bumps >= 7 && bumps <= 9 && on < 7200 * 0.56 && ready >= bumps - 1,
  );
  const G = createSim({ traits: ['kiko'] }),
    g = guest(G, { state: 'idle', x: -0.4, z: 3.2 });
  Object.assign(G.players[0], { x: -1.6, z: 3.2, heading: Math.PI / 2, rest: 0 });
  G.players[1].x = -7;
  const polite = [];
  for (let k = 0; k < 12; k++) {
    run(G, { mx: 1, b: 1 });
    polite.push(...G.events.map(e => e.type));
    G.events.length = 0;
  }
  ok(
    'a guest in his way only hops aside, and his hips stay rested',
    polite.includes('excuse') && !polite.includes('bump') && !(G.players[0].rest > 0) && Math.abs(g.x + 0.4) < 1.2,
  );
  const speed = (job, t, o = {}) => rate({ trait: t, buff: 0, power: 0, ...o }, job);
  ok(
    'hands-on jobs wait for the zoomies',
    speed('press', 'kiko') < 1 &&
      speed('weave', 'kiko') < 1 &&
      speed('towel', 'kiko') < 1 &&
      speed('towel', 'kiko', { buff: 1 }) > 1.5,
  );
}
// Kiko's back: a ride for somebody small, and a second towel
{
  const walk = (traits, who, o = {}) => {
    const S = createSim({ traits });
    const g = guest(S, { state: 'follow', leader: 0, order: 1, species: who, scent: null, cushion: -1, x: 1.2, z: 1 });
    S.arriveIn = 1e9;
    Object.assign(S.players[0], { x: 1.9, z: 1, heading: Math.PI / 2 }, o);
    S.players[1].x = -7;
    return { S, g, p: S.players[0] };
  };
  const up = (t, who) => {
    const { S, g } = walk([t], who);
    run(S, N, N, 40);
    return g.ride === 1 && g.y > 0.4;
  };
  ok(
    'a bunny, a duck or a red panda rides on his back; nobody rides on anybody else',
    up('kiko', 'bunny') && up('kiko', 'duck') && up('kiko', 'panda') && !up('bee', 'bunny'),
  );
  ok('sheep and capybaras walk', !up('kiko', 'sheep') && !up('kiko', 'capybara'));
  {
    const { S, g, p } = walk(['kiko'], 'bunny');
    run(S, N, N, 40);
    for (let k = 0; k < 30; k++) run(S, { mx: 1, b: k === 0 });
    ok('the rider leaps the stream with him', p.x > 3.2 && g.ride === 1 && Math.abs(g.x - p.x) < 0.6);
  }
  {
    const { S, g, p } = walk(['kiko'], 'bunny');
    run(S, N, N, 40);
    for (let k = 0; k < 40; k++) run(S, { mx: 1, b: k === 0, y: !!p.leap });
    ok('nobody is let down over the water', p.x > 3.2 && g.ride === 1);
  }
  {
    const { S, g, p } = walk(['kiko'], 'bunny', { x: 2.2 });
    run(S, N, N, 40);
    let t = 0;
    while (!p.dip && t++ < 99) run(S, { mx: 1 });
    run(S, N, N, 30);
    ok('he falls in, the rider does not', p.dip && !g.ride && g.y === 0 && g.x < 2.4 && g.state === 'follow');
  }
  {
    const { S, g, p } = walk(['kiko'], 'bunny');
    run(S, N, N, 40);
    Object.assign(p, { x: L.pools[0].door.x, z: L.pools[0].door.z, heading: Math.PI });
    run(S, N, N, 2);
    run(S, { a: 1 });
    run(S, N, N, 45);
    ok('from his back straight into the pool', g.state === 'soak' && g.y === 0 && !g.ride);
  }
  const S = createSim({ traits: ['kiko'] }),
    p = S.players[0],
    wetOne = (i, who) => {
      const g = S.guests[i];
      Object.assign(g, { state: 'mat', spot: i, species: who, soaked: true, wet: 1, dryP: 0, cushion: -1 });
      Object.assign(g, { x: L.mats[i].x, z: L.mats[i].z });
      S.mats[i] = g.id;
      return g;
    },
    stand = (q, dz, h) => {
      Object.assign(p, { x: q.x, z: q.z + dz, heading: h, vx: 0, vz: 0 });
      run(S, N, N, 2);
    };
  while (S.guests.length < 2) run(S);
  const a = wetOne(0, 'bunny'),
    b = wetOne(1, 'bunny');
  S.players[1].x = -7;
  stand(L.pegs[0], 0.85, Math.PI);
  run(S, { a: 1 });
  ok('he takes two towels at once', p.item?.type === 'dry' && p.spare?.type === 'dry');
  stand(L.mats[0], 0.9, Math.PI);
  for (let k = 0; k < 900 && a.wet > 0; k++) run(S, { a: 1 });
  ok('the first guest dry: the next dry towel is in his paws', p.item?.type === 'dry' && p.spare?.type === 'damp');
  run(S);
  stand(L.mats[1], 0.9, Math.PI);
  for (let k = 0; k < 900 && b.wet > 0; k++) run(S, { a: 1 });
  run(S);
  for (const q of S.pegs.map((t, i) => t.state === 'empty' && L.pegs[i]).filter(Boolean)) {
    stand(q, 0.85, Math.PI);
    run(S, { a: 1 });
    run(S);
  }
  ok(
    'two dried on one trip, and both towels back on the line',
    !a.wet && !b.wet && !p.item && !p.spare && S.pegs.every(t => t.state !== 'empty'),
  );
}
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
  Object.assign(g, { state: 'spot', spot: 0, x: LV.photo.spots[0].x, z: LV.photo.spots[0].z });
  S.photo.spots[0] = g.id;
  put(p, 6.9, 3.7);
  p.item = null;
  run(S);
  run(S, { a: 1 }, N, 65); // one guest alone: an early picture, so it takes a second
  run(S, N, N, 200);
  return [S.served[0]?.parts.gift, S.served[0]?.hearts];
};
ok(`Ranger's photos score 10 extra (${photo()} -> ${photo('ranger')})`, photo()[0] === 0 && photo('ranger')[0] === 10);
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
  setLevel('lab');
  const nap = t => {
    const S = createSim({ traits: [t] }),
      s = LV.pools[0].seats[0];
    const g = guest(S, {
      species: 'bunny',
      soaked: true,
      state: 'ready',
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
  setLevel('springs');
  const S = createSim({ roles: ['runner', 'runner'], traits: ['crumpet'] });
  ok('Crumpet leads three without the Host apron', cap(S.players[0]) === 3 && cap(S.players[1]) === 2);
}
ok(`Koda dashes more often (${dashes()} -> ${dashes('koda')} in 5 s)`, dashes('koda') > 1.7 * dashes());
// a bath from the walk to the pool until it is ready, and a guest on a mat with a towel at work
const bath = (t, near = 0) => {
  const S = createSim({ traits: [t] });
  const g = guest(S, { species: 'bunny', scent: null, state: 'follow', leader: 0, cushion: -1, x: -2.6, z: -1.2 });
  put(S.players[0], -2.6, -1.8, Math.PI);
  run(S);
  run(S, { a: 1 });
  put(S.players[0], -2.6 + near, -1.8, Math.PI);
  let n = 0;
  while (g.state !== 'ready' && n < 9999) {
    run(S);
    n++;
  }
  return n;
};
ok(`Cocoa's guests are in and warm sooner (${bath()} -> ${bath('cocoa')})`, bath('cocoa') < bath() / 1.15);
ok(
  `baths near Juniper are a quarter faster, and no faster far away (${bath()} -> ${bath('juniper')}, ${bath('juniper', 9)})`,
  bath('juniper') < bath() / 1.17 && bath('juniper', 9) > bath() - 20,
);
{
  // resting guests stay happy however long it takes. Only being left standing about, or in the wrong water, costs a heart
  const rest = state => {
    const S = createSim({ dayLength: 1e5 }),
      long = 60 * (RULES.heartEvery + 5);
    const g = guest(S, {
      cushion: -1,
      soaked: state === 'mat' || state === 'spot',
      scent: 'mint',
      ...(state === 'spot' && { state }),
    });
    const at = {
      wait: LV.cushions[0],
      idle: { x: 0, z: 3 },
      mat: LV.mats[0],
      spot: LV.photo.spots[0],
      soak: LV.pools[0].seats[0],
    };
    Object.assign(g, { state, x: at[state].x, z: at[state].z, pool: 0, spot: 0, wet: 0, soakP: 0, soakNeed: 9 });
    if (state === 'soak') S.pools[0].seats[0] = g.id;
    run(S, N, N, long);
    return g.hearts;
  };
  ok(
    'waiting on a cushion, a mat or under the arch is a rest',
    ['wait', 'mat', 'spot'].every(s => rest(s) === 3),
  );
  ok(
    'being left standing about, or in the wrong water, is not',
    ['idle', 'soak'].every(s => rest(s) === 2),
  );
}
{
  // an early press: a second of holding, a tap does nothing, and letting go changes your mind. The same with one press per job
  for (const tap of [false, true]) {
    const day = () => {
      const S = createSim({ dayLength: 1e5 });
      S.tapWork = tap;
      S.arriveIn = 1e9;
      run(S, N, N, 2);
      S.guests.length = 0;
      [0, 1, 2].forEach(i => pose(S, i, ['sheep', 0, 'N' + i, null, null]));
      put(S.players[0], LV.photo.camera.x, LV.photo.camera.z - 0.8, 0);
      put(S.players[1], -5, 3);
      run(S);
      return S;
    };
    const how = tap ? ' (one press per job)' : '';
    let S = day();
    ok('three of four: the camera asks first' + how, /Three of four/.test(S.players[0].target?.ask));
    run(S, { a: 1 });
    run(S, N, N, 90);
    ok('a tap takes no picture' + how, S.photo.t === null && !S.photos.length && !S.players[0].work);
    run(S, { a: 1 }, N, 62);
    ok('holding for a second does' + how, S.photo.t !== null);
    S = day();
    pose(S, 3, ['bunny', 0, 'Mochi', null, null]);
    run(S);
    run(S, { a: 1 });
    ok('all four: a tap is enough' + how, S.photo.t !== null);
    S = day();
    S.dayLength = S.time + 7;
    run(S);
    run(S, { a: 1 });
    ok('and in the last seconds any picture is a tap' + how, S.photo.t !== null);
  }
}
{
  // both of you in the picture pays once a day
  const S = createSim({ dayLength: 1e5 });
  S.arriveIn = 1e9;
  run(S, N, N, 2);
  const shoot = () => {
    S.guests.length = 0;
    LV.photo.spots.forEach((_, i) => pose(S, i, ['bunny', 0, 'N' + i, null, null]));
    put(S.players[0], LV.photo.arch.x - 1, LV.photo.arch.z + 2);
    put(S.players[1], LV.photo.arch.x + 1, LV.photo.arch.z + 2);
    S.photo.t = 0.05;
    run(S, N, N, 10);
    S.photo.spots.fill(null);
    return S.photos.at(-1).bonus;
  };
  ok('both of you in the picture: 50, once a day', shoot() === RULES.both && shoot() === 0);
}
for (const id of SPAS)
  for (const species of Object.keys(SPECIES)) {
    // somebody left standing anywhere at all, in every state of undress, with whatever the garden has or has not
    setLevel(id);
    let bad = '';
    const all = { ...LV },
      strip = [
        [],
        ['herbs', 'mortars'],
        ['flowers', 'benches'],
        ['pegs'],
        ['herbs', 'mortars', 'flowers', 'benches', 'pegs'],
      ];
    for (const gone of strip) {
      for (const k of gone) LV[k] = [];
      for (const f of hooks) f();
      try {
        for (const o of [
          {},
          { soaked: true, wet: 1 },
          { soaked: true, wet: 0 },
          { scent: 'mint', wantCrown: 'peony' },
        ]) {
          const S = createSim({ dayLength: 25 }),
            bots = [createBot(0), createBot(1, HELPER.easy)],
            hints = createHints();
          run(S);
          S.guests.length = 0;
          S.guests.push(
            Object.assign(
              admit(S, [species, 0, 'Red', o.scent || null, o.wantCrown || null], {
                state: 'idle',
                x: 0,
                z: 2.6,
                ...o,
              }),
            ),
          );
          S.guests.length = 1;
          while (!S.over) {
            step(S, [bots[0](S), bots[1](S)]);
            hints.ask(0);
            hints.update(S, 1 / 60, [true, false], true);
            S.events.length = 0;
          }
        }
      } catch (e) {
        bad = `${gone.join()}: ${e.stack.split('\n').slice(0, 2).join(' ')}`;
      }
      Object.assign(LV, all);
      for (const f of hooks) f();
    }
    ok(`${id}: a ${species} left standing breaks nothing, whatever the garden lacks ${bad}`, !bad);
  }
setLevel('springs');
{
  const S = createSim();
  run(S, N, N, 60 * 90);
  const n = S.guests.length;
  ok(`nobody is swamped: ${n} guests after 90 s of doing nothing`, n === 4);
  S.served.length = 20;
  S.guests.slice(0, 2).forEach(g => Object.assign(g, { state: 'idle', cushion: -1 }));
  run(S, N, N, 60 * 90);
  ok(`and a quick pair fills up (${S.guests.length})`, S.guests.length > 4);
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
// ---- kettles are carried, poured and brought back; hung towels; high paws; shy guests; butterflies; leftovers
const { neglect } = await import('../src/sim.js');
const seat = (S, i, x, z, heading, item = null) => Object.assign(S.players[i], { x, z, heading, item, speed: 0 }),
  tapOn = (S, b, n = 1) => {
    run(S);
    S.events.length = 0;
    run(S, { [b]: 1 }, N, n);
  },
  calmDay = id => {
    setLevel(id);
    const S = createSim({ dayLength: 1e5 });
    S.arriveIn = 1e9;
    run(S);
    seat(S, 1, 8.5, 4.9, 0);
    return S;
  };
{
  const S = calmDay('labKettle'),
    M = LV.mortars[0],
    p = S.players[0];
  Object.assign(S.mortars[0], { item: 'mint', p: 1, done: true });
  seat(S, 0, M.x, M.z - 0.85, 0);
  tapOn(S, 'a');
  ok('the kettle comes along with the fizz', p.item?.pot === 0 && S.mortars[0].gone);
  seat(S, 0, LV.pools[0].door.x, LV.pools[0].door.z, Math.PI, p.item);
  tapOn(S, 'a');
  ok('after pouring you still hold it', S.pools[0].scent === 'mint' && p.item?.kind === 'pot');
  seat(S, 1, M.x, M.z - 0.85, 0, { kind: 'herb', type: 'yuzu' });
  run(S);
  ok('no brewing on an empty stove', S.players[1].target?.act !== 'putMortar');
  seat(S, 1, 8.5, 4.9, 0);
  seat(S, 0, M.x, M.z - 3, 0, p.item);
  tapOn(S, 'x');
  run(S, N, N, 90);
  ok('an empty kettle can be tossed back onto its stove', !p.item && !S.mortars[0].gone && S.mortars[0].pot === 0);
  Object.assign(S.mortars[0], { item: 'mint', p: 1, done: true });
  S.pools[2].scent = 'yuzu';
  seat(S, 0, LV.pools[1].x, LV.pools[1].door.z + 1.5, Math.PI, { kind: 'fizz', type: 'mint', pot: 0 });
  S.mortars[0] = { ...S.mortars[0], item: null, done: false, pot: null, gone: true };
  tapOn(S, 'x');
  run(S, N, N, 90);
  ok(
    'a full kettle tossed into a pool pours and bobs to the edge',
    S.pools[1].scent === 'mint' && S.floor.some(q => q.item.kind === 'pot'),
  );
}
{
  const S = calmDay('springs');
  S.pegs[1] = { state: 'empty', p: 0 };
  seat(S, 0, LV.pegs[1].x, LV.pegs[1].z + 1.75, Math.PI, { kind: 'towel', type: 'damp' });
  tapOn(S, 'a');
  ok('a wet towel hangs from a step away, and says so', S.events.some(e => e.type === 'hung') && !S.players[0].item);
  seat(S, 0, 1.5, 3.4, 0, { kind: 'towel', type: 'damp' });
  tapOn(S, 'a');
  ok(
    'dropped on the ground is not hung',
    S.events.some(e => e.type === 'drop') && !S.events.some(e => e.type === 'hung'),
  );
}
{
  const S = calmDay('springs');
  S.arriveIn = 0;
  run(S, N, N, 3);
  const g = S.guests[0];
  g.hearts = 1;
  seat(S, 0, 0, 1.2, 0);
  seat(S, 1, 1, 1.2, 0);
  run(S, { y: 1 }, N);
  run(S, N, { y: 1 });
  ok('an early high paw is only for fun', S.hipaws === 0 && !S.players[0].power);
  run(S, N, N, 300);
  S.spirit = 1;
  seat(S, 1, 6, 3.3, 0);
  run(S, { y: 1 }, N);
  run(S, N, N, 180);
  seat(S, 1, 1, 1.2, 0);
  run(S, N, { y: 1 });
  ok(
    'a raised paw waits for the partner',
    S.hipaws === 1 && S.players[0].power > 5 && S.spirit === 0 && g.hearts === 2,
  );
}
for (const [name, set] of Object.entries(HELPER))
  for (const id of ['springs', 'maple', 'rooftop', 'neon']) {
    setLevel(id);
    let slow = 0,
      miss = 0;
    for (let k = 0; k < 4; k++) {
      const S = createSim({}),
        b = createBot(1, set);
      for (let t = 0; t < 60 * (20 + k * 9); t++) step(S, [N, b(S)]);
      S.spirit = 1;
      run(S);
      step(S, [{ y: 1 }, b(S)]);
      const t0 = S.time;
      while (!S.hipaws && S.time - t0 < 8) step(S, [N, b(S)]);
      if (!S.hipaws) miss++;
      slow = Math.max(slow, S.time - t0);
    }
    ok(`a ${name} helper comes for a raised paw in ${id} (${slow.toFixed(1)}s)`, !miss);
  }
{
  const S = calmDay('lab'),
    p = S.players[0];
  S.next = 2;
  S.arriveIn = 0;
  run(S, N, N, 2);
  S.arriveIn = 1e9;
  const g = S.guests.at(-1);
  Object.assign(g, { state: 'wait', x: LV.cushions[0].x, z: LV.cushions[0].z });
  seat(S, 0, g.x + 0.9, g.z, -Math.PI / 2);
  run(S);
  ok('a shy guest cannot be invited yet', g.shy && p.target?.act !== 'invite' && p.xtarget?.act === 'pet');
  run(S, { x: 1 }, N, 120);
  ok('a pet wins them over and they follow', !g.shy && g.state === 'follow' && g.leader === 0);
}
{
  const S = calmDay('maple'),
    p = S.players[0];
  S.flitIn = 0;
  run(S);
  seat(S, 0, S.flit.x, S.flit.z, 0);
  run(S, N, N, 20);
  ok('walking never catches the butterfly', !!S.flit);
  seat(S, 0, S.flit.x, S.flit.z, 0);
  run(S, { b: 1 });
  ok('a dash does, and fills a third of the paw', !S.flit && Math.abs(S.spirit - 1 / 3) < 0.01 && p.stats.flits === 1);
}
{
  setLevel('springs');
  const S = createSim({ dayLength: 30 });
  while (!S.over) run(S);
  ok('everyone still here at closing gets a rain check', S.leftovers.length > 0 && S.leftovers.every(g => g.stage));
  S.guests.forEach(g => (g.hearts = 3));
  const calm = neglect(S);
  S.guests.forEach(g => (g.asleep = true));
  ok('slipping is heard, waiting is not', calm === 0 && neglect(S) > 0.3);
}
// ---- handing guests over: under the arch, and to two different baths
{
  const lead = (S, o) => admit(S, ['bunny', 0, 'Mochi', null, null], { state: 'follow', leader: 0, ...o });
  const arch = (item, o) => {
    const S = calmDay('springs'),
      m = LV.photo.spots[1];
    seat(S, 0, m.x, m.z, Math.PI, item);
    const g = lead(S, { soaked: true, wet: 0, x: m.x, z: m.z + 1, ...o });
    tapOn(S, 'a');
    return [S, g, S.players[0]];
  };
  for (const item of [
    null,
    { kind: 'towel', type: 'damp' },
    { kind: 'herb', type: 'mint' },
    { kind: 'crown', type: 'poppy', age: 0 },
  ]) {
    const [, g, p] = arch(item, {});
    ok(`a guest poses while you hold ${item?.kind || 'nothing'}`, g.state === 'toSpot' && p.item?.kind === item?.kind);
  }
  {
    const [, g, p] = arch({ kind: 'crown', type: 'daisy', age: 0 }, { wantCrown: 'daisy' });
    ok('one press crowns them and lets them pose', g.crown === 'daisy' && g.state === 'toSpot' && !p.item);
  }
  {
    const [S, g, p] = arch({ kind: 'crown', type: 'poppy', age: 0 }, { wantCrown: 'daisy', name: 'Mochi' });
    ok('the wrong crown stays in your paws, and it says why', p.item && g.state === 'follow' && /daisy/.test(p.why));
    tapOn(S, 'a');
    ok('pressing again does put it down', !p.item && S.floor.length === 1);
  }
  ok('a wet guest is told to dry first', /drying/.test(arch(null, { wet: 1 })[2].why));
  const baths = (scents, order, seated) => {
    const S = calmDay('springs');
    scents.forEach((q, i) => (S.pools[i].scent = q));
    if (seated) S.pools[0].seats[0] = lead(S, { scent: seated, state: 'soak', leader: -1, pool: 0, spot: 0 }).id;
    const gs = order.map((scent, i) => lead(S, { scent, name: scent, order: i, x: 0, z: 1.4 }));
    for (const k of [0, 1]) {
      seat(S, 0, LV.pools[k].door.x, LV.pools[k].door.z, Math.PI);
      run(S, N, N, 3);
      const says = S.players[0].target?.label;
      tapOn(S, 'a');
      if (k === 0)
        ok(
          `the prompt names who gets in (${says})`,
          gs.some(g => says === g.name + ' hops in' && g.pool === 0),
        );
      run(S, N, N, 20);
    }
    return gs.every(g => g.state !== 'follow') && gs[0].pool !== gs[1].pool;
  };
  for (const order of [
    ['mint', 'yuzu'],
    ['yuzu', 'mint'],
  ]) {
    ok('two wishes, two baths: clear pools', baths([null, null, null], order));
    ok('two wishes, two baths: scented pools', baths(['yuzu', 'mint', null], order));
    ok('two wishes, two baths: a mint guest is already in', baths([null, null, null], order, 'mint'));
  }
  const S = calmDay('springs');
  S.pools[0].scent = 'mint';
  lead(S, { scent: 'yuzu', name: 'Mochi', x: 0, z: 1.4 });
  seat(S, 0, LV.pools[0].door.x, LV.pools[0].door.z, Math.PI);
  run(S, N, N, 2);
  ok('the wrong bath says what they want', S.players[0].why === 'Mochi wants yuzu');
}
// the golden paw: every guest who filled it left with three hearts
{
  setLevel('springs');
  const fresh = () => {
    const S = createSim();
    run(S, N, N, 2);
    S.next = 99;
    S.guests.length = 0;
    return S;
  };
  // guests with these hearts pose, and somebody takes the picture
  let id = 900;
  const shoot = (S, hearts, before) => {
    const T = createSim();
    run(T, N, N, 2);
    const base = T.guests[0],
      L = LV.photo;
    for (const [k, h] of hearts.entries()) {
      const g = structuredClone(base);
      Object.assign(g, { id: id++, state: 'spot', hearts: h, soaked: true, wet: 0, leader: -1, spot: k });
      g.x = L.spots[k].x;
      g.z = L.spots[k].z;
      S.photo.spots[k] = g.id;
      S.guests.push(g);
    }
    before?.(S);
    const seen = [];
    S.photo.t = 0.05;
    for (let n = 0; n < 20; n++) {
      S.events.length = 0;
      run(S);
      seen.push(...S.events);
    }
    S.events.length = 0;
    return seen;
  };
  const spend = S => {
    const [a, b] = S.players;
    Object.assign(a, { x: 0, z: 1.4 });
    Object.assign(b, { x: 1, z: 1.4 });
    S.hipawCd = 0;
    run(S, N, N, 5);
    S.events.length = 0;
    run(S, { y: 1 }, N);
    run(S, N, { y: 1 });
    return S.events.find(e => e.type === 'hipaw');
  };
  let S = fresh();
  let seen = shoot(S, [3, 3, 3]);
  ok(
    'three happy guests make a golden paw',
    S.spirit >= 1 && S.golden && seen.some(e => e.type === 'spirit' && e.gold),
  );
  let e = spend(S);
  ok(
    'a golden high paw lasts longer for both',
    e?.gold && S.golds === 1 && S.players.every(p => p.gold > 14.8 && p.power > 14.8 && p.buff > 14.8),
  );
  S = fresh();
  seen = shoot(S, [3, 2, 3]);
  ok('one short of a heart: an ordinary paw', S.spirit >= 1 && !S.golden && !seen.some(e => e.gold));
  e = spend(S);
  ok(
    'an ordinary high paw is as it was',
    e?.full && !e.gold && !S.golds && S.players.every(p => p.gold <= 0 && p.power <= 10 && p.power > 9.8),
  );
  shoot(S, [3, 3, 3]);
  ok('and the next one can be golden', S.golden);
  S = fresh();
  shoot(S, [3, 2, 3], q => q.guests.forEach(g => (g.hearts = 3)));
  ok('a heart won back in time counts', S.golden);
  S = fresh();
  S.spirit = 2 / 3;
  shoot(S, [2, 2, 3]);
  ok('the happiest fill the paw first', S.golden);
  S = fresh();
  S.spirit = 1 / 3;
  shoot(S, [2, 2, 3]);
  ok('but not enough of them is ordinary', S.spirit >= 1 && !S.golden);
}
process.exit(f ? 1 : 0);
