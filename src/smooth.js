// Keeps the picture moving, and keeps a diary of every hitch so its cause can be read off the pause menu.
// Every few seconds it counts the pictures that missed their turn on the screen. A few now and then are nothing. A steady
// trickle is what choppy looks like, and then something goes: the beams first, then sharpness, then reflections.
// Changing the sharpness rebuilds every buffer on the graphics card, which is itself a hitch. So a mild case waits for a
// menu, and only a bad one is put right in the middle of a day.
const BUDGET = 11; // ms of a 16.7 ms frame: a full garden costs more than the title does, and a laptop without a fan slows down when warm
const SPAN = 4, // seconds in one count
  MILD = 0.07, // this share of missed turns, over four counts, is choppy
  BAD = 0.15, // and this, twice running, is worth one short pause to be rid of
  AWFUL = 0.4, // nobody waits for a second count of this
  CALM = 300, // seconds of smooth play before a step is given back, in a menu
  CAPPED = 0.0185, // seconds: a screen slower than 60 a second
  PROBE = 8; // pictures left out to see how often this screen asks for one at all
export function createSmooth({ R, setFurDetail, quality, auto, saveQ, state, kept = null }) {
  const TIERS = quality > 2 ? [1, 0.86, 0.73, 0.62] : [1, 0.85, 0.7, 0.55];
  let told = false,
    tier = 0,
    want = 0,
    cool = 1,
    frames = 0,
    late = 0,
    total = 0,
    clock = 0, // all the time that went by, for the diary
    last = null,
    turn = 1 / 60, // seconds between two pictures when nothing is in the way. Never less than a 60th: that is all we ask for
    probe = PROBE,
    asked = 0, // when that was last tried, on the clock
    odd = false, // is the count under way one from a menu?
    span = { n: 0, t: 0, missed: 0, half: 0, quick: 0 },
    settled = 0, // share missed when a plainer picture turned out not to help
    until = 0, // and how long that holds
    hold = 60,
    maybe = false, // the last count looked like a screen that only gives 30 a second
    known = false, // and this is the machine, not the screen: we have asked
    calm = 0, // seconds of smooth play since the last step
    patience = CALM,
    rose = false, // a step was given back, and has not proved itself yet
    low = 0; // choppy counts with nothing left to give
  const trail = [], // what was missed before each step of this descent
    past = [], // shares missed in the last four counts
    tail = [], // did the last few pictures take two turns?
    seen = [];
  const diary = [],
    marks = [];
  const apply = why => {
    if (want === tier) return;
    tier = want;
    R.setScale(TIERS[tier]);
    fur();
    cool = 0.4;
    recount();
    api.note(why || 'sharpness changed');
  };
  let away = false;
  const fur = () => setFurDetail([1, 0.75, 0.5, 0.3][tier] * (away ? 0.5 : 1));
  const recount = () => {
    span = { n: 0, t: 0, missed: 0, half: 0, quick: 0 };
    past.length = 0;
  };
  // once a plainer game is booked for next time, nothing said about this one replaces that
  const keep = () => told || saveQ(quality, { tier: want, level: R.rich?.level });
  /** One step down. The cheap ones happen at once; sharpness is only asked for here, and changed by apply(). */
  const ease = share => {
    if (rose) patience *= 4; // that was too much after all
    rose = false;
    calm = 0;
    trail.push({ share, tier, level: R.rich?.level });
    const was = trail.at(-3);
    if (was && share < 0.6 && share > was.share * 0.85) {
      // two steps in a row changed nothing, so the picture is not the trouble: have those two back, and leave it unless it gets much worse
      if (R.rich) R.rich.level = was.level;
      want = was.tier;
      settled = share;
      until = clock + (hold *= 2);
      trail.length = 0;
    } else if (R.rich?.level > 1) {
      R.rich.level = 1; // the beams go first: no buffers to rebuild, so it can happen in the middle of a day
      api.note('beams off');
    } else if (tier < 3) want = tier + 1;
    else if (R.rich?.level === 1) {
      R.rich.level = 0;
      api.note('reflections off');
    } else {
      if (++low < 4 || told) return;
      told = true; // nothing left to give, and it goes on. Once is enough
      return saveQ(quality - 1);
    }
    keep();
  };
  /** One step up again, in a menu, after a long smooth stretch: a burst of something else on this computer should not cost the evening. */
  const rise = () => {
    if (told || turn > CAPPED || calm < patience || want !== tier) return;
    if (R.rich?.level === 0) R.rich.level = 1;
    else if (tier > 0) want = tier - 1;
    else if (R.rich?.level === 1) R.rich.level = 2;
    else return;
    calm = 0;
    rose = true;
    keep();
  };
  /** A count is full: is it choppy? */
  const judge = playing => {
    const share = span.missed / span.n,
      all = span.half / span.n;
    // every picture takes two turns: a screen or browser that only gives 30 a second looks just like that.
    // It may have begun in the middle of this count, so nothing goes before the next one has been heard
    const slow = all > 0.5 || tail.filter(Boolean).length >= 9;
    if (!slow) known = maybe = false;
    else if (!known && (!maybe || all > 0.8)) {
      if (maybe) {
        probe = PROBE;
        known = true;
      }
      maybe = !maybe;
      return recount();
    }
    maybe = false;
    if (turn > CAPPED && span.quick > span.n * 0.02) {
      // it was capped, and may not be any more: on battery, then plugged in
      if (span.t / span.n < turn * 0.8) turn = 1 / 60;
      else probe = PROBE;
      return recount();
    }
    past.push(share);
    if (past.length > 4) past.shift();
    const mean = past.reduce((a, b) => a + b, 0) / past.length,
      sure = past.length === 4;
    if (sure && mean <= MILD) trail.length = low = 0; // whatever went before has helped
    if (settled && ((sure && mean <= MILD) || clock > until)) settled = 0;
    if (share <= MILD && playing) {
      calm += span.t;
      if (calm > 90) rose = false;
    }
    // a burst of something else on this computer is over in a few seconds. Only what lasts is the picture's doing
    const bad = share > AWFUL || (share > BAD && past.at(-2) > BAD),
      mild = sure && mean > MILD && Math.min(...past) > MILD * 0.6;
    if (auto()) {
      if (want === tier && (bad || mild) && share > (settled ? settled * 1.5 + 0.05 : 0)) {
        ease(Math.max(share, mean));
        if (playing && bad && want > tier) apply('sharpness lowered to keep up');
        recount();
        cool = Math.max(cool, 0.5);
        return;
      }
      if (playing && want > tier && bad) return apply('sharpness lowered to keep up'); // it got worse while waiting for a menu
    }
    span = { n: 0, t: 0, missed: 0, half: 0, quick: 0 };
  };
  const api = {
    /** True while no picture is wanted: the last one stays, and we listen how often the screen asks for the next. */
    get still() {
      return probe > 0;
    },
    get turn() {
      return turn;
    },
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
    note(what) {
      marks.push([performance.now(), what]);
      if (marks.length > 24) marks.shift();
    },
    rest(n = 1) {
      cool = n;
    },
    /** Without a trial: begin where an earlier evening settled. */
    start() {
      if (!kept?.tier || !auto()) return;
      tier = want = Math.min(3, kept.tier);
      R.setScale(TIERS[tier]);
      fur();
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
      // what an earlier evening settled on is where this one starts
      if (kept?.level < 2) R.rich.level = kept.level;
      for (let i = Math.min(3, kept?.tier || 0); i < TIERS.length; i++) {
        tier = want = i;
        R.setScale(TIERS[i]);
        one();
        ms = cost(5);
        if (ms < BUDGET || performance.now() - t0 > 4000) break;
      }
      const ok = ms < BUDGET;
      if (!ok) {
        // not this machine: the plainer picture now, and the lighter garden from the next visit
        R.rich.level = Math.min(R.rich.level, ms < BUDGET * 1.5 ? 1 : 0);
        saveQ(2);
        told = true;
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
        recount();
        return;
      }
      clock += real;
      if (probe > 0) {
        seen.push(real);
        if (--probe) return;
        // the first few still wait for pictures from before
        const a = seen
          .splice(0)
          .slice(3)
          .sort((x, y) => x - y);
        const gap = a[a.length >> 1];
        turn = gap > CAPPED && gap < 0.055 ? gap : 1 / 60;
        asked = clock;
        cool = 0.3;
        recount();
        last = own;
        return;
      }
      const two = real > 0.028 && real < 0.039 && turn < 0.028;
      tail.push(two);
      if (tail.length > 12) tail.shift();
      if (odd === playing) {
        odd = !playing;
        recount(); // a menu and a day are not counted together
        // plugged in again, with a picture that takes two turns anyway: that looks just like the old limit. Nobody sees us ask in a menu
        if (odd && turn > CAPPED && clock - asked > 5) {
          probe = PROBE;
          return;
        }
        if (odd && auto()) rise();
      }
      if (cool > 0) {
        cool -= Math.min(real, 0.5);
        last = own;
        if (!playing) apply();
        return;
      }
      const now = performance.now(),
        missed = real > turn * 1.4;
      if (playing) {
        frames++;
        total += real;
        if (missed) late++;
      }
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
      span.n++;
      span.t += Math.min(real, 0.25);
      if (missed) span.missed++;
      if (two) span.half++;
      if (real < turn * 0.7) span.quick++;
      if (span.t > SPAN) judge(playing);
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
        most: Math.round(1 / turn),
        auto: auto(),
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
        minutes: clock / 60,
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
