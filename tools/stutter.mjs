// Looks for hitches: longest stretch the game is stuck in one frame, and anything the graphics card has to prepare in the middle of a day. GAME=file node tools/game.mjs tools/stutter.mjs 'manual&quality=1&nodemo' 480x270
export default async p => {
  const r = await p.evaluate(async () => {
    const G = __game,
      R = G.R.renderer,
      nap = () => new Promise(r => setTimeout(r));
    G.setSlots(['k1', 'k2']);
    G.go('choose');
    G.adv(0.1);
    G.render();
    G.go('plan');
    G.adv(0.2);
    G.render();
    G.go('intro');
    G.adv(3);
    G.bots(true);
    G.render();
    await nap();
    const P = new Set(R.info.programs.map(q => q.id)),
      g0 = R.info.memory.geometries,
      late = [],
      ms = [];
    let n = 0;
    const t0 = performance.now(),
      gl = R.getContext();
    while (G.S.time < 150 && performance.now() - t0 < 50000) {
      const a = performance.now();
      G.adv(1 / 30, 1 / 30);
      ms.push([performance.now() - a, G.S.time.toFixed(1), G.S.photos.length]);
      if (++n % 24 === 0) {
        G.render();
        gl.finish();
        for (const q of R.info.programs)
          if (!P.has(q.id)) {
            P.add(q.id);
            late.push(q.name + ' at ' + G.S.time.toFixed(1) + 's');
          }
        await nap();
      }
    }
    const s = ms.map(m => m[0]).sort((a, b) => a - b);
    return {
      played: +G.S.time.toFixed(0),
      photos: G.S.photos.length,
      pics: document.querySelectorAll('.polas .pola').length,
      median: s[s.length >> 1].toFixed(2),
      longest: ms
        .sort((a, b) => b[0] - a[0])
        .slice(0, 6)
        .map(m => `${m[0].toFixed(0)}ms at ${m[1]}s`),
      over50ms: s.filter(v => v > 50).length,
      shadersMidPlay: late,
      newShapesMidPlay: R.info.memory.geometries - g0,
    };
  });
  console.log(JSON.stringify(r, null, 1));
};
