export default async p => {
  const r = await p.evaluate(async () => {
    const a = __game.audio;
    a.resume();
    await new Promise(r => setTimeout(r, 300));
    const st = a.state;
    const slices = [];
    let more = true;
    while (more) {
      const t = performance.now();
      more = a.prewarm(0.01) || a._q.length > 0;
      slices.push(performance.now() - t);
      if (slices.length > 400) break;
    }
    return { st, n: slices.length, max: Math.max(...slices), total: slices.reduce((x, y) => x + y, 0) };
  });
  console.log(r);
};
