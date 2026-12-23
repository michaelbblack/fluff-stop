// VIEWS=play,title,choose,late IDS=... PRE=...
export default async (p, shot) => {
  const V = (process.env.VIEWS || 'play').split(','),
    pre = process.env.PRE || 'c-';
  for (const id of process.env.IDS.split(',')) {
    await p.evaluate(
      id =>
        __game.travel(id, () => {
          __game.setSlots(['k1', 'k2']);
          __game.go('intro');
        }),
      id,
    );
    await p.waitForFunction(id => __game.L.id === id && __game.mode === 'intro', id, { timeout: 80000 });
    await p.evaluate(() => {
      __game.adv(3);
      __game.bots(true);
      __game.adv(8, 1 / 20);
    });
    await p.waitForTimeout(1500);
    if (V.includes('play')) await shot(pre + id);
    if (V.includes('late')) {
      await p.evaluate(() => {
        __game.S.time = 215;
        __game.adv(0.5);
      });
      await shot(pre + id + '-late');
    }
    if (V.includes('title')) {
      await p.evaluate(() => {
        __game.go('title');
        __game.adv(3);
      });
      await shot(pre + id + '-title');
    }
    if (V.includes('choose')) {
      await p.evaluate(() => {
        __game.setSlots(['k1', 'k2']);
        __game.go('choose');
        __game.adv(3);
      });
      await shot(pre + id + '-choose');
    }
  }
};
