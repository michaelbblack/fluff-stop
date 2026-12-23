export default async (p, shot) => {
  await p.evaluate(() => {
    __game.setSlots(['k1', 'k2']);
    __game.go('intro');
    __game.adv(3);
    __game.bots(true);
    __game.adv(232, 1 / 30);
  });
  await p.waitForTimeout(1500);
  await shot('k-low');
};
