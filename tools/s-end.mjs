export default async (p, shot) => {
  await p.evaluate(() => {
    __game.setSlots(['k1', 'k2']);
    __game.go('intro');
    __game.adv(3);
    __game.bots(true);
    __game.adv(100, 1 / 30);
  });
  await shot('g-play2');
  await p.evaluate(() => {
    __game.adv(70, 1 / 30);
  });
  await shot('g-play3');
  await p.evaluate(() => {
    __game.adv(63, 1 / 30);
  });
  await shot('g-play4');
  await p.evaluate(() => {
    __game.adv(12, 1 / 30);
  });
  await p.waitForTimeout(4000);
  await shot('g-results');
  await p.evaluate(() => {
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyG', bubbles: true }));
    __game.adv(0.1);
    document.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyG', bubbles: true }));
    __game.adv(1);
  });
  await p.waitForTimeout(800);
  await shot('g-results2');
};
