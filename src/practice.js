// Practice: a real garden with no clock and a coach. The coach never runs a script. Each tick it looks at what is
// actually there and works out the next useful step, so doing things early, late or wrongly can not break it.
import { LEVEL as L, LEVELS, SCENT, FLOWER } from './level.js';
import { planHere } from './plans/index.js';
import { createSim, canPour, poolAccepts, pose, needOf, SPECIES } from './sim.js';
const BOOK = [
  ['bunny', 1, 'Pip', 'yuzu', 'poppy'],
  ['bunny', 0, 'Mochi', null, null],
  ['duck', 0, 'Waffles', 'mint', 'daisy'],
];
// already dressed and posing when the last job starts, so that Mochi and Waffles make it a full picture
const FRIENDS = [
  ['sheep', 0, 'Nimbus', null, null],
  ['panda', 0, 'Maple', null, null],
];
export const STAGES = ['walk', 'visit', 'leap', 'toss', 'hipaw', 'pet', 'pair'];
const RINGS = [
    { x: -1.2, z: -0.5 },
    { x: -0.6, z: 2.6 },
  ],
  LEAP = { x: LEVELS.springs.streams[0].x, z: 1.6 };

const FREE = new Set([
    'takeHerb',
    'takeFlower',
    'takeMortar',
    'takeBench',
    'takeTable',
    'takeFloor',
    'takePeg',
    'work',
    'pet',
  ]),
  LEAD = new Set(['pool', 'mat', 'spot']),
  SWAP = { takeHerb: 'herb', takeFlower: 'flower' },
  HOLD = {
    putMortar: ['herb'],
    putBench: ['flower'],
    pour: ['fizz'],
    crown: ['crown'],
    putPeg: ['towel'],
    towel: ['towel'],
    putTable: ['herb', 'flower', 'fizz', 'crown', 'towel'],
  };
export function createPractice({ roles, traits, people = [0] } = {}) {
  const S = createSim({ roles, traits, book: BOOK, dayLength: 1e6 });
  S.arriveIn = 1e9;
  const C = {
    S,
    people,
    get duo() {
      return C.people.length > 1;
    },
    stage: 0,
    now: null,
    done: false,
    count: 0,
    total: () => STAGES.length,
    index: () => C.stage,
  };
  let asked = 0,
    walked = [false, false],
    seen = {},
    still = 0,
    urge = false; // urge: the free-pawed player is not taking the hint, so help the other one
  const humans = () => C.people.map(i => S.players[i]),
    guest = n => S.guests.find(g => g.name === n),
    served = n => S.served.some(g => g.name === n);
  const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
    nearestOf = list => {
      let b = null,
        bd = 1e9;
      for (const q of list)
        for (const p of humans()) {
          const d = D(p, q);
          if (d < bd) {
            bd = d;
            b = q;
          }
        }
      return b;
    };
  const st = (key, act, btn, target, title, text, short) => ({
    key,
    act,
    btn,
    target: target && { x: target.x, z: target.z },
    title,
    text,
    short: short || text,
  });
  const pause = (key, title, text, short) => st(key, null, null, null, title, text, short);
  const holder = (kind, type) => humans().find(p => p.item?.kind === kind && p.item.type === type);
  const lying = (kind, type) => {
    const a = [];
    S.tables.forEach((q, i) => q?.kind === kind && q.type === type && a.push({ ...L.tables[i], act: 'takeTable' }));
    S.floor.forEach(f => f.item.kind === kind && f.item.type === type && a.push({ x: f.x, z: f.z, act: 'takeFloor' }));
    return nearestOf(a);
  };
  const at = (spots, ok) => nearestOf(spots.filter((_, i) => ok(i)));
  // someone needs an empty paw (or something in the same family, which swaps)
  const freePaw = swap => {
    if (humans().some(p => !p.item || p.item.kind === swap) && !(urge && humans().some(p => p.item))) return null;
    const q = at(L.tables, i => !S.tables[i]) || humans()[0];
    return st(
      'free',
      'putTable',
      'a',
      q,
      'Paws full',
      'You need an empty paw for this. Put that down on a table for now {a}.',
      'Put something down {a}',
    );
  };
  // the road to a finished fizz or crown; null once there is one
  function make(kind, type, n) {
    const fizz = kind === 'fizz',
      raw = fizz ? 'herb' : 'flower',
      beds = fizz ? L.herbs : L.flowers,
      spots = fizz ? L.mortars : L.benches,
      M = fizz ? S.mortars : S.benches,
      N = (fizz ? SCENT : FLOWER)[type].name.toLowerCase(),
      T = fizz ? 'Make the bath' : 'Make the crown';
    if (holder(kind, type)) return null;
    const free = freePaw(),
      l = lying(kind, type);
    if (l)
      return (
        free ||
        st(
          'fetch' + kind,
          l.act,
          'a',
          l,
          fizz ? 'Your fizz is ready' : 'Crown time',
          fizz ? 'Pick the fizz back up {a}.' : 'Fetch the crown you made {a}.',
          fizz ? 'Fetch the fizz {a}' : 'Fetch the crown {a}',
        )
      );
    const i = M.findIndex(m => m.item === type);
    if (i >= 0) {
      if (M[i].done)
        return free || st('take' + kind, fizz ? 'takeMortar' : 'takeBench', 'a', spots[i], T, `Done! Pick it up {a}.`);
      if (S.players.some(p => p.work && p.work.x === spots[i].x && p.work.z === spots[i].z))
        return pause(
          'working' + kind,
          T,
          'Keep holding {a} until the ring is full. Let go and it waits for you.',
          fizz ? 'Pressing…' : 'Weaving…',
        );
      return (
        free ||
        st(
          'work' + kind,
          'work',
          'a',
          spots[i],
          T,
          `Not finished yet. Hold {a} at the ${fizz ? 'bowl' : 'bench'} until the ring is full.`,
        )
      );
    }
    if (holder(raw, type)) {
      const q = at(spots, i => !M[i].item);
      if (q)
        return st(
          'put' + raw,
          fizz ? 'putMortar' : 'putBench',
          'a',
          q,
          T,
          fizz
            ? 'Take it to a stone bowl and hold {a} to crush it.'
            : 'Take it to a craft table and hold {a} to weave it.',
          fizz ? `Crush the ${N} {a}` : `Weave the ${N} {a}`,
        );
      const h = holder(raw, type),
        tb = at(L.tables, i => !S.tables[i]) || h;
      return st(
        'hold' + raw,
        'putTable',
        'a',
        tb,
        T,
        `Both ${fizz ? 'bowls' : 'craft tables'} are busy. Put that down for a moment {a}.`,
        'Put something down {a}',
      );
    }
    if (!M.some(m => !m.item)) {
      const k = M.findIndex(m => m.done);
      return (
        freePaw() ||
        st(
          'clear' + raw,
          k >= 0 ? (fizz ? 'takeMortar' : 'takeBench') : 'work',
          'a',
          spots[Math.max(0, k)],
          T,
          `Both ${fizz ? 'bowls' : 'craft tables'} are busy. Clear one first {a}.`,
        )
      );
    }
    const sprig = lying(raw, type);
    if (sprig) return freePaw() || st('lift' + raw, sprig.act, 'a', sprig, T, `Pick the ${N} back up {a}.`);
    return (
      freePaw(raw) ||
      st(
        'pick' + raw,
        fizz ? 'takeHerb' : 'takeFlower',
        'a',
        beds.find(b => b.type === type),
        T,
        fizz
          ? `${n} wants a ${N} bath. Pick some ${N} from its pot {a}.`
          : `${n} would also like a ${N} crown. Pick a ${N} {a}.`,
        `Pick ${N} {a}`,
      )
    );
  }
  const crownMade = g =>
    holder('crown', g.wantCrown) ||
    lying('crown', g.wantCrown) ||
    S.benches.some(m => m.item === g.wantCrown && m.done);
  // the next step for one guest
  function guide(g, alone) {
    const n = g.name,
      sp = SPECIES[g.species],
      scent = g.scent && SCENT[g.scent].name.toLowerCase(),
      wantsCrown = g.wantCrown && !g.crown;
    const damp = holder('towel', 'damp'),
      hang = () => {
        const q = at(L.pegs, i => S.pegs[i].state === 'empty');
        return (
          q &&
          st(
            'hang',
            'putPeg',
            'a',
            q,
            'One damp towel',
            'Hang it back on the line {a} so it dries for the next guest.',
            'Hang up the damp towel {a}',
          )
        );
      };
    if (g.state === 'arrive')
      return pause('arrive', `Here comes ${n}`, 'Guests stroll in and wait on a cushion.', 'Strolling in…');
    if (!g.soaked && (g.state === 'wait' || g.state === 'idle'))
      return st(
        'invite',
        'invite',
        'a',
        g,
        `Meet ${n}`,
        scent
          ? `${n}’s bubble says ${scent} bath. Walk over and press {a} to invite them along.`
          : `${n} is happy with any bath. Walk over and press {a} to invite them.`,
        `Invite ${n} {a}`,
      );
    if (!g.soaked && g.state === 'follow') {
      const ready = at(L.pools, i => poolAccepts(S, i, g) && (!g.scent || S.pools[i].scent === g.scent));
      if (ready)
        return st(
          'lead',
          'pool',
          'a',
          ready,
          'In you go',
          scent
            ? `Walk ${n} to the ${scent} pool and press {a}. The scent has to match.`
            : `Walk ${n} to a pool and press {a}.`,
          `Lead ${n} to the pool {a}`,
        );
      const m = scent && make('fizz', g.scent, n);
      if (m) return m;
      const q = at(L.pools, i => scent && canPour(S, i, g.scent) && S.pools[i].seats.includes(null));
      return q
        ? st('pour', 'pour', 'a', q, 'Make the bath', 'Pour it into a pool {a}.')
        : pause('full', 'The pools are full', 'Wait for one to come free.');
    }
    if (g.state === 'in') return pause('in', 'Splash!', `${n} hops in.`, 'Hopping in…');
    if (g.state === 'soak') {
      if (g.scent && S.pools[g.pool].scent !== g.scent) {
        if (canPour(S, g.pool, g.scent))
          return (
            make('fizz', g.scent, n) ||
            st(
              'pour',
              'pour',
              'a',
              L.pools[g.pool],
              'Make the bath',
              `${n} is in, but the water needs ${scent}. Pour it in {a}.`,
            )
          );
      }
      if (wantsCrown && !crownMade(g)) {
        const m = make('crown', g.wantCrown, n);
        if (m) return m;
      }
      return pause(
        'soak',
        'Almost there',
        wantsCrown
          ? 'Making things while a guest soaks saves lots of time. Watch for the sparkle.'
          : 'Watch for the sparkle.',
        'Soaking…',
      );
    }
    if (g.state === 'ready')
      return st(
        'out',
        'pool',
        'a',
        L.pools[g.pool],
        'Sparkle means ready',
        `Press {a} at the pool to bring ${n} out. They are happy to wait if you are busy.`,
        `Bring ${n} out {a}`,
      );
    if (g.state === 'out' || g.state === 'toMat')
      return pause('move', 'Drip, drip', `${n} is soaking wet.`, 'On the way…');
    if (needOf(g) === 'dry') {
      if (g.state !== 'mat') {
        if (g.state !== 'follow')
          return st(
            'invite',
            'invite',
            'a',
            g,
            'Dry off',
            `${n} stopped for a rest. Press {a} to bring them along.`,
            `Invite ${n} {a}`,
          );
        const q = at(L.mats, i => S.mats[i] === null);
        return q
          ? st(
              'mat',
              'mat',
              'a',
              q,
              'Dry off',
              `Lead ${n} over the bridge to a sunny mat and press {a}.`,
              `Seat ${n} on a mat {a}`,
            )
          : pause('mats', 'Dry off', 'Wait for a free mat.');
      }
      if (sp.selfDry) {
        if (wantsCrown && !crownMade(g)) {
          const m = make('crown', g.wantCrown, n);
          if (m) return m;
        }
        return pause('self', 'Shake, shake', 'Ducks dry themselves on a mat. No towel needed!', 'Drying in the sun…');
      }
      if (g.dryBy > 0) return pause('drying', 'Towel time', 'Keep holding {a} until the ring is full.', 'Drying…');
      if (holder('towel', 'dry'))
        return st('dry', 'towel', 'a', g, 'Towel time', `Stand by ${n} and hold {a} to rub them dry.`, `Dry ${n} {a}`);
      if (damp && humans().every(p => p.item)) return hang() || freePaw();
      const l = lying('towel', 'dry'),
        peg = at(L.pegs, i => S.pegs[i].state === 'dry');
      if (l || peg)
        return (
          freePaw() ||
          st(
            'towel',
            l ? l.act : 'takePeg',
            'a',
            l || peg,
            'Towel time',
            'Take a dry towel from the line {a}.',
            'Take a dry towel {a}',
          )
        );
      return damp
        ? hang()
        : pause('damp', 'Towel time', 'Every towel is damp. Give them a moment on the line.', 'Towels are drying…');
    }
    if (damp && alone) {
      const h = hang();
      if (h) return h;
    }
    if (g.state === 'toSpot') return pause('move', 'Photo time', `${n} finds their spot.`, 'Finding a spot…');
    if (wantsCrown && g.state !== 'spot') {
      const m = make('crown', g.wantCrown, n);
      if (m) return m;
      return st(
        'crown',
        'crown',
        'a',
        g,
        'Crown on',
        `Bring the crown to ${n} and press {a}. Crowns score +${planHere().pay.crown}.`,
        `Crown ${n} {a}`,
      );
    }
    if (g.state === 'mat' || g.state === 'idle')
      return st(
        'invite2',
        'invite',
        'a',
        g,
        'Photo time',
        `${n} is ready. Press {a} so they follow you again.`,
        `Invite ${n} {a}`,
      );
    if (g.state === 'follow') {
      const q = at(L.photo.spots, i => S.photo.spots[i] === null);
      return q
        ? st(
            'pose',
            'spot',
            'a',
            q,
            'Photo time',
            `Lead ${n} under the flower arch and press {a}.`,
            `Pose ${n} under the arch {a}`,
          )
        : pause('spots', 'Photo time', 'The arch is full.');
    }
    if (g.state === 'spot') {
      if (S.photo.t !== null)
        return pause('smile', 'Smile!', 'Stand under the arch yourself to be in the picture too.', 'Smile!');
      if (!alone) return pause('posed', 'Photo time', `${n} is posing.`, 'Posing. All four score more!');
      return st(
        'photo',
        'shutter',
        'a',
        L.photo.camera,
        'Photo time',
        S.photo.spots.includes(null)
          ? 'Hold {a} at the camera. One friend is fine while you learn. On a real day here, wait until all four places are full.'
          : 'All four places are full. Press {a} at the camera, just a tap.',
        'Take the photo {a}',
      );
    }
    return pause('bye', 'All done', `Goodbye, ${n}!`);
  }
  const bring = n => {
    if (!guest(n) && !served(n)) asked = 1;
  };
  const run = {
    walk() {
      const m = humans()
        .map(p => ({ ...RINGS[p.i], p: p.i }))
        .filter(q => {
          if (D(S.players[q.p], RINGS[q.p]) < 0.75) walked[q.p] = true;
          return !walked[q.p];
        });
      if (!m.length) return null;
      return {
        key: 'walk',
        title: 'Welcome to the spa',
        text: C.duo ? 'Walk with {m}. Each go to the arrow in your color.' : 'Walk with {m}. Go to the arrow.',
        marks: m,
      };
    },
    visit() {
      if (served('Pip')) return null;
      bring('Pip');
      const g = guest('Pip');
      if (!g) return pause('arrive', 'Your first guest', 'Here they come.');
      g.mood = 0;
      if (g.state === 'soak' && !g.crown && !crownMade(g)) g.soakP = Math.min(g.soakP, 0.85);
      return guide(g, true);
    },
    leap() {
      return seen.hop
        ? null
        : {
            key: 'leap',
            btn: 'b',
            target: LEAP,
            title: 'Shortcut',
            text: 'Press {b} to dash. Dash at the stream and you hop right over it.',
          };
    },
    toss() {
      let pot;
      if (seen.catch || seen.toss > 2) {
        if (!C.duo) S.players[1 - C.people[0]].item = null;
        return null;
      }
      const o = humans(),
        h = o.find(p => p.item),
        mate = h && S.players[1 - h.i];
      if (!h)
        return st(
          'tosspick',
          ((pot = nearestOf([...L.herbs, ...L.flowers])), L.herbs.includes(pot) ? 'takeHerb' : 'takeFlower'),
          'a',
          pot,
          'Toss it over',
          'Pick up any herb or flower {a}.',
        );
      if (mate.item) {
        const q = st(
          'tossfree',
          'putTable',
          'a',
          at(L.tables, i => !S.tables[i]),
          'Toss it over',
          `Player ${mate.i + 1}, put yours down {a} so your paws are free to catch.`,
        );
        q.who = mate.i;
        if (q.target) q.marks = [{ ...q.target, p: mate.i, act: 'putTable', btn: 'a' }];
        return q;
      }
      return {
        key: 'toss',
        act: 'mate',
        btn: 'x',
        target: { x: mate.x, z: mate.z },
        title: 'Toss it over',
        text: `Face ${C.duo ? 'your partner' : 'your helper'} and press {x} to toss it. Great for passing things over the stream.`,
      };
    },
    hipaw() {
      if (seen.hipaw) return null;
      S.spirit = 1;
      if (!C.duo) S.players[1 - C.people[0]].raise = 1; // the helper holds a paw up and waits
      const [a, b] = S.players;
      return {
        key: 'hipaw',
        act: 'mate',
        btn: 'y',
        target: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 },
        title: 'High paw!',
        text: `Every few happy guests fill the paw beside your score. ${C.duo ? 'Then one of you presses {y}, and the other walks over and presses it too.' : 'Then walk up to your helper and press {y}.'} You both work faster and every guest wins a heart. If those guests all left with every heart, the paw is golden and lasts longer.`,
      };
    },
    pet() {
      if (seen.pet) return null;
      bring('Mochi');
      const g = guest('Mochi');
      if (!g) return served('Mochi') ? null : pause('arrive', 'Cheer someone up', 'Another guest is on the way.');
      if (!g.cheered) {
        g.cheered = true;
        g.hearts = 2;
      }
      g.mood = 0;
      if (g.state === 'arrive') return pause('arrive', 'Cheer someone up', 'Another guest is on the way.');
      if (!['wait', 'idle', 'mat', 'spot'].includes(g.state)) {
        return g.soaked || g.state !== 'follow'
          ? null
          : {
              key: 'rest',
              btn: 'y',
              title: 'Cheer someone up',
              text: 'Step away from your partner and press {y} to let Mochi sit down first.',
              target: g,
            };
      }
      return (
        freePaw() ||
        st(
          'pet',
          'pet',
          'x',
          g,
          'Cheer someone up',
          'Guests can lose a heart when they are left standing about or dripping. Stand close and hold {x} to pet them.',
        )
      );
    },
    pair() {
      bring('Waffles');
      if (served('Waffles')) bring('Mochi');
      if (guest('Waffles') || served('Waffles')) bring('Mochi');
      const gs = ['Mochi', 'Waffles'].map(guest).filter(g => g && !['wave', 'leave', 'gone'].includes(g.state));
      if (served('Mochi') && served('Waffles')) return null;
      if (!S.guests.some(g => g.name === FRIENDS[0][2]) && gs.length) FRIENDS.forEach((q, i) => pose(S, i, q));
      if (!gs.length) return pause('arrive', 'Two at once', 'Here they come.');
      const all = gs.length === 1 || gs.every(g => g.state === 'spot'),
        steps = gs.map(g => ({
          ...guide(g, all),
          name: g.name,
          species: g.species,
          variant: g.variant,
          lead: g.state === 'follow' ? g.leader : -1,
        })),
        idle = holder('towel', 'damp');
      const marks = [];
      if (steps.some(q => HOLD[q.act] && q.act !== 'putTable'))
        for (const q of steps)
          if (q.act === 'putTable') {
            q.target = null;
            q.short = 'Up next';
          } // use what you are holding first
      for (const q of steps)
        if (q.target && !marks.some(m => m.act === q.act && D(m, q.target) < 0.2))
          marks.push({ ...q.target, p: C.duo && LEAD.has(q.act) ? q.lead : -1, act: q.act, btn: q.btn });
      if (!marks.length && idle) {
        const q = at(L.pegs, i => S.pegs[i].state === 'empty');
        if (q) marks.push({ x: q.x, z: q.z, p: -1, act: 'putPeg', btn: 'a' });
      }
      return {
        key: 'pair' + steps.map(q => q.key).join(),
        title: 'Two at once',
        text: C.duo
          ? 'Now the real thing. Two friends are posing, and two places are free. Talk it over and split the jobs.'
          : 'Now the real thing. Two friends are posing, and two places are free. Start one job while the other finishes.',
        lines: steps.map(q => ({ name: q.name, species: q.species, variant: q.variant, text: q.short })),
        marks,
      };
    },
  };
  // with two players, an arrow takes the colour of the one who can do it; both can: no colour
  const able = m => {
    const lead =
        LEAD.has(m.act) && !S.guests.some(g => g.state === 'ready' && m.act === 'pool' && D(L.pools[g.pool], m) < 0.1),
      can = S.players.filter(p =>
        lead
          ? S.guests.some(g => g.state === 'follow' && g.leader === p.i)
          : FREE.has(m.act)
            ? !p.item || p.item.kind === SWAP[m.act]
            : HOLD[m.act]
              ? HOLD[m.act].includes(p.item?.kind)
              : true,
      );
    return can.length === 1 ? can[0].i : -1;
  };
  C.look = () => {
    for (;;) {
      if (C.stage >= STAGES.length) {
        C.done = true;
        C.now = null;
        return;
      }
      const q = run[STAGES[C.stage]]();
      if (q) {
        q.marks ||= q.target ? [{ x: q.target.x, z: q.target.z, p: -1, act: q.act, btn: q.btn }] : [];
        for (const m of q.marks) {
          m.guest = S.guests.some(g => D(g, m) < 0.1);
          if (C.duo && m.p < 0) m.p = able(m);
        }
        if (q.key !== C.now?.key) still = 0;
        C.now = q;
        return;
      }
      C.stage++;
      C.count++;
      seen = {};
    }
  };
  // around each step() of the sim
  C.before = () => {
    for (const g of S.guests)
      if (g.state === 'ready') {
        g.asleep = false;
        g.late = 0;
      } /* dozing off has its own lesson */
    S.arriveIn = asked ? -1 : 1e9;
    if (C.duo) return;
    const h = S.players[1 - C.people[0]],
      me = S.players[C.people[0]]; // a helper only stands by: whatever it was holding or leading goes to the one who plays
    for (const g of S.guests) if (g.leader === h.i) g.leader = me.i;
    if (h.item) {
      S.floor.push({ id: ++S.ids, item: h.item, x: h.x, z: h.z });
      h.item = null;
    }
  };
  C.after = events => {
    still++;
    if (still > 60 * 14 && C.duo) {
      still = 0;
      urge = !urge && !!C.now?.marks.some(m => FREE.has(m.act)) && humans().some(p => p.item);
    }
    for (const e of events) {
      if (e.type === 'arrive') asked = 0;
      seen[e.type] = (seen[e.type] || 0) + 1;
    }
    S.arriveIn = 1e9;
    C.look();
  };
  C.skip = () => {
    if (STAGES[C.stage] === 'visit' || STAGES[C.stage] === 'pair') {
      S.guests.length = 0;
      S.pools.forEach(P => P.seats.fill(null));
      S.mats.fill(null);
      S.photo.spots.fill(null);
      S.photo.t = null;
      for (const n of STAGES[C.stage] === 'visit' ? ['Pip'] : ['Mochi', 'Waffles'])
        S.served.push({ name: n, parts: {} });
    }
    asked = 0;
    if (STAGES[C.stage] === 'visit') S.next = Math.max(1, S.next);
    C.stage++;
    C.count++;
    seen = {};
    C.look();
  };
  C.look();
  return C;
}
