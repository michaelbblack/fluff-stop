// Moving best scores between browsers and devices, as a file or as text to paste.
import { LEVELS, ORDER, SPAS } from './level.js';
import { ROLES } from './sim.js';
import { TRICKS } from './tricks.js';

const GAME = 'fluff-stop',
  PREFIX = 'fluff.',
  MODES = ['regulars', 'dropins'],
  TOP_SCORE = 99999,
  // 2 since the spa gardens got their plans, 3 since the nap pile pays differently: a page from before that would take such a save
  // and quietly drop the stars in it
  VERSION = 3;

const keyIn = (era, garden, mode) => `best${era}.${garden === 'springs' ? '' : garden + '.'}${mode}`;
// the gardens whose scores have started again since best3: each spa garden with a plan and a pay of its own, and the nap pile
const AGAIN = [...SPAS, 'nap'],
  eraOf = garden => (AGAIN.includes(garden) ? 4 : 3);
/** Where the best day in a garden is kept. 4 marks scores from after such a change; the other days off are still at 3. */
export const bestKey = (garden, mode) => keyIn(eraOf(garden), garden, mode);

export function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key)) ?? fallback;
  } catch {
    return fallback;
  }
}

/** Says whether it was kept: private windows and full storage refuse. */
export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const bestKeys = () => ORDER.flatMap(garden => MODES.map(mode => bestKey(garden, mode)));
// Scores from before a change like that can't be compared, but the stars they earned and the gardens they opened stay.
// The numbers here are history: what stood in level.js on the last day of the old rules. Never bring them up to date.
const BEFORE = {
  springs: { need: 0, stars: [650, 1600, 2400, 4000] },
  maple: { need: 2, stars: [650, 1500, 2300, 3700] },
  snowday: { need: 3 },
  rooftop: { need: 3, stars: [700, 1800, 2800, 4500] },
  snow: { need: 5, stars: [600, 1450, 2200, 3400] },
  nap: { need: 6, stars: [450, 2400, 4700, 6600] },
  square: { need: 7, stars: [600, 1450, 2050, 3400] },
  lagoon: { need: 8, stars: [650, 1600, 2500, 4000] },
  ribbon: { need: 9 },
  neon: { need: 10, stars: [550, 1300, 2000, 3200] },
};
// and what stood there before jobs began to be held and take longer (best2)
const OLD_STARS = {
  springs: [800, 2000, 3600, 5200],
  maple: [800, 1900, 3200, 4600],
  snow: [800, 1900, 3200, 4600],
  lagoon: [800, 2000, 3600, 5200],
  rooftop: [900, 2300, 4000, 5700],
  square: [800, 1900, 3200, 4600],
  neon: [700, 1600, 2600, 3800],
};
/** The stars a set of bests had earned back then, garden by garden. read(key) gives the run saved under that key. */
function starsFrom(read, era, goalsOf) {
  const got = {};
  for (const garden of ORDER) {
    const best = Math.max(0, ...MODES.map(mode => read(keyIn(era, garden, mode))?.score).filter(isScore));
    got[garden] = (goalsOf(garden) || []).filter(s => best >= s).length;
  }
  return got;
}
const starsIn2 = read => starsFrom(read, 2, id => OLD_STARS[id]),
  starsIn3 = read => starsFrom(read, 3, id => BEFORE[id] && (BEFORE[id].stars || LEVELS[id].stars));
/** The gardens that many stars had opened. */
function doorsFrom(got) {
  const n = Object.values(got).reduce((a, b) => a + b, 0);
  return ORDER.filter(id => BEFORE[id]?.need > 0 && BEFORE[id].need <= n);
}
// Golden lanterns that moved while the scores stayed comparable, or whose scores started again: where they hung before, and which
// scores tell. Whoever had reached one keeps it.
const OLD_LANTERNS = { rooftop: { era: 4, at: 5000 }, nap: { era: 3, at: 8800 } };
const lampsFrom = (read, ids = Object.keys(OLD_LANTERNS)) =>
  ids.filter(id => MODES.some(mode => read(keyIn(OLD_LANTERNS[id].era, id, mode))?.score >= OLD_LANTERNS[id].at));
// nobody can add to these scores any more, so they may be looked at again at every start
const OVER = Object.keys(OLD_LANTERNS).filter(id => OLD_LANTERNS[id].era < eraOf(id));
const spare = {}; // what carryOver() found when there was no room to write it down. Good until the page is closed
const NOT_KEPT = 'This browser won’t keep scores. A private window can cause that.';
/** strict: say so when nothing could be kept, for somebody who is bringing scores in. */
function write(key, value, strict) {
  if (save(key, value)) return;
  if (strict) throw new Error(NOT_KEPT);
  spare[key] = value;
}
/** Stars earned in gardens before they changed: { springs: 3, ... }. */
export const keptStars = () => load('kept', null) || spare.kept || {};
/** The gardens that are open whatever the stars say. */
export const doors = () => [...new Set([...load('doors', []), ...(spare.doors || [])])];
function keepStars(got, strict = false) {
  const kept = { ...keptStars() };
  let more = 0;
  for (const id of AGAIN) {
    const n = Number.isInteger(got?.[id]) ? Math.min(4, Math.max(0, got[id])) : 0;
    if (n <= (kept[id] || 0)) continue;
    more += n - (kept[id] || 0);
    kept[id] = n;
  }
  if (more || !load('kept', null)) write('kept', kept, strict && more > 0);
  return more;
}
/** The gardens whose golden lantern was reached before it moved. */
export const lamps = () => [...new Set([...load('lamps', []), ...(spare.lamps || [])])];
function keepLamps(ids, strict = false) {
  const was = lamps(),
    now = [...new Set([...was, ...ids])];
  if (now.length > was.length || !load('lamps', null)) write('lamps', now, strict && now.length > was.length);
  return now.length - was.length;
}
function openDoors(ids, strict = false) {
  const was = doors(),
    now = [...new Set([...was, ...ids])];
  if (now.length > load('doors', []).length) write('doors', now, strict && now.length > was.length);
  return now.length - was.length;
}
/** Run once as the game starts. The stars from before are written down the first time only. */
export function carryOver() {
  const read = key => load(key, null);
  // the first time only: from then on a lantern takes what level.js says
  keepLamps(lampsFrom(read, load('lamps', null) ? OVER : undefined));
  let opened = openDoors(doorsFrom(starsIn2(read)));
  const got = starsIn3(read);
  // the nap pile changed later than the others, when their stars had long been written down
  if (load('kept', null)) {
    keepStars({ nap: got.nap });
    return opened;
  }
  opened += openDoors(doorsFrom(got));
  keepStars(got);
  return opened;
}
const isScore = n => Number.isInteger(n) && n > 0 && n <= TOP_SCORE;
const isSplit = s => Array.isArray(s) && s.length === 2 && s.every(Number.isFinite);

// The text comes from outside the game, so only known shapes get through.
function cleanBest(best) {
  if (!best || !isScore(best.score)) return null;
  const splits = Array.isArray(best.splits) ? best.splits.filter(isSplit).slice(0, 500) : [];
  const roles = Array.isArray(best.roles) ? best.roles.filter(r => Object.hasOwn(ROLES, r)).slice(0, 2) : [];
  return { score: best.score, splits, roles };
}

export function exportSaves() {
  const best = {};
  for (const key of bestKeys()) {
    const run = cleanBest(load(key, null));
    if (run) best[key] = run;
  }
  return JSON.stringify({
    game: GAME,
    version: VERSION,
    best,
    learnt: load('learnt', []),
    doors: doors(),
    kept: keptStars(),
    lamps: lamps(),
  });
}

/** Merges saved scores into this browser. A better score already here always stays. Throws an Error the player can read. */
export function importSaves(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('That isn’t a complete Fluff Stop save. Copy all of it and try again.');
  }
  if (data?.game !== GAME) throw new Error('That isn’t a Fluff Stop save.');
  if (!Number.isInteger(data.version) || data.version < 1 || data.version > VERSION)
    throw new Error('That save is from a newer version of the game. Update this one first.');
  let improved = 0,
    found = 0;
  for (const key of bestKeys()) {
    const theirs = cleanBest(data.best?.[key]);
    if (!theirs) continue;
    found++;
    if (theirs.score <= (load(key, null)?.score || 0)) continue;
    if (!save(key, theirs)) throw new Error(NOT_KEPT);
    improved++;
  }
  const learnt = Array.isArray(data.learnt)
    ? data.learnt.filter(k => typeof k === 'string' && Object.hasOwn(TRICKS, k))
    : [];
  if (learnt.length) save('learnt', [...new Set([...load('learnt', []), ...learnt])]);
  const theirs = Array.isArray(data.doors) ? data.doors.filter(id => ORDER.includes(id)) : [],
    read = key => data.best?.[key],
    before = starsIn3(read),
    opened = openDoors([...theirs, ...doorsFrom(starsIn2(read)), ...doorsFrom(before)], true),
    kept = keepStars(before, true) + keepStars(data.kept, true),
    // a save from before the lantern moved has no list yet: its scores say who had reached it
    lit = keepLamps(
      Array.isArray(data.lamps)
        ? [...data.lamps.filter(id => Object.hasOwn(OLD_LANTERNS, id)), ...lampsFrom(read, OVER)]
        : lampsFrom(read),
      true,
    ),
    old = Object.keys(data.best || {}).some(key => /^best[23]\./.test(key) && !bestKeys().includes(key));
  return { found, improved, doors: opened, kept, lamps: lit, old };
}

const HTML = `<div class="scrim"></div><div class="menu paper pop saves"><h2>Move your scores</h2>
  <p>On the old device, save a file or copy the text. On the new one, open the file or paste the text. Your better scores always stay.</p>
  <div class="btns"><button data-do="file">Save a file</button><button data-do="copy">Copy as text</button><button data-do="open">Open a file</button></div>
  <textarea rows="3" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Scores as text" placeholder="Or paste the text here"></textarea>
  <div class="btns"><button data-do="paste">Add pasted scores</button><button data-do="close">Done</button></div>
  <p class="say" role="status"></p><input type="file" accept=".json,application/json,text/plain" hidden></div>`;

/** Opens the panel over the title screen. onClose runs after it goes away. */
export function openSaves(root, onClose) {
  const panel = document.createElement('div');
  panel.className = 'saves-panel';
  panel.innerHTML = HTML;
  root.append(panel);
  const find = q => panel.querySelector(q),
    box = find('textarea'),
    file = find('input');
  const say = (text, bad = false) => {
    const p = find('.say');
    p.textContent = text;
    p.classList.toggle('bad', bad);
  };
  const close = () => {
    panel.remove();
    onClose();
  };
  const bringIn = text => {
    try {
      const { found, improved, doors, kept, old } = importSaves(text);
      say(
        improved
          ? `Done! ${improved} best ${improved === 1 ? 'score' : 'scores'} added.${kept ? ' The stars from before are kept too.' : ''}`
          : kept || ((old || doors) && !found)
            ? 'Those scores are from before the gardens changed. The stars they earned and the gardens they opened are kept.'
            : found
              ? 'Your scores here are already as good or better.'
              : 'There are no scores in that save yet.',
      );
    } catch (e) {
      say(e.message, true);
    }
  };
  const actions = {
    file() {
      const url = URL.createObjectURL(new Blob([exportSaves()], { type: 'application/json' })),
        a = document.createElement('a');
      a.href = url;
      a.download = 'fluff-stop-scores.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      say('Saved as fluff-stop-scores.json, usually in Downloads.');
    },
    async copy() {
      box.value = exportSaves();
      box.select();
      let copied;
      try {
        await navigator.clipboard.writeText(box.value);
        copied = true;
      } catch {
        copied = document.execCommand('copy');
      }
      say(copied ? 'Copied. Paste it into the game on your other device.' : 'Select the text in the box and copy it.');
    },
    open() {
      file.click();
    },
    paste() {
      if (box.value.trim()) bringIn(box.value.trim());
      else say('Paste the text into the box first.', true);
    },
    close,
  };
  panel.addEventListener('click', e => actions[e.target.closest('button')?.dataset.do]?.());
  file.addEventListener('change', async () => {
    if (file.files[0]) bringIn(await file.files[0].text());
    file.value = '';
  });
  // typing here must not steer the game underneath
  for (const type of ['keydown', 'keyup'])
    panel.addEventListener(type, e => {
      e.stopPropagation();
      if (type === 'keydown' && e.key === 'Escape') close();
    });
  find('button').focus();
}
