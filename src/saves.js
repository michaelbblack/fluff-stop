// Moving best scores between browsers and devices, as a file or as text to paste.
import { ORDER, SPAS } from './level.js';
import { ROLES } from './sim.js';
import { TRICKS } from './tricks.js';

const GAME = 'fluff-stop',
  PREFIX = 'fluff.',
  MODES = ['regulars', 'dropins'],
  TOP_SCORE = 99999,
  // 2 since the spa gardens got their plans, 3 since the nap pile pays differently: a page from before that would take such a save
  // and quietly drop the stars in it. 4 since the days off count in the same size of points as the gardens
  VERSION = 4;

const keyIn = (era, garden, mode) => `best${era}.${garden === 'springs' ? '' : garden + '.'}${mode}`;
// the gardens whose scores have started again since best3: each spa garden with a plan and a pay of its own, and the nap pile
// and the days off, whose points were brought to the size the gardens have
const eraOf = garden => (SPAS.includes(garden) ? 4 : 5);
/** Where the best day in a garden is kept. 4 and 5 mark scores from after such a change. */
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
  starsIn3 = read => starsFrom(read, 3, id => BEFORE[id] && (BEFORE[id].stars || UNEVEN[id].stars));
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
  for (const id of ORDER) {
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
  const read = key => load(key, null),
    opened = fromLongAgo(read);
  if (load('evened', null)) return opened;
  const was = evenOut(read, keptStars());
  for (const [key, run] of was.runs) if (run.score > (read(key)?.score || 0)) save(key, run);
  keepStars(was.stars);
  keepLamps(was.lit);
  save('evened', 1);
  return opened + openDoors(was.doors);
}
function fromLongAgo(read) {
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
/* ---- the day everything was brought to one size ---- */
// What stood in level.js until then, and where the scores were kept. History again: never bring these up to date.
const UNEVEN = {
  springs: { need: 0, stars: [700, 1600, 2650, 3700], lantern: 4800 },
  lagoon: { need: 2, stars: [700, 1600, 2500, 3600], lantern: 5000 },
  snowday: { need: 3, stars: [80, 400, 800, 1120], lantern: 1400, era: 3, by: 4 },
  maple: { need: 4, stars: [700, 1800, 3650, 4700], lantern: 6200 },
  square: { need: 6, stars: [700, 1700, 3200, 4000], lantern: 4650 },
  nap: { need: 6, stars: [200, 4000, 9500, 13000], lantern: 19000, era: 4, by: 1 / 3 },
  rooftop: { need: 8, stars: [800, 1900, 3600, 4400], lantern: 5500 },
  ribbon: { need: 9, stars: [100, 250, 480, 700], lantern: 940, era: 3, by: 6 },
  snow: { need: 10, stars: [650, 1500, 2700, 3600], lantern: 4600 },
  neon: { need: 12, stars: [650, 1600, 2900, 4100], lantern: 5300 },
  beach: { need: 14, stars: [700, 2000, 3500, 4300], lantern: 5000 },
  hotel: { need: 17, stars: [650, 1800, 3000, 3700], lantern: 4700 },
};
/** What the bests from before that day come to: stars, open gardens, lanterns, and the days off in today's points. */
function evenOut(read, kept) {
  const stars = {},
    lit = [],
    runs = [];
  for (const [id, was] of Object.entries(UNEVEN)) {
    const keys = MODES.map(mode => [mode, read(keyIn(was.era || 4, id, mode))]),
      best = Math.max(0, ...keys.map(([, run]) => run?.score).filter(isScore));
    stars[id] = Math.max(Math.min(4, kept?.[id] || 0), was.stars.filter(s => best >= s).length);
    if (best >= was.lantern) lit.push(id);
    if (was.by)
      for (const [mode, old] of keys) {
        const run = cleanBest(old);
        if (!run) continue;
        const size = n => Math.round(n * was.by);
        runs.push([
          bestKey(id, mode),
          { ...run, score: size(run.score), splits: run.splits.map(([t, s]) => [t, size(s)]) },
        ]);
      }
  }
  const total = Object.values(stars).reduce((a, b) => a + b, 0);
  return {
    stars,
    lit,
    runs: runs.filter(r => r[1].score > 0),
    doors: ORDER.filter(id => UNEVEN[id].need > 0 && UNEVEN[id].need <= total),
  };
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
  const today = { ...data.best };
  if (data.version < 4) for (const [key, run] of evenOut(key => data.best?.[key]).runs) today[key] ??= run;
  for (const key of bestKeys()) {
    const theirs = cleanBest(today[key]);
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
    uneven = data.version < 4 ? evenOut(read, data.kept) : null,
    opened = openDoors([...theirs, ...doorsFrom(starsIn2(read)), ...doorsFrom(before), ...(uneven?.doors || [])], true),
    kept = keepStars(before, true) + keepStars(data.kept, true) + (uneven ? keepStars(uneven.stars, true) : 0),
    // a save from before the lantern moved has no list yet: its scores say who had reached it
    lit = keepLamps(
      Array.isArray(data.lamps)
        ? [...data.lamps.filter(id => ORDER.includes(id)), ...lampsFrom(read, OVER), ...(uneven?.lit || [])]
        : [...lampsFrom(read), ...(uneven?.lit || [])],
      true,
    ),
    old = Object.keys(data.best || {}).some(key => /^best[234]\./.test(key) && !bestKeys().includes(key));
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
