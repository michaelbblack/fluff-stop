// The places where a garden plan can join in that Willow Springs does not use, tried on a garden made only for this. node tools/hooks.mjs
import { spawnSync } from 'child_process';
import { readFileSync, readdirSync } from 'fs';
import './test-level.mjs';
import { createBot, HELPER } from '../src/bot.js';
import { createHints } from '../src/hint.js';
import { createKeepup } from '../src/keepup.js';
import { LEVEL as L, LEVELS, setLevel } from '../src/level.js';
import { PLANS, choiceOf, planHere } from '../src/plans/index.js';
import { reviewDay } from '../src/review.js';
import { admit, createSim, dropIns, pose, step } from '../src/sim.js';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
/** From here on everybody plays by this plan, on Snowdrop Ridge's ground unless told otherwise. */
const use = (plan, ground = 'snow', o = {}) => {
  PLANS.hooks = { pay: { base: 100, heart: 20, crown: 40, group: [0, 0, 30, 60] }, ...plan };
  LEVELS.hooks = { ...LEVELS[ground], id: 'hooks', plan: 'hooks', tricks: [], friends: null, ...o };
  setLevel('hooks');
};
const quiet = (o = {}) => {
  const S = createSim({ dayLength: 1e5, ...o });
  step(S, [{}, {}]);
  S.guests.length = 0;
  S.arriveIn = 1e9;
  return S;
};
const run = (S, secs, a = {}, b = {}, see = () => {}) => {
  for (let i = 0; i < secs * 60; i++) {
    step(S, [typeof a === 'function' ? a(S) : a, typeof b === 'function' ? b(S) : b]);
    S.events.forEach(see);
    S.events.length = 0;
  }
};
const put = (S, i, x, z) => Object.assign(S.players[i], { x, z, vx: 0, vz: 0 });
/** A guest at a place, wanting mint. */
const guest = (S, x, z, o = {}) => admit(S, ['bunny', 0, 'Pip', 'mint', null], { x, z, ...o });

// ---- a raised paw that counts before the meter is full
{
  const A = () => L.photo.arch,
    near = p => Math.hypot(p.x - A().x, p.z - A().z) < 2.6;
  let called = 0;
  use({
    begin: S => (S.hooks = { open: false }),
    paw: (S, p) => (!S.hooks.open && near(p) ? 'Open the fair' : null),
    call: () => called++,
    on: (S, e) => e.type === 'hipaw' && e.plan && (S.hooks.open = true),
    jobs: (S, p, i, add, J, at) =>
      S.hooks.open || add(90, { ...at({ x: A().x, z: A().z + 1 }), btn: 'y', acts: ['paw'] }),
  });
  for (const gap of [0.2, 0.8, 1.5, 3]) {
    const S = quiet();
    put(S, 0, A().x - 0.5, A().z + 1.5);
    put(S, 1, A().x + 0.5, A().z + 1.5);
    step(S, [{ y: true }, {}]);
    ok(gap === 0.2 ? 'the button says what it is for' : `… after ${gap}s`, S.players[1].ytarget === 'Open the fair');
    run(S, gap);
    step(S, [{}, { y: true }]);
    ok(`two paws ${gap}s apart open the fair, with an empty meter`, S.hooks.open && S.spirit < 1);
  }
  ok('one press of Y each time was a call, not two', called === 4);
  {
    const S = quiet();
    put(S, 0, A().x - 0.5, A().z + 1.5);
    put(S, 1, L.gate.x, L.gate.z);
    step(S, [{ y: true }, {}]);
    ok('somebody alone can put a paw up there', S.players[0].raise > 0);
    put(S, 0, L.gate.x, L.gate.z);
    S.players[0].raise = 0;
    step(S, [{}, {}]);
    step(S, [{ y: true }, {}]);
    ok('and nowhere else', !(S.players[0].raise > 0));
  }
  for (const [name, set] of Object.entries(HELPER)) {
    const S = createSim({ book: dropIns(5) }),
      b = createBot(1, set);
    let first = false;
    put(S, 0, A().x - 0.5, A().z + 1.5);
    run(S, 5, {}, b, e => (first ||= e.p === 1 && e.type === 'call'));
    ok(`a ${name} helper does not start it`, !S.hooks.open && !first && !(S.players[1].raise > 0));
    run(S, 15, S => ({ y: !(S.players[0].raise > 0) }), b);
    ok(`but comes to a raised paw`, S.hooks.open);
  }
  {
    const S = createSim({}),
      bots = [createBot(0), createBot(1)];
    run(S, 40, bots[0], bots[1]);
    ok('two bots open it by themselves', S.hooks.open);
  }
  {
    const S = quiet(),
      h = createHints();
    h.ask(0);
    const tip = h.update(S, 1 / 60, [true, false], false)[0];
    ok(`the hint has words for it: ${tip?.text}`, /paw/.test(tip?.text));
  }
}
// ---- guests who are not to be had yet, and an invitation that runs out
{
  let left = 0;
  use({
    on(S, e) {
      if (e.type !== 'invite') return;
      left--;
      if (left <= 0) for (const g of S.guests) if (g.leader < 0) g.aboard = true;
    },
  });
  for (const role of ['host', 'runner']) {
    const S = quiet({ roles: [role, role] });
    const { x, z } = L.gate;
    for (let i = 0; i < 4; i++) guest(S, x + i * 0.4 - 0.6, z, { state: 'wait' });
    put(S, 0, x, z + 0.8);
    left = 1;
    step(S, [{ y: true }, {}]);
    ok(
      `one invitation left: one press of Y brings one guest (${role})`,
      S.guests.filter(g => g.leader === 0).length === 1,
    );
    const jobs = createBot(1).jobs(S);
    ok('nobody suggests inviting the others', !jobs.some(j => j[1].acts?.includes('invite')));
    S.dayLength = S.time + 0.01;
    for (const g of S.guests) Object.assign(g, { leader: -1, state: 'wait' });
    run(S, 0.2);
    ok('and they get no rain check', S.leftovers.length === S.guests.filter(g => !g.aboard).length);
  }
}
// ---- the gate can be kept shut
{
  let n = 0;
  use({ arrive: () => n++ });
  const S = createSim({});
  run(S, 0.5);
  const some = n;
  S.arriveIn = 1e9;
  run(S, 1);
  ok('arrive() is asked, but not while the gate is kept shut', some > 0 && n === some);
}
// ---- one half of the garden each, and what the pair decided
{
  const kitchen = () => L.mortars.slice(0, 2);
  use(
    {
      choice: {
        key: 'cook',
        question: 'Who cooks today?',
        options: [
          [0, '{0}'],
          [1, '{1}'],
        ],
      },
      job: () => null, // nothing to do, for once
      stroll: (S, p, i) => (i === S.choice ? kitchen() : null),
    },
    'springs',
  );
  ok('the first option unless told otherwise', createSim({}).choice === 0 && createSim({ choice: 1 }).choice === 1);
  ok('an option that is gone does no harm', createSim({ choice: 'nobody' }).choice === 0);
  ok('and no choice, no answer', choiceOf({}, 1) === null);
  for (const cook of [0, 1]) {
    const S = quiet({ choice: cook }),
      b = createBot(1, HELPER.easy),
      { x, z } = S.players[1];
    run(S, 20, {}, b);
    const p = S.players[1],
      by = Math.min(...kitchen().map(q => Math.hypot(p.x - q.x, p.z - q.z)));
    ok(
      cook ? 'the cook strolls about the kitchen' : 'the other one stays where it is',
      cook ? by < 2.5 : Math.hypot(p.x - x, p.z - z) < 0.1,
    );
  }
}
// ---- a full parade at a pool where everybody is staying in
{
  const ring = {
      stays: (S, g) => g.n < 5,
      early: (S, p, t) => (t.act === 'pool' && t.i === 0 && inside(S).some(g => g.n < 5) ? 'Out already?' : null),
    },
    inside = S => S.guests.filter(g => g.state === 'ready');
  const at = (plan, n) => {
    use(plan);
    const S = quiet({ roles: ['runner', 'runner'] }),
      P = L.pools[0];
    S.pools[0].scent = 'mint';
    put(S, 0, P.door.x, P.door.z);
    const cap = P.seats.length;
    for (let i = 0; i < cap; i++) {
      const g = guest(S, P.seats[i].x, P.seats[i].z, { state: 'ready', pool: 0, seat: i, n });
      S.pools[0].seats[i] = g.id;
    }
    for (let i = 0; i < cap; i++) guest(S, P.door.x + i * 0.3, P.door.z + 0.4, { state: 'follow', leader: 0 });
    step(S, [{}, {}]);
    return S;
  };
  const S = at(ring, 3),
    t = S.players[0].target;
  ok(`everybody staying, a full parade: ${t?.label}, ${t?.ask}`, t?.act === 'pool' && t.label === 'Swap' && !!t.ask);
  const plain = at({ stays: ring.stays }, 3).players[0].target;
  ok('without a question there is nothing a tap could do, so nothing is offered', plain?.act !== 'pool');
  // the helper and the hints never ask for that press by themselves, whatever the plan forgot. A bot that plays the plan may
  const names = o =>
    createBot(0, o)
      .jobs(at(ring, 3))
      .filter(j => j[1].acts?.[0] === 'pool' && j[1].fx === L.pools[0].x).length;
  ok('no such job for a helper or in a hint', names({}) && !names(HELPER.keen) && !names({ as: 'hint' }));
}
// ---- its own times
{
  const cold = rules => {
    use({ rules });
    const S = quiet();
    S.pools[0].warm = 1;
    let n = 0,
      t = 0;
    for (; t < 200 && S.pools[0].warm > 0; t++) run(S, 1, {}, {}, e => (n += e.type === 'cool'));
    return [t, n];
  };
  if (LEVELS.snow.tricks.includes('stove')) {
    const old = LEVELS.snow.tricks;
    const go = rules => {
      PLANS.hooks = { pay: PLANS.hooks.pay, rules };
      LEVELS.hooks = { ...LEVELS.snow, id: 'hooks', plan: 'hooks', tricks: old };
      setLevel('hooks');
      const S = quiet();
      let n = 0,
        t = 0;
      for (; t < 200 && S.pools[0].warm > 0; t++) run(S, 1, {}, {}, e => (n += e.type === 'cool' && e.i === 0));
      return [t, n];
    };
    const a = go(undefined),
      b = go({ cool: 60 });
    ok(
      `a pool cools in its garden's own time: ${a} and ${b}`,
      a[0] > b[0] + 15 && b[0] >= 58 && b[0] <= 62 && b[1] === a[1] && b[1] > 0,
    );
  } else cold();
}
// ---- the stand-in that keeps in step counts this garden's own work
{
  use({ credit: { hang: 4 } });
  const S = quiet(),
    w = createKeepup();
  for (let i = 0; i < 60 * 40; i++) {
    step(S, [{}, {}]);
    if (i % 300 === 0) S.events.push({ type: 'hang', p: 0 });
    w(S, 0);
    S.events.length = 0;
  }
  ok(`work of the garden's own keeps the helper moving: ${S.pace.toFixed(2)}`, S.pace > 0.3);
}
// ---- the first line of advice
{
  use({
    missed: () => [[500, 'cold tea']],
    next: (S, o) => `Tea first. ${o.star} was ${o.gap} away.`,
    praise: () => null,
  });
  const S = quiet();
  for (let i = 0; i < 3; i++) pose(S, i, ['bunny', 0, 'N' + i, null, null]);
  S.photo.t = 0.01;
  run(S, 0.1);
  const V = reviewDay(S, { stars: [1000, 2000, 3000, 4000], lantern: 5000 });
  ok(`the plan has the first word: ${V.next}`, /^Tea first/.test(V.next) && V.slow === '');
}
ok('and no plan answers for a garden that has none', planHere() === PLANS.hooks);

// ---- any file can be the first one to load, and the plain numbers are there before anything else
const files = ['.', 'sim', 'plans'].flatMap(d =>
    readdirSync(new URL(`../src/${d}/`, import.meta.url))
      .filter(n => n.endsWith('.js'))
      .map(n => `src/${d === '.' ? '' : d + '/'}${n}`),
  ),
  first = files.filter(
    n =>
      /^src\/(sim|plans)\/|^src\/(sim|level|bot|hint|saves|lessons|practice|review|keepup|tricks|demo)\.js/.test(n) &&
      !/stages\.js/.test(n),
  ),
  bad = first.filter(
    n => spawnSync(process.execPath, ['-e', `import('./${n}')`], { cwd: new URL('..', import.meta.url) }).status,
  );
ok(`${first.length} files can each be loaded first${bad.length ? ', but not ' + bad.join(' ') : ''}`, !bad.length);
ok(
  'sim/numbers.js imports nothing',
  !/^import|from '/m.test(readFileSync(new URL('../src/sim/numbers.js', import.meta.url), 'utf8')),
);
process.exit(f ? 1 : 0);
