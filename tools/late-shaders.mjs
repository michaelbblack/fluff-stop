// Does anything need a new shader in the middle of a day? Plays a whole day and draws ten pictures for every second of it.
// node tools/game.mjs tools/late-shaders.mjs 'manual&quality=1&nodemo&all&garden=neon' 240x135
export default async p => {
  const said = await p.evaluate(async () => {
    // only what gets prepared counts here: with the drawing itself left out, a day takes a quarter of a minute
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'])
      WebGL2RenderingContext.prototype[k] = () => {};
    const G = __game,
      R = G.R.renderer,
      nap = () => new Promise(r => setTimeout(r));
    const out = [];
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
    const P = new Set(R.info.programs.map(q => q.id)),
      keys = R.info.programs.map(q => q.cacheKey);
    let g0 = R.info.memory.geometries;
    const t0 = performance.now();

    const vis = () => {
      const s = new Set();
      G.scene.traverseVisible(o => {
        if (o.isMesh) s.add(o.uuid);
      });
      return s;
    };
    let V = vis();
    const byId = id => {
      let r;
      G.scene.traverse(o => {
        if (o.uuid === id) r = o;
      });
      return r;
    };
    while (!G.S.over && performance.now() - t0 < 90000 && out.length < 4) {
      G.adv(0.1, 1 / 30);
      G.render();
      const nv = vis(),
        fresh = [...nv].filter(x => !V.has(x)).map(byId);
      V = nv;
      for (const q of R.info.programs)
        if (!P.has(q.id)) {
          P.add(q.id);
          const k = q.cacheKey;
          const near = keys
            .map(a => {
              const A = a.split(','),
                B = k.split(',');
              let d = [];
              for (let i = 0; i < Math.max(A.length, B.length); i++)
                if (A[i] !== B[i]) d.push(i + ':' + String(A[i]).slice(0, 30) + '>' + String(B[i]).slice(0, 30));
              return d;
            })
            .sort((a, b) => a.length - b.length)[0];
          out.push([
            G.S.time.toFixed(1),
            q.name,
            q.type,
            'used',
            q.usedTimes,
            k.length,
            'diff',
            near.slice(0, 6).join(' | '),
            'fresh',
            fresh
              .map(o =>
                [
                  o.name,
                  o.geometry.type,
                  o.material.type,
                  o.parent?.name,
                  o.castShadow,
                  o.geometry.attributes.position?.count,
                  o.isInstancedMesh,
                  o.customDepthMaterial?.type,
                ].join('/'),
              )
              .join(' ; ')
              .slice(0, 700),
            'ev',
            G.S.guests.map(g => g.species + g.state).join(),
          ]);
        }
      await nap();
    }
    return { id: G.L.id, time: G.S.time, over: G.S.over, shapes: R.info.memory.geometries - g0, late: out };
  });
  const ok = said.over && !said.late.length;
  console.log(
    `${ok ? 'ok  ' : 'FAIL'} ${said.id} to ${said.time.toFixed(0)}s${said.over ? '' : ', which is not closing time'}, new shapes ${said.shapes}, new shaders ${JSON.stringify(said.late)}`,
  );
  if (!ok) process.exitCode = 1;
};
