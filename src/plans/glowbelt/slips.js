// The order slips: a little paper with a guest's face for everything they still want from the kitchen. It hangs on the box where
// the herb or flower grows, goes along with whatever is being made for them, over the canal too, and ends where they are.
import * as THREE from 'three';
import { LEVEL as L } from '../../level.js';
import { SPECIES } from '../../sim/numbers.js';
import { orders } from './plan.js';

const MANY = 16,
  VARIANTS = 3,
  KINDS = Object.keys(SPECIES),
  CW = 128,
  CH = 160, // one slip on the sheet
  WIDE = 0.68,
  TALL = (WIDE * CH) / CW,
  FRONT = 0.42; // how far in front of a box or bowl it hangs
/** All the slips on one sheet, five kinds of guest by three coats. Faces come from the cards on the screen, once they are painted. */
function sheet() {
  const cv = document.createElement('canvas');
  cv.width = CW * KINDS.length;
  cv.height = CH * VARIANTS;
  const g = cv.getContext('2d'),
    map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const paper = (k, v, face) => {
    g.save();
    g.translate(k * CW, v * CH);
    g.clearRect(0, 0, CW, CH);
    g.beginPath(); // a slip with a torn lower edge
    g.roundRect(7, 7, CW - 14, CH - 26, 12);
    g.fillStyle = '#fffaf0';
    g.strokeStyle = '#4a2c22';
    g.lineWidth = 6;
    g.stroke();
    g.fill();
    g.beginPath();
    g.moveTo(10, CH - 26);
    for (let i = 0; i <= 6; i++) g.lineTo(10 + (i * (CW - 20)) / 6, CH - (i % 2 ? 8 : 24));
    g.lineTo(CW - 10, CH - 40);
    g.lineTo(10, CH - 40);
    g.fill();
    g.strokeStyle = '#e2c9a8';
    g.lineWidth = 5;
    g.lineCap = 'round';
    for (const [x0, x1, y] of [
      [30, 98, 126],
      [30, 74, 138],
    ]) {
      // prettier-ignore
      g.beginPath();
      g.moveTo(x0, y);
      g.lineTo(x1, y);
      g.stroke();
    }
    g.beginPath();
    g.arc(CW / 2, 64, 47, 0, 7);
    g.fillStyle = '#a6e0dc';
    g.fill();
    if (face) {
      g.save();
      g.clip();
      g.drawImage(face, CW / 2 - 50, 14, 100, 100);
      g.restore();
    }
    g.strokeStyle = '#4a2c22';
    g.lineWidth = 4;
    g.stroke();
    g.beginPath(); // the pin
    g.arc(CW / 2, 13, 8, 0, 7);
    g.fillStyle = '#ff7a6b';
    g.fill();
    g.stroke();
    g.restore();
  };
  KINDS.forEach((_, k) => {
    for (let v = 0; v < VARIANTS; v++) paper(k, v);
  });
  let asked = false;
  return {
    map,
    faces(portraits) {
      if (asked || !portraits[KINDS[0] + 0]) return;
      asked = true;
      KINDS.forEach((sp, k) => {
        for (let v = 0; v < VARIANTS; v++) {
          const im = new Image();
          im.onload = () => {
            paper(k, v, im);
            map.needsUpdate = true;
          };
          im.src = portraits[sp + v];
        }
      });
    },
  };
}
let shared = null; // the sheet stays: the faces are the same all day, in every garden
export function createSlips(root, { ui, fx }) {
  shared ||= sheet();
  const g = new THREE.PlaneGeometry(WIDE, TALL).translate(0, -TALL / 2, 0),
    aFace = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 2), 2),
    mat = new THREE.MeshBasicMaterial({ map: shared.map, color: '#ddd3c8', alphaTest: 0.5, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aFace;')
      .replace(
        '#include <uv_vertex>',
        `vMapUv=vec2((aFace.x+uv.x)/${KINDS.length}.,1.-(aFace.y+1.-uv.y)/${VARIANTS}.);`,
      );
  };
  const mesh = new THREE.InstancedMesh(g, mat, MANY),
    o = new THREE.Object3D(),
    seen = new Map(); // one for each guest and thing: where it hangs now
  g.setAttribute('aFace', aFace);
  mesh.frustumCulled = false;
  root.add(mesh);
  o.rotation.order = 'YXZ';
  const box = (kind, type) => (kind === 'fizz' ? L.herbs : L.flowers).find(q => q.type === type);
  let t = 0;
  return {
    update(dt, S, on) {
      t += dt;
      shared.faces(ui.portraits);
      const list = on ? orders(S) : [],
        rows = new Map(),
        put = (key, x, y, z, swing) => {
          const r = rows.get(key) || [];
          rows.set(key, r);
          const q = { x, y, z, swing };
          r.push(q);
          return q;
        };
      for (const v of seen.values()) v.on = false;
      for (const { g, kind, type, at } of list) {
        const id = g.id + kind;
        let v = seen.get(id);
        const B = box(kind, type);
        if (!B) continue;
        const to = at
          ? put(`${at.x.toFixed(2)}|${at.z.toFixed(2)}`, at.x, at.y, at.z + at.front, 0.08)
          : put(kind + type, B.x, 0.86, B.z + FRONT + (kind === 'fizz' ? 0 : 0.1), 0.05);
        if (!v) seen.set(id, (v = { x: to.x, y: to.y + 0.5, z: to.z, s: 0, g, end: 0 }));
        Object.assign(v, {
          on: true,
          to,
          size: at?.size ?? 1,
          k: KINDS.indexOf(g.species),
          n: g.variant % VARIANTS,
          first: !at,
        });
      }
      for (const r of rows.values()) r.forEach((q, i) => ((q.x += (i - (r.length - 1) / 2) * Math.min(0.62, 1.15 / r.length)), (q.z += i * 0.012), (q.i = i))); // prettier-ignore
      let n = 0;
      for (const [id, v] of seen) {
        if (!v.on) {
          // it is with them now: off to the guest, and gone
          if (!v.end) v.end = v.g.state === 'gone' ? 9 : 1e-3;
          v.end += dt * 2.2;
          v.to = { x: v.g.x, y: 1.3, z: v.g.z + 0.2, swing: 0 };
          if (v.end > 1) {
            if (v.end < 5 && on) fx.burst('hearts', v.x, v.y - 0.2, v.z, { count: 2 });
            seen.delete(id);
            continue;
          }
        } else v.end = 0;
        const k = 1 - Math.exp(-dt * (v.on ? 9 : 7)),
          far = Math.hypot(v.to.x - v.x, v.to.z - v.z);
        v.x += (v.to.x - v.x) * k;
        v.y += (v.to.y + Math.min(0.5, far * 0.25) - v.y) * k;
        v.z += (v.to.z - v.z) * k;
        v.s += ((v.end ? 1 - v.end * 0.8 : v.size) - v.s) * Math.min(1, dt * 10);
        if (n >= MANY) continue;
        const hop = v.on && v.first && v.to.i === 0 ? Math.max(0, Math.sin(t * 2.6 + v.x)) ** 6 * 0.07 : 0; // the oldest slip wriggles a little
        o.position.set(v.x, v.y + hop, v.z);
        o.rotation.set(-0.55, 0, Math.sin(t * 1.9 + v.x * 3 + v.z) * (v.to.swing ?? 0.05) + Math.min(0.3, far * 0.1));
        o.scale.setScalar(Math.max(0.001, v.s));
        o.updateMatrix();
        mesh.setMatrixAt(n, o.matrix);
        aFace.setXY(n++, v.k, v.n);
      }
      if (!n) {
        o.scale.setScalar(0.001);
        o.position.set(0, -5, 0);
        o.updateMatrix();
        mesh.setMatrixAt(n++, o.matrix);
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = aFace.needsUpdate = true;
    },
    dispose() {
      g.dispose();
      mat.dispose();
      mesh.dispose();
    },
  };
}
