// Signs in the world: rings on the ground, a ghost of the ball that is missing, warm pools of light, and a small board over each spot.
import * as THREE from 'three';
import { U } from '../../env-core.js';
import { NEED, ballOf, growing } from './balls.js';
import { openOnes, wants } from './friends.js';
import { TOP } from './stage-figures.js';
import css from './style.css';

const ROOM = 96;
export const SHELL = 0,
  RING = 1,
  POOL = 2;
/** Everything see-through in one drawing: add(kind, x, y, z, size, strength, gold 0..1), then done(). */
export function createMarks(scene, quality) {
  const ball = new THREE.SphereGeometry(1, quality > 1 ? 32 : 20, quality > 1 ? 20 : 12),
    flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    g = new THREE.InstancedBufferGeometry(),
    P = [...ball.attributes.position.array, ...flat.attributes.position.array],
    n = ball.attributes.position.count,
    part = new Float32Array(P.length / 3).fill(0, 0, n).fill(1, n);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aPart', new THREE.BufferAttribute(part, 1));
  g.setIndex([...ball.index.array, ...[...flat.index.array].map(k => k + n)]);
  ball.dispose();
  flat.dispose();
  const a = new THREE.InstancedBufferAttribute(new Float32Array(ROOM * 4), 4),
    b = new THREE.InstancedBufferAttribute(new Float32Array(ROOM * 3), 3);
  for (const q of [a, b]) q.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iA', a);
  g.setAttribute('iB', b);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uNight: U.uNight },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    // the pools of light come a little nearer to the eye, so they lie on the blades of grass too and not only between them
    vertexShader: `attribute float aPart; attribute vec4 iA; attribute vec3 iB; varying vec3 vB,vV,vN; varying vec2 q; varying float vPart;
      void main(){ vB=iB; vPart=aPart; q=position.xz; vN=position; float on=abs(aPart-step(.5,iB.x))<.5?1.:0.; vec3 w=position*iA.w*on+iA.xyz; vV=cameraPosition-w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
        if(iB.x>1.5){ vec4 n=projectionMatrix*viewMatrix*vec4(w+normalize(vV)*.13,1.); gl_Position.z=n.z/n.w*gl_Position.w; } }`,
    fragmentShader: `varying vec3 vB,vV,vN; varying vec2 q; varying float vPart; uniform float uTime,uNight;
      void main(){ vec3 c=mix(vec3(.80,.93,1.),vec3(1.,.74,.26),vB.z); float a=0.,add=.35; float r=length(q);
        if(vPart<.5){ float nv=abs(dot(normalize(vN),normalize(vV))); float rim=pow(1.-nv,2.); a=.10+.80*smoothstep(.12,.62,rim); a*=1.-.25*smoothstep(.75,1.,rim); c*=1.+.25*vB.z; }
        else if(vB.x<1.5){ float t=atan(q.y,q.x)/6.2831853; float d=abs(r-.90); float dash=mix(smoothstep(.10,.20,abs(fract(t*14.+uTime*.05)-.5)),1.,vB.z); a=(1.-smoothstep(.040,.065,d))*dash; a+=(.05+.27*vB.z)*smoothstep(1.,.2,r); c*=1.+.5*vB.z; }
        else { c=vec3(1.,.60,.24); float g=max(0.,1.-r); a=g*g*(3.-2.*g)*.85; add=1.; }
        a*=vB.y; if(a<.004) discard; gl_FragColor=vec4(c*a*mix(1.,.8,uNight),a*(1.-add)); }`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  scene.add(mesh);
  let k = 0;
  return {
    add(kind, x, y, z, size, strength, gold = 0) {
      if (k >= ROOM || strength < 0.005) return;
      a.setXYZW(k, x, y, z, size);
      b.setXYZ(k, kind, strength, gold);
      k++;
    },
    done() {
      g.instanceCount = k;
      mesh.visible = k > 0;
      if (k)
        for (const q of [a, b]) {
          q.clearUpdateRanges();
          q.addUpdateRange(0, k * q.itemSize);
          q.needsUpdate = true;
        }
      k = 0;
    },
    dispose() {
      mesh.removeFromParent();
      g.dispose();
      mat.dispose();
    },
  };
}

/* ---- the boards: who is waiting here, and which balls they are made of, drawn as the stack itself ---- */
const O = 'stroke="#4a2c22" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"',
  dots = (x, y) =>
    [-1, 1]
      .map(
        s =>
          `<circle cx="${32 + x * s}" cy="${y}" r="3.4" fill="#2b1c22"/><circle cx="${33 + x * s}" cy="${y - 1.2}" r="1.1" fill="#fff"/>`,
      )
      .join(''),
  two = f => f(-1) + f(1),
  FACE = {
    duck: `<path d="M30 12q-4-7 2-10 0 5 6 5-1 4-4 6Z" fill="#ffd34d" ${O}/><circle cx="32" cy="35" r="23" fill="#ffd94f" ${O}/><path d="M19 41q13-9 26 0-2 10-13 10t-13-10Z" fill="#ff8f2c" ${O}/><path d="M20 42q12 5 24 0" fill="none" ${O}/>${dots(11, 31)}`,
    bunny: `${two(s => `<g transform="rotate(${9 * s} 32 40)"><ellipse cx="${32 + 9 * s}" cy="15" rx="7" ry="15" fill="#fff7f2" ${O}/><ellipse cx="${32 + 9 * s}" cy="16" rx="3" ry="10" fill="#ffaec4"/></g>`)}<ellipse cx="32" cy="42" rx="21" ry="18" fill="#fff7f2" ${O}/>${dots(10, 40)}<path d="M29 46h6l-3 3.500Z" fill="#ff7f9e" stroke="#4a2c22" stroke-width="1.600" stroke-linejoin="round"/><circle cx="17" cy="48" r="3.500" fill="#ffc3d2"/><circle cx="47" cy="48" r="3.500" fill="#ffc3d2"/>`,
    capybara: `${two(s => `<circle cx="${32 + 17 * s}" cy="17" r="5.500" fill="#a8714a" ${O}/>`)}<path d="M12 34c0-14 8-21 20-21s20 7 20 21-3 24-20 24-20-10-20-24Z" fill="#c68e5f" ${O}/><path d="M20 44c0-7 5-9 12-9s12 2 12 9-4 11-12 11-12-4-12-11Z" fill="#a8714a"/>${two(s => `<ellipse cx="${32 + 5 * s}" cy="42" rx="2.400" ry="1.800" fill="#3a2226"/>`)}<path d="M27 49q5 3 10 0" fill="none" stroke="#3a2226" stroke-width="2.200" stroke-linecap="round"/>${dots(13, 29)}<circle cx="32" cy="9" r="6.500" fill="#ffa329" ${O}/>`,
    panda: `${two(s => `<circle cx="${32 + 17 * s}" cy="17" r="9" fill="#fffaf2" ${O}/><circle cx="${32 + 17 * s}" cy="18" r="4.500" fill="#6b3428"/>`)}<ellipse cx="32" cy="37" rx="25" ry="20" fill="#cf5b30" ${O}/>${two(s => `<path d="M${32 + 6 * s} 36Q${32 + 20 * s} 30 ${32 + 23 * s} 40Q${32 + 19 * s} 53 ${32 + 7 * s} 52Z" fill="#fffaf2"/><path d="M${32 + 13 * s} 36L${32 + 16 * s} 52" stroke="#8f3d22" stroke-width="4.500" stroke-linecap="round"/><ellipse cx="${32 + 9 * s}" cy="24" rx="4.600" ry="2.900" fill="#fffaf2"/>`)}<ellipse cx="32" cy="47" rx="9" ry="7.500" fill="#fffaf2"/><ellipse cx="32" cy="44" rx="4" ry="3" fill="#2b1c22"/>${dots(11, 34)}`,
    cat: `${two(s => `<path d="M${32 + 6 * s} 20L${32 + 23 * s} 3L${32 + 25 * s} 32Z" fill="#fbf7ff" ${O}/><path d="M${32 + 13 * s} 19L${32 + 21 * s} 10L${32 + 21 * s} 24Z" fill="#ffb3c9"/>`)}<ellipse cx="32" cy="38" rx="26" ry="21" fill="#fbf7ff" ${O}/>${two(s => `<ellipse cx="${32 + 11 * s}" cy="35" rx="6" ry="6.500" fill="#a8d94e" stroke="#4a2c22" stroke-width="2"/><ellipse cx="${32 + 11 * s}" cy="35" rx="2.300" ry="4.800" fill="#2b1c22"/><path d="M${32 + 14 * s} 46l${11 * s} -1.500M${32 + 14 * s} 50l${10 * s} 2" stroke="#4a2c22" stroke-width="1.800" stroke-linecap="round"/>`)}<path d="M29 43h6l-3 3.500Z" fill="#ff7f9e" stroke="#4a2c22" stroke-width="1.600" stroke-linejoin="round"/><path d="M26 50q3 3 6 -1q3 4 6 1" fill="none" stroke="#4a2c22" stroke-width="2" stroke-linecap="round"/>`,
  };
// each stack is drawn to the same scale, so a large ball looks large next to a small one
const DOT = [9, 13, 17];
function stackOf(f) {
  const tall = f.slots.reduce((n, q) => n + DOT[q.size] * 2 - 3, 3);
  let y = tall,
    s = '';
  f.slots.forEach((q, i) => {
    const r = DOT[q.size];
    y -= r;
    s += `<circle class="${q.on ? 'in' : i === f.n ? 'next' : 'later'}" cx="17" cy="${y}" r="${r - 1.6}"/>`;
    y -= r - 3;
  });
  return `<svg viewBox="0 0 34 ${tall}" class="sd-stack" style="width:1.7em;height:${(tall / 20).toFixed(2)}em">${s}</svg>`;
}
const boards = new Map(); // drawn once for each state and kept: nothing is written into the page unless it changes
const board = f => {
  const k = f.species + f.n;
  if (!boards.has(k))
    boards.set(
      k,
      `<div class="sd-sign"><svg viewBox="0 0 64 64" class="sd-who">${FACE[f.species]}</svg>${stackOf(f)}</div>`,
    );
  return boards.get(k);
};
// a snow cloud, and round it a ring that runs out as it draws near
const CLOUD = `<div class="sd-cloud"><svg viewBox="-9 -13 82 82"><circle cx="32" cy="28" r="36" fill="#eaf4ffee" stroke="#4a2c22" stroke-width="7.500"/><circle cx="32" cy="28" r="36" fill="none" stroke="#dcecff" stroke-width="4.500"/><circle class="left" cx="32" cy="28" r="36" fill="none" stroke="#3f8fe0" stroke-width="4.500" pathLength="100" transform="rotate(-90 32 28)"/><path d="M17 36a11 11 0 0 1 1-22 15 15 0 0 1 28 2 10 10 0 0 1 1 20Z" fill="#7fb4ee" ${O}/><g stroke="#3f7fc8" stroke-width="3.400" stroke-linecap="round"><path d="M20 42v8M16.500 44l7 4M23.500 44l-7 4M40 42v8M36.500 44l7 4M43.500 44l-7 4"/></g></svg></div>`;
let styled = false;
export function addStyle() {
  if (styled) return;
  styled = true;
  const e = document.createElement('style');
  e.textContent = css;
  document.head.append(e);
}
/** How far along the ball in your paws is: the same three sizes as on the boards, the next one filling up. */
const dials = new Map();
function dial(b) {
  const from = b.size < 0 ? 0 : NEED[b.size],
    p = Math.round(((b.m - from) / (NEED[b.size + 1] - from)) * 25) * 4,
    k = b.size + '/' + b.goal + '/' + p;
  if (!dials.has(k)) {
    let x = 3,
      s = '';
    DOT.forEach((d, i) => {
      const r = d * 0.82;
      x += r;
      s += `<circle class="${i <= b.size ? 'got' : i <= b.goal ? 'go' : 'more'}" cx="${x}" cy="${31 - r}" r="${r}"/>`;
      if (i === b.size + 1)
        s += `<circle class="run" cx="${x}" cy="${31 - r}" r="${r}" pathLength="100" stroke-dasharray="${p} 200" transform="rotate(-90 ${x} ${31 - r})"/>`;
      x += r + 5;
    });
    dials.set(k, `<div class="sd-dial"><svg viewBox="0 0 ${x - 2} 34">${s}</svg></div>`);
  }
  return dials.get(k);
}
const low = [0, 1].map(() => ({ id: 0, k: 0, to: 0 })), // is the dial of this player's ball in front of it, or above?
  lift = (y, z) => y * 0.65 - z * 0.76; // how far up the picture something is, seen from this camera
/** A ball beside the wrong friend: dots along the outside of the ring lead off towards the right one. */
export function lead(marks, S, b, T) {
  const f = b?.lost && S.time < b.lost.until && !b.near?.fits && S.friends.find(q => q.id === b.lost.f);
  if (!f || wants(f) !== b.size) return;
  const turn = q => Math.atan2(q.z / 2.9, q.x / 4.6),
    from = turn(b),
    way = Math.atan2(Math.sin(turn(f) - from), Math.cos(turn(f) - from)),
    n = 6;
  for (let k = 0; k < n; k++) {
    const u = (k + ((T * 1.1) % 1)) / n,
      a = from + Math.sign(way) * (0.2 + u * Math.min(Math.abs(way), 1.1));
    if (Math.abs(a - from) > Math.abs(way)) continue;
    marks.add(RING, Math.cos(a) * 4.6, 0.1, Math.sin(a) * 2.9, 0.1 + 0.05 * u, Math.sin(u * Math.PI) * 1.4, 1);
  }
}
/**
 * held: the size of a finished ball somebody is pushing, or -1: the boards it could go to light up and the others step back.
 * aim: the size a ball is growing towards: the boards that wait for it are marked, no more.
 */
export function signs(ui, S, held, aim, human, dt) {
  const talk = []; // where something is being said already: [left, right, how high on the screen]
  for (const p of S.players) {
    if (!human(p.i)) continue;
    const b = ballOf(S, p),
      o = S.players[1 - p.i],
      at = low[p.i];
    if (b && b.by[0] === p.i && growing(b)) {
      // on the far side of the ball from whoever pushes it, so it never hangs before a face
      if (at.id !== b.id) Object.assign(at, { id: b.id, k: p.z < b.z ? 1 : 0, to: p.z < b.z ? 1 : 0 });
      if (Math.abs(p.z - b.z) > 0.25) at.to = p.z < b.z ? 1 : 0;
      at.k += (at.to - at.k) * Math.min(1, dt * 7);
      const y = (b.r * 2 + 0.55) * (1 - at.k),
        z = b.z + (b.r + 0.55) * at.k;
      ui.pin('sdball' + p.i, b.x, y, z, dial(b));
      talk.push([b.x - 1.5, b.x + 1.5, lift(y, z)]);
    }
    if (p.lines.length && p.lines[0].say !== 'Let go!') {
      const left = o.x > p.x && Math.hypot(o.x - p.x, o.z - p.z) < 3,
        wide = Math.max(
          ...p.lines.map(q => (q.say ? 0.6 + q.say.length * 0.1 : 1 + q.label.length * 0.1 + (q.hold ? 0.6 : 0))),
        );
      talk.push(left ? [p.x - wide, p.x, lift(1.05, p.z)] : [p.x, p.x + wide, lift(1.05, p.z)]);
    }
  }
  const many = openOnes(S).length > 6 ? ' sd-many' : '';
  for (const f of S.friends) {
    const w = wants(f);
    if (w < 0 || f.slots[f.n - 1]?.t < 1.2) continue; // the points for the last ball have the place first
    const y = Math.max(TOP[f.species] + 0.42, 1.5) + (S.lesson ? 0.75 : 0); // in the lesson the big arrow goes below it
    // one voice at a time: a board steps back for a dial or a spoken line in the same place, unless it is the one that is wanted
    const up = lift(y, f.z),
      hush = held !== w && talk.some(q => f.x > q[0] - 0.75 && f.x < q[1] + 0.75 && Math.abs(up - q[2]) < 0.85);
    ui.pin(
      'sd' + f.id,
      f.x * 1.04,
      y,
      f.z,
      board(f),
      (hush ? 'sd-off' : held === w ? 'sd-yes' : aim === w ? 'sd-aim' : held < 0 ? '' : 'sd-no') + many,
    );
  }
  const C = S.cloud;
  if (C && !C.on) {
    ui.pin('sdcloud', C.x1 - C.x0 > 10 ? -6.6 : (C.x0 + C.x1) * 0.73, 0.4, -3.1, CLOUD);
    const left = document.querySelector('.sd-cloud .left'),
      k = `${Math.round(100 - C.t * 10)} 200`;
    if (left && left.getAttribute('stroke-dasharray') !== k) left.setAttribute('stroke-dasharray', k);
  }
}
