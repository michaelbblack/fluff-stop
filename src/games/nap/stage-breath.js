// The minute's breath as a moment: the light goes down while everybody breathes in, swells gold as it rolls out, and the points
// count up behind the quilt, where nobody stands.
import { clamp } from '../common.js';

const IN = 3, // seconds of growing quiet before it
  SHOW = 3.4, // how long the number stands
  veil = back =>
    `position:absolute;inset:0;opacity:0;pointer-events:none;will-change:opacity;background:radial-gradient(ellipse 75% 85% at 50% 45%,${back})`,
  SIGN = (n, hearts) =>
    `<div style="font-family:'Mochiy Pop One';color:#fff8ec;text-align:center;white-space:nowrap;line-height:1.05;text-shadow:0 .06em 0 #a8483c,0 0 .3em rgba(90,30,40,.8)"><div style="font-size:2.9em">+${n}</div><div style="font-size:1.25em">${hearts} heart${hearts === 1 ? '' : 's'} breathe out</div></div>`;
const smooth = t => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export function createBreath(ctx) {
  const [dusk, glow] = [
    'rgba(30,12,60,.30),rgba(24,8,50,.86)',
    'rgba(255,190,90,.55),rgba(255,140,60,.22) 60%,rgba(255,140,60,0)',
  ].map(c => {
    const e = document.createElement('div');
    e.style.cssText = veil(c);
    return e;
  });
  // under every sign and number
  document.getElementById('ui').prepend(dusk, glow);
  let now = null,
    was = [0, 0];
  const show = (k, e, v) => {
    v = Math.round(v * 50) / 50;
    if (v !== was[k]) e.style.opacity = was[k] = v;
  };
  return {
    /** e: the breath event. */
    begin(e) {
      now = e.pts ? { pts: e.pts, hearts: e.hearts } : null;
    },
    /** How brightly the quilt itself should shine, 0..1. live: a day being played, not yet over. */
    update(S, live) {
      const B = S.breath,
        on = live && !S.lesson,
        t = B.n ? B.t : 99,
        down = on && B.n < 3 ? smooth(1 - B.next / IN) : 0,
        lift = on ? smooth(t / 0.45) * (1 - smooth((t - 0.6) / 1.7)) : 0;
      show(0, dusk, Math.max(down, on ? 1 - smooth(t / 0.4) : 0) * 0.62);
      show(1, glow, lift * 0.5);
      if (on && now && t < SHOW)
        ctx.ui.pin(
          'breath',
          0,
          1.1 + 0.25 * smooth(t / SHOW),
          -5.1,
          SIGN(Math.round(now.pts * smooth(t / 1.9)), now.hearts),
        );
      return lift;
    },
    reset() {
      now = null;
    },
    dispose() {
      dusk.remove();
      glow.remove();
    },
  };
}
