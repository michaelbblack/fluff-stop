// A garden's new rules, tried out in that garden with the real thing: one small job each, no clock. Like practice, a
// lesson never runs a script. It looks at what is there and says the next step, and puts the pieces back if they get lost.
import { LEVEL as L, has } from './level.js';
import { createSim, admit, guestById, RULES } from './sim.js';
import { PLAN_LESSONS } from './plans/lessons.js';
import { TRICKS } from './tricks.js';
export function createLesson({ tricks, roles, traits, people = [0] }) {
  const S = createSim({ roles, traits, book: [['bunny', 0, 'Mochi', null, null]], dayLength: 1e6 });
  S.arriveIn = 1e9;
  if (S.tram) S.tram.t = 1e9;
  S.hold = -1;
  S.pools.forEach(P => (P.warm = 1));
  const C = {
    S,
    people,
    lesson: true,
    get duo() {
      return C.people.length > 1;
    },
    stage: 0,
    now: null,
    done: false,
    count: 0,
    total: () => tricks.length,
    index: () => C.stage,
  };
  let seen = {},
    m = {}; // m: this stage's own notes
  const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
    humans = () => C.people.map(i => S.players[i]),
    near = list => {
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
  const st = (key, act, btn, target, text) => ({ key, act, btn, target: target && { x: target.x, z: target.z }, text }),
    wait = (key, text) => ({ key, text }),
    holder = f => humans().find(p => p.item && f(p.item));
  const hands = f => {
    const p = humans().every(p => p.item && !f(p.item)) && humans()[0];
    return (
      p &&
      st(
        'free',
        'putTable',
        'a',
        near(L.tables.filter((_, i) => !S.tables[i])) || p,
        'You need an empty paw. Put that down on a table {a}.',
      )
    );
  };
  const guest = () => guestById(S, m.g),
    seat = (list, i, patch) => {
      const g = admit(S, ['bunny', 0, 'Mochi', null, null], patch);
      m.g = g.id;
      list[i] = g.id;
      return g;
    };
  const lead = (kind, act, where, text) => {
    const g = guest();
    return g.state === 'follow'
      ? st(kind, act, 'a', where, text)
      : g.state === 'idle' || g.state === 'wait'
        ? st('invite', 'invite', 'a', g, 'Press {a} beside Mochi to bring them along.')
        : wait('move', 'On the way…');
  };
  const run = {
    doze() {
      if (seen.woke) return null;
      if (!guest()) {
        const P = L.pools[0],
          q = P.seats[0];
        seat(S.pools[0].seats, 0, {
          x: q.x,
          z: q.z,
          state: 'ready',
          pool: 0,
          spot: 0,
          soaked: true,
          wet: 1,
          sink: 1,
          asleep: true,
          late: RULES.doze,
          soakP: 1,
        });
      }
      return st(
        'wake',
        'wake',
        'a',
        L.pools[0],
        'A guest left in a ready pool too long falls asleep and keeps the seat. Stand by the pool and hold {a} to wake Mochi.',
      );
    },
    kettle() {
      const i = S.mortars.findIndex(q => q.item),
        k = S.mortars.findIndex(q => q.foam);
      if (seen.mopped) return null;
      if (m.brewed && !m.foam) {
        m.foam = true;
        if (k >= 0) return run.kettle();
        /* one has boiled over already */ const j = L.mortars.length - 1;
        S.mortars[j] = { item: null, p: 0, done: false, late: 0, foam: 1, k: 1, pot: S.mortars[j].pot, gone: false };
        S.events.push({ type: 'boilOver', x: L.mortars[j].x, z: L.mortars[j].z, i: j });
      }
      if (m.foam) {
        const j = Math.max(0, k);
        return (
          hands(() => false) ||
          st(
            'mop',
            'mop',
            'a',
            L.mortars[j],
            'That one was left too long and boiled over. The herb is lost. Hold {a} to mop up.',
          )
        );
      }
      const pour = holder(q => q.kind === 'fizz' && q.pot != null),
        spare = S.mortars.findIndex(q => q.gone);
      if (seen.pour && seen.stand && spare < 0) {
        m.brewed = true;
        return run.kettle();
      }
      if (pour) {
        const k = S.pools.findIndex(q => q.scent !== pour.item.type);
        if (k < 0) S.pools[0].scent = null;
        return st(
          'pour',
          'pour',
          'a',
          L.pools[Math.max(0, k)],
          'You are carrying the whole kettle. Pour it into this pool {a}.',
        );
      }
      if (holder(q => q.kind === 'pot'))
        return st(
          'stand',
          'putPot',
          'a',
          L.mortars[spare],
          'Now bring the kettle back to its stove {a}. You can also toss it there with {x}. An empty stove can’t brew.',
        );
      if (spare >= 0) {
        // put down somewhere: point at it, or put it back if it has gone astray
        const lone = q => q?.pot != null,
          t = S.tables.findIndex(lone),
          f = S.floor.find(q => lone(q.item));
        if (t >= 0)
          return hands(() => false) || st('lift', 'takeTable', 'a', L.tables[t], 'Pick the kettle up again {a}.');
        if (f) return hands(() => false) || st('lift', 'takeFloor', 'a', f, 'Pick the kettle up again {a}.');
        return wait('fly', 'There it goes…');
      }
      if (i >= 0) {
        S.mortars[i].late = Math.min(S.mortars[i].late, RULES.boil * 0.4);
        return S.mortars[i].done
          ? hands(() => false) ||
              st(
                'take',
                'takeMortar',
                'a',
                L.mortars[i],
                'It’s whistling! Lift the kettle off before it boils over {a}.',
              )
          : wait('brew', 'Now walk away. It brews by itself, so you can do something else. Listen for the whistle.');
      }
      const h = holder(q => q.kind === 'herb');
      return h
        ? st(
            'fill',
            'putMortar',
            'a',
            near(L.mortars.filter((_, j) => !S.mortars[j].foam)) || L.mortars[0],
            'Drop it in a kettle {a}. No need to stay.',
          )
        : hands(() => false) ||
            st(
              'herb',
              'takeHerb',
              'a',
              near(L.herbs),
              'These gardens use kettles instead of stone bowls. Pick any herb {a}.',
            );
    },
    flit() {
      if (seen.flit) return null;
      if (!S.flit) S.flitIn = 0;
      else S.flit.t = Math.min(S.flit.t, RULES.flitStay - 2);
      const f = S.flit || L.photo.camera;
      return {
        key: 'flit',
        btn: 'b',
        act: 'high',
        target: { x: f.x, z: f.z },
        text: 'A golden butterfly keeps just out of a walker’s reach. Get close, face it and dash {b}. It fills a third of your high paw.',
      };
    },
    shy() {
      if (seen.braver) return null;
      if (!guest())
        m.g = admit(S, ['bunny', 0, 'Mochi', null, null], {
          x: L.cushions[1].x,
          z: L.cushions[1].z,
          state: 'wait',
          cushion: 1,
          shy: true,
        }).id;
      return (
        hands(() => false) ||
        st(
          'shy',
          'pet',
          'x',
          guest(),
          'Mochi is shy and won’t come along yet. Stand close with empty paws and hold {x} to say hello.',
        )
      );
    },
    leaves() {
      return seen.leaves
        ? null
        : {
            key: 'leaves',
            target: near(L.piles),
            act: 'floor',
            text: 'Run straight through the leaf pile for a burst of zoomies. It heaps up again after a while.',
          };
    },
    dryer() {
      if (!guest()) {
        const g = admit(S, ['bunny', 0, 'Mochi', null, null], {
          x: L.mats[0].x - 1.6,
          z: L.mats[0].z + (L.mats[0].z + 1.7 < L.bounds.z1 ? 1.7 : -1.7), // on the terrace, wherever the dryers stand
          state: 'idle',
          soaked: true,
          wet: 1,
        });
        m.g = g.id;
      }
      const g = guest();
      if (g.state === 'mat' && g.wet > 0)
        return wait('dry', 'No towel needed. The warm air does the drying, so go and do something else.');
      if (g.wet > 0)
        return lead('seat', 'mat', near(L.mats), 'There are no towels here. Lead Mochi to a dryer and press {a}.');
      m.t = (m.t || 0) + 1; // wherever somebody has taken them since
      if (m.t > 100) return null;
      return wait('dried', 'Dry! Fetch them whenever you like.');
    },
    poof() {
      if (seen.brushed) return null;
      if (!guest())
        seat(S.mats, 0, {
          x: L.mats[0].x,
          z: L.mats[0].z,
          state: 'mat',
          spot: 0,
          soaked: true,
          fluff: 1,
          late: RULES.poof,
        });
      const g = guest();
      if (g.poof)
        return (
          hands(() => false) ||
          st('brush', 'brush', 'a', g, 'Poof! Left on the dryer too long. Hold {a} to brush them smooth again.')
        );
      if (g.poofed) return null;
      if (g.state !== 'mat') Object.assign(g, { state: 'leave' });
      return wait('dried', 'Watch what happens to somebody left on a dryer…');
    },
    ice() {
      const x = L.streams[0].x,
        a = { x: x - 2.2, z: 1.8 },
        b = { x: x + 2.2, z: 3.2 };
      if (!m.a) {
        if (humans().some(p => D(p, a) < 0.8)) m.a = true;
        else
          return { key: 'ice1', act: 'floor', target: a, text: 'The river is frozen. Walk to the arrow on this bank.' };
      }
      if (humans().some(p => D(p, b) < 0.7)) return null;
      return {
        key: 'ice2',
        act: 'floor',
        target: b,
        text: 'Now straight over the ice, no bridge needed. You slide, so let go of the stick early.',
      };
    },
    stove() {
      if (seen.stoke) return null;
      S.pools[0].warm = 0;
      for (let i = 1; i < S.pools.length; i++) S.pools[i].warm = 1;
      return holder(q => q.kind === 'log')
        ? st('stoke', 'stoke', 'a', L.pools[0], 'Carry it to the cold pool and press {a}.')
        : hands(() => false) ||
            st(
              'log',
              'takeLog',
              'a',
              L.wood,
              'Pools cool down here, and nobody can bathe in a cold one. Take a log from the woodpile {a}.',
            );
    },
    wilt() {
      if (seen.freshen) return null;
      const lying = S.tables.findIndex(q => q?.wilt),
        f = S.floor.find(q => q.item.wilt);
      if (holder(q => q.wilt))
        return st(
          'freshen',
          'freshen',
          'a',
          near(L.pools.map(p => ({ x: p.x, z: p.z }))),
          'Dip it in any pool {a} and it’s as good as new.',
        );
      if (lying < 0 && !f) {
        const i = S.tables.findIndex(q => !q);
        if (i < 0) S.tables[0] = null;
        S.tables[Math.max(0, i)] = { kind: 'crown', type: 'peony', age: RULES.wilt + 1, wilt: true };
        return run.wilt();
      }
      return (
        hands(() => false) ||
        (f
          ? st('lift', 'takeFloor', 'a', f, 'Pick the crown up {a}.')
          : st(
              'lift',
              'takeTable',
              'a',
              L.tables[lying],
              'Crowns droop if you hang on to them. This one has been left too long. Pick it up {a}.',
            ))
      );
    },
    fireflies() {
      if (m.in) return null;
      S.hold = 2;
      if (!guest()) {
        const g = admit(S, ['bunny', 0, 'Mochi', null, null], {
          x: Math.max(-8, L.cushions[1].x),
          z: L.cushions[1].z,
          state: 'wait',
          cushion: 1,
        });
        m.g = g.id;
      }
      const g = guest();
      if (['in', 'soak', 'ready'].includes(g.state)) {
        m.in = true;
        return null;
      }
      return lead(
        'fly',
        'pool',
        L.pools[2],
        'Fireflies settle on one pool at a time. Bring Mochi to the glowing one while they are there {a} for 30 extra points.',
      );
    },
    tram() {
      const T = S.tram,
        x = L.streams[0].x,
        b = L.streams[0].bridges[0],
        far = { x: humans()[0].x < x ? x + 1.8 : x - 1.8, z: b.z };
      if (!m.rung) {
        m.rung = true;
        T.phase = 'open';
        T.t = 0;
        S.dayLength = 1e6;
      }
      if (T.phase === 'bell')
        return wait(
          'bell',
          'Ding ding! The gates are closing. The tram waits until nobody is on the track, so there is no rush.',
        );
      if (T.phase === 'shut') {
        m.side ??= humans().map(p => p.x < x);
        return wait('shut', 'Everyone waits while it rolls by. Use the time: make something, or toss things across.');
      }
      if (!m.side) return wait('bell', 'Listen for the bell…');
      T.t = 1e9;
      if (C.people.some((i, k) => m.side[k] !== undefined && S.players[i].x < x !== m.side[k])) return null;
      m.far ||= far;
      return { key: 'cross', act: 'floor', target: m.far, text: 'Gates up! Now you can cross.' };
    },
    belt() {
      if (m.sent && seen.took) return null;
      const B = S.belts.findIndex(q => q.length),
        any = near(L.herbs);
      if (B >= 0) {
        m.sent = true;
        const q = S.belts[B][0];
        return q.there
          ? hands(() => false) ||
              st('take', 'takeBelt', 'a', { x: q.x, z: L.belts[B].z }, 'It waits at the far end. Pick it up there {a}.')
          : wait('ride', 'Off it goes. Meet it on the other side, or let your partner take it.');
      }
      const p = holder(q => q.kind !== 'towel' || q.type);
      if (p)
        return st(
          'put',
          'putBelt',
          'a',
          {
            x: L.belts.reduce((a, q) => (Math.abs(q.x0 - p.x) < Math.abs(a.x0 - p.x) ? q : a)).x0,
            z: L.belts.reduce((a, q) => (Math.abs(q.x0 - p.x) < Math.abs(a.x0 - p.x) ? q : a)).z,
          },
          'Stand at the start of a belt and press {a} to put it on. One belt runs each way.',
        );
      return st('herb', 'takeHerb', 'a', any, 'Belts carry things over the water for you. Pick any herb {a}.');
    },
  };
  // what a plan's own lesson (plans/<name>/lesson.js) gets to work with. It returns the next step, or null once it is learnt.
  // m: this lesson's own notes. seen: counts events by type since it began. seat() makes Mochi and remembers them as guest().
  const kit = () => ({ S, C, m, seen, st, wait, holder, hands, guest, seat, lead, near, humans, admit });
  const clear = () => {
    S.guests.length = 0;
    S.pools.forEach(P => {
      P.seats.fill(null);
      P.warm = 1;
    });
    S.mats.fill(null);
    S.photo.spots.fill(null);
    S.hold = -1;
    for (const p of S.players) {
      p.item = null;
      p.work = null;
    }
    S.mortars.forEach((_, i) => {
      S.mortars[i] = {
        item: null,
        p: 0,
        done: false,
        late: 0,
        foam: 0,
        k: 1,
        pot: has('kettle') ? i : null,
        gone: false,
      };
    });
    S.tables.fill(null);
    S.belts.forEach(B => {
      B.length = 0;
    });
    S.floor.length = 0;
    S.tosses.length = 0;
    S.piles.fill(1); // run through on the way to something else
    S.flit = null;
    if (S.tram) {
      S.tram.phase = 'open';
      S.tram.t = 1e9;
    }
    seen = {};
    m = {};
  };
  C.look = () => {
    for (;;) {
      if (C.stage >= tricks.length) {
        C.done = true;
        C.now = null;
        return;
      }
      const k = tricks[C.stage],
        q = (run[k] || PLAN_LESSONS[k])(kit());
      if (q) {
        q.title = TRICKS[k].name;
        q.marks = q.target ? [{ x: q.target.x, z: q.target.z, p: -1, act: q.act, btn: q.btn }] : [];
        for (const o of q.marks) o.guest = S.guests.some(g => D(g, o) < 0.1);
        C.now = q;
        return;
      }
      C.learnt?.(k);
      clear();
      C.stage++;
      C.count++;
    }
  };
  C.before = () => {
    S.arriveIn = 1e9;
    if (tricks[C.stage] !== 'flit') S.flitIn = 1e9;
    S.pools.forEach(P => {
      if (L.wood && P.warm > 0.5) P.warm = 1;
    });
    for (const p of S.players) if (p.item?.kind === 'crown' && !p.item.wilt) p.item.age = 0;
    if (C.duo) return;
    const h = S.players[1 - C.people[0]],
      me = S.players[C.people[0]];
    for (const g of S.guests) if (g.leader === h.i) g.leader = me.i;
    if (h.item) {
      S.floor.push({ id: ++S.ids, item: h.item, x: h.x, z: h.z });
      h.item = null;
    }
  };
  C.after = events => {
    for (const e of events) seen[e.type] = (seen[e.type] || 0) + 1;
    if (m.sent && !S.belts.some(B => B.length)) seen.took = 1;
    C.look();
  };
  C.skip = () => {
    C.learnt?.(tricks[C.stage]);
    clear();
    C.stage++;
    C.count++;
    C.look();
  };
  C.look();
  return C;
}
