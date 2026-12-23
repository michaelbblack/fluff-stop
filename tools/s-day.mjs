export default async (p, shot) => {
  await p.evaluate(() => { __game.setSlots(['k1', 'k2']); __game.go('intro'); __game.adv(3); __game.bots(true); __game.adv(50, 1/30); }); await p.waitForTimeout(1800);
  // close-up beauty views of live play
  await p.evaluate(() => { __game.adv(.2); const c = __game.camera; c.position.set(.2, 3.2, 3.2); c.fov = 38; c.lookAt(-.6, .3, -3.2); c.updateProjectionMatrix(); __game.R.grade.tilt.value = .3; }); await shot('j-pools');
  await p.evaluate(() => { __game.adv(110, 1/30); }); await shot('j-gold');
  await p.evaluate(() => { const c = __game.camera; c.position.set(6.9, 3.4, 4.2); c.fov = 40; c.lookAt(6.7, .3, -2); c.updateProjectionMatrix(); __game.R.grade.tilt.value = .3; }); await shot('j-mats');
};
