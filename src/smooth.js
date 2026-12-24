// Keeps the picture moving, and keeps a diary of every hitch so its cause can be read off the pause menu.
// Changing the resolution rebuilds every buffer on the graphics card, which is itself a hitch. So it waits for a menu,
// unless the game is running so badly that one short pause is the lesser evil.
const BUDGET = 11; // ms of a 16.7 ms frame: a full garden costs more than the title does, and a laptop without a fan slows down when warm
export function createSmooth({ R, setFurDetail, quality, auto, saveQ, state }) {
  const TIERS = quality > 2 ? [1, 0.86, 0.73, 0.62] : [1, 0.85, 0.7, 0.55];
  let told = false,
    tier = 0,
    want = 0,
    avg = 1 / 60,
    load = 0,
    crawl = 0,
    cool = 1,
    frames = 0,
    late = 0,
    total = 0,
    last = null;
  const diary = [],
    marks = [];
  const apply = why => {
    if (want === tier) return;
    tier = want;
    R.setScale(TIERS[tier]);
    fur();
    cool = 0.4;
    load = crawl = 0;
    api.note(why || 'sharpness changed');
  };
  let away = false;
  const fur = () => setFurDetail([1, 0.75, 0.5, 0.3][tier] * (away ? 0.5 : 1));
  const api = {
    far(v) {
      away = v;
      fur();
    }, // the play camera is high up: half the fur layers look the same from there
    get tier() {
      return tier;
    },
    get diary() {
      return diary;
    },
    get fps() {
      return 1 / avg;
    },
    note(what) {
      marks.push([performance.now(), what]);
      if (marks.length > 24) marks.shift();
    },
    rest(n = 1) {
      cool = n;
    },
    /** Before the gate opens: draw the real garden a few times and settle on the finest picture this machine has time to spare for. */
    trial() {
      const g = R.renderer.getContext(),
        px = new Uint8Array(4),
        one = () => {
          const t = performance.now();
          R.renderer.shadowMap.needsUpdate = true;
          R.render();
          g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); // waits until it is really drawn
          return performance.now() - t;
        },
        cost = n => {
          const a = [];
          for (let i = 0; i < n; i++) a.push(one());
          return a.sort((x, y) => x - y)[n >> 1];
        };
      const t0 = performance.now();
      one();
      if (performance.now() - t0 < 400) for (let i = 0; i < 8; i++) one(); // a resting graphics card needs a moment to wake
      let ms = 0;
      for (let i = 0; i < TIERS.length; i++) {
        tier = want = i;
        R.setScale(TIERS[i]);
        one();
        ms = cost(5);
        if (ms < BUDGET || performance.now() - t0 > 4000) break;
      }
      const ok = ms < BUDGET;
      if (!ok) {
        // not this machine: the plainer picture now, and the lighter garden from the next visit
        R.rich.level = ms < BUDGET * 1.5 ? 1 : 0;
        saveQ(2);
      }
      fur();
      cool = 1;
      api.tried = Math.round(ms * 10) / 10;
      return ok;
    },
    // real: seconds since the last frame. own: what our code used in the frame before, in ms, by part
    frame(real, own, playing) {
      if (document.hidden || real > 5) {
        cool = 0.5;
        return;
      }
      if (cool > 0) {
        cool -= Math.min(real, 0.5);
        last = own;
        if (!playing) apply();
        return;
      }
      frames++;
      total += real;
      const now = performance.now(),
        slow = real > 0.034;
      if (slow) late++;
      if (real > 0.09) {
        const did = marks.filter(m => now - m[0] < real * 1000 + 250).map(m => m[1]),
          sum = last ? last.sim + last.ui + last.draw + last.photo : 0;
        diary.push({
          at: state(),
          gap: Math.round(real * 1000),
          own: Math.round(sum),
          part: last && sum > 12 ? Object.entries(last).sort((a, b) => b[1] - a[1])[0][0] : '',
          did: [...new Set(did)].slice(-3).join(', '),
        });
        if (diary.length > 40) diary.shift();
      }
      last = own;
      const dt = Math.min(real, 0.05);
      avg += (dt - avg) * 0.02; // one long frame says nothing about how fast the machine is
      if (auto()) {
        load = Math.max(0, load + (dt > 0.0215 ? dt : -dt * 0.8));
        crawl = Math.max(0, crawl + (dt > 0.042 ? Math.min(real, 0.25) : -dt));
        if (load > 4 && R.rich?.level > 1) {
          R.rich.level = 1; // the beams go first: no buffers to rebuild, so it can happen in the middle of a day
          load = 0;
          api.note('beams off');
        }
        if (tier === 3 && load > 5 && R.rich?.level === 1) {
          R.rich.level = 0;
          load = 0;
          api.note('reflections off');
        }
        if (load > 5 && want < 3 && want === tier) {
          want = tier + 1;
          load = 0;
        }
        if (crawl > 2.5 && tier < 3) {
          want = Math.min(3, tier + (dt > 0.049 ? 2 : 1));
          apply('sharpness lowered to keep up');
        }
        if (tier === 3 && load > 8 && !told) {
          told = true; // once is enough
          saveQ(quality - 1);
        }
      }
      if (!playing) apply();
    },
    report() {
      const c = R.renderer.domElement,
        i = R.renderer.info.render,
        W = diary.slice(-7).reverse();
      const lots = diary.filter(d => d.own > d.gap * 0.5).length;
      return {
        fps: total ? Math.round(frames / total) : 0,
        late: frames ? late / frames : 0,
        n: diary.length,
        own: lots,
        size: `${c.width} × ${c.height}`,
        tier,
        look: ['Light', 'Medium', 'Full', 'Showpiece'][quality],
        extras: R.rich ? R.rich.level : -1,
        tried: api.tried,
        tris: i.triangles,
        calls: i.calls,
        rows: W,
        minutes: total / 60,
        gpu: gpu(),
      };
    },
  };
  const gpu = () => {
    try {
      const g = R.renderer.getContext(),
        e = g.getExtension('WEBGL_debug_renderer_info');
      return String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)).slice(0, 60);
    } catch {
      return '';
    }
  };
  return api;
}
