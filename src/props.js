// Stations and items for The Fluff Stop. See DESIGN.md "Module contracts".
import * as THREE from 'three';
import { LEVEL, SCENT, onLevel, has as rule } from './level.js'; import { kettleStand, dryerPad } from './gadgets.js';
import { Builder, CELL, M, TAU, rng, rbox, ball, lathe, tube, warp, blob, petal, along, bow, getKit, smooth } from './props-kit.js';
import { itemGeometry, createItem, ITEM_KEYS, blossom, blossomWhite, leaf, mintLeaf, lavSpike, yuzuFruit, crownBase, crownSlot, crownLeaves, crownBloom, CROWN_N } from './props-items.js';
export { createItem };
// Handy surface heights for other modules (metres)
export const PROP_Y = { cushion: .2, mat: .05, table: .5, bench: .5, mortar: .72, line: 1.72 };
const CEDAR = ['#a9643a', '#d08a56'], CEDAR_D = ['#7f4a2c', '#a9683f'], CREAM = '#fff3dd';

// ---------------------------------------------------------------- static stations
function cushion(b, i, x, z) {
  const S = .47, H = .27, n = 3.4, seg = 40, ring = 10; const rad = a => Math.pow(Math.pow(Math.abs(Math.cos(a)), n) + Math.pow(Math.abs(Math.sin(a)), n), -1 / n);
  const g = new THREE.BufferGeometry(), p = [], ix = []; // rings: centre top -> rim -> underside
  for (let r = 0; r <= ring; r++) { const t = r / ring, ph = t * Math.PI * .5; for (let s = 0; s < seg; s++) { const a = s / seg * TAU, q = Math.sin(ph), corner = Math.pow(Math.abs(Math.sin(a * 2)), 3); const R = rad(a) * S * q; const y = H * (.42 + .58 * Math.pow(Math.cos(ph), .75) * (1 - .2 * corner * t)) - .075 * Math.exp(-Math.pow(q / .17, 2)) + .008 * Math.sin(a * 14 + 1) * smooth(.4, .95, t) * smooth(1, .9, t); p.push(Math.cos(a) * R, y, Math.sin(a) * R); } }
  for (let r = 0; r < ring; r++) for (let s = 0; s < seg; s++) { const a = r * seg + s, c = r * seg + (s + 1) % seg; ix.push(a, c, a + seg, c, c + seg, a + seg); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  const trim = ['#ff7a6b', '#1f8f9c', '#f08a2c', '#6a4cc4'][i], back = ['#ffe6d2', '#2a9a9a', '#f3b23a', '#8468d2'][i];
  b.at(M(x, 0, z, 0, [.08, -.1, .06, -.07][i], 0), b => {
    b.add(g, '#ffffff', { cell: CELL.cush0 + i, uv: 'xz', rough: .95, fuzz: .7, vary: .015 });
    const lo = warp(g.clone(), v => { v.y = .115 - (v.y - H * .42) * .62; }); b.add(lo, back, { cell: CELL.linen, uv: 'xz', rough: .95 });
    const pipe = []; for (let k = 0; k < 40; k++) { const a = k / 40 * TAU, R = rad(a) * (S + .004); pipe.push([Math.cos(a) * R, H * .42, Math.sin(a) * R]); } b.add(tube(pipe, .021, 60, 5, true), trim, { rough: .7, fuzz: .5 });
    b.add(ball(.045, 12, 8), trim, { m: M(0, H - .062, 0, 0, 0, 0, [1, .55, 1]), rough: .5 });
    for (let k = 0; k < 4; k++) { const a = (k + .5) / 4 * TAU, R = rad(a) * S; b.at(M(Math.cos(a) * R, H * .4, Math.sin(a) * R, 0, Math.PI / 2 - a, 0), b => { b.add(ball(.034, 7, 5), trim, { m: M(0, 0, .02) }); b.add(lathe([[0, .0], [.03, .01], [.036, .05], [.05, .11], [.0, .115]], 9, 1), [trim, CREAM], { m: M(0, -.005, .035, 1.95, 0, 0) }); }); }
  });
}
function planter(b, w, h, d, trim, slats) {
  const t = .055, sh = h / slats; const plank = (lx, y, x, z, ry, k) => b.add(rbox(lx, sh * .93, t, .022, 1), k % 2 ? CEDAR : ['#b56f42', '#dc9862'], { m: M(x, y, z, 0, ry, 0), cell: CELL.wood, uv: 'long', rough: .8 });
  for (let k = 0; k < slats; k++) { const y = sh * (k + .5) + .02; plank(w - .06, y, 0, d / 2 - t / 2, 0, k); plank(w - .06, y, 0, -d / 2 + t / 2, 0, k + 1); plank(d - .06, y, w / 2 - t / 2, 0, Math.PI / 2, k + 1); plank(d - .06, y, -w / 2 + t / 2, 0, Math.PI / 2, k); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { b.add(rbox(.11, h + .07, .11, .028, 1), CEDAR_D, { m: M(x * (w / 2 - .025), (h + .07) / 2, z * (d / 2 - .025)), cell: CELL.wood, uv: 'long' }); b.add(ball(.054, 9, 6), trim, { m: M(x * (w / 2 - .025), h + .085, z * (d / 2 - .025)), rough: .5 }); }
  for (const z of [-1, 1]) b.add(rbox(w - .1, .045, .085, .02, 1), trim, { m: M(0, h + .035, z * (d / 2 - .03)), rough: .6, cell: CELL.wood, uv: 'long' });
  for (const x of [-1, 1]) b.add(rbox(.085, .045, d - .1, .02, 1), trim, { m: M(x * (w / 2 - .03), h + .035, 0), rough: .6, cell: CELL.wood, uv: 'long' });
  const soil = new THREE.SphereGeometry(1, 20, 8, 0, TAU, 0, Math.PI / 2); warp(soil, v => { const s = Math.max(Math.abs(v.x), Math.abs(v.z)) || 1, l = Math.hypot(v.x, v.z) / s; v.x *= l > 0 ? 1 / Math.pow(l, .0) * 1.0 : 1; v.x *= (w / 2 - .06) * 1.12; v.z *= (d / 2 - .06) * 1.12; v.x = Math.max(-w / 2 + .05, Math.min(w / 2 - .05, v.x)); v.z = Math.max(-d / 2 + .05, Math.min(d / 2 - .05, v.z)); v.y *= .1; });
  b.add(soil, ['#6d4230', '#8a5a40'], { m: M(0, h - .035, 0), rough: 1, vary: .2, cell: CELL.stone }); b.add(new THREE.PlaneGeometry(w - .08, d - .08).rotateX(-Math.PI / 2), '#6d4230', { m: M(0, h - .04, 0) });
}
const swayFrom = (y0, k) => (x, y) => Math.max(0, y - y0) * k;
function herbBed(b, h) {
  const R = rng(h.type.length * 31 + 5), W = 1.16, D = .78, H = .36; const trim = { lavender: '#b18cf5', mint: '#5fdca6', yuzu: '#ffcf3a' }[h.type];
  b.at(M(h.x, 0, h.z), b => { planter(b, W, H, D, trim, 2);
    if (h.type === 'lavender') { const sw = swayFrom(H, .075);
      for (let r = 0; r < 4; r++) for (let k = 0; k < 8 - (r % 2); k++) { const x = (k - (7 - (r % 2)) / 2) * .132 + (R() - .5) * .05, z = (r - 1.5) * .165 + (R() - .5) * .05; lavSpike(b, M(x, H - .02, z, (z) * .5 + (R() - .5) * .1, 0, -x * .55 + (R() - .5) * .14), .54 + R() * .15, .05, true, { sway: sw }); }
      const blade = petal(.25, .045, { rise: 1.05, curl: -.5, tip: 2, nu: 1, nv: 3 }); for (let k = 0; k < 70; k++) b.add(blade, along('#5b8f5a', '#a8cf96'), { m: M((R() - .5) * W * .8, H, (R() - .5) * D * .75, 0, R() * TAU, 0, .8 + R() * .5), sway: sw, nUp: .3 });
    } else if (h.type === 'mint') { const sw = swayFrom(H, .06);
      for (let k = 0; k < 24; k++) { const x = ((k % 6) - 2.5) * .175 + (R() - .5) * .07, z = (Math.floor(k / 6) - 1.5) * .17 + (R() - .5) * .05, hh = .16 + R() * .17 + .08 * (1 - Math.abs(x)), rot = R() * TAU; b.at(M(x, H - .02, z, z * .5, 0, -x * .45), b => { b.add(tube([[0, 0, 0], [0, hh, 0]], .013, 1, 4), '#2f9a63', { sway: sw }); for (let q = 0; q < 3; q++) for (let j = 0; j < 4; j++) mintLeaf(b, M(0, hh * (.4 + q * .3), 0, [0, -.25, -.6][q], rot + (j + q * .5) / 4 * TAU, 0, [.19, .165, .11][q] * (.9 + R() * .25)), q, true, { sway: sw, nUp: .25 }); }); }
      for (let k = 0; k < 6; k++) b.add(blob(.035, .15, 4, k, 8, 6), '#fbeaff', { m: M((k - 2.5) * .18 + (R() - .5) * .06, H + .37 + R() * .05, (R() - .5) * .4, 0, 0, 0, [1, 1.7, 1]), sway: sw });
    } else { const sw = swayFrom(H + .35, .05); b.add(tube([[-.05, H - .04, 0], [.03, H + .18, .02], [-.02, H + .34, 0], [0, H + .62, 0]], .065, 10, 8, false, .55), ['#7d5236', '#a87850'], { cell: CELL.wood }); b.add(tube([[0, H + .24, 0], [.16, H + .42, .03], [.27, H + .52, .04]], .035, 5, 6, false, .5), '#9a6b45'); b.add(tube([[0, H + .3, 0], [-.16, H + .44, .02], [-.26, H + .56, 0]], .032, 5, 6, false, .5), '#9a6b45');
      const lobes = [[0, H + .74, -.05, .3], [-.27, H + .6, .02, .235], [.28, H + .58, .02, .235], [.02, H + .57, .2, .22], [.0, H + .95, -.06, .2]];
      lobes.forEach(([x, y, z, r], q) => { b.add(blob(r * .93, .08, 5, q, 16, 12), ['#2c7d46', '#6fc255'], { m: M(x, y, z, 0, 0, 0, [1, .86, 1]), sway: sw, rough: .8, cell: CELL.leaf }); const n = Math.round(r * 175); for (let k = 0; k < n; k++) { const v = 1 - 1.55 * (k + .5) / n, a = k * 2.39996 + q, s = Math.sqrt(1 - v * v); const px = Math.cos(a) * s, pz = Math.sin(a) * s; leaf(b, M(x + px * r * .9, y + v * r * .78, z + pz * r * .9, .25 - v * .75, Math.atan2(px, pz), 0, .125 + R() * .04), '#3a9448', R() < .3 ? '#c0ea70' : '#8dd45f', { sway: sw, nUp: .2 }); } });
      for (const [x, y, z, r] of [[-.3, .47, .2, .095], [.06, .5, .39, .1], [.36, .5, .17, .092], [-.1, .73, .27, .09], [.2, .78, .2, .092], [-.36, .7, .08, .08], [.08, 1.02, .1, .085], [-.18, .97, .06, .078], [.42, .68, -.02, .078]]) yuzuFruit(b, M(x * 1.06, H + y, z + .045, .25, 0, (R() - .5) * .5), r, { sway: sw });
      for (const [x, y, z] of [[.17, .97, .08], [-.18, .62, .24], [.24, .6, .28]]) blossomWhite(b, M(x, H + y, z, .7, 0, 0), .06);
      for (let k = 0; k < 44; k++) { const x = (R() - .5) * W * .84, z = (R() - .5) * D * .78; leaf(b, M(x, H + .01, z, -.5 - R() * .4, R() * TAU, 0, .11 + R() * .05), '#3f8f45', '#93d56c', { nUp: .3 }); } }
  });
}
function flowerBed(b, f) {
  const R = rng(f.type.length * 97 + f.type.charCodeAt(0)), W = 1.08, D = .62, H = .2; const trim = { peony: '#ff9cc2', daisy: '#ffe27a', poppy: '#ff8a5c' }[f.type];
  b.at(M(f.x, 0, f.z), b => { planter(b, W, H, D, trim, 1); const sw = swayFrom(H, .06);
    for (let k = 0; k < 46; k++) leaf(b, M((R() - .5) * W * .84, H + .0 + R() * .03, (R() - .5) * D * .74, -.55 - R() * .5, R() * TAU, 0, .15 + R() * .06), '#3f8f45', R() < .5 ? '#8fd06a' : '#6fbd5a', { sway: sw, nUp: .3 });
    const n = f.type === 'daisy' ? 10 : 8, r = { peony: .148, daisy: .142, poppy: .15 }[f.type];
    for (let k = 0; k < n; k++) { const row = k % 2, x = ((k + .5) / n - .5) * W * .88, z = row ? .125 : -.13, y = H + (row ? .12 : .2) + R() * .05; b.add(tube([[x * .9, H - .02, z * .8], [x, y, z]], .013, 1, 4), '#5aa04a', { sway: sw }); blossom(b, f.type, r * (.92 + R() * .2), M(x, y, z + .02, .32 + R() * .22, (R() - .5) * .6, -x * .3), 1, { sway: sw }); }
    for (let k = 0; k < 3; k++) b.add(ball(.032, 8, 6), ['#6fae50', trim], { m: M((k - 1) * .3 + .08, H + .21 + R() * .04, (R() - .5) * .3, 0, 0, 0, [1, 1.3, 1]), sway: sw });
  });
}
function mortarStand(b, m, i) {
  b.at(M(m.x, 0, m.z, 0, i * 2.1, 0), b => {
    if (LEVEL.city) { // in town: a tiled plinth with a brass rim, not a tree stump
      b.add(lathe([[0, 0], [.42, 0], [.43, .04], [.36, .08], [.33, .12], [.33, .36], [.37, .4], [.37, .445], [0, .447]], 40, 2), ['#d9795a', '#ffd9b8'], { cell: CELL.stone, rough: .6, fuzz: .2 }); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; b.add(rbox(.1, .15, .02, .008, 1), k % 2 ? '#3fa7a3' : '#fff1dc', { m: M(Math.sin(a) * .335, .24, Math.cos(a) * .335, 0, a, 0), rough: .3 }); } b.add(new THREE.TorusGeometry(.365, .018, 8, 40).rotateX(Math.PI / 2), '#e8b04a', { m: M(0, .43, 0), rough: .35 });
    } else {
    const g = lathe([[.0, 0], [.47, 0], [.4, .07], [.345, .2], [.335, .34], [.36, .4], [.345, .435], [.3, .445]], 40, 2); warp(g, v => { const a = Math.atan2(v.z, v.x), k = 1 - smooth(.33, .43, v.y); const q = 1 + k * (.035 * Math.abs(Math.sin(a * 9 + v.y * 3)) - .02) + (1 - smooth(0, .16, v.y)) * .13 * Math.pow(.5 + .5 * Math.sin(a * 5), 2); v.x *= q; v.z *= q; });
    b.add(g, (x, y, z, u, v, c) => { const a = Math.atan2(z, x); c.set('#754429').lerp(new THREE.Color('#b07a4e'), .35 + .4 * Math.abs(Math.sin(a * 9 + y * 3)) + .25 * smooth(0, .4, y)); }, { rough: .95, vary: .05, cell: CELL.wood, uv: 'swap' });
    b.add(new THREE.CircleGeometry(.335, 32).rotateX(-Math.PI / 2), '#f3c990', { m: M(0, .447, 0), cell: CELL.rings, rough: .85 });
    for (const [a, s] of [[.6, 1], [1.05, .65], [3.6, .8]]) { b.at(M(Math.cos(a) * .43, 0, Math.sin(a) * .43, 0, 0, 0, s), b => { b.add(lathe([[0, 0], [.03, 0], [.024, .08], [0, .1]], 8, 2), CREAM); b.add(lathe([[0, .085], [.085, .08], [.07, .125], [0, .155]], 12, 2), ['#ff7a6b', '#ff9c84'], { rough: .5 }); for (const [x, z] of [[.03, .03], [-.04, .01], [.01, -.045]]) b.add(ball(.014, 6, 4), CREAM, { m: M(x, .138, z, 0, 0, 0, [1, .5, 1]) }); }); }
    const moss = blob(.13, .1, 4, i, 14, 9); for (const a of [2.2, 4.8, 5.3]) b.add(moss, ['#6d9f4c', '#a9d46b'], { m: M(Math.cos(a) * .41, .02, Math.sin(a) * .41, 0, a, 0, [1, .55, 1]), rough: 1 });
    }
    // stone bowl: chunky, warm, with a carved leaf-green band
    b.at(M(0, .445, 0), b => { const st = (x, y, z, u, v, c) => c.set('#c9b8a8').lerp(new THREE.Color('#f6ead6'), smooth(0, .24, y)); b.add(lathe([[0, 0], [.15, 0], [.165, .02], [.135, .055], [.2, .11], [.265, .2], [.275, .255], [.25, .275], [.222, .255], [.2, .19], [.13, .11], [0, .085]], 28, 2), st, { cell: CELL.stone, rough: .8, fuzz: .5, vary: .02 });
      b.add(new THREE.TorusGeometry(.248, .014, 6, 36).rotateX(Math.PI / 2), '#58b7ab', { m: M(0, .175, 0), rough: .5 }); for (const s of [-1, 1]) b.add(blob(.05, .0, 1, 0, 10, 8), '#e6d8c4', { m: M(s * .275, .2, 0, 0, 0, 0, [.9, .7, 1.1]), cell: CELL.stone }); });
  });
}
function sideTable(b, t, i) {
  b.at(M(t.x, 0, t.z, 0, i * 1.3, 0), b => {
    b.add(lathe([[0, .405], [.36, .405], [.415, .42], [.43, .452], [.415, .484], [.38, .495], [0, .495]], 32, 2), '#d79561', { cell: CELL.wood, uv: 'xz', rough: .6 }); b.add(lathe([[.0, .33], [.28, .33], [.3, .37], [.29, .41]], 28, 2), CEDAR_D[1]);
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .4; b.add(lathe([[0, 0], [.045, .0], [.05, .03], [.033, .09], [.05, .2], [.036, .3], [.052, .38], [0, .4]], 8, 2), CEDAR, { m: M(Math.cos(a) * .3, 0, Math.sin(a) * .3, -Math.sin(a) * -.16, 0, Math.cos(a) * .16), cell: CELL.wood, rough: .7 }); }
    b.add(new THREE.TorusGeometry(.265, .02, 6, 28).rotateX(Math.PI / 2), CEDAR[0], { m: M(0, .15, 0) });
    const n = 72, d = lathe([[.33, .004], [.28, .01], [.2, .012], [.1, .012], [0, .012]], n, 1); warp(d, v => { const a = Math.atan2(v.z, v.x), r = Math.hypot(v.x, v.z); if (r > .25) { const q = 1 + .055 * Math.abs(Math.sin(a * 9)); v.x *= q; v.z *= q; } }); b.add(d, '#ffffff', { m: M(0, .492, 0), cell: CELL.doily, uv: 'xz', rough: .95, vary: .01 });
  });
}
const BENCH_WREATH = i => M(LEVEL.benches[i].x, .56, LEVEL.benches[i].z + .02, .3, 0, 0);
function weaveBench(b, w, i) {
  b.at(M(w.x, 0, w.z), b => {
    for (const z of [-1, 0, 1]) b.add(rbox(1.04, .075, .215, .028, 2), z ? CEDAR : ['#b56f42', '#e0a06a'], { m: M(z * .012, .455, z * .218), cell: CELL.wood, uv: 'long', rough: .65 });
    for (const x of [-1, 1]) { b.add(rbox(.09, .06, .6, .02, 2), CEDAR_D, { m: M(x * .39, .39, 0), cell: CELL.wood, uv: 'long' }); for (const z of [-1, 1]) b.add(rbox(.1, .42, .1, .035, 2), CEDAR_D, { m: M(x * .41, .2, z * .22, z * -.1, 0, x * .1), cell: CELL.wood, uv: 'long' }); }
    b.add(rbox(.8, .06, .06, .02, 2), CEDAR_D, { m: M(0, .17, 0), cell: CELL.wood, uv: 'long' });
    // gingham runner hanging over the front
    const r = new THREE.BoxGeometry(.6, .014, .86, 6, 1, 26); warp(r, v => { const z = v.z, e = .335; if (Math.abs(z) > e) { const k = Math.abs(z) - e; v.z = Math.sign(z) * (e + Math.min(k, .02) + (v.y > 0 ? .006 : 0)); v.y -= k; } }); b.add(r, '#ffffff', { m: M(0, .5, 0), cell: CELL.gingham, uv: 'xz', rough: .95 });
    // ribbon spool, twine and little leaf basket
    b.at(M(-.41, .492, .16), b => { for (const y of [.012, .1]) b.add(lathe([[0, 0], [.07, 0], [.075, .01], [.07, .02], [0, .02]], 16, 1), '#e8b988', { m: M(0, y - .01, 0) }); b.add(lathe([[.05, .012], [.058, .055], [.05, .098]], 16, 2), i ? '#ff9cc2' : '#ff7a6b', { rough: .45 }); });
    b.at(M(.41, .492, -.14), b => { b.add(lathe([[0, 0], [.085, 0], [.105, .06], [.115, .11], [.095, .11], [.08, .04], [0, .03]], 18, 2), '#e9bd74', { cell: CELL.straw, rough: .9 }); for (let k = 0; k < 9; k++) leaf(b, M(0, .07, 0, -.75 + .15 * (k % 3), k / 9 * TAU, 0, .16), '#4f9d47', '#a6dc70'); });
    b.at(M(.4, .5, .17, 0, .5, 0), b => { b.add(ball(.05, 12, 8), '#c9e58f', { m: M(0, .035, 0) }); b.add(new THREE.TorusGeometry(.045, .01, 5, 16), '#9fc963', { m: M(0, .035, 0, .6, .5, 0) }); });
  });
  b.at(BENCH_WREATH(i), b => { crownBase(b); });
  b.at(M(w.x, .5, w.z - .16), b => { b.add(rbox(.34, .1, .05, .02, 2), CEDAR_D, { m: M(0, .05, 0), cell: CELL.wood, uv: 'long' }); });
}
function sunMat(b, m, i) {
  const c = [['#ff7a6b', '#ff9a88'], ['#38b3b0', '#6fd6cf'], ['#f0a02c', '#ffc65a']][i];
  b.at(M(m.x, 0, m.z, 0, [.03, -.025, .02][i], 0), b => {
    const e = rbox(1.46, .06, 1.16, .028, 2); b.add(e, c[0], { m: M(0, .03, 0), cell: CELL.linen, uv: 'xz', rough: .95, fuzz: .4 });
    b.add(rbox(1.22, .03, .92, .012, 2), '#ffffff', { m: M(0, .057, 0), cell: CELL.mat, uv: 'xz', rough: .9, vary: .02 });
    const st = new THREE.BoxGeometry(.05, .012, .016); for (let k = 0; k < 16; k++) for (const s of [-1, 1]) b.add(st, CREAM, { m: M((k - 7.5) * .083, .063, s * .52) }); for (let k = 0; k < 12; k++) for (const s of [-1, 1]) b.add(st, CREAM, { m: M(s * .67, .063, (k - 5.5) * .083, 0, Math.PI / 2, 0) });
    for (const x of [-1, 1]) for (const z of [-1, 1]) { b.add(rbox(.17, .035, .17, .02, 2), c[1], { m: M(x * .65, .052, z * .5) }); b.add(ball(.028, 8, 6), CREAM, { m: M(x * .65, .075, z * .5, 0, 0, 0, [1, .6, 1]) }); }
    const fr = tube([[0, .02, 0], [.05, .015, 0], [.09, .012, 0]], .013, 2, 5); for (let k = 0; k < 13; k++) for (const s of [0, 1]) b.add(fr, CREAM, { m: M(s ? -.72 : .72, 0, (k - 6) * .085, 0, s * Math.PI, 0) });
  });
}
const LINE = { x0: 4.2, x1: 8.9, z: -4.4 }; onLevel(() => { const a = LEVEL.pegs; if (!a.length) return; LINE.x0 = a[0].x - .7; LINE.x1 = a[3].x + .7; LINE.z = a[0].z; }); const lineY = x => 1.72 - .15 * (1 - Math.pow((x - (LINE.x0 + LINE.x1) / 2) / (LINE.x1 - LINE.x0) * 2, 2));
function clothesline(b) {
  if (!LEVEL.pegs.length) return;
  for (const x of [LINE.x0, LINE.x1]) b.at(M(x, 0, LINE.z), b => { const s = x === LINE.x0 ? 1 : -1;
    b.add(lathe([[0, 0], [.12, 0], [.115, .1], [.075, .2], [.07, 1.7], [.08, 1.8], [0, 1.82]], 14, 2), CEDAR, { cell: CELL.wood, m: M(0, 0, 0, 0, 0, s * .035), rough: .75 }); b.add(rbox(.1, .1, .62, .035, 2), CEDAR_D, { m: M(-s * .06, 1.7, 0), cell: CELL.wood, uv: 'long' });
    b.add(ball(.085, 14, 10), '#ff7a6b', { m: M(-s * .065, 1.88, 0), rough: .45 }); b.add(tube([[-s * .42, .0, 0], [-s * .06, 1.62, 0]], .014, 2, 5), CREAM); b.add(lathe([[0, 0], [.05, 0], [.03, .09], [0, .12]], 8, 2), CEDAR_D[0], { m: M(-s * .42, 0, 0) });
    b.add(blob(.15, .2, 4, x, 12, 8), ['#6d9f4c', '#a9d46b'], { m: M(.05, 0, .04, 0, 0, 0, [1.3, .5, 1.1]) }); for (const [dx, dz, t] of [[.15, .12, 'daisy'], [-.12, .16, 'daisy'], [.02, .2, 'peony']]) blossom(b, t, .065, M(dx, .1, dz, .5, 0, 0), 0);
    b.add(new THREE.TorusGeometry(.078, .02, 6, 16).rotateX(Math.PI / 2), CREAM, { m: M(-s * .055, 1.66, 0) }); bow(b, M(-s * .055, 1.5, .08, 0, 0, 0), .15, '#ffb7cf', '#ff8fb4'); });
  const p = []; for (let k = 0; k <= 12; k++) { const x = LINE.x0 + (LINE.x1 - LINE.x0) * k / 12; p.push([x, lineY(x), LINE.z]); } b.add(tube(p, .021, 40, 6), '#fff0cf', { rough: .95 });
  LEVEL.pegs.forEach((q, i) => { for (const s of [-1, 1]) { const x = q.x + s * .29; b.at(M(x, lineY(x), q.z, 0, 0, s * -.04), b => { for (const z of [-1, 1]) b.add(rbox(.055, .19, .03, .012, 1), ['#e6a765', '#ffd59a'], { m: M(0, -.015, z * .03, z * .12, 0, 0) }); b.add(rbox(.065, .025, .09, .01, 1), ['#ff7a6b', '#38b3b0', '#ffc845', '#a678f0'][i], { m: M(0, .02, 0) }); }); } });
}
export const PHOTO_LAMP = new THREE.Vector3(0, 1.62, .06);
function photoCamera(b) {
  const c = LEVEL.photo.camera; b.at(M(c.x, 0, c.z), b => { // lens points to -z, back faces the player
    for (const a of [.0, 2.2, -2.2]) { const s = Math.sin(a), k = Math.cos(a); b.add(tube([[s * .06, .98, k * .06], [s * .36, .03, k * .3]], .034, 4, 8, false, .72), ['#8a5232', '#cf8a55'], { cell: CELL.wood }); b.add(ball(.04, 10, 7), '#f2c25a', { m: M(s * .36, .035, k * .3), rough: .3 }); b.add(tube([[s * .2, .54, k * .17], [s * .178, .61, k * .152]], .042, 1, 10), '#f2c25a', { rough: .3 }); }
    b.add(lathe([[0, .93], [.09, .94], [.12, .98], [.1, 1.02], [0, 1.03]], 16, 2), '#f2c25a', { rough: .3 });
    b.at(M(0, 1.23, 0), b => {
      b.add(rbox(.34, .05, .56, .02, 2), CEDAR_D, { m: M(0, -.195, -.1), cell: CELL.wood, uv: 'long' });
      b.add(rbox(.5, .42, .24, .055, 3), ['#a9573a', '#d8885a'], { m: M(0, .02, .08), cell: CELL.wood, uv: 'long', rough: .5 });
      b.add(rbox(.4, .32, .05, .03, 2), '#fff0d6', { m: M(0, .02, .2), rough: .5 }); b.add(rbox(.32, .24, .03, .02, 2), ['#5fc3c4', '#c9f3ec'], { m: M(0, .02, .22), rough: .12, emis: .08 });
      for (const x of [-1, 1]) for (const y of [-1, 1]) b.add(ball(.028, 8, 6), '#f2c25a', { m: M(x * .215, .02 + y * .175, .195), rough: .3 });
      // bellows
      const N = 7, rings = [], seg = 32; for (let k = 0; k <= N * 2; k++) { const t = k / (N * 2), s = (.19 - .055 * t) * (k % 2 ? 1 : .84); rings.push([s, -.04 - t * .29]); } const p = [], ix = []; rings.forEach(([s, z]) => { for (let q = 0; q < seg; q++) { const a = q / seg * TAU, r = s * Math.pow(Math.pow(Math.abs(Math.cos(a)), 6) + Math.pow(Math.abs(Math.sin(a)), 6), -1 / 6); p.push(Math.cos(a) * r, Math.sin(a) * r + .0, z); } }); for (let k = 0; k < rings.length - 1; k++) for (let q = 0; q < seg; q++) { const a = k * seg + q, c = k * seg + (q + 1) % seg; ix.push(a, a + seg, c, c, a + seg, c + seg); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
      b.add(g, (x, y, z, u, v, o) => { const k = Math.round((-.04 - z) / .29 * N * 2); o.set(k % 2 ? '#ff8f80' : '#b8404e'); }, { rough: .7 });
      b.add(rbox(.32, .32, .05, .03, 2), CEDAR, { m: M(0, 0, -.35), cell: CELL.wood }); const lens = lathe([[0, 0], [.105, 0], [.11, .03], [.095, .05], [.095, .1], [.115, .11], [.115, .15], [.085, .15], [.08, .11], [0, .1]], 24, 1); b.add(lens, '#f2c25a', { m: M(0, 0, -.37, -Math.PI / 2, 0, 0), rough: .28 }); b.add(ball(.08, 16, 8), ['#2c6f9c', '#8fe2ef'], { m: M(0, 0, -.475, 0, 0, 0, [1, 1, .4]), rough: .08, emis: .1 });
      // velvet focusing cloth thrown over the top, trimmed cream
      const cl = new THREE.BoxGeometry(.66, .03, .27, 26, 1, 12); { const U = cl.attributes.uv, Q = cl.attributes.position; for (let k = 0; k < Q.count; k++) U.setXY(k, Q.getX(k) * 1.1 + .5, Q.getZ(k) * 1.1 + .5); } warp(cl, v => { const e = .255, a = Math.abs(v.x); if (a > e) { const k = a - e; v.y -= k * 3.0 + (v.y > 0 ? 0 : 0); v.x = Math.sign(v.x) * (e + .02 + k * .35 + .012 * Math.sin(v.z * 40)); } v.y += .006 * Math.sin(v.x * 30 + v.z * 18); });
      b.add(cl, (x, y, z, u, v, o) => o.set('#ffffff'), { m: M(0, .255, .1), rough: 1, fuzz: .9, vary: .01, cell: CELL.cush1 });
      bow(b, M(0, .275, .235, .75, 0, 0), .19, '#ff9cc2', '#ee5f95'); // the bow, facing the player
      b.add(lathe([[0, 0], [.055, 0], [.05, .03], [.02, .05], [.02, .075], [.05, .085], [0, .09]], 12, 1), '#f2c25a', { m: M(0, .27, .06), rough: .3 });
    });
  });
}
// soft violet contact shadows so everything sits on the ground
const CAMERA_CONTACT = 28 * 3 + 3 * 28 * 6; // index count of one patch; the camera's is added last
function contactShadows() {
  const pos = [], al = [], ix = []; const add = (x, z, rx, rz, n, a) => { const o = pos.length / 3, S = 28; pos.push(x, .012, z); al.push(a); for (const [k, q] of [[.5, a * .92], [.72, a * .5], [.88, a * .15], [1, 0]]) for (let s = 0; s < S; s++) { const t = s / S * TAU, r = Math.pow(Math.pow(Math.abs(Math.cos(t)), n) + Math.pow(Math.abs(Math.sin(t)), n), -1 / n) * k; pos.push(x + Math.cos(t) * r * rx, .012, z + Math.sin(t) * r * rz); al.push(q); } for (let s = 0; s < S; s++) { const c = (s + 1) % S; ix.push(o, o + 1 + c, o + 1 + s); for (let r = 0; r < 3; r++) { const q = o + 1 + r * S; ix.push(q + s, q + c, q + S + s, q + c, q + S + c, q + S + s); } } };
  const L = LEVEL; L.cushions.forEach(p => add(p.x, p.z, .72, .7, 3, .5)); L.herbs.forEach(p => add(p.x, p.z + .04, .84, .62, 5, .55)); L.flowers.forEach(p => add(p.x, p.z + .03, .76, .52, 5, .5)); L.mortars.forEach(p => add(p.x, p.z, .7, .66, 2, .55)); L.benches.forEach(p => add(p.x, p.z, .72, .52, 4, .42)); L.tables.forEach(p => add(p.x, p.z, .62, .58, 2, .42)); L.mats.forEach(p => add(p.x, p.z, .92, .76, 6, .4)); for (const x of [LINE.x0, LINE.x1]) add(x, LINE.z, .34, .3, 2, .45); add(L.photo.camera.x, L.photo.camera.z, .55, .5, 2, .32);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('al', new THREE.Float32BufferAttribute(al, 1)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute float al; varying float a; void main(){ a=al; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float a; void main(){ gl_FragColor=vec4(mix(vec3(1.),vec3(.46,.42,.62),min(1.,a*1.3)),1.); }' })); m.renderOrder = 1; return m;
}

// ---------------------------------------------------------------- highlight ring: flat glowing band + a short curtain of light
const RCOL = ['#ff7a48', '#35b4ff'];
function ringGeometry() { const S = 96, R = 7, p = [], ix = []; for (let r = 0; r < R; r++) for (let s = 0; s < S; s++) p.push(s / S * TAU, r, 0); for (let r = 0; r < R - 1; r++) for (let s = 0; s < S; s++) { const c = (s + 1) % S, a = r * S; ix.push(a + s, a + c, a + S + s, a + c, a + S + c, a + S + s); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; }
function ringMesh(geo, i, uTime) {
  const u = { uTime, half: { value: new THREE.Vector4(.5, .5, 2, 0) }, col: { value: new THREE.Color(RCOL[i]) }, amt: { value: 0 }, pull: { value: .12 } };
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `uniform vec4 half_; uniform float uTime,amt,pull; varying float vA,vC,vT; void main(){ float t=position.x; int r=int(position.y+.5); float n=half_.z; float k=pow(pow(abs(cos(t)),n)+pow(abs(sin(t)),n),-1./n); float pul=.5+.5*sin(uTime*3.4);
      float o=0.,y=.03; vA=0.; vC=0.; if(r==0){o=-.17;} else if(r==1){o=-.035;vA=.62;} else if(r==2){o=-.03;vA=1.;vC=1.;} else if(r==3){o=.032;vA=1.;vC=1.;} else if(r==4){o=.037;vA=.62;} else if(r==5){o=.10;vA=.28;} else {o=.26;}
      o+=half_.w+(1.-amt)*.35+pul*.025; vec2 h=half_.xy+o; vT=t; vA*=amt*(.82+.18*pul); vec4 mv=modelViewMatrix*vec4(cos(t)*k*h.x,y,sin(t)*k*h.y,1.); gl_Position=projectionMatrix*mv; vec4 d=projectionMatrix*vec4(mv.xy,mv.z+pull,1.); gl_Position.z=d.z/d.w*gl_Position.w; }`,
    fragmentShader: `uniform vec3 col; uniform float uTime; varying float vA,vC,vT; void main(){ float run=.5+.5*sin(vT*3.-uTime*2.2); vec3 c=mix(col,mix(col,vec3(1.),.1)*1.35,smoothstep(.2,1.,vC)*(.4+.6*run)); gl_FragColor=vec4(c*vA,vA*.92); }` }));
  m.material.uniforms.half_ = u.half; m.frustumCulled = false; m.renderOrder = 3; m.visible = false; return m;
}
// footprint per target kind: [halfX, halfZ, superellipse exponent]
const FOOT = { cushion: [.58, .58, 3.2], herb: [.68, .5, 7], flower: [.63, .42, 7], mortar: [.62, .6, 2], bench: [.62, .43, 6], table: [.52, .52, 2], peg: [.48, .3, 3], mat: [.82, .67, 7], wood: [.62, .5, 6], belt: [.42, .36, 4], camera: [.5, .46, 2], photo: [.5, .46, 2], guest: [.46, .46, 2] };
const LISTS = { cushion: 'cushions', herb: 'herbs', flower: 'flowers', mortar: 'mortars', bench: 'benches', table: 'tables', peg: 'pegs', mat: 'mats' };

// ---------------------------------------------------------------- createProps
export function createProps(scene, { quality = 2 } = {}) {
  const kit = getKit(quality), root = new THREE.Group(); root.name = 'props'; scene.add(root);
  for (const k of ITEM_KEYS) { const [kind, type] = k.split(':'); itemGeometry({ kind, type }); } // prebuild so spawning is free
  const mk = (g, shadow = true) => { const m = new THREE.Mesh(g, kit.mat); m.castShadow = shadow; m.receiveShadow = true; root.add(m); return m; };
  const L = LEVEL; const b = new Builder(); // two merged halves (left / right) keep culling useful in close-ups
  L.cushions.forEach((c, i) => cushion(b, i, c.x, c.z)); L.herbs.forEach(h => herbBed(b, h)); L.mortars.forEach((m, i) => rule('kettle') ? kettleStand(b, m) : mortarStand(b, m, i)); const left = mk(b.build());
  L.flowers.forEach(f => flowerBed(b, f)); L.benches.forEach((w, i) => weaveBench(b, w, i)); L.tables.forEach((t, i) => sideTable(b, t, i)); const mid = mk(b.build());
  L.mats.forEach((m, i) => rule('dryer') ? dryerPad(b, m, i) : sunMat(b, m, i)); clothesline(b); const right = mk(b.build()); photoCamera(b); const tripod = mk(b.build()); void left; void mid; void right;
  const contact = contactShadows(), contactN = contact.geometry.index.count; root.add(contact);
  // towels
  const tg = (() => { const w = .84, h = 1.02; const g = new THREE.BoxGeometry(w, h, .05, 14, 16, 1).translate(0, -h / 2, 0); warp(g, v => { const ex = Math.min(1, (w / 2 - Math.abs(v.x)) / .05), ey = Math.min(1, Math.min(-v.y, h + v.y) / .05); v.z *= .35 + .65 * Math.sqrt(Math.max(0, Math.min(ex, ey))); }); const bb = new Builder(); const U = g.attributes.uv, P = g.attributes.position; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / w + .5, 1 + P.getY(i) / h); bb.add(g, '#ffffff', { cell: CELL.towel, rough: 1, fuzz: .9, emis: .04, vary: .012 }); return bb.build(); })();
  const towels = new THREE.InstancedMesh(tg, kit.cloth, 4); const iDamp = new THREE.InstancedBufferAttribute(new Float32Array(4), 1); iDamp.setUsage(THREE.DynamicDrawUsage); tg.setAttribute('iDamp', iDamp); towels.customDepthMaterial = kit.clothDepth; towels.castShadow = towels.receiveShadow = true; towels.frustumCulled = false; towels.count = L.pegs.length; if (towels.count) root.add(towels);
  const tw = L.pegs.map(() => ({ s: 1, damp: 0 }));
  // mortars
  const pg = new Builder().add(lathe([[0, 0], [.055, .005], [.068, .045], [.05, .1], [.032, .17], [.034, .32], [.05, .38], [.046, .43], [0, .45]], 14, 3), ['#b06a3c', '#eab07a'], { cell: CELL.wood, rough: .5 }).add(new THREE.TorusGeometry(.038, .011, 6, 14).rotateX(Math.PI / 2), '#ff7a6b', { m: M(0, .34, 0) }).build();
  const paste = {}; for (const t in SCENT) { const R = rng(9), pb = new Builder(); pb.add(blob(.17, .07, 6, 1, 14, 8), [SCENT[t].deep, SCENT[t].color], { m: M(0, 0, 0, 0, 0, 0, [1, .45, 1]), cell: CELL.fizz, emis: .25 }); for (let k = 0; k < 9; k++) { const a = k * 2.4, r = .05 + .1 * R(); if (t === 'lavender') pb.add(ball(.026, 6, 5), '#cda6ff', { m: M(Math.cos(a) * r, .07, Math.sin(a) * r) }); else if (t === 'mint') mintLeaf(pb, M(Math.cos(a) * r, .065, Math.sin(a) * r, -.2, a, 0, .09), 2); else pb.add(ball(.026, 6, 5), k % 2 ? '#fff3b0' : '#ff9f1c', { m: M(Math.cos(a) * r, .07, Math.sin(a) * r) }); } paste[t] = pb.build(); }
  const mort = L.mortars.map((m, i) => { const o = { pestle: mk(pg), sprig: mk(itemGeometry({ kind: 'herb', type: 'mint' })), paste: mk(paste.mint, false), ball: mk(itemGeometry({ kind: 'fizz', type: 'mint' })), lastP: 0, act: 0, ph: i, pop: 0 }; o.pestle.rotation.order = 'YXZ'; return o; });
  // benches: blossoms appear one by one around the wreath, then the finished crown lifts off with a little spin
  const bloomG = {}; for (const t of ['peony', 'daisy', 'poppy']) { const bb = new Builder(); crownBloom(bb, t); leaf(bb, M(-.04, -.02, 0, .1, -1.7, 0, .15), '#4f9d47', '#a6dc70'); leaf(bb, M(.04, -.02, 0, .1, 1.7, 0, .13), '#4f9d47', '#a6dc70'); bloomG[t] = bb.build(); }
  const slots = Array.from({ length: CROWN_N }, (_, k) => crownSlot(k)); const mat4 = new THREE.Matrix4(), sc = new THREE.Vector3();
  const ben = L.benches.map((w, i) => { const f = new THREE.InstancedMesh(bloomG.peony, kit.mat, CROWN_N); f.castShadow = f.receiveShadow = true; f.frustumCulled = false; f.matrixAutoUpdate = false; f.matrix.copy(BENCH_WREATH(i)); root.add(f); return { f, crown: mk(itemGeometry({ kind: 'crown', type: 'peony' })), src: mk(itemGeometry({ kind: 'flower', type: 'peony' })), pop: 0 }; });
  const tab = L.tables.map(t => { const m = mk(itemGeometry({ kind: 'towel', type: 'dry' })); m.position.set(t.x, PROP_Y.table + .005, t.z); m.visible = false; return { m, pop: 0, key: null }; });
  // photo lamp: a small globe that ticks while the self-timer runs
  const lampM = new THREE.MeshStandardMaterial({ color: '#ffe2b0', emissive: '#ff7a3c', emissiveIntensity: .15, roughness: .25 }); const lamp = new THREE.Mesh(ball(.075, 18, 12), lampM); lamp.position.set(L.photo.camera.x, PHOTO_LAMP.y + .02, L.photo.camera.z + PHOTO_LAMP.z); lamp.castShadow = true; root.add(lamp);
  const ringG = ringGeometry(); const rings = [0, 1].map(i => { const m = ringMesh(ringG, i, kit.uTime); root.add(m); return { m, target: null, amt: 0, off: 0 }; });
  const same = (a, c) => a && c && a.kind === c.kind && (a.kind === 'guest' ? Math.hypot(a.x - c.x, a.z - c.z) < .3 : (a.i || 0) === (c.i || 0));
  const placeRing = r => { const t = r.target, h = r.m.material.uniforms.half.value; if (!t) return; let f, x, z;
    if (t.kind === 'pool') { const p = L.pools[t.i || 0]; x = p.x; z = p.z; const q = p.kind === 'tub' ? .22 : .42; h.set(p.rx + q, p.rz + q, 2, 0); }
    else { f = FOOT[t.kind] || FOOT.guest; const s = LISTS[t.kind] ? L[LISTS[t.kind]][t.i || 0] : (t.kind === 'camera' || t.kind === 'photo') ? L.photo.camera : t; x = s.x; z = s.z; h.set(f[0], f[1], f[2], 0); }
    r.m.material.uniforms.pull.value = t.kind === 'pool' ? .6 : .12; r.m.position.set(x, t.y || 0, z); };
  const ease = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt)); const backOut = x => { const c = 1.9; x = Math.min(1, x) - 1; return 1 + (c + 1) * x * x * x + c * x * x; };

  function update(dt, S) {
    const T = kit.uTime.value = S.time !== undefined ? S.time : kit.uTime.value + dt; let i;
    for (i = 0; i < tw.length; i++) { const p = S.pegs[i], t = tw[i], q = L.pegs[i]; const on = p.state !== 'empty'; t.s = ease(t.s, on ? 1 : 0, 12, dt); const d = p.state === 'damp' ? 1 - .92 * p.p : 0; t.damp = t.s < .2 ? d : ease(t.damp, on ? d : t.damp, 7, dt); const k = t.s < .02 ? 0 : t.s; mat4.makeScale(.6 * k + .4 * (k > 0 ? 1 : 0), k, k); mat4.setPosition(q.x, lineY(q.x) + .015, q.z); towels.setMatrixAt(i, mat4); iDamp.array[i] = t.damp; }
    towels.instanceMatrix.needsUpdate = true; iDamp.needsUpdate = true;
    for (i = 0; i < mort.length; i++) { if (rule('kettle')) { mort[i].pestle.visible = mort[i].sprig.visible = mort[i].paste.visible = mort[i].ball.visible = false; continue; } const s = S.mortars[i], o = mort[i], q = L.mortars[i], y = .445; const moving = s.item && !s.done && s.p > o.lastP + 1e-5; o.act = ease(o.act, moving ? 1 : 0, moving ? 14 : 5, dt); o.lastP = s.p; o.ph += dt * 7.5 * o.act;
      const has = !!s.item, done = has && s.done; const a = o.ph, w = .3 + .06 * Math.sin(a * 2.); // rests against the lip, stirs + presses when worked
      const st = o.act, ry = .8 + i * .5; o.pestle.rotation.set((1 - st) * .62 + st * .3, (1 - st) * ry + st * a, 0); o.pestle.position.set(q.x - Math.sin(o.pestle.rotation.y) * .05, y + .1 + (has && !done ? .04 : 0) + st * .045 * Math.max(0, Math.sin(a * 2)), q.z - Math.cos(o.pestle.rotation.y) * .05); void w;
      if (done) { o.pestle.rotation.set(1.15, .9 - i * .2, 0); o.pestle.position.set(q.x + .09, y + .24, q.z - .03); }
      o.sprig.visible = has && !done; o.paste.visible = has && !done && s.p > .04; o.ball.visible = done;
      if (has && !done) { o.sprig.geometry = itemGeometry(HERB[s.item]); o.paste.geometry = paste[s.item]; const k = 1 - s.p; o.sprig.scale.setScalar(.2 + .62 * k); o.sprig.position.set(q.x, y + .09 - .02 * s.p, q.z - .02); o.sprig.rotation.set(-.12, st * Math.sin(a) * .25, st * Math.sin(a * 1.3) * .16); o.paste.position.set(q.x, y + .11 + .06 * s.p, q.z); o.paste.scale.setScalar(.45 + .6 * s.p); o.paste.rotation.y = a * .35; }
      if (done) { o.pop = Math.min(1, o.pop + dt * 2.6); o.ball.geometry = itemGeometry(FIZZ[s.item]); o.ball.position.set(q.x, y + .17 + .1 * backOut(o.pop) + .025 * Math.sin(T * 2.4 + i), q.z + .02); o.ball.scale.setScalar(.4 + .68 * backOut(o.pop)); o.ball.rotation.y = Math.sin(T * .9 + i) * .35; } else o.pop = 0; }
    for (i = 0; i < ben.length; i++) { const s = S.benches[i], o = ben[i], q = L.benches[i]; const has = !!s.item, done = has && s.done; o.f.visible = has && !done && s.p > .02; o.crown.visible = done; o.src.visible = has && !done && s.p < .97;
      if (has && !done) { o.f.geometry = bloomG[s.item]; for (let k = 0; k < CROWN_N; k++) { const g = Math.max(0, Math.min(1, s.p * (CROWN_N + .5) - k)); const v = g <= 0 ? 0 : backOut(g); mat4.copy(slots[k]).scale(sc.setScalar(Math.max(v, .0001))); o.f.setMatrixAt(k, mat4); } o.f.instanceMatrix.needsUpdate = true;
        o.src.geometry = itemGeometry(CUT[s.item]); const k = .85 - .55 * s.p; o.src.scale.setScalar(k); o.src.position.set(q.x, .53, q.z + .02); o.src.rotation.y = Math.sin(T * 3) * .1; }
      if (done) { o.pop = Math.min(1, o.pop + dt * 2.2); o.crown.geometry = itemGeometry(CROWN[s.item]); const e = backOut(o.pop); o.crown.position.set(q.x, .56 + .13 * e + .02 * Math.sin(T * 2.2 + i), q.z + .02); o.crown.rotation.set(.3 - .05 * e, 0, 0); o.crown.rotateY(o.pop * TAU * .5 + T * .25); o.crown.scale.setScalar(1 + .12 * Math.sin(o.pop * Math.PI) + .08); } else o.pop = 0; }
    for (i = 0; i < tab.length; i++) { const it = S.tables[i], o = tab[i]; const g = it ? itemGeometry(it) : null; if (g !== o.key) { o.key = g; o.pop = 0; if (g) o.m.geometry = g; } o.m.visible = !!g; if (g) { o.pop = Math.min(1, o.pop + dt * 4.5); const e = backOut(o.pop); o.m.scale.set(1.04 * (1.12 - .12 * e), 1.04 * (.72 + .28 * e), 1.04 * (1.12 - .12 * e)); } }
    { const t = S.photo && S.photo.t; if (t != null) { const f = t % 1, on = t < .6 ? 1 : smooth(.35, .75, f); lampM.emissive.setHex(t < 1 ? 0xfff0c0 : 0xffa24a); lampM.emissiveIntensity = .25 + 2.6 * on; lamp.scale.setScalar(1 + .28 * on); } else { lampM.emissive.setHex(0xff9a4a); lampM.emissiveIntensity = .18; lamp.scale.setScalar(1); } }
    const both = same(rings[0].target, rings[1].target); for (i = 0; i < 2; i++) { const r = rings[i]; r.amt = ease(r.amt, r.target ? 1 : 0, 13, dt); r.off = ease(r.off, both && i === 1 ? .15 : 0, 12, dt); r.m.visible = r.amt > .02; if (r.target) placeRing(r); r.m.material.uniforms.half.value.w = r.off; r.m.material.uniforms.amt.value = r.amt; }
  }
  function setHighlight(pi, target) { const r = rings[pi]; if (target && !same(target, r.target)) r.amt = Math.min(r.amt, .35); r.target = target || null; }
  // hides the whole tripod (body, lamp, cast + contact shadow) for shots taken from where it stands
  function setCameraVisible(v) { tripod.visible = lamp.visible = !!v; contact.geometry.setDrawRange(0, v ? Infinity : contactN - CAMERA_CONTACT); }
  function dispose() { scene.remove(root); root.traverse(o => { if (o.isMesh && !ITEM_KEYS.some(k => o.geometry === itemGeometry({ kind: k.split(':')[0], type: k.split(':')[1] }))) o.geometry.dispose(); }); }
  return { root, update, setHighlight, setCameraVisible, dispose };
}
const map3 = (kind, types) => Object.fromEntries(types.map(type => [type, { kind, type }]));
const HERB = map3('herb', ['lavender', 'mint', 'yuzu']), FIZZ = map3('fizz', ['lavender', 'mint', 'yuzu']), CUT = map3('flower', ['peony', 'daisy', 'poppy']), CROWN = map3('crown', ['peony', 'daisy', 'poppy']);
