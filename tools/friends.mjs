// What friends who came together do to a garden. node tools/friends.mjs <garden|all> [days] [seed] [speeds] [settings as JSON]
// The same pairs of bots as in plans.mjs, four times over: a day without groups, a day with groups played by a pair that has them in
// mind, and the same day played by two equally quick pairs that never think of them: one holds through every question, the other lets
// go whenever the garden asks. Where that last one does as well as the thoughtful pair, the question is doing the thinking.
import { createBot, HELPER } from '../src/bot.js';
import { LEVEL as L, SPAS, setLevel } from '../src/level.js';
import { OUTINGS } from '../src/sim/friends.js';
import { createSim, dropIns, regulars, step } from '../src/sim.js';
import { SPEED, TEAMS, W, HABITS, also, players } from './plans.mjs';
import { PLANS, planHere } from '../src/plans/index.js';
import { askFriends } from '../src/sim/friends.js';
export function day(k, seed, make) {
  const [roles, traits] = TEAMS[k % 3],
    S = createSim({ roles, traits, book: k < 3 ? regulars() : dropIns(seed + k * 13) }),
    bots = [0, 1].map(make);
  while (!S.over) {
    step(S, [bots[0](S), bots[1](S)]);
    S.events.length = 0;
  }
  return S;
}
/** A plan played by somebody who knows nothing about friends, but takes the garden at its word. */
export const obeying = habit => i => {
  const b = habit?.(i) || planHere();
  return {
    trio: b.trio,
    stroll: (...a) => b.stroll?.(...a),
    jobs: (...a) => b.jobs?.(...a),
    job(S, p, k, v, j) {
      const u = b.job ? b.job(S, p, k, v, j) : v,
        act = j.acts?.[0];
      if (u === null || (act !== 'shutter' && act !== 'spot')) return u;
      const dry = S.guests.filter(g => g.state === 'follow' && g.leader === i && g.soaked && g.wet === 0);
      return askFriends(S, { act }, dry) ? null : u;
    },
  };
};
export function run(days, seed, make) {
  const r = { score: 0, guests: 0, come: 0, whole: 0, more: 0 };
  for (let k = 0; k < days; k++) {
    const S = day(k, seed, make),
      q = Object.values(S.friends || {});
    r.score += S.score / days;
    r.guests += S.served.length / days;
    r.come += q.length / days;
    r.whole += q.filter(g => g.done).length / days;
    r.more += S.photos.reduce((a, p) => a + (p.more.friends || 0), 0) / days;
  }
  return r;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const [which = 'all', days = 12, seed = 9100, speeds = 'slow,normal,quick', set = '{}', full = ''] =
      process.argv.slice(2),
    pc = (a, b) => `${Math.round((a / b - 1) * 100)}%`.padStart(5);
  for (const g of which === 'all' ? SPAS : which.split(',')) {
    setLevel(g);
    const was = L.friends,
      on = { ...OUTINGS[g], ...was, ...JSON.parse(set) },
      name = L.plan;
    for (const speed of speeds.split(',')) {
      const pair = (habit, mates) =>
          run(+days, +seed, i => createBot(i, { ...SPEED[speed], w: W, plan: habit ? habit(i) : null, mates })),
        say = (who, r, more = '') =>
          console.log(
            `${g.padEnd(8)} ${speed.padEnd(6)} ${who.padEnd(24)} ${String(Math.round(r.score)).padStart(5)}  guests ${r.guests.toFixed(1)}  groups ${r.whole.toFixed(1)} of ${r.come.toFixed(1)}  +${Math.round(r.more)} ${more}`,
          );
      const home = players[name].home || null,
        go = (habit, mates, groups) => {
          L.friends = groups ? on : null;
          return pair(habit, mates);
        };
      const p0 = go(home, false, false),
        p1 = go(home, false, true),
        p2 = go(home, true, true),
        p3 = go(obeying(home), false, true);
      say('plan, no groups', p0);
      say('plan, groups ignored', p1, `${pc(p1.score, p0.score)} on a day without`);
      say('plan, groups in mind', p2, `${pc(p2.score, p1.score)} on ignoring them`);
      say('plan, only obeying', p3, `${pc(p3.score, p2.score)} on groups in mind`);
      let best = 0;
      for (const [who, h] of Object.entries(HABITS)) {
        const a = go(h, false, false),
          b = go(h, false, true),
          c = go(h, true, true);
        best = Math.max(best, b.score, c.score);
        say(who, a);
        say('  groups ignored', b, `${pc(b.score, a.score)} on a day without`);
        say('  groups in mind', c, `${pc(c.score, b.score)} on ignoring them`);
      }
      console.log(`${g} ${speed} AHEAD ${pc(p2.score, best)}`);
      if (full)
        for (const k of full === 'all' ? Object.keys(PLANS) : full.split(','))
          if (k !== name && PLANS[k]) {
            const r = go(also(players[k].plan), true, true),
              q = go(also(players[k].plan), false, true);
            say(
              k,
              r,
              `${Math.round((r.score / p2.score) * 100)}% of the plan, ${Math.round((q.score / p2.score) * 100)}% ignoring`,
            );
          }
    }
    if (process.argv.includes('helper')) {
      const h = groups => {
        L.friends = groups ? on : null;
        return run(+days, +seed, i => createBot(i, i ? HELPER.easy : { ...SPEED.normal, w: W, plan: null }));
      };
      const a = h(false),
        b = h(true);
      console.log(
        `${g} with a helper ${Math.round(a.score)} without groups, ${Math.round(b.score)} with, groups ${b.whole.toFixed(1)} of ${b.come.toFixed(1)}`,
      );
    }
    L.friends = was;
  }
}
