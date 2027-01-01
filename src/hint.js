// "What next?": looks at the garden the way the helper does and points at one sensible job, in plain words.
import { gameHere } from './games/index.js';
import { LEVEL as L, SCENT, FLOWER, has } from './level.js';
import { createBot } from './bot.js';
import { planHere } from './plans/index.js';
import { slower, slowest, whyWait } from './sim/friends.js';
import { followersOf, guestById, needOf, poolAccepts, SPECIES } from './sim.js';
const HOLD = 7,
  IDLE = 5; // seconds a hint stays after the button; seconds without progress before one is offered
const near = (S, j, f = () => true) =>
  S.guests.filter(f).reduce((a, g) => {
    const d = Math.hypot(g.x - j.fx, g.z - j.fz);
    return d < 0.6 && (!a || d < a[0]) ? [d, g] : a;
  }, null)?.[1];
const list = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]),
  thing = it =>
    it.kind === 'fizz'
      ? SCENT[it.type].name.toLowerCase() + ' fizz'
      : it.kind === 'crown'
        ? FLOWER[it.type].name.toLowerCase() + ' crown'
        : it.kind === 'towel'
          ? it.type + ' towel'
          : it.kind === 'log'
            ? 'log'
            : it.kind === 'pot'
              ? 'empty kettle'
              : (SCENT[it.type] || FLOWER[it.type]).name.toLowerCase();
export function say(S, i, j) {
  if (!j) return 'Nothing urgent. Have a breather!';
  const own = planHere().say?.(S, i, j);
  if (own) return own;
  const p = S.players[i],
    fl = followersOf(S, i),
    a = j.acts?.[0],
    g = near(S, j),
    n = g?.name || 'a guest',
    at = q => Math.hypot(q.x - j.fx, q.z - j.fz) < 0.1,
    names = f => list(fl.filter(f).map(q => q.name));
  switch (a) {
    case 'invite':
      return !g?.soaked
        ? slowest(S, g)
          ? `Start with ${n}, the slowest of the scarf trio`
          : `Invite ${n} in`
        : needOf(g) === 'photo'
          ? `Lead ${n} to the flower arch`
          : `Lead ${n} to a ${has('dryer') ? 'dryer' : 'mat'}`;
    case 'pool': {
      const k = L.pools.findIndex(at),
        ready = S.pools[k].seats
          .map(id => guestById(S, id))
          .filter(q => q?.state === 'ready')
          .map(q => q.name);
      return fl.length && needOf(fl[0]) === 'soak' && !ready.length
        ? `Bring ${names(q => needOf(q) === 'soak' && poolAccepts(S, k, q)) || names(q => needOf(q) === 'soak')} to this pool`
        : ready.length
          ? `${list(ready)} ${ready.length > 1 ? 'are' : 'is'} ready to get out`
          : 'Bring your guest to this pool';
    }
    case 'mat':
    case 'matSwap': {
      const q = fl.find(q => needOf(q) === 'dry');
      if (!q && fl.some(q => q.soaked))
        return `${names(q => q.soaked)} can rest on a ${has('dryer') ? 'dryer' : 'mat'}`;
      return `Bring ${q?.name || 'your guest'} to a ${has('dryer') ? 'dryer' : 'mat to dry'}`;
    }
    case 'wake':
      return `${n} nodded off. Hold A to wake them`;
    case 'brush':
      return `Brush ${n} smooth again`;
    case 'mop':
      return 'Mop up the spill';
    case 'takeLog':
      return 'Fetch a log for the cool pool';
    case 'stoke':
      return 'Put the log on this pool’s fire';
    case 'freshen':
      return 'Dip the droopy crown in a pool';
    case 'takeBelt':
      return 'Pick this up from the belt';
    case 'putBelt':
      return 'Send this across on the belt';
    case 'spot':
      return `Bring ${names(q => needOf(q) === 'photo') || 'your guest'} under the arch`;
    case 'shutter':
      return 'Take the photo';
    case 'takeHerb': {
      const t = L.herbs.find(at).type,
        w = S.guests.find(q => q.scent === t && !q.soaked);
      return `Pick ${SCENT[t].name.toLowerCase()}${w ? ` for ${w.name}’s bath` : ''}`;
    }
    case 'takeFlower': {
      const t = L.flowers.find(at).type,
        w = S.guests.find(q => q.wantCrown === t && !q.crown);
      return `Pick a ${FLOWER[t].name.toLowerCase()}${w ? ` for ${w.name}’s crown` : ''}`;
    }
    case 'putPot':
      return 'Put the kettle back on its stove';
    case 'tip':
      return 'Nobody wants this one. Water the herbs with it';
    case 'putMortar':
      return has('kettle') ? `Drop the ${thing(p.item)} in a kettle` : `Press the ${thing(p.item)} in a mortar`;
    case 'putBench':
      return `Weave the ${thing(p.item)} at a bench`;
    case 'work':
      return L.mortars.some(at) ? 'Finish pressing this' : 'Finish weaving this';
    case 'takeMortar':
      return has('kettle') ? 'Lift the kettle off' : 'Pick up the finished fizz';
    case 'takeBench':
      return 'Pick up the finished crown';
    case 'pour':
      return `Pour the ${thing(p.item)} in here`;
    case 'crown':
      return `Crown ${n}`;
    case 'takePeg': {
      const w = S.mats.map(id => guestById(S, id)).find(q => q && q.wet > 0 && !SPECIES[q.species].selfDry);
      return `Get a dry towel${w ? ` for ${w.name}` : ''}`;
    }
    case 'putPeg':
      return `Hang the ${(p.item || p.spare)?.type || 'damp'} towel up`;
    case 'towel':
      return `Towel ${n} dry`;
    case 'pet':
      return g?.shy ? `${n} is shy. Pet them hello` : `Pet ${n} to win back a heart`;
    case 'takeTable': {
      const t = S.tables[L.tables.findIndex(at)];
      return t ? `Pick up the ${thing(t)}` : 'Pick this up';
    }
    case 'takeFloor':
      return 'Pick this up';
    case 'putTable':
      return `Put the ${thing(p.item)} on a table`;
    case 'paw':
      return 'Raise a paw here. The other one comes and claps';
    case 'DROP':
      return `Put the ${thing(p.item)} down`;
  }
  return 'Keep that towel handy. Someone will need it soon';
}
/** The slow one of a trio first, as the plan page says: another idea in place of a quicker friend, if there is one. */
function slowFirst(S, job, all) {
  const slowOf = j => j.acts?.[0] === 'invite' && slower(S, near(S, j) || {}),
    slow = job && slowOf(job);
  if (!slow) return job;
  const other = all.find(([, j]) => j.acts?.[0] === 'invite' && near(S, j) === slow) || all.find(([, j]) => !slowOf(j));
  return other?.[1] || (slow.state === 'arrive' ? null : job); // a moment later the slow one has sat down
}
export function createHints() {
  // made for the garden they are asked in: a bot keeps the plan it was made with
  let bots = [],
    here = null;
  const fresh = () => ({ sig: '', idle: 0, left: 0, wait: 0, job: null, tip: null });
  let st = [fresh(), fresh()];
  const same = (a, b) => a && b && a.fx === b.fx && a.fz === b.fz && a.btn === b.btn;
  const sig = (S, p) =>
    (p.item ? p.item.kind + p.item.type : '') +
    followersOf(S, p.i).length +
    (p.work?.kind || '') +
    Object.values(p.stats).join();
  // on a day off the game itself knows what comes next: {text, x, z} or nothing
  const onDayOff = (S, dt, people, auto) =>
    st.map((s, i) => {
      if (!people[i]) return null;
      const g = S.score + '|' + (S.steps || 0) + '|' + (S.players[i].busy ? 1 : 0);
      s.left = Math.max(0, s.left - dt);
      s.idle = g === s.sig && !S.players[i].busy ? s.idle + dt : 0;
      s.sig = g;
      if (!(s.left > 0 || (auto && s.idle > IDLE)) || S.players[i].work) return (s.tip = null);
      if ((s.wait -= dt) <= 0 || !s.tip) {
        s.wait = 0.35;
        const q = gameHere().hint(S, i);
        s.tip = q && { text: q.text, mark: q.x === undefined ? null : { x: q.x, z: q.z, p: i, act: q.act || 'floor' } };
      }
      return s.tip;
    });
  return {
    reset() {
      st = [fresh(), fresh()];
    },
    ask(i) {
      st[i].left = HOLD;
      st[i].wait = 0;
    },
    // people: which players are people; auto: offer a hint when someone has made no progress for a while
    update(S, dt, people, auto) {
      if (S.kind) return onDayOff(S, dt, people, auto);
      if (here !== planHere()) {
        here = planHere();
        bots = [0, 1].map(i => createBot(i, { as: 'hint' }));
      }
      return st.map((s, i) => {
        if (!people[i]) return null;
        const p = S.players[i],
          g = sig(S, p);
        s.left = Math.max(0, s.left - dt);
        if (g !== s.sig || p.work) {
          s.sig = g;
          s.idle = 0;
          s.wait = 0;
        } else s.idle += dt;
        if (!(s.left > 0 || (auto && s.idle > IDLE)) || p.work || p.dip) {
          s.job = s.tip = null;
          return null;
        }
        if ((s.wait -= dt) <= 0) {
          s.wait = 0.35;
          const o = st[1 - i],
            jobs = bots[i].jobs(S),
            all = jobs.filter(([, j]) => !(o.tip && same(o.job, j) && j.acts?.[0] !== 'towel'));
          const keep = all.find(([, j]) => same(j, s.job) && j.acts?.[0] === s.job.acts?.[0]);
          // stay with one idea rather than flicker between two
          s.job = slowFirst(S, keep && keep[0] > all[0][0] - 18 ? keep[1] : all[0]?.[1] || null, all);
          const j = s.job,
            later = jobs.held; // the plan says to leave this one for now: say what everybody is waiting for
          s.tip = {
            text:
              (!j && later && ((later[1].acts?.[0] === 'shutter' && whyWait(S)) || planHere().why?.(S, p, later[1]))) ||
              say(S, i, j),
            mark:
              j?.acts && j.acts[0] !== 'DROP'
                ? {
                    x: j.fx,
                    z: j.fz,
                    p: i,
                    act:
                      { spot: 'spot', mat: 'mat', matSwap: 'mat', pool: 'pool', pour: 'pour', takeFloor: 'takeFloor' }[
                        j.acts[0]
                      ] || 'high',
                    guest: ['invite', 'crown', 'towel', 'pet', 'brush'].includes(j.acts[0]),
                  }
                : null,
          };
        }
        return s.job || s.left > 0 ? s.tip : null; // only say 'nothing to do' to somebody who asked
      });
    },
  };
}
