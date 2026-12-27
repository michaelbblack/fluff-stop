// Clean, fur-free parts: eyes, nose, mouth, bill, whiskers (one draw, rigid to the head bone) and the staff apron (one draw, skinned).
import * as THREE from 'three';
import { B } from './chars-bake.js';
import { ss, col } from './chars-species.js';
import { RICH } from './render-rich.js';
import { skinnedMaterial } from './chars-fur.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  { PI, sin, cos, abs, min, max, sqrt, sign } = Math;

// where the face features sit on the head surface (also tells the fur to stay short there)
export function placeFace(bk) {
  const F = bk.sp.face,
    anchors = [],
    f = {};
  const at = (x, y, off = 0) => {
    const s = bk.front(x, y);
    return s.p.addScaledVector(s.n, off);
  };
  f.eyes = [1, -1].map(s => {
    const q = bk.front(F.eye.x * s, F.eye.y);
    const N = q.n
        .clone()
        .multiplyScalar(0.55)
        .add(V(0, 0.0, 0.45))
        .normalize(),
      X = V(0, 1, 0).cross(N).normalize(),
      Y = N.clone().cross(X);
    anchors.push({ ...pick(q.p), r: F.eye.r, fall: 2.1 });
    return { p: q.p, N, X, Y };
  });
  if (F.nose) {
    const p = at(0, F.nose.y);
    anchors.push({ ...pick(p), r: F.nose.w * 1.1, fall: 3 });
  }
  if (F.mouth)
    for (const x of [-0.6, 0, 0.6])
      anchors.push({ ...pick(at(x * F.mouth.w, F.mouth.y - F.mouth.w * 0.3)), r: F.mouth.w * 0.75, fall: 2.2 });
  if (F.bill) anchors.push({ ...pick(at(0, F.bill.y)), r: F.bill.w * 1.1, fall: 2.1 });
  f.at = at;
  f.anchors = anchors;
  const ck = F.cheek;
  const cp = at(ck[0], ck[1]);
  f.cheek = new THREE.Vector4(cp.x, cp.y, cp.z, ck[2] * 1.25);
  return f;
}
const pick = p => ({ x: p.x, y: p.y, z: p.z });

export function buildFace(bk, f, coat) {
  const F = bk.sp.face,
    P = [],
    Q = [],
    N = [],
    K = [],
    U = [],
    I = [];
  const vert = (p, q, n, k, u, v, part) => {
    P.push(p.x, p.y, p.z);
    Q.push(q.x, q.y, q.z);
    N.push(n.x, n.y, n.z);
    K.push(...k);
    U.push(u, v, part);
    return P.length / 3 - 1;
  };
  const grid = (rows, cols, fn) => {
    const b = P.length / 3;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) fn(i / rows, j / cols);
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        const a = b + i * (cols + 1) + j;
        I.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2);
      }
  };
  // domed disc in a local frame; shape(theta)->[x,y] outline
  const dome = (p, X, Y, Z, shape, bulge, k, part, flat = false, rows = 7, cols = 28) =>
    grid(rows, cols, (r, t) => {
      const a = t * PI * 2,
        s = shape(a),
        rr = sin((r * PI) / 2),
        h = cos((r * PI) / 2),
        v = V()
          .copy(p)
          .addScaledVector(X, s[0] * rr)
          .addScaledVector(Y, s[1] * rr)
          .addScaledVector(Z, bulge * h - 0.006 * r);
      const n = V()
        .addScaledVector(X, cos(a) * rr * 0.8)
        .addScaledVector(Y, sin(a) * rr * 0.8)
        .addScaledVector(Z, h + 0.25)
        .normalize();
      const q = flat
        ? V()
            .copy(v)
            .addScaledVector(Y, -s[1] * rr - F.eye.r * 0.12)
        : v;
      vert(v, q, n, k, cos(a) * rr, sin(a) * rr, part);
    });
  // rounded stroke along two morph curves
  const stroke = (c0, c1, rad, k, part, steps = 16) => {
    const sides = 6,
      a0 = [],
      a1 = [];
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * 2 - 1;
      a0.push(c0(t));
      a1.push(c1(t));
    }
    const T = V(),
      S = V(),
      Z = V(0, 0, 1),
      O = V();
    const at = (A, i, a, o) => {
      T.subVectors(A[min(i + 1, steps)], A[max(i - 1, 0)]).normalize();
      S.crossVectors(Z, T).normalize();
      const w = rad * sqrt(max(0.02, 1 - abs((i / steps) * 2 - 1) ** 6));
      return o
        .copy(A[i])
        .addScaledVector(S, cos(a) * w)
        .addScaledVector(Z, sin(a) * w * 0.8);
    };
    grid(steps, sides, (u, v) => {
      const i = Math.round(u * steps),
        a = v * PI * 2,
        p = at(a0, i, a, V()),
        q = at(a1, i, a, V());
      O.subVectors(p, a0[i]).normalize();
      vert(p, q, O, k, 0, 0, part);
    });
  };

  const line = col(coat.line),
    iris = col(coat.eye);
  for (const e of f.eyes) {
    const r = F.eye.r;
    dome(
      e.p,
      e.X,
      e.Y,
      e.N,
      a => [cos(a) * r, sin(a) * r * F.eye.ry],
      r * 0.5,
      iris,
      e.p.x > 0 ? 1 : 1.25,
      true,
      8,
      32,
    );
    const s = sign(e.p.x),
      arc = (amp, y0) => t => {
        const o = V()
            .copy(e.p)
            .addScaledVector(e.X, t * r * 1.02)
            .addScaledVector(e.Y, y0 * r + amp * r * (1 - t * t * 1.15) - t * s * r * 0.06)
            .addScaledVector(e.N, 0.12),
          d = min(0.17, bk.ray(o.x, o.y, o.z, -e.N.x, -e.N.y, -e.N.z, 0.2));
        return o.addScaledVector(e.N, 0.012 - d);
      };
    stroke(arc(0.72, -0.28), arc(-0.6, 0.1), r * 0.135, coat.arc ? col(coat.arc) : line, 2);
  }
  if (F.nose) {
    const n = F.nose,
      s = bk.front(0, n.y),
      Z = s.n
        .clone()
        .add(V(0, 0, 0.5))
        .normalize(),
      X = V(1, 0, 0),
      Y = Z.clone().cross(X),
      nk = col(coat.nose);
    const tri = a => {
        const c = cos(a),
          q = sin(a),
          k = 1 + 0.3 * q;
        return [sign(c) * abs(c) ** 0.85 * n.w * k, (q > 0 ? q * 0.8 : q * 1.15) * n.h];
      },
      dog = a => [cos(a) * n.w * (1 + 0.16 * sin(a)), sin(a) * n.h];
    if (n.type === 'capy') {
      dome(s.p, X, Y, Z, a => [cos(a) * n.w, sin(a) * n.h], 0.016, nk, 0);
      for (const q of [1, -1])
        dome(
          s.p
            .clone()
            .addScaledVector(X, q * n.w * 0.52)
            .addScaledVector(Z, 0.0115),
          X.clone()
            .addScaledVector(Y, -0.35 * q)
            .normalize(),
          Y,
          Z,
          a => [cos(a) * 0.017, sin(a) * 0.0085],
          0.003,
          col('#2a1816'),
          0,
          false,
          3,
          12,
        );
    } else
      dome(
        s.p.clone().addScaledVector(Z, 0.004),
        X,
        Y,
        Z,
        n.type === 'tri' ? tri : dog,
        n.w * (n.type === 'dog' ? 0.62 : 0.5),
        nk,
        5,
      );
    if (F.mouth) {
      const y1 = n.y - n.h * 0.8,
        y2 = F.mouth.y;
      stroke(
        t => f.at(0, y1 + ((y2 - y1) * (t + 1)) / 2, 0.006),
        t => f.at(0, y1 + ((y2 - y1) * (t + 1)) / 2, 0.006),
        0.0045,
        line,
        0,
        4,
      );
    }
  }
  if (F.mouth) {
    const m = F.mouth,
      w = m.w,
      th = max(0.0052, w * 0.125);
    const sm = (k, d, up) => t => {
      const u = abs(t);
      return f.at(t * w * k, m.y - d * w * sin(min(1, u * 1.12) * PI) ** 0.8 + up * w * u * u * u, 0.0065);
    };
    const glum = (k, d) => t => f.at(t * w * k, m.y - d * w * Math.abs(t) ** 1.7, 0.0065);
    stroke(
      m.frown ? glum(1, 0.62) : sm(1, 0.4, 0.12),
      m.frown ? glum(1.05, 0.4) : sm(1.28, 0.42, 0.42),
      th,
      line,
      3,
      24,
    );
    // open smile: a soft pink D that unrolls below the lip line
    const open = (r, t, o) => {
      const a = PI * t,
        x = cos(a) * w * 0.74,
        y = -sin(a) * w * 0.98;
      return f.at(
        x * r,
        m.y - 0.012 * o + (y * r - w * 0.22 * (1 - abs((x * r) / w))) * o - (1 - o) * 0.004,
        0.004 * o - 0.012 * (1 - o),
      );
    };
    const dark = col('#a03c4a'),
      tongue = col('#ff8d94');
    grid(5, 14, (r, t) => {
      const q = open(r, t, 1);
      vert(
        open(r, t, 0),
        q,
        V(0, 0.1, 1),
        dark.map((d, i) => d + (tongue[i] - d) * ss(0.35, 0.75, (m.y - q.y) / w - 0.18)),
        0,
        0,
        4,
      );
    });
  }
  if (F.bill) {
    const b = F.bill,
      base = bk.front(0, b.y).p,
      k = col(coat.bill),
      k2 = k.map((v, i) => v * [0.92, 0.8, 0.7][i]);
    const bill = (up, open) => (r, t) => {
      const a = up ? PI * t : PI + PI * t,
        L = up ? b.l : b.l * 0.84,
        z = r * L;
      const prof =
        (1 - 0.2 * sin(r * PI * 0.9)) *
        (r > 0.7 ? sqrt(max(0, 1 - ((r - 0.7) / 0.3) ** 2)) * 1.0 : 1) *
        (up ? 1 : 0.86);
      const x = cos(a) * b.w * prof,
        hh = up
          ? b.h * (1.25 - 0.75 * r) * (r > 0.8 ? sqrt(max(0, 1 - ((r - 0.8) / 0.2) ** 2)) : 1)
          : b.h * 0.62 * (1 - 0.3 * r) * (r > 0.8 ? sqrt(max(0, 1 - ((r - 0.8) / 0.2) ** 2)) : 1);
      const smile = 0.022 * (1 - r) * (x / b.w) ** 2 * 1.6 + 0.02 * r * r;
      return V(
        x,
        b.y + sin(a) * hh + smile - (up ? 0 : 0.003) - open * z * (up ? 0.1 : 0.4),
        base.z - 0.045 + z + 0.035 - (x / b.w) ** 2 * 0.035 * (1 - r),
      );
    };
    for (const up of [true, false]) {
      const p0 = bill(up, 0),
        p1 = bill(up, 1);
      grid(12, 16, (r, t) => {
        const a = up ? PI * t : PI + PI * t;
        vert(p0(r, t), p1(r, t), V(cos(a), sin(a) * 1.2, r * r).normalize(), up ? k : k2, 0, 0, 6);
      });
    }
    const p0 = bill(true, 0); // tongue-side fill so the open bill looks soft and pink
    grid(8, 4, (r, t) => {
      const L = p0(r * 0.92, 0),
        R = p0(r * 0.92, 1),
        q = bill(false, 1)(r * 0.92, 0),
        q2 = bill(false, 1)(r * 0.92, 1);
      vert(V().lerpVectors(L, R, t), V().lerpVectors(q, q2, t), V(0, 1, 0.4), col('#f0707c'), 0, 0, 6);
    });
    for (const s of [1, -1]) {
      const c = p0(0.3, 0.5 - s * 0.16);
      dome(
        c.add(V(0, 0.001, 0)),
        V(1, 0, 0),
        V(0, 0.35, 0.94),
        V(0, 0.94, -0.35),
        a => [cos(a) * 0.006, sin(a) * 0.01],
        0.002,
        k2.map(v => v * 0.55),
        0,
        false,
        3,
        10,
      );
    }
  }
  if (F.whisk)
    for (const s of [1, -1])
      for (let i = 0; i < 3; i++) {
        const y = F.mouth.y - 0.002 + (i - 1) * 0.016,
          p = f.at(s * F.mouth.w * 1.35, y, 0.004),
          L = 0.17 * F.whisk;
        const c = t => {
          const u = (t + 1) / 2;
          return V(p.x + s * L * u, p.y + (i - 1) * -0.03 * u * -1 - 0.02 * u * u, p.z - 0.05 * u + 0.03 * sin(u * 2));
        };
        stroke(c, c, 0.0017, [1, 0.97, 0.92], 0, 7);
      }

  const g = new THREE.BufferGeometry(),
    A = (a, s) => new THREE.Float32BufferAttribute(a, s);
  g.setAttribute('position', A(P, 3));
  g.setAttribute('aQ', A(Q, 3));
  g.setAttribute('normal', A(N, 3));
  g.setAttribute('aCol', A(K, 3));
  g.setAttribute('aU', A(U, 3));
  g.setIndex(I);
  g.boundingSphere = new THREE.Sphere(V(0, 0.7, 0), 1.2);
  return g;
}
// the showpiece eye: streaked iris, a lit bowl opposite the light, a window of sky in the wet of it
const EYE = `{ float an=atan(u.y,u.x),q=length(u-vec2(0.,.05)); float st=.5+.5*sin(an*23.+sin(an*7.)*2.); st=mix(st,.5+.5*sin(an*51.+1.7),.4); float band=smoothstep(.54,.66,q)*(1.-smoothstep(.80,.93,r)); diffuseColor.rgb*=1.+band*(st-.45)*.55; diffuseColor.rgb+=vCol*band*smoothstep(.1,-.8,u.y)*.35;
  diffuseColor.rgb+=vCol*.10*smoothstep(.62,.50,q)*smoothstep(.2,-.5,u.y); float sky=smoothstep(.05,.95,u.y+.12*u.x)*smoothstep(1.,.72,r); diffuseColor.rgb+=vec3(.20,.27,.34)*sky*.38; float rim=smoothstep(.80,.97,r); diffuseColor.rgb+=vec3(.10,.11,.13)*rim*smoothstep(-.4,-.9,u.y); }`;
// U.uFace = (open, sleepy 0..1, smile, spare)
export function faceMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.42, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec4 uFace; in vec3 aQ,aCol,aU; out vec3 vCol,vU;')
      .replace(
        '#include <begin_vertex>',
        `vCol=aCol; vU=aU; float pt=aU.z; float w=pt<.5||pt>4.5?(pt>5.5?smoothstep(.35,1.,uFace.z):0.):pt<1.5?1.-uFace.x:pt<2.5?uFace.y:pt<4.5?uFace.z:0.; vec3 transformed=mix(position,aQ,w);
bool hide=(pt>.5&&pt<1.5&&uFace.x<.14)||(pt>1.5&&pt<2.5&&uFace.x>=.14)||(pt>3.5&&pt<4.5&&uFace.z<.08);`,
      )
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nif(hide) gl_Position=vec4(3.,3.,3.,1.);');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec4 uFace; uniform vec3 uLid; uniform float uSlant; in vec3 vCol,vU;',
      )
      .replace(
        '#include <map_fragment>',
        `diffuseColor.rgb=vCol; float hi=0.; bool eye=vU.z>.5&&vU.z<1.5;
  if(eye){ vec2 u=vU.xy; float r=length(u); float pup=length(u-vec2(0.,.05));
    vec3 ir=mix(vCol*.32,vCol*1.25,smoothstep(.35,-.85,u.y)); vec3 dk=vec3(.018,.010,.014);
    diffuseColor.rgb=mix(dk,ir,smoothstep(.56,.68,pup)*(1.-smoothstep(.84,.95,r)));
    diffuseColor.rgb+=vCol*.22*smoothstep(.5,0.,length((u-vec2(0.,-.42))*vec2(.8,1.5)));
    ${RICH.on ? EYE : ''}
    float aa=max(fwidth(u.x),.02); hi=smoothstep(.29+aa,.29-aa,length((u-vec2(-.27,.36))*vec2(1.,.92)))+smoothstep(.125+aa,.125-aa,length(u-vec2(.33,-.36)))*.85; }
  if(eye&&uFace.w>0.){ float y=1.-uFace.w*1.6-vU.x*vU.x*.18-(vU.z>1.1?-1.:1.)*vU.x*uSlant; float a=max(fwidth(vU.y),.02),k=smoothstep(y-a,y+a,vU.y); diffuseColor.rgb=mix(diffuseColor.rgb,mix(uLid*.35,uLid,smoothstep(y+.05,y+.13,vU.y)),k); hi*=1.-k; }
  if(vU.z>4.5&&vU.z<5.5) hi=smoothstep(.34,.12,length((vU.xy-vec2(-.25,.42))*vec2(.8,1.7)))*.42;`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=eye?(uFace.w>0.?.4:.16):vU.z>4.5?.32:.55;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(vNormal);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(.92,.94,.96)*hi;');
  };
  m.customProgramCacheKey = () => 'plushFace' + RICH.on;
  return m;
}

// ------------------------------------------------------------------ apron
export function buildApron(bk) {
  // species with waistApron leave out the bib and straps
  const wide = bk.sp.o?.rump, // round hips: the skirt goes over the thighs as well, and the bow ties above the tail
    f = bk.partial(q => q.tag === 'torso' || (wide && q.tag === 'leg')),
    fa = bk.partial(q => q.tag === 'torso' || q.tag === 'arm');
  const rad = (th, y, g = f) => {
    const dx = sin(th),
      dz = cos(th);
    let t = 0.7;
    for (let i = 0; i < 60; i++) {
      const d = g(dx * t, y, dz * t);
      if (d < 0.0008) break;
      t -= d * 0.8;
      if (t < 0.02) break;
    }
    return max(t, 0.02);
  };
  const P = [],
    K = [],
    BI = [],
    BW = [],
    I = [];
  const vert = (x, y, z, u, v, e, part, leg = 0) => {
    P.push(x, y, z);
    K.push(u, v, e, part);
    const c = ss(0.36, 0.54, y),
      l = leg * (wide ? 0.55 : 0.45);
    BI.push(B.body, B.chest, B.legL, B.legR);
    const s = ss(-0.09, 0.09, x);
    const w = [(1 - c) * (1 - l), c * (1 - l), l * s, l * (1 - s)].map(v => Math.round(v * 255));
    w[0] += 255 - w[0] - w[1] - w[2] - w[3];
    BW.push(...w);
  };
  const grid = (r, c, fn) => {
    const b = P.length / 3;
    for (let i = 0; i <= r; i++) for (let j = 0; j <= c; j++) fn(i / r, j / c);
    for (let i = 0; i < r; i++)
      for (let j = 0; j < c; j++) {
        const a = b + i * (c + 1) + j;
        I.push(a, a + c + 1, a + 1, a + 1, a + c + 1, a + c + 2);
      }
  };
  const Wy = wide ? 0.505 : 0.475,
    off = 0.023 + (bk.sp.real ? 0.004 + max(0, (bk.sp.o.coat || 1) - 1) * 0.016 : 0),
    hq = bk.sp.real ? 3 : 1,
    fold = (th, v) =>
      hq > 1
        ? (sin(th * 13 + 1.1) * 0.0042 + sin(th * 21 - v * 2.2) * 0.0026 + sin(th * 5.3 + 2) * 0.003) * v ** 1.4
        : 0;
  // skirt
  grid(10 * hq, 40 * hq, (v, u) => {
    const th = (u * 2 - 1) * 1.85,
      round = max(0, abs(u * 2 - 1) - 0.72) / 0.28,
      y = Wy - v * (Wy - 0.22 - 0.1 * round * round);
    const r =
      max(rad(th, max(y, 0.33)), rad(th, Wy - 0.02) * 0.9) +
      off +
      v * v * 0.03 +
      sin(th * 8) * 0.007 * v * v +
      fold(th, v);
    vert(
      sin(th) * r,
      y,
      cos(th) * r,
      th * 0.22,
      y,
      min((1 - v) * 0.24, (1 - abs(u * 2 - 1)) * 0.36),
      0,
      (wide ? ss(0.3, 0.95, v) : v) * ss(1.6, 0.9, abs(th)),
    );
  });
  // bib
  if (!bk.sp.waistApron)
    grid(8 * hq, 14 * hq, (v, u) => {
      const y = Wy - 0.01 + v * 0.165,
        hw = 0.118 - 0.03 * v,
        x = (u * 2 - 1) * hw,
        th = Math.asin(min(0.98, x / (rad(0, y) + off))),
        r = max(rad(th, y), rad(th, Wy) * (1 - v) + rad(th, 0.625) * v) + off + 0.002;
      const k = (max(0, abs(u * 2 - 1) - 0.75) / 0.25) * v ** 8;
      vert(sin(th) * r, y - k * 0.012, cos(th) * r, x, y, min((1 - v) * 0.165, (1 - abs(u * 2 - 1)) * hw), 1);
    });
  // waist band and shoulder straps
  const ribbon = (pts, w, part, g) => {
    const n = 40 * (hq > 1 ? 2 : 1),
      C = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0))),
      T = V();
    grid(n, 3, (t, s) => {
      const c = C.getPoint(t);
      C.getTangent(t, T);
      const l = Math.hypot(T.x * 0.18, T.y) || 1,
        a = (s - 0.5) * w,
        th = c.x - ((T.y / l) * a) / 0.18,
        y = c.y + ((T.x * 0.18) / l) * a,
        r = rad(th, y, g) + off + 0.007 - abs(s - 0.5) * 0.008;
      vert(sin(th) * r, y, cos(th) * r, t, y, 0.02, part);
    });
  };
  ribbon(
    [
      [-PI, Wy],
      [-PI / 2, Wy],
      [0, Wy],
      [PI / 2, Wy],
      [PI, Wy],
    ],
    0.036,
    2,
    f,
  );
  if (!bk.sp.waistApron)
    for (const s of [1, -1])
      ribbon(
        [
          [s * 0.5, 0.625],
          [s * 0.95, 0.668],
          [s * 1.7, 0.69],
          [s * 2.5, 0.62],
          [s * 3.0, Wy + 0.015],
        ],
        0.032,
        2,
        fa,
      );
  // bow
  const bz = -(rad(PI, Wy) + off + 0.012);
  for (const s of [1, -1]) {
    grid(12, 10, (t, a) => {
      const q = a * PI * 2,
        w = sin(t * PI) ** 0.7 * 0.046 * (1 + 0.25 * t) + 0.008,
        x = s * (0.008 + t * 0.125);
      vert(x, Wy + 0.004 + sin(q) * w + t * 0.02, bz - 0.014 - cos(q) * w * 0.5 + t * 0.012, t, 0, 0.02, 3);
    });
    grid(8, 4, (t, a) =>
      vert(
        s * (0.012 + t * 0.06 + (a - 0.5) * (0.03 + 0.02 * t)),
        Wy - t * 0.15 - abs(a - 0.5) * -0.02 * t,
        bz - 0.012 - sin(t * 3) * 0.02 - 0.02 * t,
        a,
        0,
        0.02,
        3,
      ),
    );
  }
  grid(8, 10, (t, a) => {
    const p = t * PI,
      q = a * PI * 2;
    vert(sin(p) * cos(q) * 0.022, Wy + cos(p) * 0.024, bz - 0.018 + sin(p) * sin(q) * -0.018, 0, 0, 0.02, 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4));
  g.setAttribute('aBI', new THREE.Uint8BufferAttribute(BI, 4));
  g.setAttribute('aBW', new THREE.BufferAttribute(new Uint8Array(BW), 4, true));
  g.setIndex(I);
  g.computeVertexNormals();
  g.boundingSphere = new THREE.Sphere(V(0, 0.7, 0), 1.2);
  return g;
}
export function apronMaterial(U) {
  return skinnedMaterial(
    new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide }),
    U,
    'plushApron',
    'in vec4 aK; out vec4 vK; out vec3 vRp;\nvoid pass(){ vK=aK; vRp=position; }',
    'uniform vec3 uApron; in vec4 vK; in vec3 vRp; vec3 gB; float el(vec2 p,vec2 r){ return (length(p/r)-1.)*min(r.x,r.y); }',
    `
  vec3 ac=uApron; float e=vK.z; float px=max(fwidth(vK.y),.0008);
  vec3 cream=vec3(1.,.93,.82);
  if(vK.w<1.5){ float trim=smoothstep(.0155+px,.0155-px,e); ac=mix(ac,cream,trim*.92); ac=mix(ac,ac*.72,smoothstep(.003+px,.003-px,abs(e-.0165))*.5);
    if(vK.w<.5){ vec2 p=vK.xy-vec2(0.,.352); vec2 q=abs(p)-vec2(.066,.044)+.014; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.014; ac=mix(ac,ac*1.13,smoothstep(px,-px,d)); ac=mix(ac,ac*.62,smoothstep(.0028+px,.0028-px,abs(d))*.7); if(p.y>.03&&d<0.) ac=mix(ac,cream,.85); }
    else { vec2 p=vK.xy-vec2(0.,.548); p.y-=.0; float d=el(p-vec2(0.,-.014),vec2(.026,.021)); d=min(d,el(p-vec2(-.031,.009),vec2(.0095,.012))); d=min(d,el(p-vec2(.031,.009),vec2(.0095,.012))); d=min(d,el(p-vec2(-.0115,.023),vec2(.0095,.0125))); d=min(d,el(p-vec2(.0115,.023),vec2(.0095,.0125))); ac=mix(ac,vec3(1.,.97,.9),smoothstep(px,-px,d)); } }
  else ac*=vK.w>2.5?1.04:.94;
  vec2 w=vec2(atan(vRp.x,vRp.z)*.19,vRp.y)*330.; float fw=max(fwidth(w.x),fwidth(w.y)), wk=smoothstep(.55,.12,fw); vec2 cy=fract(w)-.5; float ov=step(.5,fract((floor(w.x)+floor(w.y))*.5)); float th=mix(1.-4.*cy.y*cy.y,1.-4.*cy.x*cy.x,ov);
  float slub=fract(sin(floor(ov>.5?w.x:w.y)*91.7)*4375.5); ac*=1.+wk*((th-.6)*.24+(slub-.5)*.13);
  float hgt=th*.5*wk; if(vK.w<1.5){ hgt+=smoothstep(.0,.006,e)*1.4+smoothstep(.0145,.0165,e)*-.8; { float sx=(vRp.y+atan(vRp.x,vRp.z)*.19)*95.; float sd=smoothstep(.0016+px*.6,.0004,abs(e-.0112))*step(.32,fract(sx))*smoothstep(.0045,.002,px); ac=mix(ac,uApron*.75,sd*.75); hgt+=sd*.7; } }
  gB=vec3(dFdx(hgt),dFdy(hgt),0.); if(!gl_FrontFacing) ac*=.8;
  diffuseColor.rgb=ac;`,
    s => {
      s.fragmentShader = s.fragmentShader
        .replace('#include <normal_fragment_maps>', 'normal=normalize(normal-gB*.55);')
        .replace(
          '#include <opaque_fragment>',
          'outgoingLight+=diffuseColor.rgb*pow(1.-saturate(dot(normalize(vNormal)*(gl_FrontFacing?1.:-1.),normalize(vViewPosition))),3.)*.18;\n#include <opaque_fragment>',
        );
    },
  );
}
