// Does each garden really want its own plan? node tools/plans.mjs <garden|all> [quick] [days] [seed]
// Plays the real rules with pairs of bots: ordinary play (a photo at once, or waiting for three), the garden's own plan, every other
// garden's plan, a half-hearted try at the right one, and one person with the default helper. Slow, normal and quick.
// Without 'quick' it takes 33 days, three with the regulars and thirty with drop-ins: fewer say little, because days differ a lot.
// With 'friends' the guests who come in threes are about (src/sim/friends.js); friends=<json> tries other settings for them.
// The mark: the garden's plan beats the better ordinary habit by 25%, and no borrowed plan comes within 15% of it.
import { createBot, HELPER } from '../src/bot.js';
import { LEVEL as L, SPAS, setLevel } from '../src/level.js';
import { OUTINGS } from '../src/sim/friends.js';
import { PLANS, planOf } from '../src/plans/index.js';
import { createSim, dropIns, regulars, step } from '../src/sim.js';

const AHEAD = 1.25,
  BEHIND = 0.85;
export const TEAMS = [
  [
    ['host', 'fluffer'],
    ['koda', 'bee'],
  ],
  [
    ['runner', 'herbalist'],
    ['crumpet', 'patches'],
  ],
  [
    ['fluffer', 'host'],
    ['cocoa', 'marmalade'],
  ],
];
export const SPEED = {
  slow: { think: 1.2, walk: 0.84 },
  normal: { think: 0.5, walk: 1 },
  quick: { think: 0.1, walk: 1.2 },
};
export const players = Object.fromEntries(
  await Promise.all(Object.keys(PLANS).map(async k => [k, (await import(`./players/${k}.mjs`)).default])),
);
export const W = { dist: 2.2, dash: 1 };
/** habit(i) gives the plan option of createBot: null for the garden's own rule, or a rule of one's own. */
function bot(i, speed, habit, mates = true) {
  return createBot(i, { ...SPEED[speed], w: W, plan: habit ? habit(i) : null, mates });
}
/** Whatever a garden adds for anybody at all (flowers for the arch, a belt within reach) still gets done, in spare moments. */
export const also = habit => i => {
  const mine = habit(i),
    here = players[L.plan].ordinary?.(i);
  return {
    trio: 3,
    ...here,
    ...mine,
    jobs(...a) {
      here?.jobs?.(...a);
      mine.jobs?.(...a);
    },
  };
};
function play(k, make, seed) {
  const [roles, traits] = TEAMS[k % 3],
    // the first three days have the guests a player meets, the rest are drop-ins
    S = createSim({ roles, traits, book: k < 3 ? regulars() : dropIns(seed + k * 13) }),
    bots = [0, 1].map(make);
  while (!S.over) {
    step(S, [bots[0](S), bots[1](S)]);
    S.events.length = 0;
  }
  return S;
}
export function measure(days, seed, make) {
  let score = 0,
    guests = 0,
    photos = 0;
  const each = [];
  for (let k = 0; k < days; k++) {
    const S = play(k, make, seed);
    each.push(S.score);
    score += S.score / days;
    guests += S.served.length / days;
    photos += S.photos.length / days;
  }
  return { score, guests, photos, each };
}
export const HABITS = {
  'photo at once': also(() => ({ trio: 1 })),
  'wait for three': also(() => ({ trio: 3 })),
};
export function compare(
  garden,
  { days = 33, seed = 4000, speeds = Object.keys(SPEED), log = () => {}, friends = null } = {},
) {
  setLevel(garden);
  if (friends) L.friends = { ...OUTINGS[garden], ...friends };
  const name = L.plan,
    home = players[name].home || null,
    out = {};
  const row = (speed, who, r) => {
    (out[speed] ||= {})[who] = r.score;
    log(
      `${speed.padEnd(6)} ${who.padEnd(16)} ${String(Math.round(r.score)).padStart(5)}  guests ${r.guests.toFixed(1).padStart(4)}  photos ${r.photos.toFixed(1).padStart(4)}  ${r.each.join(' ')}`,
    );
  };
  const pair = (speed, who, habit) =>
    row(
      speed,
      who,
      measure(days, seed, i => bot(i, speed, habit)),
    );
  for (const speed of speeds) {
    for (const [who, habit] of Object.entries(HABITS)) {
      pair(speed, who, habit);
      if (!L.friends) continue;
      // friends about: ordinary play may have them in mind or not, and the better of the two counts
      const r = measure(days, seed, i => bot(i, speed, habit, false));
      if (r.score > out[speed][who]) row(speed, who, r);
    }
    pair(speed, 'this plan', home);
    pair(speed, 'half-hearted', also(players[name].half));
    for (const k of Object.keys(PLANS)) if (k !== name) pair(speed, k, also(players[k].plan));
  }
  row(
    'normal',
    'with a helper',
    measure(days, seed, i => (i ? createBot(1, HELPER.easy) : bot(0, 'normal', home))),
  );
  return out;
}
/** What is wrong, as sentences. Empty when the garden passes. */
export function judge(out) {
  const bad = [],
    pc = v => `${Math.round(v * 100)}%`;
  for (const [speed, r] of Object.entries(out)) {
    const own = r['this plan'],
      plain = Math.max(r['photo at once'], r['wait for three']);
    if (own < plain * AHEAD) bad.push(`${speed}: the plan is only ${pc(own / plain - 1)} better than ordinary play`);
    for (const k of Object.keys(PLANS))
      if (r[k] > own * BEHIND) bad.push(`${speed}: the ${k} plan reaches ${pc(r[k] / own)} of this one`);
  }
  return bad;
}
/** How the star goals sit: 3 stars near a slow pair with the plan and above a quick one without; 4 near a normal pair with it. */
export function goals(out) {
  const f = (speed, who) => out[speed]?.[who];
  if (!out.slow || !out.quick) return [];
  return [
    ['1 star  ', L.stars[0], 'slow, photo at once', f('slow', 'photo at once')],
    ['3 stars ', L.stars[2], 'slow with the plan', f('slow', 'this plan')],
    ['        ', L.stars[2], 'quick without it', Math.max(f('quick', 'photo at once'), f('quick', 'wait for three'))],
    ['        ', L.stars[2], 'one person and the helper', f('normal', 'with a helper')],
    ['4 stars ', L.stars[3], 'normal with the plan', f('normal', 'this plan')],
    ['lantern ', L.lantern, 'quick with the plan', f('quick', 'this plan')],
  ];
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2),
    quick = args.includes('quick'),
    pals = args.find(a => a.startsWith('friends')),
    [which = 'all', days, seed] = args.filter(a => a !== 'quick' && a !== pals);
  let failed = false;
  for (const g of which === 'all' ? SPAS : [which]) {
    console.log(`${g}: ${planOf(g).hook}`);
    const out = compare(g, {
        days: +days || (quick ? 3 : 33),
        seed: +seed || 4000,
        speeds: quick ? ['normal'] : undefined,
        log: console.log,
        friends: pals && JSON.parse(pals.split('=')[1] || '{}'),
      }),
      bad = judge(out);
    for (const [a, goal, who, v] of goals(out)) console.log(`${a} ${goal}  ${who} ${Math.round(v)}`);
    for (const b of bad) console.log('FAIL', b);
    if (!bad.length) console.log('ok   the plan is worth having, and only here');
    failed ||= bad.length > 0;
  }
  process.exit(failed ? 1 : 0);
}
