export default async (p, shot) => {
  await p.evaluate(() => {
    __game.adv(0.1);
  });
  await shot('i-a');
  await p.evaluate(() => {
    __game.R.grade.tilt.value = 0;
  });
  await shot('i-b');
  await p.evaluate(() => {
    __game.R.bloom.enabled = false;
  });
  await shot('i-c');
};
