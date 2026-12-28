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
  await page.waitForTimeout(900); // the page slides in on the browser's own clock
  await pic('plan');
  await run(() => {
    __game.go('intro');
    __game.adv(3);
    __game.go('play');
    __game.bots(true);
  });
  const until = f =>
    run(f => {
      const ok = new Function('S', 'return ' + f);
      while (!__game.S.over && !ok(__game.S)) __game.adv(1 / 30);
      return !__game.S.over;
    }, f);
  await until('S.time >= 25');
  await pic('play-25');
  // the scarf trio: walking in, one of them posing with places kept for the others, and all three in the picture
  if (await run(() => !!__game.S.friends)) {
    if (await until('S.guests.some(g => g.friends && g.state === "wait")')) await pic('trio-here');
    if (await until('S.guests.filter(g => g.friends && g.state === "spot").length === 1')) await pic('trio-posing');
    if (await until('Object.values(S.friends).some(q => q.done)')) {
      await run(() => __game.adv(0.6));
      await pic('trio-photo');
    }
  }
  await until('S.time >= 60');
  await pic('play-60');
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
