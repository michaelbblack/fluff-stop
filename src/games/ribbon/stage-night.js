// The dark around it all, and the fireflies at the end.
import { U } from '../../env-core.js';
import { FLY } from './stage-glow.js';
const WARM = [1, 0.62, 0.26];
export function createNight(scene, quality) {
  const lamps = [];
  scene.getObjectByName('env')?.traverse(o => (o.isDirectionalLight || o.isHemisphereLight) && lamps.push(o));
  // ---- the night itself: darker than the garden's own evening, so that everything made of light can shine
  function dim(fin) {
    const k = 1 - 0.4 * fin;
    for (const l of lamps) l.intensity *= (l.isHemisphereLight ? 1 : 0.95) * k;
    U.uAmb.value.multiplyScalar(0.85 * k);
    U.uSunCol.value.multiplyScalar(0.8 * k);
    for (const n of ['uSkyTop', 'uSkyMid', 'uSkyHor', 'uCloudLit', 'uCloudShade', 'uMist']) {
      const c = U[n].value;
      c.setRGB(c.r * 0.3, c.g * 0.36, c.b * 0.62);
    }
    scene.fog?.color.multiplyScalar(0.55);
  }

  // fireflies come to look at the stars when the night is over
  function fireflies(glow, S, up, T) {
    if (up < 0.01) return;
    const list = S.sky.stars,
      n = [24, 34, 48, 60][quality];
    for (let i = 0; i < n; i++) {
      const o = list.length ? list[i % list.length] : S.posts[i % S.posts.length],
        t = T * (0.25 + (i % 5) * 0.05) + i * 2.4,
        far = 0.55 + (i % 7) * 0.16,
        a = Math.min(1, up * 1.5) * (0.35 + 0.65 * Math.sin(T * 1.8 + i * 1.7) ** 2);
      glow.face(
        FLY,
        o.x + Math.cos(t) * far,
        (1.5 + (i % 4) * 0.22) * (0.12 + 0.88 * Math.min(1, up * (1.7 - (i % 6) * 0.14))) + Math.sin(t * 1.6) * 0.2,
        o.z + Math.sin(t) * far * 0.8,
        0.17,
        WARM,
        a,
        0.2,
      );
    }
  }
  return { dim, fireflies };
}
