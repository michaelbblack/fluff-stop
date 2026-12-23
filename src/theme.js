// Seasons: how each garden recolours the same world. Light keys, foliage, snow, and what drifts on the air.
import * as THREE from 'three';
import { LEVEL } from './level.js';
import { clamp, lerp, noise3 } from './env-core.js';
const hsl = {}, tmp = new THREE.Color(), SRGB = THREE.SRGBColorSpace, SNOWC = new THREE.Color('#eef4fb');
const green = () => hsl.h > .15 && hsl.h < .48 && hsl.s > .12, pink = () => hsl.h > .84 || (hsl.h < .04 && hsl.l > .72);
const mixAll = (k, o) => { for (const n in o) if (Array.isArray(o[n])) k[n].lerp(tmp.set(o[n][0]), o[n][1]); else k[n] *= o[n]; return k; };
export const THEMES = {
  spring: { snow: 0, leaf: null, tod: t => t, key: k => k, air: { shape: 'petal', cols: ['#ffb7cf', '#ff9cc0', '#ffd3e0', '#ffc4d6'], rate: 1, size: 1 } },
  autumn: {
    snow: 0, tod: t => t, air: { shape: 'petal', cols: ['#ff9d4d', '#e8632f', '#ffc75e', '#d0502e'], rate: 1.5, size: 1.45 },
    leaf(c, x, y, z) { c.getHSL(hsl, SRGB); const n = clamp(noise3(x * .33 + 7, y * .2, z * .33) * .9 + .5), j = noise3(x * 5, y * 5, z * 5) * .02; if (green()) c.setHSL(lerp(.025, .135, n) + j, clamp(hsl.s + .3, 0, .82), clamp(hsl.l * 1.02 + .03, 0, .72), SRGB); else if (pink()) c.setHSL(lerp(.08, .13, n) + j, .9, clamp(hsl.l * .82, .3, .74), SRGB); },
    key: k => mixAll(k, { sunC: ['#ffb866', .35], hemG: ['#e0a070', .35], top: ['#4f8fc8', .25], mid: ['#ffdcae', .35], hor: ['#ffd29a', .45], mist: ['#f3cd9c', .4], fog: ['#f3cd9c', .35], lit: ['#fff0da', .4], sunI: 1.04 }),
  },
  winter: {
    snow: 1, tod: t => t, air: { shape: 'dust', cols: ['#ffffff', '#f2f8ff', '#ffffff'], rate: 3.2, size: .62 },
    leaf(c, x, y, z, ny) { c.getHSL(hsl, SRGB); const p = pink(); if (green()) c.setHSL(.45, hsl.s * .42, hsl.l * .95, SRGB); c.lerp(SNOWC, p ? .72 : clamp(.34 + .55 * Math.max(0, ny) + .2 * noise3(x * 2, y * 2, z * 2))); },
    key: k => mixAll(k, { sunC: ['#ffeef0', .5], hemS: ['#c4dcff', .5], hemG: ['#ccd8f0', .7], top: ['#7fa8d8', .5], mid: ['#cfdff2', .5], hor: ['#ffe2e2', .45], mist: ['#dfe8f5', .6], fog: ['#dfe8f5', .55], lit: ['#ffffff', .4], wA: ['#b4e4f0', .5], wB: ['#4a9cc0', .4], sunI: .66, hemI: .8 }),
  },
  night: {
    snow: 0, tod: t => .9 + .1 * t, air: { shape: 'petal', cols: ['#d9c8ff', '#b7c4ff', '#ffd0ee'], rate: .7, size: 1 },
    leaf(c, x, y, z) { c.getHSL(hsl, SRGB); const n = noise3(x * .4, y * .3, z * .4); if (green()) c.setHSL(.46 + .07 * n, clamp(hsl.s * .8 + .05, 0, .6), hsl.l * .82, SRGB); else if (pink()) c.setHSL(.74 + .05 * n, .62, clamp(hsl.l * .92, 0, .84), SRGB); else if (hsl.h < .13 && hsl.s > .4) c.setHSL(.88 + .04 * n, .5, hsl.l * .9, SRGB); },
    key: k => mixAll(k, { top: ['#0d1440', .6], mid: ['#3d3a86', .5], hor: ['#b06a9e', .4], mist: ['#5a5596', .5], fog: ['#5f5a9c', .45], lit: ['#9a86c8', .4], sunC: ['#b9c4ff', .5], hemS: ['#7c98f0', .4], glow: 1.12 }),
  },
  // ---- the city
  rooftop: { // the whole day is golden hour, sinking into dusk
    snow: 0, tod: t => .5 + .5 * t, leaf: null, air: { shape: 'petal', cols: ['#ffd0a0', '#ffb7a8', '#ffe3bd', '#ffc4d6'], rate: .6, size: .85 },
    key: k => { const n = k.night; mixAll(k, { top: ['#6a6fc4', .35], mid: ['#f7a08c', .5], hor: ['#ffc074', .5], mist: ['#eba08c', .5], fog: ['#f0a98e', .5], sunC: ['#ffb070', .25], hemS: ['#d8c0f4', .4], hemG: ['#f0b090', .4], lit: ['#ffd9b0', .4], shade: ['#b06f9c', .4], wA: ['#8fe8dc', .5], wB: ['#1f98a4', .4], fn: 1.7, ff: 1.45 }); k.sun = new THREE.Vector3(.62, .60 + .1 * n, .46).normalize(); k.glowD = new THREE.Vector3(-.36, .1 - .06 * n, -.92).normalize(); return k; },
  },
  square: {
    snow: 0, tod: t => t, leaf: null, air: { shape: 'petal', cols: ['#ffc4d6', '#ffe9c4', '#c9e6b0', '#ffffff'], rate: .7, size: .9 },
    key: k => { mixAll(k, { top: ['#3f9be0', .2], mid: ['#a6dcf0', .3], fn: 1.5, ff: 1.5, hemI: 1.08, sunC: ['#fff0dc', .3] }); if (k.sun.x > .6) k.sun = new THREE.Vector3(.66, .6, .42).normalize(); return k; },
  },
  neon: { // lantern light, with a bright moon so that black cats still show
    snow: 0, tod: t => .9 + .1 * t, leaf(c, x, y, z) { c.getHSL(hsl, SRGB); const n = noise3(x * .4, y * .3, z * .4); if (green()) c.setHSL(.42 + .06 * n, clamp(hsl.s * .85, 0, .6), hsl.l * .85, SRGB); }, air: { shape: 'petal', cols: ['#ffd0ee', '#c9c0ff', '#ffd9b0'], rate: .5, size: .9 },
    key: k => { mixAll(k, { top: ['#141046', .65], mid: ['#4a2f8e', .6], hor: ['#d8568e', .5], mist: ['#6a4794', .6], fog: ['#6c4a9a', .55], lit: ['#a884d0', .4], sunC: ['#c8c4ff', .55], hemS: ['#93a4ff', .5], hemG: ['#d070b0', .4], wA: ['#4fb0c8', .5], wB: ['#2a3f8c', .5], glow: .98 }); k.sun = new THREE.Vector3(.42, .78, .46).normalize(); return k; },
  },
};
export const theme = () => THEMES[LEVEL.theme] || THEMES.spring;
