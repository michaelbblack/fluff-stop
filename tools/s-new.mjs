// stills of the new screens as a controller player sees them
export default async (p, shot) => {
  await p.evaluate(() => {
    const mk = i => ({
      id: 'pad',
      index: i,
      connected: true,
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    });
    window.__pads = [mk(0), mk(1)];
    navigator.getGamepads = () => __pads;
    __game.adv(0.3);
    __game.slots[0] = 'g0';
  });
  if (process.env.W === 'a') {
    await p.evaluate(() => {
      __game.setSlots(['k1', 'k2']);
      __game.go('intro');
      __game.adv(3);
      __game.bots(true);
      __game.adv(60, 1 / 30);
    });
    await p.keyboard.press('Escape');
    await p.evaluate(() => __game.adv(0.3));
    for (let i = 0; i < 1; i++) {
      await p.keyboard.press('ArrowUp');
      await p.evaluate(() => __game.adv(0.1));
    }
    await shot('n-menu');
    await p.keyboard.press('Enter');
    await p.evaluate(() => __game.adv(3));
    await p.waitForTimeout(900);
    await shot('n-title');
  } else {
    await p.evaluate(() => {
      __pads[0].buttons[2] = { pressed: true, value: 1 };
      __game.adv(0.05);
      __pads[0].buttons[2] = { pressed: false, value: 0 };
      __game.adv(0.1);
    });
    for (const [n, s] of [
      [2, 3.6],
      [6, 5.6],
      [10, 1.5],
    ]) {
      await p.evaluate(
        ([n, s]) => {
          __game.demo.d.seek(n);
          __game.demo.beat = -1;
          __game.demo.p = false;
          __game.adv(s, 1 / 30);
        },
        [n, s],
      );
      await p.waitForTimeout(1500);
      await shot('n' + n);
    }
  }
};
