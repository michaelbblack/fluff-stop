// Stars from before the gardens changed, where the browser won't write: never lost, never claimed. node tools/saves.mjs
// (tools/web.mjs tries the ordinary cases in a real browser.)
import { carryOver, doors, exportSaves, importSaves, keptStars, lamps } from '../src/saves.js';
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
  ok('a page from before the plans turns it down instead of losing half of it (it takes only 1 and 2)', version === 3);
  store = {};
  const got = importSaves(now);
  ok('this one takes all of it', got.found === 1 && JSON.parse(store['fluff.kept']).springs >= 3);
  for (const v of [4, 0, 1.5, undefined, '2', null])
    ok(
      `but not version ${v}`,
      /newer version/.test(words(() => importSaves(JSON.stringify({ ...JSON.parse(now), version: v })))),
    );
}
{
  // the Rooftop's golden lantern moved from 5,000 to 5,500: reached is reached, but from now on it takes the new score
  const roof = 'fluff.best4.rooftop.regulars',
    run = score => JSON.stringify({ score, splits: [], roles: [] });
  store = { [roof]: run(5100) };
  carryOver();
  ok('a lantern reached before it moved stays lit', lamps().includes('rooftop'));
  const now = exportSaves();
  store = {};
  carryOver();
  store[roof] = run(5200);
  carryOver();
  ok('5,200 after the move is not enough', !lamps().includes('rooftop'));
  importSaves(exportSaves());
  ok('nor by saving and bringing that back in', !lamps().includes('rooftop'));
  importSaves(now);
  ok('one that was kept comes along in a save', lamps().includes('rooftop'));
  store = {};
  carryOver();
  const older = JSON.parse(now);
  delete older.lamps;
  older.best['best4.rooftop.regulars'].score = 5000;
  importSaves(JSON.stringify(older));
  ok('and so does one in a save from before the move', lamps().includes('rooftop'));
}
{
  // the nap pile pays differently since version 3: its scores start again, its stars, its lantern and the gardens it opened stay
  const run = score => JSON.stringify({ score, splits: [], roles: [] }),
    old = 'fluff.best3.nap.regulars';
  store = { [old]: run(7329) };
  carryOver();
  ok('stars from the old nap pile stay', keptStars().nap === 4 && !lamps().includes('nap'));
  ok('and so do the gardens they had opened', doors().includes('snowday') && doors().includes('rooftop'));
  // a browser where the spa gardens had changed long before
  store = {
    'fluff.kept': '{"springs":3}',
    'fluff.lamps': '[]',
    'fluff.best3.nap.dropins': run(8900),
    'fluff.best4.rooftop.regulars': run(5200),
  };
  carryOver();
  ok('also where the other stars were written down long ago', keptStars().nap === 4 && keptStars().springs === 3);
  ok('a lantern earned there stays, and only that one', lamps().join() === 'nap');
  const now = exportSaves();
  ok('the old score itself does not travel as a new one', !JSON.parse(now).best['best4.nap.dropins']);
  store = {};
  importSaves(now);
  ok('stars and lantern travel in a save', keptStars().nap === 4 && lamps().includes('nap'));
  store = {};
  const got = importSaves(
    JSON.stringify({
      game: 'fluff-stop',
      version: 2,
      best: { 'best3.nap.regulars': { score: 8800 }, 'best3.ribbon.regulars': { score: 300 } },
      kept: { springs: 2 },
      lamps: [],
    }),
  );
  ok(
    'a save from yesterday brings them along too, and what did not change comes as it was',
    keptStars().nap === 4 && keptStars().springs >= 2 && lamps().includes('nap') && got.found === 1 && got.old,
  );
  const again = JSON.stringify(store);
  carryOver();
  carryOver();
  ok('starting again and again changes nothing', JSON.stringify(store) === again);
  store = { 'fluff.best4.nap.regulars': run(8900) };
  carryOver();
  ok('a new score lights no old lantern and earns no old stars', !lamps().length && !keptStars().nap);
}
process.exit(f ? 1 : 0);
