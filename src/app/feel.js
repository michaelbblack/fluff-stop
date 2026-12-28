// Making work feel like work: every stroke is seen, heard and felt through the controller.
import { SCENT, FLOWER } from '../level.js';
import { planHere } from '../plans/index.js';
import { knack, rate } from '../sim.js';
import { audio, game, inp, ui } from './context.js';
import { TINT, hap, pan } from './effects.js';

// one stroke of each job. rumble: [strong, weak, ms]. gap: seconds between strokes at an ordinary pace
const STROKE = {
  press: { gap: 0.42, rumble: [0.32, 0.12, 70], bits: 'fizz' },
  weave: { gap: 0.42, rumble: [0.02, 0.32, 55], bits: 'petals' },
  towel: { gap: 0.4, rumble: [0.1, 0.34, 90], bits: 'floof' },
  brush: { gap: 0.4, rumble: [0.06, 0.28, 80], bits: 'floof' },
  mop: { gap: 0.42, rumble: [0.14, 0.24, 90], bits: 'bubbles' },
  pet: { gap: 0.5, rumble: [0.03, 0.16, 140], bits: 'hearts' },
  wake: { gap: 0.6, rumble: [0.02, 0.14, 120], bits: 'notes' },
  ask: { gap: 0.5, rumble: [0, 0.12, 60], bits: '', sound: 'pet' }, // a question: next to nothing to feel
  // days off
  pat: { gap: 0.2, rumble: [0.2, 0.2, 50], bits: 'floof', sound: 'towel' },
  tuck: { gap: 0.3, rumble: [0.04, 0.2, 90], bits: 'hearts', sound: 'pet' },
  cuddle: { gap: 0.4, rumble: [0.03, 0.16, 120], bits: 'hearts', sound: 'pet' },
  tie: { gap: 0.18, rumble: [0.05, 0.24, 50], bits: 'petals', sound: 'weave' },
};
// what goes through their heads when a job isn't their strong suit
const GRUMBLE = {
  pj: 'Ooh, a butterfly!',
  kiko: 'Tiny paws…',
  patches: 'Daydreaming…',
  juniper: 'Gently does it…',
  sunny: 'Wiggle, wiggle…',
  ranger: 'Ahem. Good guest.',
  koda: 'Too bouncy!',
  cocoa: 'Drip, drip…',
};
const fresh = () => ({ phase: 0, n: 0, kind: null, thought: -99, strain: -99 }),
  hands = [fresh(), fresh()];

export function resetFeel() {
  hands.forEach((h, i) => (hands[i] = fresh()));
}
/** How far through the current stroke somebody is, for their paws. */
export const strokePhase = i => hands[i].phase * Math.PI;

export function strokes(dt) {
  game.day.players.forEach((p, i) => {
    const h = hands[i],
      w = p.work;
    if (!w) {
      h.kind = null;
      return;
    }
    const T = STROKE[w.kind] || planHere().strokes?.[w.kind] || STROKE.pet,
      mine = (game.slots[i] !== 'helper' && game.mode !== 'attract') || game.mode === 'demo',
      strong = p.trait === 'bee' && knack(p, w.kind) > 1;
    if (h.kind !== w.kind) {
      h.kind = w.kind;
      h.phase = 0;
      h.n = 0;
      if (
        !game.day.kind &&
        knack(p, w.kind) < 1 &&
        !(p.trait === 'kiko' && p.buff > 0) &&
        mine &&
        game.time - h.thought > 16
      ) {
        h.thought = game.time;
        ui.float(p.x, 0, p.z + 0.5, `<span class="think">${GRUMBLE[p.trait]}</span>`, '', 1.7);
      }
    }
    const role =
      (p.role === 'herbalist' && /press|weave/.test(w.kind)) || (p.role === 'fluffer' && /towel|brush/.test(w.kind));
    h.phase += (dt * Math.sqrt(rate(p, w.kind, role))) / T.gap;
    if (h.phase > h.n) {
      h.n = Math.floor(h.phase) + 1;
      stroke(p, i, w, T, mine, strong);
    }
    if (p.strain > 0.35 && mine && game.time - h.strain > 6) {
      h.strain = game.time;
      ui.float(p.x, 0, p.z + 0.5, '<span class="think">Let go to walk away</span>', '', 1.6);
    }
  });
}
function stroke(p, i, w, T, mine, strong) {
  const at = Math.min(1, p.workP),
    y = w.kind === 'press' || w.kind === 'weave' ? 1 : 0.7,
    soft = mine ? 1 : 0.45;
  // the note climbs as the job fills up, so you can hear how close it is
  audio.play('do_' + (w.kind === 'press' && p.trait === 'kiko' ? 'sit' : T.sound || w.kind), {
    pan: pan(w.x),
    gain: (strong ? 1.25 : 1) * soft,
    pitch: 0.85 + at * 0.5,
  });
  if (strong) {
    audio.play('thunk', { pan: pan(w.x), gain: 0.35 * soft });
    game.fx.burst('wave', w.x, 0.1, w.z, { r: 1, color: TINT.bee, life: 0.45, a: 0.7 });
  }
  const m = (w.kind === 'press' ? game.day.mortars : game.day.benches)[w.i],
    color = w.kind === 'press' ? SCENT[m?.item]?.color : w.kind === 'weave' ? FLOWER[m?.item]?.color : undefined;
  if (T.bits === 'fizz') game.fx.burst('sparkle', w.x, y, w.z, { count: 3, color });
  else if (T.bits) game.fx.burst(T.bits, w.x, y, w.z, { count: T.bits === 'floof' ? 3 : 1, color: w.color || color });
  ui.beat(i, strong);
  if (mine) {
    const k = strong ? 1.6 : 1,
      [a, b, ms] = T.rumble;
    if (inp.isPad(game.slots[i])) hap(i, Math.min(1, a * k), Math.min(1, b * k), ms);
  }
}
