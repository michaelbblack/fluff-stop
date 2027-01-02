import css from './ui.css';
import f1 from '@fontsource/mochiy-pop-one/files/mochiy-pop-one-latin-400-normal.woff2';
import f2 from '@fontsource/zen-maru-gothic/files/zen-maru-gothic-latin-500-normal.woff2';
import f3 from '@fontsource/zen-maru-gothic/files/zen-maru-gothic-latin-700-normal.woff2';
import f4 from '@fontsource/zen-maru-gothic/files/zen-maru-gothic-latin-900-normal.woff2';
import { ICON, heartRow } from './icons.js';
import { LEVEL as LV, LEVELS, SCENT, FLOWER, APRON, floorAt, hearthOf } from './level.js';
import t1 from './thumbs/springs.jpg';
import t2 from './thumbs/maple.jpg';
import t3 from './thumbs/snow.jpg';
import t4 from './thumbs/lagoon.jpg';
import t5 from './thumbs/rooftop.jpg';
import t6 from './thumbs/square.jpg';
import t7 from './thumbs/neon.jpg';
import t8 from './thumbs/snowday.jpg';
import t9 from './thumbs/nap.jpg';
import t10 from './thumbs/ribbon.jpg';
import t11 from './thumbs/beach.jpg';
import t12 from './thumbs/hotel.jpg';
import { GAMES } from './games/index.js';
import { partLabels, planHere, planOf } from './plans/index.js';
import { TRICKS } from './tricks.js';
import { reviewDay } from './review.js';
import { shyAt, SPECIES, ROLES, TRAITS, RULES, needOf } from './sim.js';
import { SIZE, friendsHere, groupAt } from './sim/friends.js';
export const PC = ['var(--p0)', 'var(--p1)'];
const THUMB = {
  springs: t1,
  maple: t2,
  snow: t3,
  lagoon: t4,
  rooftop: t5,
  square: t6,
  neon: t7,
  snowday: t8,
  nap: t9,
  ribbon: t10,
  beach: t11,
  hotel: t12,
};
const ic = (n, c = '', st = '') => `<span class="i ${c}" style="${st}">${ICON[n]}</span>`;

const el = html => {
  const t = document.createElement('div');
  t.innerHTML = html.trim();
  return t.firstChild;
};
// one want, one picture, one colour, a word or two: used by the cards and the bubbles alike
const TINT = {
  lavender: '#d9c4ff',
  mint: '#aef0cf',
  yuzu: '#ffe27a',
  water: '#b9ecf2',
  towel: '#ffcfc6',
  sun: '#ffdca0',
  peony: '#ffc3da',
  daisy: '#dfeebb',
  poppy: '#ffbfa3',
  camera: '#ecd3b4',
  sparkle: '#fff0a8',
  zzz: '#cfd6ff',
  brush: '#ffd3ea',
  kettle: '#ffd9b0',
  foam: '#e4dcff',
  log: '#ffcfa0',
  wilt: '#e2d5b8',
  dryer: '#ffdca0',
  tram: '#ffc2b5',
  shy: '#ffd3dc',
  rings: '#d3ecff',
  snow: '#d3ecff',
  toes: '#ffe9c0',
  tummy: '#c9f1ee',
  chin: '#9fe0ee',
  steam: '#ffdbe8',
};
const WORD = {
  water: 'Any bath',
  towel: 'Towel',
  sun: 'Sunny mat',
  camera: 'Photo',
  sparkle: 'Ready!',
  zzz: 'Asleep',
  brush: 'Brush me',
  dryer: 'Dryer',
  steam: 'Steam',
  shy: 'Shy: pet me',
};
for (const k in SCENT) WORD[k] = SCENT[k].name + ' bath';
for (const k in FLOWER) WORD[k] = FLOWER[k].name + ' crown';
const stepsOf = g => [
  ['soak', g.scent || 'water'],
  ['dry', planHere().drying || (LV.tricks.includes('dryer') ? 'dryer' : SPECIES[g.species].selfDry ? 'sun' : 'towel')],
  ...(g.wantCrown ? [['crown', g.wantCrown]] : []),
  ['photo', 'camera'],
];
const wantOf = g =>
  g.shy
    ? 'shy'
    : g.asleep
      ? 'zzz'
      : g.poof
        ? 'brush'
        : g.state === 'ready'
          ? 'sparkle'
          : stepsOf(g).find(q => q[0] === needOf(g))[1];
const fmt = n => Math.round(n).toLocaleString('en-US');
const clock = t => `${(t / 60) | 0}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const BUSY = {
  press: 'Grinding',
  weave: 'Weaving',
  towel: 'Drying',
  pet: 'Petting',
  wake: 'Waking',
  brush: 'Brushing',
  mop: 'Mopping',
  pat: 'Patting',
  tuck: 'Tucking in',
  cuddle: 'Cuddling',
  tie: 'Tying',
};
// the picture in the ring while an early press is being thought over
const ASKED = { shutter: 'camera', pool: 'water', invite: 'two', pour: 'fizz' };
// jobs you hold the button for
const HELD = new Set(['putMortar', 'putBench', 'work', 'towel', 'brush', 'mop', 'wake', 'pet']);
// the end of the day: what each gift came to
const secs = (G, what) => (G.sec >= 1 ? `${Math.round(G.sec)}s ${what}` : ''),
  pts = G => (G.pts ? `+${fmt(G.pts)}` : ''),
  many = (n, a, b = a + 's') => (n ? `${n} ${n === 1 ? a : b}` : '');
const GAVE = {
  bee: ['big paws', G => secs(G, 'of work saved')],
  pj: ['cuddles', G => [pts(G), many(G.hearts, 'extra heart')]],
  kiko: [
    G => (G.hips || G.rides || G.spares ? 'rump' : 'zoomies'),
    G => [
      many(G.hips, 'hip bump'),
      many(G.rides, 'ride'),
      many(G.spares, 'spare towel'),
      many(G.n - (G.hips || 0) - (G.rides || 0) - (G.spares || 0), 'dash across', 'dashes across'),
    ],
  ],
  marmalade: ['sunshine', G => secs(G, 'of drying saved')],
  patches: ['deft paws', G => [pts(G), many(G.hearts, 'heart'), secs(G, 'saved')]],
  juniper: ['calm', G => [pts(G), secs(G, 'of waiting saved')]],
  sunny: ['fetch', G => many(G.n, 'good catch', 'good catches')],
  crumpet: ['parade', G => many(G.n, 'guest') + ' led'],
  ranger: ['photos', G => pts(G)],
  koda: ['dashes', G => many(G.n, 'dash', 'dashes')],
  cocoa: ['pool care', G => many(G.n, 'time')],
};
// guests who ran out of day: everybody gets a rain check, and nobody minds
const RAIN = {
  late: [
    'turned up just as the lanterns lit. Stayed for cocoa.',
    'came for the bath, left with a biscuit. Fair trade.',
  ],
  waiting: [
    'calls it the best cushion of the year.',
    'was only here for the company, apparently.',
    'has read the whole menu. Twice.',
  ],
  asleep: [
    'is still snoring. We left a blanket and a night light.',
    'slept through closing time. Rave review expected.',
  ],
  bath: [
    'says five more minutes. It has been twenty.',
    'has gone wrinkly and could not be happier.',
    'would like the pool wrapped to take home.',
  ],
  wet: [
    'wore the towel home as a cape.',
    'is air-drying. Slowly. With great dignity.',
    'shook dry on the way out. Sorry about the porch.',
  ],
  poof: ['went home twice the size. Loves it.', 'is keeping the hair. It is a look now.'],
  crown: ['wore a leaf instead. It is already a trend.', 'will be back for that crown. Has told everyone.'],
  photo: ['took a selfie. It is mostly nostril.', 'drew a self-portrait instead. Generous with the muscles.'],
};
// two guests at the same step never get the same joke in one evening
const rainLines = list => {
  const n = {};
  return list.map(g => {
    const a = RAIN[g.stage];
    n[g.stage] = (n[g.stage] ?? g.name.length) + 1;
    return a[n[g.stage] % a.length];
  });
};
const gave = p => [GAVE[p.trait][1](p.gift)].flat().filter(Boolean).join(', '),
  forWhat = ({ trait, gift }) => GAVE[trait][0].call?.(null, gift) || GAVE[trait][0];
export function createUI() {
  const st = document.createElement('style');
  const face = (n, w, u) => `@font-face{font-family:'${n}';font-weight:${w};src:url(${u}) format('woff2')}`;
  st.textContent =
    face('Mochiy Pop One', 400, f1) +
    face('Zen Maru Gothic', 500, f2) +
    face('Zen Maru Gothic', 700, f3) +
    face('Zen Maru Gothic', 900, f4) +
    css;
  document.head.append(st);
  const root = document.getElementById('ui');
  const scr = el('<div id="scr"></div>'),
    hud = el('<div class="hud"></div>'),
    over = el('<div></div>'),
    flash = el('<div id="flash"></div>'),
    cur = el('<div class="curtain"></div>'),
    // a soft cut over the garden, but under the words of whatever screen is up
    veil = el('<div class="veil"><p class="disp"></p></div>'),
    // and what stands over a garden that plays by itself: whose turn it really is, which garden, and one line about it
    att = el(
      '<div class="att"><div class="aend"></div><div class="alow"><p class="acap paper"></p><div class="abar"><div class="adem paper"><b>Demo</b><span></span></div><div class="ago disp"></div></div></div></div>',
    );
  hud.style.display = 'none';
  root.append(hud, veil, scr, over, flash, att, cur); // the camera's flash must not wash out what a show says about itself
  const size = () => {
    root.style.fontSize = Math.max(8.5, Math.min(innerWidth / 1600, innerHeight / 900) * 16) + 'px';
  };
  addEventListener('resize', size);
  size();
  let portraits = {};
  const por = (sp, v) => `<span class="por" style="background-image:url(${portraits[sp + v] || ''})"></span>`;
  let html = '',
    kind = '';
  const set = (x, k = '') => {
    if (x !== html) {
      scr.className = k && k === kind ? 'still' : '';
      html = x;
      kind = k;
      scr.innerHTML = x;
    }
  };
  const key = (dev, b, inp) =>
    `<span class="key ${inp && !inp.isPad(dev) ? '' : b}" data-d="${dev}" data-b="${b}">${inp ? inp.glyph(dev, b) : b.toUpperCase()}</span>`;
  const arr = (i, row, d) => `<span class="arr" data-c="${i},${row},${d}">${d < 0 ? '‹' : '›'}</span>`;
  const later = g => {
    const a = stepsOf(g),
      // somebody who is ready but still in the water has only had the bath
      i = g.shy ? -1 : g.poof ? 1 : g.state === 'ready' ? 0 : a.findIndex(q => q[0] === needOf(g));
    return a
      .slice(i + 1)
      .filter(q => !(q[0] === 'crown' && g.crown))
      .map(q => ic(q[1]))
      .join('');
  };
  const keyed = (s, dev, inp) => s.replace(/\{(\w)\}/g, (_, b) => key(dev, b, inp));
  // the page for a day off: three pictures that say how it goes, a few tips, and the stars
  const dayOffPlan = (d, inp) => {
    const P = LV.page;
    return `<div class="scrim"></div><div class="book off paper rise"><h2>${LV.name}${d.mode === 'dropins' ? ': a new one' : ''}</h2><p class="sub">${P[d.mode]}</p>
      <div class="how">${P.steps.map(([i, t, p], k) => `<div><em>${k + 1}</em>${ic(i)}<b>${t}</b><p>${keyed(p, d.dev, inp)}</p></div>`).join('')}</div>${P.rungs ? `<div class="rungs">${P.rungs.map(([n, pts]) => `<span>${heartRow(n)}<b>${pts}</b></span>`).join('')}</div>` : ''}
      <ul>${P.tips.map(t => `<li>${keyed(t, d.dev, inp)}</li>`).join('')}</ul>${staffHere(d)}
      <div class="goals">${LV.stars.map(s => `<span>${ic('star', d.best >= s ? '' : 'off')} ${fmt(s)}</span>`).join('')}<span>${ic('lantern', d.lit ? '' : 'off')} ${fmt(LV.lantern)}</span></div>
      <div class="foot">${d.view ? `<span>${key(d.dev, 'b', inp)} Back</span>` : `<span>${key(d.dev, 'x', inp)} ${d.mode === 'regulars' ? 'Try a new one' : 'Back to the regular one'}</span><span>${key(d.dev, 'y', inp)} How to play</span><span>${key(d.dev, 'b', inp)} Back</span><span class="go">${key(d.dev, 'a', inp)} Let’s go!</span>`}</div></div>`;
  };
  // how a visit goes, step by step: a plan can have its own
  const VISIT = () => [
    ['two', 'Invite a guest'],
    ['yuzu', `${LV.tricks.includes('kettle') ? 'Brew' : 'Grind'} a herb, scent the pool`],
    LV.tricks.includes('dryer') ? ['dryer', 'Dry on a warm-air mat'] : ['towel', 'Towel dry on a mat'],
    ['peony', 'Weave a crown'],
    ['camera', 'Group photo!'],
  ];
  // the guest list. Three who come together have their scarf beside them, all in one column, so the list breaks after the first three.
  // The next three only come if there is time
  const guestList = (book, plain) => {
    const at = friendsHere()?.at || [],
      rows = at.length ? at[0] + SIZE : 6,
      one = (q, i) =>
        `<div class="gi"><span class="no">${i + 1}</span>${por(q[0], q[1])}<b>${q[2]}</b>${LV.tricks.includes('shy') && shyAt(i) ? ic('shy') : ''}${plain ? '' : ic(q[3] || 'water')}${q[4] ? ic(q[4]) : ''}</div>`,
      out = [];
    for (let i = 0; i < book.length; i++) {
      const k = groupAt(i);
      if (k < 0) out.push(one(book[i], i));
      else {
        out.push(
          `<div class="trio${k ? ' maybe' : ''}"><i></i>${book
            .slice(i, i + SIZE)
            .map((q, n) => one(q, i + n))
            .join('')}</div>${k ? '<p class="ift">if there is time</p>' : ''}`,
        );
        i += SIZE - 1;
      }
    }
    return `<div class="glist${at.length ? ' pals' : ''}${rows > 6 ? ' long' : ''}" style="--rows:${rows}">${out.join('')}</div>${at.length ? `<p class="slow">${ic('scarf')}The scarf trio: start the slow one first.</p>` : ''}`;
  };
  // who works today, and what their gift and their apron are good for in this garden
  const staffHere = d =>
    `<div class="crew">${d.staff
      .map(
        (q, i) =>
          `<p style="--pc:${PC[i]}"><b>${q.name}.</b> ${q.gift}${LV.game ? '' : ` <span><i class="dot" style="background:${APRON[q.role]}"></i><b>${ROLES[q.role].name}.</b> ${q.apron}</span>`}</p>`,
      )
      .join('')}</div>`;
  // when to press the camera: the gardens differ most in this
  const whenHere = P =>
    P.when
      ? `<div class="quirk when">${ic('camera')}<p><b>The photo.</b> ${P.when}${friendsHere() && !/Wait for the/.test(P.when) ? ', except for the scarf trio' : ''}.</p></div>`
      : '';
  // something the pair decides before the gate opens: left and right on the plan page
  const choice = (P, d) => {
    if (!P.choice) return '';
    const said = P.choice.options.find(q => q[0] === d.choice)[1].replace(/\{(\d)\}/g, (_, i) => d.names[i]),
      side = k => (d.view ? '' : `<span class="arr" data-pick="${k}">${k < 0 ? '‹' : '›'}</span>`);
    return `<div class="pick"><span>${P.choice.question}</span>${side(-1)}<b>${said}</b>${side(1)}</div>`;
  };
  const opened = (d, inp) =>
    d.opened?.length
      ? `<div class="opened paper pop" style="animation-delay:${d.seen ? 0 : 2.2}s"><i style="background-image:url(${THUMB[d.opened[0]]})"></i><div><b>${LEVELS[d.opened[0]].name} is open!</b><span>${key(d.dev, 'y', inp)} Go and see</span></div></div>`
      : '';
  // and the page at the end of one: a big picture of what you made, and what it came to
  const dayOffResults = (d, inp) => {
    const S = d.S,
      T = GAMES[S.kind].tally(S),
      L = ([a, b], c = '') => `<div class="l ${c}"><span>${a}</span><span>${b}</span></div>`,
      late = d.seen ? 0 : 1;
    return `<div class="scrim" style="background:rgba(50,30,80,.3)"></div><div class="res"><div class="hd"><h1>${S.score >= LV.lantern ? 'Absolutely perfect' : S.score >= LV.stars[2] ? 'Just look at that' : T.title || 'What a lovely time'}</h1><div class="stars">${LV.stars.map((s, i) => `<span class="i pop ${S.score >= s ? '' : 'off'}" style="animation-delay:${0.5 + i * 0.28}s">${ICON.star}</span>`).join('')}${S.score >= LV.lantern ? `<span class="i pop" style="animation-delay:1.8s">${ICON.lantern}</span>` : ''}</div></div>
      <div class="mid"><div class="lcol"><div class="pola one pop"><img${d.pics[0] ? ` src="${d.pics[0]}"` : ''}><span>${T.caption || LV.name}</span>${T.patch || ''}</div></div>
      <div class="side">${opened(d, inp)}<div class="tally paper rise${T.roomy ? ' roomy' : ''}"><div class="big disp">${fmt(S.score)}</div><div style="margin:.3em 0 .5em;color:var(--soft);font-size:1.15em">${d.isBest ? 'Your best yet!' : `Best: ${fmt(d.best)}`}</div>${T.lines.map(q => L(q)).join('')}${T.left?.length ? L(['<b>Still on the table</b>', '']) + T.left.map(q => L(q, 'miss')).join('') : ''}${T.note ? `<p class="note">${T.note}</p>` : ''}</div></div></div>
      <div class="foot2 paper fade" style="animation-delay:${late * 2.4}s"><span>${key(d.dev, 'a', inp)} Again</span><span>${key(d.dev, 'y', inp)} ${d.garden ? 'Gardens' : 'Change the plan'}</span><span>${key(d.dev, 'b', inp)} Title</span></div></div>`;
  };
  /** The photo wall never loses a face or a name: with many pictures they get smaller until all of them fit. */
  const fitWall = () => {
    const wall = scr.querySelector('.wall'),
      a = wall?.firstElementChild,
      b = wall?.lastElementChild;
    if (!a) return;
    const em = parseFloat(getComputedStyle(wall).fontSize);
    for (let w = parseFloat(wall.style.getPropertyValue('--w')); w > 5; w -= 0.4) {
      wall.style.setProperty('--w', w + 'em');
      for (const q of wall.querySelectorAll('.pola > span:not(.i)')) {
        q.parentNode.classList.remove('two', 'three'); // three or four names on a small picture take two lines, or three
        q.parentNode.classList.toggle('two', q.scrollWidth > q.clientWidth);
        q.parentNode.classList.toggle('three', q.scrollHeight > q.clientHeight + 1);
      }
      if (b.offsetTop + b.offsetHeight - a.offsetTop <= wall.clientHeight - 1.8 * em + 1) break;
    }
  };
  addEventListener('resize', fitWall);
  const api = {
    root,
    scr,
    hud,
    get portraits() {
      return portraits;
    },
    set portraits(v) {
      portraits = v;
    },
    clear() {
      set('');
    },
    key,
    title(slots, inp) {
      set(
        `<div class="title fade"><div class="mark">${ICON.mark}</div><h1>The Fluff<br>Stop</h1><p>A hot-spring spa for very good animals</p></div>
      <div class="join">${slots.map((s, i) => `<div class="slot paper rise ${s ? 'on' : ''}" style="--pc:${PC[i]};animation-delay:${i * 0.1}s">${s ? `<span class="dot" style="background:${PC[i]};font-size:2em;margin:0"></span><div><b>Player ${i + 1} is in</b><span>${s === 'helper' ? 'A helper will join you' : inp.label(s)}</span></div>` : `<span class="bob">${key('g', 'a')}</span><div><b>Player ${i + 1}</b><span>Press A to join</span></div>`}</div>`).join('')}</div>
      <div class="howto paper rise">${key(slots.find(q => q && q !== 'helper') || (inp.padCount() ? 'g0' : 'k1'), 'x', inp)} How to play</div><button class="mv paper rise" data-saves>Move scores</button>
      <div class="hint">${api.muted ? (api.touch ? 'Sound is asleep: tap the screen once to wake it' : 'Sound is asleep: click the window once, or press Space, to wake it') : slots[0] && !slots[1] ? `Playing solo? Press ${key(slots[0], 'y', inp)} to bring a helper` : inp.padCount() ? `${inp.padCount()} controller${inp.padCount() > 1 ? 's' : ''} connected` : api.touch ? 'No controller found yet: tap the screen once, then press any button on it' : 'No controller found yet: press any button on it. Keyboard works too: F or J to join'}</div>`,
        'title',
      );
    },
    choose(ps, inp) {
      set(
        `<div class="toptitle disp">Who’s working today?</div>` +
          ps
            .map(
              (
                p,
                i,
              ) => `<div class="choose p${i}" style="--pc:${PC[i]}"><div class="paper rise"><h2>Player ${i + 1}<span style="font-size:.6em;font-family:'Zen Maru Gothic';font-weight:700;color:var(--soft)">${p.dev === 'helper' ? 'Helper' : `<i class="ear"></i>${inp.label(p.dev)}`}</span></h2>
        <div class="row ${p.row === 0 && !p.ready ? 'sel' : ''}"><small>Who</small><div class="v">${arr(i, 0, -1)}<span>${p.lookName}${p.cat ? `<i class="kin">${p.cat.tag}</i>` : ''}</span>${arr(i, 0, 1)}</div><p class="pro">${p.cat.text}</p><p class="con">${p.cat.but}</p><p class="tip">${p.cat.play}</p></div>
        <div class="row ${p.row === 1 && !p.ready ? 'sel' : ''}"><small>Apron</small><div class="v">${arr(i, 1, -1)}<span><span class="dot" style="background:${APRON[p.role]}"></span>${ROLES[p.role].name}</span>${arr(i, 1, 1)}</div><p>${ROLES[p.role].text}</p></div>
        ${p.ready ? `<div class="ready" data-c="${i},2,0">Ready!</div>` : `<div class="ready no" data-c="${i},2,0">${key(p.dev, 'a', inp)} Ready</div>`}</div></div>`,
            )
            .join('') +
          `<div class="hint">${ps.some(p => p.dev === 'helper') ? `Two of you? Press ${key('g', 'a')} on the second controller to take the helper’s place` : 'Different aprons suit different plans. Talk it over!'}</div>`,
        'choose',
      );
    },
    garden(d, inp) {
      // d.list: [{id, best, stars, open}], d.sel, d.total, d.fresh
      const q = d.list[d.sel];
      set(
        `<div class="scrim"></div><div class="toptitle disp">Which garden today?</div><div class="gardens">${d.list
          .map((g, i) => {
            const v = LEVELS[g.id];
            return `<div class="gcard paper rise ${i === d.sel ? 'sel' : ''} ${g.open ? '' : 'shut'}" data-g="${i}" style="animation-delay:${i * 0.07}s"><div class="gpic" style="background-image:url(${THUMB[g.id]})">${g.open ? (d.fresh?.includes(g.id) ? '<em>New!</em>' : '') + (v.game ? '<em class="off">Day off</em>' : '') : `<div class="lock"><b>${ic('star')} ${v.need}</b><span>${v.need - d.total} more star${v.need - d.total > 1 ? 's' : ''} to open</span></div>`}</div><h2>${v.card || v.name}</h2><p>${planOf(g.id).hook || v.line}</p><div class="gst">${v.stars.map((_, k) => ic('star', k < g.stars ? '' : 'off')).join('')}${g.lit ? ic('lantern') : ''}<span>${g.best ? fmt(g.best) : g.open ? (g.stars ? 'New rules' : 'Not played') : ''}</span></div></div>`;
          })
          .join('')}</div>
      <div class="gfoot paper"><p class="gt">${q.open ? LEVELS[q.id].tricks.map(k => `<span>${ic(TRICKS[k].icon)}<span><b>${TRICKS[k].name}${d.learnt.includes(k) ? '' : ' <em>new</em>'}</b> ${TRICKS[k].text}</span></span>`).join('') : 'Win stars in the gardens you have. Your best day in each one counts.'}</p><div class="dnav"><span>${key(d.dev, 'b', inp)} Back</span><span>${ic('star')} ${d.total} star${d.total === 1 ? '' : 's'} so far</span>${d.earned ? '' : `<span>${key(d.dev, 'x', inp)} ${d.all ? 'Lock gardens again' : 'Open all gardens'}</span>`}<span class="${q.open ? '' : 'dim'}">${key(d.dev, 'a', inp)} ${q.open ? 'Go here' : 'Still closed'}</span></div></div>`,
        'garden',
      );
    },
    curtain(say) {
      cur.innerHTML = say ? `<div><div class="mark">${ICON.mark}</div><p>${say}</p></div>` : cur.innerHTML;
      cur.classList.toggle('on', !!say);
    },
    veil(on, say = '', now = false) {
      veil.classList.toggle('now', now);
      veil.classList.toggle('on', on);
      if (on) veil.firstChild.textContent = say;
    },
    /** The garden plays by itself. d: { name, who: [names], go: what to do to start }, or null when somebody is there. */
    attract(d) {
      hud.classList.toggle('attract', (api.showing = !!d));
      att.classList.toggle('on', !!d);
      if (d) {
        att.querySelector('.adem span').textContent = d.name;
        att.querySelector('.ago').textContent = d.go;
        tags.forEach((t, i) => (t.textContent = d.who[i]));
      }
      api.attractSay('');
      api.attractEnd(null);
    },
    attractSay(text) {
      const c = att.querySelector('.acap');
      if (c._t === text) return;
      c._t = text;
      c.classList.toggle('on', !!text);
      if (text) c.textContent = text; // an old line keeps its words while it fades
    },
    attractEnd(d) {
      att.querySelector('.aend').innerHTML = d
        ? `<h1 class="pop">${['One star', 'Two stars', 'Three stars', 'Four stars'][d.stars - 1]}!</h1><div class="stars">${LV.stars.map((s, i) => `<span class="i pop ${i < d.stars ? '' : 'off'}" style="animation-delay:${0.25 + i * 0.22}s">${ICON.star}</span>`).join('')}</div>`
        : '';
    },
    plan(d, inp) {
      if (LV.page) return set(dayOffPlan(d, inp), 'plan');
      const g = d.book.slice(0, Math.max(12, (friendsHere()?.at.at(-1) ?? 0) + SIZE)),
        P = planHere(),
        rows = P.rows?.(d.book), // a garden can draw its guest list its own way: [['0:40', guests]]
        kinds = Object.entries(SPECIES)
          .map(
            ([k, s]) =>
              `<div class="quirk">${por(k, 0)}<p>${planHere().kinds?.[k] || (LV.tricks.includes('dryer') && s.warmAir) || s.quirk}</p></div>`,
          )
          .join(''),
        plain = g.every(q => !q[3] && !q[4]), // everybody just wants a bath: nothing to say about it
        under = !rows && LV.tricks.length > 1; // with that much to say about the plan, the animals go below the guest list
      set(
        `<div class="scrim"></div><div class="book paper rise"><div class="pages"><div><h2>${LV.name}: ${d.mode === 'regulars' ? 'the regulars' : 'drop-ins'}</h2><p class="sub">${d.mode === 'regulars' ? 'The same guests, in the same order, every time. Made for perfecting.' : `Drop-in day ${d.seed}. Replay it as often as you like, or switch twice for new guests.`}</p>
      ${rows ? `<div class="rows">${rows.map(([t, who]) => `<div><b>${t}</b>${who.map(q => por(q[0], q[1])).join('')}</div>`).join('')}</div>` : guestList(g, plain)}${under ? `<div class="kinds">${kinds}</div>` : ''}</div>
      <div><h2>${P.words ? 'The plan' : 'How a visit goes'}</h2>${P.words ? `<p class="words">“${P.words}”</p>` : ''}${choice(P, d)}<div class="steps" style="margin-top:.8em">${(P.visit || VISIT()).map(([i, t]) => `<div>${ic(i)}${t}</div>`).join('<em>›</em>')}</div>
      ${whenHere(P)}${LV.tricks.map(k => `<div class="quirk twist">${ic(TRICKS[k].icon)}<p><b>${TRICKS[k].name}.</b> ${TRICKS[k].text} ${TRICKS[k].late || ''}</p></div>`).join('')}${under ? '' : kinds}
      <div class="goals">${LV.stars.map(s => `<span>${ic('star', d.best >= s ? '' : 'off')} ${fmt(s)}</span>`).join('')}<span>${ic('lantern', d.lit ? '' : 'off')} ${fmt(LV.lantern)}</span></div></div></div>${staffHere(d)}
      <div class="foot"><span>${d.view ? '' : key(d.dev, 'x', inp)} ${d.view ? '' : 'Switch to '} ${d.view ? '' : d.mode === 'regulars' ? 'drop-ins' : 'the regulars'}</span>${d.view ? '' : `<span>${key(d.dev, 'y', inp)} How to play</span>`}<span>${d.best ? `Best day so far: <b>${fmt(d.best)}</b>` : d.kept ? 'New rules: no best day yet' : 'No best day yet'}</span><span class="go">${d.view ? `${key(d.dev, 'b', inp)} Back` : `${key(d.dev, 'a', inp)} Open the gate`}</span></div></div>`,
        'plan',
      );
    },
    demo(d, inp) {
      // caption, step dots and (at the end) the star goals
      const B = d.beats[d.beat],
        txt = B.p.replace(/\{(\w)\}/g, (_, b) => key(d.dev, b, inp)),
        nav = `<div class="dnav"><span>${key(d.dev, 'b', inp)} ${d.beat === d.beats.length - 1 ? 'Close' : 'Skip'}</span><span class="dots">${d.beats.map((_, i) => `<i class="${i === d.beat ? 'on' : i < d.beat ? 'was' : ''}"></i>`).join('')}</span><span>${key(d.dev, 'a', inp)} ${d.beat === d.beats.length - 1 ? d.next : 'Next'}</span></div>`;
      const goal = (n, s, i) =>
        `<div class="pop" style="animation-delay:${0.35 + i * 0.22}s"><span class="i">${ICON[n]}</span><b>${fmt(s)}</b></div>`;
      set(
        B.end
          ? `<div class="scrim fade" style="background:rgba(50,30,80,.42)"></div><div class="dend paper rise"><h2>${B.t}</h2><div class="dgoals">${LV.stars.map((s, i) => goal('star', s, i)).join('')}</div>
        <p>In ${LV.name}, score ${fmt(LV.stars[3])} points before the lanterns light to fill all four stars. You can’t lose: guests never storm out, and your first star only takes ${fmt(LV.stars[0])}.</p><p><b>${txt}</b></p><p class="lan"><span class="i">${ICON.lantern}</span><span>Want more? ${fmt(LV.lantern)} lights the golden lantern.${d.score >= LV.stars[3] ? ` The day you just watched scored ${fmt(d.score)}.` : ''}</span></p>${nav}</div>`
          : `<div class="dcap paper"><div class="dtxt fade"><h2>${B.t}</h2><p>${txt}</p></div>${nav}</div>`,
        'demo' + d.beat,
      );
      hud.className =
        'hud demo ' +
        B.hud
          .split(' ')
          .filter(Boolean)
          .map(k => 'd-' + k)
          .join(' ') +
        (d.fresh ? ' n-' + d.fresh : '');
    },
    learnt(d, inp) {
      set(
        `<div class="scrim fade" style="background:rgba(50,30,80,.42)"></div><div class="dend paper rise"><h2>You’re ready!</h2>${d.lesson ? `<div class="gt">${LV.tricks.map(k => `<span>${ic(TRICKS[k].icon)}<span><b>${TRICKS[k].name}</b> ${TRICKS[k].late || TRICKS[k].text}</span></span>`).join('')}</div>` : ''}${d.lesson ? '' : `<p>In a real day the lanterns light after four minutes. Guests come at your pace. ${planHere().hook || ''}</p>`}${d.stars ? '' : `<p>Aim for ${fmt(LV.stars[0])} points and your first star.</p>`}<div class="dnav"><span>${key(d.dev, 'x', inp)} ${d.lesson ? 'Try again' : 'Practice again'}</span><span>${key(d.dev, 'a', inp)} Plan a real day</span></div></div>`,
        'learnt',
      );
    },
    demoOff() {
      hud.className = 'hud';
      set('');
    },
    pause(d, inp) {
      set(
        `<div class="scrim"></div><div class="menu paper pop"><h2>${d.title}</h2>${d.items.map((o, i) => `<div class="o ${i === d.sel ? 'sel' : ''}" data-i="${i}"><span>${o[0]}</span><span>${o[1] ?? ''}</span></div>`).join('')}<p>${d.note || ''}</p><div class="mnav">${inp.isPad(d.dev) ? `<span>${key(d.dev, 'a', inp)} Select</span><span>${key(d.dev, 'b', inp)} ${d.back ? 'Back' : 'Keep going'}</span>` : '<span><kbd>↑</kbd><kbd>↓</kbd> Move</span><span><kbd>Enter</kbd> Select</span><span><kbd>Esc</kbd> ' + (d.back ? 'Back' : 'Keep going') + '</span>'}</div></div>`,
        'pause',
      );
    },
    report(d, q, inp) {
      // for reading out or photographing: was it us, or something outside the page?
      const t = s => (s < 0 ? 'menu' : clock(s));
      set(
        `<div class="scrim"></div><div class="menu paper rep"><h2>Smoothness report</h2>${d.fps || d.most < 55 ? `<p><b>${d.fps ? `${d.fps} frames a second while playing, ${(d.late * 100).toFixed(1)}% missed their turn. ` : ''}${d.most < 55 ? `This screen or browser only gives ${d.most} a second: look for Low Power Mode, or the screen’s refresh rate. ` : ''}</b></p>` : ''}<p>${d.n ? `${d.n} hitch${d.n > 1 ? 'es' : ''} longer than a tenth of a second in ${d.minutes < 1.5 ? 'the last minute' : Math.round(d.minutes) + ' minutes'}. ${d.own * 2 > d.n ? 'Most were the game’s own work.' : 'In most of them the game’s own code was quick, so the wait was in the graphics, the browser or the screen.'}` : 'No hitches noted since the game loaded.'}</p>
      ${d.rows.length ? `<table><tr><th>Day clock</th><th>Pause</th><th>Game code</th><th>Just before</th></tr>${d.rows.map(r => `<tr><td>${t(r.at)}</td><td>${r.gap} ms</td><td>${r.own} ms${r.part ? ' ' + r.part : ''}</td><td>${r.did || '–'}</td></tr>`).join('')}</table>` : ''}
      <p class="fine">${d.look} picture${d.auto ? ' on Auto' : ', set by hand'}, ${d.size}${d.tier ? `, sharpness lowered ${d.tier}` : ''}${d.extras === 1 ? ', beams off' : d.extras === 0 ? ', reflections and soft shadows off' : ''}${d.tried ? `, ${d.tried} ms at the gate` : ''}. ${Math.round(d.tris / 1000)}k triangles, ${d.calls} draws.<br>${d.gpu.replace(/</g, '')}</p><div class="mnav"><span>${key(q.dev, 'b', inp)} Back</span></div></div>`,
        'report',
      );
    },
    banner(a, b) {
      over.innerHTML = a ? `<div class="banner"><h1 class="pop">${a}</h1><p class="fade">${b || ''}</p></div>` : '';
    },
    flash(v) {
      flash.style.opacity = v;
    },
    results(d, inp) {
      if (d.S.kind) return set(dayOffResults(d, inp), 'results');
      const S = d.S,
        n = S.served.length,
        sum = k =>
          S.served.reduce((a, g) => a + (g.parts[k] || 0), 0) + S.photos.reduce((a, p) => a + (p.more?.[k] || 0), 0),
        stf = S.photos.reduce((a, p) => a + p.bonus, 0);
      const V = reviewDay(S, LV);
      const L = (a, b, c = '') => `<div class="l ${c}"><span>${a}</span><span>${b}</span></div>`;
      const prize = p => planHere().album?.(p);
      const many = S.photos.length,
        rain = S.leftovers.length > 0, // these take a row of their own
        w = many > 12 ? 9.2 : many > 8 ? (rain ? 9.2 : 11) : many > 6 ? (rain ? 10.4 : 12.5) : 16;
      const main =
        d.tab === 0
          ? `<div class="lcol"><div class="wall" style="--w:${w}em">${S.photos.map((p, i) => `<div class="pola pop${prize(p) ? ' prize' : ''}" style="transform:rotate(${((i * 37) % 9) - 4}deg);animation-delay:${0.15 + i * 0.09}s"><img src="${d.pics[i] || ''}"><span>${p.guests.map(g => g.name).join(', ')}</span>${prize(p) ? ic(prize(p), 'badge') : ''}</div>`).join('') || '<h2 class="pola" style="padding:1.5em">No photos today. Tomorrow!</h2>'}</div>${
              S.leftovers.length
                ? `<div class="rain paper rise"><h3>${S.leftovers.length === 1 ? 'One rain check' : `${S.leftovers.length} rain checks`} for tomorrow</h3>${S.leftovers
                    .slice(0, 3)
                    .map(
                      (g, i) =>
                        `<div>${por(g.species, g.variant)}<p><b>${g.name}</b> ${rainLines(S.leftovers)[i]}</p></div>`,
                    )
                    .join('')}${
                    S.leftovers.length > 3
                      ? `<p class="more">${S.leftovers
                          .slice(3)
                          .map(g => g.name)
                          .join(', ')
                          .replace(/, ([^,]*)$/, ' and $1')} had cocoa on the porch.</p>`
                      : ''
                  }</div>`
                : ''
            }</div>
        <div class="side">${opened(d, inp)}<div class="tally paper rise"><div class="big disp">${fmt(S.score)}</div><div style="margin:.3em 0 .5em;color:var(--soft);font-size:1.15em">${d.isBest ? 'Your best day yet!' : `Best day: ${fmt(d.best)}`}</div>
        ${L(`${n} happy guest${n === 1 ? '' : 's'}`, fmt(sum('base')))}${Object.entries(partLabels())
          .filter(([k]) => sum(k))
          .map(([k, t]) => L(t, '+' + fmt(sum(k))))
          .join(
            '',
          )}${stf ? L('Both of you in a picture', '+' + fmt(stf)) : ''}${(planHere().results?.(S) || []).map(q => L(...q)).join('')}${S.players.map((p, i) => (p.gift?.n && gave(p) ? L(`<span class="dot" style="background:${PC[i]}"></span>${TRAITS[p.trait].name}’s ${forWhat(p)}`, gave(p), 'gv') : '')).join('')}<hr>
        ${V.next ? `<div class="nx"><b>${V.next}</b>${V.slow ? `<p>${V.slow}</p>` : ''}</div>` : ''}${V.missed ? `<p class="ex">${V.missed}</p>` : ''}</div></div>`
          : `<div class="tl paper fade"><h2>The day, guest by guest</h2><div class="lg"><span><i style="background:#dcc7a4"></i>Waiting</span><span><i style="background:#4fc9c4"></i>Soaking (scent colour)</span><span><i style="background:repeating-linear-gradient(115deg,#fff 0 .3em,#ff7a6b .3em .6em)"></i>Ready, still in the pool</span><span><i style="background:#8fb8e8"></i>Wet, until dry</span><span><i style="background:#ff9fc0"></i>Dry, until photo</span></div>
        ${S.served
          .slice(0, 22)
          .map(g => {
            const T = S.dayLength,
              seg = (a, b, c) =>
                a == null || b == null || b <= a
                  ? ''
                  : `<i style="left:${(a / T) * 100}%;width:${((b - a) / T) * 100}%;background:${c}"></i>`;
            return `<div class="r"><b>${g.name}</b><div class="bar">${seg(g.arrive, g.soak, '#dcc7a4')}${seg(g.soak, g.ready, g.scent ? SCENT[g.scent].color : '#4fc9c4')}${seg(g.ready, g.out, 'repeating-linear-gradient(115deg,#fff 0 .3em,#ff7a6b .3em .6em)')}${seg(g.out, g.dry1, '#8fb8e8')}${seg(g.dry1, g.photo, '#ff9fc0')}</div><span style="text-align:right">${g.pts}</span></div>`;
          })
          .join('')}
        <div style="display:flex;gap:2.5em;margin-top:.8em;border-top:.14em dashed var(--line);padding-top:.6em">${S.players.map((p, i) => `<span><span class="dot" style="background:${PC[i]}"></span><b>${p.trait ? TRAITS[p.trait].name + ', ' : ''}${ROLES[p.role].name}</b>: ${p.stats.fizz} fizz, ${p.stats.crowns} crowns, ${p.stats.dried} dried, ${p.stats.pets} pets, ${p.stats.tosses} tosses</span>`).join('')}<span>High paws: ${S.hipaws}${S.golds ? `, golden: ${S.golds}` : ''}</span></div></div>`;
      set(
        `<div class="scrim" style="background:rgba(50,30,80,.3)"></div><div class="res"><div class="hd"><h1>${S.score >= LV.lantern ? 'A legendary day' : S.score >= LV.stars[2] ? 'What a lovely day' : 'Lanterns lit, day done'}</h1><div class="stars">${LV.stars.map((s, i) => `<span class="i pop ${S.score >= s ? '' : 'off'}" style="animation-delay:${0.5 + i * 0.28}s">${ICON.star}</span>`).join('')}${S.score >= LV.lantern ? `<span class="i pop" style="animation-delay:1.8s">${ICON.lantern}</span>` : ''}</div></div><div class="mid">${main}</div>
      <div class="foot2 paper fade" style="animation-delay:${d.tab || d.seen ? 0 : 2.8}s"><span>${key(d.dev, 'a', inp)} Same day again</span><span>${key(d.dev, 'x', inp)} ${d.tab ? 'Photos' : 'Review the day'}</span><span>${key(d.dev, 'y', inp)} ${d.garden ? 'Gardens' : 'Change the plan'}</span><span>${key(d.dev, 'b', inp)} Title</span></div></div>`,
        'results',
      );
      fitWall();
    },
  };
  // laptops have a mouse too: menu rows and anything with a button picture can be clicked
  api.onSaves = api.onGarden = api.onPick = api.onButton = api.onHover = api.onChoose = api.onDecide = () => {};
  api.touch =
    matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  const wake = el('<div class="wake paper">Controller gone quiet? <b>Tap the screen once</b> to wake it.</div>');
  root.append(wake);
  api.wake = v => wake.classList.toggle('on', v);
  api.heard = (i, v) => scr.querySelector(`.choose.p${i} .ear`)?.classList.toggle('on', v);
  scr.addEventListener('click', e => {
    if (e.target.closest('[data-saves]')) return api.onSaves();
    const o = e.target.closest('.o');
    if (o) return api.onPick(+o.dataset.i);
    const gd = e.target.closest('[data-g]');
    if (gd) return api.onGarden(+gd.dataset.g);
    const pk = e.target.closest('[data-pick]');
    if (pk) return api.onDecide(+pk.dataset.pick);
    const c = e.target.closest('[data-c]');
    if (c) return api.onChoose(...c.dataset.c.split(',').map(Number));
    const k = e.target.closest('span:has(>.key),div:has(>.key),.slot')?.querySelector('.key');
    if (k) api.onButton(k.dataset.d, k.dataset.b);
  });
  scr.addEventListener('mousemove', e => {
    const o = e.target.closest('.o');
    if (o && (e.movementX || e.movementY)) api.onHover(+o.dataset.i);
  });
  /* ---- HUD ---- */
  hud.innerHTML = `<div class="clock"><svg viewBox="0 0 200 100"><path d="M14 92A86 86 0 0 1 186 92" fill="none" stroke="#fff8ec" stroke-width="13" stroke-linecap="round" opacity=".9"/><g id="marks"></g><path id="arc" d="M14 92A86 86 0 0 1 186 92" fill="none" stroke="#ffb45c" stroke-width="7" stroke-linecap="round" pathLength="100" stroke-dasharray="0 200"/><g id="sun"><circle r="15" fill="#ffd95e" stroke="#e8923e" stroke-width="3"/><g id="lan" opacity="0"><rect x="-9" y="-11" width="18" height="22" rx="7" fill="#ff9a4d" stroke="#8a5232" stroke-width="2.5"/></g></g><text id="tm" x="100" y="86" text-anchor="middle" font-size="31" font-family="Mochiy Pop One" fill="#4a2c22" stroke="#fff8ec" stroke-width="7" paint-order="stroke" stroke-linejoin="round"></text></svg></div>
   <div class="score paper"><div class="n disp">0</div><div class="sbar"></div><div class="pace"></div></div><div class="orders"></div><div class="polas"></div><div class="ask"></div><div class="pawm"><div class="pr"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="f" cx="22" cy="22" r="19" pathLength="100" stroke-dasharray="0 200"/></svg><span></span><i class="gs">${ICON.star}</i></div><b></b></div><div id="lay"></div>`;
  const $ = q => hud.querySelector(q),
    lay = $('#lay'),
    orders = $('.orders'),
    cards = new Map(),
    bubs = new Map(),
    floats = [],
    tags = [0, 1].map(i => {
      const t = el(`<div class="tag" style="--pc:${PC[i]}">P${i + 1}</div>`);
      lay.append(t);
      return t;
    });
  const prompts = [0, 1].map(i => {
    const p = el(`<div class="prompt" style="--pc:${PC[i]}"></div>`);
    lay.append(p);
    return { el: p, html: '', uses: {} };
  });
  // the big ring over whatever you are working on
  const dials = [0, 1].map(i => {
    const e = el(
      `<div class="dial" style="--pc:${PC[i]}"><div class="face"><svg viewBox="0 0 100 100"><circle class="bk" cx="50" cy="50" r="44"/><circle class="fg" cx="50" cy="50" r="44" pathLength="100" stroke-dasharray="0 200"/></svg><div class="in"></div></div><b></b></div>`,
    );
    lay.append(e);
    return {
      el: e,
      face: e.querySelector('.face'),
      fg: e.querySelector('.fg'),
      inn: e.querySelector('.in'),
      b: e.querySelector('b'),
      icon: '',
      word: '',
      p: -1,
      on: false,
      off: 0,
      at: null,
    };
  });
  api.beat = (i, strong) =>
    dials[i].face.animate([{ transform: `scale(${strong ? 1.24 : 1.13})` }, { transform: 'scale(1)' }], {
      duration: 190,
      easing: 'ease-out',
    });
  api.paused = i => (dials[i].halt = true);
  function drawDials(S, dt, project, out, devs) {
    const taken = new Set();
    S.players.forEach((p, i) => {
      const d = dials[i],
        w = p.work;
      if (w) {
        const kind = w.kind,
          m = kind === 'press' ? S.mortars[w.i] : kind === 'weave' ? S.benches[w.i] : null,
          icon =
            w.icon ||
            m?.item ||
            (kind === 'ask' && (w.t.icon || ASKED[w.t.act] || 'paw')) ||
            { towel: 'towel', brush: 'brush', mop: 'foam', wake: 'zzz', pet: 'heart' }[kind];
        d.over = kind === 'press' || kind === 'mop' ? 'm' + w.i : kind === 'weave' ? 'b' + w.i : w.g;
        taken.add(d.over);
        if (kind === 'wake') S.pools[w.i].seats.forEach(id => taken.add(id));
        if (!d.on) {
          d.on = true;
          d.halt = false;
          d.asked = kind === 'ask';
          d.low = d.asked || w.low;
          d.cls = (devs[i] === 'helper' ? ' mate' : '') + (d.low ? ' asks' : '');
          d.el.className = 'dial on' + d.cls;
          d.em = parseFloat(getComputedStyle(d.el).fontSize);
        }
        if (d.icon !== icon) {
          d.icon = icon;
          d.inn.innerHTML = ICON[icon] || '';
          d.inn.style.background = TINT[icon] || '#ffd3dc';
        }
        const word = BUSY[kind] || planHere().busy?.[kind] || '';
        if (d.word !== word) d.b.textContent = d.word = word;
        // a question's ring stands low, in front of what you are deciding about
        d.at = [
          w.x,
          w.y
            ? w.y
            : d.low
              ? 0.35
              : kind === 'press' || kind === 'weave' || kind === 'mop'
                ? 2.55
                : kind === 'wake'
                  ? 2
                  : 2.6,
          w.low ? p.z + 1.3 : d.asked ? Math.max(w.z, p.z) : w.z,
        ];
        d.off = 0.6;
      } else if (d.on) {
        d.on = false;
        d.el.className = (d.halt ? 'dial halt' : 'dial done') + (d.low ? ' asks' : '');
        d.b.textContent = d.word = d.asked ? (d.halt ? 'Not yet' : '') : d.halt ? 'Paused' : 'Done!';
      } else if (d.off > 0) d.off -= dt;
      const q = Math.round(Math.min(1, w || d.halt ? p.workP : 1) * 200) / 2;
      if (d.p !== q && d.off > 0) {
        d.p = q;
        d.fg.setAttribute('stroke-dasharray', `${q} 200`);
      }
      if (!w && d.off > 0) taken.add(d.over); // the next want waits until this one has had its moment
      d.el.style.display = d.off > 0 ? '' : 'none';
      if (d.off > 0) {
        project(...d.at, out);
        d.el.style.transform = `translate(${out.x.toFixed(1)}px,${out.y.toFixed(1)}px)`;
        d.x = out.x;
        d.y = out.y;
      }
    });
    return taken;
  }
  let shown = 0;
  const place = (e, x, y, s = 1) => {
    e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(3)})`;
  };
  const goals = () => {
    $('.sbar').innerHTML =
      `<i></i>${LV.stars.map(s => `<span class="i" data-s="${s}" style="left:${(s / LV.lantern) * 100}%">${ICON.star}</span>`).join('')}<span class="i" data-s="${LV.lantern}" style="left:100%">${ICON.lantern}</span>`;
    const n = LV.theme === 'night',
      c = $('#sun circle');
    c.setAttribute('fill', n ? '#f6f3ff' : '#ffd95e');
    c.setAttribute('stroke', n ? '#8f86c9' : '#e8923e');
    $('#arc').setAttribute('stroke', n ? '#a99cf0' : '#ffb45c');
  };
  goals();
  const tips = [0, 1].map(i => {
      const e = el(`<div class="tip" style="--pc:${PC[i]}"></div>`);
      lay.append(e);
      return e;
    }),
    ask = $('.ask');
  let askHtml = '';
  // what next: a pill under the player and an arrow over the place. The small reminder of the button sits beside the score.
  api.tips = [null, null];
  api.asking = h => {
    if (h !== askHtml) {
      askHtml = h;
      ask.innerHTML = h;
      ask.style.display = h ? 'flex' : 'none';
    }
  };
  api.resetHud = () => {
    goals();
    shown = -1;
    api._sb = api._st = null;
    api.lastCall(-1);
    call.classList.remove('on');
    api._pw = null;
    api.tips = [null, null];
    for (const c of cards.values()) c.el.remove();
    cards.clear();
    for (const b of bubs.values()) b.el.remove();
    bubs.clear();
    for (const q of pins.values()) q.el.remove();
    pins.clear();
    api.board('');
    floats.forEach(f => f.el.remove());
    floats.length = 0;
    $('.polas').innerHTML = '';
    $('.pace').textContent = '';
  };
  // the practice coach: one card, plus arrows over the places it is talking about
  const card = el('<div class="coach paper"></div>'),
    arrows = [];
  hud.append(card);
  let coachHtml = '',
    marks = null,
    asks = '';
  api.coaching = v => {
    marks = v ? marks || [] : null;
    if (!v) {
      coachHtml = card.innerHTML = '';
      arrows.forEach(a => (a.style.display = 'none'));
    }
    hud.className = v ? 'hud prac' : 'hud';
  };
  api.coach = (n, d, inp) => {
    marks = n.marks;
    asks = n.key;
    const T = s =>
      s.replace(/\{(\w)\}/g, (_, b) =>
        b === 'm'
          ? inp.isPad(d.dev)
            ? 'the left stick'
            : d.dev === 'k2'
              ? 'the arrow keys'
              : 'W A S D'
          : key(d.dev, b, inp),
      );
    const x = `<h2>${n.title}</h2><p>${T(n.text)}</p>${n.lines ? `<div class="cl">${n.lines.map(q => `<div>${por(q.species, q.variant)}<span>${T(q.text)}</span></div>`).join('')}</div>` : ''}<div class="dnav"><span class="dots">${Array.from({ length: d.total }, (_, i) => `<i class="${i === d.step ? 'on' : i < d.step ? 'was' : ''}"></i>`).join('')}</span><span class="sk">${inp.isPad(d.dev) ? 'Menu button' : inp.glyph(d.dev, 'a') === 'J' ? 'Enter' : 'Esc'}: pause or skip</span></div>`;
    if (x !== coachHtml) {
      const same = card.querySelector('h2')?.textContent === n.title;
      coachHtml = card.innerHTML = x;
      if (!same) {
        card.classList.remove('new');
        void card.offsetWidth;
        card.classList.add('new');
      }
    }
  };
  // the last minute: the clock grows and glows, and so does the edge of the screen; the last ten seconds count down large
  const glow = el('<div class="lastglow"></div>'),
    call = el('<div class="callout paper"></div>'),
    big = el('<div class="count disp"></div>');
  hud.prepend(glow);
  hud.append(call, big);
  let callT = 0,
    lc = '';
  api.lastCall = left => {
    const k = left < 0 ? '' : left <= 10 ? 'soon' : 'on',
      c = $('.clock');
    if (k !== lc) {
      lc = k;
      c.classList.toggle('last', !!k);
      c.classList.toggle('soon', k === 'soon');
      glow.className = 'lastglow ' + k;
    }
    const n = k === 'soon' && left > 0 ? Math.ceil(left) : '';
    if (big._n !== n) {
      big._n = n;
      big.textContent = n;
      big.classList.remove('hit');
      void big.offsetWidth;
      if (n) big.classList.add('hit');
    }
  };
  /** Takes a callout away early, if it is still this one. */
  api.calledOff = icon => api._called === icon && call.classList.remove('on');
  api.calling = () => call.classList.contains('on');
  api.callout = (icon, title, text, secs = 5) => {
    api._called = icon;
    call.innerHTML = `${ic(icon)}<div><b>${title}</b><p>${text}</p></div>`;
    call.classList.remove('on');
    void call.offsetWidth;
    call.classList.add('on');
    clearTimeout(callT);
    callT = setTimeout(() => call.classList.remove('on'), secs * 1000);
  };
  const FLAT = { floor: 0.55, mat: 0.6, spot: 0.6, pool: 0.8, pour: 0.8, takeFloor: 0.8 }; // things that lie on the ground: point right at them, not above
  const drawMarks = (S, project, out, marks) => {
    marks.forEach((m, i) => {
      const a = (arrows[i] ||= (() => {
        const e = el(
          '<div class="arw"><svg viewBox="0 0 40 46"><path d="M14 4h12v18h10L20 42 4 22h10z" stroke="#fff8ec" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/></svg></div>',
        );
        lay.append(e);
        return e;
      })());
      const at = r => S.guests.find(g => Math.hypot(g.x - m.x, g.z - m.z) < r),
        g = m.guest
          ? at(0.12)
          : m.act === 'pool'
            ? S.guests.find(g => g.state === 'ready' && Math.hypot(g.x - m.x, g.z - m.z) < 1.6)
            : null;
      // clear of the sign over a guest's head. In the water with no sign there, a good deal lower
      const over =
        g &&
        (g.state === 'wait'
          ? 1.35
          : g.aboard
            ? 1.6
            : g.state === 'ready' && planHere().bubble?.(S, g) === false
              ? 1.9
              : 3);
      project(m.x, over || (FLAT[m.act || 'floor'] ?? 1.55), m.z, out);
      a.style.display = '';
      a.style.transform = `translate(${out.x.toFixed(1)}px,${out.y.toFixed(1)}px)`;
      a.style.setProperty('--ac', m.p < 0 ? '#ffc93c' : PC[m.p]);
    });
    for (let i = marks.length; i < arrows.length; i++) arrows[i].style.display = 'none';
  };
  api.closing = v => hud.classList.toggle('closing', v);
  api.showHud = v => {
    hud.style.display = v ? '' : 'none';
  };
  api.used = (p, act) => {
    if (marks) return;
    const u = prompts[p].uses;
    u[act] = (u[act] || 0) + 1;
  };
  api.hints = true;
  const bubble = id => {
    let b = bubs.get(id);
    if (!b) {
      b = {
        el: el(
          `<div class="bub"><div class="pill"><div class="ico"><svg class="ring" viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" fill="none" stroke="#5fbf7a" stroke-width="4.5" stroke-linecap="round" pathLength="100" stroke-dasharray="0 200"/></svg><div class="in"></div></div><span class="tx" style="display:none"></span></div><div class="hs"></div></div>`,
        ),
        icon: '',
        hs: -1,
        s: 0,
        seen: 0,
      };
      b.c = b.el.querySelector('circle');
      b.inn = b.el.querySelector('.in');
      b.tx = b.el.querySelector('.tx');
      b.text = '';
      b.h = b.el.querySelector('.hs');
      lay.append(b.el);
      bubs.set(id, b);
    }
    return b;
  };
  // crowns that are getting thirsty, wherever they are
  const droopy = (S, put) => {
    const one = (id, it, x, y, z) => {
      if (it?.kind !== 'crown') return;
      const k = (it.age || 0) / RULES.wilt;
      if (it.wilt) put(id, x, y, z, 'wilt', 0, '', 0, '', 'Dip in a pool');
      else if (k > 0.5) put(id, x, y, z, 'wilt', 1 - k, 'small', 0, '#ff7a4d');
    };
    S.players.forEach((p, i) => one('cp' + i, p.item, p.x, 2.15, p.z));
    S.tables.forEach((q, i) => one('ct' + i, q, api.L.tables[i].x, 1.35, api.L.tables[i].z));
    S.floor.forEach(f => one('cf' + f.id, f.item, f.x, 0.8, f.z));
    S.belts.forEach((B, i) => B.forEach(q => one('cb' + q.id, q.item, q.x, 1.2, api.L.belts[i].z)));
    S.benches.forEach((m, i) => {
      if (m.done && m.late > RULES.wilt * 0.5)
        put(
          'b' + i,
          api.L.benches[i].x,
          1.35,
          api.L.benches[i].z,
          'wilt',
          Math.max(0, 1 - m.late / RULES.wilt),
          'small',
          0,
          '#ff7a4d',
        );
    });
  };
  // little signs that stand in the world on a day off. Call pin every frame it should show; it goes when you stop
  const pins = new Map();
  api.pin = (id, x, y, z, html, cls = '') => {
    let q = pins.get(id);
    if (!q) {
      q = { el: el('<div class="pin"><div></div></div>'), html: '', cls: '' };
      q.inn = q.el.firstChild;
      lay.append(q.el);
      pins.set(id, q);
    }
    Object.assign(q, { x, y, z, on: 2 });
    if (q.html !== html) q.inn.innerHTML = q.html = html;
    if (q.cls !== cls) q.el.className = 'pin ' + (q.cls = cls);
  };
  const drawPins = (project, out) => {
    for (const [id, q] of pins) {
      if (--q.on < 0) {
        q.el.remove();
        pins.delete(id);
        continue;
      }
      project(q.x, q.y, q.z, out);
      q.el.style.transform = `translate(${out.x.toFixed(1)}px,${out.y.toFixed(1)}px)`;
    }
  };
  // and one line at the top, where the order cards would be
  const board = el('<div class="board paper"></div>');
  board.style.display = 'none';
  hud.append(board);
  api.board = html => {
    if (board._h === html) return;
    board._h = html;
    board.innerHTML = html;
    board.style.display = html ? '' : 'none';
  };
  let frame = 0,
    hs = 1; // on small screens (tablets) the whole display is drawn larger
  const who = (S, g) =>
    g.state === 'follow' || g.state === 'out'
      ? g.leader
      : S.players.findIndex(
          p =>
            !p.work &&
            ((p.target?.kind === 'guest' && p.target.i === g.id) ||
              (p.xtarget?.kind === 'guest' && p.xtarget.i === g.id)),
        );
  const fit = () => {
    hs = Math.max(1, Math.min(1.35, 14.5 / parseFloat(root.style.fontSize)));
    hud.style.fontSize = hs + 'em';
  };
  addEventListener('resize', fit);
  fit();
  api.names = a =>
    tags.forEach((t, i) => {
      t.textContent = a[i] ? `P${i + 1} ${a[i]}` : `P${i + 1}`;
    });
  // project(x,y,z,out) -> screen px
  api.updateHud = (S, dt, project, inp, devs, heights, best) => {
    frame++;
    const out = (api._o ||= { x: 0, y: 0 });
    const W = innerWidth,
      H = innerHeight;
    const step = Math.round(S.t01 * 480);
    if (api._st !== step) {
      api._st = step;
      const a = Math.PI * (1 - S.t01);
      $('#sun').setAttribute('transform', `translate(${100 + 86 * Math.cos(a)} ${92 - 86 * Math.sin(a)})`);
      $('#arc').setAttribute('stroke-dasharray', `${S.t01 * 100} 200`);
      $('#lan').setAttribute('opacity', S.t01 > 0.85 ? 1 : 0);
    }
    // times of day that this garden's plan is about stand on the clock as thicker pieces
    const spells = planHere().dial?.(S) || [],
      ms = spells.join();
    if (api._ms !== ms) {
      api._ms = ms;
      const piece = ([a, b], c, w) =>
        `<path d="M14 92A86 86 0 0 1 186 92" fill="none" stroke="${c}" stroke-width="${w}" pathLength="100" stroke-dasharray="0 ${a * 100} ${(b - a) * 100} 200"/>`;
      $('#marks').innerHTML = spells.map(q => piece(q, '#8a5232', 24) + piece(q, '#ffd23e', 18)).join('');
    }
    const tm = clock(Math.max(0, Math.ceil(S.dayLength - S.time)));
    if (api._tm !== tm) $('#tm').textContent = api._tm = tm;
    if (shown < 0) {
      shown = S.score;
      $('.score .n').textContent = fmt(shown);
      $('.sbar i').style.width = Math.min(100, (shown / LV.lantern) * 100) + '%';
    }
    if (shown !== S.score) {
      shown += Math.max(1, Math.ceil((S.score - shown) * 0.12)) * Math.sign(S.score - shown);
      if (Math.abs(S.score - shown) < 2) shown = S.score;
      $('.score .n').textContent = fmt(shown);
      $('.sbar i').style.width = Math.min(100, (shown / LV.lantern) * 100) + '%';
    }
    if (api._sb !== shown) {
      api._sb = shown;
      hud.querySelectorAll('.sbar .i').forEach(e => e.classList.toggle('off', shown < +e.dataset.s));
    }
    // team spirit: a paw that fills up beside the score, and says how to spend it once it is full
    {
      const q = Math.round(S.spirit * 100),
        d = devs.find(v => v && v !== 'helper') || 'k1',
        gold = q >= 100 ? S.golden : S.players[0].gold > 0, // ready to spend, or being enjoyed
        k = q + '|' + (gold ? 1 : 0) + d;
      if (api._pw !== k) {
        api._pw = k;
        const e = $('.pawm');
        e.classList.toggle('full', q >= 100);
        e.classList.toggle('golden', !!gold);
        e.querySelector('.f').setAttribute('stroke-dasharray', `${q} 200`);
        e.querySelector('span').innerHTML = ICON.paw;
        e.querySelector('b').innerHTML = q >= 100 ? `${key(d, 'y', inp)} ${gold ? 'Golden paw!' : 'High paw!'}` : '';
      }
    }
    const spa = !S.kind,
      crew = spa ? S.guests : [];
    // order cards
    for (const g of crew) {
      if (g.aboard || g.state === 'wave' || g.state === 'leave' || g.state === 'gone') continue; // no card before they are invited
      let c = cards.get(g.id);
      if (!c) {
        c = {
          el: el(
            `<div class="card rise"><div class="top">${por(g.species, g.variant)}<div class="want"></div></div><b></b><div class="later"></div><div class="hearts"></div></div>`,
          ),
          n: '',
          h: 0,
          l: -2,
        };
        orders.append(c.el);
        cards.set(g.id, c);
      }
      c.seen = frame;
      const own = planHere().want?.(S, g), // a plan can put its own picture and words on the card
        w = own ? own[0] : wantOf(g),
        word = own ? own[1] : WORD[w],
        n = w + word + needOf(g) + !!g.crown;
      if (n !== c.n) {
        const q = c.el.querySelector('.want');
        q.innerHTML = ICON[w];
        q.style.background = TINT[w];
        if (c.n) {
          q.classList.remove('new');
          void q.offsetWidth;
          q.classList.add('new');
        }
        c.n = n;
        c.el.querySelector('b').textContent = word;
        c.el.querySelector('.later').innerHTML = later(g);
      }
      if (g.hearts !== c.h) {
        c.h = g.hearts;
        c.el.querySelector('.hearts').innerHTML = [1, 2, 3].map(i => ic('heart', i <= g.hearts ? '' : 'no')).join('');
      }
      const l = who(S, g);
      if (l !== c.l) {
        c.l = l;
        c.el.style.setProperty('--ring', l < 0 ? 'transparent' : PC[l]);
      }
    }
    const cs = Math.min(1, (W / (hs * parseFloat(root.style.fontSize)) - 19) / Math.max(1, cards.size * 10.1)).toFixed(
      3,
    );
    if (api._cs !== cs) {
      api._cs = cs;
      orders.style.transform = `scale(${cs})`;
    }
    for (const [id, c] of cards)
      if (c.seen !== frame) {
        c.el.remove();
        cards.delete(id);
      }
    // bubbles: 'side' ones sit to the right of guests waiting on their cushions, the rest float overhead
    const taken = drawDials(S, dt, project, out, devs);
    // a question at the button is answered now; the note at the bottom can wait
    call.classList.toggle(
      'aside',
      S.players.some(p => p.target?.ask || p.work?.kind === 'ask'),
    );
    // while somebody is busy with their paws, the guests around them keep quiet
    const busy = S.players.filter((p, i) => p.work && devs[i] !== 'helper'),
      hush = g => busy.some(p => Math.hypot(p.work.x - g.x, p.work.z - g.z) < 2.6);
    const put = (id, x, y, z, icon, prog, cls, hearts, col, text = '', l = -1) => {
      if (taken.has(id)) return; // the big ring says it better
      const b = bubble(id);
      b.seen = frame;
      b.s += (1 - b.s) * Math.min(1, dt * 12);
      if (b.icon && b.icon !== icon) b.hold = 0.7; // let the last thing finish before asking for the next
      b.hold = Math.max(0, (b.hold || 0) - dt);
      if (b.hold > 0) b.s = 0;
      project(x, y, z, out);
      const pulse = cls === 'late' ? 1.03 + 0.05 * Math.sin(S.time * 11) : 1;
      place(b.el, out.x, out.y, b.s * pulse);
      if (b.icon !== icon) {
        b.icon = icon;
        b.inn.innerHTML = ICON[icon];
        b.inn.style.background = TINT[icon];
      }
      if (b.cls !== cls) {
        b.cls = cls;
        b.el.className = 'bub ' + cls;
      }
      if (b.text !== text) {
        b.text = text;
        b.tx.textContent = text;
        b.tx.style.display = text ? '' : 'none';
      }
      if (b.l !== l) {
        b.l = l;
        b.el.style.setProperty('--ring', l < 0 ? 'transparent' : PC[l]);
      }
      const p = Math.round(prog * 100);
      if (b.p !== p || b.col !== col) {
        b.p = p;
        b.col = col;
        b.c.setAttribute('stroke-dasharray', `${p} 200`);
        b.c.setAttribute('stroke', col || '#5fbf7a');
        b.c.style.opacity = p > 0 ? 1 : 0;
      }
      if (b.hs !== hearts) {
        b.hs = hearts;
        b.h.innerHTML = hearts ? [1, 2, 3].map(i => ic('heart', i <= hearts ? '' : 'no')).join('') : '';
      }
    };
    const plan = planHere();
    let own; // a plan can say something else over a guest's head
    for (const g of crew) {
      if (['wave', 'leave', 'gone', 'in', 'out'].includes(g.state)) continue;
      const y = heights.get(g.id) ?? 1.2,
        need = needOf(g),
        icon = wantOf(g),
        l = who(S, g);
      // the cards always show the hearts, so out here only when they change hands or run low
      const h3 = (g.petT > 0 || g.hearts === 1) && g.state !== 'follow' && g.state !== 'soak' ? g.hearts : 0,
        calm = hush(g) ? ' calm' : '',
        sat = g.state === 'mat';
      if (g.shy && g.state === 'idle') put(g.id, g.x, y, g.z, 'shy', 0, '', h3, '', WORD.shy, l);
      else if (g.state === 'soak') put(g.id, g.x, y, g.z, icon, g.soakP, 'small', 0, '#2fb3ae');
      else if (g.asleep) put(g.id, g.x, y, g.z, 'zzz', S.pools[g.pool].wakeP, '', 0, '#7f8cf0', WORD.zzz);
      else if ((own = plan.bubble?.(S, g)) || own === false) {
        // false: nothing at all
        if (own)
          put(
            g.id,
            own.x ?? g.x,
            own.y ?? y,
            g.z,
            own.icon,
            own.p || 0,
            own.cls || '',
            h3,
            own.color || '',
            own.text || '',
            l,
          );
      } else if (g.state === 'ready' && !g.zen && LV.tricks.includes('doze'))
        put(
          g.id,
          g.x,
          y,
          g.z,
          'sparkle',
          1 - (g.late || 0) / RULES.doze,
          g.late > RULES.doze * 0.5 ? 'late' : '',
          0,
          '#ff7a4d',
          g.late > RULES.doze * 0.5 ? 'Nodding off' : WORD.sparkle,
        );
      else if (g.state === 'mat' && g.wet === 0 && !g.poof && !g.poofed && LV.tricks.includes('poof') && g.late > 0.8)
        put(
          g.id,
          g.x,
          y,
          g.z,
          icon,
          1 - g.late / RULES.poof,
          g.late > RULES.poof * 0.5 ? 'late' : 'mid' + calm,
          h3,
          '#ff7a4d',
          '',
          l,
        );
      else if (g.poof) put(g.id, g.x, y, g.z, 'brush', 1 - g.poof, 'mid' + calm, 0, '#ff8ac0', '', l);
      else if (g.state === 'ready') put(g.id, g.x, y, g.z, icon, 0, '', 0, '#ffb01f', WORD[icon]);
      else if (g.state === 'spot') {
        if (h3) put(g.id, g.x, y, g.z, 'camera', 0, 'small', h3);
      } else if (g.state === 'wait' && !S.players.some(p => Math.hypot(p.x - g.x - 0.8, p.z - g.z) < 1.7))
        put(g.id, g.x + 0.42, 0.62, g.z, icon, 0, 'side', h3, '', WORD[icon], l);
      else
        put(
          g.id,
          g.x,
          y,
          g.z,
          icon,
          g.state === 'mat' && need === 'dry' ? g.dryP : 0,
          (sat ? 'mid' : ['follow', 'wait', 'arrive', 'toMat', 'toSpot'].includes(g.state) ? 'small' : '') + calm,
          h3,
          '#5aa9f0',
          sat || ['follow', 'wait', 'arrive', 'toMat', 'toSpot'].includes(g.state) ? '' : WORD[icon],
          l,
        );
    }
    S.mortars.forEach((m, i) => {
      const q = api.L.mortars[i];
      if (m.foam) return put('m' + i, q.x, 1.25, q.z, 'foam', 1 - m.foam, '', 0, '#8f86e0', 'Mop up');
      if (m.item && !m.done)
        put('m' + i, q.x, 1.5, q.z, m.item, m.p, 'small', 0, '', LV.tricks.includes('kettle') ? '' : 'Part done');
      else if (m.done && LV.tricks.includes('kettle')) {
        const u = m.late > RULES.boil * 0.5;
        put(
          'm' + i,
          q.x,
          1.5,
          q.z,
          m.item,
          1 - m.late / RULES.boil,
          u ? 'late' : '',
          0,
          '#ff7a4d',
          u ? 'Boiling over!' : 'Ready!',
        );
      }
    });
    if (LV.wood)
      S.pools.forEach((P, i) => {
        const q = api.L.pools[i],
          f = hearthOf(q),
          to = f.x < q.x ? -1 : 1; // beside the fire, away from whoever is in the water
        if (P.warm < 0.3)
          put(
            'w' + i,
            f.x + 0.05 * to,
            0.25,
            f.z,
            'log',
            P.warm,
            (P.warm < 0.12 ? 'late side' : 'side') + (to < 0 ? ' left' : ''),
            0,
            '#ff7a4d',
            P.warm <= 0 ? 'Cold' : '',
          );
      });
    if (LV.tricks.includes('wilt')) droopy(S, put);
    if (S.tram && S.tram.phase === 'bell')
      put(
        'tram',
        api.L.streams[0].x,
        1.9,
        0.4,
        'tram',
        S.tram.t / api.L.tram.bell,
        'late',
        0,
        '#ff7a4d',
        'Tram coming',
      );
    S.benches.forEach((m, i) => {
      if (m.item && !m.done)
        put('b' + i, api.L.benches[i].x, 1.35, api.L.benches[i].z, m.item, m.p, 'small', 0, '', 'Part done');
    });
    if (S.photo.t !== null)
      put(
        'cam',
        api.L.photo.camera.x,
        2,
        api.L.photo.camera.z,
        'camera',
        1 - S.photo.t / RULES.photo,
        'small',
        0,
        '#ff7a6b',
      );
    drawPins(project, out);
    for (const [id, b] of bubs)
      if (b.seen !== frame) {
        b.el.remove();
        bubs.delete(id);
      }
    // prompts, one stack per player, beside the player
    S.players.forEach((p, i) => {
      const q = prompts[i],
        d = devs[i];
      let t = '';
      const o2 = S.players[1 - i];
      if (api.showing)
        t = ''; // nobody holds these buttons
      else if (d !== 'helper' && p.work) {
        const k = key(d, p.work.btn || (p.work.kind === 'pet' ? 'x' : 'a'), inp),
          asked = p.work.kind === 'ask';
        if (q.was !== p.work) {
          q.was = p.work;
          q.jobs = (q.jobs || 0) + 1;
        }
        // the ring already shows the work: the words are for the first few jobs, or when they try to walk off
        t = asked
          ? `<div class="q">${p.work.t.ask}</div><div class="busy">${k} Keep holding, or let go to wait</div>`
          : S.tapWork || (!marks && q.jobs > 3 && p.strain <= 0.25)
            ? ''
            : `<div class="busy ${p.strain > 0.25 ? 'tug' : ''}">${p.strain > 0.25 ? `Let go of ${k} to walk` : `${k} Keep holding`}</div>`;
      } else if (d !== 'helper' && S.kind) {
        // a day off says for itself what the buttons do: p.lines = [{ b, label, hold, small }] or { say, aside }. aside: not while a hint says more
        t = (p.lines || [])
          .filter(r => !(r.aside && api.tips[i]?.text))
          .map(r =>
            r.say
              ? `<div class="busy">${r.say}</div>`
              : `<div class="${r.small ? 'sm' : ''}">${r.hold ? '<i>Hold</i>' : ''}${key(d, r.b, inp)}${r.label}</div>`,
          )
          .join('');
        // not while the other one has a paw on something
        if (!marks && !p.raise && !o2.work && S.spirit >= 1 && Math.hypot(o2.x - p.x, o2.z - p.z) < 1.8)
          t += `<div class="sm">${key(d, 'y', inp)}High paw</div>`;
        if (p.raise > 0) t = `<div class="busy">${ic('paw')} Paw up!</div>`;
      } else if (d !== 'helper' && !p.work) {
        // A does the job in front of you. X is only ever petting and tossing.
        const held = r => r.ask || r.hold || (!S.tapWork && HELD.has(r.act) && r.label !== 'Brew');
        const line = (b, r, c = '') => {
          if (!r) return '';
          const lab = r.ask || marks || r.label.startsWith('Pick') || r.words || api.hints;
          return `${r.ask ? `<div class="q">${r.ask}</div>` : ''}<div class="${lab ? '' : 'g'} ${c}">${held(r) ? '<i>Hold</i>' : ''}${key(d, b, inp)}${lab ? r.label : ''}</div>`;
        };
        const dx = o2.x - p.x,
          dz = o2.z - p.z,
          dd = Math.hypot(dx, dz),
          aim = p.aim,
          toss = !marks && !(p.xLock > 0) && aim && (aim.kind ? aim.kind !== 'table' : dd > 1.5),
          f = S.flit,
          A = api.L.photo.arch,
          dash =
            f && Math.hypot(f.x - p.x, f.z - p.z) < 3.4
              ? 'Dash to it!'
              : S.photo.t !== null &&
                  !marks &&
                  !(Math.abs(p.x - A.x) < 2.3 && p.z > A.z - 0.5 && p.z < A.z + 2.3) &&
                  Math.hypot(p.x - A.x, p.z - A.z) < 9
                ? 'Get in the picture!'
                : '';
        // one line for the job, and at most one more
        const more =
          (dash ? line('b', { label: dash }, 'sm') : '') ||
          // an ordinary high paw is only worth a line once the paw is full; one that the garden itself asks for always is
          (p.ytarget && !(marks && asks !== 'hipaw') && (marks || S.spirit >= 1 || p.ytarget !== 'High paw')
            ? line('y', { label: p.ytarget }, p.ytarget === 'High paw' || p.target ? 'sm' : '')
            : '');
        // a plan's own X, where A would only ask whether it is not too early: the good thing to do stands first
        const kind = !marks && p.target?.ask && p.xtarget?.words;
        t = kind
          ? line('x', p.xtarget) + line('a', { ...p.target, ask: null, hold: true, words: true }, 'sm')
          : line('a', p.target) +
            (more ||
              (p.xtarget?.act === 'pet' && !p.xtarget.quiet && !(marks && asks !== 'pet')
                ? line('x', p.xtarget, p.target ? 'sm' : '')
                : toss
                  ? line('x', { label: aim.label }, 'sm')
                  : ''));
        if (p.why && !marks) t = `<div class="busy">${p.why}</div>` + more;
        if (p.raise > 0) t = `<div class="busy">${ic('paw')} Paw up!</div>`;
      }
      if (api.demoing) {
        const busy = p.work && !api.demoing.fast,
          c = api.demoing.show[i],
          r = c === 'x' ? p.xtarget : p.target;
        t = busy
          ? `<div class="busy">${key(d, 'a', inp)} Keep holding</div>`
          : c && r
            ? `<div>${HELD.has(r.act) ? '<i>Hold</i>' : ''}${key(d, c, inp)}${r.label}</div>`
            : '';
      }
      q.el.classList.toggle('hit', !!api.demoing && api.demoing.press[i] > 0);
      if (t !== q.html) {
        q.html = t;
        q.el.innerHTML = t;
        q.w = q.el.offsetWidth;
        q.h = q.el.offsetHeight;
      }
      if (t) {
        project(p.x, 1.05, p.z, out);
        const o = S.players[1 - i],
          left =
            (p.side
              ? p.side < 0 && out.x > q.w + W * 0.03
              : o.x > p.x && Math.hypot(o.x - p.x, o.z - p.z) < 3 && out.x > q.w + W * 0.03) ||
            out.x + W * 0.03 + q.w > W;
        const gap = W * (p.work?.kind === 'ask' ? 0.042 : 0.024); // beside the ring, not under it
        q.x = left ? out.x - gap - q.w : out.x + gap;
        q.y = out.y;
        // a question has to be readable: it moves above the big ring of the other one, or below it
        const D = dials[1 - i];
        if (D.on && (p.target?.ask || p.work?.kind === 'ask')) {
          const top = D.y - 6.8 * D.em,
            low = D.y + 3 * D.em;
          if (q.x < D.x + 4.2 * D.em && q.x + q.w > D.x - 4.2 * D.em && q.y < low && q.y + q.h > top)
            q.y = top - q.h - 6 > H * 0.24 ? top - q.h - 6 : low + 6; // below is where whoever works there thinks aloud
        }
        // where the two players' words would lie over each other, the second lot moves up or down out of the way
        const u = prompts[0];
        if (i && u.html && q.x < u.x + u.w && q.x + q.w > u.x && Math.abs(q.y - u.y) < Math.max(q.h, u.h))
          q.y = q.y < u.y && u.y - q.h - 6 > 0 ? u.y - q.h - 6 : u.y + u.h + 6;
        q.el.style.transform = `translate(${q.x}px,${q.y}px)`;
      }
      const tg = tags[i];
      tg.style.opacity = api.demoing ? 0 : S.time < 7 ? 1 : Math.max(0, tg.style.opacity - dt);
      if (+tg.style.opacity > 0) {
        project(p.x, 1.75, p.z, out);
        tg.style.transform = `translate(${out.x}px,${out.y}px) translate(-50%,-100%)`;
      }
    });
    if (marks) drawMarks(S, project, out, marks);
    else {
      drawMarks(
        S,
        project,
        out,
        api.tips.filter(q => q?.mark).map(q => q.mark),
      );
    }
    // on a day off, a hint goes below the words beside the players, or above them at the bottom of the screen
    const clearOf = (x, y, w, h, i) => {
      const inWay = prompts
        .filter(u => u.html)
        .concat(i && tips[0]._t ? tips[0]._box : [])
        .filter(u => x < u.x + u.w && x + w > u.x)
        .sort((a, b) => a.y - b.y);
      let to = y;
      for (const u of inWay) if (to < u.y + u.h && to + h > u.y) to = u.y + u.h + 6;
      if (to + h + 8 > H) {
        to = y;
        for (const u of inWay.reverse()) if (to < u.y + u.h && to + h > u.y) to = u.y - h - 6;
      }
      tips[i]._box = { x, y: to, w, h };
      return to;
    };
    tips.forEach((e, i) => {
      const q = marks ? null : api.tips[i],
        p = S.players[i],
        txt = (!p.work && q?.text) || '';
      if (e._t !== txt) {
        e._t = txt;
        e.innerHTML = txt ? `<span>${txt}</span>` : '';
      }
      if (txt) {
        const fz = LV.hintZ ?? p.z + 0.62; // below the feet, even if the floor ends there
        project(p.x, floorAt(p.x, p.z) - floorAt(p.x, fz), fz, out);
        const o = S.players[1 - i],
          w = e._w && e._n === txt ? e._w : ((e._n = txt), (e._w = e.offsetWidth)),
          x = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, out.x));
        let y = Math.min(H - e.offsetHeight - 8, out.y);
        if (i && api.tips[0]?.text && Math.hypot(o.x - p.x, o.z - p.z) < 2.6) y += e.offsetHeight * 1.15;
        if (S.kind) y = clearOf(x - w / 2, y, w, e.offsetHeight, i);
        e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translateX(-50%)`;
      }
    });
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.t += dt;
      project(f.x, f.y + f.t * 0.55, f.z, out);
      // what a picture came to stays clear of the words beside the players
      if (f.big) {
        for (const u of prompts)
          if (
            u.html &&
            Math.abs(u.x + u.w / 2 - out.x) < (u.w + f.w) / 2 &&
            Math.abs(u.y + u.h / 2 - out.y + f.up) < (u.h + f.h) / 2
          )
            f.up = Math.max(f.up, out.y + f.h / 2 + 6 - u.y);
        out.y -= f.up;
        // and of the big ring of whoever is still working: below it, and once there it stays there
        for (const D of dials)
          if (
            D.off > 0 &&
            Math.abs(D.x - out.x) < f.w / 2 + 4.2 * D.em &&
            out.y - f.h / 2 < D.y + 3.4 * D.em &&
            out.y + f.h / 2 > D.y - 6.8 * D.em
          )
            f.under = Math.max(f.under || 0, D.y + 3.4 * D.em + 6);
        if (f.under) out.y = Math.max(out.y, f.under + f.h / 2);
      }
      f.el.style.transform = `translate(${out.x}px,${out.y}px) translate(-50%,-50%) scale(${Math.min(1, f.t * 6)})`;
      f.el.style.opacity = Math.min(1, (f.life - f.t) * 2.5);
      if (f.t > f.life) {
        f.el.remove();
        floats.splice(i, 1);
      }
    }
  };
  // Words never pile up. rank 1: nice to know, 2: something happened, 3: points. In one spot the higher rank wins,
  // and of two equals the newer one. Points may stand together, and a tick is only a picture.
  api.float = (x, y, z, text, sub = '', life = 1.8, cls = '', rank = 2) => {
    if (cls === 'tk') rank = 0;
    if (rank) {
      const by = floats.filter(f => f.rank && f.life - f.t > 0.25 && Math.hypot(f.x - x, f.z - z) < 2.6);
      if (by.some(f => f.rank > rank)) return;
      if (rank === 1 && by.length) return;
      if (rank < 3 || by.some(f => f.rank < 3)) by.forEach(f => f.rank < 3 && (f.life = Math.min(f.life, f.t + 0.12)));
    }
    const e = el(`<div class="float ${cls}">${text}${sub ? `<small>${sub}</small>` : ''}</div>`);
    lay.append(e);
    const big = rank > 2 && !!sub;
    floats.push({ el: e, x, y, z, t: 0, life, rank, big, up: 0, w: big && e.offsetWidth, h: big && e.offsetHeight });
  };
  api.tick = (x, y, z) => api.float(x, y, z, ic('check'), '', 0.75, 'tk'); // done, and done right
  api.pace = diff => {
    const e = $('.pace');
    e.className = 'pace ' + (diff >= 0 ? 'up' : 'dn');
    e.textContent =
      diff === null ? '' : diff >= 0 ? `${fmt(diff)} ahead of your best` : `${fmt(-diff)} behind your best`;
  };
  api.polaroid = (src, names, i) => {
    const p = $('.polas');
    const e = el(`<div class="pola dev"><img src="${src}"><span>${names}</span></div>`);
    e.style.rotate = ((i * 37) % 13) - 6 + 'deg';
    p.append(e);
    while (p.children.length > 4) p.firstChild.remove();
  };
  return api;
}
