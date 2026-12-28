// Tramline Square: the sightseeing tram at its stop with three paper tickets on the nose, the sign that shows who comes next, and the
// rack where the photographs fill the postcards. A frame round a window glows while somebody could still be asked for it.
import * as THREE from 'three';
import { LEVEL as L } from '../../level.js';
import { getKit } from '../../props-kit.js';
import { BOARD, ROW, SIGN, WINDOW, createPainter, windowAt } from './cards.js';
import { CARDS, KINDS, TICKETS, TRAMS, canBoard, dueAt, missing, sketched } from './plan.js';
import * as shape from './shapes.js';

const TILT = 0.34, // how steep the rack stands: low enough to see whoever walks behind it
  LOW = 0.12, // height of its lower edge
  REST = 8, // frames between a photo and the next brush stroke: taking the picture is work enough for one frame
  CELLS = CARDS * KINDS.length,
  WARM = new THREE.Color('#ff9b2e'),
  GOLDEN = new THREE.Color('#ffd23f'),
  CONFETTI = ['#ffd36b', '#ff8f7e', '#8fd6cd', '#fff6e6'],
  // the five notes of a finished card, one for every animal on it
  NOTES = [0, 4, 7, 12, 16],
  semi = n => 2 ** (n / 12),
  clamp = v => Math.min(1, Math.max(0, v));

export function createStage(scene, { quality = 2, ctx }) {
  const kit = getKit(quality),
    root = new THREE.Group(),
    made = [], // to clear away
    keep = q => (made.push(q), q),
    o = new THREE.Object3D(),
    c = new THREE.Color(),
    v = new THREE.Vector3(),
    paint = createPainter({ quality, portraits: () => ctx.ui.portraits });
  root.name = 'postcards';
  scene.add(root);
  const mesh = (g, to = root, mat = kit.mat, shadow = true) => {
      const q = new THREE.Mesh(keep(g), mat);
      q.castShadow = shadow;
      q.receiveShadow = true;
      to.add(q);
      return q;
    },
    // pictures are lit like paper, and shine a little so that they can be read in the evening too
    paper = map =>
      keep(
        new THREE.MeshStandardMaterial({
          map,
          color: '#d8d3cb', // the noon sun shines straight at it
          emissiveMap: map,
          emissive: '#ffffff',
          emissiveIntensity: 0.2,
          roughness: 0.95,
        }),
      );

  /* ---------- the tram ---------- */
  const tram = new THREE.Group(),
    seats = L.stop.seats;
  tram.position.set(L.stop.x, 0, L.stop.z);
  root.add(tram);
  mesh(shape.tram(seats, L.stop.floor), tram);
  // what everybody has with them on the tour: it stands on their lap table, and is lifted for a bite
  const treats = seats.map((_, i) => mesh(shape.treats[i](), tram, kit.mat, quality > 1));
  const tickets = new THREE.InstancedMesh(keep(shape.ticket()), kit.mat, TICKETS),
    spots = Array.from({ length: TICKETS }, (_, i) => ({
      x: (i - 1) * 0.49,
      y: 0.9,
      z: 2.42,
      rx: 0.62,
      rz: (1 - i) * 0.07,
    }));
  tickets.castShadow = true;
  tickets.frustumCulled = false;
  tram.add(tickets);
  const gone = [9, 9, 9]; // seconds since each was used, 9: long ago
  const used = [null, null, null];

  /* ---------- the sign ---------- */
  const SIGN_AT = { x: L.stop.x + 0.02, y: 2.1, z: L.stop.z - 3.5 },
    lean = 0.72,
    post = mesh(shape.gantry(SIGN.w, SIGN.h, SIGN_AT.y, lean));
  post.position.set(SIGN_AT.x, 0, SIGN_AT.z);
  const signMat = paper(paint.signMap),
    sign = mesh(new THREE.PlaneGeometry(SIGN.w, SIGN.h), root, signMat, false);
  sign.position.set(SIGN_AT.x, SIGN_AT.y + 0.038 * Math.sin(lean), SIGN_AT.z + 0.05 + 0.038 * Math.cos(lean));
  sign.rotation.x = -lean;

  /* ---------- the rack ---------- */
  const back = LOW + Math.sin(TILT) * BOARD.h,
    rack = mesh(shape.rack(BOARD.w, BOARD.h, TILT, LOW, back)),
    cardMats = paint.cardMaps.map(paper),
    board = new THREE.Group();
  rack.position.set(L.rack.x, 0, L.rack.z);
  board.position.set(L.rack.x, LOW + (Math.sin(TILT) * BOARD.h) / 2, L.rack.z);
  board.rotation.x = -(Math.PI / 2 - TILT);
  root.add(board);
  const page = new THREE.PlaneGeometry(BOARD.w, ROW);
  cardMats.forEach((mat, i) => {
    mesh(page, board, mat, false).position.y = windowAt(i, 0).y;
  });
  const frames = new THREE.InstancedMesh(
      keep(shape.frame(WINDOW.w, WINDOW.h)),
      keep(new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })),
      CELLS,
    ),
    glow = Array(CELLS).fill(0),
    hung = Array(CELLS).fill(9); // seconds since a picture came into this window
  frames.frustumCulled = false;
  board.add(frames);
  board.updateMatrixWorld();
  const spotOf = (k, i, up = 0.1) => {
    const q = windowAt(k, i);
    return v.set(q.x, q.y, up).applyMatrix4(board.matrixWorld).clone();
  };

  let t = 0,
    keys = [], // what is painted on each card
    signKey = '',
    rest = 0, // frames to go before anything is painted
    day = null,
    party = null; // a finished card: its row and how long ago
  const burst = (kind, p, opt) => ctx.fx.burst(kind, p.x, p.y, p.z, opt),
    play = (name, x, opt = {}) => ctx.audio.play(name, { pan: ctx.pan(x), ...opt });

  function drawTickets(S, dt) {
    const left = S.tour.left;
    for (let i = 0; i < TICKETS; i++) {
      const q = spots[i],
        there = i < left && S.tour.phase === 'stand',
        shown = there || S.tour.phase === 'come' || S.tour.phase === 'none';
      gone[i] += dt;
      const from = used[i],
        u = from ? clamp(gone[i] / 0.55) : 1;
      if (from && u < 1) {
        // torn off, and away to whoever was asked
        o.position.set(
          q.x + (from.x - q.x) * u,
          q.y + (0.9 - q.y) * u + Math.sin(u * Math.PI) * 0.7,
          q.z + (from.z - q.z) * u,
        );
        o.rotation.set(q.rx + u * 5, u * 4, 0);
        o.scale.setScalar(1.15 - 0.75 * u * u);
      } else {
        const sway = Math.sin(t * 1.9 + i * 1.7) * 0.03,
          last = there && left === 1 ? 0.06 + 0.06 * Math.sin(t * 5) : 0;
        o.position.set(q.x, q.y + last * 0.5, q.z);
        o.rotation.set(q.rx, 0, q.rz + sway);
        o.scale.setScalar(shown ? 1 + last : 0);
      }
      o.updateMatrix();
      tickets.setMatrixAt(i, o.matrix);
    }
    tickets.instanceMatrix.needsUpdate = true;
  }
  function drawFrames(S, dt) {
    const { k, who } = missing(S),
      ask = canBoard(S),
      aboard = ask ? new Set(S.guests.filter(g => g.aboard).map(g => g.species)) : null;
    for (let row = 0; row < CARDS; row++)
      for (let i = 0; i < KINDS.length; i++) {
        const n = row * KINDS.length + i,
          q = windowAt(row, i),
          open = row === k && who.includes(KINDS[i]),
          to = open ? (aboard?.has(KINDS[i]) ? 0.75 + 0.25 * Math.sin(t * 4.2) : 0.4) : 0;
        hung[n] += dt;
        const fresh = hung[n] < 1.1 ? 1 - hung[n] / 1.1 : 0,
          full = party?.k === row ? clamp(1.6 - Math.abs(party.t - 0.35 - i * 0.16) * 3) : 0,
          on = Math.max(fresh, full);
        glow[n] += (to - glow[n]) * Math.min(1, dt * 7);
        const a = Math.max(glow[n], on);
        o.position.set(q.x, q.y, 0.012);
        o.rotation.set(0, 0, 0);
        o.scale.setScalar(a < 0.02 ? 0 : 0.96 + 0.04 * a + 0.16 * Math.sin(Math.PI * on));
        o.updateMatrix();
        frames.setMatrixAt(n, o.matrix);
        // dim frames shine less, but never look like dirt
        c.copy(on > glow[n] ? GOLDEN : WARM).lerp(GOLDEN, 0.35 * a);
        c.multiplyScalar(0.72 + 0.6 * a);
        frames.setColorAt(n, c);
      }
    frames.instanceMatrix.needsUpdate = true;
    frames.instanceColor.needsUpdate = true;
  }
  /** Which tram the sign speaks of, and what it says. */
  function drawSign(S) {
    const T = S.tour,
      still = S.arriveIn > 1e6 || S.book.length < TRAMS * 5,
      n = T.phase === 'come' ? T.n : T.n + 1,
      k = still ? 'still' : n < TRAMS ? n : T.phase === 'away' ? 'over' : 'last',
      now = k + ':' + paint.fresh;
    if (now === signKey) return;
    signKey = now;
    if (k === 'still') paint.next('City tour', []);
    else if (k === 'last') paint.next('Last tram today', []);
    else if (k === 'over') paint.next('See you tomorrow', []);
    else paint.next(dueAt(n, S.dayLength), S.book.slice(n * 5, n * 5 + 5));
  }
  return {
    update(dt, S, { tod = 0, al = 1 } = {}) {
      t += dt;
      if (!S?.tour) return;
      if (S !== day) {
        day = S;
        keys = [];
        signKey = '';
        rest = 0;
        party = null;
        hung.fill(9);
        used.fill(null);
        paint.forget();
      }
      paint.load();
      const T = S.tour,
        off = T.was + (T.off - T.was) * clamp(al);
      tram.position.z = L.stop.z + off;
      tram.visible = T.phase !== 'away';
      // passengers nibble in turn
      for (let i = 0; i < seats.length; i++) {
        const g = S.guests.find(g => g.aboard && g.seat === i),
          bite = g?.pose === 'sit' ? Math.max(0, Math.sin(t * 0.9 + i * 2.1) - 0.72) / 0.28 : 0,
          h = Math.sin((bite * Math.PI) / 2);
        treats[i].position.set(
          seats[i].x + 0.12 * (1 - h) * (i % 2 ? 1 : -1),
          L.stop.floor + 0.08 + 0.36 * h,
          seats[i].z + 0.4 - 0.04 * h,
        );
        treats[i].rotation.set(0.25 * h, 0.4 * i, 0);
        treats[i].scale.setScalar(1.35);
      }
      const evening = clamp((tod - 0.6) / 0.35);
      for (const m of cardMats) m.emissiveIntensity = 0.14 + 0.3 * evening;
      signMat.emissiveIntensity = 0.2 + 0.5 * evening;
      drawTickets(S, dt);
      drawFrames(S, dt);
      if (party && (party.t += dt) > 3) party = null;
      // Only when something is different, a new guest or a new picture, and then one card a frame. All of them at once for a new day.
      if (rest > 0) rest--;
      else {
        const all = !keys.length,
          cards = sketched(S);
        let painted = false;
        for (let i = 0; i < CARDS && (all || !painted); i++) {
          const q = cards[i],
            now = KINDS.map(sp => (q[sp] ? (q[sp].soon ? 's' + q[sp].variant : 'p' + q[sp].photo) : '-')).join();
          if (now === keys[i] && !paint.stale.has(i)) continue;
          keys[i] = now;
          paint.draw(i, q);
          painted = true;
        }
        if (all || !painted) drawSign(S);
      }
    },
    handle(e, S) {
      if (!S?.tour) return false;
      switch (e.type) {
        case 'photo':
          rest = REST;
          return false;
        case 'score':
          return true; // two numbers beside each other would overlap: the total says it
        case 'tram':
          if (e.phase === 'come') play('tram', L.stop.x, { gain: 0.7 });
          else if (e.phase === 'stand') play('bell', L.stop.x, { gain: 0.35, pitch: semi(5) });
          else {
            play('tram', L.stop.x, { gain: 0.45, pitch: 0.94 });
            play('hipaw', L.stop.x, { gain: 0.25 });
          }
          return true;
        case 'lastCall':
          play('bell', L.stop.x, { gain: 0.6 });
          if (ctx.ui.showing) return true; // meant for whoever is playing
          ctx.ui.float(
            L.stop.x + 0.9,
            1.7,
            L.stop.z - 1.2,
            e.left === 1 ? 'One ticket left' : `${e.left} tickets left`,
            'The tram leaves in a moment',
            2.6,
          );
          return true;
        case 'alight': {
          const i = e.left;
          if (i < TICKETS) {
            used[i] = { x: e.x - L.stop.x, z: e.z - L.stop.z };
            gone[i] = 0;
          }
          play('ticket', e.x);
          burst('petals', { x: e.x, y: 1.1, z: e.z }, { color: '#ffd76a', count: 8 });
          ctx.hap(e.p, 0.3, 0.4, 90);
          return true;
        }
        case 'pinned': {
          const i = KINDS.indexOf(e.species),
            p = spotOf(e.k, i);
          hung[e.k * KINDS.length + i] = 0;
          play('thunk', p.x, { gain: 0.6, pitch: semi(NOTES[i]) });
          burst('petals', p, { color: '#fff6e6', count: 6 });
          if (!e.full) return true;
          party = { k: e.k, t: 0 };
          play('postcard', p.x);
          for (let n = 0; n < KINDS.length; n++) {
            const q = spotOf(e.k, n);
            burst('petals', q, { color: CONFETTI[n % 4], count: 12 });
            if (n % 2 === 0) burst('hearts', q, { count: 3 });
          }
          ctx.ui.float(L.rack.x, 1.1, L.rack.z - 1.7, 'All five!', '', 2.4);
          return true;
        }
      }
      return false;
    },
    picture: (index, src) =>
      paint.picture(index, src, n =>
        day ? sketched(day).flatMap((q, i) => (Object.values(q).some(o => o.photo === n) ? [i] : [])) : [],
      ),
    dispose() {
      root.removeFromParent();
      for (const q of made) q.dispose();
      tickets.dispose();
      frames.dispose();
      paint.dispose();
    },
  };
}
