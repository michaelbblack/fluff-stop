// The gardens. Units ~ metres. +x right, +z towards the camera, y up. Ground is y=0.
// Every garden starts from the same set of things (4 cushions, 3 herbs, 2 bowls, 2 rock pools then 1 tub, 3 flowers, 2 benches,
// 3 tables, 4 pegs, 3 mats, 3 photo places) and the same terrace; what differs is where it all stands, the season, its tricks and
// its plan. A garden may leave out herbs, mortars, flowers, benches or pegs: give it an empty list.
// plan: what pays here and why (see plans/README.md). tricks: the rules that differ here, by name (see tricks.js); a plan's own name
// goes first. fresh: the ones this garden introduces. page: the plan page of a day off.
// friends: three guests in matching scarves come together here (sim/friends.js), with whatever differs from the usual settings there.
// water: 'stream' (dash to hop, walk in and you get wet), 'ice' (cross anywhere, slippery) or 'none'.
const rock = (x, z = -3.3) => ({
  x,
  z,
  rx: 1.5,
  rz: 1.15,
  kind: 'rock',
  seats: [
    { x: x - 0.65, z },
    { x: x + 0.65, z },
  ],
  door: { x, z: z + 1.6 },
});
const tub = (x, z) => ({ x, z, rx: 0.85, rz: 0.85, kind: 'tub', seats: [{ x, z }], door: { x, z: z + 1.3 } });
// the fire that keeps a pool warm, unless the garden says where
export const hearthOf = p => p.hearth || { x: p.x + p.rx * 0.86, z: p.z + p.rz * 0.98 };
const row = (z, ...xs) => xs.map(x => ({ x, z })),
  typed = (z, o) => Object.entries(o).map(([type, x]) => ({ type, x, z }));
const arch = (x, z, gap = 1.1) => ({
  arch: { x, z },
  spots: [
    { x: x - gap, z: z + 1 },
    { x, z: z + 1 },
    { x: x + gap, z: z + 1 },
  ],
  camera: { x, z: z + 3.4 },
});
const same = {
  dayLength: 240,
  bounds: { x0: -9.2, x1: 9.2, z0: -5.0, z1: 5.3 },
  gate: { x: -9.6, z: 2.5 },
  exit: { x: 10.2, z: 2.9 },
  cushions: [
    { x: -7.8, z: 0.7 },
    { x: -7.8, z: 1.9 },
    { x: -7.8, z: 3.1 },
    { x: -7.8, z: 4.3 },
  ],
};
// A day off: the terrace and the bathhouse, and nothing else in the way. What the spa needs is kept well out of sight.
const OFF = 300,
  bare = {
    ...same,
    cushions: [],
    herbs: [],
    mortars: [],
    flowers: [],
    benches: [],
    tables: [],
    pegs: [],
    mats: [],
    walls: [],
    streams: [],
    tricks: [],
    fresh: [],
    paths: [[[OFF, 0], [OFF, 1], 0.1]],
    lamps: [],
    water: 'none',
    stone: 99,
    house: -0.85,
    deck: { x: OFF, z: 0, hx: 1, hz: 1 },
    pools: [
      { ...rock(OFF, -3), off: true },
      { ...rock(OFF, 3), off: true },
      { ...tub(OFF, 0), off: true },
    ],
    photo: arch(OFF, 0),
    frontX: 0,
    starts: [
      { x: -1, z: 3.6 },
      { x: 1, z: 3.6 },
    ],
  };
export const LEVELS = {
  springs: {
    name: 'Willow Springs',
    line: 'Spring. The best place to start.',
    plan: 'fullhouse',
    need: 0,
    hints: 'auto',
    book: null,
    stars: [700, 1600, 2600, 3600],
    lantern: 4800,
    paths: [
      [[-14, 2.45], [-11.5, 2.6], [-9.6, 2.5], [-7.2, 2.4], 0.62],
      [[-7.2, 2.4], [-6.1, 2.2], [-5.0, 1.5], 0.46],
      [[-5.0, 1.5], [-4.75, 0.2], [-4.9, -1.1], [-6.6, -1.05], 0.36],
      [[-6.6, -3.35], [-7.9, -3.4], 0.3],
      [[-5.1, -1.1], [-4.7, -2.6], [-5.3, -3.4], [-6.6, -3.35], 0.36],
      [[-4.9, -1.2], [-3.9, -1.45], [-2.6, -1.55], [-0.8, -1.35], [0.9, -1.55], [2.5, -1], 0.5],
      [[-5.0, 1.5], [-4.2, 2.8], [-2.7, 3.05], [-1.2, 3.4], [0.8, 3.45], [2.5, 3.3], 0.42],
      [[-0.7, -1.3], [-0.5, 0.2], [0.3, 1.5], [0.6, 3.3], 0.33],
      [[-3.4, 3.95], [-0.8, 3.9], 0.22],
      [[0.7, 3.8], [2, 3.8], 0.25],
      [[10, 3], [11.6, 3], [14, 2.9], 0.6],
    ],
    lamps: [
      [-4.45, -4.75, 0.95],
      [2.35, 0.55, 0.8],
    ],
    theme: 'spring',
    house: -0.85,
    stone: 3.98,
    deck: { x: 6.72, z: -2.95, hx: 2.86, hz: 2.32 },
    walls: [[-1.03, -4.95, 3.68, 0.5]],
    water: 'stream',
    tricks: ['fullhouse'],
    fresh: ['fullhouse'],
    dayLength: 240,
    bounds: { x0: -9.2, x1: 9.2, z0: -5.0, z1: 5.3 },
    gate: { x: -9.6, z: 2.5 }, // guests stroll in here
    exit: { x: 10.2, z: 2.9 }, // and wander home here
    cushions: [
      { x: -7.8, z: 0.7 },
      { x: -7.8, z: 1.9 },
      { x: -7.8, z: 3.1 },
      { x: -7.8, z: 4.3 },
    ],
    // herb beds: hold endless sprigs
    herbs: [
      { type: 'lavender', x: -8.1, z: -4.5 },
      { type: 'mint', x: -6.7, z: -4.5 },
      { type: 'yuzu', x: -5.3, z: -4.5 },
    ],
    mortars: [
      { x: -7.4, z: -1.9 },
      { x: -5.9, z: -1.9 },
    ], // herb -> bath fizz
    // hot spring pools. ellipse rx,rz. seats are guest soak positions; door = where people stand
    pools: [
      {
        x: -2.6,
        z: -3.3,
        rx: 1.5,
        rz: 1.15,
        kind: 'rock',
        seats: [
          { x: -3.25, z: -3.3 },
          { x: -1.95, z: -3.3 },
        ],
        door: { x: -2.6, z: -1.7 },
      },
      {
        x: 0.9,
        z: -3.3,
        rx: 1.5,
        rz: 1.15,
        kind: 'rock',
        seats: [
          { x: 0.25, z: -3.3 },
          { x: 1.55, z: -3.3 },
        ],
        door: { x: 0.9, z: -1.7 },
      },
      { x: -2.7, z: 1.5, rx: 0.85, rz: 0.85, kind: 'tub', seats: [{ x: -2.7, z: 1.5 }], door: { x: -2.7, z: 2.8 } },
    ],
    // stream runs along z (back to front), crossing by bridges; players can dash-hop it
    streams: [
      {
        x: 3.2,
        half: 0.55,
        bridges: [
          { z: -1.0, half: 0.8 },
          { z: 3.3, half: 0.8 },
        ],
      },
    ],
    flowers: [
      { type: 'peony', x: -3.4, z: 4.75 },
      { type: 'daisy', x: -2.1, z: 4.75 },
      { type: 'poppy', x: -0.8, z: 4.75 },
    ],
    benches: [
      { x: 0.7, z: 4.6 },
      { x: 1.9, z: 4.6 },
    ], // flower -> flower crown
    tables: [
      { x: -4.7, z: -0.3 },
      { x: 0.3, z: 0.7 },
      { x: 4.6, z: 0.7 },
    ], // put anything down
    pegs: [
      { x: 4.9, z: -4.4 },
      { x: 6.0, z: -4.4 },
      { x: 7.1, z: -4.4 },
      { x: 8.2, z: -4.4 },
    ], // clothesline
    mats: [
      { x: 5.0, z: -1.7 },
      { x: 6.7, z: -1.7 },
      { x: 8.4, z: -1.7 },
    ], // sunny drying mats
    photo: {
      arch: { x: 6.9, z: 1.1 },
      spots: [
        { x: 5.55, z: 2.1 },
        { x: 6.45, z: 2.1 },
        { x: 7.35, z: 2.1 },
        { x: 8.25, z: 2.1 },
      ],
      camera: { x: 6.9, z: 4.5 },
    },
    starts: [
      { x: -5.2, z: 1.6 },
      { x: -4.4, z: 2.6 },
    ],
  },
  // Drying is back on the arrival side, so guests cross the water twice.
  maple: {
    ...same,
    name: 'Maple Hollow',
    line: 'Autumn. An arch to dress, and a fair.',
    opening: 'Dress the arch first, then open the fair together.',
    plan: 'garland',
    need: 14,
    hints: 'button',
    book: 11,
    stars: [800, 2200, 3900, 5200],
    lantern: 6800,
    paths: [
      [[-14, 2.45], [-11.5, 2.6], [-9.6, 2.5], [-7.2, 2.4], 0.62],
      [[-7.2, 2.4], [-5.8, 2.9], [-4.3, 3.0], 0.5],
      [[-6.0, 2.6], [-5.2, 1.2], [-4.4, -0.4], 0.36],
      [[-2.4, -0.7], [-1.2, -1.3], [-0.6, -1.55], [1.2, -1.3], [2.9, -1.55], [4.3, -1.1], 0.5],
      [[-2.4, 3.0], [-1.0, 3.5], [1.3, 3.0], [3.0, 3.5], [4.7, 3.0], 0.42],
      [[-0.6, -1.3], [-0.7, 1.0], [-1.0, 3.3], 0.33],
      [[-1.7, 3.95], [0.9, 3.9], 0.22],
      [[2.3, 3.8], [3.5, 3.8], 0.25],
      [[10, 3], [11.6, 3], [14, 2.9], 0.6],
    ],
    lamps: [
      [-2.45, 1.25, 0.8],
      [4.75, -4.75, 0.95],
    ],
    theme: 'autumn',
    house: 1.35,
    stone: 4.6,
    deck: { x: -6.62, z: -2.95, hx: 2.5, hz: 2.32 },
    walls: [
      [1.15, -4.95, 3.55, 0.5],
      [5.95, -3.8, 1.1, 0.5], // the stalls of the fair (plans/garland)
      [8.1, -3.8, 1.1, 0.5],
      [9.1, -2.2, 0.35, 0.9],
    ],
    water: 'stream',
    tricks: ['garland', 'leaves', 'flit', 'scarves'],
    friends: { until: 170 },
    fresh: ['garland', 'leaves', 'flit'],
    piles: [
      { x: -5.5, z: 4.4 },
      { x: -0.9, z: -0.5 },
      { x: 4.3, z: 2.3 },
    ],
    pools: [rock(-0.6), rock(2.9), tub(1.3, 1.1)],
    streams: [
      {
        x: -3.35,
        half: 0.55,
        bridges: [
          { z: -0.7, half: 0.8 },
          { z: 3.0, half: 0.8 },
        ],
      },
    ],
    herbs: [],
    mortars: [],
    flowers: typed(4.75, { poppy: -1.7, peony: -0.4, daisy: 0.9 }),
    benches: row(4.6, 2.3, 3.5),
    tables: [
      { x: -5.0, z: 1.3 },
      { x: -1.4, z: 1.7 },
      { x: 4.3, z: -0.6 },
    ],
    pegs: row(-4.4, -8.4, -7.3, -6.2, -5.1),
    mats: row(-1.7, -8.2, -6.65, -5.1),
    photo: { ...arch(6.95, 1.1), bare: true },
    starts: [
      { x: -5.6, z: 2.6 },
      { x: -4.9, z: 3.4 },
    ],
  },
  // The river is frozen: nobody falls in, everybody slides.
  snow: {
    ...same,
    name: 'Snowdrop Ridge',
    line: 'Winter. Ice, and fires to feed.',
    plan: 'rings',
    need: 10,
    hints: 'button',
    book: 23,
    stars: [700, 1700, 2950, 3850],
    lantern: 4850,
    paths: [
      [[-14, 2.45], [-11.5, 2.6], [-9.6, 2.5], [-7.2, 2.4], 0.62],
      [[-7.2, 2.4], [-5.5, 2.0], [-3.4, 2.1], [-1.4, 1.7], 0.46],
      [[-5.5, 2.0], [-5.0, 0.5], [-5.2, -0.8], [-6.4, -1.5], 0.36],
      [[-5.2, -0.8], [-3.55, -1.15], [-1.5, -0.9], 0.45],
      [[1.7, -0.9], [3.4, -1.15], [4.6, -0.9], 0.45],
      [[1.7, 2.2], [3.0, 3.2], [5.6, 3.3], [8.2, 3.2], [10, 3], [14, 2.9], 0.5],
      [[-3.4, 2.1], [-2.9, 3.0], [-2.1, 3.7], 0.3],
      [[5.2, -0.4], [5.6, 1.4], [5.6, 3.2], 0.3],
    ],
    lamps: [
      [-1.75, 0.6, 0.8],
      [2.05, -4.8, 0.95],
    ],
    theme: 'winter',
    house: -5.3,
    stone: 99,
    deck: { x: 7.0, z: -2.95, hx: 2.3, hz: 2.32 },
    walls: [
      [-3.55, -4.95, 1.3, 0.5],
      [3.4, -4.95, 1.2, 0.5],
    ],
    water: 'ice',
    tricks: ['rings', 'stove', 'ice', 'scarves'],
    friends: {},
    fresh: ['rings', 'ice', 'stove'],
    wood: { x: -1.95, z: 4.7 },
    // a little nearer than elsewhere, so that the rings over everybody's head stand clear of the cards at the top
    // and a little more room between the two in it. Both fires burn to the left, clear of the words beside whoever stands at a pool
    pools: [
      { ...rock(-3.55, -2.85), seats: row(-2.85, -4.33, -2.77), hearth: { x: -4.9, z: -1.8 } },
      { ...rock(3.4, -2.85), seats: row(-2.85, 2.62, 4.18), hearth: { x: 2.05, z: -1.8 } },
      tub(4.1, 1.3),
    ],
    streams: [{ x: 0.1, half: 1.25, bridges: [] }],
    herbs: [],
    mortars: [],
    flowers: [],
    benches: [],
    // only to look at (plans/rings/stage-friends.js). r: how much room they take
    posts: [
      { what: 'friend', kind: 'bunny', x: -7.35, z: -2.5, r: 0.5, s: 0.86, turn: 0.45 },
      { what: 'friend', kind: 'duck', x: -6.35, z: -2.85, r: 0.38, s: 0.8, turn: 0.3 },
      { what: 'friend', kind: 'cat', x: -4.15, z: 4.85, r: 0.36, s: 0.6, turn: 0.35 },
      { what: 'friend', kind: 'capybara', x: 6.9, z: 4.75, r: 0.42, s: 0.56, turn: -0.35 },
      ...[
        [-8.5, -1.6],
        [-5.6, -3.7],
        [-5.35, 4.7],
        [-3.1, 4.95],
        [5.6, 4.8],
        [8.3, 4.7],
      ].map(([x, z]) => ({ what: 'lantern', x, z, r: 0.38 })),
    ],
    tables: [
      { x: -4.6, z: 0.6 },
      { x: 2.35, z: 3.9 },
      { x: 7.3, z: 1.0 },
    ],
    pegs: row(-4.4, 5.6, 6.65, 7.7, 8.75),
    mats: row(-1.7, 5.55, 7.1, 8.65),
    photo: { ...arch(0.1, 0.5), close: true }, // one guest at a time, so step up to them
    starts: [
      { x: -5.4, z: 1.9 },
      { x: -4.9, z: 2.9 },
    ],
  },
  // Two streams make an island, with one bridge on each side.
  lagoon: {
    ...same,
    name: 'Moonlight Lagoon',
    line: 'Night. Two streams, fireflies.',
    plan: 'trail',
    need: 2,
    hints: 'button',
    book: 42,
    stars: [700, 1700, 2650, 4050],
    lantern: 5400,
    paths: [
      [[-14, 2.45], [-11.5, 2.6], [-9.6, 2.5], [-7.2, 2.4], 0.62],
      [[-7.2, 2.4], [-6.2, 1.9], [-5.3, 1.4], 0.5],
      [[-6.2, 1.9], [-5.9, 0], [-6.2, -1.1], [-8, -1.1], 0.36],
      [[-5.7, -1.1], [-5.4, -2.4], [-5.8, -3.4], [-8.4, -3.4], 0.34],
      [[-3.4, 1.4], [-2.4, 1.6], [-1.6, 0.2], [-1.75, -1.55], 0.42],
      [[-1.75, -1.5], [0, -1.3], [1.75, -1.55], [3.4, -0.5], 0.46],
      [[-2.4, 1.8], [-1.6, 3.1], [0, 3.1], [1.6, 3.1], [2.6, 1.8], [3.3, -0.2], 0.4],
      [[-2.7, 3.95], [0, 3.9], 0.22],
      [[1.3, 3.8], [2.5, 3.8], 0.25],
      [[10, 3], [11.6, 3], [14, 2.9], 0.6],
    ],
    lamps: [
      [-3.4, -0.6, 0.8],
      [3.45, 1.7, 0.8],
    ],
    theme: 'night',
    house: 0,
    stone: 5.2,
    deck: { x: 7.15, z: -2.95, hx: 2.1, hz: 2.32 },
    walls: [[0, -4.95, 3.45, 0.5]],
    water: 'stream',
    tricks: ['trail', 'scarves'],
    friends: {},
    fresh: ['trail', 'scarves'],
    pools: [rock(-1.75), rock(1.75), tub(0, 1.3)],
    streams: [
      { x: -4.35, half: 0.55, bridges: [{ z: 1.4, half: 0.8 }] },
      { x: 4.35, half: 0.55, bridges: [{ z: -0.4, half: 0.8 }] },
    ],
    herbs: typed(-4.5, { lavender: -8.5, mint: -7.2, yuzu: -5.9 }),
    mortars: row(-1.9, -8.0, -6.4),
    flowers: [],
    benches: [],
    tables: [
      { x: -5.9, z: 3.7 },
      { x: 2.7, z: 0.6 },
      { x: -2.5, z: 0.3 },
    ],
    pegs: row(-4.4, 5.65, 6.7, 7.75, 8.8),
    mats: row(-1.7, 5.7, 7.2, 8.7),
    photo: arch(7.05, 1.1, 0.92),
    starts: [
      { x: -6.0, z: 1.7 },
      { x: -5.9, z: 2.7 },
    ],
  },
  // ---- the city ----
  // Up on a roof at golden hour. No towels: warm-air dryers do the work, if you come back in time.
  rooftop: {
    ...same,
    city: true,
    name: 'Sunset Rooftop',
    line: 'City. Golden light, three times a day.',
    last: 'The sun comes back once more and stays. Who can be ready?',
    plan: 'sunlight',
    need: 8,
    hints: 'button',
    book: 61,
    stars: [800, 2000, 3900, 4650],
    lantern: 5500,
    paths: [],
    lamps: [
      [-1.35, 1.2, 0.8],
      [1.35, -4.75, 0.95],
    ],
    theme: 'rooftop',
    house: 0,
    stone: 99,
    deck: { x: 7.35, z: -1.9, hx: 2.2, hz: 1.2 },
    walls: [
      [-2.9, -4.95, 1.6, 0.5],
      [3.0, -4.95, 1.6, 0.5],
    ],
    water: 'stream',
    tricks: ['sunlight', 'dryer', 'scarves'],
    friends: { at: [5, 10], until: 170 }, // a place later: otherwise they suit the garland plan too well here
    fresh: ['sunlight', 'dryer'],
    pools: [rock(-2.9), rock(3.0), tub(2.7, 1.2)],
    streams: [
      {
        x: 0,
        half: 0.55,
        bridges: [
          { z: -1.2, half: 0.8 },
          { z: 2.9, half: 0.8 },
        ],
      },
    ],
    herbs: typed(-4.5, { yuzu: -8.4, mint: -7.1, lavender: -5.8 }),
    mortars: row(-1.9, -7.9, -6.3),
    flowers: typed(4.75, { daisy: -5.2, peony: -3.9, poppy: -2.6 }),
    benches: row(4.6, 1.8, 3.0),
    tables: [
      { x: -4.9, z: 0.5 },
      { x: -1.9, z: 1.1 },
      { x: 4.9, z: 0.9 },
    ],
    pegs: [],
    mats: row(-1.7, 6.0, 7.4, 8.8),
    photo: arch(7.2, 1.1),
    starts: [
      { x: -5.7, z: 1.9 },
      { x: -5.1, z: 2.9 },
    ],
  },
  // A sightseeing tram stops along the left edge. The square itself is all yours.
  square: {
    ...same,
    city: true,
    name: 'Tramline Square',
    line: 'City. A tram full of sightseers.',
    plan: 'postcards',
    need: 6,
    hints: 'button',
    book: 77,
    stars: [700, 1700, 3100, 3800],
    lantern: 4650,
    paths: [],
    lamps: [
      [4.55, 0.4, 0.8],
      [1.15, -4.75, 0.95],
    ],
    theme: 'square',
    house: 1.15,
    stone: 99,
    deck: { x: 7.6, z: -2.95, hx: 1.95, hz: 2.32 },
    rails: { x: -8.05, half: 0.8 }, // the track, along the whole left edge
    // nobody ever sets foot on the track; then the rack with the postcards (and a bit behind it, where it would hide the small ones), and the wall behind the pools
    walls: [
      [-8.4, 0.3, 1.15, 6.4],
      [-1.95, 3.33, 2.2, 1.22],
      [1.15, -4.95, 3.55, 0.5],
    ],
    water: 'none',
    streams: [],
    tricks: ['postcards'],
    fresh: ['postcards'],
    cushions: [],
    pools: [rock(-0.6), rock(2.9), tub(2.4, 1.3)],
    herbs: typed(-4.5, { mint: -6.1, lavender: -4.8, yuzu: -3.5 }),
    mortars: row(-1.9, -5.6, -4.1),
    flowers: [],
    benches: [],
    tables: [
      { x: -4.6, z: 0.6 },
      { x: -0.4, z: 0.6 },
      { x: 4.5, z: 1.7 },
    ],
    pegs: row(-4.4, 6.1, 7.05, 8.0, 8.95),
    mats: row(-1.7, 6.0, 7.45, 8.9),
    photo: arch(6.95, 1.1),
    stop: {
      x: -8.05,
      z: 2.1, // the middle of the tram while it stands
      // five seats, two on the left and three on the right, so that everybody can look out
      seats: [
        { x: 0.32, z: -1.9 },
        { x: -0.32, z: -1.0 },
        { x: 0.32, z: -0.1 },
        { x: -0.32, z: 0.8 },
        { x: 0.32, z: 1.7 },
      ],
      floor: 0.42,
    },
    rack: { x: -1.95, z: 3.5 },
    starts: [
      { x: -5.6, z: 1.8 },
      { x: -5.4, z: 2.8 },
    ],
  },
  // Everything is made on one side of the canal and used on the other. Two belts run between them.
  neon: {
    ...same,
    city: true,
    name: 'Neon Lane',
    line: 'City. One bridge, two belts.',
    plan: 'glowbelt',
    need: 12,
    hints: 'button',
    book: 95,
    stars: [700, 1900, 3200, 4700],
    lantern: 6000,
    paths: [],
    lamps: [
      [-1.75, 2.1, 0.8],
      [8.85, 4.55, 0.95],
    ],
    theme: 'neon',
    house: 4.6,
    stone: 99,
    deck: { x: 3.1, z: 4.25, hx: 2.35, hz: 0.95 },
    walls: [[4.6, -4.95, 3.4, 0.5]],
    water: 'stream',
    tricks: ['glowbelt', 'dryer', 'scarves'],
    friends: {},
    fresh: ['glowbelt'],
    belts: [
      { x0: -3.5, x1: 1.3, z: -1.0 },
      { x0: -3.5, x1: 1.3, z: 0.55 },
    ],
    // only to look at (plans/glowbelt/shapes.js): the kitchen counter and the two signs. r: how much room they take
    posts: [
      ...row(-3.2, -8.1, -7.5, -6.9, -6.3, -5.7).map(q => ({ ...q, r: 0.42 })),
      ...row(-1.8, -9.0, -8.35, -7.7).map(q => ({ ...q, r: 0.22 })),
      ...row(-1.4, 7.8, 8.45, 9.1).map(q => ({ ...q, r: 0.22 })),
    ],
    cushions: row(-0.35, 2.75, 3.75, 4.75, 5.75),
    pools: [rock(2.9), rock(6.3), tub(3.5, 1.3)],
    streams: [{ x: -0.5, half: 0.55, bridges: [{ z: 3.1, half: 0.85 }] }],
    herbs: typed(-3.6, { lavender: -4.35, yuzu: -3.05, mint: -1.75 }),
    mortars: row(-0.3, -7.1, -5.5),
    flowers: typed(4.75, { peony: -6.4, poppy: -5.1, daisy: -3.8 }),
    benches: row(4.6, -2.7, -1.6),
    tables: [
      { x: -4.5, z: 1.55 },
      { x: 5.95, z: 3.95 },
      { x: 1.4, z: 2.3 },
    ],
    pegs: [],
    mats: row(4.3, 1.7, 3.1, 4.5),
    photo: arch(7.4, 1.1),
    starts: [
      { x: 1.35, z: 3.2 },
      { x: -2.6, z: 2.6 },
    ],
  },
  // The sea is at the front and comes up the sand: rows of places to sit, the first one nearest the boardwalk.
  beach: {
    ...same,
    city: true,
    name: 'Starfish Bay',
    line: 'Summer. The sea does the washing.',
    opening: 'Look at the starfish post: that is how far the sea will come.',
    plan: 'tide',
    need: 4,
    hints: 'button',
    book: 41,
    stars: [700, 1900, 3400, 4100],
    lantern: 5000,
    theme: 'beach',
    view: { back: 1.05, z: -0.75 },
    water: 'none',
    tricks: ['tide'],
    fresh: ['tide'],
    gate: { x: -9.6, z: -1.5 },
    exit: { x: 10.2, z: -1.5 },
    cushions: [
      { x: -8.3, z: -3.9 },
      { x: -7.1, z: -3.9 },
      { x: -5.9, z: -3.9 },
      { x: -8.3, z: -2.7 },
      { x: -7.1, z: -2.7 },
      { x: -5.9, z: -2.7 },
    ],
    pools: [rock(-3, -3.5), { ...rock(OFF, 3), off: true }, { ...tub(OFF, 0), off: true }],
    streams: [],
    herbs: [],
    mortars: [],
    flowers: [],
    benches: [],
    tables: [],
    pegs: [],
    // deckchairs in the sun
    mats: [...row(-3.9, 0.3, 1.9, 3.5), ...row(-2.1, 0.3, 1.9, 3.5)],
    slope: { z0: -0.6, k: 0.13 },
    sand: {
      rows: [0.9, 2.05, 3.2, 4.35],
      spots: [
        ...[-4.4, 0, 4.4].map(x => ({ r: 1, x })),
        ...[-2.3, 2.1, 6.3].map(x => ({ r: 2, x })),
        ...[-4.4, 0, 4.4].map(x => ({ r: 3, x })),
        ...[-2.3, 2.1].map(x => ({ r: 4, x })),
      ],
    },
    walls: [],
    paths: bare.paths,
    lamps: [],
    house: -0.85,
    stone: 99,
    deck: bare.deck,
    photo: { ...arch(7, -4.1), camera: { x: 7, z: -1.1 } },
    frontX: 0,
    starts: [
      { x: -4.6, z: -0.6 },
      { x: -3.4, z: -0.3 },
    ],
  },
  // A house cut open: baths below, sofas on the balcony right above them, and a roof garden for the picture.
  hotel: {
    ...same,
    city: true,
    name: 'Hotel Waterlily',
    line: 'Evening. Warm steam, soft sofas.',
    opening: 'Somebody is on the sofa already. Who goes under them?',
    plan: 'steam',
    need: 17,
    hints: 'button',
    book: 57,
    stars: [700, 1700, 3000, 3800],
    lantern: 4700,
    theme: 'hotel',
    view: { back: 1.16, z: -1.75 },
    sofas: true, // the house brings its own places to dry (hotel-build.js)
    water: 'none',
    tricks: ['steam'],
    fresh: ['steam'],
    exit: { x: 10.2, z: -3 },
    cushions: [
      { x: -8.2, z: 3.6 },
      { x: -7.0, z: 4.4 },
      { x: -5.8, z: 4.4 },
      { x: -4.6, z: 4.4 },
      { x: -3.4, z: 4.4 },
    ],
    // floors of the house: from z0 to z1 (or x0 to x1) the ground climbs from y0 to y1
    floors: [
      { x0: -9.9, x1: 4.9, z0: -6, z1: -2, y0: 1.5, y1: 1.5 },
      { x0: 5.8, x1: 12, z0: -6, z1: -2, y0: 2.1, y1: 2.1 },
      { x0: 4.9, x1: 5.8, z0: -6, z1: -2, y0: 1.5, y1: 2.1, along: 'x' },
      { x0: -9.1, x1: -7.5, z0: -2, z1: 0.6, y0: 1.5, y1: 0 },
      { x0: 3.8, x1: 5.4, z0: -2, z1: 0.6, y0: 1.5, y1: 0 },
    ],
    pools: [-4.6, -1.3, 2].map((x, i) => ({
      x,
      z: -0.75,
      rx: i < 2 ? 1.15 : 0.9,
      rz: i < 2 ? 0.95 : 0.9,
      kind: i < 2 ? 'rock' : 'tub',
      seats: [{ x, z: -0.75 }],
      door: { x, z: 0.75 },
    })),
    streams: [],
    herbs: typed(4.75, { lavender: -0.9, mint: 0.5, yuzu: 1.9 }),
    mortars: row(2.9, -0.3, 1.4),
    flowers: [],
    benches: [],
    tables: [
      { x: -2.95, z: 2.3 },
      { x: 3.5, z: 2.6 },
    ],
    pegs: [],
    // two places on the sofa over each bath, then the two armchairs by the fire
    mats: [...row(-4.2, -5.1, -1.8, 1.5), ...row(-4.2, -4.1, -0.8, 2.5), ...row(-4.2, -8.3, -7.1)],
    walls: [
      [-1.85, -2, 5.65, 0.12],
      [-9.5, -2, 0.4, 0.12],
      [7.5, -2, 2.1, 0.12],
      [-9.15, -0.7, 0.08, 1.3],
      [-7.45, -0.7, 0.08, 1.3],
      [3.75, -0.7, 0.08, 1.3],
      [5.45, -0.7, 0.08, 1.3],
    ],
    paths: bare.paths,
    lamps: [],
    house: -0.85,
    stone: 99,
    deck: bare.deck,
    photo: { ...arch(7.6, -4.5, 0.9), camera: { x: 7.6, z: -2.5 }, close: true, lift: 0.5 },
    frontX: -5.6,
    starts: [
      { x: -4.4, z: 2.4 },
      { x: -1.2, z: 3.2 },
    ],
  },
  // ---- days off
  snowday: {
    ...bare,
    game: 'snowday',
    name: 'Snow Day',
    line: 'Winter. Build snow friends.',
    need: 3,
    hints: 'auto',
    stars: [300, 1600, 3200, 4400],
    lantern: 5600,
    theme: 'winter',
    thaw: true, // green underneath: the snow on top belongs to the game
    tod: [0.05, 0.97],
    paths: bare.paths,
    lamps: [],
    pools: [
      {
        x: 0,
        z: 0,
        rx: 2.6,
        rz: 1,
        kind: 'rock',
        plain: true,
        seats: [
          { x: -1.65, z: -0.1 },
          { x: -0.55, z: 0.22 },
          { x: 0.55, z: -0.22 },
          { x: 1.65, z: 0.1 },
        ],
        door: { x: 0, z: 1.6 },
      },
      { x: OFF, z: 0, rx: 1, rz: 1, kind: 'rock', off: true, seats: [], door: { x: OFF, z: 1 } },
      { ...tub(OFF, 0), off: true },
    ],
    tricks: ['roll'],
    fresh: ['roll'],
    page: {
      steps: [
        ['snow', 'Roll', 'Hold {a} on snow and walk. The ball grows and leaves a green trail.'],
        ['roll', 'Stack', 'Push it to a glowing spot and let go. It hops on.'],
        ['heart', 'Finish', 'Every ball in place? A snow friend wakes up, and a new spot opens.'],
      ],
      tips: ['Big balls are slow alone. Push them home together for extra points!'],
      regulars: 'The same twelve friends, in the same order, every time.',
      dropins: 'Twelve friends in a new order.',
    },
    opening: 'No baths today. It snowed all night!',
    last: 'The last cloud has been by. Every spot is open now!',
    closing: 'The snow friends are glowing',
    finale: { p: [0, 14.5, 12.5], l: [0, 0.2, 0.75], f: 33, snap: 29 },
  },
  nap: {
    ...bare,
    game: 'nap',
    name: 'The Great Nap Pile',
    card: 'Great Nap Pile', // the whole name is too long for a garden card
    line: 'Autumn. One giant quilt.',
    need: 6,
    hints: 'auto',
    stars: [70, 1350, 3200, 4400],
    lantern: 6300,
    theme: 'autumn',
    tod: [0.55, 0.93],
    deck: { x: 0, z: -0.3, hx: 7.1, hz: 4.35 },
    hintZ: 5.2, // in front of the quilt: words at their feet would cover the place they talk about
    starts: [
      { x: -1.2, z: 3.4 },
      { x: 1.2, z: 3.4 },
    ],
    tricks: ['quilt'],
    fresh: ['quilt'],
    page: {
      steps: [
        [
          'napfetch',
          'Tuck in',
          'Press {a} beside a guest, then hold {a} to tuck it in. The tile shows how much room it needs.',
        ],
        [
          'napgap',
          'Leave no gap',
          'No gap on any side of a guest? It pays, there and then. The edge of the quilt is no gap.',
        ],
        ['naphearts', 'Hearts pay more', 'A heart each: beside its own kind, beside a sheep, beside a capybara.'],
      ],
      // hearts and what they pay: the same numbers as PAY in games/nap/grid.js
      rungs: [
        [0, 2],
        [1, 5],
        [2, 10],
        [3, 100],
      ],
      tips: [
        '{y} turns a guest who needs more than one square.',
        'Whoever has paid soon gets up and leaves room. The hearts they gave stay.',
      ],
      regulars: 'The same sleepy guests, in the same order, every time.',
      dropins: 'A new line of sleepy guests.',
    },
    hello: 'Nap time!',
    opening: 'Leave no gap beside a guest, and it pays.',
    last: null, // the stage says something at 3:20, when there is something to say
    closing: 'Sweet dreams, everybody',
    finale: { p: [0, 17, 9], l: [0, 0, -0.6], f: 34 },
  },
  ribbon: {
    ...bare,
    game: 'ribbon',
    name: 'Ribbon Night',
    frontX: -1, // between two posts
    line: 'Night. Ribbons and stars.',
    need: 9,
    hints: 'auto',
    dayLength: 150,
    stars: [600, 1500, 2900, 4200],
    lantern: 5600,
    theme: 'night',
    tricks: ['ribbon'],
    fresh: ['ribbon'],
    page: {
      steps: [
        ['ribbon', 'Take an end each', 'Press {a} at the glowing spool. The ribbon stretches between you.'],
        ['lantern', 'Wrap and tie', 'Walk round a post to bend it. Hold {a} at a post to tie your end.'],
        [
          'star',
          'Cross two colors',
          'A star opens there. Over a rug with the same two colors, it sends that pair to sleep.',
        ],
      ],
      tips: [
        'The clock starts when somebody takes an end. Look around first, for as long as you like.',
        'Changed your mind? Hold {a} at a tied end to lift it again.',
        'Every post a ribbon touches lights its lantern.',
      ],
      regulars: 'The same ribbons and the same rugs, every time.',
      dropins: 'New ribbons and new rugs.',
    },
    opening: 'The night is yours. Have a look around first.',
    last: 'Tie up the loose ends.',
    closing: 'Good night, everybody',
    finale: { p: [0, 19, 8], l: [0, 0, 0], f: 34 },
  },
};
export const ORDER = [
  'springs',
  'lagoon',
  'snowday',
  'beach',
  'square',
  'nap',
  'rooftop',
  'ribbon',
  'snow',
  'neon',
  'maple',
  'hotel',
];
/** The gardens with a spa in them; the others are days off. */
export const SPAS = ORDER.filter(id => !LEVELS[id].game);
export const has = t => LEVEL.tricks.includes(t);
// LEVEL is the garden everyone is standing in. setLevel swaps its contents in place, then lets other modules rebuild what they derived from it.
export const LEVEL = {},
  hooks = [];
export function setLevel(id) {
  for (const k in LEVEL) delete LEVEL[k];
  Object.assign(LEVEL, LEVELS[id], { id });
  LEVEL.frontX ??= LEVEL.photo.arch.x; // where the staff line up to be looked at
  for (const f of hooks) f();
}
export const onLevel = f => {
  hooks.push(f);
  f();
};
setLevel('springs');
/** How high the floor is here, before any bridge: 0 nearly everywhere. floors: storeys and stairs of a house. slope: a beach going down to the sea. */
export function floorAt(x, z) {
  const q = LEVEL.slope;
  if (q) return z <= q.z0 ? 0 : -q.k * (z - q.z0) * Math.min(1, (z - q.z0) / 1.2);
  if (LEVEL.floors)
    for (const f of LEVEL.floors)
      if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1) {
        const t = f.along === 'x' ? (x - f.x0) / (f.x1 - f.x0) : (z - f.z0) / (f.z1 - f.z0);
        return f.y0 + (f.y1 - f.y0) * t;
      }
  return 0;
}
// Shared colour identity: every scent/flower has a colour AND a distinct shape (colour-blind safe)
export const SCENT = {
  lavender: { color: '#a678f0', deep: '#7a4fd0', name: 'Lavender' },
  mint: { color: '#5fe0a8', deep: '#1fae7a', name: 'Mint' },
  yuzu: { color: '#ffd23f', deep: '#f0a812', name: 'Yuzu' },
};
export const FLOWER = {
  peony: { color: '#ff7fb0', deep: '#e0407f', name: 'Peony' },
  daisy: { color: '#ffffff', deep: '#ffd85e', name: 'Daisy' },
  poppy: { color: '#ff6a3d', deep: '#d83a1c', name: 'Poppy' },
};
export const APRON = { host: '#ff7a6b', herbalist: '#5fbf7a', fluffer: '#5aa9f0', runner: '#ffc845' };
