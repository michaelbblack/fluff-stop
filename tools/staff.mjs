// What the plan page says about gifts and aprons: a line for everybody in every garden, nothing in it that isn't there, and no apron
// or gift that does nothing where it says it does. node tools/staff.mjs
import { LEVEL as L, ORDER, SPAS, setLevel } from '../src/level.js';
import { apronHere, giftHere, jobsHere } from '../src/sim/staff.js';
import { planHere } from '../src/plans/index.js';
import { ROLES, TRAITS, createSim } from '../src/sim.js';
import { dryerRate } from '../src/sim/gifts.js';
import { soothe } from '../src/sim/guests.js';
let f = 0;
const ok = (n, v, more = '') => {
  if (!v) f++;
  if (!v || !/^quiet/.test(n)) console.log(v ? 'ok  ' : 'FAIL', n, more);
};
const roles = Object.keys(ROLES).filter(r => ROLES[r].text),
  traits = Object.keys(TRAITS);
for (const id of ORDER) {
  setLevel(id);
  const J = jobsHere(),
    lines = [...roles.map(r => [r, apronHere(r)]), ...traits.map(t => [t, giftHere(t)])],
    all = lines.map(l => l[1]).join(' ');
  ok(
    `${L.name}: a line for everybody`,
    lines.every(([, t]) => typeof t === 'string' && t.length > 12 && !/undefined|null/.test(t)),
    lines.filter(([, t]) => !t || t.length <= 12).join(),
  );
  ok(`${L.name}: short enough`, Math.max(...lines.map(l => l[1].length)) <= 160);
  const absent = [
    [/herb|[Gg]rinds/, J.herbs],
    [/towel/, J.towels],
    [/stream/, J.streams],
    [/hollow|[Dd]igs/, J.dig],
    [/[Ff]ires/, J.fires],
    [/garland/, J.garlands],
  ].filter(([q, there]) => !there && q.test(all));
  ok(`${L.name}: nothing that is not here`, !absent.length, absent.join());
  if (SPAS.includes(id)) ok(`${L.name}: says when to press the camera`, planHere().when?.length > 10);
}
// without towels it is the one who seats a guest whose paws count
for (const id of ['beach', 'hotel']) {
  setLevel(id);
  const S = createSim({ roles: ['fluffer', 'host'], traits: [null, null] });
  ok(`${L.name}: the Fluffer's guests dry faster`, dryerRate(S.players[0]) > dryerRate(S.players[1]));
}
{
  setLevel('beach');
  const S = createSim({ traits: ['juniper', null] }),
    p = S.players[0];
  ok(`${L.name}: and so do Juniper's neighbours`, soothe(S, { x: p.x, z: p.z }) > 1);
}
process.exit(f ? 1 : 0);
