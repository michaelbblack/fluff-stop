import * as THREE from 'three';
import { LEVEL } from './level.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RICH, RichPass } from './render-rich.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    res: { value: new THREE.Vector2(1, 1) },
    tilt: { value: 1 },
    vig: { value: 0.32 },
    sat: { value: 1.08 },
    lift: { value: new THREE.Color(0, 0, 0) },
    flash: { value: 0 },
  },
  vertexShader:
    'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 res; uniform float tilt,vig,sat,flash; uniform vec3 lift; varying vec2 vUv;
  void main(){
    float d=abs(vUv.y-.47); float b=smoothstep(.36,.56,d)*tilt*2.6;
    vec3 c=min(texture2D(tDiffuse,vUv).rgb,vec3(24.));
    if(b>.01){ vec2 px=b/res*(res.y/900.); float w=1.;
      for(int i=0;i<12;i++){ float a=float(i)*2.39996; float r=sqrt(float(i)+.5)*.9; vec2 o=vec2(cos(a),sin(a))*r*px; c+=min(texture2D(tDiffuse,vUv+o).rgb,vec3(24.)); w+=1.; } c/=w; }
    float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat); c+=lift*(1.-smoothstep(0.,.6,l));
    vec2 q=(vUv-.5)*vec2(1.05,.95); c*=1.-vig*smoothstep(.25,.95,dot(q,q)*2.);
    c=mix(c,vec3(1.6,1.55,1.45),flash);
    gl_FragColor=vec4(c,1.); }`,
};

// quality: 0 low, 1 medium, 2 high, 3 showpiece
export function createRenderer(canvas, { quality = 2, shadows = true } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.info.autoReset = false;
  let composer,
    bloom,
    grade,
    rich = null,
    scene,
    camera,
    scale = 1;
  RICH.on = quality > 2;
  const api = {
    renderer,
    setup(s, c) {
      scene = s;
      camera = c;
      const rt = new THREE.WebGLRenderTarget(8, 8, {
        type: THREE.HalfFloatType,
        samples: quality > 0 && quality < 3 ? 4 : 0,
      });
      composer = new EffectComposer(renderer, rt);
      rich = quality > 2 ? new RichPass(scene, camera) : null;
      composer.addPass(rich || new RenderPass(scene, camera));
      bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.28, 0.65, 0.92);
      composer.addPass(bloom);
      grade = new ShaderPass(GradeShader);
      composer.addPass(grade);
      composer.addPass(new OutputPass());
      api.bloom = bloom;
      api.grade = grade.uniforms;
      api.composer = composer;
      api.rich = rich;
      api.resize();
    },
    setScale(v) {
      scale = v;
      api.resize();
    },
    get scale() {
      return scale;
    },
    resize() {
      const w = canvas.clientWidth || innerWidth,
        h = canvas.clientHeight || innerHeight;
      const cap = [1, 1.5, 2, 2][quality];
      const most = [1.4e6, 2.6e6, 4.2e6, 8.3e6][quality]; // a 4K television has more pixels than anyone can see from a sofa, and every one costs time
      const dpr = Math.max(devicePixelRatio || 1, quality > 2 ? 1.5 : 0); // on a plain screen the showpiece draws finer than it shows, which smooths every edge
      const pr = Math.min(dpr, cap, Math.sqrt(most / (w * h))) * scale;
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h, false);
      if (composer) {
        composer.setPixelRatio(pr);
        composer.setSize(w, h);
        grade.uniforms.res.value.set(w * pr, h * pr);
      }
      if (camera) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
    },
    render() {
      renderer.info.reset();
      composer.render();
    },
  };
  return api;
}
// The in-game camera. Frames the whole play area at 16:9; pulls back on narrower screens.
export function placeGameCamera(cam) {
  const v = LEVEL.view || { back: 1, z: 0.25 }, // a house with an upstairs is looked at from a little further off
    k = Math.max(1, 1.72 / (cam.aspect || 1.78)) * v.back;
  cam.fov = 30;
  cam.near = 1;
  cam.far = 260;
  cam.position.set(0, 18.2 * k, 16.2 * k - 0.05 + v.z);
  cam.lookAt(0, 0, v.z);
  cam.updateProjectionMatrix();
}
