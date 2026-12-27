// What stands about in Neon Lane: a neon teapot for the kitchen, a neon paw for the baths, and the kitchen counter.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SCENT } from '../../level.js';
import { Builder, CELL, M, ball, lathe, rbox, tube } from '../../props-kit.js';

const TAU = Math.PI * 2,
  arc = (x, y, rx, ry, a = 0, b = TAU, n = 18) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = a + ((b - a) * i) / n;
      return [x + Math.cos(t) * rx, y + Math.sin(t) * ry];
    }),
  curl = (x, y) => Array.from({ length: 9 }, (_, i) => [x + 0.085 * Math.sin(i * 0.95), y + i * 0.062]),
  AMBER = '#ffb347',
  PINK = '#ff5fae',
  CYAN = '#4fe6f5';
/** Strokes of glass tube, each with a number of its own, so that they can light up one after another. */
const TEAPOT = [
    [AMBER, arc(0, -0.2, 0.5, 0.4, 0, TAU, 28), 0],
    [AMBER, arc(0, 0.13, 0.27, 0.12, 0.05, Math.PI - 0.05, 10), 0],
    [AMBER, arc(0, 0.31, 0.055, 0.055, 0, TAU, 10), 0],
    [AMBER, [[0.44, -0.33], [0.62, -0.22], [0.68, 0.02], [0.82, 0.1]], 0], // prettier-ignore
    [AMBER, arc(-0.52, -0.16, 0.24, 0.23, 1.15, 5.1, 14), 0],
    [PINK, curl(-0.2, 0.5), 1],
    [CYAN, curl(0.02, 0.56), 2],
    [PINK, curl(0.24, 0.5), 3],
    [PINK, arc(0, -0.2, 0.13, 0.1, 0, TAU, 12), 0],
  ],
  PAW = [
    [CYAN, arc(0, -0.28, 0.42, 0.32, 0, TAU, 26), 0],
    [PINK, arc(-0.6, 0.12, 0.14, 0.19, 0, TAU, 14), 1],
    [PINK, arc(-0.22, 0.46, 0.15, 0.21, 0, TAU, 14), 2],
    [PINK, arc(0.22, 0.46, 0.15, 0.21, 0, TAU, 14), 3],
    [PINK, arc(0.6, 0.12, 0.14, 0.19, 0, TAU, 14), 4],
  ];
function neon(strokes, r = 0.034) {
  return mergeGeometries(
    strokes.map(([color, pts, part]) => {
      const g = tube(
          pts.map(([x, y]) => [x, y, 0]),
          r,
          Math.max(10, pts.length * 2),
          7,
        ),
        n = g.attributes.position.count,
        c = new THREE.Color(color);
      g.deleteAttribute('uv');
      g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3)); // prettier-ignore
      g.setAttribute('aPart', new THREE.Float32BufferAttribute(new Float32Array(n).fill(part), 1));
      return g;
    }),
  );
}
export const teapot = () => neon(TEAPOT),
  paw = () => neon(PAW, 0.04);
/** Lit glass: white hot down the middle. uB: how bright each stroke is. Dark glass is a dusky version of its color. */
export const glass = () =>
  new THREE.ShaderMaterial({
    uniforms: { uB: { value: [1, 1, 1, 1, 1] } },
    vertexShader: `attribute vec3 color; attribute float aPart; uniform float uB[5]; varying vec3 vC,vN; varying float vB; void main(){ vC=color; vB=uB[int(aPart+.5)]; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vC,vN; varying float vB; void main(){ float f=pow(max(vN.z,0.),2.); vec3 c=mix(vC*.16+vec3(.05,.04,.09),mix(vC,vec3(1.),f*.55)*1.5,vB); gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
/** The board a sign is mounted on, on two feet. */
export function board(rim) {
  const b = new Builder(),
    wood = ['#6d3f3c', '#a8655a'];
  for (const s of [-1, 1]) {
    b.add(rbox(0.09, 1.9, 0.09, 0.03, 2), wood, { m: M(s * 0.86, 0.93, -0.06), cell: CELL.wood, uv: 'long' });
    b.add(rbox(0.2, 0.09, 0.46, 0.035, 2), wood, { m: M(s * 0.86, 0.045, 0) });
    b.add(ball(0.075, 12, 9), '#ffcf6e', { m: M(s * 0.86, 1.92, -0.06), rough: 0.35, emis: 0.2 });
  }
  b.at(M(0, 1.1, 0, -0.22, 0, 0), b => {
    b.add(rbox(1.62, 1.42, 0.1, 0.12, 3), ['#241b47', '#34265e'], { rough: 0.5 });
    for (const [x, y, w, h] of [
      [0, 0.73, 1.68, 0.075],
      [0, -0.73, 1.68, 0.075],
      [-0.82, 0, 0.075, 1.5],
      [0.82, 0, 0.075, 1.5],
    ])
      // prettier-ignore
      b.add(rbox(w, h, 0.15, 0.035, 2), rim, { m: M(x, y, 0.01), rough: 0.4, emis: 0.12 });
  });
  return b.build();
}
/** A long counter with a striped cloth, steamer baskets, jars of herbs and a kettle: what the kitchen is a kitchen by. */
export function counter() {
  const b = new Builder(),
    WOOD = ['#7a4638', '#b9785a'],
    STRAW = ['#c98f4e', '#f0c98a'],
    W = 3.1;
  b.add(rbox(W, 0.62, 0.62, 0.06, 3), WOOD, { m: M(0, 0.33, 0), cell: CELL.wood, uv: 'long', rough: 0.8 });
  b.add(rbox(W + 0.18, 0.09, 0.8, 0.04, 3), ['#d99a6c', '#f4c79a'], { m: M(0, 0.68, 0), cell: CELL.wood, uv: 'long', rough: 0.55 }); // prettier-ignore
  // a cloth along the front in the colors of a night market
  for (let i = 0; i < 7; i++) {
    const x = -W / 2 + 0.22 + i * ((W - 0.44) / 6);
    b.add(rbox(0.41, 0.36 + 0.03 * Math.cos(i * Math.PI), 0.035, 0.015, 2), i % 2 ? ['#ff9cc2', '#ffd3e2'] : ['#5a49a8', '#7f6cd0'], { m: M(x, 0.47, 0.34, 0.07, 0, 0), rough: 0.95, fuzz: 0.7 }); // prettier-ignore
  }
  // steamer baskets, one on top of the other
  const basket = (x, z, r, k) =>
    b.at(M(x, 0.73, z), b => {
      for (let i = 0; i < k; i++) {
        b.add(new THREE.CylinderGeometry(r, r, 0.15, 24), STRAW, { m: M(0, 0.08 + i * 0.165, 0), cell: CELL.straw, rough: 0.9 }); // prettier-ignore
        b.add(new THREE.TorusGeometry(r + 0.006, 0.018, 6, 24).rotateX(Math.PI / 2), '#a8693a', { m: M(0, 0.15 + i * 0.165, 0) }); // prettier-ignore
      }
      b.add(lathe([[0, 0.11], [r * 0.5, 0.09], [r * 0.96, 0.03], [r, 0]], 24, 3), STRAW, { m: M(0, k * 0.165, 0), cell: CELL.straw }); // prettier-ignore
      b.add(ball(0.04, 10, 7), '#8a5230', { m: M(0, k * 0.165 + 0.13, 0) });
    });
  basket(-1.14, 0, 0.29, 3);
  basket(-0.5, 0.04, 0.24, 1);
  // a jar for every herb, in its own color
  Object.keys(SCENT).forEach((k, i) => {
    const x = 0.68 + i * 0.32;
    b.add(lathe([[0, 0], [0.115, 0], [0.135, 0.05], [0.135, 0.2], [0.09, 0.26], [0.09, 0.29], [0, 0.29]], 18, 2), [SCENT[k].deep, SCENT[k].color], { m: M(x, 0.73, 0.02 - 0.1 * (i % 2)), rough: 0.25, emis: 0.18 }); // prettier-ignore
    b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.055, 16), '#c98f5a', { m: M(x, 1.04, 0.02 - 0.1 * (i % 2)), cell: CELL.wood }); // prettier-ignore
  });
  return b.build();
}
/** A paw print to set into the paving, toes towards -z. */
export function print() {
  const dot = (x, z, a, b, turn = 0) =>
    new THREE.CircleGeometry(1, 16)
      .scale(a, b, 1)
      .rotateX(-Math.PI / 2)
      .rotateY(turn)
      .translate(x, 0, z);
  return mergeGeometries([
    dot(0, 0.06, 0.1, 0.08),
    dot(-0.125, -0.03, 0.036, 0.05, 0.45),
    dot(-0.047, -0.1, 0.04, 0.056, 0.12),
    dot(0.047, -0.1, 0.04, 0.056, -0.12),
    dot(0.125, -0.03, 0.036, 0.05, -0.45),
  ]);
}
