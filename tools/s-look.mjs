export default async (p, shot) => {
  await p.evaluate(() => {
    __game.adv(0.1);
  });
  await shot('h-title');
  await p.evaluate(() => {
    __game.setSlots(['k1', 'k2']);
    __game.go('intro');
    __game.adv(3);
    __game.bots(true);
    __game.setSlots(['k1', 'k2']);
    __game.adv(27, 1 / 30);
  });
  await shot('h-a');
  await p.evaluate(() => {
    __game.adv(40, 1 / 30);
  });
  await p.waitForTimeout(2500);
  await shot('h-b');
};
