// A new day.
import { LEVEL as L } from '../level.js';
import { choiceOf, guestBook, planHere } from '../plans/index.js';
import { markCrowd, still } from './paths.js';
import { friendsHere } from './friends.js';
import { RULES, regulars } from './rules.js';
/* ---------- state ---------- */
// pot: which kettle stands on this stove. gone: somebody has carried it off
export const empty = () => ({ item: null, p: 0, done: false, late: 0, foam: 0, k: 1, pot: null, gone: false }),
  filled = (type, k = 1, pot = null) => ({ ...empty(), item: type, k, pot });
export function createSim({
  roles = ['host', 'herbalist'],
  traits = [],
  book = regulars(),
  dayLength = L.dayLength,
  choice = null,
} = {}) {
  still.length = 0;
  markCrowd(); // whoever sat about at the end of the last day is not in anybody's way on this one
  const S = {
    time: 0,
    t01: 0,
    tick: 0,
    dayLength,
    over: false,
    score: 0,
    book: guestBook(book),
    next: 0,
    friends: friendsHere() ? {} : null, // the groups that have come so far: { n, t, split, done }
    shifted: 0, // guests who went ahead of a group on the list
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
      spare: null, // Kiko: a second towel, on his back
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
      raise: 0,
      power: 0,
      gold: 0, // seconds left of a golden high paw
      aim: null,
      buff: 0,
      pet: 0,
      trail: [],
      prev: 0,
      cheer: 0,
      xLock: 0,
      workFree: false,
      strain: 0,
      leap: null,
      ytarget: null,
      lean: 0,
      dip: null,
      knock: null,
      boop: 0,
      hip: 0, // mid hip bump
      rest: 0, // Kiko: until his hips are ready for the next one
      stats: { fizz: 0, crowns: 0, dried: 0, invites: 0, pets: 0, tosses: 0, catches: 0, flits: 0, photos: 0, dist: 0 },
    })),
    guests: [],
    pools: L.pools.map((p, i) => ({
      scent: null,
      last: null,
      mix: 0,
      seats: p.off ? [] : p.seats.map(() => null), // a pool that is not in this garden has no room for anybody
      warm: 1 - i * 0.22,
      wakeP: 0,
    })),
    mortars: L.mortars.map((_, i) => ({ ...empty(), pot: L.tricks.includes('kettle') ? i : null })),
    benches: L.benches.map(empty),
    pegs: L.pegs.map(() => ({ state: 'dry', p: 1 })),
    mats: L.mats.map(() => null),
    tables: L.tables.map(() => null),
    photo: { spots: L.photo.spots.map(() => null), t: null, by: -1 },
    tosses: [],
    floor: [],
    events: [],
    hipaws: 0,
    hipawCd: 0,
    spirit: 0, // fills as guests go home happy; a full one makes the next high paw count
    plain: false, // somebody who filled this paw left short of a heart
    golden: false, // the full paw is a golden one
    golds: 0,
    flit: null, // the golden butterfly, when it is about
    flitIn: RULES.flitFirst,
    flits: 0,
    leftovers: [],
    use: { pool: 0, mat: 0 },
    level: L.id,
    choice: choiceOf(planHere(), choice), // what the pair decided on the plan page
    tapWork: false, // one press starts a job and it carries on by itself, for paws that tire of holding
    piles: (L.piles || []).map(() => 1),
    fly: -1,
    dips: 0,
    belts: (L.belts || []).map(() => []),
    tram: L.tram ? { phase: 'open', t: L.tram.first, n: 0 } : null,
    late: { doze: 0, kettle: 0, dryer: 0, stove: 0, wilt: 0 },
    bumpCd: 0,
    duo: false, // both of you have been in a picture today
  };
  planHere().begin?.(S);
  return S;
}
