// The usual round of pictures for a garden, to look at with your own eyes. Not a test, so the test runner leaves it alone (.js).
// node tools/game.mjs tools/plans/shots.js 'manual&quality=2&nodemo&all&garden=springs' 1280x720
export default async (page, shot) => {
  const run = (f, a) => page.evaluate(f, a),
    id = await run(() => __game.L.id),
    pic = n => shot(`${id}-${n}`);
  await run(() => {
    __game.setSlots(['k1', 'k2']);
    __game.go('garden');
    __game.adv(1.5);
  });
  await pic('card');
  await run(() => {
    __game.go('plan');
    __game.adv(3);
  });
  await pic('plan');
  await run(() => {
    __game.go('intro');
    __game.adv(3);
    __game.go('play');
    __game.bots(true);
  });
  for (const at of [25, 60, 120]) {
    await run(at => {
      while (__game.S.time < at) __game.adv(0.1);
    }, at);
    await pic('play-' + at);
  }
  // the moment of the next picture
  await run(() => {
    const n = __game.S.photos.length;
    for (let i = 0; i < 4000 && __game.S.photos.length === n; i++) __game.adv(1 / 60);
    __game.adv(0.6);
  });
  await pic('photo');
  await run(() => {
    while (!__game.S.over) __game.adv(0.1);
  });
  for (let i = 0; i < 12 && (await run(() => __game.mode)) !== 'results'; i++) {
    await run(() => __game.adv(1));
    await page.waitForTimeout(150);
  }
  await run(() => __game.adv(4));
  await page.waitForTimeout(3500);
  await pic('results');
  console.log(id, await run(() => __game.S.score));
};
