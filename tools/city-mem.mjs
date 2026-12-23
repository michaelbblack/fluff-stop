export default async p => {
  const go = async id => {
    const ms = await p.evaluate(
      id =>
        new Promise(r => {
          const t0 = performance.now();
          __game.travel(id, () => {
            const t = performance.now() - t0;
            __game.setSlots(['k1', 'k2']);
            __game.go('intro');
            r(t | 0);
          });
        }),
      id,
    );
    await p.waitForFunction(id => __game.L.id === id && __game.mode === 'intro', id, { timeout: 80000 });
    console.log(
      id,
      'load ms',
      ms,
      JSON.stringify(
        await p.evaluate(() => {
          __game.adv(0.2);
          __game.render();
          const i = __game.R.renderer.info;
          return { ...i.memory, prog: i.programs.length };
        }),
      ),
    );
  };
  for (const id of (process.env.SEQ || 'maple,rooftop,square,neon,lagoon,rooftop,square,neon').split(',')) await go(id);
};
