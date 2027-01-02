// Ribbon Night on screen: reads the rules' plain objects every frame and draws the night from them. Nothing here changes the game.
import * as THREE from 'three';
import { touching } from './lines.js';
import { createBits } from './stage-bits.js';
import { FIN, SPEED, along, createCues, near } from './stage-cues.js';
import { GLOW, RING, createGlow } from './stage-glow.js';
import { createNight } from './stage-night.js';
import { createStars } from './stage-stars.js';
import { createRugs } from './stage-rugs.js';
import { LAMP, createSet } from './stage-set.js';
import { RGB, createSilk, dyeOf } from './stage-silk.js';
import { SPOOL, createStands } from './stage-stands.js';
import { UNIT } from './sky.js';
import css from './style.css';
const WARM = [1, 0.62, 0.26],
  CREAM = [1, 0.93, 0.8],
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  smooth = t => t * t * (3 - 2 * t),
  PAWS = [
    [1, 0.3, 0.13],
    [0.09, 0.55, 1],
  ], // the ring at each player's feet, as the shell draws it
  COOL = [0.42, 0.62, 1];
/** Every ribbon hangs at a height of its own, so they pass over each other where they cross. */
const high = id => 0.95 + (id % 8) * 0.045;
const HOLD = 0.74;
export function createStage(scene, { quality = 2, ctx }) {
  if (!document.getElementById('ribbon-css')) {
    const s = document.createElement('style');
    s.id = 'ribbon-css';
    s.textContent = css;
    document.head.append(s);
  }
  document.body.classList.add('ribbon-night');
  const root = new THREE.Group();
  root.name = 'ribbon night';
  scene.add(root);
  const set = createSet(root, quality),
    silk = createSilk(root, quality),
    glow = createGlow(root),
    { stars, lanterns, spools, knots } = createBits(root, quality),
    cues = createCues(ctx),
    stands = createStands({ set, silk, glow, spools }),
    night = createNight(scene, quality);
  let S = null, // the day on screen
    T = 0,
    known = false,
    fin = 0, // 0..1: how far into the last look from above
    over = false,
    sky = null,
    ribbons = [],
    posts = [],
    rugs = null,
    F = 0, // seconds into the last look
    show = [], // and when each ribbon lights up again in it
    calm = 1; // with many stars out each gives a little less light, or the lawn and the sleepers would drown in it
  const now = { S: null, T: 0, F: 0, fin: 0, over: false, calm: 1, rugs: null }; // the same, for the stars
  function reset(day) {
    S = day;
    fin = 0;
    stands.ring(0);
    over = false;
    sky = null;
    paper.clear();
    cues.clear();
    ribbons = day.ribbons.map(() => ({
      set: null,
      pulse: -99,
      lit: 0.72,
      halo: 0,
      twang: 0,
      bends: 0,
      turn: 0,
      n: 0,
      ends: [end(), end()],
    }));
    posts = day.posts.map(() => ({ on: [0, 0, 0], next: [0, 0, 0], wait: 0, flash: 0, lit: 0, glow: 0, c: 0 }));
    rugs = createRugs(day, set, glow, stars, silk, paper, veil);
    F = 0;
    show = [];
  }
  const end = () => ({ key: '', x: 0, y: 0, z: 0, ox: 0, oy: 0, oz: 0, tx: 0, tz: 0 });

  // ---- the players: a cool light behind them and a clear ring, for the cats are as dark as the lawn
  const paws = [
    { x: 0, z: 0, up: 0 },
    { x: 0, z: 0, up: 0 },
  ];
  function drawPaws(al, playing) {
    S.players.forEach((p, i) => {
      const q = paws[i];
      q.x = p._x === undefined ? p.x : p._x + (p.x - p._x) * al;
      q.z = p._z === undefined ? p.z : p._z + (p.z - p._z) * al;
      if (!playing) return;
      glow.face(GLOW, q.x, 0.62, q.z, 0.95, COOL, 0.42, -0.55, 0.5);
      glow.floor(RING, q.x, q.z, 0.52, PAWS[i], 0.9, 0, 0.075);
    });
  }
  /** Whatever hangs in front of a player goes see-through: 1 is clear of them, 0.4 right over them. */
  function veil(x, y, z, r) {
    if (over) return 1;
    let v = 1;
    for (const q of paws) {
      const d = Math.hypot(x - q.x, (y - 0.6) * 0.656 - (z - q.z) * 0.755);
      v = Math.min(v, 0.4 + 0.6 * smooth(clamp((d - r - 0.1) / 0.35)));
    }
    return v;
  }
  const paper = createStars({ stars, glow, now, high, lamp: at => lamp(at), veil });

  // ---- ribbons
  const place = (r, e, v, al, dt) => {
    // where an end of the band is now. When it changes hands it glides there from where it was
    const E = r.ends[e],
      w = v.ends[e],
      key = E.at === 'paw' ? 'paw' : E.at + E.post;
    let x = E.x,
      y = E.at === 'post' && E.post >= 0 ? high(r.id) : SPOOL,
      z = E.z;
    if (E.at === 'paw') {
      const p = S.players[E.p],
        px = p._x === undefined ? p.x : p._x + (p.x - p._x) * al,
        pz = p._z === undefined ? p.z : p._z + (p.z - p._z) * al;
      x = px + Math.sin(p.heading) * 0.3;
      z = pz + Math.cos(p.heading) * 0.3;
      y = HOLD + (p.speed > 0.4 ? Math.sin(T * 13) * 0.025 : 0);
      if (p.work?.act === 'tie') {
        const k = smooth(clamp(p.workP)) * 0.85,
          q = p.work;
        x += (q.x - x) * k;
        z += (q.z - z) * k;
        y += (high(r.id) - y) * k;
      }
    }
    if (w.key && w.key !== key) {
      w.ox = w.x - x;
      w.oy = w.y - y;
      w.oz = w.z - z;
    }
    if (!w.key) w.ox = w.oy = w.oz = 0;
    w.key = key;
    const k = Math.exp(-dt * 11);
    w.x = x + (w.ox *= k);
    w.y = y + (w.oy *= k);
    w.z = z + (w.oz *= k);
    return w;
  };
  function drawRibbon(r, v, dt, al) {
    if (r.state === 'later' || r.state === 'ready' || r.path.length < 2) {
      v.ends[0].key = v.ends[1].key = '';
      v.set = r.set;
      return;
    }
    const c = dyeOf(r.color),
      done = r.state === 'done',
      a = place(r, 0, v, al, dt),
      b = place(r, 1, v, al, dt),
      n = r.path.length;
    if (r.set !== v.set) {
      if (r.set && done) {
        v.pulse = 0;
        v.twang = 0.7;
      }
      v.set = r.set;
    }
    if (n !== v.n) {
      if (v.n) v.twang = 1;
      v.n = n;
    }
    v.twang *= Math.exp(-dt * 4.5);
    // One end tied and the other still on its spool: half as bright, no light on the grass, and a gleam that runs to the end that waits.
    const idle = r.ends.findIndex(E => E.at === 'stand'),
      half = idle >= 0 && r.ends[1 - idle].at === 'post';
    v.halo += ((done ? 1 : half ? 0 : 0.6) - v.halo) * Math.min(1, dt * 5);
    let gleam = -99;
    if (half) {
      const s = (T * 3.4) % (r.length + 2.5);
      gleam = idle ? s : r.length - s;
    }
    if (v.pulse > -50) {
      v.pulse += dt * SPEED;
      if (v.pulse > r.length + 4) v.pulse = -99;
    }
    v.lit +=
      ((done ? 0.78 + (0.16 + 0.08 * Math.sin(T * 0.8 + r.id * 1.9)) * fin : half ? 0.42 : 1.08) - v.lit) *
      Math.min(1, dt * 5);
    let taut = 0;
    for (const p of S.players) if (p.end?.r === r.id) taut = Math.max(taut, p.taut);
    const thin = (done ? 0.76 + 0.24 * fin : 1.08) - 0.42 * taut,
      head = over && show.length ? (F - show[r.id]) * FIN.speed : 1e3, // how far along it the light has come
      out = 0.16 + 0.84 * (1 - smooth(clamp(F / 0.6))),
      lit = s => v.lit * (head > 900 ? 1 : Math.max(out, clamp(head - s))),
      soft = done ? 1 - 0.55 * fin : 1 - 0.8 * taut,
      tw = v.twang + (taut > 0.75 ? (taut - 0.75) * 0.5 : 0),
      y = high(r.id);
    if (head < 900) v.pulse = head >= 0 && head < r.length + 4 ? head : -99;
    let s = 0,
      px = a.x,
      py = a.y,
      pz = a.z;
    for (let i = 1; i < n; i++) {
      const q = i === n - 1 ? b : r.path[i],
        qy = i === n - 1 ? b.y : y;
      s = silk.stretch(
        px,
        py,
        pz,
        q.x,
        qy,
        q.z,
        s,
        c,
        lit(s),
        half ? gleam : v.pulse,
        tw,
        r.id * 2.4 + i,
        thin,
        soft,
        v.halo,
      );
      px = q.x;
      py = qy;
      pz = q.z;
      if (i < n - 1) knots.put(q.x, y, q.z, 0, c, lit(s), 0, 0);
    }
    r.ends.forEach((E, e) => {
      if (E.at !== 'post' || E.post < 0) return;
      // the bow sits on the far side of the post, towards us as far as it can
      const to = e ? r.path[n - 2] : r.path[1],
        away = Math.atan2(E.x - to.x, E.z - to.z),
        turn = Math.abs(away) > 1.5 ? Math.sign(away) * 0.95 : away * 0.63;
      knots.put(v.ends[e].x, v.ends[e].y, v.ends[e].z, turn, c, lit(e ? r.length : 0), 1, 0);
    });
  }

  // ---- what the finished ribbons lit: worked out again only when the sky has changed
  const newest = () => {
    let v = null,
      r = null;
    ribbons.forEach((q, i) => {
      if (q.pulse > -50 && q.pulse < 0.6 && (!v || q.pulse < v.pulse)) {
        v = q;
        r = S.ribbons[i];
      }
    });
    return r;
  };
  function reckon() {
    sky = S.sky;
    const by = newest(),
      late = q => (by ? along(by.path, q) / SPEED : 0);
    S.posts.forEach((q, id) => {
      const v = posts[id],
        on = [0, 0, 0];
      for (const r of S.ribbons) if (r.set && touching([q], r.set.path).length) on[dyeOf(r.color)] = 1;
      if (on.join() === v.next.join()) return;
      v.next = on;
      v.wait = by && by.path && touching([q], by.path).length ? late(q) : 0;
    });
    paper.reckon(sky, late);
    // whoever is under a new star drops off when it has opened
    S.rugs.forEach((q, k) => {
      const v = rugs.list[k];
      v.wait = 0;
      v.lies = [0, 0, 0]; // the colors that already lie over this rug
      for (const r of S.ribbons)
        if (r.set?.path.some((_, i, a) => i && near(a[i - 1], a[i], q, q.reach))) v.lies[dyeOf(r.color)] = 1;
    });
    for (const o of paper.list())
      if (o.t < 0 && o.pair >= 0 && rugs.list[o.pair].sleep < 0.1)
        rugs.list[o.pair].wait = Math.max(rugs.list[o.pair].wait, 0.7 - o.t);
    rugs.settle();
    if (over) plan();
  }
  // ---- the last look: everything goes out, then comes back ribbon by ribbon, in the order you tied them
  function plan() {
    show = S.ribbons.map(() => 0);
    S.ribbons
      .filter(r => r.set)
      .sort((a, b) => a.seq - b.seq)
      .forEach((r, k) => (show[r.id] = FIN.from + k * FIN.step));
    const when = (r, q) => show[r.id] + along(r.set.path, q) / FIN.speed;
    S.posts.forEach((q, id) => {
      const l = S.ribbons.filter(r => r.set && touching([q], r.set.path).length);
      posts[id].at = l.length ? Math.min(...l.map(r => when(r, q))) : 0;
    });
    paper.plan(S.ribbons, when);
  }
  /** 1 lit, 0 out. */
  const lamp = at => (!over ? 1 : F < at ? 1 - smooth(clamp(F / 0.6)) : smooth(clamp((F - at) / 0.4)));
  // ---- posts, rugs, spools, bell
  function drawPosts(dt, playing) {
    for (const v of posts) v.glow -= Math.min(v.glow, dt * 5);
    if (playing)
      for (const w of S.previews)
        for (const id of w.posts) {
          posts[id].glow = Math.min(1, posts[id].glow + dt * 10);
          posts[id].c = dyeOf(w.color);
        }
    S.posts.forEach((q, id) => {
      const v = posts[id];
      if (v.next !== v.on && (v.wait -= dt) <= 0) {
        if (v.next.some((n, i) => n > v.on[i])) {
          v.flash = 1;
          v.c = v.next.findIndex((n, i) => n > v.on[i]);
        }
        v.on = v.next;
      }
      v.flash *= Math.exp(-dt * 3);
      const k0 = lamp(v.at || 0),
        on = v.on[0] + v.on[1] + v.on[2] > 0 && k0 > 0.02;
      v.lit += ((on ? 1 : 0) - v.lit) * Math.min(1, dt * 6);
      lanterns.put(
        q.x,
        LAMP,
        q.z,
        0.235,
        on ? v.on[0] : 0,
        on ? v.on[1] : 0,
        on ? v.on[2] : 0,
        0.1 * Math.sin(T * 1.3 + id * 2) + fin * 0.12 - 0.8 * (1 - k0),
        v.c,
        v.glow * (0.75 + 0.25 * Math.sin(T * 5)) * (on ? 0 : 1),
        0,
        v.flash,
      );
      if (v.lit > 0.02) {
        let n = 0;
        for (let i = 0; i < 3; i++) if (v.on[i]) n++;
        for (let i = 0, k = 0; i < 3; i++) {
          if (!v.on[i]) continue;
          const off = n > 1 ? (k / (n - 1) - 0.5) * 0.5 : 0,
            a = v.lit / Math.sqrt(n);
          k++;
          glow.face(GLOW, q.x + off, LAMP, q.z, 0.85, RGB[i], a * (0.34 + v.flash * 0.6), 0.1, 0.5);
          glow.floor(GLOW, q.x + off, q.z, 1.15, RGB[i], a * calm * (0.3 + v.flash * 0.4));
        }
        glow.floor(GLOW, q.x, q.z, 0.8, WARM, v.lit * 0.16);
      }
    });
    if (!playing) return;
    for (const p of S.players) {
      if (!p.end || p.spot === null) continue;
      const q = p.spot >= 0 ? S.posts[p.spot] : S.stands[-1 - p.spot],
        c = RGB[dyeOf(S.ribbons[p.end.r].color)];
      glow.floor(RING, q.x, q.z, 0.58 + 0.04 * Math.sin(T * 6), CREAM, 0.95, 0, 0.055);
      glow.floor(GLOW, q.x, q.z, 1, c, 0.5);
      pin(p, q);
    }
  }
  /** What a knot here would be worth. Only once it would finish the ribbon, and only for people. */
  function pin(p, q) {
    if (!ctx.human(p.i) || p.spot < 0) return;
    const r = S.ribbons[p.end.r],
      o = r.ends[1 - p.end.e],
      v = S.previews.find(k => k.ribbon === r.id);
    if (
      !v ||
      !v.gain ||
      !(o.at === 'post' || (o.at === 'paw' && S.players[o.p].spot >= 0 && S.players[o.p].spot !== null))
    )
      return;
    if (o.at === 'paw' && p.i) return; // one sign is enough for the two of them
    ctx.ui.pin(
      'ribbon' + r.id,
      q.x,
      3.05,
      q.z,
      (v.gain > 0 ? '+' : '\u2212') + Math.abs(v.gain * UNIT),
      'rn-gain' + (v.gain > 0 ? '' : ' less'),
    );
  }
  /** The last minute: one end that would send a pair to sleep if it hung somewhere else. */
  function lift() {
    if (!S.nearly) return;
    const E = S.ribbons[S.nearly.r].ends[S.nearly.e],
      beat = 0.5 + 0.5 * Math.sin(T * 3.4);
    glow.floor(RING, E.x, E.z, 0.5 + 0.06 * beat, CREAM, 0.45 + 0.4 * beat, 0, 0.06);
    glow.face(GLOW, E.x, 1, E.z, 0.7, CREAM, 0.25 + 0.3 * beat, 0.2, 0.6);
  }
  const layers = [silk, glow, stars, lanterns, spools, knots];
  return {
    update(dt, day, { mode, al }) {
      T += dt;
      night.dim(fin);
      if (!day || day.kind !== 'ribbon') return;
      if (day !== S) reset(day);
      const playing = !S.over && ['play', 'title', 'demo', 'learn', 'intro', 'pause'].includes(mode),
        mix = mode === 'play' || mode === 'title' || mode === 'demo' ? al : 1;
      if (S.over && !over) {
        over = true;
        F = 0;
        plan();
        if (mode === 'play' || mode === 'outro') cues.finale(S);
      }
      if (over) F += dt;
      fin += ((over ? 1 : 0) - fin) * Math.min(1, dt * 1.6);
      const seen = !S.waiting && S.time > 8;
      if (seen !== known) document.body.classList.toggle('known', (known = seen));
      calm += (1 / (1 + 0.06 * Math.max(0, S.sky.stars.length - 4)) - calm) * Math.min(1, dt * 2);
      silk.uni.uFloor.value = 0.3 * calm * (over ? 0.35 + 0.8 * clamp((F - 1) / 3) : 1);
      for (const l of layers) l.begin();
      S.ribbons.forEach((r, i) => drawRibbon(r, ribbons[i], dt, mix));
      if (S.sky !== sky) reckon();
      drawPosts(dt, playing);
      Object.assign(now, { S, T, F, fin, over, calm, rugs });
      drawPaws(mix, playing);
      paper.draw(dt);
      if (playing) {
        paper.preview();
        paper.nearly();
        lift();
      }
      rugs.draw(dt, playing, fin, T);
      stands.draw(S, ribbons, dt, playing, T);
      set.late(fin);
      night.fireflies(glow, S, over ? clamp((F - 3.4) / 2.2) : 0, T);
      for (const l of layers) l.end(T);
      cues.update(dt, S, mode === 'play' && !S.over);
    },
    handle(e, day) {
      if (day.kind !== 'ribbon') return false;
      if (day !== S) reset(day);
      if (e.type === 'rung') stands.ring();
      return cues.handle(e, day);
    },
    dispose() {
      cues.clear();
      document.body.classList.remove('ribbon-night', 'known');
      scene.remove(root);
      const seen = new Set([set.keep]);
      root.traverse(o => {
        o.geometry?.dispose();
        if (o.isInstancedMesh) o.dispose();
        if (o.material && !seen.has(o.material)) {
          seen.add(o.material);
          o.material.dispose();
        }
      });
    },
  };
}
