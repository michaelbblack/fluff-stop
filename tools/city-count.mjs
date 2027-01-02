export default async p => {
  for (const id of ['springs', 'maple', 'rooftop', 'square', 'neon', 'beach', 'hotel']) {
    await p.evaluate(
      id =>
        __game.travel(id, () => {
          __game.setSlots(['k1', 'k2']);
          __game.go('intro');
        }),
      id,
    );
    await p.waitForFunction(id => __game.L.id === id && __game.mode === 'intro', id, { timeout: 80000 });
    console.log(
      id,
      JSON.stringify(
        await p.evaluate(() => {
          let root;
          const s = __game.scene || __game.env?.root?.parent;
          if (!s) return Object.keys(__game);
          root = s.children.find(c => c.name === 'env');
          let t = 0,
            d = 0,
            pl = 0,
            o2 = [];
          root.traverse(o => {
            if (o.isPointLight) pl++;
            if (o.isMesh) {
              d++;
              const g = o.geometry,
                n =
                  ((g.index ? g.index.count : g.attributes.position.count) / 3) *
                  (o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? g.instanceCount : 1);
              t += n;
              o2.push(n | 0);
            }
          });
          return { t: t | 0, d, pl, o2 };
        }),
      ),
    );
  }
};
