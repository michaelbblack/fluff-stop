// The snow friends round the pond: who is wanted where, balls hopping on, waking up, and the animals who came to see them.
import { DT, clamp, dice, dist, earn, ev, inspire } from '../common.js';
import { gave } from '../../sim/events.js';
import { LEVEL as L } from '../../level.js';
import { RAD, RING, SIZES, growing } from './balls.js';
import { GATE } from './snow.js';

// Points in every garden are about the same size: three stars are about three thousand. UNIT: what one point of old is worth now
export const UNIT = 4;
export const STACK = { duck: [0, 0], bunny: [1, 0], capybara: [2, 1], panda: [2, 1, 0], cat: [1, 1] }, // ball sizes, from the ground up
  BALL = [40, 100, 200],
  WHOLE = { duck: 40, bunny: 60, capybara: 140, panda: 160, cat: 180 }, // on top, when a friend is finished
  DUO = 80, // on top, for a large ball brought home by two
  CUDDLE = 12,
  KNACK = 12, // what a gift adds: to a cuddle, or to a friend they helped build
  VISIT = { duck: 20, bunny: 32, capybara: 68, panda: 80, cat: 0 }, // for every road that is open when a friend wakes: about half as much again
  OPEN = 4, // spots open at once
  MORE = 20, // with at least this many seconds left when everybody is awake, there is time for the snow cat
  FRONT = { x: 0, z: 4.5 }, // its place, in front of them all
  SPOTS = [];
export const NAMED = { duck: 'Duck', bunny: 'Bunny', capybara: 'Capybara', panda: 'Red panda', cat: 'Snow cat' };
// twelve spots at even steps round the oval, numbered like a clock: 0 is 12 o'clock at the back, 3 is on the right
{
  const N = 2400,
    pt = i => ({ x: Math.sin((i / N) * 2 * Math.PI) * RING.rx, z: -Math.cos((i / N) * 2 * Math.PI) * RING.rz }),
    far = [0];
  for (let i = 1; i <= N; i++) far.push(far[i - 1] + dist(pt(i), pt(i - 1)));
  for (let k = 0, i = 0; k < 24; k++) {
    while (far[i] < (far[N] * k) / 24) i++;
    SPOTS.push({ x: Math.round(pt(i).x * 1000) / 1000, z: Math.round(pt(i).z * 1000) / 1000 });
  }
}
/** Middle of spot k, and of the gap that follows it. */
export const spotAt = k => SPOTS[(k * 2) % 24],
  gapAt = k => SPOTS[(k * 2 + 1) % 24];

// the regular day: who, and at which spot
const REGULAR = [
  ['duck', 7, 'Waffles'],
  ['bunny', 5, 'Mochi'],
  ['capybara', 3, 'Gus'],
  ['duck', 10, 'Pickle'],
  ['bunny', 8, 'Pip'],
  ['panda', 1, 'Maple'],
  ['capybara', 6, 'Olive'],
  ['duck', 4, 'Noodle'],
  ['panda', 9, 'Rusty'],
  ['bunny', 2, 'Biscuit'],
  ['capybara', 11, 'Hank'],
  ['panda', 0, 'Ember'],
];
const KINDS = ['duck', 'bunny', 'capybara', 'panda'],
  NAMES = Object.fromEntries(KINDS.map(k => [k, REGULAR.filter(r => r[0] === k).map(r => r[2])]));
/** Who comes today. seed 0 is always the same; anything else is a new order, and always starts with small friends about. */
export function bookFor(seed) {
  if (!seed) return REGULAR.map(([species, spot, name], i) => ({ species, spot, name, variant: lap(REGULAR, i) }));
  const r = dice(seed * 7919 + 17),
    mixUp = a => {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
  // three batches with one of each, so the big ones never come all together; the first spot is always a duck
  const kinds = [0, 1, 2].flatMap(() => mixUp([...KINDS])),
    d = kinds.indexOf('duck');
  [kinds[0], kinds[d]] = [kinds[d], kinds[0]];
  // nobody likes sharing one panda at closing time: whoever is quicker to build comes last
  if (kinds[11] === 'panda') [kinds[10], kinds[11]] = [kinds[11], kinds[10]];
  // neighbours in time stand well apart: the two of them need elbow room
  const start = Math.floor(r() * 12),
    turn = r() < 0.5 ? 5 : 7;
  return kinds.map((species, i) => {
    const n = lap(
      kinds.map(k => [k]),
      i,
    );
    return { species, spot: (start + i * turn) % 12, name: NAMES[species][n], variant: n };
  });
}
const lap = (list, i) => list.slice(0, i).filter(q => q[0] === list[i][0]).length;

export const wants = f => (f.done || f.n >= f.slots.length ? -1 : f.slots[f.n].size);
export const openOnes = S => S.friends.filter(f => wants(f) >= 0);
/** "Waffles the duck needs a small ball" */
export const needs = f => `${NAMED[f.species]} needs a ${SIZES[wants(f)]} ball`;

/** "the bunny", in the middle of a sentence */
export const the = f => `the ${{ panda: 'red panda', cat: 'snow cat' }[f.species] || f.species}`;

export function openNext(S, quiet) {
  const q = S.book[S.next];
  if (!q) return;
  S.next++;
  const f = newFriend(S, q, spotAt(q.spot));
  // with the pond full, whoever this is for comes when it wakes
  const seat = freeSeat(S);
  if (seat >= 0) f.guest = comeAlong(S, f, seat, quiet).id;
  if (!quiet) ev(S, 'open', f, { f: f.id, species: f.species });
}
/** Everybody is awake and there is time left: one more, for the two who built them all. */
export function openCat(S) {
  S.cat = newFriend(S, { species: 'cat', variant: 0, name: 'You two', spot: -1 }, FRONT);
  S.cat.cuddled = true; // no waiting about for that: the day ends when it wakes
  ev(S, 'open', S.cat, { f: S.cat.id, species: 'cat' });
}
function newFriend(S, q, at) {
  const f = {
    id: ++S.ids,
    species: q.species,
    variant: q.variant,
    name: q.name,
    spot: q.spot,
    x: at.x,
    z: at.z,
    heading: Math.atan2(at.x * 0.35, at.z + 2.4), // out over the snow, and a little towards you
    slots: STACK[q.species].map(size => ({ size, on: false, t: 0, from: null, r: RAD[size] })),
    n: 0, // balls in place
    r: 0, // how wide it stands on the ground
    done: false,
    due: 0, // points for the last ball: shown together with the ones for waking up
    wakeIn: 0, // seconds from the last ball to waking up
    t: 0, // seconds since it opened, or since it woke
    cuddled: false,
    by: [false, false], // who brought something
    guest: 0,
  };
  S.friends.push(f);
  return f;
}
/** The last cloud is here: every spot that is left opens at once, so nobody is ever waiting for work. */
export function openAll(S) {
  if (S.rush) return;
  S.rush = true;
  const n = S.book.length - S.next;
  while (S.next < S.book.length) openNext(S);
  if (n) ev(S, 'rush', null, { n });
}
export const ringOf = (f, b) => (f.r ? f.r + b.r + 0.5 : 1.15);
/** The friend this ball is beside: one it fits if there is one, else simply the nearest. */
function beside(S, b) {
  let best = null,
    bk = 1e9;
  for (const f of S.friends) {
    const w = wants(f);
    if (w < 0) continue;
    const d = dist(f, b);
    if (d > ringOf(f, b)) continue;
    const k = d + (w === b.size ? 0 : 5);
    if (k < bk) {
      bk = k;
      best = f;
    }
  }
  return best;
}
/** Balls in the glow hop on when nobody holds them, or when they are rolled right up to the spot. */
export function stepRings(S) {
  for (const b of [...S.balls]) {
    const f = beside(S, b),
      fits = !!f && wants(f) === b.size;
    b.near = f && { id: f.id, fits, wants: wants(f) };
    if (!fits) {
      b.drop = false;
      continue;
    }
    const home = dist(f, b) < (f.r ? f.r + b.r + 0.08 : 0.4);
    if (!b.by.length || b.drop || (home && !growing(b))) hopOn(S, f, b);
  }
}
/** How high to write points over a friend: underneath the last ones while those are still rising, never on top of them. */
function clearOf(S, f, y) {
  const w = f.wrote,
    ago = w ? S.time - w.t : 9;
  if (ago < 1.9) y = Math.max(0.4, Math.min(y, w.y + ago * 0.55 - 0.75));
  f.wrote = { t: S.time, y };
  return y;
}
function hopOn(S, f, b) {
  const s = f.slots[f.n],
    who = b.last;
  s.on = true;
  s.t = 0;
  s.from = { x: b.x, z: b.z, roll: b.roll, heading: b.heading };
  f.n++;
  f.r ||= RAD[b.size];
  S.balls.splice(S.balls.indexOf(b), 1);
  for (const p of S.players) if (p.ball === b.id) p.ball = null; // A may still be held: nothing new starts until it is pressed again
  for (const i of who) {
    f.by[i] = true;
    S.players[i].cheer = 0.45;
    if (S.players[i].trait === 'sunny') {
      for (const p of S.players) p.buff = Math.max(p.buff, 3);
      gave(S, S.players[i], f);
    }
  }
  S.placed[b.size]++;
  const duo = b.size === 2 && who.length > 1;
  if (duo) S.duos++;
  const pts = BALL[b.size] + (duo ? DUO : 0),
    last = f.n === f.slots.length;
  if (last) f.due = pts;
  earn(S, pts, f, { ...(duo && { word: 'Together!' }), y: last ? 0 : clearOf(S, f, 1.2 + f.n * 0.4), show: !last });
  ev(S, 'hopOn', f, { f: f.id, k: f.n - 1, size: b.size, p: who[0] ?? 0, last, from: s.from });
  if (last) f.wakeIn = 0.7;
}
export function stepFriends(S) {
  for (const f of [...S.friends]) {
    f.t += DT;
    for (const s of f.slots) if (s.on) s.t += DT;
    if (f.wakeIn > 0 && (f.wakeIn -= DT) <= 0) wake(S, f);
  }
}
export function wake(S, f) {
  f.wakeIn = 0;
  f.done = true;
  f.t = 0;
  // one number for the whole moment, never three on top of each other
  earn(S, WHOLE[f.species], f, {
    word: 'Hello!',
    pts: WHOLE[f.species] + f.due,
    y: clearOf(S, f, 1.5 + f.slots.length * 0.4),
  });
  ev(S, 'friend', f, { f: f.id, species: f.species });
  f.by.forEach((had, i) => {
    const p = S.players[i];
    if (!had || !['patches', 'ranger', 'juniper'].includes(p.trait)) return;
    S.extra += KNACK;
    S.score += KNACK;
    gave(S, p, f, { pts: KNACK });
  });
  inspire(S, f.slots[0].size === 2 ? 1 : 0.6);
  if (f === S.cat) return;
  S.finished++;
  S.doneAt.push(S.time);
  for (const R of S.roads) if (R.open) visit(S, f, R.side);
  if (S.finished === 1 && !S.lesson && !S.roads.some(R => R.ever)) hope(S, f);
  // the animal it was made for cheers from the water, then makes room for the next one. The last few stay in for the evening
  const g = S.guests.find(q => q.id === f.guest) || fetch(S, f);
  if (g && g.mode === 'soak') meet(S, g, f);
  if (g && S.next < S.book.length) {
    g.seat = undefined;
    g.then = 'leave';
  }
  openNext(S);
}
/** The awake friend somebody could give a cuddle to from here. */
export const cuddly = (S, p) =>
  S.friends.filter(f => f.done && !f.cuddled && dist(f, p) < f.r + 1.25).sort((a, b) => dist(a, p) - dist(b, p))[0] ||
  null;
export function cuddle(S, p, f) {
  f.cuddled = true;
  S.cuddles++;
  p.heading = Math.atan2(f.x - p.x, f.z - p.z);
  p.cheer = 0.6;
  const more = p.trait === 'pj' ? KNACK : 0;
  S.extra += more;
  earn(S, CUDDLE + more, f, { y: clearOf(S, f, 1.7) });
  if (more) gave(S, p, f, { pts: more });
  ev(S, 'cuddle', f, { f: f.id, p: p.i, species: f.species });
}

/* ---- the animals: they soak while they wait, and cheer when the friend made for them wakes ---- */
const inPond = q => (q.x / 2.6) ** 2 + (q.z / 1) ** 2 < 1;
const gate = side => ({ x: side * (GATE + 0.9), z: 0 }),
  gapBy = side => gapAt(side > 0 ? 3 : 8); // just in front of three o'clock, and of nine
function animal(S, species, variant, name, at) {
  const g = {
    id: ++S.ids,
    species,
    variant,
    name,
    x: at.x,
    z: at.z,
    y: 0,
    heading: 0,
    speed: 0,
    state: 'idle',
    pose: undefined,
    size: 0.92,
    pool: 0,
    sink: 0,
    wet: 0,
    fluff: 0.4,
    dryP: 0,
    hearts: 0,
    happy: 0.7,
    petT: 0,
    crown: null,
    t: 0,
    mode: 'walk',
    way: [],
    then: 'soak',
    friend: 0,
    side: 0,
  };
  S.guests.push(g);
  return g;
}
const freeSeat = S => L.pools[0].seats.findIndex((_, i) => !S.guests.some(g => g.seat === i)),
  // by an open road if there is just one, else by the nearest gate
  sideFor = (S, f) => (S.roads[0].open === S.roads[1].open ? (f.x < 0 ? -1 : 1) : S.roads[0].open ? -1 : 1);
function comeAlong(S, f, seat, quiet) {
  const at = L.pools[0].seats[seat],
    side = sideFor(S, f);
  const g = animal(S, f.species, f.variant, f.name, quiet ? at : gate(side));
  g.seat = seat;
  g.friend = f.id;
  if (quiet) {
    g.mode = 'soak';
    g.sink = 1;
    g.state = 'soak';
    g.heading = at.x * 0.2;
  } else {
    g.way = [gapBy(side), at];
    ev(S, 'arrive', g, { g: g.id, species: g.species });
  }
  return g;
}
/** Nobody was waiting for this friend yet: its animal hurries in, if there is a seat left in the water. */
function fetch(S, f) {
  const seat = freeSeat(S);
  if (seat < 0) return null;
  const g = comeAlong(S, f, seat);
  f.guest = g.id;
  return g;
}
function meet(S, g, f) {
  g.mode = 'cheer';
  g.t = 0;
  g.petT = 2;
  g.heading = Math.atan2(f.x - g.x, f.z - g.z);
  ev(S, 'meet', g, { g: g.id, species: g.species });
}
const WOOLLY = ['Nimbus', 'Cumulus', 'Puff', 'Drift', 'Cirrus'];
/** Somebody woke up while this road was open: a woolly visitor strolls in along it, and pays. */
function visit(S, f, side) {
  const pts = VISIT[f.species],
    at = { x: side * 7.2, z: 0 };
  S.visits++;
  S.visitPts += pts;
  for (const R of S.roads) R.hope = true; // one path has paid: now show where the other could run
  earn(S, pts, at, { show: false }); // the stage writes it at the gate, small
  ev(S, 'visit', at, { side, pts, f: f.id, n: S.visits });
  // one from each gate sits here and watches; the one before makes room
  const here = S.guests.filter(q => q.species === 'sheep');
  for (const q of here) if (q.side === side && q.then === 'watch' && q.mode === 'watch') sendHome(S, q);
  if (here.length > 3 || here.some(q => q.side === side && q.then === 'watch')) return;
  const n = S.visits - 1,
    g = animal(S, 'sheep', n % 3, WOOLLY[n % WOOLLY.length], gate(side));
  g.side = side;
  g.way = [{ x: side * 5.5, z: -1.75 }]; // beside the path, with a view of everybody
  g.then = 'watch';
  ev(S, 'arrive', g, { g: g.id, species: g.species });
}
/** The first friend is awake and no path is open: somebody would love to come and see, but stands at the gate before all that snow. */
function hope(S, f) {
  const side = f.x < 0 ? -1 : 1,
    g = animal(S, 'sheep', 2, 'Nimbus', gate(side));
  S.roads.find(R => R.side === side).hope = true;
  g.side = side;
  g.way = [{ x: side * 8.3, z: 0 }];
  g.then = 'wait';
  const at = { x: side * 8.3, z: 0 },
    [a, b] = S.players;
  (dist(a, at) < dist(b, at) ? a : b).news = { say: 'A visitor! Roll them a green path', t: 5, first: true };
  ev(S, 'hope', at, { side, g: g.id });
}
/** The path is open at last: whoever waited there comes in. */
export function comeIn(S, side) {
  const g = S.guests.find(q => q.then === 'wait' && q.side === side);
  if (!g) return;
  g.way = [{ x: side * 5.5, z: -1.75 }];
  g.then = 'watch';
  g.home = null;
}
function sendHome(S, g) {
  const side = g.x < 0 ? -1 : 1;
  g.mode = 'walk';
  g.pose = undefined;
  // through the water to its end and out between two friends, or straight back along the path
  g.way = inPond(g) ? [{ x: side * 2.1, z: 0.3 }, gapBy(side), gate(side)] : [gate(side)];
  g.then = 'gone';
}
export function stepGuests(S) {
  for (const g of [...S.guests]) {
    g.t += DT;
    if (g.petT > 0) g.petT -= DT;
    if (g.way.length) {
      if (g.mode !== 'walk') {
        g.mode = 'walk';
        g.pose = undefined;
        g.seat = undefined;
        g.t = 0;
      }
      stroll(S, g);
    } else {
      g.speed = 0;
      if (g.mode === 'cheer' && g.t > 2.4) {
        g.mode = 'soak';
        if (g.then === 'leave') sendHome(S, g);
      } else if (g.mode === 'watch' || g.mode === 'wait') shuffle(S, g);
    }
    const wet = inPond(g),
      want = wet ? 1 : 0;
    g.sink = clamp(g.sink + Math.sign(want - g.sink) * DT * 3);
    g.y = Math.sin(g.sink * Math.PI) * 0.3; // a hop over the edge
    g.wet = Math.max(0, wet ? Math.min(1, g.wet + DT) : g.wet - DT * 0.25);
    g.state = g.sink > 0 ? 'soak' : 'idle';
    if (g.mode === 'walk') g.pose = g.sink > 0.5 ? 'soak' : 'stand';
    else if (g.mode === 'soak') g.pose = 'soak';
    else if (g.mode === 'cheer') g.pose = 'cheer';
  }
}
/** Whoever sits by the path scoots over for balls and paws, and back again afterwards. */
function shuffle(S, g) {
  g.home ||= { x: g.x, z: g.z };
  let dx = g.home.x - g.x,
    dz = g.home.z - g.z;
  for (const o of [...S.balls, ...S.players]) {
    const d = dist(g, o),
      room = (o.r || 0.3) + 0.75;
    if (d >= room) continue;
    dx = ((g.x - o.x) / (d || 1)) * 2;
    dz = ((g.z - o.z) / (d || 1)) * 2;
  }
  const d = Math.hypot(dx, dz),
    step = Math.min(d, DT * 2.6);
  if (d < 0.02) return;
  g.x = clamp(g.x + (dx / d) * step, L.bounds.x0 + 0.4, L.bounds.x1 - 0.4);
  g.z = clamp(g.z + (dz / d) * step, L.bounds.z0 + 0.4, L.bounds.z1 - 0.4);
  // but never in among the snow friends
  const e = Math.hypot(g.x / 4.8, g.z / 3.2);
  if (e < 1) {
    g.x /= e;
    g.z /= e;
  }
  g.speed = 1.2;
}
function stroll(S, g) {
  const to = g.way[0],
    d = dist(g, to),
    v = inPond(g) ? 1.3 : 2;
  const hx = (to.x - g.x) / (d || 1),
    hz = (to.z - g.z) / (d || 1);
  const step = Math.min(d, v * DT);
  g.x += hx * step;
  g.z += hz * step;
  // nobody is ever rolled over: they step aside for a ball, and it for nobody
  for (const b of S.balls) {
    const q = dist(g, b),
      room = b.r + 0.55;
    if (q >= room) continue;
    g.x += ((g.x - b.x) / (q || 1)) * (room - q);
    g.z += ((g.z - b.z) / (q || 1)) * (room - q);
  }
  g.speed = v;
  const h = Math.atan2(hx, hz) - g.heading;
  g.heading += Math.atan2(Math.sin(h), Math.cos(h)) * Math.min(1, DT * 9);
  if (d > 0.12) return;
  g.way.shift();
  if (g.way.length) return;
  g.speed = 0;
  g.t = 0;
  g.mode = g.then;
  if (g.then === 'gone') S.guests.splice(S.guests.indexOf(g), 1);
  else if (g.then === 'soak' || g.then === 'leave') {
    // in the water at last, and its friend may be awake already
    const f = S.friends.find(q => q.id === g.friend);
    g.mode = 'soak';
    if (f?.done) meet(S, g, f);
  } else if (g.then === 'wait') {
    g.pose = undefined;
    g.heading = (-Math.sign(g.x) * Math.PI) / 2;
  } else if (g.then === 'watch') {
    g.pose = 'sit';
    g.heading = -Math.sign(g.x) * 0.7;
  }
}
