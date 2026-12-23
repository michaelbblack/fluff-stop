export default async p => {
  console.log(
    await p.evaluate(async () => {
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
      let seen = new Set();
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
      while (G.S.time < 230 && performance.now() - t0 < 42000 && out.length < 4) {
        G.adv(1, 1 / 20);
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
      return (
        G.L.id +
        ' to ' +
        G.S.time.toFixed(0) +
        's, new shapes ' +
        (R.info.memory.geometries - g0) +
        ' ' +
        JSON.stringify(out)
      );
    }),
  );
};
