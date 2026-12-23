import { rig } from './preview-rig.js';
const { THREE, scene, run } = rig();
const m = new THREE.Mesh(new THREE.SphereGeometry(0.6, 40, 30), new THREE.MeshStandardMaterial({ color: '#ff9f7a' }));
m.position.y = 0.6;
m.castShadow = true;
scene.add(m);
run();
