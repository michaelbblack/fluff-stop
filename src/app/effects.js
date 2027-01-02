// Events from the rules become sound, sparkle and words.
import { bridgeY as groundY } from '../env.js'; // pictures and words add the floor by themselves
import { FLOWER, LEVEL as L, SCENT, has, hearthOf } from '../level.js';
import { load, save } from '../saves.js';
import { planHere } from '../plans/index.js';
import { GIFT, RULES } from '../sim.js';
import { TRICKS } from '../tricks.js';
import { audio, clamp, game, inp, settings, ui } from './context.js';
import { callOf } from './draw.js';
import { smoother } from './loop.js';
/* ---------- events -> sound, sparkle, UI ---------- */
/** Nobody is playing: no rumble, and no words for whoever would hold the buttons. */
const watching = () => game.mode === 'demo' || game.mode === 'attract';
export const pan = x => clamp(x / 10, -0.7, 0.7),
  hap = (i, a, b, ms) => {
    if (game.slots[i] && game.slots[i] !== 'helper')
      !watching() && settings.rumble && inp.rumble(game.slots[i], a, b, ms);
  };
const LATE = { nodOff: 'doze', boilOver: 'kettle', poof: 'poof', cool: 'stove', wilt: 'wilt' };
const pawText = () => {
  const d = game.slots.find(s => s && s !== 'helper') || 'k1';
  const what = L.game
    ? 'You both get quick paws for 10 seconds.'
    : 'You both work faster and every guest wins a heart.';
  return `Press ${ui.key(d, 'y', inp)} and meet your partner. ${what}`;
};
const goldText = () => {
  const d = game.slots.find(s => s && s !== 'helper') || 'k1';
  return `Those guests all left with every heart. Press ${ui.key(d, 'y', inp)} and meet your partner: this one lasts longer.`;
};
function explain(k, text) {
  if (game.mode !== 'play' || game.prac || game.told[k]) return;
  game.told[k] = true;
  const n = load('told.' + k, 0);
  if (n >= 2) return;
  save('told.' + k, n + 1);
  ui.callout(TRICKS[k].icon, TRICKS[k].name, text, 6);
} // the first two days it happens, say what to do about it
// Every gift says what it just did, in gold, where it happened. The sparkle comes every time, the words at most every few seconds.
const saved = e => {
  const n = Math.round(game.day.players[e.p].gift.sec);
  return n ? `${n}s saved so far` : '';
};
const SAYS = {
  bee: ['Big paws!', saved],
  pj: [
    'Sweetheart!',
    e =>
      [e.pts ? `+${e.pts}` : '', e.hearts ? `${e.hearts} heart${e.hearts > 1 ? 's' : ''} nearby` : '']
        .filter(Boolean)
        .join(' and ') || 'So loved',
  ],
  kiko: ['Zoomies!', () => `Go, go, go! ${GIFT.zoom} seconds`],
  hips: ['Zoomies for both!', () => `Go, go, go! ${GIFT.zoom} seconds`],
  rides: ['Hop on!', () => 'Small guests ride on his back'],
  spares: ['Spare towel!', () => 'Ready for the next guest'],
  sunny: ['Good catch!', () => 'Zoomies for both'],
  marmalade: ['Sunny spot!', e => (e.sec ? saved(e) : 'Drying all by themselves')],
  patches: ['Work of art!', e => (e.pts ? `+${e.pts}${e.hearts ? ' and a heart' : ''}` : saved(e))],
  juniper: ['So calm…', e => (e.pts ? `+${e.pts} from Juniper` : 'Baths and drying go faster near Juniper')],
  crumpet: ['Heel!', () => 'Trotting faster'],
  ranger: ['Everyone in!', e => `+${e.pts} from Ranger`],
  koda: ['', null],
  cocoa: ['Water dog!', e => (e.swim ? 'Straight across' : 'In you hop! A quicker soak')],
};
export const TINT = {
  bee: '#ffc845',
  pj: '#ff8fb8',
  kiko: '#ffd45e',
  sunny: '#ffd45e',
  marmalade: '#ffa64d',
  patches: '#ff9cc2',
  juniper: '#b9a3ff',
  crumpet: '#ffb35c',
  ranger: '#ffe27a',
  koda: '#9fe3ff',
  cocoa: '#ffcf70',
};
/** What to call a picture: the plan's own word for it, and what it pays on top. */
function photoWords(e) {
  const own = planHere().cheer?.(e, game.day),
    extra = Object.values(e.more || {}).reduce((a, b) => a + b, 0);
  if (e.more?.friends) return [own?.[0] || `Lovely! +${e.total}`, `The whole scarf trio! +${e.more.friends}`];
  if (own) return own;
  return [
    e.n > 1 ? (e.full ? 'Three together!' : 'Together!') : 'Lovely!',
    extra ? `+${extra}` : e.bonus ? `Both of you in it: +${RULES.both}` : '',
  ];
}
const said = [0, 0];
function showGift(e, y) {
  const c = TINT[e.trait];
  if (!e.hips) game.fx.burst('sparkle', e.x, y + 0.9, e.z, { count: 8, color: c }); // a hip bump has sparkles enough
  if (e.trait === 'pj') game.fx.burst('wave', e.x, y, e.z, { r: GIFT.petReach, color: c, life: 1.1 });
  if (e.trait === 'cocoa') game.fx.burst('wave', e.x, 0.2, e.z, { r: 1.7, color: c, life: 1.2 });
  if (e.trait === 'koda') game.fx.burst('dash', e.x, y + 0.1, e.z, { color: c });
  const [w, sub] = SAYS[['rides', 'spares', 'hips'].find(k => e[k]) || e.trait];
  // in words the first three times a day, at the feet of whoever has the gift; after that the sparkle says it
  if (!w || game.mode === 'attract' || (game.time - said[e.p] < 3.5 && game.time > said[e.p])) return;
  const day = (game.giftSaid ||= {}),
    p = game.day.players[e.p];
  if (day.S !== game.day) Object.assign(day, { S: game.day, 0: 0, 1: 0 });
  if (++day[e.p] > 3) return;
  said[e.p] = game.time;
  ui.float(p.x, 0, p.z + 0.6, w, sub(e), 1.7, 'gift', 1);
  if (e.trait !== 'kiko' && e.trait !== 'sunny') audio.play('star', { gain: 0.3 });
}
const GOLD = '#ffd23e';
export function auras(dt) {
  // and while a gift is working, you can see it work
  game.day.players.forEach((p, i) => {
    if ((game.auraT[i] -= dt) > 0 || p.dip) return;
    game.auraT[i] = 0.16;
    const c = TINT[p.trait],
      y = groundY(p.x, p.z),
      n = (game.day.tick / 10) | 0;
    if (p.gold > 0) game.fx.burst('trail', p.x, y, p.z, { color: GOLD });
    else if (p.buff > 0 && p.speed > 0.5) game.fx.burst('trail', p.x, y, p.z, { color: c || '#ffd45e' });
    if (p.trait === 'bee' && p.work && !['pet', 'wake'].includes(p.work.kind))
      game.fx.burst('trail', p.work.x, y + 0.5, p.work.z, { color: c });
    if (p.trait === 'kiko' && !game.day.kind) rested(p, game.day.players[1 - i], i, y, n);
    if (p.trait === 'juniper' && n % 9 < 1)
      game.fx.burst('wave', p.x, y, p.z, { r: GIFT.calmReach, color: c, life: 1.6, a: 0.4 });
    if (p.trait === 'juniper' && n % 5 === 0)
      for (const g of game.day.guests) if (g.calm > 1) game.fx.burst('notes', g.x, 1.2, g.z, { count: 1, color: c });
    if (p.trait === 'crumpet')
      for (const g of game.day.guests)
        if (g.state === 'follow' && g.leader === i && g.speed > 0.5)
          game.fx.burst('trail', g.x, groundY(g.x, g.z), g.z, { color: c });
    if (p.trait === 'pj' && p.work?.kind === 'pet') game.fx.burst('hearts', p.work.x, y + 0.9, p.work.z, { count: 1 });
  });
  for (const g of game.day.guests)
    if (g.sunny && g.state === 'mat' && g.wet > 0 && Math.random() < dt * 4)
      game.fx.burst('sparkle', g.x, 1, g.z, { count: 1, color: TINT.marmalade });
  game.day.pegs.forEach((m, k) => {
    if (m.fast && m.state === 'damp' && Math.random() < dt * 5)
      game.fx.burst('puff', L.pegs[k].x, 1, L.pegs[k].z + 0.2, { color: TINT.marmalade, size: 0.22 });
  });
}
// points on a day off: a number where they were won, and how that compares with the best day so far
function showEarned(e) {
  if (e.show !== false)
    ui.float(e.x, e.y ?? 1.7, e.z, (e.word ? e.word + ' ' : '') + '+' + e.pts, e.sub || '', 1.9, '', 3);
  game.splits.push([+game.day.time.toFixed(2), game.day.score]);
  if (!game.bestRun?.splits || game.mode !== 'play') return;
  let b = 0;
  for (const [t, s] of game.bestRun.splits) if (t <= game.day.time) b = s;
  ui.pace(game.day.score - b);
}
/** Boing. When his hips are rested it sets both of them off; otherwise it is only soft. */
function hipBump(e) {
  const o = { pan: pan(e.x) };
  audio.play('hip_bump', { ...o, gain: e.zoom ? 1 : 0.5, pitch: e.zoom ? 1 : 0.85 });
  game.fx.burst('bump', e.x, 0.35, e.z, { dash: e.zoom });
  for (const i of [0, 1]) hap(i, e.zoom ? 0.4 : 0.1, e.zoom ? 0.5 : 0.15, e.zoom ? 160 : 60);
  if (!e.zoom) return;
  ui.calledOff('bump');
  ui.float(e.x, 1.9, e.z, 'Boing!', '', 1);
  audio.play(...callOf(e.by), { ...o, gain: 0.6 });
  for (const p of game.day.players) game.fx.burst('sparkle', p.x, 0.3, p.z, { count: 5 });
}
/** Kiko's hips are rested: they sparkle now and then, and the first times the two of them are close it is said in words. */
function rested(p, o, i, y, n) {
  if (p.rest > 0 || p.work || p.dip) return;
  if (n % 7 === 0)
    game.fx.burst('sparkle', p.x - Math.sin(p.heading) * 0.35, y + 0.45, p.z - Math.cos(p.heading) * 0.35, {
      count: 2,
      color: TINT.kiko,
    });
  if (game.mode !== 'play' || game.prac || game.told.hip || game.day.time < 8 || o.work || ui.calling()) return;
  if (Math.hypot(o.x - p.x, o.z - p.z) > 2.6) return;
  game.told.hip = true;
  const seen = load('told.hip', 0);
  if (seen >= 2) return;
  save('told.hip', seen + 1);
  const me = game.slots[i] === 'helper' ? 1 - i : i,
    b = ui.key(game.slots[me] || 'k1', 'b', inp);
  ui.callout('bump', 'Hip bump!', `Dash into each other with ${b}. Zoomies for both!`, 6);
}
export function handle(e) {
  if (game.mode === 'demo' && game.demo.d.fast) {
    if (e.type === 'photo') {
      audio.play('score', { gain: 0.6 });
      game.fx.burst('confetti', e.x, 1.8, e.z);
      ui.float(e.x, 2.7, e.z - 0.3, '+' + e.total, '', 0.9);
    }
    return;
  }
  const o = { pan: pan(e.x) },
    y = groundY(e.x, e.z),
    play = (n, x, y) => audio.play(n, x || y ? { ...o, ...x, ...y } : o),
    quiet = game.mode === 'title';
  if (LATE[e.type]) {
    smoother.note(e.type);
    explain(LATE[e.type], TRICKS[LATE[e.type]].late);
  }
  if (e.type === 'bell')
    explain('tram', 'The gates are closing. It rolls through in a few seconds, once everyone is clear.');
  if (quiet) {
    if (e.type === 'splash') game.fx.burst('splash', e.x, 0.2, e.z);
    if (e.type === 'floof') game.fx.burst('floof', e.x, 0.5, e.z);
    if (e.type === 'photo') game.fx.burst('confetti', e.x, 1.6, e.z);
    return;
  }
  if (e.type === 'earn') return showEarned(e);
  if (game.stage?.handle?.(e, game.day)) return;
  switch (e.type) {
    case 'arrive':
      play('arrive');
      smoother.note('guest arrives');
      break;
    case 'invite':
      play('voice_' + e.species);
      game.fx.burst('hearts', e.x, y + 1, e.z, { count: 3 });
      if (!watching()) ui.used(e.p, 'Invite');
      break;
    case 'out':
      play('hop');
      game.fx.burst('splash', e.x, 0.2, e.z);
      hap(e.p, 0.1, 0.3, 70);
      break;
    case 'hopIn':
      play('hop');
      break;
    case 'splash':
      play('splash');
      game.fx.burst('splash', e.x, 0.2, e.z);
      game.fx.burst('bubbles', e.x, 0.3, e.z);
      break;
    case 'nope':
      play('ui_back', { gain: 0.5 });
      break;
    case 'pour':
      play('fizz');
      game.fx.burst('fizz', e.x, 0.3, e.z, { color: SCENT[e.scent].color });
      break;
    case 'ready':
      play('ready');
      game.fx.burst('sparkle', e.x, 1, e.z);
      break;
    case 'shake':
      play('shake');
      game.fx.burst('splash', e.x, 0.6, e.z);
      break;
    case 'floof':
      play('floof');
      play('voice_' + e.species, { gain: 0.7 });
      game.fx.burst('floof', e.x, 0.6, e.z);
      game.day.players.forEach((p, i) => p.stats && Math.hypot(p.x - e.x, p.z - e.z) < 1.6 && hap(i, 0.4, 0.6, 180));
      break;
    case 'pickup':
      play('pickup');
      break;
    case 'hung':
      // the one sound and the one buzz that mean 'that towel is home'
      play('hung');
      game.fx.burst('puff', e.x, 1.1, e.z + 0.15, { color: '#d9f1ff', size: 0.3 });
      hap(e.p, 0.05, 0.35, 45);
      if (!watching()) setTimeout(() => hap(e.p, 0.35, 0.35, 70), 110); // asked now: by then somebody may have ended the show
      ui.tick(e.x, 2.15, e.z);
      break;
    case 'stand':
      play('clonk');
      hap(e.p, 0.4, 0.2, 90);
      ui.tick(e.x, 1.6, e.z);
      break;
    case 'drop':
      // no buzz and a dull sound: it is only on the ground
      play('thunk', { gain: 0.55 });
      if (['towel', 'pot'].includes(e.item.kind) && game.mode !== 'attract' && game.slots[e.p] !== 'helper')
        ui.float(e.x, 1.1, e.z, '<span class="think">Just on the ground</span>', '', 1.2);
      break;
    case 'tip':
      play('splash', { gain: 0.45 });
      game.fx.burst('fizz', e.x, 0.5, e.z, { color: SCENT[e.scent].color });
      break;
    case 'braver':
      game.fx.burst('hearts', e.x, y + 1, e.z, { count: 5 });
      ui.float(e.x, 2, e.z, 'New friend!', '', 1.2);
      break;
    case 'flitIn':
      play('flit', { gain: 0.35 });
      explain('flit', TRICKS.flit.text);
      break;
    case 'flit':
      play('flit');
      game.fx.burst('confetti', e.x, 1.4, e.z);
      ui.float(e.x, 1.9, e.z, 'Got it!', e.full ? 'Zoomies for both' : 'High paw is filling up', 1.7);
      hap(e.p, 0.15, 0.4, 120);
      break;
    case 'spirit':
      if (game.mode !== 'play' || game.prac) break;
      play('spirit', e.gold ? { pitch: 1.12 } : undefined);
      if (game.day.over) break; // the last photo of the day: too late to spend it, and nobody would see the words
      if (e.gold && !game.told.gold && load('told.gold', 0) < 2) {
        save('told.gold', load('told.gold', 0) + 1);
        game.told.gold = game.told.paw = true;
        ui.callout('paw', 'Golden paw!', goldText(), 7);
      } else if (!game.told.paw) {
        game.told.paw = true;
        ui.callout('paw', 'High paw ready!', pawText(), 7);
      }
      break;
    case 'put':
    case 'place':
      play('place');
      break;
    case 'pause':
      ui.paused(e.p);
      if (game.slots[e.p] === 'helper' || game.mode === 'attract') break;
      play('ui_back', { gain: 0.4 });
      if (e.early && (game.told.hold = (game.told.hold || 0) + 1) < 5)
        ui.float(e.x, 0, e.z + 0.5, '<span class="think">Hold the button down</span>', '', 1.6);
      break;
    case 'pressDone':
      play('press_done');
      game.fx.burst('sparkle', e.x, 1, e.z);
      hap(e.p, 0.4, 0.6, 170);
      break;
    case 'weaveDone':
      play('weave_done');
      game.fx.burst('petals', e.x, 1, e.z, { color: FLOWER[e.item].color });
      hap(e.p, 0.4, 0.6, 170);
      break;
    case 'crown':
      play('crown');
      game.fx.burst('petals', e.x, 1.2, e.z, { color: FLOWER[e.flower].color });
      game.fx.burst('hearts', e.x, 1.2, e.z, { count: 3 });
      break;
    case 'pet':
      play('pet');
      if (e.up) play('heart');
      game.fx.burst('hearts', e.x, y + 1, e.z, { count: e.up ? 7 : 4 });
      hap(e.p, 0.05, 0.25, 160);
      break;
    case 'zoom':
      play(...callOf(e.p));
      game.fx.burst('sparkle', e.x, 0.6, e.z);
      break;
    case 'cheerup':
      game.fx.burst('hearts', e.x, y + 1, e.z, { count: e.up ? 5 : 2 });
      break;
    case 'teeter':
      play(...callOf(e.p));
      break;
    case 'dip':
      play('splash', { gain: 1.1 });
      for (let k = 0; k < 3; k++) game.fx.burst('splash', e.x + (k - 1) * 0.25, 0.1, e.z);
      game.fx.burst('bubbles', e.x, 0.1, e.z);
      if (!game.day.players[e.p].dip?.swim) ui.float(e.x, 1.9, e.z, 'Splash!', '', 1.3);
      hap(e.p, 0.35, 0.4, 180);
      break;
    case 'dipOut':
      play('shake');
      game.fx.burst('splash', e.x, 0.6, e.z);
      break;
    case 'gift':
      showGift(e, y);
      break;
    case 'leaves':
      play('dash', { gain: 0.8 });
      play('floof', { gain: 0.5 });
      game.fx.burst('leaves', e.x, 0.4, e.z);
      ui.float(e.x, 1.9, e.z, 'Zoomies!', '', 1.1);
      hap(e.p, 0.1, 0.3, 90);
      break;
    case 'fly':
      if (game.day.time > 1) {
        play('star', { gain: 0.35 });
        game.fx.burst('sparkle', e.x, 0.8, e.z);
      }
      break;
    case 'enter':
      if (e.fly && has('fireflies')) {
        ui.float(e.x, 1.8, e.z, 'Firefly bath!', '+30');
        game.fx.burst('sparkle', e.x, 0.9, e.z);
        play('star', { gain: 0.45 });
      }
      break;
    case 'dash':
      play('dash', { gain: 0.6 });
      game.fx.burst('dash', e.x, y + 0.1, e.z);
      break;
    case 'hop':
      play('hop');
      break;
    case 'toss':
      play('toss');
      break;
    case 'catch':
      if (game.day.players[e.p].trait === 'pj') game.day.players[e.p].cheer = 0.55;
      play('catch');
      game.fx.burst('sparkle', e.x, 1.1, e.z, { count: 5 });
      hap(e.p, 0.15, 0.3, 70);
      break;
    case 'call':
      play(...callOf(e.p));
      game.fx.burst('notes', e.x, y + 1.6, e.z, { count: 2 });
      break;
    case 'hipaw':
      ui.calledOff('paw'); // it asked for just this
      play('hipaw');
      game.fx.burst('confetti', e.x, 1.4, e.z);
      game.fx.burst('sparkle', e.x, 1.4, e.z);
      ui.float(
        e.x,
        1.9,
        e.z,
        e.gold ? 'Golden paw!' : 'High paw!',
        e.full ? (L.game ? 'Quick paws!' : 'Everybody perks up!') : '',
      );
      if (e.full) game.fx.burst('wave', e.x, 0.2, e.z, { r: 7, color: e.gold ? GOLD : '#ffb35c', life: 1.4 });
      if (e.gold) audio.play('star', { gain: 0.4 });
      hap(0, 0.3, 0.5, 160);
      hap(1, 0.3, 0.5, 160);
      break;
    case 'shutter':
      play('countdown');
      break;
    case 'countdown':
      play('countdown', { pitch: 1 + (3 - e.n) * 0.12 });
      break;
    case 'leave':
      play('leave', { gain: 0.5 });
      break;
    case 'towelDry':
      game.fx.burst('sparkle', e.x, 1.2, e.z, { count: 4 });
      break;
    case 'score':
      ui.float(e.x, 1.5, e.z, '+' + e.pts, '', 2.2, 'pts', 3);
      break;
    case 'photo':
      play('shutter');
      setTimeout(() => audio.play('score'), 260);
      if (e.more?.friends) play('trio', { at: 0.3 });
      game.flash = e.full ? 1.2 : 1;
      ui.float(e.x, 2.7, e.z - 0.3, ...photoWords(e), 2.4, '', 3);
      game.pendingPhoto = e;
      game.splits.push([+game.day.time.toFixed(2), game.day.score]);
      if (game.bestRun?.splits && game.mode === 'play') {
        let b = 0;
        for (const [tt, sc] of game.bestRun.splits) if (tt <= game.day.time) b = sc;
        ui.pace(game.day.score - b);
      }
      break;
    case 'hint':
      if (game.mode === 'attract') break;
      play('ui_move', { gain: 0.6 });
      ui.float(e.x, 1.9, e.z, `<span style="font-size:.7em">${e.text}</span>`, '', 1.5);
      break;
    case 'rump':
      play('star', { gain: 0.16, pitch: 1.3 });
      game.fx.burst('sparkle', e.x, y + 0.5, e.z, { count: 7, color: TINT.kiko });
      break;
    case 'bump':
      if (e.hip) {
        hipBump(e);
        break;
      }
      play(e.dash ? 'boing' : 'bump', { gain: e.dash ? 1 : 0.6 });
      game.fx.burst('bump', e.x, 0.7, e.z, { dash: e.dash });
      if (e.dash) {
        play(...callOf(e.by), { gain: 0.5 });
        ui.float(e.x, 1.9, e.z, 'Boing!', '', 1);
        for (const i of [0, 1]) hap(i, 0.4, 0.5, 160);
      } else for (const i of [0, 1]) hap(i, 0.1, 0.15, 60);
      break;
    case 'excuse':
      play('squeak');
      play('bump', { gain: 0.5 });
      game.fx.burst('bump', e.x, 0.6, e.z, { dash: false });
      ui.float(e.x, 1.8, e.z, 'Oops, sorry!', '', 1);
      hap(e.p, 0.2, 0.2, 90);
      break;
    case 'nodOff':
      play('yawn');
      break;
    case 'woke':
      play('voice_' + e.species);
      game.fx.burst('hearts', e.x, 1, e.z, { count: 4 });
      hap(e.p, 0.05, 0.25, 120);
      break;
    case 'whistle':
      play('whistle');
      break;
    case 'boilOver':
      play('boil');
      game.fx.burst('bubbles', e.x, 0.7, e.z);
      game.fx.burst('fizz', e.x, 0.5, e.z, { color: '#ffffff' });
      ui.float(e.x, 1.7, e.z, 'Boiled over!', '', 1.5);
      break;
    case 'mopped':
      play('ui_ok', { gain: 0.7 });
      game.fx.burst('sparkle', e.x, 0.8, e.z);
      break;
    case 'poof':
      play('floof', { pitch: 0.8 });
      play('voice_' + e.species, { pitch: 1.25 });
      game.fx.burst('floof', e.x, 0.8, e.z);
      ui.float(e.x, 2.4, e.z, 'POOF!', '', 1.6);
      break;
    case 'brushed':
      play('floof', { gain: 0.6 });
      play('voice_' + e.species);
      game.fx.burst('hearts', e.x, 1, e.z, { count: 5 });
      game.fx.burst('sparkle', e.x, 1, e.z);
      hap(e.p, 0.1, 0.3, 100);
      break;
    case 'cool':
      play('droop');
      break;
    case 'stoke': {
      const at = hearthOf(L.pools[e.i]); // beside the fire, clear of whoever is in the water
      play('flame');
      game.fx.burst('fizz', e.x, 0.3, e.z, { color: '#ffb35c' });
      game.fx.burst('sparkle', e.x, 0.8, e.z);
      ui.float(at.x, 1.3, at.z + 0.5, 'Toasty!', '', 1.3); // above the words beside whoever brought the log
      hap(e.p, 0.1, 0.3, 90);
      break;
    }
    case 'wilt':
      play('droop');
      game.fx.burst('petals', e.x, 1, e.z, { color: '#a08a6a', count: 6 });
      break;
    case 'freshen':
      play('splash', { gain: 0.5 });
      play('crown', { gain: 0.6 });
      game.fx.burst('splash', e.x, 0.7, e.z);
      game.fx.burst('petals', e.x, 1.1, e.z);
      break;
    case 'belt':
      play('place');
      break;
    case 'beltEnd':
      play('thunk', { gain: 0.5 });
      break;
    case 'bell':
      play('bell');
      break;
    case 'tram':
      play('tram');
      break;
    case 'gates':
      play('thunk', { gain: 0.6 });
      break;
    case 'closing':
      play('sunset');
      break;
  }
}
