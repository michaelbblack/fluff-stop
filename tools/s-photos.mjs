export default async (p, shot) => {
  await p.evaluate(() => {
    __game.setSlots(['k1', 'k2']);
    __game.go('choose');
    __game.adv(2.5);
  });
  await shot('g-choose');
  await p.evaluate(() => {
    __game.go('intro');
    __game.adv(3);
    __game.bots(true);
    __game.adv(66, 1 / 30);
  });
  await p.waitForTimeout(2500);
  await shot('g-play1');
  const srcs = await p.evaluate(() => [...document.querySelectorAll('.pola img')].map(i => i.src));
  const fs = await import('fs');
  srcs.forEach((s, i) => fs.writeFileSync(`shots/photo${i}.jpg`, Buffer.from(s.split(',')[1], 'base64')));
};
