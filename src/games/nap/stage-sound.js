// What a nap pile sounds and feels like. Notes come from one soft chord, so that however fast they follow each other it stays a lullaby.
export const ROLL = 6.2; // metres a second: how fast a breath rolls across the quilt
const CHORD = [1, 1.26, 1.5, 1.68, 2],
  LOW = { bunny: 0.95, duck: 0.85, sheep: 0.85, capybara: 0.8 };

export function createVoice(ctx, beds, quilt) {
  const { audio, fx, hap, pan, ui } = ctx,
    soon = []; // things to do a little later: [seconds, function]. Cleared with the day
  let said = 0;
  const later = (t, f) => soon.push([t, f]),
    play = (n, x, gain = 1, pitch = 1, at = 0) => audio.play(n, { pan: pan(x), gain, pitch, at }),
    both = (a, b, ms) => {
      hap(0, a, b, ms);
      hap(1, a, b, ms);
    };
  /** A breath goes round the pile: hearts rise from the west edge to the east, each a note of the chord. The last one starts in the middle. */
  function breath(S, big) {
    play('do_wake', 0, 0.9, 0.62);
    play('floof', 0, big ? 0.55 : 0.35, 0.55);
    for (let k = 0; k < 6; k++)
      later(k * 0.11, () =>
        both(0.1 + 0.05 * Math.sin((k / 5) * Math.PI), 0.32 * Math.sin(((k + 0.7) / 6.4) * Math.PI), 130),
      );
    let n = 0;
    const way = g => (big ? Math.hypot(g.x, g.z + 0.8) * 0.2 : (g.x + 6) / ROLL),
      list = S.guests.filter(g => g.at === 'asleep' && g.hearts).sort((a, b) => way(a) - way(b));
    const step = Math.ceil(list.length / 10);
    for (const g of list) {
      const t = 0.15 + way(g),
        k = n++;
      later(t, () => {
        beds.of(g.id).sigh = 1.3; // its hearts rise and are gone
        beds.of(g.id).vel += 0.9;
        if (k % step === 0) play('heart', g.x, 0.42, CHORD[(k / step) % 5] * (k / step < 5 ? 0.75 : 1));
      });
    }
  }
  const ON = {
    pick(e) {
      play('pickup', e.x);
      play('voice_' + e.species, e.x, 0.7);
      fx.burst('hearts', e.x, 1, e.z, { count: 2 });
      hap(e.p, 0.08, 0.3, 70);
    },
    swap(e) {
      play('pickup', e.x);
      play('place', e.x, 0.7, 1, 0.09);
      play('voice_' + e.species, e.x, 0.6);
      hap(e.p, 0.08, 0.3, 90);
    },
    putBack(e) {
      play('place', e.x);
      hap(e.p, 0.12, 0.12, 60);
    },
    turn(e) {
      play('toss', e.x, 0.45, 1.3);
      play('ui_move', e.x, 0.6, 1.2);
      hap(e.p, 0, 0.22, 35);
    },
    tucked(e, S) {
      const g = S.byId[e.g],
        v = beds.of(e.g),
        size = g ? (g.spot?.w || 1) * (g.spot?.h || 1) : 1;
      v.vel += 3.2; // down into the filling and up again
      v.pop = e.hearts ? 1.7 : 0;
      later(0.24, () => {
        if (!g?.spot) return;
        const q = g.spot;
        quilt.poke(q.x, q.z, 0.05 + size * 0.012);
        play('floof', q.x, 0.4 + size * 0.05, 1.15 - size * 0.07);
        play('voice_' + e.species, q.x, 0.45, LOW[e.species]);
        fx.burst('floof', q.x, 0.25, q.z, { count: 5 + size * 2 });
        for (let k = 0; k < e.hearts; k++) play('heart', q.x, 0.6, CHORD[k * 2] * 0.9, 0.1 + k * 0.1);
        if (e.pair) both(0.35, 0.4, 190);
        else hap(e.p, 0.12 + size * 0.05, 0.3, 90 + size * 14);
      });
    },
    snug(e) {
      const v = beds.of(e.g);
      later(0.22, () => (v.vel += 1.9));
    },
    heart(e, S) {
      const v = beds.of(e.g),
        g = S.byId[e.g];
      if (g && g.t > 0.1) v.pop = 1.7;
    },
    golden(e, S) {
      later(0.34, () => {
        const n = S.byId[e.g]?.hearts ?? 0;
        beds.of(e.g).vel += 1.2;
        // closed in, but with one heart at most: a contented sigh. The chord is for a sleep that pays
        if (n < 2) return play('floof', e.x, 0.3, 1.2);
        for (let k = 0; k <= n; k++) play('star', e.x, 0.34, CHORD[k], k * 0.09);
        fx.burst('sparkle', e.x, 0.9, e.z, { count: n > 2 ? 20 : 8, color: '#ffcf5e' });
        if (n > 2) fx.burst('wave', e.x, 0.12, e.z, { r: 1.5, color: '#ffc04a', life: 1, a: 0.4 });
        if (e.p >= 0) hap(e.p, 0.1, 0.14 + n * 0.12, 90 + n * 45);
      });
    },
    rested(e) {
      play('voice_' + e.species, e.x, 0.95, 1.12);
      if (e.hearts < 2) return; // a nap without a dream: a quiet goodbye
      play('best', e.x, 0.12 + e.hearts * 0.13);
      fx.burst('sparkle', e.x, 1.1, e.z, { count: e.hearts * 7, color: '#ffcf5e' });
      if (e.hearts > 2) {
        fx.burst('confetti', e.x, 1.5, e.z, { count: 46 });
        fx.burst('wave', e.x, 0.14, e.z, { r: 2, color: '#ffc04a', life: 1, a: 0.35 });
        both(0.25, 0.55, 260);
      } else both(0.05, 0.2, 90);
    },
    dream(e) {
      if (e.hearts < 2) return;
      play('ready', e.x, 0.4, 0.8 + e.hearts * 0.12);
      fx.burst('sparkle', e.x, 1.3, e.z, { count: 5 + e.hearts * 4, color: '#ffcf5e' });
      if (e.hearts > 2) both(0.15, 0.4, 200);
    },
    nudge(e) {
      play('do_pet', e.x, 0.3, 1.2);
      beds.of(e.g).vel += 1.1;
      hap(e.p, 0, 0.1, 40);
    },
    cuddled(e) {
      play('yawn', e.x, 0.8, 1.1);
      play('voice_' + e.species, e.x, 0.6, 1, 0.25);
      fx.burst('hearts', e.x, 1.2, e.z, { count: 3 });
      hap(e.p, 0.05, 0.3, 130);
    },
    breath: (e, S) => breath(S, false),
    stay() {
      play('sunset', 0, 0.55);
      both(0.1, 0.25, 200);
    },
    stepUp(e) {
      play('arrive', e.x, 0.6);
      fx.burst('sparkle', e.x, 1, e.z, { count: 6 });
    },
    fullQuilt() {
      ui.board('<b>Not a square to spare!</b>');
      said = 3;
      play('best', 0, 0.8);
      for (let k = 0; k < 5; k++)
        later(k * 0.13, () => fx.burst('confetti', (k - 2) * 2.6, 1.7, -0.8 + (k % 2) * 1.4, { count: 26 }));
      both(0.4, 0.6, 320);
    },
    taken(e) {
      play('ui_back', e.x, 0.6);
      hap(e.p, 0.2, 0.05, 60);
    },
    undo(e) {
      play('toss', e.x, 0.7, 0.85);
      play('voice_' + e.species, e.x, 0.5, 1.15);
      hap(e.p, 0.05, 0.25, 70);
    },
    handOver(e) {
      play('catch', e.x, 0.8);
      fx.burst('hearts', e.x, 1.1, e.z, { count: 3 });
      both(0.1, 0.3, 80);
    },
    home(e) {
      play('leave', e.x, 0.6);
    },
    closing(e, S) {
      ui.board('');
      said = 0;
      play('sunset', 0);
      breath(S, true);
      later(4.2, () => play('do_wake', 0, 0.8, 0.55));
    },
  };
  let flyT = 0;
  return {
    handle(e, S) {
      const f = ON[e.type];
      if (!f) return false;
      f(e, S);
      return true;
    },
    /** end: seconds since closing, or below 0. */
    update(dt, S, end) {
      for (let i = soon.length - 1; i >= 0; i--)
        if ((soon[i][0] -= dt) <= 0) {
          const [, f] = soon[i];
          soon.splice(i, 1);
          f();
        }
      if (said > 0 && (said -= dt) <= 0) ui.board('');
      if (end < 0 || (flyT -= dt) > 0) return;
      flyT = 0.09; // dreams drift off the quilt like fireflies
      const g = S.guests[(Math.random() * S.guests.length) | 0];
      if (g?.at === 'asleep') fx.burst('trail', g.x + Math.random() - 0.5, 1.2, g.z, { color: '#ffd27a' });
    },
    reset() {
      soon.length = 0;
      if (said > 0) ui.board('');
      said = 0;
    },
  };
}
