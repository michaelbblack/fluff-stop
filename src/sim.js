// Pure, deterministic game logic. No three.js, no Date, no Math.random: same inputs => same day. Fixed 60 Hz step.
import { LEVEL as L, onLevel, has } from './level.js';
export const DT = 1 / 60;
export const SPECIES = {
  bunny: { walk: 4.7, soak: 7, dry: 2.4, quirk: 'Quick on their paws. Short soak.' },
  duck: { walk: 3.6, soak: 11, dry: 4.5, selfDry: true, quirk: 'Shakes dry on a mat. No towel needed!' },
  sheep: { walk: 3.6, soak: 11, dry: 5.6, quirk: 'So much wool! Dry together, twice as fast.' },
  capybara: { walk: 3.0, soak: 16, dry: 2.8, zen: true, quirk: 'Slow and zen. Pool-mates stay perfectly glowy.' },
  panda: { walk: 4.0, soak: 11, dry: 2.8, wander: true, quirk: 'Wanders off to sniff flowers if left waiting.' },
};
export const RULES = {
  glow: 5.5,
  heartEvery: 34,
  press: 2.4,
  weave: 2.8,
  dampDry: 13,
  photo: 3,
  petTime: 1.1,
  cap: 2,
  reach: 1.25,
  base: 100,
  heart: 20,
  perfect: 40,
  crown: 40,
  group: [0, 0, 30, 60],
  staff: 15,
  teeter: 0.34,
  dip: 1.9,
  firefly: 30,
  leaf: 2.6,
  leafBack: 14,
  // left too long (seconds): a guest nods off, a kettle boils over, a dryer goes poof, a pool goes cool, a crown droops. Then the time it takes to put right.
  doze: 11,
  wake: 2.2,
  brew: 5.5,
  boil: 11,
  mop: 1.8,
  dryer: 1.6,
  poof: 9,
  brush: 2.2,
  cool: 85,
  wilt: 26,
  belt: 1.5,
}; // teeter: how long you can lean over the bank before you fall in; dip: how long you are out of action
export const ROLES = {
  host: { name: 'Host', text: 'Leads 3 guests at once, and they walk faster.' },
  herbalist: { name: 'Herbalist', text: 'Presses fizz and weaves crowns twice as fast.' },
  fluffer: { name: 'Fluffer', text: 'Dries guests twice as fast.' },
  runner: { name: 'Runner', text: 'Moves faster and dashes more often.' },
};
// Arrivals follow the players, not the clock. The garden starts nearly empty and makes room for more as guests go home happy,
// so a slow pair is never swamped and a quick pair soon has a full house.
export const PACE = { room: 3, perServed: 0.5, most: 8, gap0: 15, gap1: 9, ramp: 120, quick: 2.5 };
export const roomFor = S => Math.min(PACE.most, PACE.room + Math.floor(S.served.length * PACE.perServed));
const gapNow = S => PACE.gap0 + (PACE.gap1 - PACE.gap0) * Math.min(1, S.time / PACE.ramp);
// Everyone on staff has a gift of their own, on top of whichever apron they wear.
export const TRAITS = {
  bee: { name: 'Bee', tag: 'big sister, always upset', text: 'Huge paws grind herbs, dry and brush much faster.' },
  pj: {
    name: 'PJ',
    tag: 'middle child, sweetheart',
    text: 'Pets and wakes guests twice as fast, and cheers up everyone nearby.',
  },
  kiko: { name: 'Kiko', tag: 'baby cousin, never afraid', text: 'Leaping the stream gives him the zoomies.' },
  marmalade: {
    name: 'Marmalade',
    tag: 'orange tabby, sun worshipper',
    text: 'Towels Marmalade hangs up dry three times as fast. Dryers speed up too.',
  },
  patches: {
    name: 'Patches',
    tag: 'calico cat, a bit artistic',
    text: 'Crowns Patches puts on win back a heart and score 20 extra.',
  },
  juniper: {
    name: 'Juniper',
    tag: 'Siamese cat, great listener',
    text: 'Guests near Juniper stay patient four times as long.',
  },
  sunny: {
    name: 'Sunny',
    tag: 'golden pup, lives for fetch',
    text: 'Tosses fly much further, and every catch brings the zoomies.',
  },
  crumpet: {
    name: 'Crumpet',
    tag: 'corgi, natural leader',
    text: 'Guests trot along half as fast again behind Crumpet.',
  },
  ranger: {
    name: 'Ranger',
    tag: 'German shepherd, keeps everyone together',
    text: 'Photos Ranger takes score 20 extra for every guest.',
  },
  koda: { name: 'Koda', tag: 'husky, never tired', text: 'Dashes come back twice as fast.' },
  cocoa: {
    name: 'Cocoa',
    tag: 'chocolate lab, water dog',
    text: 'Guests Cocoa leads to a pool keep their glow twice as long.',
  },
};
export const GIFT = {
  paws: 1.6,
  petTime: 0.55,
  petReach: 3,
  zoom: 4.5,
  peg: 3,
  photo: 20,
  crown: 20,
  calm: 0.25,
  calmReach: 3.4,
  fetch: 1.7,
  herd: 1.5,
  dash: 0.5,
  glow: 2,
};
// A gift at work: said out loud, and counted for the end of the day. n = times, sec = seconds saved, pts = points, hearts.
const gave = (S, p, at, o = {}) => {
  const G = (p.gift ||= { n: 0, sec: 0, pts: 0, hearts: 0 });
  G.n++;
  for (const k of ['sec', 'pts', 'hearts']) G[k] += o[k] || 0;
  ev(S, 'gift', at, { p: p.i, trait: p.trait, ...o });
};
// [species, variant, name, scent, crown]
export const REGULARS = [
  ['bunny', 0, 'Mochi', null, null],
  ['capybara', 0, 'Gus', 'yuzu', null],
  ['bunny', 1, 'Pip', 'yuzu', null],
  ['sheep', 0, 'Nimbus', 'mint', null],
  ['duck', 0, 'Waffles', 'mint', 'daisy'],
  ['panda', 0, 'Maple', 'lavender', 'peony'],
  ['bunny', 2, 'Biscuit', 'lavender', 'peony'],
  ['capybara', 1, 'Olive', 'mint', 'daisy'],
  ['duck', 1, 'Pickle', 'mint', null],
  ['sheep', 1, 'Cumulus', 'yuzu', 'poppy'],
  ['panda', 1, 'Rusty', 'yuzu', 'poppy'],
  ['bunny', 0, 'Clover', null, 'daisy'],
  ['sheep', 2, 'Fog', 'lavender', 'peony'],
  ['duck', 2, 'Noodle', 'lavender', 'peony'],
  ['capybara', 2, 'Hank', 'lavender', null],
  ['panda', 2, 'Ember', 'mint', 'daisy'],
  ['bunny', 1, 'Tofu', 'mint', 'daisy'],
  ['duck', 0, 'Dumpling', 'yuzu', 'poppy'],
  ['sheep', 0, 'Pudding', 'yuzu', 'poppy'],
  ['capybara', 0, 'Beans', 'yuzu', 'poppy'],
  ['bunny', 2, 'Sesame', null, 'peony'],
  ['panda', 0, 'Chestnut', 'lavender', 'daisy'],
  ['duck', 1, 'Pierogi', 'lavender', null],
  ['sheep', 1, 'Meringue', 'mint', 'daisy'],
  ['bunny', 0, 'Miso', 'mint', 'peony'],
  ['capybara', 1, 'Walnut', 'lavender', 'peony'],
  ['panda', 1, 'Paprika', 'yuzu', 'poppy'],
  ['duck', 2, 'Bagel', 'yuzu', 'daisy'],
  ['bunny', 1, 'Nori', 'lavender', 'poppy'],
  ['sheep', 2, 'Truffle', 'mint', 'peony'],
  ['capybara', 2, 'Yam', 'mint', null],
  ['panda', 2, 'Saffron', 'yuzu', 'poppy'],
  ['bunny', 2, 'Pepper', 'yuzu', 'poppy'],
  ['duck', 0, 'Ravioli', 'lavender', 'peony'],
  ['sheep', 0, 'Marshmallow', 'lavender', 'peony'],
  ['bunny', 0, 'Dot', null, 'daisy'],
];
export function dropIns(seed) {
  let s = seed >>> 0;
  const r = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = a => a[Math.floor(r() * a.length)];
  const names = REGULARS.map(g => g[2]);
  for (let i = names.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [names[i], names[j]] = [names[j], names[i]];
  }
  let sc = pick(['lavender', 'mint', 'yuzu']),
    fl = pick(['peony', 'daisy', 'poppy']),
    last = '';
  return names.map((n, i) => {
    let sp;
    do sp = pick(Object.keys(SPECIES));
    while (sp === last);
    last = sp;
    if (r() < 0.45) sc = pick(['lavender', 'mint', 'yuzu']);
    if (r() < 0.45) fl = pick(['peony', 'daisy', 'poppy']);
    return [sp, Math.floor(r() * 3), n, i === 0 || r() < 0.12 ? null : sc, i > 3 && r() < 0.68 ? fl : null];
  });
}

// The same guests in the same order every day: hand-written for the first garden, one fixed draw for each of the others.
export const regulars = () => (L.book === null ? REGULARS : dropIns(L.book));

/* ---------- collision + navigation (rebuilt for each garden) ---------- */
const circles = [],
  rects = [];
const under = (st, z, pad = 0) => st.bridges.find(b => Math.abs(z - b.z) < b.half + pad);
export const streamAt = (x, pad = 0) => L.streams.find(s => Math.abs(x - s.x) < s.half + pad);
export const onIce = x => L.water === 'ice' && !!streamAt(x);
export const inStream = (x, z, pad = 0) =>
  L.water !== 'ice' &&
  L.streams.some(s => Math.abs(x - s.x) < s.half + pad && !s.bridges.some(b => Math.abs(z - b.z) < b.half - pad * 0.6));
const inPool = (p, x, z, pad) => {
  const a = (x - p.x) / (p.rx + pad),
    b = (z - p.z) / (p.rz + pad);
  return a * a + b * b < 1;
};
function blocked(x, z, r) {
  if (z < L.bounds.z0 + r || z > L.bounds.z1 - r) return true;
  for (const c of circles) {
    const dx = x - c[0],
      dz = z - c[1],
      q = c[2] + r;
    if (dx * dx + dz * dz < q * q) return true;
  }
  for (const c of rects) if (Math.abs(x - c[0]) < c[2] + r && Math.abs(z - c[1]) < c[3] + r) return true;
  for (const p of L.pools) if (inPool(p, x, z, r)) return true;
  return inStream(x, z, r * 0.8);
}
const CS = 0.3,
  GX0 = -10.5,
  GZ0 = -5.1,
  GW = 71,
  GH = 36,
  solid = new Uint8Array(GW * GH);
const FILL = new Uint8Array(GW * GH);
const cell = (x, z) =>
  Math.min(GH - 1, Math.max(0, Math.round((z - GZ0) / CS))) * GW +
  Math.min(GW - 1, Math.max(0, Math.round((x - GX0) / CS)));
onLevel(() => {
  circles.length = rects.length = 0;
  L.herbs.forEach(h => rects.push([h.x, h.z - 0.15, 0.62, 0.38]));
  L.flowers.forEach(h => rects.push([h.x, h.z + 0.1, 0.58, 0.3]));
  if (L.wood) circles.push([L.wood.x, L.wood.z, 0.5]);
  (L.belts || []).forEach(b => rects.push([(b.x0 + b.x1) / 2, b.z, Math.abs(b.x1 - b.x0) / 2 + 0.15, 0.3]));
  L.mortars.forEach(m => circles.push([m.x, m.z, 0.42]));
  L.benches.forEach(m => circles.push([m.x, m.z, 0.45]));
  L.tables.forEach(m => circles.push([m.x, m.z, 0.4]));
  const A = L.photo.arch,
    C = L.photo.camera;
  if (L.pegs.length)
    rects.push([(L.pegs[0].x + L.pegs[3].x) / 2, L.pegs[0].z - 0.25, (L.pegs[3].x - L.pegs[0].x) / 2 + 0.65, 0.12]);
  circles.push([A.x - 1.95, A.z, 0.2], [A.x + 1.95, A.z, 0.2], [C.x, C.z, 0.3]);
  rects.push(...L.walls); // walls: the rocks behind the pools
  for (let j = 0; j < GH; j++)
    for (let i = 0; i < GW; i++) solid[j * GW + i] = blocked(GX0 + i * CS, GZ0 + j * CS, 0.24) ? 1 : 0;
  // pockets nobody can walk to count as solid, so nothing is ever sent or dropped there
  FILL.fill(0);
  const q = [openCell(cell(L.starts[0].x, L.starts[0].z))];
  FILL[q[0]] = 1;
  while (q.length) {
    const c = q.pop(),
      x = c % GW,
      z = (c / GW) | 0;
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const i = x + dx,
        j = z + dz;
      if (i < 0 || j < 0 || i >= GW || j >= GH) continue;
      const n = j * GW + i;
      if (!FILL[n] && !solid[n]) {
        FILL[n] = 1;
        q.push(n);
      }
    }
  }
  for (let i = 0; i < solid.length; i++) if (!FILL[i]) solid[i] = 1;
});
const canLeap = (st, z, dir) => !solid[cell(st.x + dir * (st.half + 0.54), z)];
function openCell(c) {
  if (!solid[c]) return c;
  const cx = c % GW,
    cz = (c / GW) | 0;
  for (let r = 1; r < 12; r++) {
    let best = -1,
      bd = 1e9;
    for (let dz = -r; dz <= r; dz++)
      for (let dx = -r; dx <= r; dx++) {
        const x = cx + dx,
          z = cz + dz;
        if (x < 0 || z < 0 || x >= GW || z >= GH || solid[z * GW + x]) continue;
        const d = dx * dx + dz * dz;
        if (d < bd) {
          bd = d;
          best = z * GW + x;
        }
      }
    if (best >= 0) return best;
  }
  return c;
}
// cells where somebody is sitting, working or just standing. Walkers plan their way round them, except right where they set off and where they are headed.
const crowd = new Uint8Array(GW * GH),
  marked = [];
const still = []; // still: who is holding still this tick, {x, z, r, o}
function markCrowd() {
  // 3: a seated guest or somebody at work, 1: somebody who would make way
  for (const c of marked) crowd[c] = 0;
  marked.length = 0;
  for (const q of still) {
    const R = q.r + 0.31,
      n = Math.ceil(R / CS),
      cx = Math.round((q.x - GX0) / CS),
      cz = Math.round((q.z - GZ0) / CS);
    for (let j = cz - n; j <= cz + n; j++)
      for (let i = cx - n; i <= cx + n; i++) {
        if (i < 0 || j < 0 || i >= GW || j >= GH || Math.hypot(GX0 + i * CS - q.x, GZ0 + j * CS - q.z) > R) continue;
        const c = j * GW + i;
        if (!crowd[c]) marked.push(c);
        crowd[c] |= q.soft ? 1 : 3;
      }
  }
}
export function clearLine(x0, z0, x1, z1, people = true) {
  const d = Math.hypot(x1 - x0, z1 - z0),
    n = Math.ceil(d / 0.15);
  for (let i = 1; i <= n; i++) {
    const c = cell(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n);
    if (solid[c] || (people && crowd[c] && (d * i) / n > 0.5 && d - (d * i) / n > 0.5)) return false;
  }
  return true;
}
const gs = new Float32Array(GW * GH),
  from = new Int32Array(GW * GH),
  fs = new Float32Array(GW * GH),
  heap = [];
export function findPath(x0, z0, x1, z1, people = true, wide = 99, mask = 1) {
  const s = openCell(cell(x0, z0)),
    e = openCell(cell(x1, z1)),
    ex = e % GW,
    ez = (e / GW) | 0;
  gs.fill(1e9);
  from.fill(-1);
  heap.length = 0;
  gs[s] = 0;
  fs[s] = 0;
  heap.push(s);
  const up = i => {
    while (i) {
      const p = (i - 1) >> 1;
      if (fs[heap[p]] <= fs[heap[i]]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const r = heap[0],
      l = heap.pop();
    if (heap.length) {
      heap[0] = l;
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= heap.length) break;
        if (c + 1 < heap.length && fs[heap[c + 1]] < fs[heap[c]]) c++;
        if (fs[heap[i]] <= fs[heap[c]]) break;
        [heap[c], heap[i]] = [heap[i], heap[c]];
        i = c;
      }
    }
    return r;
  };
  while (heap.length) {
    const c = pop();
    if (c === e) break;
    const cx = c % GW,
      cz = (c / GW) | 0;
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue;
        const x = cx + dx,
          z = cz + dz;
        if (x < 0 || z < 0 || x >= GW || z >= GH) continue;
        const n = z * GW + x;
        if (
          solid[n] ||
          Math.abs(GX0 + x * CS) > wide ||
          (people &&
            crowd[n] & mask &&
            (x - (s % GW)) ** 2 + (z - ((s / GW) | 0)) ** 2 > 3 &&
            (x - ex) ** 2 + (z - ez) ** 2 > 3)
        )
          continue;
        if (dx && dz && (solid[cz * GW + x] || solid[z * GW + cx])) continue;
        const g = gs[c] + (dx && dz ? 1.4142 : 1);
        if (g < gs[n] - 1e-4) {
          gs[n] = g;
          from[n] = c;
          fs[n] = g + Math.hypot(x - ex, z - ez);
          heap.push(n);
          up(heap.length - 1);
        }
      }
  }
  const out = [];
  let c = e;
  if (from[e] < 0 && e !== s) return people ? findPath(x0, z0, x1, z1, mask === 1, wide, 2) : [{ x: x1, z: z1 }];
  while (c !== s && c >= 0) {
    out.push({ x: GX0 + (c % GW) * CS, z: GZ0 + ((c / GW) | 0) * CS });
    c = from[c];
  }
  out.reverse();
  if (clearLine(x1, z1, x1, z1)) out.push({ x: x1, z: z1 });
  return out;
}
// People and seated guests are in the way too. Given a direction to walk in, bend it just enough to pass whoever stands there.
export function around(o, r, dx, dz, dist) {
  let best = null,
    bd = 0.75;
  for (const q of still) {
    if (q.o === o) continue;
    const ex = q.x - o.x,
      ez = q.z - o.z,
      R = r + q.r + 0.05,
      along = ex * dx + ez * dz,
      side = ex * dz - ez * dx,
      d = Math.hypot(ex, ez) - R;
    if (along <= 0 || along > dist + 0.1 || Math.abs(side) > R || d > bd) continue;
    bd = d;
    best = { ex, ez, side, R };
  }
  if (!best) return [dx, dz];
  const l = Math.hypot(best.ex, best.ez) || 1,
    nx = best.ex / l,
    nz = best.ez / l,
    k = Math.min(1, Math.max(0, (l - best.R) / 0.75)),
    way = s => {
      let tx = nz * s,
        tz = -nx * s;
      const q = 1 - k * 0.6;
      tx = dx * (1 - q) + tx * q;
      tz = dz * (1 - q) + tz * q;
      const m = Math.hypot(tx, tz) || 1;
      return [tx / m, tz / m];
    };
  const first = o.side2 && o.sideT > 0 ? o.side2 : best.side > 0 ? -1 : 1;
  for (const s of [first, -first]) {
    const w = way(s);
    if (!solid[cell(o.x + w[0] * 0.5, o.z + w[1] * 0.5)]) {
      o.side2 = s;
      o.sideT = 0.8;
      return w;
    }
  }
  return [dx, dz];
}
// steer an agent (with .path cache) towards a point; returns true when there
export function steer(o, tx, tz, spd, stop = 0.12) {
  if (solid[cell(tx, tz)]) {
    const c = openCell(cell(tx, tz));
    tx = GX0 + (c % GW) * CS;
    tz = GZ0 + ((c / GW) | 0) * CS;
    stop = Math.max(stop, 0.2);
  }
  const d = Math.hypot(tx - o.x, tz - o.z);
  if (d < stop) {
    o.speed = 0;
    o.path = null;
    return true;
  }
  // dithering in front of somebody? After two seconds of getting nowhere, walk straight on: whoever is only standing there gets nudged aside
  if ((o.wt = (o.wt || 0) + DT) > 2) {
    if (Math.hypot(o.x - o.wx, o.z - o.wz) < 0.7 && d > 0.7) {
      o.shove = 1.6;
      o.path = null;
    }
    o.wt = 0;
    o.wx = o.x;
    o.wz = o.z;
  }
  if (o.wx === undefined) {
    o.wx = o.x + 9;
    o.wz = o.z;
  }
  if (o.shove > 0) o.shove -= DT;
  const mind = !(o.shove > 0);
  let gx = tx,
    gz = tz;
  if (!clearLine(o.x, o.z, tx, tz, mind)) {
    if (!o.path || !o.path.length || Math.hypot(o.px - tx, o.pz - tz) > 0.6 || (o.pt -= DT) < 0) {
      o.path = findPath(o.x, o.z, tx, tz, mind);
      o.px = tx;
      o.pz = tz;
      o.pt = 0.8;
    }
    while (
      o.path.length > 1 &&
      (Math.hypot(o.path[0].x - o.x, o.path[0].z - o.z) < 0.25 || clearLine(o.x, o.z, o.path[1].x, o.path[1].z, mind))
    )
      o.path.shift();
    if (o.path.length) {
      gx = o.path[0].x;
      gz = o.path[0].z;
    }
  } else o.path = null;
  const ex = gx - o.x,
    ez = gz - o.z,
    e = Math.hypot(ex, ez) || 1,
    step = Math.min(e, spd * DT);
  if (o.sideT > 0) o.sideT -= DT;
  let ux = ex / e,
    uz = ez / e;
  if (mind && Math.hypot(tx - o.x, tz - o.z) > 0.9) [ux, uz] = around(o, WIDE[o.species], ux, uz, e);
  if (solid[cell(o.x + ux * step, o.z + uz * step)]) {
    ux = ex / e;
    uz = ez / e;
  }
  o.x += ux * step;
  o.z += uz * step;
  o.speed = step / DT;
  turn(o, Math.atan2(ux, uz), 10);
  return false;
}
function turn(o, h, k) {
  let d = (h - o.heading) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  o.heading += d * Math.min(1, k * DT);
}

/* ---------- state ---------- */
const empty = () => ({ item: null, p: 0, done: false, late: 0, foam: 0, k: 1 }),
  filled = (type, k = 1) => ({ ...empty(), item: type, k });
export function createSim({
  roles = ['host', 'herbalist'],
  traits = [],
  book = regulars(),
  dayLength = L.dayLength,
} = {}) {
  return {
    time: 0,
    t01: 0,
    tick: 0,
    dayLength,
    over: false,
    score: 0,
    book,
    next: 0,
    arriveIn: 0,
    roles,
    ids: 0,
    photos: [],
    served: [],
    players: L.starts.map((s, i) => ({
      i,
      x: s.x,
      z: s.z,
      y: 0,
      heading: 0,
      vx: 0,
      vz: 0,
      speed: 0,
      item: null,
      work: null,
      workP: 0,
      target: null,
      xtarget: null,
      role: roles[i],
      trait: traits[i] || null,
      dash: 0,
      dashCd: 0,
      hop: false,
      call: 0,
      buff: 0,
      pet: 0,
      trail: [],
      prev: 0,
      cheer: 0,
      xLock: 0,
      workFree: false,
      leap: null,
      ytarget: null,
      lean: 0,
      dip: null,
      knock: null,
      boop: 0,
      stats: { fizz: 0, crowns: 0, dried: 0, invites: 0, pets: 0, tosses: 0, catches: 0, photos: 0, dist: 0 },
    })),
    guests: [],
    pools: L.pools.map((p, i) => ({
      scent: null,
      last: null,
      mix: 0,
      seats: p.seats.map(() => null),
      warm: 1 - i * 0.22,
      wakeP: 0,
    })),
    mortars: L.mortars.map(empty),
    benches: L.benches.map(empty),
    pegs: L.pegs.map(() => ({ state: 'dry', p: 1 })),
    mats: L.mats.map(() => null),
    tables: L.tables.map(() => null),
    photo: { spots: [null, null, null], t: null, by: -1 },
    tosses: [],
    floor: [],
    events: [],
    hipaws: 0,
    hipawCd: 0,
    use: { pool: 0, mat: 0 },
    level: L.id,
    piles: (L.piles || []).map(() => 1),
    fly: -1,
    dips: 0,
    belts: (L.belts || []).map(() => []),
    tram: L.tram ? { phase: 'open', t: L.tram.first, n: 0 } : null,
    late: { doze: 0, kettle: 0, dryer: 0, stove: 0, wilt: 0 },
    bumpCd: 0,
  };
}
const ev = (S, type, o, x) => S.events.push({ type, x: o?.x ?? 0, z: o?.z ?? 0, ...x });
export const guestById = (S, id) => (id == null ? null : S.guests.find(g => g.id === id) || null);
const parade = (S, i) => {
  let n = 0;
  for (const g of S.guests) if ((g.state === 'follow' || g.state === 'out') && g.leader === i) n++;
  return n;
};
const cap = p => (p.role === 'host' ? 3 : RULES.cap);
export const followersOf = (S, i) =>
  S.guests.filter(g => g.state === 'follow' && g.leader === i).sort((a, b) => a.order - b.order);
// what this guest needs next: 'soak' | 'dry' | 'crown' | 'photo'
export const needOf = g =>
  !g.soaked ? 'soak' : g.wet > 0 ? 'dry' : g.poof ? 'brush' : g.wantCrown && !g.crown ? 'crown' : 'photo';
const REST = { wait: 1, idle: 1, mat: 1, spot: 1 }; // resting on land; can be petted
const inviteable = g => g.state === 'wait' || g.state === 'idle' || (g.state === 'mat' && g.wet === 0 && !g.poof);

function guestOf(S, [species, variant, name, scent, crown], slot) {
  return {
    id: ++S.ids,
    species,
    variant,
    name,
    scent,
    wantCrown: crown,
    crown: null,
    x: L.gate.x - 0.6,
    z: L.gate.z,
    y: 0,
    heading: Math.PI / 2,
    speed: 0,
    state: 'arrive',
    cushion: slot,
    leader: -1,
    order: 0,
    wet: 0,
    fluff: 0,
    soaked: false,
    soakP: 0,
    soakNeed: SPECIES[species].soak,
    glow: 0,
    dryP: 0,
    dryBy: 0,
    hearts: 3,
    mood: 0,
    perfect: false,
    happy: 0.5,
    t: 0,
    emote: null,
    emoteT: 0,
    petT: 0,
    log: { arrive: S.time },
  };
}
// put somebody straight into the garden, already part way through a visit (lessons)
export function admit(S, who, patch) {
  const g = Object.assign(guestOf(S, who, 0), { cushion: -1 }, patch);
  S.guests.push(g);
  return g;
}
function spawn(S) {
  const slot = L.cushions.findIndex((_, i) => !S.guests.some(g => g.cushion === i));
  if (slot < 0) return false;
  const g = guestOf(S, S.book[S.next % S.book.length], slot);
  S.next++;
  if (S.next === 1) {
    g.x = L.cushions[slot].x;
    g.z = L.cushions[slot].z;
    g.state = 'wait';
  }
  S.guests.push(g);
  ev(S, 'arrive', g, { g: g.id, species: g.species });
  return true;
}
function follow(S, p, g) {
  const n = parade(S, p.i);
  if (n >= cap(p)) return false;
  if (g.state === 'mat') S.mats[g.spot] = null;
  g.state = 'follow';
  g.leader = p.i;
  g.order = S.tick + n * 0.1;
  g.cushion = -1;
  g.log.invite ??= S.time;
  g.path = null;
  g.t = 0;
  p.stats.invites++;
  ev(S, 'invite', g, { p: p.i, g: g.id, species: g.species });
  if (p.trait === 'crumpet') gave(S, p, g);
  return true;
}
const say = (g, e) => {
  g.emote = e;
  g.emoteT = 1.6;
};
// a pool can be (re)scented unless someone still soaking in it wants something else
export function canPour(S, i, type) {
  const P = S.pools[i];
  return (
    P.scent !== type &&
    P.seats.every(id => {
      const o = guestById(S, id);
      return !o || o.soaked || !o.scent || o.scent === type;
    })
  );
}
export function poolAccepts(S, i, g) {
  if (g.soaked) return false;
  const P = S.pools[i];
  if (!P.seats.includes(null)) return false;
  if (!g.scent) return true;
  if (P.scent) return P.scent === g.scent;
  return !P.seats.some(id => {
    const o = guestById(S, id);
    return o && o.scent && o.scent !== g.scent && !o.soaked;
  });
}
const isUp = g => g?.state === 'ready' && !g.asleep,
  asleepIn = (S, i) => S.pools[i].seats.some(id => guestById(S, id)?.asleep);
function usePool(S, p, i) {
  // bring rested guests out, let waiting ones in: one press
  const P = S.pools[i],
    D = L.pools[i].door;
  let did = false;
  const fl = followersOf(S, p.i);
  let room = cap(p) - parade(S, p.i);
  // guests coming in free up places in the parade, so do both sides together
  const outs = P.seats.map((id, s) => [guestById(S, id), s]).filter(([g]) => g && isUp(g));
  let free = P.seats.filter(x => x === null).length + outs.length;
  const entering = [],
    vac = outs.length > 0 && P.seats.every(id => id === null || outs.some(([g]) => g.id === id));
  for (const g of fl)
    if (!g.soaked && entering.length < free) {
      if (vac || !g.scent || !P.scent || P.scent === g.scent) entering.push(g);
    }
  room += entering.length;
  let k = 0;
  for (const [g, s] of outs) {
    if (k >= room) break;
    k++;
    P.seats[s] = null;
    g.state = 'out';
    g.t = 0;
    g.fx = g.x;
    g.fz = g.z;
    {
      const e = P.seats.length > 1 ? (s ? 1 : -1) : p.x > D.x ? -1 : 1,
        bx = p.x + e * 0.74,
        bz = Math.max(p.z, D.z) + 0.06,
        ok = Math.abs(p.x - D.x) < 1 && !solid[cell(bx, bz)];
      g.tx = ok ? bx : D.x + (s - 0.5) * 0.7;
      g.tz = ok ? bz : D.z + 0.1;
    }
    g.leader = p.i;
    g.wet = 1;
    g.perfect = g.glow > 0 || g.zen;
    g.log.out = S.time;
    g.log.perfect = g.perfect;
    g.order = S.tick + 5 + s * 0.1;
    did = true;
    p.stats.invites++;
    ev(S, 'out', g, { p: p.i, g: g.id, perfect: g.perfect, species: g.species });
  }
  if (did && P.scent && P.seats.every(x => x === null) && outs.some(([g]) => g.scent === P.scent)) {
    /* used water runs clear again */ if (!(entering.length && entering.some(g => g.scent === P.scent || !g.scent))) {
      P.last = P.scent;
      P.scent = null;
    }
  }
  for (const g of entering) {
    if (!poolAccepts(S, i, g)) {
      say(g, g.scent);
      continue;
    }
    const s = P.seats.indexOf(null);
    if (s < 0) break;
    P.seats[s] = g.id;
    g.state = 'in';
    g.t = 0;
    g.pool = i;
    g.spot = s;
    g.leader = -1;
    g.glowK = p.trait === 'cocoa' ? GIFT.glow : 1;
    did = true;
    g.fly = i === S.fly;
    ev(S, 'enter', g, { g: g.id, fly: g.fly });
    if (p.trait === 'cocoa') gave(S, p, L.pools[i]);
  }
  if (!did)
    for (const g of fl)
      if (!g.soaked && g.scent && P.scent && P.scent !== g.scent) {
        say(g, g.scent);
        ev(S, 'nope', g);
      }
  return did;
}
const near = (p, o) => {
  const fx = p.x + Math.sin(p.heading) * 0.4,
    fz = p.z + Math.cos(p.heading) * 0.4;
  return Math.hypot(o.x - fx, o.z - fz);
};
const poolDist = (p, P) => {
  const fx = p.x + Math.sin(p.heading) * 0.4,
    fz = p.z + Math.cos(p.heading) * 0.4;
  const a = (fx - P.x) / P.rx,
    b = (fz - P.z) / P.rz,
    r = Math.hypot(a, b);
  return Math.max(0, (r - 1) * Math.min(P.rx, P.rz));
};

// Best "A" action for player p right now, or null. label is shown as the button prompt.
export function resolveA(S, p) {
  let best = null,
    bd = 1e9;
  const c = (d, o, bias = 0) => {
    if (d < RULES.reach && d + bias < bd) {
      bd = d + bias;
      best = o;
    }
  };
  const it = p.item,
    k = it?.kind;
  const fl = followersOf(S, p.i),
    R = (kind, i, o, act, label) => ({ kind, i, x: o.x, z: o.z, act, label });
  if (!it) {
    L.herbs.forEach((h, i) => c(near(p, h) - 0.3, R('herb', i, h, 'takeHerb', 'Pick ' + h.type)));
    L.flowers.forEach((h, i) => c(near(p, h) - 0.2, R('flower', i, h, 'takeFlower', 'Pick ' + h.type)));
    S.mortars.forEach((m, i) =>
      m.foam > 0
        ? c(near(p, L.mortars[i]), R('mortar', i, L.mortars[i], 'mop', 'Mop up'))
        : m.item &&
          (m.done || !has('kettle')) &&
          c(
            near(p, L.mortars[i]),
            R('mortar', i, L.mortars[i], m.done ? 'takeMortar' : 'work', m.done ? 'Take' : 'Grind'),
          ),
    );
    if (L.wood) c(near(p, L.wood) - 0.2, R('wood', 0, L.wood, 'takeLog', 'Log'));
    S.belts.forEach((B, i) =>
      B.forEach(q =>
        c(near(p, { x: q.x, z: L.belts[i].z }) - 0.1, {
          kind: 'belt',
          i,
          id: q.id,
          x: q.x,
          z: L.belts[i].z,
          act: 'takeBelt',
          label: 'Take',
        }),
      ),
    );
    for (const g of S.guests)
      if (g.poof && g.state === 'mat')
        c(near(p, g), { kind: 'guest', i: g.id, x: g.x, z: g.z, act: 'brush', label: 'Brush' }, -0.1);
    S.benches.forEach(
      (m, i) =>
        m.item &&
        c(near(p, L.benches[i]), R('bench', i, L.benches[i], m.done ? 'takeBench' : 'work', m.done ? 'Take' : 'Weave')),
    );
    S.tables.forEach((t, i) => t && c(near(p, L.tables[i]), R('table', i, L.tables[i], 'takeTable', 'Take')));
    S.pegs.forEach(
      (t, i) => t.state === 'dry' && c(near(p, L.pegs[i]) - 0.2, R('peg', i, L.pegs[i], 'takePeg', 'Towel')),
    );
    S.floor.forEach((t, i) => c(near(p, t), R('floor', i, t, 'takeFloor', 'Take')));
  } else {
    if (k === 'herb') {
      S.mortars.forEach(
        (m, i) =>
          !m.item &&
          !m.foam &&
          c(near(p, L.mortars[i]), R('mortar', i, L.mortars[i], 'putMortar', has('kettle') ? 'Brew' : 'Grind'), -0.3),
      );
      L.herbs.forEach((h, i) =>
        c(
          near(p, h) - 0.3,
          R('herb', i, h, it.type === h.type ? 'putBack' : 'swapHerb', it.type === h.type ? 'Put back' : 'Swap'),
          0.4,
        ),
      );
    }
    if (k === 'flower') {
      S.benches.forEach(
        (m, i) => !m.item && c(near(p, L.benches[i]), R('bench', i, L.benches[i], 'putBench', 'Weave'), -0.3),
      );
      L.flowers.forEach((h, i) =>
        c(
          near(p, h) - 0.2,
          R('flower', i, h, it.type === h.type ? 'putBack' : 'swapFlower', it.type === h.type ? 'Put back' : 'Swap'),
          0.4,
        ),
      );
    }
    if (k === 'fizz')
      S.pools.forEach(
        (P, i) =>
          canPour(S, i, it.type) &&
          c(
            poolDist(p, L.pools[i]),
            R('pool', i, L.pools[i], 'pour', P.scent ? 'Change scent' : 'Add fizz'),
            P.scent ? 0.5 : -0.5,
          ),
      );
    if (k === 'towel')
      S.pegs.forEach(
        (t, i) => t.state === 'empty' && c(near(p, L.pegs[i]) - 0.2, R('peg', i, L.pegs[i], 'putPeg', 'Hang'), -0.2),
      );
    if (k === 'log') {
      S.pools.forEach(
        (P, i) => P.warm < 0.9 && c(poolDist(p, L.pools[i]), R('pool', i, L.pools[i], 'stoke', 'Warm up'), -0.4),
      );
      c(near(p, L.wood) - 0.2, R('wood', 0, L.wood, 'putBack', 'Put back'), 0.4);
    }
    if (k === 'crown' && it.wilt)
      L.pools.forEach((P, i) => c(poolDist(p, P), R('pool', i, P, 'freshen', 'Freshen'), -0.5));
    S.belts.forEach((B, i) => {
      const q = beltSpot(B, L.belts[i], p);
      if (q !== null)
        c(
          near(p, { x: q, z: L.belts[i].z }) - 0.1,
          { kind: 'belt', i, x: q, z: L.belts[i].z, act: 'putBelt', label: 'Send across' },
          0.1,
        );
    });
    if (k === 'crown' && !it.wilt)
      for (const g of S.guests)
        if (g.wantCrown === it.type && !g.crown && g.soaked && g.wet === 0 && (REST[g.state] || g.state === 'follow'))
          c(near(p, g), { kind: 'guest', i: g.id, x: g.x, z: g.z, act: 'crown', label: 'Crown' }, -0.6);
    S.tables.forEach((t, i) => !t && c(near(p, L.tables[i]), R('table', i, L.tables[i], 'putTable', 'Put down')));
  }
  S.mats.forEach(id => {
    const g = guestById(S, id);
    if (canRub(S, p, g))
      c(
        near(p, g),
        { kind: 'guest', i: g.id, x: g.x, z: g.z, act: 'towel', label: rubbing(S, p, g) ? 'Help dry' : 'Dry' },
        -0.5,
      );
  });
  const full = parade(S, p.i) >= cap(p);
  if (!full)
    for (const g of S.guests)
      if (inviteable(g))
        c(near(p, g), { kind: 'guest', i: g.id, x: g.x, z: g.z, act: 'invite', label: 'Invite' }, it ? 0.3 : 0);
  S.pools.forEach((P, i) => {
    const d = poolDist(p, L.pools[i]);
    if (d > RULES.reach) return;
    const ready = P.seats.some(id => isUp(guestById(S, id))),
      enter = fl.some(
        g =>
          poolAccepts(S, i, g) ||
          (ready &&
            !g.soaked &&
            (!g.scent || g.scent === P.scent || P.seats.every(id => id === null || isUp(guestById(S, id))))),
      );
    if (ready && (!full || enter)) c(d, R('pool', i, L.pools[i], 'pool', enter ? 'Swap' : 'Come out'), it ? 0.2 : -0.1);
    else if (enter) c(d, R('pool', i, L.pools[i], 'pool', 'Hop in'), it ? 0.2 : -0.1);
    else if (asleepIn(S, i)) c(d, R('pool', i, L.pools[i], 'wake', 'Wake gently'), it ? 0.3 : 0);
  });
  if (fl.some(g => needOf(g) === 'dry') && S.mats.includes(null))
    L.mats.forEach(
      (m, i) => S.mats[i] === null && c(near(p, m) - 0.15, R('mat', i, m, 'mat', 'Sit here'), it ? 0.1 : -0.1),
    );
  if (fl.some(g => needOf(g) === 'dry') && !S.mats.includes(null))
    L.mats.forEach((m, i) => {
      const g = guestById(S, S.mats[i]);
      if (g?.state === 'mat' && g.wet === 0 && !g.poof)
        c(near(p, m) - 0.15, R('mat', i, m, 'matSwap', 'Swap'), it ? 0.1 : -0.1);
    });
  if (fl.some(g => needOf(g) === 'photo') && S.photo.spots.includes(null))
    L.photo.spots.forEach(
      (m, i) =>
        S.photo.spots[i] === null && c(near(p, m) - 0.15, R('photo', i, m, 'spot', 'Pose here'), it ? 0.1 : -0.1),
    );
  if (S.photo.t === null && S.photo.spots.some(id => guestById(S, id)?.state === 'spot'))
    c(near(p, L.photo.camera), R('camera', 0, L.photo.camera, 'shutter', 'Take photo'), -0.2);
  return best;
}
const rubbing = (S, p, g) => {
  const w = S.players[1 - p.i].work;
  return w?.kind === 'towel' && w.g === g.id;
};
const canRub = (S, p, g) =>
  !!g &&
  g.state === 'mat' &&
  g.wet > 0 &&
  !has('dryer') &&
  !SPECIES[g.species].selfDry &&
  (p.item ? p.item.kind === 'towel' && p.item.type === 'dry' : rubbing(S, p, g));
export function resolveX(S, p) {
  let best = null,
    bd = 1e9;
  const c = (d, o, bias = 0) => {
    if (d < RULES.reach && d + bias < bd) {
      bd = d + bias;
      best = o;
    }
  };
  const it = p.item;
  S.mats.forEach(id => {
    const g = guestById(S, id);
    if (canRub(S, p, g))
      c(
        near(p, g),
        { kind: 'guest', i: g.id, x: g.x, z: g.z, act: 'towel', label: rubbing(S, p, g) ? 'Help dry' : 'Dry' },
        -0.4,
      );
  });
  if (!it) {
    S.mortars.forEach(
      (m, i) =>
        (m.foam > 0 || (m.item && !m.done && !has('kettle'))) &&
        c(
          near(p, L.mortars[i]),
          {
            kind: 'mortar',
            i,
            x: L.mortars[i].x,
            z: L.mortars[i].z,
            act: m.foam > 0 ? 'mop' : 'work',
            label: m.foam > 0 ? 'Mop up' : 'Grind',
          },
          -0.3,
        ),
    );
    L.pools.forEach(
      (P, i) =>
        asleepIn(S, i) &&
        c(poolDist(p, P), { kind: 'pool', i, x: P.x, z: P.z, act: 'wake', label: 'Wake gently' }, -0.2),
    );
    for (const g of S.guests)
      if (g.poof && g.state === 'mat')
        c(near(p, g), { kind: 'guest', i: g.id, x: g.x, z: g.z, act: 'brush', label: 'Brush' }, -0.4);
    S.benches.forEach(
      (m, i) =>
        m.item &&
        !m.done &&
        c(
          near(p, L.benches[i]),
          { kind: 'bench', i, x: L.benches[i].x, z: L.benches[i].z, act: 'work', label: 'Weave' },
          -0.3,
        ),
    );
    if (S.photo.t === null && S.photo.spots.some(id => guestById(S, id)?.state === 'spot'))
      c(
        near(p, L.photo.camera),
        { kind: 'camera', i: 0, x: L.photo.camera.x, z: L.photo.camera.z, act: 'shutter', label: 'Take photo' },
        -0.2,
      );
    for (const g of S.guests)
      if (REST[g.state])
        c(near(p, g), { kind: 'guest', i: g.id, x: g.x, z: g.z, act: 'pet', label: 'Pet' }, g.hearts < 3 ? 0 : 0.3);
  }
  return best;
}
function pour(S, i, type, who) {
  const P = S.pools[i];
  if (!canPour(S, i, type)) return false;
  if (P.scent) P.mix *= 0.3;
  P.scent = type;
  P.last = type;
  ev(S, 'pour', L.pools[i], { scent: type, i, p: who });
  return true;
}
function doA(S, p, t) {
  const it = p.item;
  let ok = true;
  switch (t.act) {
    case 'takeHerb':
    case 'swapHerb':
      p.item = { kind: 'herb', type: L.herbs[t.i].type };
      break;
    case 'takeFlower':
    case 'swapFlower':
      p.item = { kind: 'flower', type: L.flowers[t.i].type };
      break;
    case 'putBack':
      p.item = null;
      break;
    case 'takeMortar': {
      const m = S.mortars[t.i];
      p.item = { kind: 'fizz', type: m.item };
      S.mortars[t.i] = empty();
      break;
    }
    case 'takeBench': {
      const m = S.benches[t.i];
      p.item = { kind: 'crown', type: m.item, age: m.late, wilt: m.late > RULES.wilt && has('wilt') };
      S.benches[t.i] = empty();
      break;
    }
    case 'takeLog':
      p.item = { kind: 'log', type: 'log' };
      break;
    case 'takeBelt': {
      const B = S.belts[t.i],
        k = B.findIndex(q => q.id === t.id);
      if (k < 0) return;
      p.item = B[k].item;
      B.splice(k, 1);
      break;
    }
    case 'putBelt':
      S.belts[t.i].push({ id: ++S.ids, item: it, x: t.x });
      p.item = null;
      ev(S, 'belt', t, { p: p.i });
      return;
    case 'stoke':
      S.pools[t.i].warm = 1;
      p.item = null;
      ev(S, 'stoke', L.pools[t.i], { p: p.i, i: t.i });
      return;
    case 'freshen':
      p.item = { kind: 'crown', type: it.type, age: 0 };
      ev(S, 'freshen', p, { p: p.i });
      return;
    case 'mop':
      startWork(p, { kind: 'mop', i: t.i, x: t.x, z: t.z });
      return;
    case 'wake':
      startWork(p, { kind: 'wake', i: t.i, x: t.x, z: t.z });
      return;
    case 'brush':
      startWork(p, { kind: 'brush', g: t.i, x: t.x, z: t.z });
      return;
    case 'putMortar':
      S.mortars[t.i] = filled(it.type, brewK(p));
      p.item = null;
      if (!has('kettle')) startWork(p, { kind: 'press', i: t.i, x: t.x, z: t.z });
      break;
    case 'putBench':
      S.benches[t.i] = filled(it.type);
      p.item = null;
      startWork(p, { kind: 'weave', i: t.i, x: t.x, z: t.z });
      break;
    case 'work':
      startWork(p, { kind: t.kind === 'mortar' ? 'press' : 'weave', i: t.i, x: t.x, z: t.z });
      return;
    case 'takeTable':
      p.item = S.tables[t.i];
      S.tables[t.i] = null;
      break;
    case 'putTable':
      S.tables[t.i] = it;
      p.item = null;
      break;
    case 'takePeg':
      S.pegs[t.i] = { state: 'empty', p: 0 };
      p.item = { kind: 'towel', type: 'dry' };
      break;
    case 'putPeg':
      S.pegs[t.i] = { state: it.type, p: it.type === 'dry' ? 1 : 0, fast: p.trait === 'marmalade' };
      p.item = null;
      if (p.trait === 'marmalade' && it.type === 'damp')
        gave(S, p, L.pegs[t.i], { sec: RULES.dampDry * (1 - 1 / GIFT.peg) });
      break;
    case 'takeFloor':
      p.item = S.floor[t.i].item;
      S.floor.splice(t.i, 1);
      break;
    case 'pour':
      if (pour(S, t.i, it.type, p.i)) p.item = null;
      return;
    case 'crown': {
      const g = guestById(S, t.i);
      g.crown = it.type;
      p.item = null;
      g.log.crown = S.time;
      g.happy = 1;
      ev(S, 'crown', g, { p: p.i, g: g.id, flower: it.type });
      if (p.trait === 'patches') {
        const up = g.hearts < 3;
        g.hearts = Math.min(3, g.hearts + 1);
        g.mood = 0;
        g.extra = GIFT.crown;
        ev(S, 'cheerup', g, { g: g.id, up });
        gave(S, p, g, { pts: GIFT.crown, hearts: up ? 1 : 0 });
      }
      return;
    }
    case 'invite':
      follow(S, p, guestById(S, t.i));
      return;
    case 'towel':
      startWork(p, { kind: 'towel', g: t.i, x: t.x, z: t.z, main: !!it });
      return;
    case 'pool':
      usePool(S, p, t.i);
      return;
    case 'mat': {
      let any = 0;
      for (const g of followersOf(S, p.i))
        if (needOf(g) === 'dry') {
          let i = any ? -1 : t.i;
          if (i < 0 || S.mats[i] !== null) i = nearestFree(S.mats, L.mats, g);
          if (i < 0) break;
          S.mats[i] = g.id;
          g.state = 'toMat';
          g.spot = i;
          g.leader = -1;
          g.dryK = dryK(p);
          any++;
        }
      ev(S, 'place', t, { p: p.i });
      return;
    }
    case 'matSwap': {
      const a = guestById(S, S.mats[t.i]),
        b = followersOf(S, p.i).find(g => needOf(g) === 'dry');
      if (!a || !b || parade(S, p.i) > cap(p)) return;
      b.state = 'toMat';
      b.spot = t.i;
      b.leader = -1;
      b.dryK = dryK(p);
      S.mats[t.i] = null;
      a.spot = t.i;
      follow(S, p, a);
      S.mats[t.i] = b.id;
      ev(S, 'place', t, { p: p.i });
      return;
    }
    case 'spot': {
      for (const g of followersOf(S, p.i))
        if (needOf(g) === 'photo') {
          const i = nearestFree(S.photo.spots, L.photo.spots, g);
          if (i < 0) break;
          S.photo.spots[i] = g.id;
          g.state = 'toSpot';
          g.spot = i;
          g.leader = -1;
        }
      ev(S, 'place', t, { p: p.i });
      return;
    }
    case 'shutter':
      S.photo.t = RULES.photo;
      S.photo.by = p.i;
      p.stats.photos++;
      ev(S, 'shutter', t, { p: p.i });
      return;
    default:
      ok = false;
  }
  if (ok) ev(S, p.item ? 'pickup' : 'put', p, { p: p.i, item: p.item || it });
}
const brewK = p => (p?.role === 'herbalist' ? 2 : 1) * (p?.trait === 'bee' ? GIFT.paws : 1),
  dryK = p => (p.role === 'fluffer' ? 2 : 1) * (p.trait === 'bee' ? GIFT.paws : p.trait === 'marmalade' ? 1.5 : 1);
function beltSpot(B, b, p) {
  // where on the belt this would land: right in front of you, if there is a gap
  const x = Math.max(Math.min(b.x0, b.x1) + 0.1, Math.min(Math.max(b.x0, b.x1) - 0.1, p.x + Math.sin(p.heading) * 0.3));
  return B.some(q => Math.abs(q.x - x) < 0.5) ? null : x;
}
function nearestFree(slots, pos, g) {
  let b = -1,
    bd = 1e9;
  slots.forEach((s, i) => {
    if (s === null) {
      const d = Math.hypot(pos[i].x - g.x, pos[i].z - g.z);
      if (d < bd) {
        bd = d;
        b = i;
      }
    }
  });
  return b;
}
const ASIDE = new Set(['putTable', 'swapHerb', 'swapFlower', 'putBack', 'invite']); // with these in front of you, X still tosses
const missed = (S, p, o) => {
  const k = p.item.kind,
    l =
      k === 'herb'
        ? L.mortars.filter((_, i) => !S.mortars[i].item)
        : k === 'flower'
          ? L.benches.filter((_, i) => !S.benches[i].item)
          : [];
  return (
    l.some(
      q =>
        Math.hypot(q.x - p.x, q.z - p.z) < 1.6 &&
        Math.sin(p.heading) * (q.x - p.x) + Math.cos(p.heading) * (q.z - p.z) > 0,
    ) &&
    (o.item || Math.hypot(o.x - p.x, o.z - p.z) > 6)
  );
}; // nobody means to throw a herb at the grinder
function startWork(p, w) {
  p.work = w;
  p.workP = 0;
  p.workFree = false;
}

function toss(S, p) {
  const it = p.item,
    o = S.players[1 - p.i],
    hx = Math.sin(p.heading),
    hz = Math.cos(p.heading);
  let tx,
    tz,
    to = -1;
  const far = p.trait === 'sunny' ? GIFT.fetch : 1,
    cone = (x, z, max, cos) => {
      const dx = x - p.x,
        dz = z - p.z,
        d = Math.hypot(dx, dz);
      return d > 0.6 && d < max && (dx * hx + dz * hz) / d > cos ? d : 0;
    };
  if (!o.item && !o.work && !o.dip && cone(o.x, o.z, 9 * far, 0.78)) {
    to = o.i;
    tx = o.x + o.vx * 0.35;
    tz = o.z + o.vz * 0.35;
  } else {
    let bd = 1e9;
    const tr = q => {
      const d = cone(q.x, q.z, 7 * far, 0.88);
      if (d && d < bd) {
        bd = d;
        tx = q.x;
        tz = q.z;
      }
    };
    if (it.kind === 'fizz') S.pools.forEach((P, i) => !P.scent && canPour(S, i, it.type) && tr(L.pools[i]));
    if (it.kind === 'herb') S.mortars.forEach((m, i) => !m.item && !m.foam && tr(L.mortars[i]));
    if (it.kind === 'flower') S.benches.forEach((m, i) => !m.item && tr(L.benches[i]));
    if (it.kind === 'towel') S.pegs.forEach((m, i) => m.state === 'empty' && tr(L.pegs[i]));
    S.tables.forEach((m, i) => !m && tr(L.tables[i]));
    if (tx === undefined) {
      tx = p.x + hx * 4.2 * far;
      tz = p.z + hz * 4.2 * far;
    }
  }
  tx = Math.max(L.bounds.x0 + 0.5, Math.min(L.bounds.x1 - 0.5, tx));
  tz = Math.max(L.bounds.z0 + 0.6, Math.min(L.bounds.z1 - 0.5, tz));
  const d = Math.hypot(tx - p.x, tz - p.z),
    T = snapTo(0.34 + d * 0.055);
  tx = snapTo(tx);
  tz = snapTo(tz);
  S.tosses.push({
    id: ++S.ids,
    item: it,
    x: p.x,
    y: 1,
    z: p.z,
    x0: p.x,
    z0: p.z,
    x1: tx,
    z1: tz,
    t: 0,
    T,
    spin: 0,
    to,
    by: p.i,
  });
  p.item = null;
  p.stats.tosses++;
  ev(S, 'toss', p, { p: p.i, item: it });
}
function land(S, t) {
  const at = (o, r) => Math.hypot(o.x - t.x, o.z - t.z) < r,
    it = t.item,
    e = (type, x) => ev(S, type, t, x);
  if (it.kind === 'fizz')
    for (let i = 0; i < L.pools.length; i++)
      if (!S.pools[i].scent && inPool(L.pools[i], t.x, t.z, 0.1) && pour(S, i, it.type, t.by)) return;
  if (it.kind === 'herb')
    for (let i = 0; i < S.mortars.length; i++)
      if (!S.mortars[i].item && !S.mortars[i].foam && at(L.mortars[i], 0.6)) {
        S.mortars[i] = filled(it.type, brewK(S.players[t.by]));
        return e('put', { item: it });
      }
  if (it.kind === 'flower')
    for (let i = 0; i < S.benches.length; i++)
      if (!S.benches[i].item && at(L.benches[i], 0.6)) {
        S.benches[i] = filled(it.type);
        return e('put', { item: it });
      }
  if (it.kind === 'towel')
    for (let i = 0; i < S.pegs.length; i++)
      if (S.pegs[i].state === 'empty' && at(L.pegs[i], 0.6)) {
        S.pegs[i] = { state: it.type, p: it.type === 'dry' ? 1 : 0, fast: S.players[t.by].trait === 'marmalade' };
        return e('put', { item: it });
      }
  if (it.kind === 'log')
    for (let i = 0; i < L.pools.length; i++)
      if (inPool(L.pools[i], t.x, t.z, 0.3) && has('stove')) {
        S.pools[i].warm = 1;
        return ev(S, 'stoke', L.pools[i], { p: t.by, i });
      }
  for (let i = 0; i < S.belts.length; i++) {
    const b = L.belts[i];
    if (
      Math.abs(t.z - b.z) < 0.4 &&
      t.x > Math.min(b.x0, b.x1) - 0.1 &&
      t.x < Math.max(b.x0, b.x1) + 0.1 &&
      !S.belts[i].some(q => Math.abs(q.x - t.x) < 0.45)
    ) {
      S.belts[i].push({ id: ++S.ids, item: it, x: t.x });
      return e('put', { item: it });
    }
  }
  for (let i = 0; i < S.tables.length; i++)
    if (!S.tables[i] && at(L.tables[i], 0.6)) {
      S.tables[i] = it;
      return e('put', { item: it });
    }
  let c = cell(t.x, t.z);
  if (solid[c]) {
    c = openCell(c);
    t.x = GX0 + (c % GW) * CS;
    t.z = GZ0 + ((c / GW) | 0) * CS;
  }
  S.floor.push({ id: t.id, item: it, x: t.x, z: t.z });
  e('put', { item: it });
}

/* ---------- things that carry on by themselves, and what happens when nobody comes back for them ---------- */
// every place an item can be, with a way to swap it for another
function eachItem(S, f) {
  for (const p of S.players) if (p.item) f(p.item, v => (p.item = v), p);
  S.tables.forEach((t, i) => t && f(t, v => (S.tables[i] = v), L.tables[i]));
  for (const q of S.floor) f(q.item, v => (q.item = v), q);
  S.belts.forEach((B, i) => {
    for (const q of B) f(q.item, v => (q.item = v), { x: q.x, z: L.belts[i].z });
  });
}
function stepStations(S) {
  if (has('kettle'))
    S.mortars.forEach((m, i) => {
      const q = L.mortars[i];
      if (!m.item) return;
      if (!m.done) {
        m.p += (DT * m.k) / RULES.brew;
        if (m.p >= 1) {
          m.p = 1;
          m.done = true;
          ev(S, 'whistle', q, { i });
        }
      } else if ((m.late += DT) > RULES.boil) {
        S.mortars[i] = { ...empty(), foam: 1 };
        S.late.kettle++;
        ev(S, 'boilOver', q, { i });
      }
    });
  if (has('wilt')) {
    S.benches.forEach(m => {
      if (m.done) m.late += DT;
    });
    eachItem(S, (it, set, at) => {
      if (it.kind !== 'crown' || it.wilt) return;
      it.age = (it.age || 0) + DT;
      if (it.age > RULES.wilt) {
        set({ ...it, wilt: true });
        S.late.wilt++;
        ev(S, 'wilt', at);
      }
    });
  }
  if (has('stove'))
    S.pools.forEach((P, i) => {
      const was = P.warm;
      P.warm = Math.max(0, was - DT / RULES.cool);
      if (P.warm === 0 && was > 0) {
        S.late.stove++;
        ev(S, 'cool', L.pools[i], { i });
      }
    });
  S.belts.forEach((B, i) => {
    const b = L.belts[i],
      d = Math.sign(b.x1 - b.x0);
    B.sort((a, c) => (c.x - a.x) * d);
    B.forEach((q, k) => {
      const lim = k ? B[k - 1].x - d * 0.55 : b.x1;
      const nx = q.x + d * RULES.belt * DT;
      if ((nx - lim) * d < 0) q.x = snapTo(nx);
      else if (!k && !q.there) {
        q.x = b.x1;
        q.there = true;
        ev(S, 'beltEnd', { x: b.x1, z: b.z });
      }
    });
  });
}
// the tram: a bell, the gates come down, and it waits at the edge of the square until the track is clear
const onTrack = (x, pad = 0.2) => Math.abs(x - L.streams[0].x) < L.streams[0].half + pad;
function stepTram(S) {
  const T = S.tram,
    R = L.tram;
  T.t -= DT;
  T.shut = T.phase === 'shut' || (T.phase === 'bell' && T.t < 0.9);
  if (T.t > 0) return;
  if (T.phase === 'open') {
    if (S.dayLength - S.time < 9) return;
    T.phase = 'bell';
    T.t = R.bell;
    ev(S, 'bell', { x: L.streams[0].x, z: 0 });
  } else if (T.phase === 'bell') {
    if ([...S.players, ...S.guests].some(o => onTrack(o.x))) return;
    T.phase = 'shut';
    T.t = R.pass;
    ev(S, 'tram', { x: L.streams[0].x, z: 0 });
  } else {
    T.phase = 'open';
    T.t = R.every - R.bell - R.pass;
    T.n++;
    ev(S, 'gates', { x: L.streams[0].x, z: 0 });
  }
}
function keepOff(o) {
  if (onTrack(o.gx) || !onTrack(o.x) || o.leap) return;
  const s = L.streams[0];
  o.x = s.x + Math.sign(o.gx - s.x) * (s.half + 0.22);
  if (o.vx !== undefined) o.vx = 0;
  else o.speed = 0;
}

/* ---------- nobody walks through anybody ---------- */
const WIDE = { bunny: 0.27, duck: 0.28, sheep: 0.37, capybara: 0.37, panda: 0.33 },
  PR = 0.32,
  WALK = { arrive: 1, idle: 1, follow: 1, toMat: 1, toSpot: 1, wave: 1, leave: 1 },
  SEAT = { wait: 1, mat: 1, spot: 1 },
  GOING = { toMat: 1, toSpot: 1, leave: 1 };
const free = (x, z) => !solid[cell(x, z)],
  wet = (x, z) => inStream(x, z, -0.15) || L.pools.some(P => ((x - P.x) / P.rx) ** 2 + ((z - P.z) / P.rz) ** 2 < 0.8);
function nudge(o, dx, dz) {
  // move somebody aside, but never into a wall or the water
  if (o.stats) {
    o.x += dx;
    o.z += dz;
    collide(o, 0.3);
    return;
  }
  const x = o.x + dx,
    z = o.z + dz;
  if (free(x, z) || !free(o.x, o.z)) {
    o.x = x;
    o.z = z;
  } else if (free(x, o.z)) o.x = x;
  else if (free(o.x, z)) o.z = z;
}
function bump(S) {
  const B = [];
  for (const p of S.players) if (!p.dip) B.push(p);
  for (const g of S.guests) if (WALK[g.state] || SEAT[g.state] || (g.state === 'in' && g.stage !== 1)) B.push(g);
  if (S.bumpCd > 0) S.bumpCd -= DT;
  for (let pass = 0; pass < 3; pass++)
    for (let i = 0; i < B.length; i++)
      for (let j = i + 1; j < B.length; j++) {
        const a = B[i],
          b = B[j],
          pa = !!a.stats,
          pb = !!b.stats,
          R = (pa ? PR : WIDE[a.species]) + (pb ? PR : WIDE[b.species]);
        let dx = b.x - a.x,
          dz = b.z - a.z;
        if (Math.abs(dx) > R || Math.abs(dz) > R) continue;
        let d = Math.hypot(dx, dz);
        if (d >= R) continue;
        if (d < 0.001) {
          dx = 1;
          dz = 0;
          d = 1;
        }
        const nx = dx / d,
          nz = dz / d,
          over = Math.min(0.2, R - d);
        if (!pass && (!a.leap || !b.leap)) meet(S, a, b, nx, nz);
        // who gives way: seated guests and anyone busy hold still, a parade makes room for its leader, everybody else shares
        if (a.leap || b.leap) {
          if (!pa || !pb) continue;
          if (a.leap && b.leap) {
            const k = (nz < 0 ? -1 : 1) * Math.min(0.08, (R - d) * 0.5);
            a.leap.z0 -= k;
            a.leap.z1 -= k;
            b.leap.z0 += k;
            b.leap.z1 += k;
            a.z -= k;
            b.z += k;
            continue;
          }
        } // over the water: whoever is flying keeps flying, whoever is standing there makes room
        const fixed = o => (o.stats ? !!o.work || !!o.leap : !!SEAT[o.state] && o.state !== 'spot');
        let wa = fixed(a)
            ? 0
            : pa && !pb
              ? b.leader === a.i
                ? 0.02
                : 0.3
              : pb && !pa
                ? a.leader === b.i
                  ? 0.98
                  : 0.7
                : 0.5,
          wb = fixed(b)
            ? 0
            : pa && !pb
              ? 1 - (b.leader === a.i ? 0.02 : 0.3)
              : pb && !pa
                ? a.leader === b.i
                  ? 0.02
                  : 0.3
                : 0.5;
        if (pa !== pb) {
          const p = pa ? a : b,
            g = pa ? b : a;
          if (GOING[g.state] && !p.work && p.speed < 0.3) {
            wa = pa ? 1 : 0;
            wb = 1 - wa;
          }
        }
        const w = wa + wb;
        if (!w) continue;
        wa /= w;
        wb /= w;
        const t = !pa || !pb ? 0.45 : 0.12; // always a little to the same side, so two who meet head on slip past each other
        const push = () => {
          const q = R - Math.hypot(b.x - a.x, b.z - a.z);
          return Math.min(over, q);
        };
        if (wa) nudge(a, -(nx - nz * t) * over * wa, -(nz + nx * t) * over * wa);
        if (wb && push() > 0)
          nudge(b, (nx - nz * t) * Math.max(over * wb, push()), (nz + nx * t) * Math.max(over * wb, push()));
        if (wa && push() > 0.004) nudge(a, -nx * push(), -nz * push());
      }
}
function meet(S, a, b, nx, nz) {
  // the first touch: a soft bump, or a proper boing when somebody was dashing
  const [p, o] = a.stats ? [a, b] : [b, a];
  if (!p.stats) return;
  const s = p === a ? 1 : -1,
    ux = nx * s,
    uz = nz * s; // from p towards o
  if (o.stats) {
    const v = (p.vx - o.vx) * ux + (p.vz - o.vz) * uz,
      dash = p.dash > 0 || o.dash > 0;
    if (v < 2 || S.bumpCd > 0) return;
    S.bumpCd = dash ? 0.5 : 0.8;
    ev(S, 'bump', { x: (p.x + o.x) / 2, z: (p.z + o.z) / 2 }, { dash, by: p.dash > 0 ? p.i : o.i });
    if (!dash) {
      p.boop = o.boop = 0.25;
      return;
    }
    for (const [q, k] of [
      [p, -1],
      [o, 1],
    ]) {
      const hit = q.dash > 0;
      q.dash = 0;
      q.boop = 0.55;
      if (!q.work && !q.leap) q.knock = { x: ux * k * (hit ? 3.6 : 7.5), z: uz * k * (hit ? 3.6 : 7.5), t: 0.26 };
    }
  } else if (p.dash > 0 && !p.leap && o.leader !== p.i && !(o.oops > S.time)) {
    o.oops = S.time + 1;
    p.dash = 0;
    p.boop = 0.4;
    p.knock = { x: -ux * 3.2, z: -uz * 3.2, t: 0.18 };
    ev(S, 'excuse', o, { p: p.i, g: o.id, species: o.species });
    if (WALK[o.state]) o.scoot = { x: ux * 3, z: uz * 3, t: 0.25 };
  }
}

/* ---------- one tick ---------- */
// inputs[i] = {mx, mz, a, x, b, y}; mx,mz in -1..1
// Browsers disagree about the last digit of some maths. Snapping to a fine grid keeps a day identical everywhere.
const snapTo = v => Math.round(v * 1048576) / 1048576;
function settle(o) {
  o.x = snapTo(o.x);
  o.z = snapTo(o.z);
  o.heading = snapTo(o.heading);
  if (o.vx !== undefined) {
    o.vx = snapTo(o.vx);
    o.vz = snapTo(o.vz);
  }
}
// How busy the garden feels right now, 0..1: how much is waiting on the two of you. Drives the music.
export function bustle(S) {
  let b = 0;
  for (const g of S.guests) {
    const s = g.state;
    b +=
      s === 'wait' || s === 'arrive'
        ? 0.55
        : s === 'idle'
          ? 1
          : s === 'ready'
            ? g.zen
              ? 0.7
              : 1.2
            : s === 'mat'
              ? 1
              : s === 'follow'
                ? 0.7
                : s === 'spot'
                  ? 0.6
                  : s === 'soak'
                    ? 0.35
                    : 0;
    if (s !== 'wave' && s !== 'leave') b += (3 - g.hearts) * 0.22;
    if (g.asleep || g.poof) b += 0.5;
  }
  for (const m of S.mortars) b += m.foam ? 0.6 : m.done ? 0.5 : 0;
  for (const P of S.pools) if (P.warm < 0.2 && has('stove')) b += 0.4;
  return Math.min(1, Math.max(0, (b - 1) / 8));
}
export function step(S, inputs) {
  if (S.over) return;
  S.tick++;
  S.time += DT;
  S.t01 = Math.min(1, S.time / S.dayLength);
  const bodies = S.tram ? [...S.players, ...S.guests] : null;
  if (bodies) {
    stepTram(S);
    for (const o of bodies) o.gx = o.x;
  }
  still.length = 0;
  for (const p of S.players) if (p.work || p.speed < 0.2) still.push({ x: p.x, z: p.z, r: PR, o: p, soft: !p.work });
  for (const g of S.guests)
    if (SEAT[g.state] || (g.state === 'idle' && g.speed < 0.1))
      still.push({ x: g.x, z: g.z, r: WIDE[g.species], o: g, soft: g.state === 'idle' });
  markCrowd();
  for (const p of S.players) stepPlayer(S, p, inputs[p.i] || {});
  for (const m of S.pegs)
    if (m.state === 'damp') {
      m.p += (DT * (m.fast ? GIFT.peg : 1)) / RULES.dampDry;
      if (m.p >= 1) {
        m.state = 'dry';
        m.p = 1;
        ev(S, 'towelDry', L.pegs[S.pegs.indexOf(m)]);
      }
    }
  if (has('fireflies')) {
    const f = S.hold ?? L.order[Math.floor(S.time / L.every) % 3];
    if (f !== S.fly) {
      S.fly = f;
      ev(S, 'fly', L.pools[f], { i: f });
    }
  }
  for (let i = 0; i < S.piles.length; i++)
    if (S.piles[i] < 1) S.piles[i] = Math.min(1, S.piles[i] + DT / RULES.leafBack);
    else
      for (const p of S.players)
        if (Math.hypot(p.x - L.piles[i].x, p.z - L.piles[i].z) < 0.7 && p.speed > 1.5 && !p.dip) {
          S.piles[i] = 0;
          p.buff = Math.max(p.buff, RULES.leaf);
          ev(S, 'leaves', L.piles[i], { p: p.i });
          break;
        }
  S.pools.forEach((P, i) => {
    P.mix += ((P.scent ? 1 : 0) - P.mix) * Math.min(1, DT * 2.2);
    for (const s of P.seats) if (s !== null) S.use.pool += DT;
  });
  for (let i = S.guests.length - 1; i >= 0; i--) {
    stepGuest(S, S.guests[i]);
    if (S.guests[i].state === 'gone') S.guests.splice(i, 1);
  }
  bump(S);
  if (bodies && S.tram.shut) for (const o of bodies) keepOff(o);
  stepStations(S);
  S.players.forEach(settle);
  S.guests.forEach(settle);
  for (let i = S.tosses.length - 1; i >= 0; i--) {
    const t = S.tosses[i];
    t.t += DT;
    const o = S.players[t.to];
    if (o && !o.item && t.t < t.T * 0.9) {
      t.x1 += (o.x - t.x1) * 0.12;
      t.z1 += (o.z - t.z1) * 0.12;
    }
    const u = Math.min(1, t.t / t.T);
    t.x = t.x0 + (t.x1 - t.x0) * u;
    t.z = t.z0 + (t.z1 - t.z0) * u;
    t.y = 1 - u * (t.to >= 0 ? 0.1 : 0.9) + Math.sin(u * Math.PI) * (0.7 + t.T);
    t.spin = t.t * 9;
    const c = S.players.find(
      q => q.i !== t.by && !q.item && !q.work && !q.dip && Math.hypot(q.x - t.x, q.z - t.z) < 0.75 && u > 0.35,
    );
    if (c && u > 0.75) {
      c.item = t.item;
      c.stats.catches++;
      if (c.trait === 'sunny') {
        c.buff = Math.max(c.buff, GIFT.zoom);
        ev(S, 'zoom', c, { p: c.i });
        gave(S, c, c);
      }
      S.tosses.splice(i, 1);
      ev(S, 'catch', c, { p: c.i, item: t.item });
    } else if (u >= 1) {
      S.tosses.splice(i, 1);
      land(S, t);
    }
  }
  S.arriveIn -= DT;
  const waiting = S.guests.filter(g => g.state === 'wait' || g.state === 'arrive').length;
  const here = S.guests.filter(g => !['wave', 'leave', 'gone'].includes(g.state)).length;
  S.sinceArrival = (S.sinceArrival ?? 0) + DT;
  if (
    (S.arriveIn <= 0 || (waiting === 0 && S.arriveIn < 1e6 && S.sinceArrival > (S.next < 2 ? 5 : PACE.quick))) &&
    here < roomFor(S) &&
    S.time < S.dayLength - 6
  )
    if (spawn(S)) {
      S.arriveIn = gapNow(S);
      S.sinceArrival = 0;
    }
  if (S.hipawCd > 0) S.hipawCd -= DT;
  if (S.photo.t !== null) {
    const was = Math.ceil(S.photo.t);
    S.photo.t -= DT;
    if (S.photo.t <= 0) snap(S);
    else if (Math.ceil(S.photo.t) !== was) ev(S, 'countdown', L.photo.camera, { n: Math.ceil(S.photo.t) });
  }
  if (S.time >= S.dayLength) {
    S.over = true;
    if (S.photo.spots.some(id => guestById(S, id)?.state === 'spot')) snap(S, true);
    S.photo.t = null;
    ev(S, 'closing');
  }
}
function snap(S, last = false) {
  const gs = S.photo.spots.map(id => guestById(S, id)).filter(g => g && g.state === 'spot');
  S.photo.t = null;
  if (!gs.length) return;
  const A = L.photo.arch,
    staff = S.players.filter(p => Math.abs(p.x - A.x) < 2.3 && p.z > A.z - 0.5 && p.z < A.z + 2.3).map(p => p.i),
    n = gs.length;
  let total = 0;
  for (const g of gs) {
    const parts = {
      base: RULES.base,
      fly: g.fly ? RULES.firefly : 0,
      hearts: g.hearts * RULES.heart,
      perfect: g.perfect ? RULES.perfect : 0,
      crown: g.crown ? RULES.crown : 0,
      group: RULES.group[n],
      gift: (g.extra || 0) + (S.players[S.photo.by]?.trait === 'ranger' ? GIFT.photo : 0),
    };
    const pts = Object.values(parts).reduce((a, b) => a + b, 0);
    total += pts;
    Object.assign(g.log, {
      photo: S.time,
      name: g.name,
      species: g.species,
      variant: g.variant,
      scent: g.scent,
      wantCrown: g.wantCrown,
      hearts: g.hearts,
      perfect: g.perfect,
      group: n,
      parts,
      pts,
    });
    S.served.push(g.log);
    S.photo.spots[g.spot] = null;
    g.state = 'wave';
    g.t = 0;
    g.happy = 1;
    ev(S, 'score', g, { g: g.id, pts, parts });
  }
  {
    const by = S.players[S.photo.by];
    if (by?.trait === 'ranger') gave(S, by, L.photo.camera, { pts: GIFT.photo * n });
  }
  const bonus = staff.length * RULES.staff;
  total += bonus;
  S.score += total;
  for (const i of staff) S.players[i].cheer = 1.2;
  const ph = {
    time: S.time,
    guests: gs.map(g => ({ name: g.name, species: g.species, variant: g.variant, crown: g.crown })),
    staff,
    n,
    total,
    bonus,
  };
  S.photos.push(ph);
  ev(S, 'photo', { x: A.x, z: A.z + 1 }, { n, total, staff, last, index: S.photos.length - 1 });
}
function stepPlayer(S, p, I) {
  let mx = I.mx || 0,
    mz = I.mz || 0,
    m = Math.hypot(mx, mz);
  if (m > 1) {
    mx /= m;
    mz /= m;
    m = 1;
  }
  if (m < 0.18) mx = mz = m = 0;
  const bits = (I.a ? 1 : 0) | (I.x ? 2 : 0) | (I.b ? 4 : 0) | (I.y ? 8 : 0),
    hit = bits & ~p.prev;
  p.prev = bits;
  const o = S.players[1 - p.i],
    run = p.role === 'runner';
  for (const k of ['dashCd', 'call', 'buff', 'cheer', 'xLock', 'boop']) if (p[k] > 0) p[k] -= DT;
  if (p.dip) {
    stepDip(S, p);
    return;
  }
  if (p.knock && (p.knock.t -= DT) <= 0) p.knock = null;
  if (p.knock) mx = mz = m = 0;
  if (p.work) {
    const w = p.work,
      d = Math.hypot(w.x - p.x, w.z - p.z) || 1;
    if (m < 0.3) p.workFree = true;
    const toward = m ? ((w.x - p.x) * mx + (w.z - p.z) * mz) / (d * m) : 1;
    if ((m > 0.45 && (p.workFree || toward < 0.1)) || hit & 4) {
      p.work = null;
      p.xLock = 0.3;
    } else mx = mz = m = 0;
  }
  const boost = p.buff > 0 ? 1.22 : 1,
    max = 4.4 * (run ? 1.15 : 1) * boost;
  if (hit & 4 && p.dashCd <= 0 && !p.work && !p.knock) {
    p.dash = 0.2;
    p.dashCd = (run ? 0.38 : 0.7) * (p.trait === 'koda' ? GIFT.dash : 1);
    if (p.trait === 'koda') gave(S, p, p);
    if (m) {
      p.heading = Math.atan2(mx, mz);
    }
    ev(S, 'dash', p, { p: p.i });
  }
  if (p.dash > 0) {
    p.dash -= DT;
    const v = 10.5 * (run ? 1.08 : 1);
    p.vx = Math.sin(p.heading) * v;
    p.vz = Math.cos(p.heading) * v;
  } else if (p.knock) {
    const k = p.knock.t / 0.26;
    p.vx = p.knock.x * k;
    p.vz = p.knock.z * k;
  } else {
    const k = Math.min(1, DT * (onIce(p.x) ? 2.6 : 16));
    p.vx += (mx * max - p.vx) * k;
    p.vz += (mz * max - p.vz) * k;
  }
  if (m && p.dash <= 0) turn(p, Math.atan2(mx, mz), 16);
  // move + slide; a dash towards the stream becomes one clean leap to a clear landing spot
  const ox = p.x,
    oz = p.z,
    R = 0.3;
  if (p.leap) {
    const q = p.leap;
    q.t += DT;
    const u = Math.min(1, q.t / 0.26);
    p.x = q.x0 + (q.x1 - q.x0) * u;
    p.z = q.z0 + (q.z1 - q.z0) * u;
    p.y = Math.sin(u * Math.PI) * 0.6;
    p.heading = Math.atan2(q.x1 - q.x0, q.z1 - q.z0);
    if (u >= 1) {
      p.leap = null;
      p.hop = false;
      p.y = 0;
      p.dash = 0;
      if (p.trait === 'kiko') {
        p.buff = Math.max(p.buff, GIFT.zoom);
        ev(S, 'zoom', p, { p: p.i });
        gave(S, p, p);
      }
    }
  } else {
    p.x += p.vx * DT;
    p.z += p.vz * DT;
    const dir = Math.sign(p.vx),
      st = L.water !== 'ice' && streamAt(p.x, R * 0.8 + 0.1),
      bank = st && st.half + R * 0.8;
    if (st && p.dash > 0 && Math.abs(p.vx) > 4 && (ox - st.x) * dir < 0 && !under(st, p.z) && !S.tram?.shut) {
      const z1 = Math.max(
        L.bounds.z0 + 0.5,
        Math.min(L.bounds.z1 - 0.5, p.z + Math.max(-0.6, Math.min(0.6, p.vz * 0.1))),
      );
      let zz = null;
      for (let k = 0; k <= 9 && zz === null; k++)
        for (const q of [z1 + k * 0.15, z1 - k * 0.15])
          if (q > L.bounds.z0 + 0.45 && q < L.bounds.z1 - 0.45 && canLeap(st, q, dir)) {
            zz = q;
            break;
          }
      if (zz === null) {
        p.dash = 0;
        ev(S, 'hint', p, { text: 'Too narrow to land' });
      } else {
        p.leap = { x0: p.x, z0: p.z, x1: st.x + dir * (bank + 0.3), z1: zz, t: 0 };
        p.hop = true;
        ev(S, 'hop', p, { p: p.i });
      }
    }
    if (!p.leap) {
      const wx = p.x;
      collide(p, R); // leaning out over the water: a moment to think better of it, then in you go
      const w =
        !p.work &&
        m > 0.5 &&
        Math.abs(mx) > 0.82 * m &&
        p.dash <= 0 &&
        L.water === 'stream' &&
        streamAt(p.x + Math.sign(mx) * 0.3, R * 0.8);
      if (w && (p.x - w.x) * mx < 0 && !under(w, p.z, 0.25) && Math.abs(wx - p.x) > 0.004) {
        p.lean += DT;
        if (p.lean > RULES.teeter) fallIn(S, p, w);
      } else p.lean = Math.max(0, p.lean - DT * 3);
    }
  }
  p.speed = Math.hypot(p.x - ox, p.z - oz) / DT;
  p.stats.dist += p.speed * DT;
  const tr = p.trail;
  if (!tr.length || Math.hypot(tr[0].x - p.x, tr[0].z - p.z) > 0.2) {
    tr.unshift({ x: p.x, z: p.z });
    if (tr.length > 34) tr.pop();
  }
  if (p.work) {
    doWork(S, p);
    if (!p.work) p.xLock = 0.9;
  }
  if (!p.work) {
    p.ytarget = S.hipawCd <= 0 && m === 0 && Math.hypot(o.x - p.x, o.z - p.z) < 1.6 ? 'High paw' : null;
    p.target = resolveA(S, p);
    p.xtarget = resolveX(S, p);
    if (hit & 1) {
      if (p.target) {
        const q = p.target;
        doA(S, p, q);
        if (q.kind !== 'photo' && q.kind !== 'mat' && !p.work?.g) p.heading = Math.atan2(q.x - p.x, q.z - p.z);
      } else if (p.item && !solid[cell(p.x + Math.sin(p.heading) * 0.6, p.z + Math.cos(p.heading) * 0.6)]) {
        S.floor.push({
          id: ++S.ids,
          item: p.item,
          x: p.x + Math.sin(p.heading) * 0.6,
          z: p.z + Math.cos(p.heading) * 0.6,
        });
        ev(S, 'put', p, { p: p.i, item: p.item });
        p.item = null;
      }
    } else if (hit & 2 && p.xLock <= 0) {
      const q = p.xtarget;
      if (q) {
        p.heading = Math.atan2(q.x - p.x, q.z - p.z);
        if (['shutter', 'work', 'mop', 'wake', 'brush'].includes(q.act)) doA(S, p, q);
        else if (q.act === 'towel') doA(S, p, q);
        else if (q.act === 'pet') startWork(p, { kind: 'pet', g: q.i, x: q.x, z: q.z });
      } else if (p.target && !ASIDE.has(p.target.act)) {
        const q = p.target;
        doA(S, p, q);
        if (q.kind !== 'photo' && q.kind !== 'mat' && !p.work?.g) p.heading = Math.atan2(q.x - p.x, q.z - p.z);
      } // X where only A means anything: do what was meant
      else if (p.item && missed(S, p, o)) ev(S, 'hint', p, { text: 'A little closer' });
      else if (p.item) {
        const wet =
          p.item.kind === 'towel' &&
          S.guests.find(g => g.state === 'mat' && g.wet > 0 && Math.hypot(g.x - p.x, g.z - p.z) < 1.9);
        if (wet)
          ev(S, 'hint', wet, {
            text: SPECIES[wet.species].selfDry
              ? 'Happy in the sun'
              : p.item.type === 'damp'
                ? 'Needs a dry towel'
                : 'A little closer',
          });
        else toss(S, p);
      }
    }
    if (hit & 8) {
      p.call = 0.9;
      ev(S, 'call', p, { p: p.i });
      if (o.call > 0 && S.hipawCd <= 0 && Math.hypot(o.x - p.x, o.z - p.z) < 1.8) {
        S.hipawCd = 18;
        S.hipaws++;
        p.buff = o.buff = 7;
        p.cheer = o.cheer = 0.7;
        p.heading = Math.atan2(o.x - p.x, o.z - p.z);
        o.heading = p.heading + Math.PI;
        ev(S, 'hipaw', { x: (p.x + o.x) / 2, z: (p.z + o.z) / 2 });
      } else {
        const beside = Math.hypot(o.x - p.x, o.z - p.z) < 1.8;
        const c = S.guests
          .filter(g => inviteable(g) && Math.hypot(g.x - p.x, g.z - p.z) < 3)
          .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
        let any = false;
        for (const g of c) any = follow(S, p, g) || any;
        if (!any && !beside)
          for (const g of followersOf(S, p.i)) {
            g.state = 'idle';
            g.leader = -1;
            g.t = 0;
            g.speed = 0;
          }
      }
    }
  } else {
    p.target = null;
    p.xtarget = null;
    p.ytarget = null;
  }
}
// A dip in the stream. Only ever the players: guests keep to the bridges. You bob about, climb out where you came from and shake dry.
// Whatever you were carrying stays held up high, though a dry towel does not stay dry.
function fallIn(S, p, st) {
  const side = Math.sign(p.x - st.x) || 1;
  p.lean = 0;
  p.work = null;
  p.dash = 0;
  p.vx = p.vz = 0;
  p.speed = 0;
  p.target = p.xtarget = p.ytarget = null;
  S.dips++;
  p.dip = {
    t: 0,
    x0: p.x,
    z0: p.z,
    x1: st.x + side * 0.08,
    x2: p.x,
    z1: p.z,
    heading: (-side * Math.PI) / 2,
    splash: false,
    out: false,
  };
  ev(S, 'teeter', p, { p: p.i });
}
function stepDip(S, p) {
  const d = p.dip,
    T = RULES.dip;
  d.t += DT;
  const u = (a, b) => {
    const k = Math.min(1, Math.max(0, (d.t - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  if (d.t < 0.3) {
    p.x = d.x0 + (d.x1 - d.x0) * u(0, 0.3);
    p.y = Math.sin(Math.min(1, d.t / 0.3) * Math.PI) * 0.3 - 0.5 * u(0.12, 0.3);
    p.heading = d.heading;
  } else if (d.t < T - 0.65) {
    if (!d.splash) {
      d.splash = true;
      ev(S, 'dip', { x: d.x1, z: p.z }, { p: p.i });
      dampen(p);
    }
    p.x = d.x1;
    p.y = -0.5;
    p.heading = d.heading + Math.PI * u(0.7, T - 0.7);
  } else if (d.t < T - 0.35) {
    const k = u(T - 0.65, T - 0.35);
    p.x = d.x1 + (d.x2 - d.x1) * k;
    p.y = -0.5 * (1 - k) + Math.sin(k * Math.PI) * 0.45;
  } else {
    if (!d.out) {
      d.out = true;
      ev(S, 'dipOut', p, { p: p.i });
    }
    p.x = d.x2;
    p.y = 0;
  }
  if (d.t >= T) {
    p.dip = null;
    p.y = 0;
  }
  p.trail.unshift({ x: d.x2, z: p.z });
  if (p.trail.length > 60) p.trail.pop();
}
function collide(p, R) {
  if (p.leap) return;
  const push = (dx, dz, d, q) => {
    p.x += (dx / d) * q;
    p.z += (dz / d) * q;
  };
  for (const c of circles) {
    const dx = p.x - c[0],
      dz = p.z - c[1],
      d = Math.hypot(dx, dz) || 0.01,
      q = c[2] + R - d;
    if (q > 0) push(dx, dz, d, q);
  }
  for (const c of rects) {
    const cx = Math.max(c[0] - c[2], Math.min(c[0] + c[2], p.x)),
      cz = Math.max(c[1] - c[3], Math.min(c[1] + c[3], p.z)),
      dx = p.x - cx,
      dz = p.z - cz,
      d = Math.hypot(dx, dz);
    if (d < R) {
      if (d > 0.001) push(dx, dz, d, R - d);
      else p.z = c[1] + Math.sign(p.z - c[1] || 1) * (c[3] + R);
    }
  }
  for (const P of L.pools) {
    const a = P.rx + R,
      b = P.rz + R,
      u = (p.x - P.x) / a,
      v = (p.z - P.z) / b,
      d = Math.hypot(u, v);
    if (d < 1) {
      const k = 1 / (d || 0.01);
      p.x = P.x + (p.x - P.x) * k;
      p.z = P.z + (p.z - P.z) * k;
    }
  }
  if (L.water !== 'ice')
    for (const st of L.streams) {
      const dx = p.x - st.x,
        q = st.half + R * 0.8 - Math.abs(dx);
      if (q <= 0) continue;
      const b = under(st, p.z, 0.05);
      if (!b) {
        const nb = st.bridges.reduce(
          (m, b) => {
            const e = Math.abs(p.z - b.z) - b.half;
            return e < m.e ? { e, b } : m;
          },
          { e: 9 },
        );
        if (Math.abs(dx) < st.half && nb.e < 0.4) p.z = nb.b.z + Math.sign(p.z - nb.b.z) * nb.b.half;
        else p.x += (Math.sign(dx) || 1) * q;
      } else if (Math.abs(dx) < st.half) {
        const lim = b.half - 0.12;
        p.z = b.z + Math.max(-lim, Math.min(lim, p.z - b.z));
      }
    }
  p.x = Math.max(L.bounds.x0 + R, Math.min(L.bounds.x1 - R, p.x));
  p.z = Math.max(L.bounds.z0 + R, Math.min(L.bounds.z1 - R, p.z));
}
const SAVED = 1 - 1 / GIFT.paws;
function doWork(S, p) {
  const w = p.work,
    b = p.buff > 0 ? 1.22 : 1,
    paws = p.trait === 'bee' ? GIFT.paws : 1,
    petTime = p.trait === 'pj' ? GIFT.petTime : RULES.petTime;
  turn(p, Math.atan2(w.x - p.x, w.z - p.z), 14);
  if (w.kind === 'mop') {
    const m = S.mortars[w.i];
    m.foam = Math.max(0, m.foam - (DT * b * paws) / RULES.mop);
    p.workP = 1 - m.foam;
    if (!m.foam) {
      p.work = null;
      ev(S, 'mopped', w, { p: p.i });
      if (paws > 1) gave(S, p, w, { sec: RULES.mop * SAVED });
    }
    return;
  }
  if (w.kind === 'wake') {
    const P = S.pools[w.i];
    if (!asleepIn(S, w.i)) {
      P.wakeP = 0;
      p.work = null;
      return;
    }
    P.wakeP += (DT * b * (p.trait === 'pj' ? 2 : 1)) / RULES.wake;
    p.workP = P.wakeP;
    if (P.wakeP >= 1) {
      P.wakeP = 0;
      p.work = null;
      for (const id of P.seats) {
        const g = guestById(S, id);
        if (g?.asleep) {
          g.asleep = false;
          g.late = 0;
          g.happy = 1;
          ev(S, 'woke', g, { p: p.i, g: g.id, species: g.species });
        }
      }
    }
    return;
  }
  if (w.kind === 'brush') {
    const g = guestById(S, w.g);
    if (!g?.poof) {
      p.work = null;
      return;
    }
    g.poof = Math.max(0, g.poof - (DT * b * paws * (p.role === 'fluffer' ? 2 : 1)) / RULES.brush);
    g.petT = 0.25;
    g.mood = 0;
    p.workP = 1 - g.poof;
    if (!g.poof) {
      p.work = null;
      g.happy = 1;
      ev(S, 'brushed', g, { p: p.i, g: g.id, species: g.species });
      if (paws > 1) gave(S, p, g, { sec: RULES.brush * SAVED });
    }
    return;
  }
  if (w.kind === 'press' || w.kind === 'weave') {
    const press = w.kind === 'press',
      m = (press ? S.mortars : S.benches)[w.i];
    if (!m.item || m.done) {
      p.work = null;
      return;
    }
    m.p += (DT * b * (press ? paws : 1) * (p.role === 'herbalist' ? 2 : 1)) / (press ? RULES.press : RULES.weave);
    p.workP = m.p;
    if (m.p >= 1) {
      m.p = 1;
      m.done = true;
      p.work = null;
      p.stats[press ? 'fizz' : 'crowns']++;
      ev(S, press ? 'pressDone' : 'weaveDone', w, { p: p.i, item: m.item });
      if (press && paws > 1) gave(S, p, w, { sec: (RULES.press * SAVED) / (p.role === 'herbalist' ? 2 : 1) });
      if (!p.item) {
        doA(S, p, { act: press ? 'takeMortar' : 'takeBench', i: w.i });
      }
    }
  } else {
    const g = guestById(S, w.g);
    if (!g) {
      p.work = null;
      return;
    }
    if (w.kind === 'towel') {
      if (g.state !== 'mat' || g.wet === 0 || (!w.main && !(S.players[1 - p.i].work?.kind === 'towel'))) {
        if (g.wet === 0 && w.main) dampen(p);
        p.work = null;
        return;
      }
      g.dryP += (DT * b * paws * (p.role === 'fluffer' ? 2 : 1)) / SPECIES[g.species].dry;
      g.dryBy = 2;
      p.workP = g.dryP;
      g.log.dry0 ??= S.time;
      if (g.dryP >= 1) {
        finishDry(S, g);
        p.stats.dried++;
        if (paws > 1) gave(S, p, g, { sec: (SPECIES[g.species].dry * SAVED) / (p.role === 'fluffer' ? 2 : 1) });
        if (w.main) dampen(p);
        p.work = null;
      }
    } else {
      // petting
      if (!REST[g.state]) {
        p.work = null;
        return;
      }
      g.petT = 0.25;
      p.pet += DT;
      p.workP = p.pet / petTime;
      g.mood = 0;
      if (p.pet >= petTime) {
        p.pet = 0;
        p.work = null;
        p.stats.pets++;
        const up = g.hearts < 3;
        g.hearts = Math.min(3, g.hearts + 1);
        g.happy = 1;
        ev(S, 'pet', g, { p: p.i, g: g.id, up, species: g.species });
        let cheered = 0;
        if (p.trait === 'pj')
          for (const o of S.guests)
            if (o !== g && REST[o.state] && Math.hypot(o.x - p.x, o.z - p.z) < GIFT.petReach) {
              const more = o.hearts < 3;
              o.hearts = Math.min(3, o.hearts + 1);
              o.mood = 0;
              o.happy = 1;
              ev(S, 'cheerup', o, { g: o.id, up: more });
              if (more) cheered++;
            }
        if (p.trait === 'pj') gave(S, p, p, { hearts: cheered, sec: RULES.petTime - GIFT.petTime });
      }
    }
  }
  if (!p.work || p.work.kind !== 'pet') p.pet = 0;
}
const dampen = p => {
  if (p.item?.kind === 'towel') p.item = { kind: 'towel', type: 'damp' };
};
function finishDry(S, g) {
  g.wet = 0;
  g.dryP = 1;
  g.fluff = 1;
  g.happy = 1;
  g.log.dry1 = S.time;
  ev(S, 'floof', g, { g: g.id, species: g.species });
}

function stepGuest(S, g) {
  const sp = SPECIES[g.species];
  g.t += DT;
  g.happy += (0.5 - g.happy) * DT * 0.25;
  if (g.emoteT > 0 && (g.emoteT -= DT) <= 0) g.emote = null;
  if (g.petT > 0) g.petT -= DT;
  if (g.dryBy > 0) g.dryBy--;
  if (g.scoot) {
    const q = g.scoot;
    q.t -= DT;
    nudge(g, q.x * DT, q.z * DT);
    if (q.t <= 0) g.scoot = null;
  }
  const patient = () => {
    if (g.petT > 0) return;
    const calm = S.players.find(p => p.trait === 'juniper' && Math.hypot(p.x - g.x, p.z - g.z) < GIFT.calmReach);
    g.mood += DT * (calm ? GIFT.calm : 1);
    if (calm) {
      if (!g.calm || !calm.gift) gave(S, calm, g);
      g.calm = 1.5;
      calm.gift.sec += DT * (1 - GIFT.calm);
    } else if (g.calm) g.calm = Math.max(0, g.calm - DT);
    if (g.mood > RULES.heartEvery) {
      g.mood = 0;
      if (g.hearts > 1) {
        g.hearts--;
        ev(S, 'heartDown', g);
      }
    }
  };
  const face = (h = 0) => turn(g, h, 6);
  switch (g.state) {
    case 'arrive': {
      const c = L.cushions[g.cushion];
      if (steer(g, c.x, c.z, sp.walk * 0.8)) {
        g.state = 'wait';
        g.t = 0;
      }
      break;
    }
    case 'wait':
    case 'idle':
      g.speed = 0;
      patient();
      if (g.state === 'idle' && wet(g.x, g.z)) {
        const c = openCell(cell(g.x, g.z)),
          x = GX0 + (c % GW) * CS - g.x,
          z = GZ0 + ((c / GW) | 0) * CS - g.z,
          l = Math.hypot(x, z) || 1;
        g.x += (x / l) * DT * 2.4;
        g.z += (z / l) * DT * 2.4;
        break;
      }
      if (sp.wander && !g.wanderTo && g.t > (g.state === 'wait' ? 16 : 5)) {
        const f = L.flowers[g.id % 3];
        g.wanderTo = { x: f.x, z: f.z - 0.85 };
        g.cushion = -1;
        g.state = 'idle';
        ev(S, 'wander', g);
      }
      if (g.wanderTo && g.state === 'idle') {
        if (steer(g, g.wanderTo.x, g.wanderTo.z, sp.walk * 0.45)) face(0);
      } else face(g.state === 'wait' ? 0.5 : 0);
      break;
    case 'follow': {
      if (wet(g.x, g.z)) {
        const c = openCell(cell(g.x, g.z)),
          x = GX0 + (c % GW) * CS - g.x,
          z = GZ0 + ((c / GW) | 0) * CS - g.z,
          l = Math.hypot(x, z) || 1;
        g.x += (x / l) * DT * 2.4;
        g.z += (z / l) * DT * 2.4;
        g.speed = 2.4;
        turn(g, Math.atan2(x, z), 10);
        break;
      } // jostled over an edge: hop straight back out
      const p = S.players[g.leader],
        mine = followersOf(S, p.i),
        k = mine.indexOf(g);
      const want = 1.05 + k * 0.95;
      let acc = 0,
        tx = p.x,
        tz = p.z,
        px = p.x,
        pz = p.z;
      for (const q of p.trail) {
        acc += Math.hypot(q.x - px, q.z - pz);
        px = q.x;
        pz = q.z;
        tx = q.x;
        tz = q.z;
        if (acc >= want) break;
      }
      const d = Math.hypot(tx - g.x, tz - g.z),
        w = (p.role === 'host' ? 1.25 : 1) * (p.trait === 'crumpet' ? GIFT.herd : 1) * sp.walk;
      g.wanderTo = null;
      if (Math.hypot(p.x - g.x, p.z - g.z) < want && d < 1.2) {
        g.speed *= 0.7;
        if (g.speed < 0.2) {
          g.speed = 0;
          turn(g, Math.atan2(p.x - g.x, p.z - g.z), 5);
        }
      } else steer(g, tx, tz, w * (d > 1.5 ? 1.15 : 1), 0.15);
      break;
    }
    case 'in': {
      if (g.t < 0.01) {
        g.fx = g.x;
        g.fz = g.z;
      }
      const P = L.pools[g.pool],
        s = P.seats[g.spot];
      if (g.stage !== 1) {
        if (steer(g, P.door.x + (g.spot - (P.seats.length - 1) / 2) * 0.6, P.door.z, sp.walk * 1.1, 0.15)) {
          g.stage = 1;
          g.t = 0;
          g.fx = g.x;
          g.fz = g.z;
          ev(S, 'hopIn', g);
        }
        break;
      }
      const u = Math.min(1, g.t / 0.55);
      g.x = g.fx + (s.x - g.fx) * u;
      g.z = g.fz + (s.z - g.fz) * u;
      g.y = Math.sin(u * Math.PI) * 0.75;
      g.sink = u;
      g.speed = 0;
      face(u > 0.6 ? 0 : Math.atan2(s.x - g.fx, s.z - g.fz));
      if (u >= 1) {
        g.state = 'soak';
        g.stage = 0;
        g.y = 0;
        g.t = 0;
        g.log.soak = S.time;
        g.log.pool = g.pool;
        g.log.seat = g.spot;
        g.wetting = true;
        ev(S, 'splash', g, { g: g.id });
      }
      break;
    }
    case 'soak': {
      face(0);
      const P = S.pools[g.pool];
      g.wet = Math.min(1, g.wet + DT * 1.5);
      if ((!g.scent || P.scent === g.scent) && !(P.warm === 0)) {
        g.soakP += DT / g.soakNeed;
        g.happy = 0.9;
        if (g.soakP >= 1) {
          g.soaked = true;
          g.state = 'ready';
          g.glow = RULES.glow * (g.glowK || 1);
          g.t = 0;
          g.log.ready = S.time;
          ev(S, 'ready', g, { g: g.id });
        }
      } else patient();
      break;
    }
    case 'ready': {
      face(0);
      g.happy = 1;
      const mates = S.pools[g.pool].seats;
      g.zen = sp.zen || mates.some(id => id !== g.id && SPECIES[guestById(S, id)?.species]?.zen);
      if (!g.zen && g.glow > 0) {
        g.glow -= DT;
        if (g.glow <= 0) {
          g.glow = 0;
          ev(S, 'glowEnd', g);
        }
      } else if (!g.zen && !g.asleep && has('doze') && (g.late = (g.late || 0) + DT) > RULES.doze) {
        g.asleep = true;
        S.late.doze++;
        ev(S, 'nodOff', g, { g: g.id });
      }
      break;
    }
    case 'out': {
      const u = Math.min(1, g.t / 0.5);
      g.x = g.fx + (g.tx - g.fx) * u;
      g.z = g.fz + (g.tz - g.fz) * u;
      g.y = Math.sin(u * Math.PI) * 0.8;
      g.sink = 1 - u;
      if (u >= 1) {
        g.y = 0;
        g.state = 'follow';
        g.t = 0;
        ev(S, 'shake', g, { g: g.id });
      }
      break;
    }
    case 'toMat': {
      const m = L.mats[g.spot];
      if (steer(g, m.x, m.z, sp.walk)) {
        g.state = 'mat';
        g.t = 0;
        ev(S, 'settle', g);
      }
      break;
    }
    case 'mat':
      face(0);
      g.speed = 0;
      S.use.mat += DT;
      if (g.wet > 0 && has('dryer')) {
        g.dryP += (DT * (g.dryK || 1)) / (sp.dry * RULES.dryer);
        g.log.dry0 ??= S.time;
        if (g.dryP >= 1) {
          g.late = 0;
          finishDry(S, g);
        }
      } else if (g.wet > 0) {
        if (sp.selfDry) {
          g.dryP += DT / sp.dry;
          g.log.dry0 ??= S.time;
          if (g.dryP >= 1) finishDry(S, g);
        } else {
          if (!g.dryBy) patient();
        }
      } else {
        patient();
        if (has('dryer') && !g.poofed && !(g.petT > 0) && (g.late += DT) > RULES.poof) {
          g.poof = 1;
          g.poofed = true;
          g.happy = 1;
          S.late.dryer++;
          ev(S, 'poof', g, { g: g.id, species: g.species });
        }
      }
      break;
    case 'toSpot': {
      const m = L.photo.spots[g.spot];
      if (steer(g, m.x, m.z, sp.walk)) {
        g.state = 'spot';
        g.t = 0;
        ev(S, 'settle', g);
      }
      break;
    }
    case 'spot':
      {
        const m = L.photo.spots[g.spot],
          x = g.x - m.x,
          z = g.z - m.z,
          d = Math.hypot(x, z),
          k = d > 0.46 ? 0.46 / d : 1 - DT * 2.5;
        g.x = m.x + x * k;
        g.z = m.z + z * k;
      } // posing guests shuffle up to let somebody through, then settle back
      face(0);
      g.speed = 0;
      if (S.photo.t === null) patient();
      break;
    case 'wave':
      face(0);
      if (g.t > 1.3) g.state = 'leave';
      break;
    case 'leave':
      if (steer(g, L.exit.x, L.exit.z + ((g.id % 3) - 1) * 0.5, sp.walk * 0.85, 0.3)) {
        g.state = 'gone';
        ev(S, 'leave', g);
      }
      break;
  }
}
