export default async (p, shot) => {
  await p.evaluate(() => {
    __game.adv(0.1);
  });
  await shot('g-title');
  await p.evaluate(() => {
    __game.setSlots(['k1', 'k2']);
    __game.go('choose');
    __game.adv(2.5);
  });
  await shot('g-choose');
  await p.evaluate(() => {
    __game.go('plan');
    __game.adv(2.5);
  });
  await shot('g-plan');
  await p.evaluate(() => {
    __game.go('intro');
    __game.adv(3);
    __game.bots(true);
    __game.adv(62);
  });
  await shot('g-play1');
};
