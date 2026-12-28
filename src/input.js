// Devices: every connected gamepad (Xbox = standard mapping), plus two keyboard halves as a fallback.
export const KEYS = {
  k1: {
    label: 'Keyboard left',
    up: 'KeyW',
    down: 'KeyS',
    left: 'KeyA',
    right: 'KeyD',
    a: 'KeyF',
    x: 'KeyG',
    b: 'KeyH',
    y: 'KeyR',
    h: 'KeyT',
    start: 'Escape',
    ok: 'Space',
    glyph: { a: 'F', x: 'G', b: 'H', y: 'R', h: 'T' },
  },
  k2: {
    label: 'Keyboard right',
    up: 'ArrowUp',
    down: 'ArrowDown',
    left: 'ArrowLeft',
    right: 'ArrowRight',
    a: 'KeyJ',
    x: 'KeyK',
    b: 'KeyL',
    y: 'KeyI',
    h: 'KeyO',
    start: 'Enter',
    ok: 'Enter',
    glyph: { a: 'J', x: 'K', b: 'L', y: 'I', h: 'O' },
  },
};
const BTN = ['up', 'down', 'left', 'right', 'a', 'x', 'b', 'y', 'h', 'start', 'fb', 'fx', 'fy', 'ok'];
for (const k of Object.values(KEYS)) {
  k.fb = k.b;
  k.fx = k.x;
  k.fy = k.y;
} // menu versions: face buttons only, never bumpers or triggers
export function createInput() {
  const down = new Set(),
    tapped = new Set(),
    clicks = [],
    devs = {};
  let last = 0;
  // Is anybody there at all? Counts every press of anything, and every real move of a stick, the mouse or the wheel. For the title
  // screen, which plays by itself while nobody touches a thing.
  const life = { pressed: 0, moved: 0 },
    touching = new Set();
  let mouse = null;
  addEventListener('keydown', e => e.repeat || life.pressed++);
  addEventListener('pointerdown', e => {
    life.pressed++;
    touching.add(e.pointerId);
  });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => touching.delete(e.pointerId));
  addEventListener('blur', () => touching.clear());
  addEventListener('pointermove', e => {
    // a page that changes under a resting mouse sends moves too, all from the same place
    if (mouse && Math.hypot(e.screenX - mouse.x, e.screenY - mouse.y) < 3) return;
    if (mouse) life.moved++;
    mouse = { x: e.screenX, y: e.screenY };
  });
  addEventListener('wheel', () => life.moved++, { passive: true });
  document.addEventListener('visibilitychange', () => life.moved++);
  /** Any button counts, also the ones the game has no use for. A stick counts when it goes somewhere: one that rests off centre does not. */
  function feel(r, gp) {
    const was = r.buttons || [];
    r.buttons = Array.from(gp.buttons, (b, i) => (i === 6 || i === 7 ? b.value > 0.4 : b.pressed || b.value > 0.4));
    r.holds = r.buttons.some(Boolean);
    if (r.buttons.some((v, i) => v && !was[i])) life.pressed++;
    r.at ||= Array.from(gp.axes);
    for (let i = 0; i + 1 < Math.min(4, gp.axes.length); i += 2) {
      const [x, z] = [gp.axes[i], gp.axes[i + 1]],
        out = Math.hypot(x, z);
      if (Math.hypot(x - r.at[i], z - r.at[i + 1]) < 0.25) continue;
      r.at[i] = x;
      r.at[i + 1] = z;
      if (out > 0.3) life.moved++;
      if (out > 0.6) life.pressed++; // pushed on purpose
    }
  }
  const used = new Set(Object.values(KEYS).flatMap(k => Object.values(k).filter(v => typeof v === 'string')));
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (used.has(e.code)) e.preventDefault();
    if (!e.repeat) {
      down.add(e.code);
      tapped.add(e.code);
    }
  });
  addEventListener('keyup', e => down.delete(e.code));
  addEventListener('blur', () => down.clear());
  const dev = id =>
    (devs[id] ||= {
      id,
      mx: 0,
      mz: 0,
      a: false,
      x: false,
      b: false,
      y: false,
      start: false,
      up: false,
      down: false,
      left: false,
      right: false,
      hit: {},
      rep: {},
      live: false,
      gp: null,
    });
  // Pads are read far more often than frames are drawn, so a quick press is not lost when drawing is slow.
  const raw = new Map();
  let blurred = false;
  const keyOf = gp =>
    gp.axes
      .slice(0, 2)
      .map(v => v.toFixed(3))
      .join() + Array.from(gp.buttons, b => (b.pressed ? 1 : 0)).join('');
  function sample() {
    let pads = [];
    try {
      pads = navigator.getGamepads ? navigator.getGamepads() : [];
    } catch {}
    for (const r of raw.values()) r.on = false;
    for (const gp of pads) {
      if (!gp || !gp.connected || gp.buttons.length < 4) continue;
      let r = raw.get(gp.index);
      if (!r) raw.set(gp.index, (r = { map: {}, rise: new Set(), stuck: null }));
      r.gp = gp;
      r.on = true;
      feel(r, gp);
      if (r.stuck !== null && r.stuck !== keyOf(gp)) {
        r.stuck = null;
        blurred = false;
      }
      const B = i => r.stuck === null && !!gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.4),
        dpx = (B(15) ? 1 : 0) - (B(14) ? 1 : 0),
        dpz = (B(13) ? 1 : 0) - (B(12) ? 1 : 0);
      let x = (r.stuck === null && gp.axes[0]) || 0,
        z = (r.stuck === null && gp.axes[1]) || 0;
      const m = Math.hypot(x, z);
      if (m < 0.22) x = z = 0;
      else {
        const s = Math.min(1, (m - 0.22) / 0.68) / m;
        x *= s;
        z *= s;
      }
      if (dpx || dpz) {
        const n = Math.hypot(dpx, dpz);
        x = dpx / n;
        z = dpz / n;
      }
      r.mx = Math.round(x * 32) / 32;
      r.mz = Math.round(z * 32) / 32;
      const map = {
        a: B(0),
        b: B(1) || B(5) || B(7),
        x: B(2),
        y: B(3),
        h: B(4) || B(6) || B(8),
        fb: B(1),
        fx: B(2),
        fy: B(3),
        start: B(9),
        up: dpz < 0 || z < -0.6,
        down: dpz > 0 || z > 0.6,
        left: dpx < 0 || x < -0.6,
        right: dpx > 0 || x > 0.6,
      };
      for (const k in map) if (map[k] && !r.map[k]) r.rise.add(k);
      r.map = map;
    }
    for (const [i, r] of raw) if (!r.on) raw.delete(i);
  }
  setInterval(sample, 8);
  // A tablet stops sending controller input to a page that has lost focus, without saying so: the pad just freezes as it was. Ignore that frozen state until something changes.
  addEventListener('blur', () => {
    sample();
    if (raw.size) blurred = true;
    for (const r of raw.values()) {
      r.stuck = keyOf(r.gp);
      r.rise.clear();
    }
  });
  addEventListener('focus', () => {
    blurred = false;
  });
  addEventListener(
    'pointerdown',
    () => {
      try {
        window.focus();
      } catch {}
    },
    true,
  );
  const api = {
    devs,
    life,
    get touched() {
      return touching.size > 0;
    },
    /** Is a button, a key or a finger down right now? */
    get held() {
      return touching.size > 0 || down.size > 0 || [...raw.values()].some(r => r.on && r.holds);
    },
    get asleep() {
      return blurred && !document.hasFocus();
    },
    poll(now) {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      for (const id in KEYS) {
        const k = KEYS[id],
          d = dev(id);
        d.live = true;
        const h = b => down.has(k[b]) || tapped.has(k[b]);
        d.mx = (down.has(k.right) ? 1 : 0) - (down.has(k.left) ? 1 : 0);
        d.mz = (down.has(k.down) ? 1 : 0) - (down.has(k.up) ? 1 : 0);
        if (d.mx && d.mz) {
          d.mx *= 0.7071;
          d.mz *= 0.7071;
        }
        api._set(d, h, dt);
      }
      tapped.clear();
      for (const id in devs)
        if (id[0] === 'g') {
          const d = devs[id];
          d.live = false;
          if (d.tap) {
            d.tap = false;
            d.hit = {};
          }
        }
      sample();
      for (const r of raw.values()) {
        if (!r.on) continue;
        const d = dev('g' + r.gp.index);
        d.live = true;
        d.gp = r.gp;
        d.mx = r.mx;
        d.mz = r.mz;
        for (const k of r.rise) d[k] = false;
        api._set(d, k => r.map[k] || r.rise.has(k), dt);
        r.rise.clear();
      }
      for (const [id, b] of clicks.splice(0)) {
        const d = dev(id);
        if (!d.live) {
          d.hit = {};
          d.tap = true;
        }
        d.hit[b] = true;
      } // clicks and taps on on-screen buttons count even if that controller has gone quiet
      return devs;
    },
    click(id, b) {
      clicks.push([id, b]);
    },
    _set(d, h, dt) {
      for (const b of BTN) {
        const v = !!h(b);
        d.hit[b] = v && !d[b];
        if (v && b.length > 2 && b !== 'start') {
          d.rep[b] = d.hit[b] ? 0.38 : d.rep[b] - dt;
          if (d.rep[b] <= 0) {
            d.hit[b] = true;
            d.rep[b] = 0.13;
          }
        }
        d[b] = v;
      }
    },
    any(b) {
      for (const id in devs) if (devs[id].live && devs[id].hit[b]) return devs[id];
      return null;
    },
    rumble(id, strong = 0.2, weak = 0.3, ms = 90) {
      const g = devs[id]?.gp;
      try {
        g?.vibrationActuator
          ?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak })
          ?.catch?.(() => {});
      } catch {}
    },
    padCount() {
      let n = 0;
      for (const id in devs) if (id[0] === 'g' && devs[id].live) n++;
      return n;
    },
    glyph(id, b) {
      return KEYS[id] ? KEYS[id].glyph[b] : b === 'h' ? 'LB' : b.toUpperCase();
    },
    isPad: id => id?.[0] === 'g',
    label: id => KEYS[id]?.label || 'Controller ' + (+id.slice(1) + 1),
  };
  return api;
}
