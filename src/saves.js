// Moving best scores between browsers and devices, as a file or as text to paste.
import { LEVELS, ORDER } from './level.js';
import { ROLES } from './sim.js';
import { TRICKS } from './tricks.js';

const GAME = 'fluff-stop',
  PREFIX = 'fluff.',
  MODES = ['regulars', 'dropins'],
  TOP_SCORE = 99999;

/** Where the best day in a garden is kept. The 3 marks scores from after jobs began to be held and take longer. */
export const bestKey = (garden, mode) => `best3.${garden === 'springs' ? '' : garden + '.'}${mode}`;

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
// Scores from before that change can't be compared, but whatever they opened stays open.
const OLD_STARS = {
  springs: [800, 2000, 3600, 5200],
  maple: [800, 1900, 3200, 4600],
  snow: [800, 1900, 3200, 4600],
  lagoon: [800, 2000, 3600, 5200],
  rooftop: [900, 2300, 4000, 5700],
  square: [800, 1900, 3200, 4600],
  neon: [700, 1600, 2600, 3800],
};
const oldKey = (garden, mode) => bestKey(garden, mode).replace('best3', 'best2');
/** The gardens a set of old bests had opened. read(key) gives the run saved under that key. */
function doorsFrom(read) {
  let stars = 0,
    any = false;
  for (const garden of ORDER) {
    const best = Math.max(0, ...MODES.map(mode => read(oldKey(garden, mode))?.score).filter(isScore));
    any ||= best > 0;
    stars += (OLD_STARS[garden] || []).filter(s => best >= s).length;
  }
  return any ? ORDER.filter(id => LEVELS[id].need > 0 && LEVELS[id].need <= stars) : [];
}
function openDoors(ids) {
  const was = load('doors', []),
    now = [...new Set([...was, ...ids])];
  if (now.length > was.length) save('doors', now);
  return now.length - was.length;
}
/** Run once as the game starts. */
export const carryOver = () => openDoors(doorsFrom(key => load(key, null)));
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
  return JSON.stringify({ game: GAME, version: 1, best, learnt: load('learnt', []), doors: load('doors', []) });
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
  if (data.version !== 1) throw new Error('That save is from a newer version of the game. Update this one first.');
  let improved = 0,
    found = 0;
  for (const key of bestKeys()) {
    const theirs = cleanBest(data.best?.[key]);
    if (!theirs) continue;
    found++;
    if (theirs.score <= (load(key, null)?.score || 0)) continue;
    if (!save(key, theirs)) throw new Error('This browser won’t keep scores. A private window can cause that.');
    improved++;
  }
  const learnt = Array.isArray(data.learnt)
    ? data.learnt.filter(k => typeof k === 'string' && Object.hasOwn(TRICKS, k))
    : [];
  if (learnt.length) save('learnt', [...new Set([...load('learnt', []), ...learnt])]);
  const theirs = Array.isArray(data.doors) ? data.doors.filter(id => ORDER.includes(id)) : [],
    doors = openDoors([...theirs, ...doorsFrom(key => data.best?.[key])]),
    old = Object.keys(data.best || {}).some(key => key.startsWith('best2.'));
  return { found, improved, doors, old };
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
      const { found, improved, doors, old } = importSaves(text);
      say(
        !found
          ? old || doors
            ? 'Those scores are from before jobs took longer, so they don’t count now. The gardens they opened are open here.'
            : 'There are no scores in that save yet.'
          : improved
            ? `Done! ${improved} best ${improved === 1 ? 'score' : 'scores'} added.`
            : 'Your scores here are already as good or better.',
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
