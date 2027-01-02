// The plush cast: public API + procedural animation. See chars-species.js (looks), chars-bake.js (SDF mesh), chars-fur.js, chars-face.js.
import * as THREE from 'three';
import { bakeSpecies, B, NB, PARENT, BONES } from './chars-bake.js';
import { SPECIES as BASE, col } from './chars-species.js';
import { STAFF as CREW } from './staff-looks.js';
import { catFurMaterial, catDepthMaterial, catAttributes } from './cat-fur.js';
import { catEyes, buildCatFace, catFaceMaterial, buildEarHair, buildTailTip, hairMaterial } from './cat-face.js';
import { furTexture, buildAttributes, buildCoat, furMaterial, furDepthMaterial } from './chars-fur.js';
import { RICH } from './render-rich.js';
import { createFlair } from './flair.js';
import { placeFace, buildFace, faceMaterial, buildApron, apronMaterial } from './chars-face.js';

const { sin, cos, abs, min, max, PI, sqrt, exp } = Math,
  clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const SPECIES = { ...BASE, ...CREW };
let TEX = null,
  Q = 2,
  thrift = 1,
  crowd = 1;
export const setFurDetail = v => {
  thrift = v;
}; // fewer fur layers when a device is struggling
const LIB = {};

export async function initChars({ quality = 2 } = {}) {
  Q = quality;
  if (!TEX) TEX = furTexture(quality > 2 ? 128 : quality > 0 ? 96 : 64, quality > 2 ? 24 : quality > 0 ? 20 : 14);
  for (const k of Object.keys(SPECIES)) {
    lib(k);
    await new Promise(r => setTimeout(r, 0));
  }
}
function lib(key) {
  if (LIB[key]) return LIB[key];
  const sp = SPECIES[key],
    bk = bakeSpecies(sp, sp.real ? sp.cellLo / sp.cell : Q > 2 ? 0.72 : Q > 0 ? 1 : 1.18),
    hi = sp.real && Q > 0 ? bakeSpecies(sp) : null,
    face = sp.real ? {} : placeFace(bk),
    attrs = sp.real ? catAttributes(bk) : buildAttributes(bk, face),
    piv = new Float32Array(NB * 3);
  for (let i = 0; i < NB; i++) {
    const n = BONES[i];
    let p = sp.piv[n];
    if (!p && /R$/.test(n)) {
      const l = sp.piv[n.slice(0, -1) + 'L'];
      if (l) p = [-l[0], l[1], l[2]];
    }
    if (!p) {
      const q = PARENT[i];
      p = [piv[q * 3], piv[q * 3 + 1], piv[q * 3 + 2]];
    }
    piv.set(p, i * 3);
  }
  // crown seat: top of the skull between the ears
  const hz = sp.piv.head[2] + (sp.kind === 'staff' ? -0.02 : 0.06),
    top = 2 - bk.ray(0, 2, hz, 0, -1, 0),
    sideR = 1 - bk.ray(1, top - 0.075, hz, -1, 0, 0);
  return (LIB[key] = {
    key,
    sp,
    bk,
    face,
    attrs,
    piv,
    coats: {},
    faces: {},
    apron: sp.kind === 'staff' ? buildApron(bk) : null,
    hi,
    hiAttrs: hi && catAttributes(hi),
    hiCoat: hi && buildCoat(hi, 0),
    earHair: sp.tufts ? [1, -1].map(s => buildEarHair(sp, sp.coats[0], s)) : null,
    tailHair: sp.real ? buildTailTip(sp, sp.coats[0]) : null,
    crown: new THREE.Vector3(0, top - 0.03 + (sp.crownUp || 0), hz),
    crownR: sideR,
  });
}
/**
 * For gardens with a crowd in them: the share of fur layers a guest keeps while it is small on screen. Below 1 it also wears
 * a plainer body then, the one the Full picture always uses, which has half the triangles. Bodies are made here, before play.
 */
export function setCrowd(v) {
  crowd = v;
  if (v < 1 && Q > 2) for (const k of Object.keys(BASE)) if (BASE[k].kind !== 'staff') plain(lib(k));
}
const plain = L => {
  if (L.far) return L.far;
  const bk = bakeSpecies(L.sp, 1);
  return (L.far = { bk, attrs: buildAttributes(bk, L.face), coats: L.sp.coats.map((_, i) => buildCoat(bk, i)) });
};
const coatOf = (L, i) => L.coats[i] || (L.coats[i] = buildCoat(L.bk, i));
const faceOf = (L, i) =>
  L.faces[i] ||
  (L.faces[i] = L.sp.real ? buildCatFace(L.hi || L.bk, L.sp.coats[i]) : buildFace(L.bk, L.face, L.sp.coats[i]));

// ------------------------------------------------------------------ poses
// O holds 9 deltas per bone: rot xyz, pos xyz, scale xyz. Pose functions add into it.
const O = new Float32Array(NB * 9),
  T = new Float32Array(NB * 9);
const rot = (b, x, y = 0, z = 0) => {
  b *= 9;
  O[b] += x;
  O[b + 1] += y;
  O[b + 2] += z;
};
const mov = (b, x, y, z) => {
  b = b * 9 + 3;
  O[b] += x;
  O[b + 1] += y;
  O[b + 2] += z;
};
const scl = (b, x, y, z) => {
  b = b * 9 + 6;
  O[b] += x;
  O[b + 1] += y;
  O[b + 2] += z;
};
const { body, chest, head, earL, earR, armL, armR, foreL, foreR, legL, legR, t1, t2, t3 } = B;
const ears = (x, z) => {
  rot(earL, x, 0, z);
  rot(earR, x, 0, -z);
};
const arms = (x, z, fx = 0, fz = 0) => {
  rot(armL, x, 0, z);
  rot(armR, x, 0, -z);
  rot(foreL, fx, 0, fz);
  rot(foreR, fx, 0, -fz);
};
const wag = (t, s, a) => {
  const w = sin(t * s) * a;
  rot(t1, 0, w * 0.5, 0);
  rot(t2, 0, w * 0.6, 0);
  rot(t3, 0, sin(t * s - 0.7) * a * 0.6, 0);
};

// face targets: [open, sleepy, smile]
const STAFF = {
  stand: {
    f: [1, 0, 0.12],
    p(c) {
      arms(0, 0.02 + sin(c.t * 1.9) * 0.02);
      wag(c.t, c.dog ? 5 : 1.5, c.dog ? 0.35 : 0.22);
      rot(head, 0, 0, sin(c.t * 0.7) * 0.035);
    },
  },
  carry: {
    f: [1, 0, 0.3],
    p(c) {
      arms(-0.86, -0.3, -0.42, -0.1);
      rot(chest, -0.05);
      rot(head, -0.03, 0, sin(c.t * 0.8) * 0.03);
      wag(c.t, c.dog ? 7 : 1.8, c.dog ? 0.4 : 0.22);
    },
  },
  work: {
    f: [1, 0, 0.15],
    p(c) {
      const a = c.wp;
      arms(-1.0, -0.24, -0.35);
      rot(armL, sin(a) * 0.34);
      rot(armR, -sin(a) * 0.34);
      rot(chest, 0.1 + abs(sin(a)) * 0.05, sin(a) * 0.09);
      mov(body, 0, -abs(sin(a)) * 0.014, 0.01);
      rot(head, 0.16, -sin(a) * 0.06, sin(a * 0.5) * 0.06);
      wag(c.t, c.dog ? 9 : 2.5, c.dog ? 0.45 : 0.25);
    },
  },
  towel: {
    f: [0, 0, 0.5],
    p(c) {
      const a = c.wp;
      arms(-1.3, -0.12, -0.25);
      rot(armL, sin(a) * 0.2, cos(a) * 0.3);
      rot(armR, -sin(a) * 0.2, cos(a) * 0.3);
      rot(chest, 0.06, sin(a) * 0.14, sin(a) * 0.05);
      mov(body, sin(a) * 0.016, abs(cos(a)) * 0.018, 0);
      rot(head, 0.04, -sin(a) * 0.08, sin(a) * 0.1);
      wag(c.t, 9, 0.4);
    },
  },
  pet: {
    f: [0, 0, 0.45],
    p(c) {
      const a = c.t * 4.6;
      rot(armR, -1.42 + sin(a) * 0.13, 0, 0.2 + cos(a) * 0.12);
      rot(foreR, -0.1 + sin(a) * 0.1);
      rot(armL, 0.05, 0, 0.12);
      rot(chest, 0.1, 0.1, 0);
      rot(head, 0.06, 0, 0.14 + sin(a * 0.5) * 0.03);
      wag(c.t, 8, 0.4);
    },
  },
  cheer: {
    f: [0, 0, 1],
    p(c) {
      const a = c.t * 8,
        u = abs(sin(a));
      arms(-0.35, 1.75 + sin(a * 2) * 0.16, 0, 0.35);
      mov(armL, 0.02, 0.05, 0.03);
      mov(armR, -0.02, 0.05, 0.03);
      mov(body, 0, u * 0.13, 0);
      scl(body, -0.05 * u + 0.04 * (1 - u), 0.07 * u - 0.07 * (1 - u), -0.05 * u + 0.04 * (1 - u));
      rot(legL, -0.25 * u, 0, 0.22 * u);
      rot(legR, -0.25 * u, 0, -0.22 * u);
      rot(head, -0.14, 0, sin(a) * 0.08);
      wag(c.t, 13, 0.6);
    },
  },
  wave: {
    f: [1, 0, 0.8],
    p(c) {
      const a = c.t * 8.5;
      mov(armR, -0.02, 0.04, 0.03);
      rot(armR, -0.95, 0, -1.4 + sin(a) * 0.16);
      rot(foreR, 0, 0, -0.3 + sin(a) * 0.42);
      rot(armL, 0.05, 0, 0.12);
      rot(body, 0, 0, -0.045);
      rot(head, -0.04, 0, 0.13);
      wag(c.t, 9, 0.5);
    },
  },
  dash: {
    f: [1, 0, 0.6],
    p(c) {
      rot(body, 0.3);
      rot(chest, 0.08);
      arms(0.85, 0.45, 0.1);
      rot(head, -0.3);
      ears(-0.4, 0);
      rot(t1, -0.3);
      rot(t2, -0.2);
    },
  },
  // Kiko's hip bump: hips out to the side where the other one is
  hip: {
    f: [1, 0, 1],
    p(c) {
      const s = c.side;
      mov(body, 0.12 * s, 0, 0);
      rot(body, 0.08, 0, 0.26 * s);
      rot(chest, 0, 0, -0.38 * s);
      rot(head, 0, 0, 0.05 * s);
      rot(legL, 0, 0, -0.16 * s);
      rot(legR, 0, 0, -0.16 * s);
      arms(-0.35, 0.3, -0.5);
      rot(t1, 0, 0.5 * s);
      ears(-0.15, 0.1);
    },
  },
};
/** Squash the hips only: whatever hangs on them keeps its shape. */
const rump = j => {
  scl(body, j * 0.6, -j, j * 0.4);
  mov(body, 0, -j * 0.06, 0);
  for (const b of [chest, legL, legR, t1]) scl(b, -j * 0.55, j, -j * 0.35);
};
const sit = (c, k = 1) => {
  const s = c.sp.pose;
  rot(body, c.sitP * k);
  mov(body, 0, s.sitY * k, 0);
  rot(legL, -(1.15 + c.sitP) * k, 0.22 * k);
  rot(legR, -(1.15 + c.sitP) * k, -0.22 * k);
  rot(armL, -c.sitP * 0.92 * k);
  rot(armR, -c.sitP * 0.92 * k);
  rot(head, -c.sitP * 0.82 * k);
  if (c.sp.piv.t2) {
    rot(t1, -c.sitP * 0.8 * k, 0.5 * k);
    rot(t2, 0.1 * k, 0.6 * k);
    rot(t3, -0.3 * k, 0.35 * k);
  }
};
const QUAD = {
  stand: {
    f: [1, 0, 0.12],
    p(c) {
      wag(c.t, 2.2, 0.2);
      rot(head, sin(c.t * 0.9) * 0.025, 0, sin(c.t * 0.63) * 0.05);
    },
  },
  sit: {
    f: [1, 0, 0.1],
    p(c) {
      sit(c);
      wag(c.t, 1.6, 0.16);
      rot(head, sin(c.t * 0.8) * 0.03, 0, sin(c.t * 0.55) * 0.07);
    },
  },
  soak: {
    f: [0, 1, 0.4],
    p(c) {
      sit(c, 1);
      rot(body, c.soakP - c.sitP);
      rot(head, c.sitP - c.soakP - 0.1, 0, sin(c.t * 0.8) * 0.06);
      mov(body, 0, c.sp.pose.soakY - c.sp.pose.sitY + sin(c.t * 1.3) * 0.012, 0);
      rot(armL, -0.55 + sin(c.t * 1.3) * 0.08, 0, 0.12);
      rot(armR, -0.55 - sin(c.t * 1.3) * 0.08, 0, -0.12);
      ears(-0.12, 0.1);
    },
  },
  doze: {
    f: [0, 1, 0.15],
    p(c) {
      const s = c.sp.pose,
        b = sin(c.t * 1.5);
      mov(body, 0, s.dozeY, 0);
      rot(body, 0.02);
      rot(legL, -1.35, 0.3);
      rot(legR, -1.35, -0.3);
      rot(armL, -1.4, 0.12);
      rot(armR, -1.4, -0.12);
      mov(head, 0, -0.07 + b * 0.006, 0.035);
      rot(head, 0.16 + b * 0.02, 0, 0.1);
      scl(chest, b * 0.02, b * 0.025, b * 0.012);
      ears(-0.28, 0.16);
      if (c.sp.piv.t2) {
        rot(t1, 0.2, 0.7);
        rot(t2, 0.2, 0.8);
        rot(t3, -0.35, 0.6);
      }
    },
  },
  towel: {
    f: [0, 0, 0.55],
    p(c) {
      const a = c.t * 5.2;
      sit(c);
      rot(body, 0, sin(a) * 0.06, sin(a) * 0.055);
      mov(body, sin(a) * 0.014, 0, 0.02);
      rot(head, -0.1, sin(a * 0.5) * 0.1, sin(a) * 0.13);
      ears(-0.1, 0.12 + sin(a) * 0.1);
      wag(c.t, 7, 0.3);
    },
  },
  pose: {
    f: [1, 0, 1],
    p(c) {
      sit(c);
      rot(head, -0.07, 0, 0.13 + sin(c.t * 1.6) * 0.03);
      wag(c.t, 6, 0.35);
      scl(body, 0.01, -0.012 * sin(c.t * 5), 0.01);
    },
  },
  wave: {
    f: [1, 0, 0.85],
    p(c) {
      const a = c.t * 8;
      sit(c);
      rot(body, -0.1, 0, 0.05);
      rot(armR, -2.0, 0, -0.85 + sin(a) * 0.3);
      mov(armR, -0.045, 0.07, 0.04);
      rot(head, 0.06, 0, 0.13);
      wag(c.t, 7, 0.35);
    },
  },
  pet: {
    f: [0, 0, 0.6],
    p(c) {
      const a = c.t * 3.2;
      sit(c, 0.6);
      rot(head, -0.16 + sin(a) * 0.04, 0, sin(a) * 0.1);
      mov(head, 0, 0.015, 0.01);
      ears(-0.3, 0.14);
      wag(c.t, 8, 0.4);
    },
  },
};
const dsit = (c, k = 1) => {
  const s = c.sp.pose;
  mov(body, 0, s.sitY * k, 0);
  rot(body, s.sitP * k);
  rot(head, -s.sitP * k);
  rot(legL, -1.2 * k);
  rot(legR, -1.2 * k);
};
const DUCKP = {
  stand: {
    f: [1, 0, 0.1],
    p(c) {
      rot(head, 0, 0, sin(c.t * 0.7) * 0.06);
      rot(t1, 0, sin(c.t * 6) * 0.12 * max(0, sin(c.t * 0.8)), 0);
    },
  },
  sit: {
    f: [1, 0, 0.08],
    p(c) {
      dsit(c);
      rot(head, 0, 0, sin(c.t * 0.55) * 0.08);
    },
  },
  soak: {
    f: [0, 1, 0.3],
    p(c) {
      dsit(c);
      mov(body, 0, c.sp.pose.soakY - c.sp.pose.sitY + sin(c.t * 1.4) * 0.014, 0);
      rot(body, sin(c.t * 1.1) * 0.03, 0, sin(c.t * 0.9) * 0.04);
      rot(head, -0.08, 0, sin(c.t * 0.8) * 0.07);
      rot(armL, 0, 0, 0.08);
      rot(armR, 0, 0, -0.08);
    },
  },
  doze: {
    f: [0, 1, 0.05],
    p(c) {
      const b = sin(c.t * 1.5);
      dsit(c);
      mov(body, 0, -0.01, 0);
      mov(head, 0, -0.075 + b * 0.005, -0.02);
      rot(head, 0.16, 0.28, 0.06);
      scl(chest, b * 0.02, b * 0.025, b * 0.01);
    },
  },
  towel: {
    f: [0, 0, 0.5],
    p(c) {
      const a = c.t * 5.4;
      dsit(c, 0.5);
      rot(body, 0, sin(a) * 0.07, sin(a) * 0.07);
      rot(head, -0.08, 0, -sin(a) * 0.13);
      const w = 0.3 + sin(a * 2) * 0.15;
      rot(armL, 0, 0, w);
      rot(armR, 0, 0, -w);
      rot(t1, 0, sin(a * 2) * 0.3, 0);
    },
  },
  pose: {
    f: [1, 0, 1],
    p(c) {
      const w = 0.55 + sin(c.t * 5) * 0.08;
      rot(head, -0.05, 0, 0.1);
      rot(armL, 0, 0, w);
      rot(armR, 0, 0, -w);
      rot(t1, 0, sin(c.t * 9) * 0.2, 0);
    },
  },
  wave: {
    f: [1, 0, 0.85],
    p(c) {
      rot(armR, 0, 0, -1.25 + sin(c.t * 9) * 0.4);
      rot(armL, 0, 0, 0.15);
      rot(body, 0, 0, 0.06);
      rot(head, 0, 0, 0.1);
    },
  },
  pet: {
    f: [0, 0, 0.5],
    p(c) {
      const a = c.t * 3.2;
      dsit(c, 0.35);
      rot(head, -0.12 + sin(a) * 0.04, 0, sin(a) * 0.1);
      rot(t1, 0, sin(c.t * 12) * 0.25, 0);
      rot(armL, 0, 0, 0.14);
      rot(armR, 0, 0, -0.14);
    },
  },
};

// ------------------------------------------------------------------ manners: how everybody who works here holds themselves. i = 0..1 idle amount, x = 0..1 excitement, s = 0..1 startled
const MOOD = {
  bee(c, i, x, s) {
    const k = sin(c.t * 5.2),
      tap = max(0, sin(c.t * 0.5));
    ears(-0.1 - 0.3 * s, -0.2 - 0.5 * s);
    rot(head, 0.05 + 0.05 * i, 0.1 * i * sin(c.t * 0.37), 0);
    rot(legR, -max(0, k) * 0.22 * i * tap);
    rot(t1, 0, k * 0.1);
    rot(t2, 0, sin(c.t * 5.2 - 0.8) * 0.28);
    rot(t3, 0, sin(c.t * 5.2 - 1.6) * 0.42);
    mov(body, 0, -0.03 * s, -0.02 * s);
    scl(body, 0.05 * s, -0.07 * s, 0.03 * s);
  },
  pj(c, i, x) {
    const a = c.t * 3.1,
      p = max(0, sin(c.t * 0.43)) ** 2 * i;
    rot(body, 0.05 * p, sin(a * 2.6) * 0.13 * p, sin(a) * 0.04 * i);
    mov(body, sin(a) * 0.012 * i, abs(sin(a)) * 0.014 * i, 0);
    rot(head, -0.03, 0, sin(c.t * 0.9) * 0.12 * i);
    wag(c.t, 5, 0.3 + 0.2 * x);
    ears(0.03, 0.04);
  },
  // pleased with everything, and in no hurry
  marmalade(c, i, x) {
    const a = sin(c.t * 0.8);
    rot(body, 0, 0, a * 0.03 * i);
    rot(head, 0.06 * i + max(0, sin(c.t * 0.31)) * 0.08 * i, 0, a * 0.07 * i);
    ears(-0.08, -0.06);
    rot(t3, 0, sin(c.t * 1.2) * 0.4);
    scl(chest, 0.012 * a * i, 0.01 * a * i, 0.014 * a * i);
    wag(c.t, 2, 0.1 + 0.25 * x);
  },
  // looks at her work from one side, then from the other
  patches(c, i, x) {
    const q = sin(c.t * 0.55);
    rot(head, 0.03, q * 0.22 * i, clamp(q * 3, -1, 1) * 0.11 * i);
    rot(t2, 0, sin(c.t * 2.2) * 0.2);
    rot(t3, 0, sin(c.t * 2.2 - 0.9) * 0.3);
    ears(0.05, 0.05 + 0.08 * x);
  },
  // hardly moves, and the tail writes slow letters
  juniper(c, i) {
    rot(head, -0.02, sin(c.t * 0.29) * 0.1 * i, 0);
    rot(t1, 0, sin(c.t * 0.9) * 0.16);
    rot(t2, 0, sin(c.t * 0.9 - 0.9) * 0.26);
    rot(t3, 0, sin(c.t * 0.9 - 1.8) * 0.4);
    ears(0.02, 0.06);
  },
  sunny(c, i, x) {
    const a = sin(c.t * 6.5);
    rot(body, 0, a * 0.07 * (0.4 + x) * i, 0);
    rot(head, -0.05, 0, sin(c.t * 1.1) * 0.1 * i);
    wag(c.t, 6.5, 0.35 + 0.3 * x);
  },
  // bounces on the spot: the legs are short, the day is not
  crumpet(c, i, x) {
    const u = abs(sin(c.t * 5));
    mov(body, 0, u * (0.014 + 0.02 * x) * i, 0);
    scl(body, -0.01 * u * i, 0.016 * u * i, 0);
    rot(body, 0, sin(c.t * 10) * 0.05 * i * (0.5 + x), 0);
    rot(head, -0.06, 0, sin(c.t * 1.3) * 0.08 * i);
    rot(t1, 0, sin(c.t * 14) * 0.4);
    ears(0.05, 0.02);
  },
  koda(c, i, x) {
    const q = sin(c.t * 0.47);
    rot(head, -0.03, 0, clamp(q * 4, -1, 1) * 0.14 * i);
    rot(t1, 0, 0, sin(c.t * 4) * 0.12);
    wag(c.t, 4, 0.14 + 0.25 * x);
    ears(0.04, 0.03);
  },
  cocoa(c, i, x) {
    const a = c.t * 5.5;
    rot(body, 0, sin(a) * 0.05 * i, 0);
    rot(head, 0.02, 0, sin(c.t * 0.7) * 0.06 * i);
    rot(t1, 0, sin(a) * (0.3 + 0.3 * x));
    rot(t2, 0, sin(a - 0.4) * 0.25);
  },
  // counts heads
  ranger(c, i) {
    const q = clamp(sin(c.t * 0.6) * 2.2, -1, 1);
    rot(head, -0.03, q * 0.3 * i, 0);
    rot(chest, -0.03 * i, q * 0.05 * i, 0);
    rot(t1, 0, sin(c.t * 2.6) * 0.16);
    rot(earL, 0.05, 0, -0.06 + 0.1 * max(0, q) * i);
    rot(earR, 0.05, 0, 0.06 + 0.1 * min(0, q) * i);
  },
  kiko(c, i, x) {
    const a = c.t * 4.4,
      u = abs(sin(a));
    mov(body, 0, u * (0.022 * i + 0.02 * x * i), 0);
    scl(body, -0.012 * u * i, 0.02 * u * i, 0);
    rot(head, -0.06, 0, sin(a * 0.5) * 0.07 * i);
    ears(0.06, 0.05);
    wag(c.t, 6, 0.32 + 0.3 * x);
    rot(t1, 0.12 + 0.18 * x);
    const q = 0.22 * x + sin(c.t * 31) * 0.012 * x;
    scl(t1, q * 0.3, q * 0.3, q * 0.3);
    scl(t2, q * 0.7, q * 0.7, q);
    scl(t3, q * 0.3, q * 0.3, q);
  },
};

// ------------------------------------------------------------------ locomotion, layered over the pose. w = 0..1 amount, p = phase in radians (2pi = one full stride)
const GAIT = {
  staff: {
    k: 5.4,
    f(c, w, p) {
      const s = sin(p),
        u = abs(s),
        free = 1 - c.busy;
      rot(legL, s * 0.72 * w);
      rot(legR, -s * 0.72 * w);
      rot(armL, -s * 0.6 * w * free, 0, 0.1 * w * free);
      rot(armR, s * 0.6 * w * free, 0, -0.1 * w * free);
      mov(body, 0, (1 - u) * 0.062 * w, 0);
      mov(legL, 0, max(0, cos(p)) * 0.05 * w, 0);
      mov(legR, 0, max(0, -cos(p)) * 0.05 * w, 0);
      scl(body, (u - 0.5) * 0.05 * w, (0.5 - u) * 0.075 * w, (u - 0.5) * 0.05 * w);
      rot(body, 0.07 * w, s * 0.07 * w, s * 0.045 * w);
      rot(chest, 0, -s * 0.1 * w, 0);
      rot(head, -0.05 * w, s * 0.04 * w, -s * 0.05 * w);
    },
  },
  // the same walk with the hips in it: out over the paw he stands on, shoulders level
  sway: {
    k: 5.4,
    f(c, w, p) {
      const s = sin(p),
        h = cos(p),
        u = abs(s),
        free = 1 - c.busy;
      rot(legL, s * 0.58 * w, 0, h * 0.13 * w);
      rot(legR, -s * 0.58 * w, 0, h * 0.13 * w);
      rot(armL, -s * 0.5 * w * free, 0, 0.12 * w * free);
      rot(armR, s * 0.5 * w * free, 0, -0.12 * w * free);
      mov(legL, 0, max(0, h) * 0.05 * w, 0);
      mov(legR, 0, max(0, -h) * 0.05 * w, 0);
      mov(body, -h * 0.04 * w, (1 - u) * 0.05 * w, 0);
      rot(body, 0.06 * w, s * 0.12 * w, -h * 0.15 * w);
      rump((0.5 - u) * 0.07 * w);
      rot(chest, 0, -s * 0.15 * w, h * 0.16 * w);
      rot(head, -0.05 * w, s * 0.04 * w, -h * 0.02 * w);
      rot(t1, 0, -h * 0.3 * w);
      rot(t2, 0, -s * 0.2 * w);
    },
  },
  trot: {
    k: 8.6,
    f(c, w, p) {
      const s = sin(p),
        u = abs(s);
      rot(armL, s * 0.62 * w);
      rot(legR, s * 0.62 * w);
      rot(armR, -s * 0.62 * w);
      rot(legL, -s * 0.62 * w);
      mov(body, 0, (1 - u) * 0.045 * w, 0);
      mov(armL, 0, max(0, -cos(p)) * 0.03 * w, 0);
      mov(legR, 0, max(0, -cos(p)) * 0.03 * w, 0);
      mov(armR, 0, max(0, cos(p)) * 0.03 * w, 0);
      mov(legL, 0, max(0, cos(p)) * 0.03 * w, 0);
      scl(body, (u - 0.5) * 0.04 * w, (0.5 - u) * 0.065 * w, 0);
      rot(body, cos(p * 2) * 0.025 * w, 0, s * 0.05 * w);
      rot(head, -cos(p * 2) * 0.04 * w, 0, -s * 0.05 * w);
      rot(t1, -0.12 * w, s * 0.22 * w);
      rot(t2, 0, s * 0.2 * w);
      rot(t3, 0, cos(p) * 0.2 * w);
    },
  },
  plod: {
    k: 6.4,
    f(c, w, p) {
      const s = sin(p),
        q = sin(p + 1.35);
      rot(armL, s * 0.5 * w);
      rot(armR, -s * 0.5 * w);
      rot(legL, q * 0.5 * w);
      rot(legR, -q * 0.5 * w);
      mov(armL, 0, max(0, -cos(p)) * 0.028 * w, 0);
      mov(armR, 0, max(0, cos(p)) * 0.028 * w, 0);
      mov(legL, 0, max(0, -cos(p + 1.35)) * 0.028 * w, 0);
      mov(legR, 0, max(0, cos(p + 1.35)) * 0.028 * w, 0);
      mov(body, 0, (1 - abs(s)) * 0.024 * w, 0);
      rot(body, 0, q * 0.045 * w, s * 0.04 * w);
      rot(chest, 0, -q * 0.07 * w, 0);
      rot(head, 0.03 + sin(p * 2) * 0.05 * w, 0, -s * 0.03 * w);
    },
  },
  hop: {
    k: 9.4,
    f(c, w, p) {
      const u = max(0, sin(p)),
        a = p % (2 * PI),
        air = a < PI ? 1 : 0,
        g = air ? 0 : sin(a - PI);
      mov(body, 0, u * 0.2 * w, 0);
      rot(body, -cos(p) * 0.22 * w * air);
      rot(head, cos(p) * 0.16 * w * air + g * 0.1 * w);
      rot(legL, cos(p) * 0.85 * w * air - g * 0.15 * w);
      rot(legR, cos(p) * 0.85 * w * air - g * 0.15 * w);
      rot(armL, -cos(p) * 0.7 * w * air);
      rot(armR, -cos(p) * 0.7 * w * air);
      scl(body, g * 0.075 * w - u * 0.03 * w, u * 0.06 * w - g * 0.13 * w, u * 0.05 * w + g * 0.05 * w);
    },
  },
  waddle: {
    k: 9.5,
    f(c, w, p) {
      const s = sin(p),
        u = abs(s);
      rot(legL, cos(p) * 0.7 * w);
      rot(legR, -cos(p) * 0.7 * w);
      mov(legL, 0, max(0, -s) * 0.05 * w, 0);
      mov(legR, 0, max(0, s) * 0.05 * w, 0);
      rot(body, 0.02 * w, cos(p) * 0.1 * w, -s * 0.15 * w);
      mov(body, -s * 0.022 * w, u * 0.022 * w, 0);
      rot(head, 0, -cos(p) * 0.08 * w, s * 0.13 * w);
      mov(head, 0, 0, sin(p * 2) * 0.018 * w);
      rot(t1, 0, -s * 0.35 * w, 0);
      rot(armL, 0, 0, (0.14 + u * 0.1) * w);
      rot(armR, 0, 0, -(0.14 + u * 0.1) * w);
    },
  },
};

// ------------------------------------------------------------------ character
const _e = new THREE.Euler(),
  _q = new THREE.Quaternion(),
  _r = new THREE.Quaternion(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _v2 = new THREE.Vector2(),
  _m = new THREE.Matrix4(),
  _I = new THREE.Matrix4();

let serial = 0;
const RESTL = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, -0.62)),
  RESTR = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, 0.62)), // modelled arm -> hanging arm
  WIDE = [-0.36, 0.36].map(z => new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.2, 0, z))); // and round wide hips

function make(L, coat, apronColor, who) {
  const sp = L.sp,
    info = sp.coats[coat],
    staff = sp.kind === 'staff',
    P = staff ? STAFF : sp.kind === 'duck' ? DUCKP : QUAD,
    names = Object.keys(P),
    wide = sp.o?.rump, // hips wide enough to have a life of their own
    gait = GAIT[wide ? 'sway' : staff ? 'staff' : sp.gait],
    piv = L.piv;
  const group = new THREE.Group();
  group.name = L.key;
  if (sp.size) group.scale.setScalar(sp.size);
  const uB = new Float32Array(NB * 16);
  for (let i = 0; i < NB; i++) _I.toArray(uB, i * 16);
  const U = {
    uB: { value: uB },
    uN: { value: 16 },
    uWet: { value: 0 },
    uFluff: { value: 0 },
    uWool: { value: sp.wool ? 1 : 0 },
    uTime: { value: 0 },
    uWind: { value: new THREE.Vector3() },
    uFur: { value: TEX },
    uHappy: { value: 0.3 },
    uDens: { value: sp.dens || 7.5 },
    uLong: { value: RICH.on && !sp.wool && sp.kind !== 'duck' ? 1.6 : 1 },
    uCheek: { value: L.face.cheek },
    uBlush: { value: new THREE.Color().fromArray(col(info.blush || '#fff')) },
    uFace: { value: new THREE.Vector4(1, 0, 0.1, 0) },
    uSlant: { value: 0.1 },
    uLid: { value: new THREE.Color().fromArray(col(info.B)).lerp(new THREE.Color().fromArray(col(info.A)), 0.5) },
    uApron: { value: new THREE.Color(apronColor || '#ff7a6b') },
  };

  if (sp.real) {
    const c3 = h => new THREE.Color().fromArray(col(h)),
      e = catEyes(sp);
    Object.assign(U, {
      uPaw: { value: new THREE.Vector2(sp.o.paw, sp.o.foot) },
      uDens: { value: 20 },
      uStray: { value: info.stray },
      uTip: { value: c3(info.tip) },
      uPuff: { value: 0 },
      uEyeC: { value: e.map(q => new THREE.Vector4(q.c.x, q.c.y, q.c.z, q.r)) },
      uEyeX: { value: e.map(q => q.X) },
      uEyeY: { value: e.map(q => q.Y) },
      uEyeN: { value: e.map(q => q.N) },
      uLidP: { value: new THREE.Vector4(sp.eyes.up, sp.eyes.lo, sp.eyes.tilt, sp.eyes.slant) },
      uGaze: { value: new THREE.Vector2() },
      uPx: { value: 500 },
      uPupil: { value: sp.eyes.pupil },
      uIris: { value: info.iris.map(c3) },
      uRim: { value: c3(info.rim) },
    });
  }
  // What these are made of is shared with every other animal of the kind, so they cannot be thrown away one by one.
  // They wait for the next animal that looks the same: otherwise every change of staff would leave some behind on the graphics card
  const worn = [];
  const wear = (kind, attrs, coats) => {
    const free = ((L.bodies ||= {})[kind + coat] ||= []);
    let q = free.pop();
    if (!q) {
      q = new THREE.InstancedBufferGeometry();
      q.setIndex(attrs.index);
      for (const k in attrs) if (k !== 'index') q.setAttribute(k, attrs[k]);
      for (const k in coats) q.setAttribute(k, coats[k]);
      q.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 1.5);
    }
    q.instanceCount = 16;
    worn.push([free, q]);
    return q;
  };
  const g = wear('', L.attrs, coatOf(L, coat));
  const fur = new THREE.Mesh(g, sp.real ? catFurMaterial(U, Q > 0) : furMaterial(TEX, U, Q > 0));
  fur.castShadow = fur.receiveShadow = true;
  fur.customDepthMaterial = sp.real ? catDepthMaterial(U) : furDepthMaterial(U);
  let geoLo = g,
    geoHi = null;
  if (L.hi) geoHi = wear('hi ', L.hiAttrs, L.hiCoat);
  if (L.far) wearPlain();
  /** The plainer body for when this guest is small on screen. */
  function wearPlain() {
    geoHi = g;
    geoLo = wear('far ', L.far.attrs, L.far.coats[coat]);
  }
  const face = new THREE.Mesh(faceOf(L, coat), sp.real ? catFaceMaterial(U) : faceMaterial(U));
  face.matrixAutoUpdate = false;
  face.receiveShadow = false;
  group.add(fur, face);
  let apron = null;
  if (staff) {
    apron = new THREE.Mesh(L.apron, apronMaterial(U));
    apron.receiveShadow = true;
    group.add(apron);
  }
  const tufts = L.earHair?.map(q => {
    const m = new THREE.Mesh(q, hairMaterial(U));
    m.matrixAutoUpdate = false;
    m.receiveShadow = true;
    group.add(m);
    return m;
  });
  const brush = L.tailHair && new THREE.Mesh(L.tailHair, hairMaterial(U));
  if (brush) {
    brush.matrixAutoUpdate = false;
    brush.receiveShadow = true;
    group.add(brush);
  }
  const headO = new THREE.Object3D();
  headO.matrixAutoUpdate = false;
  headO.userData.radius = L.crownR;
  group.add(headO);
  const hands = staff ? new THREE.Object3D() : null;
  if (hands) {
    hands.matrixAutoUpdate = false;
    group.add(hands);
  }

  // the top of wide hips: a towel lies there, and it goes where they go
  const back = wide ? new THREE.Object3D() : null;
  if (back) {
    back.matrixAutoUpdate = false;
    group.add(back);
  }
  // a guest's neck: what hangs there turns with the chest, as the head turns above it
  const neck = staff ? null : new THREE.Object3D();
  if (neck) {
    neck.matrixAutoUpdate = false;
    group.add(neck);
  }

  const flair = who && createFlair(who);
  if (flair) {
    flair.position.y = -0.02; // a hat sits on the head, not on the ends of the fur
    headO.add(flair);
  }

  const seed = (serial++ * 2.399) % 6.28;
  const S = {
    phase: 0,
    walk: 0,
    yaw: 0,
    pitch: 0,
    eo: 1,
    sl: 0,
    sm: 0.1,
    blink: 1 + seed * 0.5,
    bk: 0,
    ex: 0,
    exv: 0,
    ez: 0,
    ezv: 0,
    ty: 0,
    tyv: 0,
    py: 0,
    ry: 0,
    first: true,
    hy: 0,
    camUp: 0,
    camYaw: 0,
    exc: 0,
    eek: 0,
    px: 0,
    gx: 0,
    gy: 0,
    gt: 0,
    tx: 0,
    ty2: 0,
    jig: 0, // how far the rump is squashed just now, and how fast that changes
    jigv: 0,
    was: 0,
    wig: 0,
    load: 0,
    sat: 0,
  };
  const shellBase = [8, 11, 12, 15][Q],
    shellMax = [14, 24, 32, 44][Q];
  fur.onBeforeRender = (r, sc, cam) => {
    // more shells the bigger we are on screen
    r.getDrawingBufferSize(_v2);
    _p.setFromMatrixPosition(group.matrixWorld).sub(_s.setFromMatrixPosition(cam.matrixWorld));
    const px = (cam.projectionMatrix.elements[5] * _v2.y * 0.5) / max(0.5, _p.length());
    S.px = px;
    if (U.uPx) U.uPx.value = px;
    _p.negate();
    S.camUp = Math.atan2(_p.y, Math.hypot(_p.x, _p.z));
    S.camYaw = Math.atan2(_p.x, _p.z);
    if (sp.real) {
      const k = clamp((px - 60) / 700, 0, 1),
        n = Math.round([10, 14, 16, 18][Q] + ([14, 30, 40, 48][Q] - [10, 14, 16, 18][Q]) * Math.sqrt(k) * thrift);
      U.uN.value = n;
      U.uDens.value = 10 + 11 * k;
      fur.geometry.instanceCount = n;
      return;
    }
    const n = Math.round(
      (shellBase + (shellMax - shellBase) * clamp((px - 90) / 420, 0, 1)) *
        (crowd + (1 - crowd) * clamp((px - 230) / 200, 0, 1)) *
        (1 + 0.4 * U.uFluff.value) *
        (1 - 0.3 * U.uWet.value),
    );
    U.uN.value = n;
    if (RICH.on) U.uDens.value = (sp.dens || 7.5) * (1 + 0.75 * clamp((px - 90) / 420, 0, 1));
    fur.geometry.instanceCount = n;
  };
  fur.onBeforeShadow = () => {
    fur.geometry.instanceCount = 1;
  };

  const M = [];
  for (let i = 0; i < NB; i++) M.push(new THREE.Matrix4());
  const W = new Float32Array(names.length);
  W[0] = 1;
  const c = { t: 0, wp: 0, busy: 0, sp, dog: !!sp.dog, sitP: 0, soakP: 0, side: 1 };
  if (sp.kind === 'quad') {
    c.sitP = -Math.asin(min(0.95, (-sp.pose.sitY + 0.015) / (sp.piv.armL[2] - sp.piv.body[2]))) + (sp.pose.sitX || 0);
    c.soakP = min(c.sitP, -0.62);
  }

  /** Stopping, landing and sitting down all end in a soft bounce; the wiggle is what comes before a leap. */
  function hips(dt, st, speed) {
    if (S.was - speed > 0.05) S.jigv += min(1.6, (S.was - speed) * 0.55);
    S.was += (speed - S.was) * (1 - exp(-dt * 14));
    const seat = st.pose === 'hip' ? 1 : 0;
    if (seat !== S.sat) S.jigv += 1.7;
    S.sat = seat;
    if (st.landed) S.jigv += 2.2;
    for (let i = 0; i < 2; i++) {
      S.jigv += (-S.jig * 210 - S.jigv * 9) * (dt / 2);
      S.jig += S.jigv * (dt / 2);
    }
    rump(clamp(S.jig, -0.12, 0.16));
    S.wig += ((st.wiggle || 0) - S.wig) * (1 - exp(-dt * 7));
    const k = S.wig * (0.55 + 0.45 * sin(c.t * 2.3)),
      a = sin(c.t * 15);
    if (k < 0.01) return;
    // front down, seat up, and side to side
    mov(body, a * 0.032 * k, -0.02 * k, -0.03 * k);
    rot(body, 0.2 * k, a * 0.12 * k, a * 0.13 * k);
    rot(chest, -0.03 * k, -a * 0.1 * k, -a * 0.13 * k);
    rot(head, -0.16 * k);
    for (const l of [legL, legR]) rot(l, -0.2 * k, 0, -a * 0.13 * k);
    rot(t1, 0, -a * 0.25 * k);
  }

  function update(dt, st) {
    dt = clamp(dt || 0, 0, 0.05);
    const pose = P[st.pose] ? st.pose : 'stand',
      speed = st.speed || 0;
    c.t = (st.t || 0) + seed;
    c.side = st.side || 1;
    c.wp = st.workPhase ? st.workPhase : c.t * 7.5;
    let sum = 0;
    const kb = S.first ? 1 : 1 - exp(-dt * 8.5);
    for (let i = 0; i < names.length; i++) {
      W[i] += ((names[i] === pose ? 1 : 0) - W[i]) * kb;
      if (W[i] < 0.002 && names[i] !== pose) W[i] = 0;
      sum += W[i];
    }
    S.walk += (clamp(speed / 1.1, 0, 1) - S.walk) * (1 - exp(-dt * 11));
    if (S.walk < 0.004) S.walk = 0;
    c.busy = 0;
    T.fill(0);
    let fo = 0,
      fs = 0,
      fm = 0;
    for (let i = 0; i < names.length; i++) {
      const w = W[i] / sum;
      if (!w) continue;
      const ps = P[names[i]];
      O.fill(0);
      ps.p(c);
      for (let k = 0; k < O.length; k++) T[k] += O[k] * w;
      fo += ps.f[0] * w;
      fs += ps.f[1] * w;
      fm += ps.f[2] * w;
      if (i) c.busy += w;
    }
    O.set(T);
    S.phase += speed * gait.k * dt * (staff ? 1 : 1.05);
    if (S.walk) gait.f(c, S.walk, S.phase);
    else if (speed === 0) S.phase = 0;
    if (sp.mood) {
      S.exc += ((st.excited || 0) - S.exc) * (1 - exp(-dt * (st.excited ? 9 : 1.6)));
      S.eek += ((st.startled || 0) - S.eek) * (1 - exp(-dt * (st.startled ? 16 : 3)));
      MOOD[sp.mood](c, (W[0] / sum) * (1 - S.walk), S.exc, S.eek);
    }
    if (wide) hips(dt, st, speed);
    const br = sin(c.t * 2.1);
    scl(chest, br * 0.008, br * 0.012, br * 0.012);
    scl(head, -br * 0.004, -br * 0.006, 0);

    // look-at
    let ty = 0,
      tp = 0;
    if (st.look) {
      const dx = st.look.x - group.position.x,
        dz = st.look.z - group.position.z;
      let a = Math.atan2(dx, dz) - group.rotation.y;
      a = Math.atan2(sin(a), cos(a));
      if (abs(a) < 2.3) {
        ty = clamp(a, -0.85, 0.85);
        tp = clamp(-Math.atan2(st.look.y - group.position.y - S.hy, max(0.4, sqrt(dx * dx + dz * dz))), -0.55, 0.4);
      }
    }
    const kl = 1 - exp(-dt * 7);
    S.yaw += (ty - S.yaw) * kl;
    S.pitch += (tp - S.pitch) * kl;
    rot(
      head,
      S.pitch - clamp(S.camUp - 0.25, 0, 0.8) * 0.55 * max(0, cos(S.camYaw - group.rotation.y - S.yaw)),
      S.yaw * 0.82,
      0,
    ); // chins up a little towards a high camera so faces always read
    rot(chest, 0, S.yaw * 0.18, 0);

    const lift = (sp.pose?.lift ?? 0.02) * (st.fluff || 0);
    mov(head, 0, lift, lift * 0.7); // make room for the floof

    // springy ears and tail
    let turn = group.rotation.y - S.ry;
    turn = Math.atan2(sin(turn), cos(turn)) / max(dt, 0.001);
    S.ry = group.rotation.y;
    const hy = group.position.y + S.hy;
    let vy = (hy - S.py) / max(dt, 0.001);
    S.py = hy;
    if (S.first || dt === 0) {
      vy = 0;
      turn = 0;
    }
    vy = clamp(vy, -3, 3);
    turn = clamp(turn, -8, 8);
    const sub = dt / 2;
    for (let i = 0; i < 2; i++) {
      S.exv += ((-vy * 0.28 - S.ex) * 190 - S.exv * 11) * sub;
      S.ex += S.exv * sub;
      S.ezv += ((vy * 0.2 - S.ez) * 170 - S.ezv * 10) * sub;
      S.ez += S.ezv * sub;
      S.tyv += ((-turn * 0.1 - S.ty) * 70 - S.tyv * 8) * sub;
      S.ty += S.tyv * sub;
    }
    const ef = sp.earFlop ?? 1;
    rot(earL, S.ex * 0.8 * ef - speed * 0.05 * ef, 0, S.ez * ef);
    rot(earR, S.ex * 0.8 * ef - speed * 0.05 * ef, 0, -S.ez * ef);
    rot(t1, S.ex * 0.3, S.ty * 0.6);
    rot(t2, S.ex * 0.3, S.ty * 0.7);
    rot(t3, S.ex * 0.4, S.ty * 0.7);
    if (wide) {
      // somebody is sitting there: the tail goes round to the side
      S.load += ((st.load || 0) - S.load) * (1 - exp(-dt * 9));
      rot(t1, -0.5 * S.load, 0.3 * S.load, 1.75 * S.load);
      rot(t2, 0, 0, -0.5 * S.load);
    }
    // tiny ear flicks
    const fl = max(0, sin(c.t * 1.13 + seed) - 0.985) * 60;
    rot(earL, 0, 0, sin(c.t * 40) * 0.12 * fl);

    for (let i = 0; i < NB; i++) {
      const o = i * 9,
        k = i * 3,
        q = PARENT[i];
      _e.set(O[o], O[o + 1], O[o + 2]);
      _q.setFromEuler(_e);
      if (staff && (i === armL || i === armR)) {
        const r = i === armL ? RESTL : RESTR;
        // round wide hips at rest, and as close to the body as anybody's once they go up
        _q.multiply(wide ? _r.slerpQuaternions(WIDE[+(i === armR)], r, min(1, abs(O[o + 2]) * 1.4)) : r);
      }
      _p.set(piv[k] + O[o + 3], piv[k + 1] + O[o + 4], piv[k + 2] + O[o + 5]);
      if (q >= 0) {
        _p.x -= piv[q * 3];
        _p.y -= piv[q * 3 + 1];
        _p.z -= piv[q * 3 + 2];
      }
      _s.set(1 + O[o + 6], 1 + O[o + 7], 1 + O[o + 8]);
      M[i].compose(_p, _q, _s);
      if (q >= 0) M[i].premultiply(M[q]);
      _m.makeTranslation(-piv[k], -piv[k + 1], -piv[k + 2]).premultiply(M[i]);
      _m.toArray(uB, i * 16);
      if (i === head) {
        face.matrix.copy(_m);
        face.matrixWorldNeedsUpdate = true;
        headO.matrix.copy(_m).multiply(_I.makeTranslation(L.crown.x, L.crown.y, L.crown.z));
        headO.matrixWorldNeedsUpdate = true;
        S.hy = M[i].elements[13];
      } else if (brush && i === t3) {
        brush.matrix.copy(_m);
        brush.matrixWorldNeedsUpdate = true;
      } else if (tufts && (i === earL || i === earR)) {
        const m = tufts[i === earL ? 0 : 1];
        m.matrix.copy(_m);
        m.matrixWorldNeedsUpdate = true;
      } else if (i === body && back) {
        back.matrix.copy(_m).multiply(_I.makeTranslation(0, 0.46, -0.25));
        back.matrixWorldNeedsUpdate = true;
      } else if (i === chest && hands) {
        hands.matrix.copy(_m).multiply(_I.makeTranslation(0, 0.335, 0.37));
        hands.matrixWorldNeedsUpdate = true;
      } else if (i === chest && neck) {
        const h = head * 3;
        neck.matrix.copy(_m).multiply(_I.makeTranslation(piv[h], piv[h + 1], piv[h + 2]));
        neck.matrixWorldNeedsUpdate = true;
      }
    }
    // face
    S.blink -= dt;
    if (S.blink < 0) {
      S.blink = 2.2 + (sin(c.t * 91.7) * 0.5 + 0.5) * 3.4;
      S.bk = 0.17;
    }
    S.bk = max(0, S.bk - dt);
    const bl = S.bk > 0 ? 1 - sin((1 - S.bk / 0.17) * PI) : 1,
      happy = st.happy ?? 0.5;
    const kf = S.first ? 1 : 1 - exp(-dt * 16);
    S.eo += (fo - S.eo) * kf;
    S.sl += ((sp.gloom ? 1 : fs) - S.sl) * kf;
    S.sm += ((sp.gloom ? 0 : clamp(fm + (happy - 0.5) * 0.35 + (sp.sunny || 0), 0, 1)) - S.sm) * kf * 0.6;
    if (sp.real) {
      // eyes: soft blinks, little glances, pupils that open wide when something is exciting or alarming
      S.gt -= dt;
      if (S.gt < 0) {
        S.gt = 0.7 + (sin(c.t * 57.3) * 0.5 + 0.5) * 2.6;
        S.tx = sin(c.t * 33.1) * 0.13;
        S.ty2 = sin(c.t * 71.7) * 0.06;
      }
      const kg = 1 - exp(-dt * 26);
      S.gx += (S.tx + clamp(ty - S.yaw, -0.5, 0.5) * 0.3 - S.gx) * kg;
      S.gy += (S.ty2 - 0.04 - S.gy) * kg;
      U.uGaze.value.set(S.gx, S.gy);
      U.uFace.value.set(clamp((0.66 + 0.34 * S.eo) * bl, 0, 1), 0, S.sm, 0);
      /* happy cats squint, they only shut their eyes to blink */ U.uPupil.value +=
        (clamp(sp.eyes.pupil + 0.3 * S.exc + 0.45 * S.eek, 0, 1) - U.uPupil.value) * (1 - exp(-dt * 6));
      U.uPuff.value = (sp.o.tail.r > 0.05 ? 0.55 : 0.15) * S.exc + 0.5 * S.eek;
      if (geoHi) {
        const want = S.px > (fur.geometry === geoHi ? 190 : 230) ? geoHi : geoLo;
        if (fur.geometry !== want) fur.geometry = want;
      }
    } else {
      if (L.far && !geoHi) wearPlain(); // made before there was a crowd
      if (geoHi) {
        const want = crowd === 1 || !S.px || S.px > (fur.geometry === geoHi ? 230 : 270) ? geoHi : geoLo;
        if (fur.geometry !== want) fur.geometry = want;
      }
      U.uFace.value.set(
        S.eo > 0.5 ? max(0.02, min((S.eo - 0.5) * 2, 1) * bl) : 0,
        S.eo > 0.5 && bl < 0.5 ? 1 : S.sl,
        S.sm,
        sp.face.lid ? sp.face.lid * (1 - 0.45 * S.sm) : 0,
      );
    }
    U.uWet.value = clamp(st.wet || 0, 0, 1);
    U.uFluff.value = clamp(st.fluff || 0, 0, 1);
    U.uHappy.value = happy;
    U.uTime.value = c.t;
    U.uWind.value.set(clamp(-turn * 0.05, -0.35, 0.35), clamp(-vy * 0.12, -0.3, 0.3), clamp(-speed * 0.09, -0.4, 0));
    fur.material.uniformsNeedUpdate =
      face.material.uniformsNeedUpdate =
      fur.customDepthMaterial.uniformsNeedUpdate =
        true;
    if (apron) apron.material.uniformsNeedUpdate = true;
    S.first = false;
  }
  const api = {
    group,
    height: sp.height,
    head: headO,
    hands,
    back,
    neck,
    update,
    meshes: { fur, face, apron },
    dispose() {
      group.removeFromParent();
      fur.material.dispose();
      fur.customDepthMaterial.dispose();
      face.material.dispose();
      apron?.material.dispose();
      tufts?.forEach(m => m.material.dispose());
      brush?.material.dispose();
      for (const [free, q] of worn.splice(0)) free.push(q);
    },
  }; // baked geometry stays shared
  if (staff) api.setApron = v => U.uApron.value.set(v);
  if (!staff && L.waterline === undefined) {
    update(0, { pose: 'soak', t: 0 });
    L.waterline = S.hy - 0.05;
    S.first = true;
    W.fill(0);
    W[0] = 1;
  }
  api.waterline = L.waterline; // guests: height above the group origin where the bath water should sit in 'soak'
  update(0, { pose: 'stand', speed: 0, t: 0 });
  S.first = true;
  return api;
}
export const createGuest = (species, variant = 0) => make(lib(species), variant % 3);
const STAFF_NAMES = {
  cat: ['marmalade', null, 'patches', 'juniper'],
  dog: ['sunny', 'crumpet', 'koda', 'cocoa', 'ranger'],
};
export const createStaff = (kind, coat = 0, apronColor = '#ff7a6b') => {
  const who = CREW[kind] ? kind : STAFF_NAMES[kind][coat];
  return make(lib(who), 0, apronColor, who);
};
export const _debug = () =>
  Object.fromEntries(Object.entries(LIB).map(([k, l]) => [k, l.hi ? [l.bk.tri, l.hi.tri] : l.bk.tri]));
