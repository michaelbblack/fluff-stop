// stills of Bee, PJ and Kiko: choose screen, at work, photo pose
export default async (p, shot) => {
  const w = process.env.W || 'a';
  await p.evaluate(() => {
    __game.setSlots(['k1', 'k2']);
  });
  if (w === 'a') {
    await p.evaluate(() => {
      __game.go('choose');
      __game.adv(2.5);
    });
    await p.waitForTimeout(900);
    await shot('c-choose');
    return;
  }
  if (w === 'b') {
    await p.evaluate(() => {
      __game.picks[0].look = 2;
      __game.picks[1].look = 0;
      __game.go('choose');
      __game.adv(2.5);
    });
    await p.waitForTimeout(900);
    await shot('c-choose2');
    return;
  }
  await p.evaluate(w => {
    __game.picks[0].look = w === 'c' ? 0 : 2;
    __game.picks[1].look = 1;
    __game.go('intro');
    __game.adv(3);
    __game.bots(true);
    __game.adv(w === 'c' ? 44 : 70, 1 / 30);
  }, w);
  await p.waitForTimeout(700);
  await shot('c-play-' + w);
  await p.evaluate(() => {
    const S = __game.S,
      a = S.players[0],
      c = __game.camera;
    __game.adv(0.05);
    c.position.set(a.x + 1.2, 2.6, a.z + 5.2);
    c.fov = 32;
    c.lookAt(a.x, 0.7, a.z);
    c.updateProjectionMatrix();
    __game.R.grade.tilt.value = 0.2;
  });
  await shot('c-close-' + w);
};
