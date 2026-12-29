// What a tuck pays, as numbers: before the press on everybody who would have no gap left, and then over their heads, one after another.
import { heartRow } from '../../icons.js';
import { PAY } from './grid.js';

const SHOW = [1.5, 1.7, 2, 2.6], // seconds that a number stays, by hearts
  FIRST = 0.34, // the newcomer has to land first
  EACH = 0.28; // between two who pay for the same tuck
export const PAY_CSS = `.pin.pay>div{text-align:center;font-family:'Mochiy Pop One';line-height:1;white-space:nowrap}
.pin.would{z-index:4}.pin.would>div{padding:.2em .5em .28em;border-radius:.7em;background:#fff8ec;color:#4a2c22;border:.12em dashed #c8781e;font-size:1.15em}
.pin.would.r3>div{font-size:1.5em;background:#ffd95e}
.pin.got{z-index:5}.pin.got>div{color:#fff8ec;text-shadow:0 .08em 0 #a8483c,0 0 .3em rgba(90,30,40,.9);animation:napgot .35s cubic-bezier(.3,1.8,.5,1) backwards;font-size:1.5em}
#ui .pin.got .hrow{display:block;margin:0 auto .1em;width:2.4em;height:.85em;filter:drop-shadow(0 .06em .1em rgba(60,20,40,.7))}
.pin.got.r2>div{font-size:2.1em}.pin.got.r3>div{font-size:3.2em;color:#ffe277}.pin.got.bye>div{opacity:0;transition:opacity .3s}
@keyframes napgot{0%{scale:.2}}`;
/** ui: pins. headOf(g): how high the top of somebody's head is. */
export function createPay(ui, headOf) {
  let pops = [],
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
        html: `${e.hearts ? heartRow(e.hearts, e.hearts) : ''}+${e.pts}`,
      });
      // side by side they would print over each other: the newer one stands higher. A metre up looks like three quarters of a metre back
      const p = pops.at(-1),
        row = q => q.z - (q.y + q.t * 0.35) * 0.75,
        clash = q => q !== p && q.t < 1.8 && Math.abs(q.x - p.x) < 2.3 && Math.abs(row(q) - row(p)) < 0.95;
      for (let k = 0; k < 12 && pops.some(clash); k++) p.y += 0.3;
    },
    /** What the ghost of one player promises. */
    preview(S, p) {
      for (const { id, hearts } of p.ghost.pays) {
        const g = S.byId[id],
          own = !g?.spot;
        ui.pin(
          `would${p.i}-${id}`,
          own ? p.ghost.x : g.x,
          own ? 0.1 : headOf(g) + 0.75,
          own ? p.ghost.z - p.ghost.spot.h * 0.6 - 0.1 : g.z,
          `+${PAY[hearts]}`,
          'pay would r' + hearts,
        );
      }
    },
    update(dt) {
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
      pops = [];
    },
  };
}
