// Three friends who came together, as they show in the world: the end of a scarf across every place that is being kept for one of them,
// and how they look out for each other and wave. The scarves they wear are put on in views.js; the rules are in sim/friends.js.
import { Group } from 'three';
import { groundY } from '../env.js';
import { LEVEL as L } from '../level.js';
import { createItem } from '../props.js';
import { patternOf } from '../scarf.js';
import { awaited, together } from '../sim/friends.js';
import { game, scene, smooth } from './context.js';

const LOOK = 0.12, // seconds between two looks round: soon enough, and it keeps the frames in between free of work
  WAVE = 1.7,
  BATH = { in: 1, soak: 1, ready: 1 };
const ends = [], // one piece for each place under the arch: { mesh: with a child in each pattern, k: how far it is laid out, on }
  eye = { x: 0, y: 0, z: 0 },
  was = new Map(); // guest id -> 0 before or in the bath, 1 wet, 2 dry
let next = 0, // on the clock of the day
  day = null,
  missing = null, // whom the ones under the arch are looking for
  group = 0,
  waver = null, // who has just come out of the bath or is dry, and since when the others have been waving
  since = -9;

export function clearScarves() {
  for (const q of ends) q.mesh.removeFromParent();
  ends.length = 0;
  was.clear();
  day = missing = null;
  waver = null;
  group = 0;
  since = -9;
}
/** Lays a piece across as many free places as are being kept, always the ones closest to a friend who is there already. */
function choose(S, n) {
  const spots = L.photo.spots;
  // a piece that lies somewhere stays there as long as it can
  for (let i = 0; i < spots.length; i++) {
    const q = ends[i];
    if (q.on && (S.photo.spots[i] !== null || n <= 0)) q.on = false;
    if (q.on) n--;
  }
  while (n > 0) {
    let best = -1,
      bd = 1e9;
    for (let i = 0; i < spots.length; i++) {
      if (S.photo.spots[i] !== null || ends[i].on) continue;
      let d = 50;
      for (const g of S.guests)
        if (g.friends === group && g.state === 'spot') d = Math.min(d, Math.abs(g.x - spots[i].x));
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    if (best < 0) return;
    ends[best].on = true;
    for (const c of ends[best].mesh.children) c.visible = c.name === patternOf(group);
    n--;
  }
}
function lookRound(S) {
  const out = awaited(S);
  missing = out[0] || null;
  group = missing?.friends || 0;
  choose(S, S.photo.t === null ? out.filter(g => g.state !== 'toSpot').length : 0);
  // one of them comes out of the bath, or is dry: hello, over there!
  for (const g of S.guests) {
    if (!g.friends) continue;
    const at = !g.soaked || BATH[g.state] ? 0 : g.wet > 0 ? 1 : 2;
    if (at > (was.get(g.id) ?? at) && g.state !== 'spot' && (together(S, g.friends)?.length || 0) > 1) {
      waver = g;
      since = S.time;
    }
    was.set(g.id, at);
  }
}
export function syncScarves(dt, S) {
  if (!S.friends) return;
  if (day !== S) {
    clearScarves();
    day = S;
    next = 0;
  }
  while (ends.length < L.photo.spots.length) {
    const { x, z } = L.photo.spots[ends.length],
      mesh = new Group();
    for (const id of [1, 2]) {
      const c = createItem({ kind: 'scarf', type: 'place' + patternOf(id) });
      c.name = patternOf(id);
      mesh.add(c);
    }
    mesh.position.set(x, groundY(x, z) + 0.01, z);
    mesh.rotation.y = 0.3;
    mesh.visible = false;
    scene.add(mesh);
    ends.push({ mesh, k: 0, on: false });
  }
  if (S.time >= next) {
    next = S.time + LOOK;
    lookRound(S);
  }
  for (const q of ends) {
    q.k = Math.max(0, Math.min(1, q.k + (q.on ? dt * 3.2 : -dt * 4)));
    q.mesh.visible = q.k > 0;
    if (q.k > 0) q.mesh.scale.set(0.15 + 0.85 * smooth(q.k), 0.5 + 0.5 * q.k, 0.4 + 0.6 * smooth(q.k));
  }
}
const calm = { spot: 1, wait: 1, mat: 1, idle: 1 };
/** Is this one waving to a friend just now? First those who were waiting, then the other one waves back. */
export function waves(g) {
  if (!g.friends || !waver) return false;
  const t = game.day.time - since;
  if (t > WAVE + 1.2 || t < 0 || game.day.photo.t !== null) return false;
  if (g === waver) return t > 1 && g.speed < 0.1 && g.state !== 'out';
  return g.state === 'spot' && t < WAVE && g.friends === waver.friends;
}
/** Where a friend is looking: whoever poses looks for the one they wait for, and that one looks back when nothing else is going on. */
export function lookFor(g) {
  if (!missing || g.friends !== group || !calm[g.state] || game.day.photo.t !== null) return null;
  if (g.state === 'spot') return at(missing);
  for (const p of game.day.players) if (Math.hypot(p.x - g.x, p.z - g.z) < 3.2) return null;
  for (const q of game.day.guests) if (q.friends === group && q.state === 'spot') return at(q);
  return null;
}
const at = q => {
  eye.x = q.x;
  eye.y = 0.7;
  eye.z = q.z;
  return eye;
};
