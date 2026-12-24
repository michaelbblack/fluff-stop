// node tools/render-audio.mjs [--sec=60] [--wav=outdir]  -> checks the score, renders music/SFX/loops offline, prints metrics; exit 1 on failure
import { build } from 'esbuild';
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { SCORE, SFX_NAMES, LOOP_NAMES } from '../src/audio.js';
const require = createRequire('/');
const { chromium } = require('playwright');
const arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.split('=')[1];
const SEC = +(arg('sec') || 60),
  wavDir = arg('wav'),
  fails = [];
const src = fileURLToPath(new URL('../src/audio.js', import.meta.url));

// --- music theory check ---
let notes = 0;
for (const [k, s] of Object.entries(SCORE)) {
  const flat = s.bars.flatMap((b, i) => b.map(n => ({ ...n, bar: i })));
  s.bars.forEach((b, i) => {
    if (b.len !== 4) fails.push(`${k} bar ${i + 1}: ${b.len} beats`);
  });
  flat.forEach((n, j) => {
    notes++;
    const c = s.chords[n.bar],
      pc = n.m % 12;
    if (c.ok.includes(pc)) return;
    const next = flat[j + 1];
    if (!(n.d <= 0.5 && n.b % 1 !== 0 && c.pass.includes(pc) && next && Math.abs(next.m - n.m) <= 2))
      fails.push(`${k} bar ${n.bar + 1} beat ${n.b}: note ${n.m} clashes with ${c.name}`);
  });
  s.chords.forEach(c =>
    c.v.forEach(m => {
      if (!c.ok.includes(m % 12)) fails.push(`voicing ${c.name}: ${m}`);
    }),
  );
}
console.log(`score: ${notes} melody notes checked`);

const r = await build({ entryPoints: [src], bundle: true, write: false, format: 'iife', globalName: 'A' });
const b = await chromium.launch();
const page = await b.newPage();
page.on('pageerror', e => fails.push('page: ' + e.message));
page.on('console', m => {
  if (/audio/.test(m.text())) fails.push(m.text());
});
await page.setContent('<body>');
await page.addScriptTag({ content: r.outputFiles[0].text });
await page.evaluate(() => {
  const SR = 44100;
  window.render = async (job, sec, wantPcm) => {
    const ctx = new OfflineAudioContext(2, Math.ceil(sec * SR), SR),
      a = A.createAudio(ctx);
    a.play('do_towel');
    a.play('pet'); // before resume: must be no-ops
    if (job.scene) a.setScene(job.scene);
    a.setTime(job.t || 0);
    a.setIntensity(job.i || 0);
    a.setTrouble(job.w || 0);
    a.setMusic(!!job.scene);
    a.resume();
    a.resume();
    if (job.sfx) job.sfx.forEach(([n, at]) => a.play(n, { at }));
    if (job.loop) a.loop(job.loop, true, { pan: 0 });
    if (job.scene) {
      a._schedule(1.5);
      for (let t = 1; t < sec; t++)
        ctx.suspend(t).then(() => {
          if (job.day) {
            a.setTime(t / sec);
            a.setIntensity((t / sec) * 1.1);
          }
          if (job.recover) a.setTrouble(t > 6 && t < 18 ? 0.8 : 0);
          if (job.stress) {
            job.stress.forEach(n => a.play(n));
            A.LOOP_NAMES.forEach(n => a.loop(n, true));
            if (t % 9 === 0) a.setScene(t % 18 ? 'results' : 'play');
            a.setTime(t / sec);
          }
          a._schedule(t + 1.5);
          ctx.resume();
        });
    }
    const buf = await ctx.startRendering(),
      L = buf.getChannelData(0),
      R = buf.getChannelData(1);
    let peak = 0,
      sq = 0,
      sum = 0,
      nan = 0,
      jump = 0,
      end = 0;
    for (const d of [L, R])
      for (let i = 0; i < d.length; i++) {
        const x = d[i];
        if (!Number.isFinite(x)) {
          nan++;
          continue;
        }
        peak = Math.max(peak, Math.abs(x));
        sq += x * x;
        sum += x;
        if (i) jump = Math.max(jump, Math.abs(x - d[i - 1]));
        if (i > d.length - 200) end = Math.max(end, Math.abs(x));
      }
    // spectral centroid + loudest 100 ms RMS
    const N = 4096,
      fft = (re, im) => {
        for (let i = 1, j = 0; i < N; i++) {
          let bit = N >> 1;
          for (; j & bit; bit >>= 1) j ^= bit;
          j ^= bit;
          if (i < j) [re[i], re[j]] = [re[j], re[i]];
        }
        for (let len = 2; len <= N; len <<= 1) {
          const ang = (-2 * Math.PI) / len;
          for (let i = 0; i < N; i += len)
            for (let k = 0; k < len / 2; k++) {
              const c = Math.cos(ang * k),
                s = Math.sin(ang * k),
                p = i + k,
                q = p + len / 2,
                vr = re[q] * c - im[q] * s,
                vi = re[q] * s + im[q] * c;
              re[q] = re[p] - vr;
              im[q] = im[p] - vi;
              re[p] += vr;
              im[p] += vi;
            }
        }
      };
    let num = 0,
      den = 0;
    for (let o = 0; o + N <= L.length; o += Math.max(N, Math.floor(L.length / 60))) {
      const re = new Float64Array(N),
        im = new Float64Array(N);
      for (let i = 0; i < N; i++) re[i] = L[o + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
      fft(re, im);
      for (let k = 1; k < N / 2; k++) {
        const pw = re[k] * re[k] + im[k] * im[k];
        num += (pw * k * SR) / N;
        den += pw;
      }
    }
    let loud = 0;
    for (let o = 0; o < L.length; o += 2205) {
      let s = 0,
        n = Math.min(4410, L.length - o);
      for (let i = 0; i < n; i++) s += L[o + i] ** 2;
      loud = Math.max(loud, s / 4410);
    }
    const db = v => +(20 * Math.log10(v + 1e-12)).toFixed(1);
    const res = {
      peak: db(peak),
      rms: db(Math.sqrt(sq / (2 * L.length))),
      loud: db(Math.sqrt(loud)),
      dc: Math.abs(sum / (2 * L.length)),
      nan,
      jump: +jump.toFixed(3),
      end,
      centroid: Math.round(num / (den || 1)),
    };
    if (wantPcm) {
      const pcm = new Int16Array(L.length * 2);
      for (let i = 0; i < L.length; i++) {
        pcm[2 * i] = L[i] * 32767;
        pcm[2 * i + 1] = R[i] * 32767;
      }
      let s = '';
      const u = new Uint8Array(pcm.buffer);
      for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
      res.pcm = btoa(s);
    }
    return res;
  };
});
const wav = (name, b64) => {
  const d = Buffer.from(b64, 'base64'),
    h = Buffer.alloc(44);
  h.write('RIFF');
  h.writeUInt32LE(36 + d.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(2, 22);
  h.writeUInt32LE(44100, 24);
  h.writeUInt32LE(176400, 28);
  h.writeUInt16LE(4, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(d.length, 40);
  fs.mkdirSync(wavDir, { recursive: true });
  fs.writeFileSync(path.join(wavDir, name + '.wav'), Buffer.concat([h, d]));
};
const groups = {};
async function run(group, name, job, sec) {
  const m = await page.evaluate(([j, s, w]) => render(j, s, w), [job, sec, !!wavDir]);
  if (m.pcm) {
    wav(name, m.pcm);
    delete m.pcm;
  }
  (groups[group] ||= []).push({ name, ...m });
  if (m.nan) fails.push(name + ' NaN');
  if (m.peak > -0.5) fails.push(`${name} peak ${m.peak}`);
  if (m.rms < -60) fails.push(name + ' silent');
  if (m.dc > 0.002) fails.push(`${name} dc ${m.dc}`);
  if (m.jump > 0.25) fails.push(`${name} click ${m.jump}`);
  if (m.centroid < 80 || m.centroid > 4000) fails.push(`${name} centroid ${m.centroid}`);
  if (group === 'sfx' && m.end > 0.002) fails.push(name + ' tail cut');
}
const only = arg('only'); // music | sfx | loop | stress, so parts can run side by side
if (!only || only === 'music')
  for (const [n, job] of [
    ['morning', { scene: 'play', t: 0.1 }],
    ['noon', { scene: 'play', t: 0.4 }],
    ['noon_int', { scene: 'play', t: 0.4, i: 1 }],
    ['noon_half', { scene: 'play', t: 0.4, i: 0.5 }],
    ['dusk_busy', { scene: 'play', t: 0.92, i: 0.95 }],
    ['slipping', { scene: 'play', t: 0.5, i: 0.8, w: 1 }],
    ['half_slipping', { scene: 'play', t: 0.5, i: 0.8, w: 0.35 }],
    ['steady', { scene: 'play', t: 0.5, i: 0.8 }],
    ['caught_up', { scene: 'play', t: 0.5, i: 0.6, recover: 1 }],
    ['whole_day', { scene: 'play', t: 0, day: 1 }],
    ['golden', { scene: 'play', t: 0.68 }],
    ['dusk', { scene: 'play', t: 0.92 }],
    ['title', { scene: 'title' }],
    ['results', { scene: 'results' }],
  ])
    await run('music', n, job, SEC);
if (!only || only === 'sfx') for (const n of SFX_NAMES) await run('sfx', n, { sfx: [[n, 0.05]] }, 4.5);
if (!only || only === 'loop') for (const n of LOOP_NAMES) await run('loop', n, { loop: n }, 14);
if (!only || only === 'stress') await run('stress', 'stress', { scene: 'play', stress: SFX_NAMES, i: 1 }, 40);
for (const [g, list] of Object.entries(groups)) {
  console.log(g);
  for (const m of list)
    console.log(
      `  ${m.name.padEnd(15)} peak ${m.peak} rms ${m.rms} loud100 ${m.loud} jump ${m.jump} centroid ${m.centroid}`,
    );
}
await b.close();
console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'ALL CHECKS PASSED');
process.exit(fails.length ? 1 : 0);
