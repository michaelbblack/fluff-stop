// The look of the Great Nap Pile. Everything here only watches the rules; nothing here changes them.
import * as THREE from 'three';
import { camera, game, inp } from '../../app/context.js';
import { gv, staff } from '../../app/views.js';
import { clamp } from '../common.js';
import { createBeds } from './stage-beds.js';
import { MARK, SIGN, createMarks } from './stage-marks.js';
import { PAY_CSS, createPay } from './stage-pay.js';
import { createProps } from './stage-props.js';
import { BOUNDS, createQuilt, liftAt } from './stage-quilt.js';
import { createShades } from './stage-shade.js';
import { createVoice } from './stage-sound.js';
import { SHAPES, givers, kinds, lastGap, lie, midX, midZ, NX } from './grid.js';

const PC = ['#ff6a3d', '#2fb0ff'].map(c => new THREE.Color(c)),
  DULL = new THREE.Color('#6d6480'),
  GOLD = new THREE.Color('#ffb43a'),
  TILE = Object.fromEntries(
    Object.entries({ bunny: '#ff7fae', duck: '#ffb81f', sheep: '#6f8df0', capybara: '#c8743a' }).map(([k, c]) => [
      k,
      new THREE.Color(c),
    ]),
  );
const ease = t => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
const SPECIES = ['bunny', 'duck', 'sheep', 'capybara'],
  // the colours of the three hearts, for the threads that lead to whoever gives them
  HEARTS = Object.entries({ friend: '#ff3d62', pillow: '#7f93ff', warm: '#ff9320' }).map(([k, c]) => [
    k,
    new THREE.Color(c),
  ]),
  // the ghost itself fills up while somebody is tucked in, so no dial has to stand in front of the squares
  // a full paw does nothing here, and the big clock of the last minute would stand on a cushion
  CSS = '.dial,.pawm{display:none!important}.clock.last{transform:none}' + PAY_CSS,
  // the last picture belongs to the sleepers: one line of words, down on the grass
  CSS_END =
    '.hud .float,.hud .board{display:none!important}.banner{top:auto;bottom:3%;transform:translateX(-50%)}.banner h1{font-size:3.1em;white-space:nowrap}.banner p{display:none}';
const LIVE = { play: 1, demo: 1, intro: 1, pause: 1 },
  ENDBREATH = 5.4; // the last picture is taken this long after closing: chest full

export function createStage(scene, { quality = 2, ctx }) {
  const root = new THREE.Group();
  root.name = 'nap';
  scene.add(root);
  const [css, cssEnd] = [CSS, CSS_END].map(t => {
    const e = document.createElement('style');
    e.textContent = t;
    document.head.append(e);
    return e;
  });
  cssEnd.disabled = true;
  const uTime = { value: 0 },
    quilt = createQuilt(root, { quality, uTime }),
    { ground, top, air } = createMarks(root, quilt.U),
    props = createProps(root, quality),
    shades = createShades(root, PC),
    beds = createBeds(root, { quality }),
    pay = createPay(ctx.ui, headOf, onScreen),
    voice = createVoice(ctx, beds, quilt, pay),
    // the two footprints glide from spot to spot
    ghosts = [0, 1].map(() => ({ on: 0, x: 0, z: 0, w: 0.6, h: 0.6, hearts: 0, ok: true, from: null, gives: {} })),
    climb = [0, 0], // how high each player stands on somebody's back
    lost = [0, 0], // how far each player is out of sight
    near = new Map(), // guest id beside a ghost -> which hearts it is promised right now
    gaps = new Set(); // squares that are the last gap beside somebody
  let day = null,
    end = 0,
    breath = 0,
    thread = 0,
    seen = -1; // the state of the quilt that the gaps were worked out for
  /** From each heart in the ghost a thread runs to whoever gives it, and they wriggle when it is tied. */
  function drawThreads(p, i, V, G) {
    if (V.from !== G) {
      V.from = G;
      const g = day.byId[G.g],
        gives = givers(g.species, G.spot, lie(day.cells, G.spot), id => day.byId[id]);
      for (const [k] of HEARTS) {
        if (gives[k] && gives[k] !== V.gives[k]) beds.of(gives[k]).vel += 1.3;
        V.gives[k] = gives[k];
      }
    }
    const one = V.w < 0.75 && V.h < 0.75,
      s = Math.min(0.66, V.w * 0.62);
    HEARTS.forEach(([k, c], n) => {
      const g = day.byId[V.gives[k]];
      if (!g?.spot) return;
      // it starts beside the heart, not on top of it
      const hx = V.x + (one ? [0, -0.25, 0.25][n] : (n - 1) * s),
        hz = V.z + (one ? [-0.23, 0.2, 0.2][n] : 0.03) - 0.1,
        far = Math.hypot(g.spot.x - hx, g.spot.z - 0.25 - hz) || 1,
        x = hx + ((g.spot.x - hx) / far) * 0.26,
        z = hz + ((g.spot.z - 0.25 - hz) / far) * 0.26,
        dx = g.spot.x - x,
        dz = g.spot.z - 0.25 - z;
      top.put(
        x + dx / 2,
        z + dz / 2,
        Math.abs(dx) / 2,
        Math.abs(dz) / 2,
        c,
        MARK.stitch,
        V.on,
        dx * dz < 0 ? -1 : 1,
        dx < 0 ? -1 : 1,
      );
    });
  }
  function drawGhost(p, i, dt, live) {
    const G = p.ghost,
      V = ghosts[i],
      job = p.work && !p.work.help ? p.work : null,
      w = job && (job.spot || day.byId[job.g]?.spot),
      q = w || G?.spot,
      on = live && !!q;
    if (on) {
      const a = (q.w * 1.2) / 2,
        b = (q.h * 1.2) / 2,
        fresh = V.on < 0.05,
        k = fresh ? 1 : Math.min(1, dt * 18);
      V.x += (q.x - V.x) * k;
      V.z += (q.z - V.z) * k;
      V.w += (a - V.w) * k;
      V.h += (b - V.h) * k;
      if (G) {
        V.ok = G.ok;
        // the hearts still missing are faces: who could give them
        V.hearts = G.kinds + 8 * SPECIES.indexOf(day.byId[G.g].species);
      } else {
        V.ok = true;
        V.hearts = -1;
      }
    }
    // a no only speaks up once they stop to look: walking past means nothing
    V.on += ((on ? (V.ok || p.still > 0.15 || p.aHeld ? 1 : 0.3) : 0) - V.on) * Math.min(1, dt * 14);
    ground.put(
      V.x,
      V.z,
      V.w,
      V.h,
      V.ok ? PC[i] : DULL,
      V.ok ? MARK.ghost : MARK.no,
      V.on,
      V.hearts,
      w ? Math.max(0.01, p.workP) : 0,
    );
    if (!on || !G?.ok) return;
    if (!w && V.on > 0.5) drawThreads(p, i, V, G);
    for (const id of lie(day.cells, G.spot).beside) if (!day.byId[id].paid) near.set(id, near.get(id) || 0);
    for (const { id, kinds: more } of G.others) near.set(id, near.get(id) | more);
    if (live) pay.preview(day, p);
  }
  /** The only gap left beside somebody shines, whoever is looking. */
  function drawGaps(S) {
    if (S.rev !== seen) {
      seen = S.rev;
      gaps.clear();
      for (const g of S.guests) if (g.at === 'asleep' && !g.paid) gaps.add(lastGap(S.cells, g.spot));
      gaps.delete(-1);
    }
    for (const k of gaps) ground.put(midX(k % NX), midZ((k / NX) | 0), 0.52, 0.52, GOLD, MARK.gap, 1);
  }
  function onScreen(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(camera);
    return { x: (v.x * camera.aspect) / 2, y: v.y / 2 };
  }
  /** The top of somebody's head, with the breath and the squash taken in. */
  function headOf(g) {
    const v = gv.get(g.id);
    return v ? v.ch.group.position.y + v.ch.height * v.ch.group.scale.y : 1.2;
  }
  /** Whoever still waits shows the hearts they have. With a guest led up beside them also those they lack, as faces. */
  function drawSleeper(g) {
    const v = beds.of(g.id),
      beside = near.has(g.id),
      promised = near.get(g.id) || 0;
    if (v.tuck > 0.5 || g.t < 0.3 || !(g.hearts || beside)) return;
    air.put(
      g.x,
      headOf(g) + 0.16,
      g.z,
      (beside ? 0.5 : 0.42) + v.pop * 0.05,
      GOLD,
      SIGN.hearts,
      1 - v.tuck * 2,
      kinds(g),
      promised,
      beside ? 1 + SPECIES.indexOf(g.species) : 0,
    );
  }
  /** Closing time: the two of them hop down to the front of the deck and wave, so that nobody is lost in the pile. */
  function takeBow(G, i) {
    const k = ease((end - 0.15) / 1.5),
      x = i ? 0.62 : -0.62;
    G.position.x += (x - G.position.x) * k;
    G.position.z += (3.42 - G.position.z) * k;
    G.position.y = G.position.y * (1 - k) + 0.02 * k + Math.abs(Math.sin(k * Math.PI * 3)) * 0.35 * (k < 1 ? 1 : 0);
    G.rotation.y +=
      Math.atan2(Math.sin((i ? -0.2 : 0.2) - G.rotation.y), Math.cos((i ? -0.2 : 0.2) - G.rotation.y)) * k;
  }
  function pins(p, i, S) {
    // second thoughts: for a second and a half after a tuck
    const g = p.last && !p.lead.length && !p.work && ctx.human(i) && S.byId[p.last.g];
    if (!g) return;
    const dev = game.slots[i];
    ctx.ui.pin(
      'undo' + i,
      g.x,
      0.1,
      g.z + (g.spot ? g.spot.h * 0.6 : 0.6) + 0.25,
      (undoHtml[dev] ||= sign(ctx.ui.key(dev, 'x', inp), 'Undo')),
    );
  }
  const undoHtml = {},
    sign = (key, text) =>
      `<div class="paper" style="display:flex;align-items:center;gap:.35em;padding:.28em .8em .28em .4em;font-size:1.2em;border-radius:2em">${key}<b>${text}</b></div>`;

  return {
    update(dt, S, { mode }) {
      if (S.kind !== 'nap') return;
      if (S !== day) {
        day = S;
        end = 0;
        thread = 0;
        breath = 0;
        pay.reset();
        seen = -1;
        beds.reset();
        quilt.reset();
        voice.reset();
        ghosts.forEach(g => (g.on = 0));
        climb.fill(0);
      }
      dt = Math.min(dt, 0.1);
      uTime.value += dt;
      const live = !!LIVE[mode],
        over = S.over;
      if (over) end += dt;
      // everybody breathes together, hardly to be seen; the last breath of the day is a deep one, and ends with a wave
      const to = over
        ? 0.12 + 0.88 * (0.5 - 0.5 * Math.cos(((end + ENDBREATH) * Math.PI) / ENDBREATH + Math.PI))
        : 0.12 - 0.12 * Math.cos(uTime.value * 0.8);
      breath += (to - breath) * Math.min(1, dt * 9);
      quilt.U.uBreath.value = breath;
      if (over) quilt.U.uWave.value.set(0, BOUNDS.MZ, end * 4.2, clamp(1 - end / 2.6));
      thread += ((over || S.full ? 1 : 0.16 * clamp((S.t01 - 0.6) / 0.3)) - thread) * Math.min(1, dt * 1.4);
      quilt.U.uThread.value = thread;
      S.players.forEach((p, i) => {
        const G = staff[i]?.ch.group;
        if (!G) return;
        const x = G.position.x,
          z = G.position.z,
          up = Math.abs(x - BOUNDS.MX) < BOUNDS.HX && Math.abs(z - BOUNDS.MZ) < BOUNDS.HZ;
        const u = quilt.U.uPaw.value[i],
          ring = staff[i].ring.visible;
        const size = staff[i].ring.scale.x;
        u.set(x, z, up && ring ? 1 : 0, size);
        climb[i] += ((up ? beds.hill(S, x, z) : 0) - climb[i]) * Math.min(1, dt * 13);
        if (up) G.position.y += 0.03 + liftAt(breath, x, z) + climb[i];
        u.z *= clamp(1 - climb[i] * 5);
        // on the quilt their ring lies over blankets and all; off it the usual one will do
        if (up) staff[i].ring.visible = false;
        else staff[i].ring.visible &&= !over;
        if (up && ring && live && !over) {
          top.put(x, z, 0.64 * size, 0.64 * size, PC[i], MARK.ring, 1, 0, 0, 1 + G.position.y);
          const gone = beds.hidden(S, G.position, camera.position);
          lost[i] += ((gone > (lost[i] > 0.5 ? 0.3 : 0.5) ? 1 : 0) - lost[i]) * Math.min(1, dt * 7);
          air.put(x, G.position.y + staff[i].ch.height + 0.42, z, 0.3, PC[i], SIGN.arrow, lost[i]);
        } else lost[i] = 0;
        shades.put(i, G, staff[i].ch.height, up && live && !over);
        if (over) {
          u.z = 0;
          takeBow(G, i);
        }
      });
      beds.update(dt, S, breath);
      quilt.update(dt, S);
      near.clear();
      S.players.forEach((p, i) => {
        drawGhost(p, i, dt, live && !over);
        if (mode === 'play' && !over) pins(p, i, S);
      });
      cssEnd.disabled = !(over && mode === 'outro');
      if (live && !over) {
        drawGaps(S);
        for (const g of S.guests) if (g.at === 'asleep') drawSleeper(g);
      }
      // also just after closing: whoever paid at the last moment still shows it
      if (live || over) pay.update(dt);
      if (live && !over)
        for (const g of S.guests) {
          if (g.at !== 'porch') continue;
          const s = SHAPES[g.species];
          air.put(
            g.x,
            headOf(g) + 0.5 + (s.h - 1) * 0.2,
            g.z,
            0.92,
            TILE[g.species],
            SIGN.tiles,
            clamp(g.t * 4),
            s.w,
            s.h,
          );
        }
      ground.end();
      top.end();
      air.end();
      voice.update(dt, S, over ? end : -1, breath);
    },
    handle(e, S) {
      return voice.handle(e, S);
    },
    dispose() {
      voice.reset();
      scene.remove(root);
      css.remove();
      cssEnd.remove();
      for (const o of [quilt, ground, top, air, props, shades, beds]) o.dispose();
    },
  };
}
