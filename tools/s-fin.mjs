export default async (p, shot) => {
  await p.evaluate(() => {
    __game.adv(0.1);
  });
  await shot('l-title');
  await p.evaluate(() => {
    __game.setSlots(['k1', 'k2']);
    __game.picks[0].look = 1;
    __game.picks[1].look = 4;
    __game.go('choose');
    __game.adv(2.5);
  });
  await shot('l-choose');
  await p.evaluate(() => {
    __game.go('plan');
    __game.adv(2.5);
  });
  await shot('l-plan');
  await p.evaluate(() => {
    __game.go('intro');
    __game.adv(3);
    __game.bots(true);
    __game.adv(243, 1 / 30);
    __game.adv(4);
  });
  await p.waitForTimeout(3500);
  await shot('l-results');
};
