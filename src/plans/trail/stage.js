// Moonlight Lagoon: six paper lanterns on a string along the front bank. Folded flat they are dark. Each bath on the trail sends
// a few fireflies over to the next one, and it fills with a breath and glows. The last is the moon. When all six glow they float
// off and stay on the streams for the rest of the evening, and new ones hang on the string. A ring of light lies on the water of
// the pool that is next, and a handful of scouts already fly from there to the one after.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LEVEL as L } from '../../level.js';
import { LANTERNS, after } from './plan.js';

const X = [-2.85, -1.86, -0.82, 0.3, 1.5, 2.8],
  R = [0.27, 0.29, 0.31, 0.34, 0.38, 0.46],
  TINT = ['#ff9a62', '#ffa656', '#ffb250', '#ffc052', '#ffd066', '#ffefb4'],
  POST = 3.62,
  Z = 4.86,
  TOP = 2.0,
  FOLDED = 0.2, // how tall a dark lantern still is
  TRIP = 0.95, // seconds from the pool to the string
  NOTE = [0, 2, 4, 7, 9, 12],
  // where they lie on the streams: a string at a time, the first three to the left and the rest to the right, clear of the
  // boulders and the bridges
  BERTH = [
    [-4.24, 4.38],
    [-4.6, 3.66],
    [-4.26, 2.98],
    [4.26, 2.98],
    [4.6, 3.66],
    [4.25, 4.38],
    [-4.17, -0.15],
    [-4.5, -0.8],
    [-4.2, -1.45],
    [4.56, 2.34],
    [4.2, 0.95],
    [4.5, -1.95],
    [-4.58, 2.4],
    [-4.2, -2.08],
    [-4.42, -3.1],
    [4.16, 2.05],
    [4.2, -2.95],
    [4.5, -4.4],
  ],
  FLEET = BERTH.length,
  ALL = LANTERNS + FLEET,
  AFLOAT = 0.42, // how high the top of one on the water is
  SHOW = 1.5, // seconds all six glow together before the first one leaves
  SAIL = 2.4; // and how long each is on its way
const rope = x => TOP - 0.42 * (1 - (x / POST) ** 2),
  part = (g, color, t, body = 0) => {
    // t: 0 hangs from the top of the lantern, 1 from its bottom, which moves as it unfolds
    const n = g.attributes.position.count,
      c = new THREE.Color(color),
      fill = (k, f) => new THREE.Float32BufferAttribute(Float32Array.from({ length: n * k }, f), k);
    g.deleteAttribute('uv');
    g.setAttribute(
      'color',
      fill(3, (_, i) => [c.r, c.g, c.b][i % 3]),
    );
    g.setAttribute(
      'aT',
      fill(2, (_, i) => (i % 2 ? body : typeof t === 'function' ? t(g.attributes.position.getY(i / 2)) : t)),
    );
    return g.index ? g.toNonIndexed() : g;
  };
/** One lantern of radius 1. The height is left to the shader: aT says how far down each point hangs. */
function lanternShape(seg) {
  const rows = 14,
    side = Array.from({ length: rows + 1 }, (_, i) => {
      const a = (0.08 + 0.84 * (i / rows)) * Math.PI; // paper over bamboo rings: every second one stands out
      return new THREE.Vector2(Math.sin(a) ** 0.8 * (i % 2 ? 1 : 0.94), -i / rows);
    }),
    paper = part(new THREE.LatheGeometry(side.reverse(), seg), '#ffffff', y => -y, 1);
  // round, so that the light falls as on a ball
  const p = paper.attributes.position,
    n = paper.attributes.normal,
    v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    v.set(p.getX(i), (y + 0.5) * 1.7, p.getZ(i)).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    p.setY(i, 0);
  }
  const at = (g, y) => g.translate(0, y, 0),
    wood = '#a3604a';
  return mergeGeometries([
    paper,
    part(at(new THREE.CylinderGeometry(0.24, 0.33, 0.12, 14), 0.04), wood, 0),
    part(at(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 5), 0.25), wood, 0),
    part(at(new THREE.CylinderGeometry(0.33, 0.24, 0.12, 14), -0.04), wood, 1),
    part(at(new THREE.SphereGeometry(0.09, 8, 6), -0.2), '#e8a53c', 1),
    part(at(new THREE.ConeGeometry(0.11, 0.42, 8), -0.42), '#d9534e', 1),
  ]);
}
const HEAD = `attribute vec4 aL; uniform float uT;
float tall(){ return mix(${FOLDED.toFixed(2)},1.,aL.x)*1.72*(1.+.02*sin(uT*1.1+aL.z)*aL.y); }`;
function lanternMaterial(time) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  m.onBeforeCompile = s => {
    s.uniforms.uT = time;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec2 aT; ${HEAD} varying vec3 vL; varying vec3 vN; varying float vD;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vL=vec3(aT.y,aL.y,step(.5,aL.w)*step(aL.w,1.5)); vN=normal; vD=aT.x;
        transformed.xz*=aT.y>.5?mix(.9,1.,aL.x):1.;
        transformed.y-=aT.x*tall();
        { float a=(sin(uT*1.15+aL.z)+.4*sin(uT*2.3+aL.z*2.))*(aL.w>1.5?.02:.05); transformed.x+=transformed.y*a; transformed.z+=transformed.y*a*.6; }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vL; varying vec3 vN; varying float vD;
        float dim(vec3 at,float r){ return smoothstep(r,r*.8,distance(normalize(vN),normalize(at))); }`,
      )
      .replace(
        '#include <color_fragment>',
        // vColor is the paper of a lit lantern on the body, and simply the color everywhere else. Dark paper is a dusky blue
        `vec3 tint=vColor.rgb;
        if(vL.x>.5){
          float rib=.86+.14*cos(vD*44.);
          if(vL.z>.5) tint*=1.-vec3(.10,.13,.2)*min(1.,dim(vec3(-.35,.5,.75),.34)+dim(vec3(.42,.3,.8),.24)+dim(vec3(.05,-.1,1.),.17)+dim(vec3(.5,.75,.3),.2)+dim(vec3(-.62,.02,.75),.15));
          diffuseColor.rgb*=mix(vec3(.42,.41,.72)*(.72+.28*cos(vD*44.)),tint*rib,vL.y);
        } else diffuseColor.rgb*=tint;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `if(vL.x>.5){ float mid=.42+.85*pow(sin(clamp(vD,0.,1.)*3.14159),.8); totalEmissiveRadiance+=tint*tint*vL.y*mid*(.8+.2*cos(vD*44.)); }`,
      );
  };
  return m;
}
/** Soft round light: facing the camera, or lying on the ground. */
const glowMaterial = (flat, strength) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aL; varying vec2 vUv; varying vec3 vC; void main(){ vUv=uv-.5; vC=instanceColor*aL.y;
      ${flat ? 'vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.);' : 'vec4 m=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.); m.xy+=position.xy*length(instanceMatrix[0].xyz); m.z+=.3;'}
      gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vC; void main(){ float d=max(1.-length(vUv)*2.,0.); gl_FragColor=vec4(vC*d*d*(d*.6+.4)*${strength},1.); }`,
  });
const RING_F = `varying vec2 vP; uniform float uT,uA; void main(){ float a=atan(vP.y,vP.x),d=length(vP);
  float edge=smoothstep(.70,.93,d)*smoothstep(1.,.95,d), run=.5+.5*sin(a*3.-uT*1.6), pearl=pow(.5+.5*sin(a*22.+uT*.8),6.);
  gl_FragColor=vec4(vec3(1.,.8,.38)*edge*(.34+.4*run+.7*pearl*smoothstep(.86,.93,d))*uA,1.); }`;
const POINTS_V = `attribute float a; varying float v; uniform float px; void main(){ v=a; vec4 m=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*m; gl_PointSize=px*(.2+.22*a)/-m.z; }`,
  POINTS_F = `varying float v; void main(){ float d=length(gl_PointCoord-.5)*2.; float k=pow(max(1.-d,0.),2.6)+smoothstep(.26,.1,d)*1.5; gl_FragColor=vec4(vec3(1.,.84,.4)*k*v*1.4,1.); }`;

export function createStage(scene, { quality, ctx }) {
  const root = new THREE.Group(),
    owned = [],
    own = o => {
      owned.push(o);
      return o;
    },
    time = { value: 0 },
    state = own(new THREE.InstancedBufferAttribute(new Float32Array(ALL * 4), 4)), // open, glow, own rhythm, 1: the moon, 2: afloat
    many = (geometry, material) => {
      const m = new THREE.InstancedMesh(own(geometry), own(material), ALL);
      geometry.setAttribute('aL', state);
      m.frustumCulled = false;
      root.add(m);
      return m;
    },
    paper = many(lanternShape(quality > 1 ? 28 : 18), lanternMaterial(time)),
    halo = many(new THREE.PlaneGeometry(1, 1), glowMaterial(false, '.62')),
    pools = many(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glowMaterial(true, '.5')),
    M = new THREE.Matrix4(),
    C = new THREE.Color(),
    at = X.map((x, i) => new THREE.Vector3(x, rope(x) - R[i] * 0.42, Z));
  root.name = 'trail';
  halo.renderOrder = pools.renderOrder = 6;
  /** Lantern i hangs or floats here with radius r. low: where its light falls. 0 puts it away. */
  const place = (i, x, y, z, r, low, wide = 8) => {
    paper.setMatrixAt(i, M.makeScale(r, r, r).setPosition(x, y, z));
    halo.setMatrixAt(i, M.makeScale(r * 6.4, 1, 1).setPosition(x, y - r * 0.86, z));
    pools.setMatrixAt(i, M.makeScale(r * wide, 1, r * 5).setPosition(x, low, z - (wide > 6 ? 0.25 : 0)));
  };
  // a round tray for each one on the water
  const trays = new THREE.InstancedMesh(
    own(new THREE.CylinderGeometry(1, 0.78, 0.34, 14)),
    own(new THREE.MeshStandardMaterial({ color: '#8c5a44', roughness: 0.85 })),
    FLEET,
  );
  trays.frustumCulled = false;
  root.add(trays);
  for (let i = 0; i < ALL; i++) {
    const k = i % LANTERNS;
    for (const m of [paper, halo, pools]) m.setColorAt(i, C.set(TINT[k]));
    state.setXYZW(i, 0, 0, i * 1.9, i >= LANTERNS ? 2 : k === LANTERNS - 1 ? 1 : 0);
    if (i < LANTERNS) place(i, at[i].x, at[i].y, Z, R[i], 0.045);
    else {
      place(i, 0, -9, 0, 0, -9);
      trays.setMatrixAt(i - LANTERNS, M.makeScale(0, 0, 0));
    }
  }
  // two posts with the rope between them
  {
    const wood = new THREE.Color('#8c4238'),
      cord = new THREE.Color('#a87c56'),
      gold = new THREE.Color('#e8a53c'),
      stone = new THREE.Color('#8f88a8'),
      paint = (g, c) => {
        g.deleteAttribute('uv');
        const n = g.attributes.position.count;
        g.setAttribute(
          'color',
          new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3),
        );
        return g.index ? g.toNonIndexed() : g;
      },
      line = new THREE.CatmullRomCurve3(
        Array.from({ length: 15 }, (_, i) => {
          const x = (i / 7 - 1) * POST;
          return new THREE.Vector3(x, rope(x), Z);
        }),
      ),
      bits = [paint(new THREE.TubeGeometry(line, 48, 0.02, 5), cord)];
    for (const s of [-1, 1])
      bits.push(
        paint(new THREE.CylinderGeometry(0.06, 0.085, TOP + 0.1, 10).translate(s * POST, (TOP + 0.1) / 2, Z), wood),
        paint(new THREE.CylinderGeometry(0.02, 0.17, 0.12, 4).rotateY(0.785).translate(s * POST, TOP + 0.16, Z), wood),
        paint(new THREE.SphereGeometry(0.075, 10, 8).translate(s * POST, TOP + 0.25, Z), gold),
        paint(new THREE.CylinderGeometry(0.17, 0.23, 0.14, 9).translate(s * POST, 0.05, Z), stone),
      );
    const posts = new THREE.Mesh(
      own(mergeGeometries(bits)),
      own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })),
    );
    posts.castShadow = posts.receiveShadow = true;
    root.add(posts);
  }
  // the light on the water of the pool that is next
  const ringU = { uT: time, uA: { value: 0 } },
    ring = new THREE.Mesh(
      own(new THREE.RingGeometry(0.68, 1, 72, 1).rotateX(-Math.PI / 2)),
      own(
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: ringU,
          vertexShader:
            'varying vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader: RING_F,
        }),
      ),
    );
  ring.renderOrder = 6;
  root.add(ring);
  // fireflies on an errand: scouts on their way to the pool after, and couriers with the light for the next lantern
  const SCOUTS = [6, 9, 12, 14][quality],
    SQUAD = 9,
    TRIPS = 2,
    N = SCOUTS + SQUAD * TRIPS,
    pos = own(new THREE.BufferAttribute(new Float32Array(N * 3), 3)),
    al = own(new THREE.BufferAttribute(new Float32Array(N), 1)),
    px = { value: 1 },
    size = new THREE.Vector2(),
    swarm = new THREE.Points(
      own(new THREE.BufferGeometry()),
      own(
        new THREE.ShaderMaterial({
          uniforms: { px },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          vertexShader: POINTS_V,
          fragmentShader: POINTS_F,
        }),
      ),
    );
  swarm.geometry.setAttribute('position', pos);
  swarm.geometry.setAttribute('a', al);
  swarm.frustumCulled = false;
  swarm.renderOrder = 7;
  swarm.onBeforeRender = (r, s, c) => {
    px.value = r.getDrawingBufferSize(size).y * c.projectionMatrix.elements[5] * 0.5;
  };
  root.add(swarm);
  scene.add(root);

  const open = X.map(() => 0),
    due = X.map(() => 0), // when each lantern may light: its fireflies are still on the way until then
    kick = X.map(() => 0),
    keep = X.map(() => 0), // still up there with its light until then, although the sim has a new string already
    hang = X.map(() => 1), // a new one grows into its place
    boats = BERTH.map(() => ({ on: false, t0: 0, there: false })),
    trips = Array.from({ length: TRIPS }, () => ({ t: 9, from: at[0], to: 0, e: null }));
  let t = 0,
    day = null,
    turn = 0,
    ringAt = -1,
    way = -1,
    wayA = 0;
  const top = k => (L.pools[k].kind === 'tub' ? 0.5 : 0.17);
  function fly(dt, S) {
    // scouts: a thin stream from the pool that is next to the one after it
    if (way !== S.fly) {
      wayA = Math.max(0, wayA - dt * 2.5);
      if (!wayA) way = S.fly;
    } else wayA = Math.min(1, wayA + dt * 1.2);
    const A = way < 0 ? null : L.pools[way],
      B = A && L.pools[after(way)];
    for (let i = 0; i < SCOUTS; i++) {
      const u = (i / SCOUTS + t * 0.13) % 1,
        e = u * u * (3 - 2 * u);
      if (A) {
        const side = 0.22 * Math.sin(t * 1.7 + i * 2.4);
        pos.setXYZ(
          i,
          A.x + (B.x - A.x) * e + side,
          0.55 + 0.75 * Math.sin(u * Math.PI) + 0.1 * Math.sin(t * 2.3 + i * 1.3),
          A.z + (B.z - A.z) * e + 0.18 * Math.cos(t * 1.3 + i * 1.9),
        );
      }
      al.setX(i, A ? wayA * Math.sin(u * Math.PI) ** 0.7 * (0.32 + 0.2 * Math.sin(t * 3 + i * 1.7)) : 0);
    }
    trips.forEach((q, j) => {
      q.t += dt;
      if (q.e && q.t >= TRIP) {
        arrived(q.to, q.e);
        q.e = null;
      }
      for (let i = 0; i < SQUAD; i++) {
        const n = SCOUTS + j * SQUAD + i,
          u = Math.min(1, Math.max(0, (q.t - i * 0.035) / (TRIP - 0.15))),
          e = u * u * (3 - 2 * u),
          to = at[q.to],
          w = 0.34 * (1 - e) + 0.1,
          a = i * 2.4 + q.t * 5;
        pos.setXYZ(
          n,
          q.from.x + (to.x - q.from.x) * e + Math.cos(a) * w,
          0.6 + (to.y - R[q.to] - 0.6) * e + 1.5 * Math.sin(e * Math.PI) + Math.sin(a) * w * 0.5,
          q.from.z + (to.z - q.from.z) * e + Math.sin(a) * w,
        );
        al.setX(n, q.t < TRIP + 0.35 ? Math.min(1, u * 8) * Math.min(1, (TRIP + 0.35 - q.t) * 3) : 0);
      }
    });
    pos.needsUpdate = al.needsUpdate = true;
  }
  /** The fireflies reach the string: that lantern fills with light. */
  function arrived(n, e) {
    const { fx, ui, audio, hap, pan } = ctx,
      spark = (i, count) => fx.burst('sparkle', at[i].x, at[i].y - R[i], Z, { count, color: TINT[i] });
    kick[n] = 1;
    audio.play('lantern', { pitch: 2 ** (NOTE[n] / 12), pan: pan(at[n].x) });
    spark(n, 6);
    if (!e.full) return;
    // the moon is up: light runs along the whole string
    kick.fill(1);
    at.forEach((_, i) => spark(i, 7));
    audio.play('star', { gain: 0.8 });
    ui.float(0, 1.3, Z - 1.2, 'All six lanterns!', 'Off they float, and new ones go up', 2.8, '', 3);
    for (const i of [0, 1]) hap(i, 0.15, 0.35, 160);
  }
  /** The lanterns on the water: from their place on the string in a low arc to where they stay, rocking a little. */
  function float(away) {
    let moved = false;
    boats.forEach((b, n) => {
      const on = b.t0 > 0 || n < away,
        i = LANTERNS + n,
        k = n % LANTERNS;
      if (!on) {
        if (!b.on) return;
        b.on = false;
        place(i, 0, -9, 0, 0, -9);
        trays.setMatrixAt(n, M.makeScale(0, 0, 0));
        state.setY(i, 0);
        moved = true;
        return;
      }
      if (b.t0 > t) return; // not its turn yet
      const u = b.t0 ? Math.min(1, (t - b.t0) / SAIL) : 1,
        e = u * u * (3 - 2 * u),
        [bx, bz] = BERTH[n],
        rock = Math.sin(t * 0.9 + n * 2.1),
        r = R[k] + (0.235 + k * 0.008 - R[k]) * e,
        x = at[k].x + (bx - at[k].x) * e + rock * 0.03 * u,
        z = Z + (bz - Z) * e,
        y = at[k].y + (AFLOAT - at[k].y) * e * e + 0.7 * Math.sin(u * Math.PI) + rock * 0.012 * u,
        s = Math.min(1, u * 1.6) * 0.3;
      if (u === 1 && !b.there && b.t0) ctx.fx.burst('sparkle', bx, 0.1, bz, { count: 4, color: TINT[k] });
      b.on = true;
      b.there = u === 1;
      place(i, x, y, z, r, 0.045 - 0.14 * e, 6);
      trays.setMatrixAt(n, M.makeScale(s, s, s).setPosition(x, y - r * 1.72 - 0.06, z));
      state.setX(i, 1);
      state.setY(i, 0.86 + 0.1 * Math.sin(t * 1.3 + n * 1.7));
      moved = true;
    });
    if (moved) for (const m of [paper, halo, pools, trays]) m.instanceMatrix.needsUpdate = true;
  }
  return {
    update(dt, S, { mode } = {}) {
      dt = Math.min(dt, 0.1);
      t += dt;
      time.value = t;
      const onShow = mode === 'title' || mode === 'garden', // nobody is playing: the lagoon at its best
        // and at the end of the day the string glows as well, however far it got
        show = onShow || mode === 'results' ? LANTERNS : (S.trail?.lit ?? 0);
      if (day !== S) {
        day = S;
        due.fill(0);
        keep.fill(0);
        for (const b of boats) b.t0 = 0;
        trips.forEach(q => Object.assign(q, { t: 9, e: null }));
      }
      float(onShow ? 2 * LANTERNS : (S.trail?.away ?? 0));
      for (let i = 0; i < LANTERNS; i++) {
        const last = keep[i] > 0 && t < keep[i];
        if (keep[i] && !last) {
          // this one has just left: the next hangs there small and dark, and grows
          keep[i] = open[i] = hang[i] = 0;
        }
        const lit = last ? i < LANTERNS - 1 || t >= due[i] : i < show && t >= due[i];
        if (hang[i] < 1) {
          hang[i] = Math.min(1, hang[i] + dt * 1.4);
          place(i, at[i].x, at[i].y, Z, R[i] * Math.max(0.01, hang[i] * (2 - hang[i])), 0.045);
          paper.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = pools.instanceMatrix.needsUpdate = true;
        }
        // in with a quick breath, out with a long slow one
        open[i] += ((lit ? 1 : 0) - open[i]) * (1 - Math.exp(-dt * (lit ? 5.5 : 1.5)));
        kick[i] = Math.max(0, kick[i] - dt * 1.6);
        const puff = kick[i] * Math.sin(kick[i] * 9) * 0.22,
          e = open[i] * open[i] * (3 - 2 * open[i]);
        state.setX(i, Math.max(0, e + puff));
        state.setY(i, e * (0.9 + 0.1 * Math.sin(t * 1.7 + i * 1.3)) + Math.max(0, puff));
      }
      state.needsUpdate = true;
      // the ring fades here and comes up there
      turn += ((ringAt === S.fly && S.fly >= 0 ? 1 : 0) - turn) * (1 - Math.exp(-dt * 6));
      if (ringAt !== S.fly && turn < 0.04) {
        ringAt = S.fly;
        const P = L.pools[S.fly];
        if (P) {
          ring.position.set(P.x, top(S.fly), P.z);
          ring.scale.set(P.rx * 0.98, 1, P.rz * 0.98);
        }
      }
      ring.visible = turn > 0.01;
      ringU.uA.value = turn;
      fly(dt, S);
    },
    handle(e) {
      const { fx, ui, audio } = ctx;
      if (e.type === 'bath') {
        const n = e.n - 1,
          tub = L.pools[e.i].kind === 'tub';
        if (e.pts)
          ui.float(
            e.x,
            // at the feet of whoever stands by the pool, not over their names. In front of the tub hang the lanterns
            tub ? 0.5 : 0.1,
            L.pools[e.i].door.z + (tub ? 0 : 0.9),
            e.step ? 'Lantern light' : 'Good company',
            `+${e.pts}${e.guests > 1 ? ' each' : ''}`,
            1.9,
          );
        if (!e.step) return true;
        const q = trips.reduce((a, b) => (b.t > a.t ? b : a));
        Object.assign(q, { t: 0, from: L.pools[e.i], to: n, e });
        due[n] = Math.max(t + TRIP, keep[n] + 0.7);
        if (e.full)
          for (let i = 0; i < LANTERNS; i++) {
            keep[i] = due[n] + SHOW + i * 0.14;
            boats[(e.lit - LANTERNS + i) % FLEET].t0 = keep[i];
          }
        fx.burst('sparkle', e.x, 0.9, e.z, { count: 8, color: '#ffd873' });
        return true;
      }
      if (e.type === 'astray') {
        audio.play('sigh', { pan: ctx.pan(0) });
        ui.float(-1.5, 0.2, Z + 1, 'The fireflies come along', e.was ? 'The lanterns take a breath' : '', 2.2);
        fx.burst('sparkle', e.x, 0.8, e.z, { count: 5, color: '#ffd873' });
        for (let i = e.lit; i < e.was; i++) due[i] = 0;
        return true;
      }
      return false;
    },
    dispose() {
      root.removeFromParent();
      for (const o of owned) o.dispose?.();
      for (const m of [paper, halo, pools, trays]) m.dispose();
    },
  };
}
