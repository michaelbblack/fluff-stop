// The Fluff Stop: fully synthesized soundtrack + soft SFX (WebAudio, no samples).
// Instruments and effects are synthesized into small AudioBuffers in JS (click-free, DC-free, exact levels);
// music is sequenced by a lookahead scheduler on the audio clock.

const TAU = Math.PI * 2;
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- score (F major, one chord per bar) ---------------- */
// r: bass root, v: pad voicing, ok: chord tones + tensions (pitch classes), pass: scale for short passing notes
const F_MAJ = [5, 7, 9, 10, 0, 2, 4];
const CH = {
  F: { r: 41, v: [57, 60, 64, 67], ok: [5, 9, 0, 4, 7, 2] },
  Dm: { r: 38, v: [53, 57, 60, 64], ok: [2, 5, 9, 0, 4, 7] },
  Gm: { r: 43, v: [58, 62, 65, 69], ok: [7, 10, 2, 5, 9, 0] },
  C13: { r: 36, v: [58, 62, 64, 69], ok: [0, 4, 7, 10, 2, 9] },
  Cs: { r: 36, v: [53, 58, 62, 67], ok: [0, 5, 7, 10, 2] },
  Am: { r: 45, v: [55, 60, 64, 67], ok: [9, 0, 4, 7, 2] },
  Bb: { r: 46, v: [57, 60, 62, 65], ok: [10, 2, 5, 9, 0, 7] },
  C6: { r: 36, v: [55, 57, 62, 64], ok: [0, 4, 7, 9, 2] },
  Bbm: { r: 46, v: [53, 55, 58, 61], ok: [10, 1, 5, 7, 0], pass: [10, 0, 1, 3, 5, 7, 9] },
  D9: { r: 38, v: [54, 57, 60, 64], ok: [2, 6, 9, 0, 4], pass: [2, 4, 6, 7, 9, 11, 0] },
};
const SEC = {
  A: {
    ch: 'F Dm Gm C13 Am Dm Gm Cs',
    mel: [
      'A4:1.5 C5:.5 E5:1 D5:.5 C5:.5',
      'F5:1.5 E5:.5 C5:2',
      'r:.5 Bb4:.5 D5:.5 F5:.5 A5:1.5 G5:.5',
      'E5:1.5 D5:.5 Bb4:1 r:1',
      'C5:1.5 E5:.5 G5:1 E5:1',
      'F5:1 E5:.5 D5:.5 A4:2',
      'Bb4:1 D5:1 F5:1 D5:1',
      'C5:1.5 D5:.5 G4:1 r:1',
    ],
  },
  B: {
    ch: 'Bb Am Gm F Bb Am Dm Cs',
    mel: [
      'D5:1 F5:1 A5:1.5 G5:.5',
      'E5:2 C5:1 D5:1',
      'Bb4:1 D5:.5 F5:.5 D5:2',
      'C5:1.5 A4:.5 E5:2',
      'F5:1 D5:.5 F5:.5 A5:1 C6:1',
      'G5:1.5 E5:.5 C5:2',
      'A4:.5 C5:.5 E5:1 F5:1 E5:1',
      'D5:1.5 C5:.5 Bb4:1 r:1',
    ],
  },
  C: {
    ch: 'Dm Bb F C6 Dm Bb Gm Cs',
    mel: [
      'A5:1.5 F5:.5 E5:1 D5:1',
      'D5:1.5 F5:.5 A5:2',
      'G5:1.5 E5:.5 C5:1 A4:1',
      'D5:2 E5:1 r:1',
      'F5:.5 E5:.5 D5:1 A4:1 C5:1',
      'Bb4:1 A4:.5 Bb4:.5 F5:2',
      'r:1 D5:.5 F5:.5 A5:1 Bb5:1',
      'G5:1.5 F5:.5 C5:2',
    ],
  },
  D: {
    ch: 'Bb Bbm Am D9 Gm Bbm F Cs',
    mel: [
      'F5:2 D5:2',
      'Db5:2 F5:2',
      'E5:3 C5:1',
      'F#5:2 E5:1 D5:1',
      'D5:1.5 Bb4:.5 A4:2',
      'G4:1 Bb4:1 Db5:2',
      'C5:1.5 E5:.5 G5:2',
      'F5:2 D5:1 r:1',
    ],
  },
};
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const parseBar = s => {
  let b = 0;
  const out = [];
  for (const tok of s.split(' ')) {
    const [n, d] = tok.split(':');
    const dur = +d;
    if (n !== 'r') {
      const acc = n[1] === 'b' ? -1 : n[1] === '#' ? 1 : 0;
      out.push({ b, d: dur, m: 12 * (+n[n.length - 1] + 1) + PC[n[0]] + acc });
    }
    b += dur;
  }
  out.len = b;
  return out;
};
export const SCORE = {};
for (const k in SEC)
  SCORE[k] = {
    chords: SEC[k].ch.split(' ').map(n => ({ name: n, pass: F_MAJ, ...CH[n] })),
    bars: SEC[k].mel.map(parseBar),
  };
const FORMS = { play: 'ABACBDAC', title: 'ACAB', results: 'BCBA' };

/* ---------------- offline synthesis helpers ---------------- */
// additive partial with soft attack and exponential decay; f may be a function of local time
function tone(o, sr, t0, dur, f, amp, atk, tau) {
  const i0 = Math.floor(t0 * sr),
    n = Math.min(Math.floor(dur * sr), o.length - i0),
    fn = typeof f === 'function',
    rel = Math.min(0.012 * sr, n / 3);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    ph += (TAU * (fn ? f(t) : f)) / sr;
    const e =
      (t < atk ? 0.5 - 0.5 * Math.cos((Math.PI * t) / atk) : 1) *
      Math.exp(-t / tau) *
      (i > n - rel ? (n - i) / rel : 1);
    o[i0 + i] += Math.sin(ph) * e * amp;
  }
}
// filtered noise (TPT state-variable filter); env(x in 0..1) shapes it, fc may sweep
function noise(o, sr, t0, dur, amp, fc, q, mode, env, rand) {
  const i0 = Math.floor(t0 * sr),
    n = Math.min(Math.floor(dur * sr), o.length - i0),
    fn = typeof fc === 'function',
    k = 1 / q;
  let a = 0,
    b = 0,
    g = 0;
  for (let i = 0; i < n; i++) {
    const x = i / n;
    if (i % 32 === 0) g = Math.tan((Math.PI * Math.min(fn ? fc(x) : fc, sr * 0.45)) / sr);
    const v0 = rand() * 2 - 1,
      v1 = (a + g * (v0 - b)) / (1 + g * (g + k)),
      v2 = b + g * v1;
    a = 2 * v1 - a;
    b = 2 * v2 - b;
    o[i0 + i] += (mode === 'bp' ? v1 * k : v2) * env(x) * amp;
  }
}
const bell = x => Math.sin(Math.PI * x) ** 2;
const perc = (atk, pow) => x => (x < atk ? x / atk : ((1 - x) / (1 - atk)) ** pow);
// DC removal, edge fades, peak normalise
function finish(o, sr, peak, loop) {
  let px = 0,
    py = 0;
  const R = 1 - (TAU * 25) / sr;
  for (let pass = loop ? 0 : 1; pass < 2; pass++)
    // loops: prime the filter so the seam matches
    for (let i = 0; i < o.length; i++) {
      const x = o[i],
        y = x - px + R * py;
      px = x;
      py = y;
      if (pass) o[i] = y;
    }
  if (!loop) {
    const a = Math.floor(0.002 * sr),
      r = Math.min(Math.floor(0.02 * sr), o.length >> 1);
    for (let i = 0; i < a; i++) o[i] *= i / a;
    for (let i = 0; i < r; i++) o[o.length - 1 - i] *= i / r;
  }
  let m = 1e-9;
  for (let i = 0; i < o.length; i++) m = Math.max(m, Math.abs(o[i]));
  for (let i = 0; i < o.length; i++) o[i] *= peak / m;
  return o;
}

/* ---------------- instruments ---------------- */
const INST = {
  piano: {
    len: 2.4,
    atk: 0.012,
    p: [
      [1, 1, 1.0],
      [2.001, 0.28, 0.55],
      [3.004, 0.09, 0.3],
      [4.01, 0.03, 0.18],
    ],
  },
  marimba: {
    len: 1.4,
    atk: 0.006,
    p: [
      [1, 1, 0.42],
      [3.93, 0.14, 0.06],
      [9.2, 0.02, 0.025],
    ],
  },
  kalimba: {
    len: 1.8,
    atk: 0.005,
    p: [
      [1, 1, 0.7],
      [2.0, 0.07, 0.25],
      [5.4, 0.06, 0.04],
    ],
  },
  box: {
    len: 2.2,
    atk: 0.004,
    p: [
      [1, 1, 0.8],
      [2.76, 0.09, 0.18],
      [5.4, 0.02, 0.06],
    ],
  },
  bass: {
    len: 2.0,
    atk: 0.018,
    p: [
      [1, 1, 0.9],
      [2, 0.3, 0.45],
      [3, 0.07, 0.25],
    ],
  },
};
function renderInst(kind, m, sr) {
  const f = hz(m),
    rand = rng(m * 31 + 7);
  if (kind === 'koto') {
    // Karplus-Strong
    const N = Math.max(2, Math.round(sr / f - 0.5)),
      o = new Float32Array(Math.floor(sr * 1.8)),
      g = Math.pow(10, -3 / (1.8 * f));
    let l = 0;
    for (let i = 0; i <= N; i++) {
      l += (rand() * 2 - 1 - l) * 0.35;
      o[i] = l;
    }
    for (let i = N + 1; i < o.length; i++) o[i] = g * 0.5 * (o[i - N] + o[i - N - 1]);
    return { data: finish(o, sr, 0.8), rate: f / (sr / (N + 0.5)) };
  }
  const d = INST[kind],
    o = new Float32Array(Math.floor(sr * d.len)),
    k = Math.pow(330 / Math.max(f, 160), 0.35);
  for (const [r, a, tau] of d.p) if (f * r < 7000) tone(o, sr, 0, d.len, f * r, a, d.atk, tau * k);
  if (kind === 'piano') noise(o, sr, 0, 0.04, 0.12, 900, 0.8, 'lp', perc(0.2, 3), rand);
  return { data: finish(o, sr, 0.8), rate: 1 };
}

/* ---------------- sound effects ---------------- */
// name: [seconds, peak, pitch jitter, reverb send, renderer(o, sr, rand)]
const N = (o, sr, t, m, amp = 1, tau = 0.18, dur = tau * 4) => {
  const f = hz(m);
  tone(o, sr, t, dur, f, amp, 0.006, tau);
  tone(o, sr, t, dur, f * 2, amp * 0.1, 0.006, tau * 0.5);
};
const notes =
  (list, step, tau, amp = 1) =>
  (o, sr) =>
    list.forEach((m, i) => N(o, sr, i * step, m, amp, tau));
const glide = (a, b, len) => t => a * Math.pow(b / a, Math.min(1, t / len));
function voiced(o, sr, t0, dur, f, amp, formant) {
  // tiny content animal voice: a few soft harmonics, swelled
  const i0 = Math.floor(t0 * sr),
    n = Math.min(Math.floor(dur * sr), o.length - i0);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const x = i / n,
      f0 = f(x);
    ph += (TAU * f0) / sr;
    let s = 0;
    for (let h = 1; h <= 6; h++)
      s += (Math.sin(ph * h) * Math.exp(-(((h * f0 - formant) / (formant * 0.7)) ** 2))) / Math.sqrt(h);
    o[i0 + i] += s * amp * Math.sin(Math.PI * x) ** 1.3;
  }
}
const sparkle = (o, sr, rand, t0, n, amp) =>
  [77, 81, 84, 88, 89].slice(0, n).forEach((m, i) => N(o, sr, t0 + i * 0.055 + rand() * 0.01, m, amp, 0.16));
const plop = (o, sr, t, f, amp) => tone(o, sr, t, 0.16, glide(f, f * 1.9, 0.09), amp, 0.012, 0.06);
const SFX = {
  invite: [0.7, 0.26, 0.004, 0.2, notes([72, 76, 81], 0.09, 0.14)],
  call_cat: [
    0.55,
    0.22,
    0.03,
    0.15,
    (o, sr) => {
      voiced(o, sr, 0.02, 0.1, x => 390 + 60 * x, 0.5 * (1 + 0.0), 700);
      voiced(o, sr, 0.14, 0.28, x => 440 + 260 * Math.sin(x * 2.2), 1, 950);
    },
  ],
  call_dog: [
    0.45,
    0.26,
    0.03,
    0.15,
    (o, sr, r) => {
      voiced(o, sr, 0.01, 0.2, x => 250 - 70 * x, 1, 480);
      noise(o, sr, 0.01, 0.09, 0.5, 500, 1, 'lp', perc(0.15, 2), r);
    },
  ],
  call_bee: [
    0.6,
    0.2,
    0.03,
    0.12,
    (o, sr) => {
      voiced(o, sr, 0.01, 0.5, x => (300 - 95 * x) * (1 + 0.05 * Math.sin(x * 58)), 1, 620);
    },
  ], // a low grumble that trails off
  call_pj: [
    0.6,
    0.22,
    0.03,
    0.15,
    (o, sr) => {
      voiced(o, sr, 0.01, 0.14, x => (330 + 90 * x) * (1 + 0.1 * Math.sin(x * 40)), 0.7, 700);
      voiced(o, sr, 0.17, 0.34, x => 430 + 130 * Math.sin(x * 2.6), 1, 850);
    },
  ], // soft chirrup, then a round mew
  call_kiko: [
    0.6,
    0.22,
    0.04,
    0.18,
    (o, sr) => {
      [0, 0.11, 0.22].forEach((t, i) =>
        voiced(
          o,
          sr,
          0.01 + t,
          0.12 + i * 0.06,
          x => (360 + 70 * i + 190 * x) * (1 + 0.08 * Math.sin(x * 34)),
          0.75 + 0.12 * i,
          900,
        ),
      );
    },
  ], // three rising trills
  hipaw: [
    0.9,
    0.3,
    0.003,
    0.25,
    (o, sr, r) => {
      noise(o, sr, 0, 0.07, 0.7, 1400, 0.9, 'bp', perc(0.08, 3), r);
      N(o, sr, 0.02, 77, 0.8, 0.16);
      N(o, sr, 0.11, 84, 0.8, 0.22);
    },
  ],
  pickup: [
    0.25,
    0.2,
    0.02,
    0.08,
    (o, sr) => {
      tone(o, sr, 0, 0.2, glide(hz(69), hz(76), 0.08), 1, 0.008, 0.07);
    },
  ],
  place: [
    0.3,
    0.24,
    0.06,
    0.08,
    (o, sr, r) => {
      tone(o, sr, 0, 0.2, glide(230, 120, 0.09), 1, 0.006, 0.06);
      noise(o, sr, 0, 0.08, 0.5, 900, 0.7, 'lp', perc(0.1, 3), r);
    },
  ],
  toss: [0.35, 0.17, 0.08, 0.1, (o, sr, r) => noise(o, sr, 0, 0.32, 1, x => 500 + 1400 * x, 1.2, 'bp', bell, r)],
  catch: [
    0.3,
    0.23,
    0.03,
    0.1,
    (o, sr, r) => {
      noise(o, sr, 0, 0.06, 0.7, 1100, 0.8, 'lp', perc(0.15, 3), r);
      N(o, sr, 0.025, 81, 0.7, 0.08);
    },
  ],
  press_done: [0.9, 0.24, 0.004, 0.25, notes([65, 72, 77], 0.07, 0.2)],
  weave_done: [1, 0.24, 0.004, 0.3, notes([69, 72, 76, 81], 0.075, 0.2)],
  splash: [
    0.8,
    0.3,
    0.08,
    0.2,
    (o, sr, r) => {
      noise(o, sr, 0, 0.55, 0.9, x => 2200 - 1700 * x, 0.8, 'lp', perc(0.06, 2.5), r);
      plop(o, sr, 0.01, 220, 1);
      for (let i = 0; i < 5; i++) plop(o, sr, 0.12 + i * 0.07 + r() * 0.04, 420 + r() * 500, 0.25);
    },
  ],
  fizz: [
    1.5,
    0.22,
    0.04,
    0.2,
    (o, sr, r) => {
      noise(o, sr, 0, 1.45, 0.25, 3200, 0.8, 'bp', perc(0.08, 1.6), r);
      for (let i = 0; i < 46; i++) {
        const t = r() * 1.2;
        plop(o, sr, t, 350 + r() * 900, 0.5 * (1 - t / 1.5));
      }
    },
  ],
  ready: [0.8, 0.23, 0.003, 0.25, notes([72, 77], 0.13, 0.2)],
  shake: [
    0.5,
    0.18,
    0.08,
    0.08,
    (o, sr, r) => {
      for (let i = 0; i < 4; i++) noise(o, sr, i * 0.105, 0.09, 1 - i * 0.15, 2100, 0.9, 'bp', bell, r);
    },
  ],
  floof: [
    1.3,
    0.28,
    0.02,
    0.3,
    (o, sr, r) => {
      noise(o, sr, 0, 0.6, 1.2, x => 350 + 1900 * Math.sin(Math.PI * x * 0.8), 0.9, 'bp', bell, r);
      [65, 69, 72, 76].forEach(m => N(o, sr, 0.2, m, 0.22, 0.25));
      sparkle(o, sr, r, 0.28, 5, 0.18);
    },
  ],
  crown: [1.2, 0.24, 0.003, 0.35, (o, sr, r) => sparkle(o, sr, r, 0, 5, 0.8)],
  pet: [
    0.8,
    0.2,
    0.06,
    0.1,
    (o, sr) => {
      for (const [f, a] of [
        [88, 1],
        [131, 0.6],
        [220, 0.35],
        [330, 0.15],
      ]) {
        let ph = 0;
        const n = Math.floor(0.75 * sr);
        for (let i = 0; i < n; i++) {
          ph += (TAU * f) / sr;
          o[i] += Math.sin(ph) * a * bell(i / n) * (0.62 + 0.38 * Math.sin((TAU * 23 * i) / sr));
        }
      }
    },
  ],
  heart: [0.7, 0.2, 0.004, 0.25, notes([81, 84], 0.1, 0.14)],
  shutter: [
    0.3,
    0.24,
    0.03,
    0.1,
    (o, sr, r) => {
      noise(o, sr, 0, 0.045, 1, 2000, 1, 'bp', perc(0.1, 3), r);
      noise(o, sr, 0.1, 0.07, 0.8, 1300, 1, 'bp', perc(0.1, 3), r);
      tone(o, sr, 0.1, 0.08, 260, 0.4, 0.004, 0.025);
    },
  ],
  countdown: [0.35, 0.2, 0, 0.15, notes([72], 0, 0.09)],
  score: [0.3, 0.17, 0.002, 0.12, notes([84], 0, 0.06)],
  star: [
    1.4,
    0.26,
    0.002,
    0.35,
    (o, sr, r) => {
      [65, 72, 77, 81].forEach((m, i) => N(o, sr, i * 0.07, m, 0.6, 0.28));
      sparkle(o, sr, r, 0.28, 4, 0.2);
    },
  ],
  // three friends who came together are all in the picture: one soft chord under everything else
  trio: [
    2.4,
    0.2,
    0.002,
    0.45,
    (o, sr) => [53, 60, 65, 69, 72].forEach((m, i) => tone(o, sr, 0, 2.3, hz(m), i ? 0.5 : 0.7, 0.05, 0.7)),
  ],
  // the low sun on the rooftop (plans/sunlight): on its way, there, nearly gone
  sun_coming: [2.2, 0.17, 0.003, 0.4, notes([60, 65, 69, 72, 77], 0.24, 0.4, 0.8)],
  sun_here: [
    2.2,
    0.27,
    0.002,
    0.45,
    (o, sr, r) => {
      [53, 65, 69, 72, 77, 81, 84].forEach((m, i) => N(o, sr, i * 0.05, m, 0.55, 0.5, 1.7));
      sparkle(o, sr, r, 0.42, 5, 0.2);
    },
  ],
  sun_ending: [1.1, 0.18, 0.003, 0.35, notes([81, 77, 72], 0.17, 0.2)],
  // a garland goes up: leaves rustling, and one warm bell. The stage pitches it, a note higher every time
  garland: [
    1.1,
    0.24,
    0.002,
    0.32,
    (o, sr, r) => {
      noise(o, sr, 0, 0.16, 0.22, x => 2600 + 1500 * x, 0.8, 'bp', bell, r);
      N(o, sr, 0.01, 65, 1, 0.3);
      N(o, sr, 0.01, 77, 0.35, 0.22);
      N(o, sr, 0.015, 84, 0.12, 0.12);
    },
  ],
  // a whole row: the chord it has been climbing to, and a lantern catching light. No third in it: two of the rows are minor
  row: [
    2,
    0.3,
    0.001,
    0.4,
    (o, sr, r) => {
      noise(o, sr, 0, 0.45, 0.35, x => 500 + 1500 * x, 0.8, 'bp', bell, r);
      [53, 60, 65, 72, 77].forEach((m, i) => N(o, sr, 0.04 + i * 0.045, m, i ? 0.6 : 0.8, 0.45));
      sparkle(o, sr, r, 0.36, 5, 0.22);
    },
  ],
  // the fair opens: four bars on a little fairground organ
  fair: [
    3.4,
    0.34,
    0,
    0.28,
    (o, sr, r) => {
      const pipe = (t, m, d, a) => {
        const f = hz(m);
        for (const [k, g] of [
          [1, 1],
          [2, 0.45],
          [3, 0.22],
          [4, 0.1],
        ])
          tone(o, sr, t, d + 0.12, x => f * k * (1 + 0.004 * Math.sin(x * 36)), a * g, 0.02, d * 0.9);
      };
      const B = 0.145;
      [
        [0, 72, 1],
        [1, 72, 1],
        [2, 72, 1],
        [3, 77, 2],
        [5, 81, 2],
        [7, 79, 1],
        [8, 77, 1],
        [9, 79, 1],
        [10, 81, 2],
        [12, 84, 5],
        [12, 81, 5],
        [12, 77, 5],
      ].forEach(([b, m, d]) => pipe(b * B, m, d * B, 0.5));
      [53, 0, 60, 57, 0, 60, 55, 0, 58, 53, 0, 60, 53].forEach((m, b) => m && pipe(b * B, m, B * 0.8, 0.42));
      for (const b of [2, 5, 8, 11, 12]) noise(o, sr, b * B, 0.05, 0.3, 5200, 0.8, 'hp', perc(0.05, 3), r);
      sparkle(o, sr, r, 12 * B, 5, 0.25);
    },
  ],
  arrive: [1, 0.2, 0.003, 0.3, notes([72, 69, 77], 0.14, 0.2)],
  // a paper lantern fills with light, and lets it out again
  lantern: [
    1.5,
    0.24,
    0.002,
    0.35,
    (o, sr, r) => {
      noise(o, sr, 0, 0.3, 0.35, x => 500 + 900 * x, 0.8, 'bp', bell, r);
      N(o, sr, 0.05, 65, 0.8, 0.34);
      N(o, sr, 0.12, 77, 0.45, 0.3);
    },
  ],
  sigh: [
    1.7,
    0.13,
    0.03,
    0.3,
    (o, sr, r) => {
      noise(o, sr, 0, 1.4, 1, x => 1100 - 750 * x, 0.7, 'bp', perc(0.3, 1.6), r);
      tone(o, sr, 0.05, 1.2, glide(hz(69), hz(65), 0.7), 0.35, 0.2, 0.4);
    },
  ],
  leave: [1.2, 0.2, 0.003, 0.3, notes([81, 77, 72, 65], 0.15, 0.22)],
  // a neon tube flickers on, and rings
  aglow: [
    1,
    0.2,
    0.002,
    0.35,
    (o, sr, r) => {
      for (const [t, d] of [[0, 0.03], [0.055, 0.025], [0.1, 0.12]]) noise(o, sr, t, d, 0.3, 3200, 1.2, 'bp', bell, r); // prettier-ignore
      [77, 81, 84].forEach((m, i) => N(o, sr, 0.1 + i * 0.05, m, 0.55, 0.22));
    },
  ],
  // and a whole pool lights up from below
  glowpool: [
    1.9,
    0.24,
    0.004,
    0.45,
    (o, sr, r) => {
      noise(o, sr, 0, 0.7, 0.4, x => 300 + 1500 * x, 0.8, 'bp', bell, r);
      [53, 60, 65, 69, 72].forEach((m, i) => N(o, sr, 0.06 + i * 0.09, m, 0.5, 0.42));
      sparkle(o, sr, r, 0.55, 4, 0.18);
    },
  ],
  dash: [0.3, 0.14, 0.1, 0.05, (o, sr, r) => noise(o, sr, 0, 0.26, 1, x => 900 - 500 * x, 0.8, 'lp', perc(0.3, 2), r)],
  bump: [
    0.3,
    0.2,
    0.08,
    0.08,
    (o, sr, r) => {
      tone(o, sr, 0, 0.2, glide(210, 130, 0.1), 1, 0.008, 0.06);
      noise(o, sr, 0, 0.1, 0.4, 700, 0.7, 'lp', perc(0.15, 3), r);
    },
  ],
  boing: [
    0.7,
    0.24,
    0.05,
    0.15,
    (o, sr) => {
      let ph = 0;
      const n = Math.floor(0.6 * sr);
      for (let i = 0; i < n; i++) {
        const t = i / sr,
          f = 190 + 150 * Math.exp(-t * 5) * Math.cos(TAU * 11 * t) + 90 * t;
        ph += (TAU * f) / sr;
        o[i] += (Math.sin(ph) + 0.25 * Math.sin(ph * 2)) * Math.exp(-t * 6.5) * Math.min(1, t / 0.008);
      }
    },
  ],
  // a hip bump: rounder than a boing, with a second little bounce
  hip_bump: [
    0.9,
    0.3,
    0.03,
    0.15,
    (o, sr) => {
      for (const [t0, f0, amp] of [
        [0, 120, 1],
        [0.24, 165, 0.45],
      ]) {
        const i0 = Math.floor(t0 * sr),
          n = Math.floor(0.55 * sr);
        let ph = 0;
        for (let i = 0; i < n; i++) {
          const t = i / sr,
            f = f0 + 110 * t + 75 * Math.exp(-t * 6) * Math.cos(TAU * 9 * t);
          ph += (TAU * f) / sr;
          o[i0 + i] += amp * (Math.sin(ph) + 0.3 * Math.sin(ph * 2)) * Math.exp(-t * 7) * Math.min(1, t / 0.01);
        }
      }
    },
  ],
  squeak: [0.25, 0.14, 0.06, 0.12, (o, sr) => voiced(o, sr, 0.01, 0.16, x => 760 + 330 * Math.sin(x * 2.6), 1, 1200)],
  yawn: [
    1.1,
    0.15,
    0.05,
    0.2,
    (o, sr) => voiced(o, sr, 0.02, 0.95, x => 420 + 130 * Math.sin(Math.min(1, x * 1.7) * 2.2) - 190 * x, 1, 700),
  ],
  whistle: [
    1.3,
    0.13,
    0.01,
    0.25,
    (o, sr, r) => {
      let ph = 0;
      const n = Math.floor(1.2 * sr);
      for (let i = 0; i < n; i++) {
        const t = i / sr,
          x = t / 1.2,
          f = 1150 + 420 * Math.min(1, t * 3.2) + 14 * Math.sin(TAU * 7 * t);
        ph += (TAU * f) / sr;
        o[i] += Math.sin(ph) * bell(Math.min(1, x)) ** 0.4;
      }
      noise(o, sr, 0, 1.2, 0.12, 2600, 1.2, 'bp', bell, r);
    },
  ],
  boil: [
    1.2,
    0.24,
    0.05,
    0.15,
    (o, sr, r) => {
      noise(o, sr, 0, 1.1, 0.7, x => 2600 - 1400 * x, 0.8, 'bp', perc(0.1, 1.5), r);
      for (let i = 0; i < 16; i++) plop(o, sr, r() * 0.8, 240 + r() * 380, 0.5);
    },
  ],
  bell: [
    1.8,
    0.2,
    0.003,
    0.3,
    (o, sr) => {
      for (const t of [0, 0.34, 0.68, 1.02]) {
        N(o, sr, t, 81, 0.8, 0.22);
        N(o, sr, t, 88, 0.3, 0.16);
      }
    },
  ],
  tram: [
    4.4,
    0.2,
    0.02,
    0.15,
    (o, sr, r) => {
      noise(o, sr, 0, 4.3, 0.7, 260, 0.8, 'lp', bell, r);
      for (let i = 0; i < 9; i++)
        for (const d of [0, 0.11])
          noise(
            o,
            sr,
            0.35 + i * 0.42 + d,
            0.07,
            0.9 * Math.sin((Math.PI * (i + 1)) / 10),
            520,
            0.9,
            'lp',
            perc(0.1, 3),
            r,
          );
      N(o, sr, 1.0, 77, 0.35, 0.3);
      N(o, sr, 1.0, 81, 0.35, 0.3);
    },
  ],
  // a wet towel flapping over the line, then the peg: snip, snap
  hung: [
    0.6,
    0.27,
    0.03,
    0.1,
    (o, sr, r) => {
      noise(o, sr, 0, 0.16, 0.8, x => 500 + 900 * x, 0.8, 'bp', bell, r);
      for (const [t, f] of [
        [0.15, 1050],
        [0.25, 1480],
      ]) {
        tone(o, sr, t, 0.09, f, 0.9, 0.001, 0.016);
        noise(o, sr, t, 0.03, 0.5, 2600, 1, 'bp', perc(0.08, 3), r);
      }
    },
  ],
  // a ticket punched and torn off: click, clack, a small bright bell
  ticket: [
    0.9,
    0.26,
    0.03,
    0.16,
    (o, sr, r) => {
      for (const [t, f] of [
        [0, 1500],
        [0.07, 980],
      ]) {
        noise(o, sr, t, 0.03, 0.8, f * 2, 1, 'bp', perc(0.08, 3), r);
        tone(o, sr, t, 0.08, f, 0.6, 0.001, 0.014);
      }
      noise(o, sr, 0.12, 0.13, 0.45, x => 2200 + 2600 * x, 0.9, 'bp', bell, r);
      N(o, sr, 0.16, 84, 0.5, 0.2);
      N(o, sr, 0.24, 89, 0.45, 0.24);
    },
  ],
  // the fifth picture on a postcard: a rising tune and the thump of a postmark
  postcard: [
    2.4,
    0.27,
    0.003,
    0.35,
    (o, sr, r) => {
      [65, 69, 72, 77, 81].forEach((n, i) => N(o, sr, 0.12 + i * 0.13, n, 0.55, 0.3));
      for (const n of [77, 81, 84, 89]) N(o, sr, 0.92, n, 0.34, 0.5);
      tone(o, sr, 0.9, 0.22, glide(190, 80, 0.08), 1, 0.003, 0.07);
      noise(o, sr, 0.9, 0.05, 0.5, 900, 0.8, 'lp', perc(0.08, 3), r);
    },
  ],
  // enamel on iron, settling
  clonk: [
    0.7,
    0.25,
    0.02,
    0.14,
    (o, sr, r) => {
      for (const [t, a] of [
        [0, 1],
        [0.11, 0.35],
      ]) {
        tone(o, sr, t, 0.4, 523, 0.7 * a, 0.002, 0.1);
        tone(o, sr, t, 0.3, 1310, 0.3 * a, 0.001, 0.05);
        tone(o, sr, t, 0.16, 170, 0.8 * a, 0.004, 0.05);
        noise(o, sr, t, 0.03, 0.4 * a, 1800, 0.9, 'bp', perc(0.08, 3), r);
      }
    },
  ],
  flit: [1.3, 0.24, 0.003, 0.35, notes([77, 81, 84, 89], 0.07, 0.24)],
  spirit: [1.7, 0.27, 0.002, 0.35, notes([65, 69, 72, 77, 81], 0.1, 0.28)],
  thunk: [
    0.4,
    0.24,
    0.05,
    0.1,
    (o, sr, r) => {
      tone(o, sr, 0, 0.25, glide(170, 90, 0.1), 1, 0.006, 0.07);
      noise(o, sr, 0, 0.12, 0.6, 1200, 0.8, 'lp', perc(0.08, 3), r);
    },
  ],
  flame: [
    1,
    0.2,
    0.06,
    0.15,
    (o, sr, r) => {
      noise(o, sr, 0, 0.9, 1, x => 300 + 900 * Math.sin(Math.PI * x), 0.8, 'lp', perc(0.2, 2), r);
      for (let i = 0; i < 9; i++) noise(o, sr, 0.1 + r() * 0.7, 0.02, 0.7, 2200, 1, 'bp', perc(0.1, 3), r);
    },
  ],
  // a contented hum with a breath of steam in it
  ring: [
    0.95,
    0.17,
    0.01,
    0.3,
    (o, sr, r) => {
      voiced(o, sr, 0, 0.42, x => 262 * (1 + 0.012 * Math.sin(x * 22)), 0.8, 420);
      noise(o, sr, 0.02, 0.6, 0.16, x => 900 + 900 * x, 0.7, 'lp', perc(0.35, 2), r);
      N(o, sr, 0.16, 72, 0.4, 0.2);
      N(o, sr, 0.16, 79, 0.18, 0.16);
    },
  ],
  // the sea sets out: a long breath of water that grows and runs up the sand
  wave: [
    3.2,
    0.3,
    0.5,
    0.9,
    (o, sr, r) => {
      noise(
        o,
        sr,
        0,
        3,
        0.5,
        x => 260 + 900 * Math.sin(Math.min(1, x / 0.7) * 1.57),
        0.5,
        'lp',
        x => Math.sin(Math.min(1, x / 0.62) * 1.57) ** 2 * (1 - x) ** 0.7,
        r,
      );
      noise(o, sr, 1.5, 1.5, 0.16, 3600, 0.5, 'hp', bell, r);
    },
  ],
  // all five: frost settling, like a very small glass bell
  crystal: [
    1.7,
    0.24,
    0.004,
    0.4,
    (o, sr, r) => {
      [72, 77, 81, 84].forEach((m, i) => N(o, sr, i * 0.085, m, 0.6, 0.26));
      [89, 93, 96].forEach((m, i) => N(o, sr, 0.36 + i * 0.07, m, 0.2, 0.3));
      noise(o, sr, 0.3, 0.7, 0.05, 5200, 2, 'bp', perc(0.2, 2), r);
    },
  ],
  droop: [0.9, 0.17, 0.01, 0.25, notes([76, 74, 69], 0.15, 0.2)],
  minute: [
    2.4,
    0.28,
    0,
    0.35,
    (o, sr, r) => {
      [
        [0, 77],
        [0.16, 81],
        [0.32, 84],
        [0.62, 77],
        [0.78, 81],
        [0.94, 89],
      ].forEach(([t, m]) => {
        N(o, sr, t, m, 0.8, 0.26);
        N(o, sr, t, m - 12, 0.35, 0.3);
      });
      sparkle(o, sr, r, 1.15, 5, 0.2);
    },
  ],
  tick: [0.14, 0.16, 0.01, 0.08, (o, sr) => tone(o, sr, 0, 0.12, glide(1180, 980, 0.03), 1, 0.003, 0.025)],
  // one stroke each of the hands-on jobs
  do_press: [
    0.36,
    0.24,
    0.03,
    0.08,
    (o, sr, r) => {
      tone(o, sr, 0, 0.2, glide(200, 105, 0.1), 1, 0.004, 0.06);
      noise(o, sr, 0.03, 0.28, 0.8, 900, 0.8, 'bp', bell, r);
    },
  ],
  do_weave: [
    0.36,
    0.17,
    0.03,
    0.12,
    (o, sr, r) => {
      noise(o, sr, 0, 0.2, 0.8, 2100, 1, 'bp', bell, r);
      N(o, sr, 0.08, 69, 0.45, 0.07);
    },
  ],
  do_towel: [0.4, 0.2, 0.05, 0.06, (o, sr, r) => noise(o, sr, 0, 0.36, 1, x => 700 + 800 * x, 0.7, 'lp', bell, r)],
  do_brush: [0.4, 0.17, 0.05, 0.06, (o, sr, r) => noise(o, sr, 0, 0.36, 1, x => 1500 + 900 * x, 0.9, 'bp', bell, r)],
  do_mop: [0.42, 0.18, 0.05, 0.08, (o, sr, r) => noise(o, sr, 0, 0.38, 1, x => 1300 - 700 * x, 0.7, 'lp', bell, r)],
  do_pet: [0.4, 0.11, 0.05, 0.08, (o, sr, r) => noise(o, sr, 0, 0.36, 1, x => 500 + 400 * x, 0.6, 'lp', bell, r)],
  do_wake: [0.4, 0.14, 0.003, 0.25, notes([72], 0, 0.1)],
  hop: [0.22, 0.18, 0.05, 0.08, (o, sr) => tone(o, sr, 0, 0.18, glide(260, 440, 0.1), 1, 0.012, 0.07)],
  ui_move: [0.12, 0.11, 0.02, 0, notes([77], 0, 0.025)],
  ui_ok: [0.45, 0.18, 0.003, 0.1, notes([72, 81], 0.07, 0.09)],
  ui_back: [0.45, 0.17, 0.003, 0.1, notes([77, 69], 0.07, 0.09)],
  sunset: [
    3.6,
    0.26,
    0,
    0.45,
    (o, sr) => [53, 60, 65, 69, 72, 76, 79].forEach((m, i) => N(o, sr, i * 0.18, m, 0.6, 0.7, 2.3)),
  ],
  best: [
    2.4,
    0.28,
    0,
    0.35,
    (o, sr, r) => {
      [65, 69, 72, 77].forEach((m, i) => N(o, sr, i * 0.12, m, 0.7, 0.2));
      [65, 72, 76, 81].forEach(m => N(o, sr, 0.55, m, 0.45, 0.5, 1.8));
      sparkle(o, sr, r, 0.65, 5, 0.25);
    },
  ],
  ribbit: [
    0.45,
    0.17,
    0.05,
    0.15,
    (o, sr) => {
      for (const t of [0.01, 0.17]) voiced(o, sr, t, 0.12, x => (190 + 90 * x) * (1 + 0.12 * Math.sin(x * 60)), 1, 620);
    },
  ],
  voice_bunny: [
    0.35,
    0.15,
    0.06,
    0.15,
    (o, sr) => {
      voiced(o, sr, 0.01, 0.09, x => 700 + 120 * x, 1, 1100);
      voiced(o, sr, 0.13, 0.13, x => 800 + 180 * x, 0.9, 1200);
    },
  ],
  voice_duck: [
    0.45,
    0.17,
    0.05,
    0.12,
    (o, sr) => {
      voiced(o, sr, 0.01, 0.14, x => 390 - 60 * x, 1, 1000);
      voiced(o, sr, 0.19, 0.18, x => 350 - 80 * x, 0.8, 900);
    },
  ],
  voice_sheep: [
    0.75,
    0.18,
    0.05,
    0.15,
    (o, sr) => voiced(o, sr, 0.01, 0.65, x => (330 - 30 * x) * (1 + 0.035 * Math.sin(x * 40)), 1, 800),
  ],
  voice_capybara: [
    0.65,
    0.2,
    0.06,
    0.12,
    (o, sr) => {
      voiced(o, sr, 0.01, 0.25, x => 150 + 30 * x, 1, 380);
      voiced(o, sr, 0.3, 0.28, x => 185 - 35 * x, 0.8, 420);
    },
  ],
  voice_panda: [0.5, 0.17, 0.05, 0.15, (o, sr) => voiced(o, sr, 0.01, 0.4, x => 520 + 170 * Math.sin(x * 3.3), 1, 900)],
};

/* ---------------- loops (seamless) ---------------- */
// name: [seconds, peak, generator]
function seamless(sr, sec, gen) {
  // render sec + overlap, crossfade tail into head
  const n = Math.floor(sec * sr),
    x = Math.floor(0.25 * sr),
    t = new Float32Array(n + x);
  gen(t, sr, rng(911));
  const o = t.slice(0, n);
  for (let i = 0; i < x; i++) {
    const a = ((i / x) * Math.PI) / 2;
    o[i] = t[i] * Math.sin(a) + t[n + i] * Math.cos(a);
  }
  return o;
}
const one = () => 1;
const LOOPS = {
  fire: [
    7,
    0.12,
    (o, sr, r) => {
      noise(o, sr, 0, o.length / sr, 0.32, x => 210 + 60 * Math.sin(x * 51), 0.7, 'lp', one, r);
      for (let i = 0; i < 46; i++) {
        const t = r() * (o.length / sr - 0.1),
          a = 0.25 + 0.75 * r() ** 2;
        noise(o, sr, t, 0.012 + 0.02 * r(), a, 900 + 2400 * r(), 1.2, 'bp', perc(0.08, 3), r);
        if (r() < 0.3) noise(o, sr, t + 0.03, 0.014, a * 0.6, 1500 + 1500 * r(), 1.2, 'bp', perc(0.08, 3), r);
      }
    },
  ],
  water: [
    6,
    0.11,
    (o, sr, r) => {
      noise(o, sr, 0, o.length / sr, 0.5, x => 650 + 200 * Math.sin(x * 37), 0.6, 'lp', one, r);
      for (let i = 0; i < 70; i++) plop(o, sr, r() * (o.length / sr - 0.2), 300 + r() * 600, 0.03 + r() * 0.09);
    },
  ],
  waves: [
    13,
    0.13,
    (o, sr, r) => {
      for (const [t, d, a] of [
        [0.2, 4, 0.6],
        [4.6, 3.6, 0.45],
        [8.7, 4, 0.55],
      ])
        noise(
          o,
          sr,
          t,
          d,
          a,
          x => 300 + 800 * Math.sin(x * 3.1),
          0.5,
          'lp',
          x => Math.sin(x * Math.PI) ** 2,
          r,
        );
    },
  ],
  birds: [
    11,
    0.09,
    (o, sr, r) => {
      for (const [t, m, k] of [
        [0.5, 91, 3],
        [3.4, 86, 2],
        [6.2, 93, 2],
        [8.4, 89, 3],
      ])
        for (let i = 0; i < k; i++) {
          const f = hz(m);
          tone(
            o,
            sr,
            t + i * 0.17,
            0.11,
            x => f * (1 + 0.12 * Math.sin(x * 26)) * (1 + 0.6 * x),
            0.7 + r() * 0.3,
            0.03,
            0.07,
          );
        }
    },
  ],
  crickets: [
    4,
    0.05,
    (o, sr, r) => {
      for (const [f, per, off, a] of [
        [2960, 1, 0.1, 1],
        [2640, 1.333, 0.55, 0.6],
      ])
        for (let t = off; t < o.length / sr - 0.2; t += per)
          for (let i = 0; i < 3; i++) tone(o, sr, t + i * 0.055, 0.04, f + r() * 20, a, 0.012, 0.05);
    },
  ],
};

/* ---------------- engine ---------------- */
const MUSIC = 1.35; // lands the soundtrack near -21 dBFS RMS
const SFXG = 1.3;
export function createAudio(context) {
  let ctx = null,
    G = null,
    offline = false;
  let musicOn = true,
    sfxOn = true,
    scene = 'title',
    t01 = 0,
    intensity = 0,
    ducked = false,
    level = SFXG; // of the effects
  let bus = null,
    step = 0,
    secIx = 0,
    nextT = 0,
    sec = null,
    voices = 0,
    sfxVoices = 0,
    live = 0,
    pace = 0,
    finale = false,
    trouble = 0,
    wob = 0,
    worst = 0,
    wow = 0,
    lift = 0;
  const cache = new Map(),
    loops = new Map(),
    last = new Map(),
    rand = rng(1234);

  const toBuffer = d => {
    const b = ctx.createBuffer(1, d.length, ctx.sampleRate);
    b.getChannelData(0).set(d);
    return b;
  };
  const memo = (key, make) => {
    let v = cache.get(key);
    if (!v) cache.set(key, (v = make()));
    return v;
  };
  const inst = (kind, m) =>
    memo(kind + m, () => {
      const r = renderInst(kind, m, ctx.sampleRate);
      return { buf: toBuffer(r.data), rate: r.rate };
    });
  // every note the score can ask for, so none has to be made in the middle of a day
  const notes = () => {
    const has = new Set(),
      add = (k, m) => m >= 24 && m <= 100 && has.add(k + ' ' + m),
      lead = new Set();
    for (const q of Object.values(SCORE)) {
      for (const c of q.chords) {
        for (const m of [c.r, c.r + 7, c.r - 5, c.r + 12]) add('bass', m);
        for (const m of c.v) {
          add('piano', m);
          add('koto', m);
          for (const k of ['box', 'koto', 'marimba', 'kalimba']) add(k, m + 12);
        }
      }
      for (const b of q.bars) for (const n of b) lead.add(n.m);
    }
    for (const m of lead) {
      for (const k of ['koto', 'piano', 'box', 'kalimba']) add(k, m);
      add('marimba', m + (m > 74 ? 0 : 12));
      add('box', m + 12);
    }
    return [...has].map(q => {
      const [k, m] = q.split(' ');
      return [k, +m];
    });
  };
  const loopBuf = name =>
    memo('L' + name, () => {
      const [s, pk, gen] = LOOPS[name];
      return toBuffer(finish(seamless(ctx.sampleRate, s, gen), ctx.sampleRate, pk, true));
    });
  const sfxBuf = (name, v) =>
    memo('S' + name + v, () => {
      const [s, pk, , , fn] = SFX[name];
      const o = new Float32Array(Math.floor(s * ctx.sampleRate));
      fn(o, ctx.sampleRate, rng(77 + v * 13));
      return toBuffer(finish(o, ctx.sampleRate, pk));
    });

  const gain = (v, to) => {
    const g = ctx.createGain();
    g.gain.value = v;
    if (to) g.connect(to);
    return g;
  };
  const filter = (type, f, to, q = 0.5) => {
    const n = ctx.createBiquadFilter();
    n.type = type;
    n.frequency.value = f;
    n.Q.value = q;
    n.connect(to);
    return n;
  };
  const ramp = (param, v, tc = 0.1) => {
    param.cancelScheduledValues(ctx.currentTime);
    param.setTargetAtTime(v, ctx.currentTime, tc);
  };
  const panNode = (p, to) => {
    if (!ctx.createStereoPanner) return to;
    const n = ctx.createStereoPanner();
    n.pan.value = clamp(p, -1, 1) * 0.7;
    n.connect(to);
    return n;
  };

  function build() {
    const out = gain(1, ctx.destination);
    const clip = ctx.createWaveShaper(),
      curve = new Float32Array(2049);
    for (let i = 0; i < 2049; i++) {
      const x = i / 1024 - 1,
        a = Math.abs(x);
      curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.22 * Math.tanh((a - 0.7) / 0.22));
    }
    clip.curve = curve;
    clip.connect(out);
    const trim = gain(0.72, clip),
      comp = ctx.createDynamicsCompressor(); // trim undoes the compressor's built-in make-up gain
    comp.threshold.value = -12;
    comp.knee.value = 8;
    comp.ratio.value = 4;
    comp.attack.value = 0.012;
    comp.release.value = 0.3;
    comp.connect(trim);
    const master = filter('highpass', 30, filter('lowpass', 10000, comp));
    const conv = ctx.createConvolver(),
      sr = ctx.sampleRate,
      ir = ctx.createBuffer(2, Math.floor(sr * 2.2), sr);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c),
        r = rng(5 + c);
      let l = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / sr;
        l += (r() * 2 - 1 - l) * (0.45 - (0.3 * t) / 2.2);
        d[i] = t < 0.015 ? 0 : l * Math.exp(-t * 3) * Math.min(1, (t - 0.015) / 0.02) * Math.min(1, (2.2 - t) / 0.2);
      }
    }
    conv.buffer = ir;
    const wet = gain(0.55, master);
    conv.connect(wet);
    const duckG = gain(ducked ? 0.4 : 1, master),
      musicVol = gain(musicOn ? MUSIC : 0, duckG),
      musicLP = filter('lowpass', 6500, musicVol);
    const musicRev = gain(0.3, conv),
      musicSend = gain(musicOn ? MUSIC : 0, musicRev);
    const sfxVol = gain(sfxOn ? level : 0, master),
      sfxRev = gain(sfxOn ? level : 0, conv);
    const shaker = new Float32Array(Math.floor(sr * 0.12));
    noise(shaker, sr, 0, 0.12, 1, 4800, 0.9, 'bp', perc(0.22, 2.5), rng(3));
    const rim = new Float32Array(Math.floor(sr * 0.09));
    tone(rim, sr, 0, 0.09, 820, 0.7, 0.002, 0.015);
    noise(rim, sr, 0, 0.03, 0.8, 1800, 1, 'bp', perc(0.1, 3), rng(4));
    const thump = new Float32Array(Math.floor(sr * 0.3));
    tone(thump, sr, 0, 0.3, glide(105, 58, 0.08), 1, 0.01, 0.09);
    const clap = new Float32Array(Math.floor(sr * 0.16));
    for (const [t, a] of [
      [0, 0.5],
      [0.011, 0.6],
      [0.023, 1],
    ])
      noise(clap, sr, t, 0.12, a, 1350, 1.1, 'bp', perc(0.06, 4), rng(6 + t * 1000));
    const taiko = new Float32Array(Math.floor(sr * 0.42));
    tone(taiko, sr, 0, 0.42, glide(150, 72, 0.06), 1, 0.004, 0.11);
    noise(taiko, sr, 0, 0.05, 0.25, 500, 0.8, 'lp', perc(0.1, 3), rng(8));
    const pad = ctx.createPeriodicWave(new Float32Array(6), Float32Array.from([0, 1, 0.28, 0.14, 0.05, 0.025]));
    G = {
      master,
      conv,
      duckG,
      musicVol,
      musicLP,
      musicRev,
      musicSend,
      sfxVol,
      sfxRev,
      pad,
      shaker: toBuffer(finish(shaker, sr, 0.8)),
      rim: toBuffer(finish(rim, sr, 0.8)),
      thump: toBuffer(finish(thump, sr, 0.8)),
      clap: toBuffer(finish(clap, sr, 0.8)),
      taiko: toBuffer(finish(taiko, sr, 0.8)),
      cricket: gain(0, musicLP),
    };
    const cr = ctx.createBufferSource();
    cr.buffer = loopBuf('crickets');
    cr.loop = true;
    cr.connect(G.cricket);
    cr.start();
  }

  /* ----- music ----- */
  // one bus per scene so that scene changes crossfade
  function newBus(fadeIn) {
    const old = bus;
    bus = { dry: gain(0, G.musicLP), wet: gain(0, G.musicSend) };
    for (const n of [bus.dry, bus.wet]) {
      n.gain.setValueAtTime(0, ctx.currentTime);
      n.gain.linearRampToValueAtTime(1, ctx.currentTime + fadeIn);
    }
    if (old) {
      for (const n of [old.dry, old.wet]) ramp(n.gain, 0, 0.28);
      if (!offline)
        setTimeout(() => {
          old.dry.disconnect();
          old.wet.disconnect();
        }, 4500);
    }
    step = 0;
    secIx = 0;
    sec = null;
    live = pace = lift = wob = worst = wow = 0;
    nextT = ctx.currentTime + 0.12;
  }
  function track(src, ...nodes) {
    voices++;
    src.onended = () => {
      voices--;
      src.disconnect();
      for (const n of nodes) n.disconnect();
    };
  }
  function hit(buf, when, vel, pan, rate = 1, send = 0.5, dur = 0) {
    if (voices > 70) return;
    const s = ctx.createBufferSource(),
      g = gain(vel),
      p = panNode(pan, bus.dry),
      w = gain(send, bus.wet);
    s.buffer = buf;
    s.playbackRate.value = rate;
    s.connect(g);
    g.connect(p);
    g.connect(w);
    if (dur) {
      g.gain.setValueAtTime(vel, when + dur);
      g.gain.linearRampToValueAtTime(0, when + dur + 0.12);
    }
    s.start(when);
    if (dur) s.stop(when + dur + 0.13);
    track(s, g, w, ...(p === bus.dry ? [] : [p]));
  }
  const play1 = (kind, m, when, vel, pan = 0, send = 0.5, dur = 0, bend = 0) => {
    const i = inst(kind, m);
    hit(i.buf, when, vel, pan, i.rate * 2 ** ((lift + (kind === 'bass' ? 0 : wow) + bend) / 12), send, dur);
  };
  function padChord(v, when, dur, vel) {
    const lp = filter('lowpass', 1300, bus.dry),
      g = gain(0, lp),
      w = gain(0.6, bus.wet);
    g.connect(w);
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(vel, when + 0.9);
    g.gain.setValueAtTime(vel, when + dur - 0.2);
    g.gain.linearRampToValueAtTime(0, when + dur + 0.9);
    let left = v.length * 2;
    for (const m of v)
      for (const det of [-6, 6]) {
        const o = ctx.createOscillator();
        o.setPeriodicWave(G.pad);
        o.frequency.value = hz(m + lift);
        o.detune.value = det + (rand() - 0.5) * 2;
        o.connect(g);
        o.start(when);
        o.stop(when + dur + 1);
        voices++;
        o.onended = () => {
          voices--;
          o.disconnect();
          if (!--left) {
            g.disconnect();
            w.disconnect();
            lp.disconnect();
          }
        };
      }
  }

  // time of day: 0 morning, 1 noon, 2 golden, 3 dusk
  const phase = () => (scene !== 'play' ? -1 : t01 < 0.22 ? 0 : t01 < 0.55 ? 1 : t01 < 0.8 ? 2 : 3);
  const bpm = () => (scene === 'title' ? 84 : scene === 'results' ? 92 : [86, 90, 87, 84][phase()]);

  // How lively the music is follows how busy the garden is. Layers join on the bar line; the tempo leans in over a few seconds.
  //   up to .2 calm: the tune as written   .2 pulse: soft drum, shaker, walking bass   .45 bounce: hand claps, marimba pattern   .7 festival: taiko, octave tune, runs
  const layer = (from, to) => clamp((live - from) / (to - from), 0, 1);
  const tempo = () => bpm() * (scene === 'play' ? 1 + 0.34 * pace + (lift ? 0.1 : 0) : 1); // the last minute: a step up in key, a quicker step and a ticking wood block

  function newSection() {
    const form = FORMS[scene],
      key = form[secIx % form.length],
      r = rng(4242 + secIx * 97 + scene.length);
    const p = phase();
    const lead =
      scene === 'title'
        ? ['kalimba', 'piano', 'box', 'marimba'][secIx % 4]
        : scene === 'results'
          ? ['marimba', 'piano'][secIx % 2]
          : [
              ['kalimba', 'piano'],
              ['marimba', 'kalimba'],
              ['piano', 'koto'],
              ['box', 'kalimba'],
            ][p][secIx % 2];
    // now and then the tune rests and the accompaniment breathes
    const rest = scene === 'play' && secIx % 7 === 4 && live < 0.4;
    sec = {
      key,
      data: SCORE[key],
      lead,
      rest,
      r,
      repeat: secIx >= form.length,
      arp: r() < 0.5 ? [0, 1, 2, 3, 2, 1, 2, 3] : [0, 2, 1, 3, 2, 3, 1, 2],
    };
    secIx++;
  }

  function playStep(when, spb) {
    // one 8th note
    if (!sec) newSection();
    const bar = step >> 3,
      s = step & 7,
      beat = s / 2,
      ch = sec.data.chords[bar],
      p = phase(),
      r = sec.r;
    const morning = p === 0,
      dusk = p === 3,
      full = p === 1 || p === 2 || scene === 'results';
    const target = scene === 'play' ? intensity : 0;
    pace += (target - pace) * 0.07;
    if (s === 0) {
      const L2 = finale && scene === 'play' ? 2 : 0;
      if (L2 && !lift) live = Math.max(live, 0.5);
      lift = L2;
      live += clamp(target - live, -0.22, 0.3);
      bright();
    } // eases in and out, never jumps
    const pulse = layer(0.16, 0.4),
      bounce = layer(0.4, 0.62),
      fest = layer(0.66, 0.88);
    wob += ((scene === 'play' ? trouble : 0) - wob) * 0.09;
    const off = clamp((wob - 0.1) / 0.5, 0, 1);
    worst = Math.max(worst, off);
    // slipping: the tune warbles like a tired record and limps behind the beat, a tuba blunders about underneath
    wow = off * 0.55 * Math.sin(step * 1.1);
    if (off) {
      const oom = s === 0 || s === 4,
        slide = s === 6 ? 2 : s === 7 ? 1 : 0;
      if (oom || slide)
        play1(
          'bass',
          ch.r < 40 ? ch.r + 12 : ch.r,
          when,
          (oom ? 0.13 : 0.1) * off,
          -0.1,
          0.05,
          spb * 0.32,
          slide || (s ? -5 : 0),
        );
      if (s === 1 || s === 5) {
        const m = ch.v[(bar + s) % ch.v.length] + 12;
        play1('marimba', m, when, 0.09 * off, 0.4, 0.3, 0, -1);
        play1('marimba', m, when + spb * 0.14, 0.11 * off, 0.4, 0.3);
      }
      if (off > 0.5 && (s === 3 || s === 7)) hit(G.rim, when + spb * 0.17, 0.07 * off, -0.4, 0.8, 0.4);
      if (s % 2) when += spb * 0.13 * off;
    }
    if (s === 0 && off < 0.12 && worst > 0.4) {
      // phew: caught up again
      worst = 0;
      [0, 1, 2, 3].forEach(i => play1('box', ch.v[i % ch.v.length] + 12, when + i * spb * 0.25, 0.09, 0.3, 0.9));
    }
    const hum = () => when + (rand() - 0.5) * 0.008;
    if (s === 0) padChord(ch.v, when, spb * 4, (dusk ? 0.022 : p === 2 ? 0.021 : 0.017) * (1 - 0.4 * bounce));
    // bass
    const root = ch.r < 40 ? ch.r + 12 : ch.r,
      fifth = root - 5 >= 38 ? root - 5 : root + 7;
    if (s === 0) play1('bass', root, when, 0.17, 0, 0.05, spb * (full ? 1.4 : 3));
    if (full && s === 3) play1('bass', root, when, 0.09, 0, 0.05, spb * 0.4);
    if ((full && s === 4) || (scene === 'title' && s === 4)) play1('bass', fifth, when, 0.13, 0, 0.05, spb * 1.5);
    if (pulse && !(full && (s === 0 || s === 3 || s === 4))) {
      if (s === 4) play1('bass', fifth, when, 0.11 * pulse, 0, 0.05, spb * 0.8);
      if (s === 2 || s === 6)
        play1('bass', s === 2 ? root + 12 : fifth, when, 0.085 * Math.max(pulse * 0.7, bounce), 0, 0.05, spb * 0.5);
    }
    // accompaniment
    if (morning || dusk || scene === 'title') {
      if (s % 2 === 0 || (sec.rest && s % 2)) {
        const i = sec.arp[s] % ch.v.length;
        play1(
          dusk ? 'box' : 'piano',
          ch.v[i] + (dusk ? 12 : 0),
          hum(),
          dusk ? 0.032 : 0.055 + r() * 0.015,
          i * 0.2 - 0.3,
          0.8,
        );
      }
    } else {
      if (s === 0 || s === 3 || s === 6)
        ch.v
          .slice(0, 3)
          .forEach((m, i) =>
            play1(
              p === 2 ? 'piano' : 'koto',
              m,
              hum() + i * 0.014,
              s === 0 ? 0.05 : 0.038,
              -0.3 + i * 0.1,
              0.4,
              spb * 0.9,
            ),
          );
      if ((p === 2 || sec.rest) && s % 2 === 1) play1('koto', ch.v[sec.arp[s] % 4] + 12, hum(), 0.04, 0.35, 0.8);
    }
    // melody (rests on alternate sections in the airy morning)
    if (!sec.rest && !(morning && secIx % 2 === 1 && live < 0.3)) {
      for (const n of sec.data.bars[bar]) {
        if (n.b !== beat) continue;
        const v = sec.lead === 'box' ? 0.11 : sec.lead === 'koto' ? 0.16 : 0.175;
        // seeded variation on repeats: occasionally soften away a pickup note, or add a light chord-tone grace
        if (sec.repeat && n.d === 0.5 && s % 2 && r() < 0.25) continue;
        const t = hum();
        play1(sec.lead, n.m, t, v * (s === 0 ? 1 : 0.85 + r() * 0.15), 0.12, sec.lead === 'box' ? 0.9 : 0.55);
        if (fest && n.m <= 84) play1('marimba', n.m + (n.m > 74 ? 0 : 12), t, 0.075 * fest, -0.15, 0.4);
        if (sec.repeat && n.d >= 1 && r() < 0.22) {
          let g = n.m - 1;
          while (!ch.ok.includes(g % 12)) g--;
          play1(sec.lead, g, t - spb * 0.16, v * 0.35, 0.12);
        }
        if (n.d >= 1.5 && n.m <= 81 && (scene === 'results' || (p === 1 && sec.repeat) || (p === 2 && r() < 0.3)))
          play1('box', n.m + 12, t + spb * 0.5, 0.022, -0.4, 0.9);
      }
    }
    // a little echo of the harmony at phrase ends
    if (bar % 4 === 3 && s >= 5 && r() < (dusk || scene === 'title' ? 0.7 : 0.4))
      play1(dusk ? 'box' : 'kalimba', ch.v[s - 4] + 12, hum(), 0.035, 0.45, 0.9);
    // percussion
    const drums = dusk || scene === 'title' ? 0 : scene === 'results' ? 0.8 : morning ? 0 : p === 2 ? 0.6 : 1;
    if (drums)
      hit(
        G.shaker,
        hum(),
        drums * (s % 2 ? 0.028 : 0.016) * (1 + intensity * 0.4),
        0.3,
        1 + (rand() - 0.5) * 0.08,
        0.2,
      );
    if (drums && (s === 3 || s === 6)) hit(G.rim, hum(), 0.022 * drums, -0.25, 1, 0.5);
    if (pulse) {
      if (s === 0 || s === 4) hit(G.thump, when, 0.13 * pulse, 0, 1, 0.05);
      hit(G.shaker, when + spb * 0.25, 0.02 * pulse, 0.4, 1.15, 0.2);
      if (!drums) hit(G.shaker, hum(), (s % 2 ? 0.026 : 0.016) * pulse, 0.3, 1, 0.2);
    }
    if (lift) {
      hit(G.rim, when, s % 2 ? 0.035 : 0.06, 0.35, s % 2 ? 1.9 : 1.55, 0.3);
      if (s === 0 && bar % 2 === 0) play1('box', ch.v[ch.v.length - 1] + 12, when, 0.09, 0.1, 0.9);
    }
    if (bounce) {
      if (s === 2 || s === 6) hit(G.clap, hum(), 0.06 * bounce, -0.12, 1, 0.45);
      play1(
        'marimba',
        ch.v[[0, 2, 1, 3, 2, 1, 3, 2][s] % ch.v.length] + 12,
        hum(),
        (s % 2 ? 0.06 : 0.042) * bounce,
        -0.45,
        0.3,
      );
    }
    if (fest) {
      const last4 = bar % 4 === 3;
      if (s === 0 || s === 3 || s === 6 || (last4 && s === 7))
        hit(G.taiko, when, (s ? 0.1 : 0.14) * fest, 0.15, s === 6 ? 1.12 : 1, 0.25);
      if (last4 && s === 7) hit(G.taiko, when + spb * 0.25, 0.1 * fest, 0.15, 1.18, 0.25);
      if (s === 1 || s === 4 || s === 7) hit(G.rim, hum(), 0.04 * fest, -0.3, 1.5, 0.4);
      if (s % 2 === 0) play1('koto', ch.v[(s >> 1) % ch.v.length] + 12, when + spb * 0.25, 0.045 * fest, 0.4, 0.35); // little runs between the beats
    }
    step = (step + 1) % 64;
    if (step === 0) sec = null;
  }

  function schedule(until) {
    if (!ctx) return;
    if (nextT < ctx.currentTime - 0.05) nextT = ctx.currentTime + 0.05; // tab was throttled: skip, don't pile up
    while (nextT < until) {
      const spb = 60 / tempo();
      if (musicOn) playStep(nextT, spb);
      nextT += spb / 2;
    }
  }
  function bright() {
    const p = phase();
    ramp(G.musicLP.frequency, p < 0 ? 6500 : [6000, 7500, 5500, 4500][p] + 3000 * live, 1.5);
  }
  function mood() {
    if (!G) return;
    const p = phase();
    bright();
    ramp(G.musicRev.gain, p === 3 ? 0.5 : p === 0 ? 0.4 : 0.3, 1.5);
    ramp(G.cricket.gain, p === 3 && !loops.has('crickets') ? 0.35 : 0, 2);
  }

  /* ----- public ----- */
  const api = {
    resume() {
      try {
        if (!ctx) {
          const AC = typeof globalThis !== 'undefined' && (globalThis.AudioContext || globalThis.webkitAudioContext);
          if (!context && !AC) return;
          ctx = context || new AC({ latencyHint: 'interactive' });
          offline = typeof ctx.startRendering === 'function';
          build();
          newBus(offline ? 0.05 : 1.5);
          mood();
          if (!offline)
            setInterval(() => {
              try {
                if (ctx.state === 'running')
                  schedule(ctx.currentTime + (globalThis.document && document.hidden ? 1.4 : 0.3));
              } catch (e) {
                console.warn('audio', e);
              }
            }, 40);
        }
        if (!offline && ctx.state !== 'running' && ctx.state !== 'closed') {
          const pr = ctx.resume();
          if (pr) pr.catch(() => {});
        }
      } catch (e) {
        console.warn('audio unavailable', e);
      }
    },
    setMusic(on) {
      musicOn = !!on;
      if (G) {
        ramp(G.musicVol.gain, on ? MUSIC : 0, 0.25);
        ramp(G.musicSend.gain, on ? MUSIC : 0, 0.25);
      }
    },
    setSfx(on) {
      sfxOn = !!on;
      if (!G) return;
      ramp(G.sfxVol.gain, on ? level : 0, 0.05);
      ramp(G.sfxRev.gain, on ? level : 0, 0.05);
    },
    /** Effects from the next room: nobody is playing, the title screen only shows how it goes. */
    setSoft(on) {
      const to = on ? SFXG * 0.35 : SFXG;
      if (to === level) return;
      level = to;
      api.setSfx(sfxOn);
    },
    setScene(s) {
      if (!FORMS[s] || s === scene) return;
      scene = s;
      if (G) {
        newBus(1.2);
        mood();
      }
    },
    setTime(t) {
      const before = phase();
      t01 = clamp(+t || 0, 0, 1);
      if (G && phase() !== before) mood();
    },
    setFinale(v) {
      finale = !!v;
    },
    setTrouble(v) {
      trouble = clamp(+v || 0, 0, 1);
    },
    setIntensity(v) {
      intensity = clamp(+v || 0, 0, 1);
    },
    duck(on) {
      if (!!on === ducked) return;
      ducked = !!on;
      if (G) ramp(G.duckG.gain, ducked ? 0.4 : 1, 0.2);
    },
    play(name, opts = {}) {
      if (!G || !sfxOn || !SFX[name] || (!offline && ctx.state !== 'running')) return;
      try {
        const now = ctx.currentTime + (opts.at || 0) + 0.005;
        if (sfxVoices > 20 || Math.abs(now - (last.get(name) ?? -1)) < 0.045) return;
        last.set(name, now);
        const [, , jit, send] = SFX[name],
          variant = jit >= 0.04 ? (rand() * 3) | 0 : 0;
        const s = ctx.createBufferSource(),
          g = gain(clamp(opts.gain ?? 1, 0, 1.5)),
          p = panNode(opts.pan || 0, G.sfxVol),
          w = gain(send, G.sfxRev);
        s.buffer = sfxBuf(name, variant);
        s.playbackRate.value = clamp((opts.pitch || 1) * (1 + (rand() - 0.5) * 2 * jit), 0.5, 2);
        s.connect(g);
        g.connect(p);
        g.connect(w);
        sfxVoices++;
        s.onended = () => {
          sfxVoices--;
          s.disconnect();
          g.disconnect();
          w.disconnect();
          if (p !== G.sfxVol) p.disconnect();
        };
        s.start(now);
      } catch (e) {
        console.warn('audio', name, e);
      }
    },
    loop(name, on, opts) {
      if (!G || !LOOPS[name]) return;
      const l = loops.get(name),
        pan = (opts && opts.pan) || 0;
      if (on) {
        if (l) {
          if (l.p.pan && Math.abs(l.pan - pan) > 0.05) {
            l.pan = pan;
            ramp(l.p.pan, clamp(pan, -1, 1) * 0.7, 0.1);
          }
          return;
        }
        const s = ctx.createBufferSource(),
          g = gain(0),
          p = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1),
          w = gain(0.15, G.sfxRev);
        if (p.pan) p.pan.value = clamp(pan, -1, 1) * 0.7;
        s.buffer = loopBuf(name);
        s.loop = true;
        s.connect(g);
        g.connect(p);
        p.connect(G.sfxVol);
        g.connect(w);
        const t = ctx.currentTime + (opts?.at || 0);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(
          1,
          t + (name === 'birds' || name === 'crickets' || name === 'water' || name === 'fire' ? 1.2 : 0.12),
        );
        s.start(t);
        loops.set(name, { s, g, p, w, pan });
        if (name === 'crickets') mood();
      } else if (l) {
        loops.delete(name);
        const tc = name === 'birds' || name === 'crickets' || name === 'water' ? 0.4 : 0.05;
        ramp(l.g.gain, 0, tc);
        l.s.onended = () => {
          l.s.disconnect();
          l.g.disconnect();
          l.p.disconnect();
          l.w.disconnect();
        };
        l.s.stop(ctx.currentTime + tc * 8);
        if (name === 'crickets') mood();
      }
    },
    get music() {
      return { live: +live.toFixed(2), bpm: +(G ? tempo() : 0).toFixed(1), lift, wob: +wob.toFixed(2) };
    },
    get state() {
      return ctx ? ctx.state : 'none';
    },
    // synthesize sound buffers ahead of time, a slice per call, so the first use never hitches
    prewarm(ms = 4) {
      if (!G) return false;
      api._q ||= [
        ...Object.keys(SFX).flatMap(n => (SFX[n][2] >= 0.04 ? [0, 1, 2] : [0]).map(v => () => sfxBuf(n, v))),
        ...Object.keys(LOOPS).map(n => () => loopBuf(n)),
        ...notes().map(
          ([k, m]) =>
            () =>
              inst(k, m),
        ),
      ];
      const t = performance.now();
      while (api._q.length && performance.now() - t < ms) api._q.shift()();
      return api._q.length > 0;
    },
    _schedule: schedule, // offline rendering (tools/render-audio.mjs)
  };
  return api;
}
export const SFX_NAMES = Object.keys(SFX);
export const LOOP_NAMES = Object.keys(LOOPS);
