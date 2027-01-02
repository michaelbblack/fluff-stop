// What two pairs of paws can do: fetch, tuck in, help, take over, cuddle awake. And the words beside them that say so.
import { DT, ev, highPaw } from '../common.js';
import { gave } from '../../sim/events.js';
import { knack, rate } from '../../sim/gifts.js';
import { SHAPES, cellAt, fits, fitsSomewhere } from './grid.js';
import { ghostFor, ghostOn, spokenFor, steadyAim } from './ghost.js';
import { guest, seat, sendHome } from './guests.js';
import { feel, layDown, lift, undo } from './pile.js';

export const PAWS = {
  tuck: 0.6,
  heavy: 3, // a capybara, alone
  cuddle: 1.5,
  settle: 0.25, // A held all along: the ghost must lie still for this long
};
const reachOf = p => (['ranger', 'sunny'].includes(p.trait) ? 3 : 1.75),
  roomFor = p => (p.trait === 'crumpet' ? 2 : 1),
  own = (S, p) => guest(S, p.lead[0]),
  long = g => SHAPES[g.species].w !== SHAPES[g.species].h;

function take(S, p, g) {
  g.at = 'led';
  g.leader = p.i;
  g.t = 0;
  p.lead.push(g.id);
  p.lock = 0.3;
  p.took = { x: p.x, z: p.z, t: 0 };
  p.lineT = 9;
  p.kept = null;
  if (p.lead.length === 1) {
    p.turn = 0;
    p.turnAt = null;
    p.ghost = null;
  }
  S.steps++;
}
/** A at a cushion: take whoever sits there, put yours down on an empty one, or let the two change places. */
function atCushion(S, p, P) {
  const g = guest(S, P.id),
    mine = own(S, p);
  if (g && p.lead.length < roomFor(p)) {
    P.id = null;
    P.held = g.id;
    take(S, p, g);
    if (p.lead.length > 1) gave(S, p, g);
    ev(S, 'pick', g, { p: p.i, g: g.id, species: g.species });
    return;
  }
  const home = S.porch.find(q => q.held === mine.id);
  p.lead.shift();
  p.free = false;
  if (home) home.held = null;
  if (g) {
    // their old cushion is now kept for the one who comes along
    if (home) home.held = g.id;
    seat(S, mine, P);
    take(S, p, g);
    p.lead.unshift(p.lead.pop());
    p.ghost = null;
    ev(S, 'swap', g, { p: p.i, g: g.id, other: mine.id, species: g.species });
  } else {
    if (P.held && home && P !== home) home.held = P.held; // it was being kept for the other one's guest: that one gets yours
    seat(S, mine, P);
    p.lock = 0.3;
    p.lineT = 9;
    ev(S, 'putBack', P, { p: p.i, g: mine.id });
  }
}
const helping = (S, p, w) => {
  const o = S.players[1 - p.i];
  return (o.aHeld || o.work?.help) && Math.hypot(o.x - w.x, o.z - w.z) < 3;
};
function stop(p) {
  p.work = null;
  p.workP = 0;
}
function stepWork(S, p, b) {
  const w = p.work,
    stick = b.m > 0.45;
  // the other one was quicker with this sleeper: nobody left to cuddle awake
  if (w.kind === 'cuddle' && (guest(S, w.g)?.at !== 'asleep' || guest(S, w.g).paid)) return stop(p);
  if (b.m < 0.3) w.free = true;
  // a firm push of the stick means: not here after all
  w.push = w.free && b.m > 0.75 ? (w.push || 0) + DT : 0;
  const btn = w.kind === 'cuddle' ? b.held.x : b.held.a,
    quit = w.help
      ? !S.players[1 - p.i].work || S.players[1 - p.i].work.g !== w.g || (S.tapWork ? stick && w.free : !btn)
      : S.tapWork
        ? stick && w.free
        : !btn;
  if (quit || b.hit.b || w.push > 0.15) {
    if (!w.help) ev(S, 'pause', w, { p: p.i, kind: w.kind, early: !S.tapWork && !b.hit.b && !w.push && w.t < 0.4 });
    // let go too soon: what was done is not lost at once, so that tapping gets there too
    if (w.kind === 'tuck' && !w.help && !btn && p.workP > 0) p.kept = { g: w.g, p: p.workP, secs: w.secs };
    stop(p);
    return;
  }
  w.t += DT;
  p.strain = b.m > 0.5 ? Math.min(1, p.strain + DT) : 0;
  if (w.help) {
    p.workP = S.players[1 - p.i].workP;
    return;
  }
  const g = guest(S, w.g);
  let secs = PAWS.cuddle / knack(p, 'pet'),
    usual = secs;
  if (w.kind === 'tuck') {
    const big = g.species === 'capybara';
    w.pair ||= big && helping(S, p, w);
    usual = big && !helping(S, p, w) ? PAWS.heavy : PAWS.tuck;
    secs = (p.trait === 'marmalade' ? PAWS.tuck : usual) / rate(p, p.trait === 'patches' ? 'weave' : 'mop'); // any job for paws: the hands-on pace
  }
  w.secs = secs;
  p.workP = Math.min(1, p.workP + DT / secs);
  if (p.workP < 1) return;
  stop(p);
  p.lineT = 9;
  if (w.kind === 'tuck') {
    p.lead.shift();
    layDown(S, g, w.spot, p);
    p.ghost = p.kept = null;
    p.turn = 0;
    p.turnAt = null;
    p.tucks++;
    p.lock = 0.4;
    S.tucks++;
    S.steps++;
    S.sinceTuck = 0;
    if (['bee', 'patches'].includes(p.trait) || (p.trait === 'marmalade' && usual > PAWS.tuck))
      gave(S, p, w, { sec: usual - secs });
    ev(S, 'tucked', g, { p: p.i, g: g.id, species: g.species, hearts: g.hearts, pair: !!w.pair });
  } else {
    lift(S, g);
    feel(S);
    take(S, p, g);
    ev(S, 'cuddled', g, { p: p.i, g: g.id, species: g.species });
  }
}
function begin(p, w) {
  p.work = { t: 0, free: false, ...w };
  p.workP = !w.help && w.kind === 'tuck' && p.kept?.g === w.g ? p.kept.p : 0;
  p.kept = null;
  p.vx = p.vz = 0;
  p.heading = Math.atan2(w.x - p.x, w.z - p.z);
}
/** The cushion A is for. With a guest along, only when they turn towards it, and never straight after fetching. */
function cushionFor(S, p) {
  let best = null,
    bd = reachOf(p);
  const full = p.lead.length >= roomFor(p);
  if (full && p.took) return null;
  for (const P of S.porch) {
    const g = guest(S, P.id),
      dx = P.x - p.x,
      dz = P.z - p.z,
      d = Math.hypot(dx, dz);
    if (g ? g.at !== 'porch' && Math.abs(g.x - P.x) > 0.6 : !P.held) continue;
    const front = d < 0.3 ? 1 : (Math.sin(p.heading) * dx + Math.cos(p.heading) * dz) / d;
    if (p.lead.length) {
      if (d > 1.75 || front < 0.3) continue;
      // with a spot in reach they surely mean the spot, unless they stop and face the cushion squarely. Sitting down again: the same
      if ((p.ghost?.ok || !g) && (front < 0.8 || p.still < 0.2)) continue;
    } else if (!g) continue;
    const v = d - front * 0.45 - (p.pick === P ? 0.15 : 0);
    if (d < reachOf(p) && v < bd) {
      bd = v;
      best = P;
    }
  }
  return best;
}
function sleeperAt(S, p) {
  const x = p.x + Math.sin(p.heading) * 0.7,
    z = p.z + Math.cos(p.heading) * 0.7;
  for (const [a, c] of [
    [x, z],
    [p.x, p.z],
  ]) {
    const k = cellAt(a, c),
      g = k >= 0 && guest(S, S.cells[k]);
    if (g && !g.paid && !S.players.some(q => q.work?.g === g.id)) return g;
  }
  return null;
}
/** The words beside a player. One that has just come up stays readable for a moment, unless A now does something else. */
function say(p, lines) {
  const key = l => l.say || l.b + l.label,
    same = lines.length === p.lines.length && lines.every((l, k) => key(l) === key(p.lines[k]));
  p.lineT += DT;
  if (same) return;
  if (p.lineT < 0.4 && p.lines.length && !lines.some(l => l.b)) return;
  p.lines = lines;
  p.lineT = 0;
}
/** Keeps the timers that decide what a held or early button means. */
function clocks(p, b) {
  p.aHeld = b.held.a;
  p.sinceA = b.hit.a ? 0 : p.sinceA + DT;
  if (!b.held.a || b.hit.a) p.free = true; // free: A may act without being pressed afresh
  if (p.lock > 0) p.lock -= DT;
  if (p.taken > 0) p.taken -= DT;
  if (p.kept && (p.kept.p -= DT / (4 * p.kept.secs)) <= 0) p.kept = null;
  if (p.last && (p.last.t -= DT) <= 0) p.last = null;
  if (p.took && ((p.took.t += DT) > 2 || Math.hypot(p.x - p.took.x, p.z - p.took.z) > 1.5)) p.took = null;
  p.still = p.speed < 0.5 ? p.still + DT : 0;
}
/** Where the guest would lie now. Notices when the other one has just claimed the very same squares. */
function look(S, p, g) {
  const was = p.ghost;
  p.ghost = g ? ghostFor(S, p, g) : null;
  const G = p.ghost,
    same =
      G?.ok && was?.ok && was.g === G.g && was.spot.c === G.spot.c && was.spot.r === G.spot.r && was.turn === G.turn;
  p.steady = same ? p.steady + DT : 0;
  if (g && was?.ok && was.g === g.id && !same && !fits(S.cells, was.spot, spokenFor(S, p))) {
    p.taken = 0.5;
    p.free = false;
    p.sinceA = 9;
    ev(S, 'taken', was, { p: p.i });
  }
}
/** Empty paws and nobody waiting in reach: help, take over, say good night or cuddle somebody awake. */
function emptyPaws(S, p, b, lines, press) {
  const o = S.players[1 - p.i],
    w = o.work,
    theirs = own(S, o),
    dx = o.x - p.x,
    dz = o.z - p.z,
    d = Math.hypot(dx, dz);
  if (w?.kind === 'tuck' && !w.help && guest(S, w.g).species === 'capybara' && Math.hypot(w.x - p.x, w.z - p.z) < 3) {
    lines.push({ b: 'a', label: 'Help tuck in', hold: true });
    if (b.held.a) begin(p, { kind: 'tuck', icon: 'zzz', x: w.x, z: w.z, y: 2.3, g: w.g, help: true });
  } else if (S.stay && !S.free && !S.lesson) {
    lines.push({ b: 'a', label: 'Good night', hold: true });
    p.busy = b.held.a;
  } else if (
    theirs &&
    !w &&
    !o.took &&
    d < 1.6 &&
    p.still > 0.15 &&
    Math.sin(p.heading) * dx + Math.cos(p.heading) * dz > 0.5 * d
  ) {
    lines.push({ b: 'a', label: `Take ${theirs.name}` });
    if (press) {
      o.lead.shift();
      o.ghost = null;
      o.lineT = 9;
      o.free = false;
      o.lock = 0.3;
      take(S, p, theirs);
      p.free = false;
      ev(S, 'handOver', theirs, { p: p.i, from: o.i, g: theirs.id });
    }
  } else {
    const s = p.still > 0.3 || b.held.x ? sleeperAt(S, p) : null;
    if (!s) return;
    p.calm = s.id;
    // X always works, but is only offered when it is what they need: nobody waiting fits
    if ((S.noneT > 1 && s.hearts < 2) || b.held.x)
      lines.push({ b: 'x', label: `Cuddle ${s.name} awake`, hold: true, small: true });
    if (b.hit.x) begin(p, { kind: 'cuddle', btn: 'x', icon: 'heart', x: s.x, z: s.z, y: 2.3, g: s.id });
  }
}
export function stepPaws(S, p, b) {
  const g = own(S, p),
    was = p.pick;
  p.pick = p.calm = null;
  p.busy = false;
  clocks(p, b);
  if (p.work) {
    p.lines = [];
    p.lineT = 9;
    // what the place promises follows what the other one does meanwhile
    if (p.work.spot && p.ghost?.rev !== S.rev) p.ghost = ghostOn(S, g, p.work.spot);
    stepWork(S, p, b);
    return;
  }
  p.strain = 0;
  if (p.last && !g && b.hit.x) {
    const again = undo(S, p);
    if (again) {
      take(S, p, again);
      p.took = null;
      ev(S, 'undo', again, { p: p.i, g: again.id, species: again.species });
      return;
    }
  }
  steadyAim(p);
  look(S, p, g);
  p.pick = was;
  const P = (p.pick = cushionFor(S, p)),
    lines = [],
    // pressing a touch too early still counts: the button is remembered for a moment
    press = b.held.a && p.sinceA < 0.2 && !(p.lock > 0),
    heldOn = b.held.a && p.free && !(p.lock > 0) && p.speed < 0.9;
  p.pickT = P && P === was ? p.pickT + DT : 0;
  // Y turns the shape. With empty paws it is a paw for the other one, just for fun
  const turns = p.ghost && long(g);
  if (b.hit.y) {
    if (turns) {
      const G = p.ghost;
      p.turn = 1 - G.turn;
      p.turnAt = { x: p.x, z: p.z };
      p.ghost = ghostFor(S, p, g, true);
      p.steady = 0;
      ev(S, 'turn', G, { p: p.i, ok: p.ghost?.turn !== G.turn });
    } else if (!g) highPaw(S, p);
  }
  const G = p.ghost;
  if (P) {
    const who = guest(S, P.id),
      more = who && p.lead.length < roomFor(p);
    lines.push(
      who
        ? { b: 'a', label: `${more ? 'Fetch' : 'Swap for'} ${who.name}` }
        : { b: 'a', label: 'Sit back down', small: true },
    );
    // one hold may fetch and later tuck in, but never fetch and put back
    if (press || (heldOn && more && !g && p.pickT > PAWS.settle)) {
      p.sinceA = 9;
      atCushion(S, p, P);
    } else if (who && !more && !S.porch.some(q => q.held === g.id)) {
      // cuddled awake, and the cushion has long been taken: they may also go home
      lines.push({ b: 'x', label: `Send ${g.name} home`, small: true });
      if (b.hit.x) {
        p.lead.shift();
        sendHome(g);
        p.ghost = null;
        p.lineT = 9;
        ev(S, 'home', g, { p: p.i, g: g.id });
      }
    }
  } else if (p.taken > 0) lines.push({ say: 'Taken! Pick another' });
  else if (G?.ok) {
    // after a few times the button alone will do, and more of the quilt shows
    const known = p.tucks > 5 && !S.lesson;
    lines.push({ b: 'a', label: known ? '' : 'Tuck in', hold: true });
    if (turns) lines.push({ b: 'y', label: 'Turn' });
    if (press || (heldOn && p.steady > PAWS.settle)) {
      p.sinceA = 9;
      begin(p, { kind: 'tuck', icon: 'zzz', x: G.x, z: G.z, y: 2.3, g: g.id, spot: G.spot });
    }
  } else if (g && S.stay && !S.free) {
    lines.push({ b: 'a', label: 'Good night', hold: true });
    p.busy = b.held.a;
  } else if (G) {
    // no need to say so while they are only passing by
    if (p.still > 0.15 || b.held.a)
      lines.push({
        aside: true,
        say: fitsSomewhere(S.cells, g.species) ? 'Too big for here' : 'No room yet. Swap at a cushion',
      });
    if (b.hit.a) ev(S, 'nope', p, { p: p.i });
  } else if (g)
    lines.push({
      aside: true,
      say: fitsSomewhere(S.cells, g.species) ? 'Onto the quilt' : 'No room yet. Swap at a cushion',
    });
  else emptyPaws(S, p, b, lines, press);
  if (p.work) p.lines = [];
  else say(p, lines);
  // the words stand on the far side of the player from the place they are choosing
  const dx = p.ghost ? p.ghost.x - p.x : 0;
  p.side = !p.ghost ? 0 : Math.abs(dx) > 0.35 ? -Math.sign(dx) : p.side;
}
