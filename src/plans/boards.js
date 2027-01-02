// Small painted pictures that stand in the world and face you, all in one drawing. For signs that have to be counted or told apart
// from the far side of the garden. paint: one function per picture, drawing in a box from -1 to 1.
import * as THREE from 'three';

const PX = 128;
export function createBoards(scene, paint, { room = 96, order = 7, front = true } = {}) {
  const cols = Math.ceil(Math.sqrt(paint.length)),
    rows = Math.ceil(paint.length / cols),
    cv = document.createElement('canvas');
  cv.width = cols * PX;
  cv.height = rows * PX;
  const x = cv.getContext('2d');
  paint.forEach((f, i) => {
    x.save();
    x.translate(((i % cols) + 0.5) * PX, (Math.floor(i / cols) + 0.5) * PX);
    x.scale(PX / 2.16, PX / 2.16);
    x.lineJoin = x.lineCap = 'round';
    f(x);
    x.restore();
  });
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const at = ['iA', 'iB', 'iC'].map(k => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(k, a);
    return a;
  });
  const [A, B, C] = at;
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uGrid: { value: new THREE.Vector2(cols, rows) } },
    transparent: true,
    depthWrite: false,
    // not in photographs, which are taken from low down
    vertexShader: `attribute vec4 iA,iB,iC; uniform vec2 uGrid; varying vec2 q; varying vec4 vC; varying float vS;
      void main(){ vC=iC; vS=iB.w; vec2 p=position.xy; vec2 cell=vec2(mod(iB.x,uGrid.x),floor(iB.x/uGrid.x)); q=vec2(cell.x+p.x*.5+.5,uGrid.y-1.-cell.y+p.y*.5+.5)/uGrid;
        float s=sin(iB.z),o=cos(iB.z); vec4 v=viewMatrix*vec4(iA.xyz,1.); v.xy+=mat2(o,s,-s,o)*p*iA.w; gl_Position=projectionMatrix*v; ${front ? 'gl_Position.z=-.94*gl_Position.w; if(cameraPosition.y<4.) gl_Position=vec4(2.,2.,2.,1.);' : ''} }`,
    fragmentShader: `uniform sampler2D map; varying vec2 q; varying vec4 vC; varying float vS;
      void main(){ vec4 t=texture2D(map,q); if(t.a*vC.a<.01) discard; gl_FragColor=vec4(mix(t.rgb,t.rgb*vC.rgb,vS),t.a*vC.a); }`,
  });
  const mesh = new THREE.Mesh(g, mat),
    tint = new THREE.Color();
  mesh.name = 'boards';
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  scene.add(mesh);
  let k = 0;
  return {
    add(i, px, py, pz, size, { a = 1, turn = 0, color = null } = {}) {
      if (k >= room || a < 0.01) return;
      A.setXYZW(k, px, py, pz, size);
      B.setXYZW(k, i, 0, turn, color ? 1 : 0);
      if (color) tint.set(color);
      C.setXYZW(k, color ? tint.r : 1, color ? tint.g : 1, color ? tint.b : 1, a);
      k++;
    },
    done() {
      g.instanceCount = k;
      for (const q of at) {
        q.clearUpdateRanges();
        q.addUpdateRange(0, Math.max(1, k) * 4);
        q.needsUpdate = true;
      }
      k = 0;
    },
    dispose() {
      mesh.removeFromParent();
      g.dispose();
      mat.dispose();
      map.dispose();
    },
  };
}
