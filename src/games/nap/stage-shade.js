// Nobody loses themselves in the pile. Where a big sleeper hides a player, their outline shows through in their own colour with a
// pale edge, like a sticker; and a soft light in the same colour stands behind them, so that a black cat shows on a dark quilt.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const NEARER = 0.55; // metres. Drawn as if this much closer to the camera, so that their own fur, or a hem, does not count as hiding them
const HULL = `uniform float uFat; varying vec3 vC; void main(){ vC=instanceColor; vec4 v=modelViewMatrix*instanceMatrix*vec4(position+normal*uFat,1.); v.xyz*=1.-${NEARER}/length(v.xyz); gl_Position=projectionMatrix*v; }`,
  LIGHT_V = `varying vec3 vC; varying vec2 p; void main(){ vC=instanceColor; p=position.xy*2.; vec4 v=modelViewMatrix*instanceMatrix*vec4(0.,.55,0.,1.); float s=length(instanceMatrix[1].xyz); v.xy+=p*vec2(.78,.86)*s; v.xyz*=1.+.45/length(v.xyz); gl_Position=projectionMatrix*v; }`,
  LIGHT_F = `varying vec3 vC; varying vec2 p; void main(){ float k=max(0.,1.-length(p)); k=k*k*(3.-2.*k); gl_FragColor=vec4(mix(vC,vec3(1.,.93,.82),.35)*k*.62,k*.40); }`;
export function createShades(root, colors) {
  const parts = [
      new THREE.SphereGeometry(0.27, 16, 12).scale(1.05, 0.88, 0.9).translate(0, 0.7, 0.03),
      new THREE.SphereGeometry(0.2, 14, 10).scale(1, 1.45, 0.85).translate(0, 0.32, 0),
      ...[-1, 1].map(k => new THREE.ConeGeometry(0.09, 0.22, 8).translate(k * 0.16, 0.96, 0.02)),
    ],
    body = mergeGeometries(parts),
    card = new THREE.PlaneGeometry(1, 1),
    hull = (fat, paint) =>
      new THREE.ShaderMaterial({
        uniforms: { uFat: { value: fat } },
        vertexShader: HULL,
        fragmentShader: `varying vec3 vC; void main(){ gl_FragColor=vec4(${paint},1.); }`,
        depthFunc: THREE.GreaterDepth,
        depthWrite: false,
        transparent: true,
      }),
    light = new THREE.ShaderMaterial({
      vertexShader: LIGHT_V,
      fragmentShader: LIGHT_F,
      depthWrite: false,
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    }),
    mx = new THREE.Matrix4(),
    size = new THREE.Vector3(),
    // back to front
    layers = [
      [card, light, 1],
      [body, hull(0.055, 'vec3(1.,.95,.86)'), 9],
      [body, hull(0, 'vC'), 10],
    ].map(([g, m, order]) => {
      const mesh = new THREE.InstancedMesh(g, m, 2);
      colors.forEach((c, i) => mesh.setColorAt(i, c));
      mesh.frustumCulled = false;
      mesh.renderOrder = order;
      root.add(mesh);
      return mesh;
    });
  parts.forEach(q => q.dispose());
  return {
    /** G: the player's group, height: how tall they are. on: false hides it all. */
    put(i, G, height, on) {
      mx.makeRotationY(G.rotation.y)
        .scale(size.setScalar(on ? height : 0))
        .setPosition(G.position);
      for (const mesh of layers) {
        mesh.setMatrixAt(i, mx);
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      body.dispose();
      card.dispose();
      for (const mesh of layers) {
        mesh.material.dispose();
        mesh.dispose();
      }
    },
  };
}
