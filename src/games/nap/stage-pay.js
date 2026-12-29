// What a tuck pays, as numbers: before the press on everybody who would have no gap left, and then over their heads, one after another.
import { heartsOf } from '../../icons.js';
import { PAY } from './grid.js';

const SHOW = [1.5, 1.7, 2, 2.6], // seconds that a number stays, by hearts
  FIRST = 0.34, // the newcomer has to land first
  READ = 0.9, // enough to have read a number
  EACH = 0.28; // between two who pay for the same tuck
export const PAY_CSS = `.pin.pay>div{text-align:center;font-family:'Mochiy Pop One';line-height:1;white-space:nowrap}
.pin.would{z-index:4}.pin.would>div{padding:.2em .5em .28em;border-radius:.7em;background:#fff8ec;color:#4a2c22;border:.12em dashed #c8781e;font-size:1.15em}
.pin.would.r3>div{font-size:1.5em;background:#ffd95e}
.pin.got{z-index:5}.pin.got>div{color:#fff8ec;text-shadow:0 .08em 0 #a8483c,0 0 .3em rgba(90,30,40,.9);animation:napgot .35s cubic-bezier(.3,1.8,.5,1) backwards;font-size:1.5em}
#ui .pin.got .hrow{display:block;margin:0 auto .1em;width:100%;height:.8em;filter:drop-shadow(0 .06em .1em rgba(60,20,40,.7))}
.pin.got small{display:block;font-size:.6em}
.pin.got.r2>div{font-size:2.1em}.pin.got.r3>div{font-size:3.2em;color:#ffe277}.pin.got.bye>div{opacity:0;transition:opacity .3s}
@keyframes napgot{0%{scale:.2}}`;
/** Where a number stands on the screen, up and down, in metres of quilt: a metre up looks like three quarters of a metre back. */
const row = q => q.z - (q.y + (q.t || 0) * 0.35) * 0.75;
/** ui: pins. headOf(g): how high the top of somebody's head is. onScreen(x, y, z): { x, y } there, in heights of the screen. */
export function createPay(ui, headOf, onScreen) {
  let pops = [],
    promised = [], // the numbers promised in this frame
    n = 0;
  return {
    /** Seconds from the tuck until number k shows. */
    when: k => FIRST + k * EACH,
    /** e: the paid event, at the moment its number shows. */
    pop(e) {
      pops.push({
        id: 'got' + n++,
        x: e.x,
        y: 1.5,
        z: e.z,
        t: 0,
        hearts: e.hearts,
        html: `${e.kinds ? heartsOf(e.kinds) : ''}${e.text ? `<small>${e.text}</small>` : ''}+${e.pts}`,
      });
      // side by side they would print over each other: the newer one stands higher
      const p = pops.at(-1),
        clash = q => q !== p && q.t < 1.8 && Math.abs(q.x - p.x) < 2.3 && Math.abs(row(q) - row(p)) < 0.95;
      for (let k = 0; k < 12 && pops.some(clash); k++) p.y += 0.3;
    },
    /** What the ghost of one player promises. */
    preview(S, p) {
      for (const { id, hearts } of p.ghost.pays) {
        const g = S.byId[id],
          own = !g?.spot,
          q = {
            x: own ? p.ghost.x : g.x,
            y: own ? 0.1 : headOf(g) + 0.75,
            z: own ? p.ghost.z - p.ghost.spot.h * 0.6 - 0.1 : g.z,
            big: hearts > 2 ? 1.5 : 1,
          },
          over = pops.filter(o => Math.abs(o.x - q.x) < q.big * 0.65 + 1 && Math.abs(row(o) - row(q)) < 1);
        // one number at a time in one place: what has just been paid is read first, then it makes room
        for (const o of over) if (o.t > READ) o.t = Math.max(o.t, SHOW[o.hearts] - 0.3);
        if (over.length) continue;
        // two promises side by side: the second one stands higher
        const place = () => Object.assign(q, { at: onScreen(q.x, q.y, q.z) }),
          clash = o =>
            Math.abs(o.at.x - q.at.x) < (q.big + o.big) * 0.048 && Math.abs(o.at.y - q.at.y) < (q.big + o.big) * 0.021;
        place();
        for (let k = 0; k < 16 && promised.some(clash); k++) {
          q.y += 0.1;
          place();
        }
        promised.push(q);
        ui.pin(`would${p.i}-${id}`, q.x, q.y, q.z, `+${PAY[hearts]}`, 'pay would r' + hearts);
      }
    },
    update(dt) {
      promised = [];
      for (const q of pops) {
        q.t += dt;
        const left = SHOW[q.hearts] - q.t;
        ui.pin(
          q.id,
          q.x,
          q.y + Math.min(q.t, 1.6) * 0.35,
          q.z,
          q.html,
          `pay got r${q.hearts}${left < 0.3 ? ' bye' : ''}`,
        );
      }
      pops = pops.filter(q => q.t < SHOW[q.hearts]);
    },
    reset() {
      pops = promised = [];
    },
  };
}
