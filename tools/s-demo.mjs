// stills from the how-to-play demo: one per step, at a telling moment. Args via STEPS=0,1,2
const at = [3.5, 2.9, 7.2, 3.2, 4, 3, 5.6, 3, 7.6, 6, 2];
export default async (p, shot) => {
  const steps = (process.env.STEPS || '0,1,2').split(',').map(Number);
  await p.evaluate(() => {
    __game.adv(0.5);
  });
  await p.keyboard.press('KeyG');
  await p.evaluate(() => __game.adv(0.2));
  console.log(await p.evaluate(() => __game.mode));
  for (const n of steps) {
    await p.evaluate(
      ([n, s]) => {
        const D = __game.demo.d;
        if (D.beat !== n) D.seek(n);
        __game.demo.beat = -1;
        __game.demo.p = false;
        __game.adv(s, 1 / 30);
      },
      [n, at[n]],
    );
    await p.waitForTimeout(700);
    await shot('d' + n);
  }
};
