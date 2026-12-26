// The one thing each garden does differently, drawn: leaf piles to run through, and the fireflies that settle over a pool.
import * as THREE from 'three';
import { LEVEL, has } from './level.js';
import { rng, noise3 } from './env-core.js';
import { createGadgets } from './gadgets.js';
import { getKit } from './props-kit.js';
import { planHere } from './plans/index.js';
const LEAF = ['#f2a03c', '#e2672c', '#c9452a', '#f5c257', '#b8562c'].map(c => new THREE.Color(c));
function mapleLeaf() {
  const p = [0, 0.012, 0],
    ix = [],
    n = 14;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 6.283 + 0.2,
      q = k % 2 ? 0.42 : 1 - 0.25 * Math.abs(Math.cos(a * 0.5));
    p.push(Math.cos(a) * q * 0.5, k % 2 ? 0 : -0.05, Math.sin(a) * q * 0.5);
    ix.push(0, 1 + ((k + 1) % n), 1 + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
export function createExtras(scene, { quality = 2 } = {}) {
  const root = new THREE.Group();
  root.name = 'extras';
  scene.add(root);
  const parts = [],
    gadgets = createGadgets(root, quality),
    kitMat = getKit(quality).mat;
  if (has('leaves')) {
    const N = [90, 130, 170, 210][quality],
      g = mapleLeaf(),
      m = new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide });
    const core = new THREE.SphereGeometry(1, 20, 10, 0, 6.2832, 0, 1.5708);
    {
      const p = core.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const k = 1 + 0.18 * noise3(p.getX(i) * 2.2, p.getY(i) * 2, p.getZ(i) * 2.2);
        p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
      }
      core.computeVertexNormals();
    }
    LEVEL.piles.forEach((q, k) => {
      const r = rng(50 + k),
        pile = new THREE.Group();
      pile.position.set(q.x, 0, q.z);
      const o = new THREE.Object3D(),
        a = new THREE.InstancedMesh(g, m, N),
        c = new THREE.Color();
      for (let i = 0; i < N; i++) {
        const d = Math.sqrt((i + 0.5) / N),
          t = i * 2.39996,
          R = 0.74 * d;
        o.position.set(Math.cos(t) * R, 0.34 * (1 - d * d) + 0.015 + r() * 0.035, Math.sin(t) * R * 0.85);
        o.rotation.set((r() - 0.5) * 0.9 + Math.sin(t) * d * 0.5, r() * 6.3, (r() - 0.5) * 0.9 - Math.cos(t) * d * 0.5);
        o.scale.setScalar(0.17 + r() * 0.12);
        o.updateMatrix();
        a.setMatrixAt(i, o.matrix);
        a.setColorAt(i, c.copy(LEAF[(r() * LEAF.length) | 0]).multiplyScalar(0.85 + r() * 0.3));
      }
      const heap = new THREE.Mesh(core, new THREE.MeshStandardMaterial({ color: '#b8562a', roughness: 0.95 }));
      heap.scale.set(0.62, 0.3, 0.52);
      a.castShadow = a.receiveShadow = heap.receiveShadow = true;
      pile.add(heap, a);
      root.add(pile);
      let s = 1; // a loose scatter stays behind when the heap has been run through
      parts.push((dt, S) => {
        const v = S?.piles?.[k] ?? 1,
          to = v >= 1 ? 1 : 0.18 + 0.6 * v * v;
        s += (to - s) * Math.min(1, dt * (to < s ? 14 : 3));
        const w = 1 + 0.28 * (1 - s);
        pile.scale.set(w, Math.max(0.06, s), w);
        heap.visible = s > 0.3;
      });
    });
  }
  if (has('flit')) {
    // two pairs of wings on a hinge, and a shadow on the ground so you can see where to dash
    const wing = new THREE.Shape();
    wing.moveTo(0, 0);
    wing.bezierCurveTo(0.08, 0.34, 0.42, 0.42, 0.42, 0.18);
    wing.bezierCurveTo(0.42, 0.04, 0.2, 0.02, 0.12, 0);
    wing.bezierCurveTo(0.34, -0.04, 0.34, -0.3, 0.18, -0.28);
    wing.bezierCurveTo(0.08, -0.26, 0.02, -0.12, 0, 0);
    const wg = new THREE.ShapeGeometry(wing, 10).rotateX(-Math.PI / 2),
      gold = new THREE.MeshStandardMaterial({
        color: '#ffc62e',
        emissive: '#ffa51e',
        emissiveIntensity: 0.75,
        roughness: 0.45,
        side: THREE.DoubleSide,
      }),
      fly = new THREE.Group(),
      L2 = new THREE.Mesh(wg, gold),
      R2 = new THREE.Mesh(wg, gold),
      body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.035, 0.26, 4, 8).rotateX(Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: '#6b3f1d', roughness: 0.7 }),
      ),
      spot = new THREE.Mesh(
        new THREE.RingGeometry(0.42, 0.52, 40).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, opacity: 0.7, depthWrite: false }),
      );
    L2.scale.x = -1;
    fly.add(L2, R2, body);
    fly.scale.setScalar(1.5);
    root.add(fly, spot);
    let t = 0,
      k = 0,
      puff = 0;
    const was = { x: 0, z: 0 };
    parts.push((dt, S, fx) => {
      const f = S?.flit;
      t += dt;
      k += ((f ? 1 : 0) - k) * (1 - Math.exp(-dt * (f ? 5 : 9)));
      fly.visible = spot.visible = k > 0.02;
      if (!fly.visible) return;
      if (f) {
        const dx = f.x - was.x,
          dz = f.z - was.z;
        if (Math.abs(dx) + Math.abs(dz) > 0.002) fly.rotation.y = Math.atan2(dx, dz) + Math.PI;
        was.x = f.x;
        was.z = f.z;
      }
      const y = 1.35 + 0.18 * Math.sin(t * 2.3) + (1 - k) * 2;
      fly.position.set(was.x, y, was.z);
      fly.scale.setScalar(1.5 * k);
      const a = 0.25 + 0.85 * Math.abs(Math.sin(t * 9));
      R2.rotation.z = a;
      L2.rotation.z = -a;
      spot.position.set(was.x, 0.06, was.z);
      spot.scale.setScalar(k * (1 + 0.1 * Math.sin(t * 6)));
      if (f && (puff -= dt) < 0) {
        puff = 0.22;
        fx?.burst('sparkle', was.x, y, was.z, { count: 1, color: '#ffd24a' });
      }
    });
  }
  if (has('fireflies') || planHere().fireflies) {
    const N = 34,
      g = new THREE.BufferGeometry(),
      pos = new Float32Array(N * 3),
      al = new Float32Array(N);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('a', new THREE.BufferAttribute(al, 1));
    const u = { px: { value: 1 } },
      m = new THREE.ShaderMaterial({
        uniforms: u,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader:
          'attribute float a; varying float v; uniform float px; void main(){ v=a; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=px*(.34+.2*a)/-m.z; }',
        fragmentShader:
          'varying float v; void main(){ float d=length(gl_PointCoord-.5)*2.; float k=pow(max(1.-d,0.),2.6)+smoothstep(.24,.1,d)*1.6; gl_FragColor=vec4(vec3(1.,.82,.36)*k*v*1.3,1.); }',
      }),
      p = new THREE.Points(g, m);
    p.frustumCulled = false;
    p.renderOrder = 7;
    p.onBeforeRender = (r, s, c) => {
      u.px.value = r.getDrawingBufferSize(size).y * c.projectionMatrix.elements[5] * 0.5;
    };
    root.add(p);
    const size = new THREE.Vector2(),
      R = rng(9),
      f = Array.from({ length: N }, () => ({
        a: R() * 6.28,
        r: 0.45 + R() * 0.75,
        h: 0.45 + R() * 1.0,
        s: 0.5 + R() * 0.8,
        p: R() * 6.28,
        l: R(),
      }));
    const at = { x: 0, z: 0, w: 1.3, on: 0 };
    let t = 0;
    parts.push((dt, S) => {
      t += dt;
      const k = S?.fly ?? -1,
        q = LEVEL.pools[k < 0 ? 2 : k],
        e = 1 - Math.exp(-dt * 1.7);
      at.x += (q.x - at.x) * e;
      at.z += (q.z - at.z) * e;
      at.w += (q.rx - at.w) * e;
      for (let i = 0; i < N; i++) {
        const o = f[i],
          a = o.a + t * o.s * 0.7,
          w = at.w * o.r;
        pos[i * 3] = at.x + Math.cos(a) * w + Math.sin(t * 1.3 + o.p) * 0.16;
        pos[i * 3 + 1] = o.h + 0.22 * Math.sin(t * o.s * 1.7 + o.p);
        pos[i * 3 + 2] = at.z + Math.sin(a) * w * 0.8;
        al[i] = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * (1.4 + o.l) + o.p * 3), 1.4);
      }
      g.attributes.position.needsUpdate = g.attributes.a.needsUpdate = true;
    });
  }
  return {
    root,
    update(dt, S, fx) {
      for (const f of parts) f(Math.min(dt, 0.1), S, fx);
      gadgets(dt, S, fx);
    },
    dispose() {
      scene.remove(root);
      root.traverse(o => {
        o.geometry?.dispose();
        if (o.material !== kitMat) o.material?.dispose();
      });
    },
  };
}
