// The pictures on the rack and on the sign at the tram stop, painted on canvas. The animals come from the portraits on the order cards:
// cut out in the colour of their coat for an empty place, as a pencil sketch once somebody is invited, and from the real photo in the end.
import * as THREE from 'three';
import { LEVEL as L } from '../../level.js';
import { CARDS, FULL, KINDS, WORTH } from './plan.js';

export const BOARD = { w: 4.1, h: 2.24 }, // metres
  WINDOW = { w: 0.65, h: 0.6 },
  SIGN = { w: 3.3, h: 0.74 };
export const ROW = BOARD.h / CARDS; // the height of one card
const STEP = WINDOW.w + 0.05,
  LEFT = 0.085,
  PX = 320, // to the metre: on a big television a metre of the rack is about 180 dots
  FONT = "'Mochiy Pop One', 'Zen Maru Gothic', sans-serif",
  INK = '#5b4152',
  ALL = KINDS.length,
  // empty places: cut out in the colour of the coat, for at that size three of the five have much the same outline
  COAT = {
    bunny: [206, 160, 116],
    duck: [246, 204, 72],
    sheep: [255, 252, 240],
    capybara: [138, 96, 68],
    panda: [212, 104, 66],
  },
  EYES = [66, 46, 48],
  // where to point at in a photo, in metres above the ground
  HEAD = { bunny: 0.66, duck: 0.66, sheep: 0.82, capybara: 0.68, panda: 0.66 };
/** The middle of a window, in metres from the middle of the board: x to the right, y up. */
export const windowAt = (k, i) => ({
  x: LEFT + STEP * i + WINDOW.w / 2 - BOARD.w / 2,
  y: BOARD.h / 2 - (k + 0.5) * ROW,
});
const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.round(w);
  c.height = Math.round(h);
  return [c, c.getContext('2d', { willReadFrequently: false })];
};
const image = src =>
  new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = no;
    im.src = src;
  });
function round(x, a, b, w, h, r) {
  x.beginPath();
  x.roundRect(a, b, w, h, r);
}
/** The animal cut out of its portrait in one colour, with its eyes and nose (shape), and the same drawn in pencil (sketch). */
function trace(im, coat) {
  const n = im.width,
    [a, xa] = canvas(n, n),
    [b, xb] = canvas(n, n);
  xa.drawImage(im, 0, 0);
  const src = xa.getImageData(0, 0, n, n).data,
    shape = xa.createImageData(n, n),
    lines = xa.createImageData(n, n),
    lum = new Float32Array(n * n),
    out = new Uint8Array(n * n);
  for (let i = 0; i < n * n; i++) {
    const r = src[i * 4],
      g = src[i * 4 + 1],
      b = src[i * 4 + 2];
    lum[i] = 0.3 * r + 0.55 * g + 0.15 * b;
    // whatever is not the plain backdrop, which is the first pixel
    out[i] = Math.abs(r - src[0]) + Math.abs(g - src[1]) + Math.abs(b - src[2]) > 46 ? 1 : 0;
  }
  for (let y = 1; y < n - 1; y++)
    for (let x = 1; x < n - 1; x++) {
      const i = y * n + x,
        near = out[i - 1] + out[i + 1] + out[i - n] + out[i + n] + out[i];
      const dx = lum[i + 1 - n] + 2 * lum[i + 1] + lum[i + 1 + n] - lum[i - 1 - n] - 2 * lum[i - 1] - lum[i - 1 + n],
        dy = lum[i + n - 1] + 2 * lum[i + n] + lum[i + n + 1] - lum[i - n - 1] - 2 * lum[i - n] - lum[i - n + 1],
        edge = near > 0 && near < 5 ? 1 : 0,
        ink = edge ? 0.5 : out[i] * Math.min(1, Math.max(0, (95 - lum[i]) / 45)),
        // pencil strokes slanting across whatever is dark, and lines round everything
        dark = out[i] * Math.max(0, 1 - lum[i] / 150) * ((x + y) % 5 < 3 ? 0.75 : 0.3),
        v = out[i] || edge ? Math.min(1, Math.max(edge * 0.9, Math.hypot(dx, dy) / 95 - 0.1, dark)) : 0;
      shape.data.set([...coat.map((c, j) => c + (EYES[j] - c) * ink), near * 51], i * 4);
      lines.data.set([112, 74, 58, v * 250], i * 4);
    }
  xa.clearRect(0, 0, n, n);
  xa.putImageData(shape, 0, 0);
  xb.putImageData(lines, 0, 0);
  return { shape: a, sketch: b, full: im };
}

export function createPainter({ quality, portraits }) {
  // every card has a canvas of its own: a new face sends one of them to the graphics chip, not the whole rack
  const k = PX * [0.62, 0.8, 0.9, 1][quality],
    cards = Array.from({ length: CARDS }, () => canvas(BOARD.w * k, ROW * k)),
    [sign, y] = canvas(SIGN.w * k * 1.25, SIGN.h * k * 1.25),
    texture = c => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    },
    cardMaps = cards.map(([c]) => texture(c)),
    signMap = texture(sign),
    faces = {}, // by animal and coat
    photos = new Map(), // by number
    // the same view the photographs are taken with (photos.js), to find a face in one
    cam = new THREE.PerspectiveCamera(34, 4 / 3, 0.1, 50),
    v = new THREE.Vector3(),
    stale = new Set(); // cards whose faces or photos have arrived since they were painted
  let x = cards[0][1]; // the card in hand
  const A = L.photo.arch;
  cam.position.set(A.x, 1.35, A.z + 5.6);
  cam.lookAt(A.x, 0.82, A.z + 0.6);
  cam.updateMatrixWorld();
  let asked = false,
    gone = false,
    fresh = 0; // counts the portraits that have come in
  const load = () => {
    const all = portraits() || {};
    if (asked || !Object.keys(all).length) return;
    asked = true;
    for (const [id, src] of Object.entries(all))
      image(src).then(
        im => {
          if (gone) return;
          faces[id] = trace(im, COAT[id.replace(/\d+$/, '')]);
          fresh++;
          for (let i = 0; i < CARDS; i++) stale.add(i);
        },
        () => {},
      );
  };
  /** A portrait in a window: as tall as the window and a little more, so that the ears still fit. */
  const face = (c, im, w, h, more = 1.12, up = 0) => {
    const s = h * more;
    c.drawImage(im, (w - s) / 2, (h - s) / 2 + up * h, s, s);
  };
  function photo(im, sp, q, w, h) {
    // the head, and a bit of whoever is beside it
    const at = (dx, dy) => {
        v.set(q.x + dx, HEAD[sp] + dy, q.z).project(cam);
        return [((v.x + 1) / 2) * im.width, ((1 - v.y) / 2) * im.height];
      },
      [cx, cy] = at(0, 0),
      [rx] = at(0.6, 0),
      sw = Math.min(im.width, (rx - cx) * 2),
      sh = (sw * h) / w,
      sx = Math.min(im.width - sw, Math.max(0, cx - sw / 2)),
      sy = Math.min(im.height - sh, Math.max(0, cy - sh / 2));
    x.drawImage(im, sx, sy, sw, sh, 0, 0, w, h);
  }
  function card(c) {
    const n = Object.keys(c).filter(sp => !c[sp].soon).length,
      m = k / 100, // a centimetre
      w = WINDOW.w * k,
      h = WINDOW.h * k;
    x.save();
    // cream card with the slanting red and blue of an airmail letter round the edge
    x.shadowColor = 'rgba(60,25,10,.45)';
    x.shadowBlur = 3 * m;
    x.shadowOffsetY = 1.2 * m;
    x.fillStyle = '#fff8e6';
    round(x, 2.5 * m, 1.7 * m, BOARD.w * k - 5 * m, ROW * k - 3.4 * m, 2.5 * m);
    x.fill();
    x.shadowColor = 'transparent';
    x.save();
    x.clip();
    for (let i = 0; i < 60; i++) {
      x.fillStyle = i % 2 ? '#e8705c' : '#5b9cc6';
      for (const e of [1.7 * m, ROW * k - 1.7 * m - 2 * m]) {
        x.beginPath();
        x.moveTo((i * 7 + 2) * m, e);
        x.lineTo((i * 7 + 5) * m, e);
        x.lineTo((i * 7 + 4) * m, e + 2 * m);
        x.lineTo((i * 7 + 1) * m, e + 2 * m);
        x.fill();
      }
    }
    x.restore();
    KINDS.forEach((sp, i) => {
      const q = c[sp],
        o = faces[sp + (q?.variant ?? 0)];
      x.save();
      x.translate((LEFT + STEP * i) * k, (ROW * k - h) / 2);
      round(x, 0, 0, w, h, 5 * m);
      x.save();
      x.clip();
      if (!q) {
        x.fillStyle = '#d8dfdf';
        x.fillRect(0, 0, w, h);
        if (o) face(x, o.shape, w, h);
      } else if (q.soon) {
        x.fillStyle = '#ffeeb8';
        x.fillRect(0, 0, w, h);
        if (o) for (const d of [0, 0.012]) face(x, o.sketch, w, h, 1.12, d);
      } else {
        const im = !q.hid && photos.get(q.photo); // with somebody in front of them, the portrait has to do
        x.fillStyle = '#9fdcd8';
        x.fillRect(0, 0, w, h);
        if (im) photo(im, sp, q, w, h);
        else if (o) face(x, o.full, w, h, w / h);
      }
      x.restore();
      x.lineWidth = (q && !q.soon ? 1.9 : 1.1) * m;
      x.strokeStyle = !q ? '#8fa0aa' : q.soon ? '#7a6a78' : '#ffffff';
      if (!q || q.soon) x.setLineDash([4 * m, 2.6 * m]);
      round(x, 0, 0, w, h, 5 * m);
      x.stroke();
      x.restore();
    });
    stamp(m, n);
    x.restore();
  }
  /** The postage stamp at the end of a card: what the card is worth so far, in gold when it is finished. */
  function stamp(m, n) {
    const w = 40 * m,
      h = 52 * m,
      full = n === ALL;
    x.save();
    x.translate((LEFT + STEP * ALL - 0.012) * k, (ROW * k - h) / 2);
    const teeth = 6;
    x.fillStyle = full ? '#ffcf4a' : WORTH[n] ? '#8fd6cd' : '#efe3cb';
    x.strokeStyle = full ? '#c4803a' : WORTH[n] ? '#3f9a96' : '#c9b79a';
    x.lineWidth = 0.9 * m;
    x.beginPath();
    x.rect(0, 0, w, h);
    x.fill();
    x.stroke();
    x.fillStyle = '#fff8e6';
    for (let i = 0; i <= teeth; i++)
      for (const [a, b] of [
        [(w * i) / teeth, 0],
        [(w * i) / teeth, h],
        [0, (h * i) / teeth],
        [w, (h * i) / teeth],
      ]) {
        x.beginPath();
        x.arc(a, b, 1.5 * m, 0, 7);
        x.fill();
      }
    x.fillStyle = full ? '#7a3b1e' : WORTH[n] ? '#17494a' : '#8d795c';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `${(full || !WORTH[n] ? 13 : 17) * m}px ${FONT}`;
    x.fillText(full || !WORTH[n] ? FULL : String(WORTH[n]), w / 2, h * (full ? 0.72 : 0.54));
    if (full) {
      // a paw, as on the postmark of the evening mail
      x.fillStyle = '#e8604f';
      const dot = (a, b, r, s) => {
        x.beginPath();
        x.ellipse(w / 2 + a * m, h * 0.34 + b * m, r * m, s * m, 0, 0, 7);
        x.fill();
      };
      dot(0, 2.5, 5, 4);
      for (const [a, b] of [
        [-6.2, -1.6],
        [-2.3, -5],
        [2.3, -5],
        [6.2, -1.6],
      ])
        dot(a, b, 1.9, 2.4);
    }
    x.restore();
  }
  return {
    cardMaps,
    signMap,
    load,
    stale,
    /** How many portraits there are by now: the sign has faces too. */
    get fresh() {
      return fresh;
    },
    draw(row, c) {
      stale.delete(row);
      const [board] = cards[row];
      x = cards[row][1];
      x.fillStyle = '#8a5a3c';
      x.fillRect(0, 0, board.width, board.height);
      card(c);
      cardMaps[row].needsUpdate = true;
    },
    /** The sign: a time and whoever comes with that tram, or a few words. */
    next(time, who) {
      const w = sign.width,
        h = sign.height;
      y.fillStyle = '#fff6e0';
      y.fillRect(0, 0, w, h);
      y.fillStyle = '#e8604f';
      y.fillRect(0, 0, w, h * 0.07);
      y.fillRect(0, h * 0.93, w, h * 0.07);
      y.fillStyle = INK;
      y.textBaseline = 'middle';
      y.textAlign = 'center';
      if (!who.length) {
        y.font = `${h * 0.46}px ${FONT}`;
        y.fillText(time, w / 2, h * 0.53, w * 0.94);
      } else {
        const r = h * 0.35,
          left = w * 0.27;
        y.font = `${h * 0.44}px ${FONT}`;
        y.fillText(time, left * 0.53, h * 0.54, left * 0.8);
        who.forEach(([sp, variant], i) => {
          const o = faces[sp + variant];
          y.save();
          y.translate(left + ((w - left) * (i + 0.47)) / who.length, h / 2);
          y.beginPath();
          y.arc(0, 0, r, 0, 7);
          y.fillStyle = '#9fdcd8';
          y.fill();
          y.save();
          y.clip();
          if (o) y.drawImage(o.full, -r * 1.08, -r * 1.08, r * 2.16, r * 2.16);
          y.restore();
          y.lineWidth = h * 0.035;
          y.strokeStyle = INK;
          y.stroke();
          y.restore();
        });
      }
      signMap.needsUpdate = true;
    },
    /** A finished photo. rows(index) says which cards it is on. */
    picture(index, src, rows) {
      image(src).then(
        im => {
          if (gone) return;
          photos.set(index, im);
          for (const row of rows(index)) stale.add(row);
        },
        () => {},
      );
    },
    forget: () => photos.clear(),
    dispose() {
      gone = true;
      for (const t of cardMaps) t.dispose();
      signMap.dispose();
    },
  };
}
