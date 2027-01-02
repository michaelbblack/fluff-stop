// Seasons: how each garden recolours the same world. Light keys, foliage, snow, and what drifts on the air.
import * as THREE from 'three';
import { LEVEL } from './level.js';
import { clamp, lerp, noise3 } from './env-core.js';
const hsl = {},
  tmp = new THREE.Color(),
  SRGB = THREE.SRGBColorSpace,
  SNOWC = new THREE.Color('#eef4fb');
const green = () => hsl.h > 0.15 && hsl.h < 0.48 && hsl.s > 0.12,
  pink = () => hsl.h > 0.84 || (hsl.h < 0.04 && hsl.l > 0.72);
const mixAll = (k, o) => {
  for (const n in o)
    if (Array.isArray(o[n])) k[n].lerp(tmp.set(o[n][0]), o[n][1]);
    else k[n] *= o[n];
  return k;
};
export const THEMES = {
  spring: {
    snow: 0,
    leaf: null,
    tod: t => t,
    key: k => k,
    air: { shape: 'petal', cols: ['#ffb7cf', '#ff9cc0', '#ffd3e0', '#ffc4d6'], rate: 1, size: 1 },
  },
  autumn: {
    snow: 0,
    tod: t => t,
    air: { shape: 'petal', cols: ['#ff9d4d', '#e8632f', '#ffc75e', '#d0502e'], rate: 1.5, size: 1.45 },
    leaf(c, x, y, z) {
      c.getHSL(hsl, SRGB);
      const n = clamp(noise3(x * 0.33 + 7, y * 0.2, z * 0.33) * 0.9 + 0.5),
        j = noise3(x * 5, y * 5, z * 5) * 0.02;
      if (green())
        c.setHSL(lerp(0.025, 0.135, n) + j, clamp(hsl.s + 0.3, 0, 0.82), clamp(hsl.l * 1.02 + 0.03, 0, 0.72), SRGB);
      else if (pink()) c.setHSL(lerp(0.08, 0.13, n) + j, 0.9, clamp(hsl.l * 0.82, 0.3, 0.74), SRGB);
    },
    key: k =>
      mixAll(k, {
        sunC: ['#ffb866', 0.35],
        hemG: ['#e0a070', 0.35],
        top: ['#4f8fc8', 0.25],
        mid: ['#ffdcae', 0.35],
        hor: ['#ffd29a', 0.45],
        mist: ['#f3cd9c', 0.4],
        fog: ['#f3cd9c', 0.35],
        lit: ['#fff0da', 0.4],
        sunI: 1.04,
      }),
  },
  winter: {
    snow: 1,
    tod: t => t,
    air: { shape: 'dust', cols: ['#ffffff', '#f2f8ff', '#ffffff'], rate: 3.2, size: 0.62 },
    leaf(c, x, y, z, ny) {
      c.getHSL(hsl, SRGB);
      const p = pink();
      if (green()) c.setHSL(0.45, hsl.s * 0.42, hsl.l * 0.95, SRGB);
      c.lerp(SNOWC, p ? 0.72 : clamp(0.34 + 0.55 * Math.max(0, ny) + 0.2 * noise3(x * 2, y * 2, z * 2)));
    },
    key: k =>
      mixAll(k, {
        sunC: ['#ffeef0', 0.5],
        hemS: ['#c4dcff', 0.5],
        hemG: ['#ccd8f0', 0.7],
        top: ['#7fa8d8', 0.5],
        mid: ['#cfdff2', 0.5],
        hor: ['#ffe2e2', 0.45],
        mist: ['#dfe8f5', 0.6],
        fog: ['#dfe8f5', 0.55],
        lit: ['#ffffff', 0.4],
        wA: ['#b4e4f0', 0.5],
        wB: ['#4a9cc0', 0.4],
        sunI: 0.66,
        hemI: 0.8,
      }),
  },
  night: {
    snow: 0,
    tod: t => 0.9 + 0.1 * t,
    air: { shape: 'petal', cols: ['#d9c8ff', '#b7c4ff', '#ffd0ee'], rate: 0.7, size: 1 },
    leaf(c, x, y, z) {
      c.getHSL(hsl, SRGB);
      const n = noise3(x * 0.4, y * 0.3, z * 0.4);
      if (green()) c.setHSL(0.46 + 0.07 * n, clamp(hsl.s * 0.8 + 0.05, 0, 0.6), hsl.l * 0.82, SRGB);
      else if (pink()) c.setHSL(0.74 + 0.05 * n, 0.62, clamp(hsl.l * 0.92, 0, 0.84), SRGB);
      else if (hsl.h < 0.13 && hsl.s > 0.4) c.setHSL(0.88 + 0.04 * n, 0.5, hsl.l * 0.9, SRGB);
    },
    key: k =>
      mixAll(k, {
        top: ['#0d1440', 0.6],
        mid: ['#3d3a86', 0.5],
        hor: ['#b06a9e', 0.4],
        mist: ['#5a5596', 0.5],
        fog: ['#5f5a9c', 0.45],
        lit: ['#9a86c8', 0.4],
        sunC: ['#b9c4ff', 0.5],
        hemS: ['#7c98f0', 0.4],
        glow: 1.12,
      }),
  },
  // ---- the city
  rooftop: {
    // the whole day is golden hour, sinking into dusk
    snow: 0,
    tod: t => 0.5 + 0.5 * t,
    leaf: null,
    air: { shape: 'petal', cols: ['#ffd0a0', '#ffb7a8', '#ffe3bd', '#ffc4d6'], rate: 0.6, size: 0.85 },
    key: k => {
      const n = k.night;
      mixAll(k, {
        top: ['#6a6fc4', 0.35],
        mid: ['#f7a08c', 0.5],
        hor: ['#ffc074', 0.5],
        mist: ['#eba08c', 0.5],
        fog: ['#f0a98e', 0.5],
        sunC: ['#ffb070', 0.25],
        hemS: ['#d8c0f4', 0.4],
        hemG: ['#f0b090', 0.4],
        lit: ['#ffd9b0', 0.4],
        shade: ['#b06f9c', 0.4],
        wA: ['#8fe8dc', 0.5],
        wB: ['#1f98a4', 0.4],
        fn: 1.7,
        ff: 1.45,
      });
      k.sun = new THREE.Vector3(0.62, 0.6 + 0.1 * n, 0.46).normalize();
      k.glowD = new THREE.Vector3(-0.36, 0.1 - 0.06 * n, -0.92).normalize();
      return k;
    },
  },
  square: {
    snow: 0,
    tod: t => t,
    leaf: null,
    air: { shape: 'petal', cols: ['#ffc4d6', '#ffe9c4', '#c9e6b0', '#ffffff'], rate: 0.7, size: 0.9 },
    key: k => {
      mixAll(k, { top: ['#3f9be0', 0.2], mid: ['#a6dcf0', 0.3], fn: 1.5, ff: 1.5, hemI: 1.08, sunC: ['#fff0dc', 0.3] });
      if (k.sun.x > 0.6) k.sun = new THREE.Vector3(0.66, 0.6, 0.42).normalize();
      return k;
    },
  },
  beach: {
    // high noon from morning to closing: the clock is in the tide
    snow: 0,
    tod: t => 0.3 + 0.26 * t,
    leaf: null,
    air: { shape: 'dust', cols: ['#ffffff', '#fff6e0', '#ffffff'], rate: 0.35, size: 0.7 },
    key: k => {
      mixAll(k, {
        top: ['#2f93dc', 0.6],
        mid: ['#a9e2f4', 0.6],
        hor: ['#e9f7f2', 0.5],
        mist: ['#d8f0ee', 0.5],
        fog: ['#d3eef0', 0.6],
        sunC: ['#fff6e4', 0.6],
        hemG: ['#f0d9b0', 0.5],
        lit: ['#ffffff', 0.5],
        wA: ['#8ff0e0', 0.6],
        wB: ['#1fa9b8', 0.5],
        fn: 1.8,
        ff: 1.6,
        sunI: 1.02,
        hemI: 1.02,
      });
      k.sun = new THREE.Vector3(-0.42, 0.84, 0.34).normalize();
      return k;
    },
  },
  hotel: {
    // dusk outside, warm lamps inside: bright enough for dark cats
    snow: 0,
    tod: t => 0.8 + 0.2 * t,
    leaf: null,
    air: { shape: 'dust', cols: ['#ffe2b0', '#fff0d0', '#ffd0a0'], rate: 0.5, size: 0.6 },
    key: k => {
      mixAll(k, {
        top: ['#26406f', 0.5],
        mid: ['#a06f9c', 0.4],
        hor: ['#f7a87e', 0.5],
        mist: ['#50688a', 0.6],
        fog: ['#5d6c90', 0.5],
        sunC: ['#ffe0b8', 0.75],
        hemS: ['#ffe6cc', 0.55],
        hemG: ['#d69a86', 0.5],
        wA: ['#9ff0dc', 0.4],
        wB: ['#2a8f94', 0.4],
        glow: 0.95,
      });
      k.sunI = 1.75;
      k.hemI = 1.55;
      k.sun = new THREE.Vector3(-0.34, 0.8, 0.5).normalize();
      return k;
    },
  },
  neon: {
    // lantern light, with a bright moon so that black cats still show
    snow: 0,
    tod: t => 0.9 + 0.1 * t,
    leaf(c, x, y, z) {
      c.getHSL(hsl, SRGB);
      const n = noise3(x * 0.4, y * 0.3, z * 0.4);
      if (green()) c.setHSL(0.42 + 0.06 * n, clamp(hsl.s * 0.85, 0, 0.6), hsl.l * 0.85, SRGB);
    },
    air: { shape: 'petal', cols: ['#ffd0ee', '#c9c0ff', '#ffd9b0'], rate: 0.5, size: 0.9 },
    key: k => {
      mixAll(k, {
        top: ['#141046', 0.65],
        mid: ['#4a2f8e', 0.6],
        hor: ['#d8568e', 0.5],
        mist: ['#6a4794', 0.6],
        fog: ['#6c4a9a', 0.55],
        lit: ['#a884d0', 0.4],
        sunC: ['#c8c4ff', 0.55],
        hemS: ['#93a4ff', 0.5],
        hemG: ['#d070b0', 0.4],
        wA: ['#4fb0c8', 0.5],
        wB: ['#2a3f8c', 0.5],
        glow: 0.98,
      });
      k.sun = new THREE.Vector3(0.42, 0.78, 0.46).normalize();
      return k;
    },
  },
};
export const theme = () => THEMES[LEVEL.theme] || THEMES.spring;
