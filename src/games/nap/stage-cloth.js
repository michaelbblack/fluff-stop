// The quilt's own pattern, painted once on a canvas. Mirrored left to right and top to bottom, the way a real quilt is planned.
import { rng } from '../../props-kit.js';
import { NX, NZ } from './grid.js';

const TEAL = '#24687a',
  BLUE = '#33508f',
  PLUM = '#6a4590',
  BERRY = '#a53f6c',
  RUST = '#bf5a38',
  GOLD = '#dfa244',
  SAGE = '#5f8f6c',
  CREAM = '#f1dfc0',
  SKY = '#7fb0c4',
  ROSE = '#d98a9c';

/** Small prints, the kind found on cotton. g: canvas at one patch = 100 x 100. */
const PRINT = {
  dots(g, c) {
    g.fillStyle = c;
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        g.beginPath();
        g.arc(x * 13.4 + (y % 2) * 6.7 + 3, y * 13.4 + 3, 2, 0, 7);
        g.fill();
      }
  },
  stripes(g, c) {
    g.fillStyle = c;
    for (let x = 3; x < 100; x += 12.5) {
      g.fillRect(x, 0, 3.4, 100);
      g.fillRect(x + 5.4, 0, 0.9, 100);
    }
  },
  check(g, c) {
    g.fillStyle = c;
    g.globalAlpha *= 0.5;
    for (let k = 0; k < 100; k += 20) {
      g.fillRect(k, 0, 10, 100);
      g.fillRect(0, k, 100, 10);
    }
  },
  sprigs(g, c) {
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 5; x++) {
        g.save();
        g.translate(x * 23 + (y % 2) * 11 + 2, y * 22 + 6);
        g.rotate(x * 2.1 + y * 1.3);
        g.fillStyle = c;
        for (let k = 0; k < 5; k++) {
          g.rotate(1.2566);
          g.beginPath();
          g.ellipse(0, 3.1, 1.7, 2.7, 0, 0, 7);
          g.fill();
        }
        g.fillStyle = GOLD;
        g.beginPath();
        g.arc(0, 0, 1.5, 0, 7);
        g.fill();
        g.restore();
      }
  },
  stars(g, c) {
    g.fillStyle = c;
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 5; x++) star(g, x * 22 + (y % 2) * 11 + 4, y * 22 + 7, 3.6 + ((x * 3 + y) % 3), 4);
  },
  none() {},
};
function star(g, x, y, r, n = 5, k = 0.42) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2,
      q = i % 2 ? r * k : r;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
  g.fill();
}
/** Fills the current clip with a fabric. f: [ground, print, ink] */
function fabric(g, [base, print = 'none', ink = CREAM]) {
  g.save();
  g.fillStyle = base;
  g.fillRect(-1, -1, 102, 102);
  g.globalAlpha = 0.55;
  PRINT[print](g, ink);
  g.restore();
}
function piece(g, pts, f) {
  g.save();
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
  g.clip();
  fabric(g, f);
  g.restore();
  // the fold beside a seam
  g.strokeStyle = 'rgba(40,16,50,.32)';
  g.lineWidth = 1.1;
  g.stroke();
}
const BLOCK = {
  plain: (g, a) => fabric(g, a),
  pinwheel(g, a, b) {
    fabric(g, a);
    for (let k = 0; k < 4; k++) {
      g.save();
      g.translate(50, 50);
      g.rotate((k * Math.PI) / 2);
      g.translate(-50, -50);
      piece(g, [50, 50, 50, 8, 92, 8], b);
      g.restore();
    }
  },
  sawtooth(g, a, b) {
    fabric(g, a);
    for (let k = 0; k < 4; k++) {
      g.save();
      g.translate(50, 50);
      g.rotate((k * Math.PI) / 2);
      g.translate(-50, -50);
      piece(g, [30, 30, 50, 9, 70, 30], b);
      piece(g, [30, 30, 10, 30, 30, 10], b);
      g.restore();
    }
    piece(g, [30, 30, 70, 30, 70, 70, 30, 70], b);
  },
  diamond(g, a, b, c) {
    fabric(g, a);
    piece(g, [50, 9, 91, 50, 50, 91, 9, 50], b);
    piece(g, [50, 29, 71, 50, 50, 71, 29, 50], c);
  },
  four(g, a, b) {
    fabric(g, a);
    piece(g, [50, 0, 100, 0, 100, 50, 50, 50], b);
    piece(g, [0, 50, 50, 50, 50, 100, 0, 100], b);
  },
  moon(g, a) {
    fabric(g, a);
    g.fillStyle = CREAM;
    g.beginPath();
    g.arc(46, 50, 27, -1.9, 1.9);
    g.quadraticCurveTo(64, 50, 46 + 27 * Math.cos(1.9), 50 - 27 * Math.sin(1.9));
    g.fill();
    g.fillStyle = GOLD;
    star(g, 74, 30, 8);
    star(g, 78, 66, 5);
  },
  leaf(g, a, b) {
    fabric(g, a);
    g.save();
    g.translate(50, 52);
    g.rotate(0.5);
    g.fillStyle = b[0];
    g.beginPath();
    g.moveTo(0, -35);
    g.quadraticCurveTo(28, -10, 0, 28);
    g.quadraticCurveTo(-28, -10, 0, -35);
    g.fill();
    g.strokeStyle = CREAM;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, -26);
    g.lineTo(0, 38);
    for (const y of [-12, 0, 12]) {
      g.moveTo(-9, y - 7);
      g.lineTo(0, y);
      g.lineTo(9, y - 7);
    }
    g.stroke();
    g.restore();
  },
};
// one quarter of the quilt, corner first; the other three mirror it. Cool, deep grounds, so that fur of any colour stands out
const PLAN = [
  [
    ['sawtooth', [BLUE, 'stars'], [GOLD]],
    ['plain', [TEAL, 'sprigs']],
    ['pinwheel', [PLUM, 'dots'], [ROSE]],
    ['plain', [BLUE, 'stripes', SKY]],
    ['diamond', [TEAL], [CREAM, 'sprigs', BERRY], [BERRY]],
  ],
  [
    ['plain', [BERRY, 'dots', ROSE]],
    ['moon', [BLUE, 'dots', SKY]],
    ['plain', [TEAL, 'check', SKY]],
    ['four', [PLUM, 'stars'], [BERRY, 'dots', ROSE]],
    ['plain', [SAGE, 'sprigs']],
  ],
  [
    ['pinwheel', [TEAL, 'dots', SKY], [SAGE]],
    ['plain', [PLUM, 'stripes', ROSE]],
    ['leaf', [SKY, 'none'], [RUST]],
    ['plain', [BLUE, 'sprigs']],
    ['sawtooth', [PLUM, 'dots', ROSE], [GOLD]],
  ],
];
/** edge: width of the binding in patches. */
export function paintQuilt(px, edge) {
  const cv = document.createElement('canvas'),
    W = NX + edge * 2,
    H = NZ + edge * 2,
    s = px / W;
  cv.width = px;
  cv.height = Math.round(H * s);
  const g = cv.getContext('2d'),
    R = rng(11);
  g.fillStyle = '#8f3a5f';
  g.fillRect(0, 0, cv.width, cv.height);
  // binding: slanting stripes
  g.save();
  g.strokeStyle = 'rgba(255,214,170,.5)';
  g.lineWidth = s * 0.05;
  for (let x = -H; x < W + H; x += 0.26) {
    g.beginPath();
    g.moveTo(x * s, 0);
    g.lineTo((x + H) * s, H * s);
    g.stroke();
  }
  g.restore();
  for (let r = 0; r < NZ; r++)
    for (let c = 0; c < NX; c++) {
      const mc = c < NX / 2 ? c : NX - 1 - c,
        mr = r < NZ / 2 ? r : NZ - 1 - r,
        [block, ...f] = PLAN[mr][mc];
      g.save();
      g.translate((edge + c) * s, (edge + r) * s);
      g.scale(s / 100, s / 100);
      g.beginPath();
      g.rect(0, 0, 100, 100);
      g.clip();
      if (block !== 'moon' && c !== mc) {
        g.translate(100, 0);
        g.scale(-1, 1);
      }
      BLOCK[block](g, ...f);
      // shapes only just show: the brightest thing on the quilt should be where somebody could lie, not a star or a moon
      if (block !== 'plain') {
        g.globalAlpha = 0.68;
        g.fillStyle = f[0][0];
        g.fillRect(-1, -1, 102, 102);
        g.globalAlpha = 1;
      }
      // washed many times: no two patches faded alike
      g.fillStyle = R() < 0.5 ? `rgba(255,236,214,${R() * 0.1})` : `rgba(30,10,50,${R() * 0.12})`;
      g.fillRect(-1, -1, 102, 102);
      g.restore();
    }
  return cv;
}
