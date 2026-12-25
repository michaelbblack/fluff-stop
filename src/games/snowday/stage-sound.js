// What the day sounds, buzzes and sparkles like. Every event of the rules that is worth a noise ends up here.
import { HOP } from './stage-friends.js';

const NAMES = ['Small!', 'Medium!', 'Large!'];
let clouded = false;
const PUFF = { color: '#ffffff' },
  PITCH = [1.25, 1.05, 0.85];
const awake = S => S.friends.some(q => q.wakeIn > 0 || (q.done && q.t < 2));
/** later(seconds, f) runs f after that much time of the day has been shown. */
export function react(e, S, { audio, ui, fx, hap, pan, human }, { figs, roads, later, bag }) {
  const at = { pan: pan(e.x) },
    play = (n, gain = 1, pitch = 1) => audio.play(n, { ...at, gain, pitch }),
    near = (r, a, b, ms) => S.players.forEach((p, i) => Math.hypot(p.x - e.x, p.z - e.z) < r && hap(i, a, b, ms)),
    f = e.f && S.friends.find(q => q.id === e.f);
  switch (e.type) {
    case 'gift':
      if (e.trait === 'bee' && S.players[e.p].gift.sec < 1) return true; // "0 s saved" is nothing to tell
      return awake(S); // whoever wakes up has the word: gifts keep quiet for two seconds
    case 'patted':
      play('place', 0.7, 1.1);
      fx.burst('floof', e.x, 0.3, e.z, { count: 6 });
      hap(e.p, 0.25, 0.3, 70);
      return true;
    case 'grab':
      play('do_towel', 0.5, 0.8);
      hap(e.p, 0.12, 0.2, 45);
      return true;
    case 'letgo':
      return true;
    case 'bigger':
      play('ui_ok', 0.7, 1.1);
      fx.burst('wave', e.x, 0.15, e.z, { r: e.r + 0.7, color: '#bfe6ff', life: 0.6 });
      hap(e.p, 0.1, 0.35, 70);
      return true;
    case 'chime':
      play('ready', 0.9, PITCH[e.size]);
      fx.burst('wave', e.x, 0.18, e.z, { r: e.r + 1, color: '#ffe08a', life: 0.8 });
      fx.burst('sparkle', e.x, e.r * 1.4, e.z, { count: 8 + e.size * 4 });
      near(1.6, 0.2 + 0.1 * e.size, 0.45, 130);
      // right beside its place the prompt says it all: let go
      if (human(e.p) && !S.balls.some(b => b.near?.fits && b.by.includes(e.p) && b.goal === b.size))
        ui.float(e.x, e.r * 2 + 0.7, e.z, NAMES[e.size], '', 1.3, 'gift', 2);
      return true;
    case 'together':
      play('heart', 0.8);
      play('do_towel', 0.6, 0.7);
      fx.burst('hearts', e.x, 1.1, e.z, { count: 4 });
      near(2, 0.15, 0.35, 110);
      return true;
    case 'hopOn':
      play('toss', 0.7, PITCH[e.size]);
      later(HOP, () => {
        audio.play('thunk', { ...at, gain: 0.55 + 0.2 * e.size, pitch: PITCH[e.size] });
        audio.play('place', { ...at, gain: 0.8, pitch: 0.9 + 0.18 * e.k });
        fx.burst('dash', e.x - 0.3, 0.2 + e.k * 0.7, e.z + 0.2, PUFF);
        fx.burst('dash', e.x + 0.3, 0.2 + e.k * 0.7, e.z + 0.2, PUFF);
        near(3.2, 0.3 + 0.15 * e.size, 0.25, 110);
      });
      return true;
    case 'friend':
      play('floof', 0.75);
      play(e.species === 'cat' ? 'call_cat' : 'voice_' + e.species, 1);
      later(0.32, () => audio.play('score', { ...at, gain: 0.9 }));
      fx.burst('floof', e.x, 0.35, e.z, { count: 8 });
      later(0.4, () => {
        fx.burst('confetti', e.x, 1.7, e.z, { count: 44 });
        fx.burst('hearts', e.x, 1.6, e.z, { count: 6 });
        fx.burst('wave', e.x, 0.15, e.z, { r: 1.9, color: '#ffc46b', life: 1.1 });
      });
      near(30, 0.35, 0.5, 200);
      figs.cheer(S, e);
      if (f) figs.viewOf(f).hop = 9;
      return true;
    case 'open':
      play('arrive', 0.55, 1.15);
      if (e.species === 'cat')
        later(1.6, () =>
          ui.callout('paw', 'Everybody is awake!', 'Time for one more. A ball each makes a snow cat.', 5),
        );
      fx.burst('wave', e.x, 0.12, e.z, { r: 1.2, color: '#d8f0ff', life: 1 });
      return true;
    case 'cuddle':
      play('pet');
      play('voice_' + e.species, 0.7, 1.1);
      fx.burst('hearts', e.x, 1.5, e.z, { count: 6 });
      hap(e.p, 0.05, 0.3, 200);
      if (f) Object.assign(figs.viewOf(f), { pulse: 1.6, hop: 0.3 });
      return true;
    case 'cloud':
      if (!clouded && S.players.some((_, i) => human(i))) {
        clouded = true; // once is enough
        ui.callout('snow', 'Snow is coming', 'It falls where the ground is bare. More to roll!', 4.5);
      }
      play('do_wake', 0.8, 0.6);
      play('droop', 0.25, 0.6);
      return true;
    case 'snowfall':
      for (let k = 0; k < 5; k++)
        audio.play('star', { ...at, gain: 0.22, pitch: [1.5, 1.26, 1.33, 1.12, 1][k], at: k * 0.19 });
      return true;
    case 'road': {
      play('press_done', 0.8);
      const row = roads.line(S, e.side);
      row.forEach((o, k) =>
        later(0.15 + k * 0.13, () => {
          audio.play('hung', { pan: pan(o.x), gain: 0.4, pitch: 0.8 * 2 ** ((k * 2) / 12) });
          fx.burst('sparkle', o.x, 0.6, o.z, { count: 4, color: '#ffc46b' });
        }),
      );
      near(4, 0.2, 0.4, 160);
      return true;
    }
    case 'visit':
      // after the friend has had its moment, and once for both gates: in the middle, over the water
      if (!bag.n)
        later(2.2, () => {
          const word = bag.n > 1 ? `${bag.n} visitors!` : 'Visitor!';
          ui.float(0, 0.9, 0, e.n < 6 ? word : `+${bag.pts}`, e.n < 6 ? `+${bag.pts}` : '', 1.6, 'gift', 2);
          audio.play('voice_sheep', { gain: 0.6 });
          bag.n = bag.pts = 0;
        });
      bag.n = (bag.n || 0) + 1;
      bag.pts = (bag.pts || 0) + e.pts;
      later(0.7, () => fx.burst('sparkle', e.x, 0.7, e.z, { count: 10, color: '#ffc46b' }));
      return true;
    case 'hope':
      later(1.6, () => audio.play('voice_sheep', { ...at, gain: 0.55 }));
      return true;
    case 'rush':
      audio.play('bell', { gain: 0.6 });
      return true;
    case 'crumble':
      play('floof', 0.35, 0.8);
      fx.burst('floof', e.x, 0.3, e.z, { count: 10 });
      return true;
    case 'meet':
      play('voice_' + e.species, 0.6);
      later(1.9, () => fx.burst('hearts', e.x, 1.2, e.z, { count: 2 }));
      return true;
    case 'alldone':
      play('best', 1);
      S.friends.forEach((q, k) =>
        later(k * 0.14, () => fx.burst(k % 2 ? 'confetti' : 'hearts', q.x, 2, q.z, { count: k % 2 ? 26 : 6 })),
      );
      figs.cheer(S, { x: 0, z: 0 });
      near(30, 0.5, 0.6, 400);
      return true;
  }
  return false;
}
