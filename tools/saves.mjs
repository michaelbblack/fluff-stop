// Stars from before the gardens changed, where the browser won't write: never lost, never claimed. node tools/saves.mjs
// (tools/web.mjs tries the ordinary cases in a real browser.)
import { carryOver, doors, exportSaves, importSaves, keptStars } from '../src/saves.js';
let f = 0;
const ok = (n, v) => {
  if (!v) f++;
  console.log(v ? 'ok  ' : 'FAIL', n);
};
let store = {},
  mode = 'ok';
globalThis.localStorage = {
  getItem(k) {
    if (mode === 'denied') throw new Error('denied');
    return store[k] ?? null;
  },
  setItem(k, v) {
    if (mode !== 'ok') throw new Error(mode);
    store[k] = String(v);
  },
};
const file = JSON.stringify({
    game: 'fluff-stop',
    version: 1,
    best: { 'best3.regulars': { score: 4100, splits: [], roles: [] } },
    learnt: [],
    doors: ['maple'],
  }),
  words = g => {
    try {
      g();
      return '';
    } catch (e) {
      return e.message;
    }
  };
for (const m of ['denied', 'full']) {
  mode = m;
  ok(`storage ${m}: starting is no trouble`, words(carryOver) === '');
  ok('but bringing a save in says that it can’t be kept', /won’t keep scores/.test(words(() => importSaves(file))));
  ok('and nothing is claimed', !keptStars().springs && !doors().includes('maple'));
}
{
  store = { 'fluff.best3.regulars': JSON.stringify({ score: 4100, splits: [], roles: [] }) };
  store['fluff.best3.maple.regulars'] = JSON.stringify({ score: 2400, splits: [], roles: [] });
  mode = 'full';
  carryOver();
  const kept = keptStars(),
    open = doors();
  ok(
    `full at the first start: the old stars still count today: ${JSON.stringify(kept)}`,
    kept.springs >= 3 && kept.maple >= 2,
  );
  ok('and so do the gardens they had opened', open.length > 0);
  ok('and a save made now has them', JSON.parse(exportSaves()).kept.springs === kept.springs);
  mode = 'ok';
  carryOver();
  ok('written down once there is room', JSON.parse(store['fluff.kept']).springs === kept.springs);
  ok(
    'with the same gardens',
    open.every(id => JSON.parse(store['fluff.doors']).includes(id)),
  );
}
{
  store = {};
  importSaves(file);
  ok('an ordinary import still works', JSON.parse(store['fluff.kept']).springs >= 3 && doors().includes('maple'));
  store['fluff.best4.regulars'] = JSON.stringify({ score: 3000, splits: [], roles: [] });
  const now = exportSaves(),
    { version } = JSON.parse(now);
  ok('a page from before the plans turns it down instead of losing half of it (it takes only 1)', version === 2);
  store = {};
  const got = importSaves(now);
  ok('this one takes all of it', got.found === 1 && JSON.parse(store['fluff.kept']).springs >= 3);
  for (const v of [3, 0, undefined, '2', null])
    ok(
      `but not version ${v}`,
      /newer version/.test(words(() => importSaves(JSON.stringify({ ...JSON.parse(now), version: v })))),
    );
}
process.exit(f ? 1 : 0);
