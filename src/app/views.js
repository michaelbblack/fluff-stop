// Turns the rules’ plain objects into characters and items on screen.
import * as THREE from 'three';
import { createGuest, createStaff } from '../chars.js';
import { WATER_Y, groundY } from '../env.js';
import { BELT_Y } from '../gadgets.js';
import { APRON, LEVEL as L, floorAt } from '../level.js';
import { createItem } from '../props.js';
import { planHere } from '../plans/index.js';
import { REST } from '../sim.js';
import { strokePhase } from './feel.js';
import { clearScarves, lookFor, syncScarves, waves } from './scarves.js';
import { patternOf } from '../scarf.js';
import { LOOKS, PCOL, castOf, clamp, game, ringGeo, scene, smooth } from './context.js';
/* ---------- views: sim objects -> characters ---------- */
export const staff = [null, null],
  gv = new Map(),
  itemObj = new Map(),
  heights = new Map();
/** The players' own two while others play on the title screen. They come back the moment somebody presses a button, so they are kept, and prepared with the garden (warm). */
export const bench = [null, null];
export function setStaff(i) {
  const p = castOf(i),
    [k, c] = LOOKS[p.look],
    fits = q => q && q.k === k && q.c === c;
  let s = staff[i];
  if (!fits(s) && s) {
    if (s.obj) s.obj.removeFromParent();
    s.pack?.removeFromParent();
    s.item = s.obj = s.spare = s.pack = null;
    scene.remove(s.ch.group);
    if (game.cast && !bench[i]) bench[i] = s;
    else s.ch.dispose();
    if (!game.cast && bench[i]) {
      if (fits(bench[i])) {
        s = staff[i] = bench[i];
        scene.add(s.ch.group);
      } else bench[i].ch.dispose();
      bench[i] = null;
    }
  }
  if (fits(s)) {
    s.ch.setApron?.(APRON[p.role]);
    return;
  }
  const ch = createStaff(k, c, APRON[p.role]);
  scene.add(ch.group);
  const ring =
    s?.ring ||
    new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: PCOL[i], transparent: true, opacity: 0.85, depthWrite: false }),
    );
  if (!s) scene.add(ring);
  staff[i] = {
    k,
    c,
    ch,
    ring,
    item: null,
    obj: null,
    st: { speed: 0, pose: 'stand', wet: 0, fluff: 0, happy: 0.7, t: i * 3.1, look: null, workPhase: 0 },
    look: { x: 0, y: 0, z: 0 },
  };
}
export const spare = new Map(); // finished guests are kept and reused, so nothing is rebuilt mid-day
const hire = (sp, va) => {
    const a = spare.get(sp + va);
    return a?.length ? a.pop() : createGuest(sp, va);
  },
  rest = v => {
    scene.remove(v.ch.group);
    v.ch.group.scale.setScalar(1);
    v.ch.group.rotation.z = 0;
    v.crown?.removeFromParent();
    v.scarf?.removeFromParent();
    const k = v.key;
    if (!spare.has(k)) spare.set(k, []);
    spare.get(k).push(v.ch);
  };
export function clearViews() {
  for (const v of gv.values()) rest(v);
  gv.clear();
  heights.clear();
  for (const o of itemObj.values()) o.removeFromParent();
  itemObj.clear();
  clearScarves();
  for (const s of staff) {
    s?.pack?.removeFromParent();
    if (s) s.pack = s.spare = null;
    if (s?.obj) {
      s.obj.removeFromParent();
      s.obj = null;
      s.item = null;
    }
  }
}
const lerpA = (a, b, k) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
};
/** Is Kiko about to do something with that rump? Rested hips and somebody to bump, or a stream in front of his toes. */
const ready = (p, o) =>
  (!(p.rest > 0) && game.mode === 'play' && Math.hypot(o.x - p.x, o.z - p.z) < 2.4) ||
  L.streams.some(s => {
    const d = s.x - p.x;
    return Math.abs(d) < s.half + 0.8 && Math.abs(d) > s.half - 0.2 && Math.sin(p.heading) * Math.sign(d) > 0.6;
  });
export function remember(o) {
  o._x = o.x;
  o._z = o.z;
  o._y = o.y;
  o._h = o.heading;
}
export function syncViews(dt, al) {
  const mixP = o => {
    const k = o._x === undefined ? 1 : al;
    return [
      o._x === undefined ? o.x : o._x + (o.x - o._x) * k,
      o._z === undefined ? o.z : o._z + (o.z - o._z) * k,
      o._y === undefined ? o.y : o._y + (o.y - o._y) * k,
      o._h === undefined ? o.heading : lerpA(o._h, o.heading, k),
    ];
  };
  game.day.players.forEach((p, i) => {
    const v = staff[i];
    if (!v) return;
    const [x, z, y, h] = mixP(p),
      gy = groundY(x, z);
    v.ch.group.position.set(x, gy + y, z);
    v.ch.group.rotation.y = h;
    v.ring.position.set(x, gy + 0.035, z);
    v.ring.visible = !p.dip && game.mode !== 'title' && game.mode !== 'results' && game.mode !== 'choose';
    v.ring.scale.setScalar(p.buff > 0 ? 1.12 + 0.06 * Math.sin(game.time * 9) : 1);
    const st = v.st;
    st.t += dt;
    st.speed = p.speed;
    v.wetT = p.dip?.splash ? 3.2 : Math.max(0, (v.wetT || 0) - dt);
    st.wet += (Math.min(1, v.wetT / 1.4) - st.wet) * Math.min(1, dt * 6);
    const wob = p.dip
      ? p.dip.t < 0.3
        ? 1
        : p.dip.splash && !p.dip.out
          ? 0.35
          : p.dip.out
            ? 0.5
            : 0
      : Math.min(1, p.lean / 0.34) * 0.8;
    // a hip bump: round to the side, hips first, and a small hop for both
    const his = v.k === 'kiko',
      hipT = p.hip > 0 ? Math.sin(Math.min(1, (0.5 - p.hip) / 0.5 + 0.12) * Math.PI) : 0;
    v.ch.group.position.y += hipT * 0.13;
    v.turn = (v.turn || 0) + ((p.hip > 0.12 && his ? 1 : 0) - (v.turn || 0)) * Math.min(1, dt * 22);
    if (his && v.turn > 0.01) {
      const q = game.day.players[1 - i],
        to = Math.atan2(q.x - p.x, q.z - p.z);
      if (!v.hipSide) v.hipSide = Math.sin(to - h) >= 0 ? 1 : -1;
      v.st.side = v.hipSide;
      v.ch.group.rotation.y = lerpA(h, to - v.hipSide * 1.75, v.turn);
    } else v.hipSide = 0;
    // while you choose he stands so that his best side shows, and now and then he turns round to show it off
    let show = 0;
    if (his && game.mode === 'choose') {
      const t = (game.time - game.modeStart + i * 3.4) % 8;
      show = smooth(clamp((t - 4.6) / 0.5, 0, 1)) * smooth(clamp((6.9 - t) / 0.5, 0, 1));
      v.ch.group.rotation.y = h + (i ? -1 : 1) * (0.42 - 2.2 * show);
    }
    if (p.knock) v.ch.group.position.y += Math.sin((1 - p.knock.t / 0.26) * Math.PI) * 0.16;
    const wob2 = p.boop > 0 ? Math.min(1, p.boop / 0.4) * (p.knock ? 1 : 0.6) : 0;
    v.wob = (v.wob || 0) + (Math.max(wob, wob2) - (v.wob || 0)) * Math.min(1, dt * 14);
    v.ch.group.rotation.z = Math.sin(game.time * (p.dip?.out ? 34 : 17)) * 0.2 * v.wob;
    if (p.dip?.splash && !p.dip.out) v.ch.group.position.y += Math.sin(game.time * 5) * 0.03;
    st.happy = p.buff > 0 ? 1 : 0.7;
    st.pose = p.pose
      ? p.pose
      : v.turn > 0.3
        ? 'hip'
        : p.knock || (p.hip > 0 && !p.work && !his)
          ? p.item
            ? 'carry'
            : 'cheer'
          : p.dip || p.lean > 0.1
            ? p.item
              ? 'carry'
              : p.dip?.out
                ? 'stand'
                : 'cheer'
            : p.cheer > 0
              ? 'cheer'
              : p.work
                ? p.work.kind === 'towel'
                  ? 'towel'
                  : p.work.kind === 'pet' || p.work.kind === 'wake'
                    ? 'pet'
                    : p.work.kind === 'brush'
                      ? 'towel'
                      : 'work'
                : p.dash > 0 || p.hop
                  ? 'dash'
                  : (p.call > 0.3 || p.raise > 0) && !p.item
                    ? 'wave'
                    : p.item
                      ? 'carry'
                      : 'stand';
    const o = game.day.players[1 - i];
    // paws keep time with the strokes you hear; pulling at the stick mid-job makes them lean
    st.workPhase = p.work ? strokePhase(i) + 0.001 : 0;
    if (p.strain > 0.1) v.ch.group.rotation.z += Math.sin(game.time * 22) * 0.06;
    st.excited = p.buff > 0 || p.cheer > 0 || p.hop || p.dash > 0 ? 1 : 0;
    st.landed = !!v.hopping && !p.hop;
    v.hopping = !!p.hop;
    st.wiggle = show > 0.5 || (his && !game.day.kind && !p.work && p.speed < 0.3 && ready(p, o)) ? 1 : 0;
    st.startled = (o.dash > 0 || o.hop) && Math.hypot(o.x - p.x, o.z - p.z) < 2.8 ? 1 : 0;
    const near = Math.hypot(o.x - p.x, o.z - p.z) < 2.5;
    if (near && p.speed < 0.3 && !p.work) {
      v.look.x = o.x;
      v.look.y = 1;
      v.look.z = o.z;
      st.look = v.look;
      if (game.mode === 'choose' && (game.time - game.modeStart + i * 3.4) % 6.8 < 5.2) {
        v.look.x = L.frontX;
        v.look.y = 1.2;
        v.look.z = 7.4;
      }
    } else st.look = null; // on the choosing screen they face you, with the odd glance at each other
    if (v.item !== p.item) {
      if (v.obj) v.obj.removeFromParent();
      v.item = p.item;
      v.obj = p.item ? createItem(p.item) : null;
      if (v.obj) {
        v.ch.hands.add(v.obj);
        v.pop = 0;
      }
    }
    if (v.spare !== p.spare && v.ch.back) {
      v.pack?.removeFromParent();
      v.spare = p.spare;
      v.pack = p.spare ? createItem(p.spare) : null;
      if (v.pack) v.ch.back.add(v.pack);
    }
    st.load = game.day.guests.some(g => g.ride && g.leader === i) ? 1 : 0;
    if (v.obj && v.pop < 1) {
      v.pop = Math.min(1, v.pop + dt * 5);
      v.obj.scale.setScalar(0.6 + 0.4 * smooth(v.pop) + 0.25 * Math.sin(v.pop * Math.PI));
    }
    v.ch.update(dt, st);
  });
  syncScarves(dt, game.day);
  const seen = (syncViews.seen ||= new Set());
  seen.clear();
  for (const g of game.day.guests) {
    seen.add(g.id);
    let v = gv.get(g.id);
    if (!v) {
      const ch = hire(g.species, g.variant);
      scene.add(ch.group);
      v = {
        ch,
        key: g.species + g.variant,
        crown: null, // what stands on the head: 'crown:daisy', 'wear:cap'
        wears: null,
        scarf: null, // round the neck of three who came together
        hey: 0, // how much of a wave there is in it just now
        dep: 0,
        fl: 0,
        wet: 0,
        st: { speed: 0, pose: 'stand', wet: 0, fluff: 0, happy: 0.5, t: g.id * 1.7, look: null, workPhase: 0 },
        look: { x: 0, y: 0, z: 0 },
      };
      gv.set(g.id, v);
    }
    const [x, z, y, h] = mixP(g),
      st = v.st,
      inW = g.state === 'soak' || g.state === 'ready' || (g.state === 'in' && g.stage === 1) || g.state === 'out';
    let gy =
      g.ride && game.day.players[g.leader]
        ? groundY(game.day.players[g.leader].x, game.day.players[g.leader].z)
        : groundY(x, z);
    if (inW && (g.sink ?? 0) > 0) {
      const sinkY = WATER_Y[g.pool] - v.ch.waterline;
      gy += (sinkY - gy) * (g.sink || 0);
      if (g.state === 'soak' || g.state === 'ready') gy += Math.sin(game.time * 1.6 + g.id) * 0.018;
    }
    // a plan can seat somebody higher or lower than the ground: on a sofa, in a hollow with the sea around them
    const own = planHere().stand?.(game.day, g, v.ch) ?? 0;
    v.own = (v.own || 0) + (own - (v.own || 0)) * Math.min(1, dt * 7);
    gy += v.own;
    v.ch.group.position.set(x, gy + y, z);
    v.ch.group.rotation.y = h;
    st.t += dt;
    st.speed = g.speed;
    st.happy = g.friends && g.state === 'spot' ? 1 : g.happy; // whoever waits for a friend looks forward to it
    const wT = g.wet * (1 - (g.dryP || 0) * 0.85) * (g.wet > 0 ? 1 : 0);
    v.wet += (wT - v.wet) * Math.min(1, dt * 5);
    st.wet = v.wet;
    const k = 90,
      c = 9;
    v.fv = (v.fv || 0) + ((g.fluff - v.fl) * k - (v.fv || 0) * c) * Math.min(dt, 0.033);
    v.fl += v.fv * Math.min(dt, 0.033);
    st.fluff = clamp(v.fl, 0, 1.25);
    st.pose =
      g.pose ||
      (g.petT > 0
        ? 'pet'
        : waves(g)
          ? 'wave'
          : (game.mode === 'outro' || (game.mode === 'attract' && game.day.over)) && REST[g.state]
            ? 'wave'
            : g.state === 'soak' || (g.state === 'plot' && g.bath && !g.soaked)
              ? 'soak'
              : g.state === 'ready'
                ? g.asleep
                  ? 'doze'
                  : 'soak'
                : g.state === 'mat'
                  ? g.dryBy > 0
                    ? 'towel'
                    : 'sit'
                  : g.state === 'spot'
                    ? game.day.photo.t !== null
                      ? 'pose'
                      : 'sit'
                    : g.state === 'wave'
                      ? 'wave'
                      : g.ride || ((g.state === 'wait' || g.state === 'idle' || g.state === 'plot') && g.speed < 0.1)
                        ? 'sit'
                        : 'stand');
    let lk = null;
    const eye = planHere().look?.(game.day, g) || lookFor(g);
    if (eye) {
      v.look.x = eye.x;
      v.look.y = eye.y ?? 0.7;
      v.look.z = eye.z;
      lk = v.look;
    } else if (g.state === 'spot' && game.day.photo.t !== null) {
      v.look.x = L.photo.camera.x;
      v.look.y = 1.3;
      v.look.z = L.photo.camera.z;
      lk = v.look;
    } else if (g.state === 'wait' || g.state === 'mat' || g.state === 'idle') {
      let b = null,
        bd = 3.2;
      for (const p of game.day.players) {
        const d = Math.hypot(p.x - g.x, p.z - g.z);
        if (d < bd) {
          bd = d;
          b = p;
        }
      }
      if (b) {
        v.look.x = b.x;
        v.look.y = 1;
        v.look.z = b.z;
        lk = v.look;
      }
    }
    st.look = lk;
    // a crown somebody wove, or whatever this garden gives everybody for free
    const wears = g.crown ? 'crown:' + g.crown : planHere().wears?.(game.day, g) || null;
    if (wears !== v.wears) {
      v.crown?.removeFromParent();
      v.crown = null;
      v.wears = wears;
    }
    if (wears && !v.crown) {
      const [kind, type] = wears.split(':');
      v.crown = createItem({ kind, type });
      v.crown.scale.setScalar(clamp((v.ch.head.userData.radius / 0.235) * 1.08, 0.7, 1.25));
      v.ch.head.add(v.crown);
    }
    if (g.friends && !v.scarf)
      v.ch.neck.add((v.scarf = createItem({ kind: 'scarf', type: g.species + patternOf(g.friends) })));
    if (v.scarf) v.scarf.scale.setScalar(1 + clamp(v.fl, 0, 1) * (g.species === 'sheep' ? 0.36 : 0.27)); // it sits on top of the floof
    v.puff = (v.puff || 0) + ((g.poof ? 0.22 + 0.2 * g.poof : 0) - (v.puff || 0)) * Math.min(1, dt * 9);
    const big = (g.size ?? 1) + v.puff + (v.puff > 0.02 ? 0.02 * Math.sin(game.time * 6) : 0);
    v.ch.group.scale.setScalar(big);
    // on Kiko's back: they look past his head, on the side where his tail is not
    const peek = (v.peek = (v.peek || 0) + ((g.ride ? 1 : 0) - (v.peek || 0)) * Math.min(1, dt * 9));
    if (peek > 0.01) {
      v.ch.group.position.x += Math.cos(h) * 0.17 * peek;
      v.ch.group.position.z -= Math.sin(h) * 0.17 * peek;
      v.ch.group.position.y += 0.07 * peek;
      v.ch.group.rotation.z = -0.16 * peek;
    } else if (v.peek) v.ch.group.rotation.z = v.peek = 0;
    if (g.tilt !== undefined) v.ch.group.rotation.z = g.tilt;
    if (g.scoot) v.ch.group.position.y += Math.sin((1 - g.scoot.t / 0.25) * Math.PI) * 0.14;
    if (g.poof) st.fluff = 1.25;
    if (g.friends) {
      // a wave with a bounce and a sway in it: a paw alone is lost in all that floof
      v.hey += ((waves(g) ? 1 : 0) - v.hey) * Math.min(1, dt * 8);
      v.ch.group.position.y += Math.abs(Math.sin(game.time * 7.5)) * 0.13 * v.hey;
      v.ch.group.rotation.z = Math.sin(game.time * 7.5) * 0.13 * v.hey;
    }
    v.ch.update(dt, st);
    heights.set(g.id, gy - floorAt(x, z) + y + v.ch.height * big + (g.ride ? 0.45 : v.crown ? 0.3 : inW ? 0.32 : 0.2));
  }
  for (const [id, v] of gv)
    if (!seen.has(id)) {
      rest(v);
      gv.delete(id);
      heights.delete(id);
    }
  // loose items
  const live = (syncViews.live ||= new Set());
  live.clear();
  const show = (o, it, x, y, z, r) => {
    live.add(it);
    let m = itemObj.get(it);
    if (!m) {
      m = createItem(it);
      scene.add(m);
      itemObj.set(it, m);
    }
    m.position.set(x, y, z);
    m.rotation.y = r;
  };
  for (const f of game.day.floor)
    show(f, f.item, f.x, groundY(f.x, f.z) + 0.02 + 0.03 * Math.sin(game.time * 3 + f.id), f.z, game.time * 0.6);
  for (const f of game.day.tosses)
    show(f, f.item, f.x, f.y + (f._fy = (f._fy ?? floorAt(f.x, f.z)) * 0.8 + floorAt(f.x, f.z) * 0.2), f.z, f.spin);
  game.day.belts.forEach((B, i) => {
    for (const q of B) show(q, q.item, q.x, BELT_Y, L.belts[i].z, 0.3);
  });
  for (const [it, m] of itemObj)
    if (!live.has(it)) {
      m.removeFromParent();
      itemObj.delete(it);
    }
}
