// Controller, keyboard, mouse and touch on every screen but play.
import { BEATS } from '../demo.js';
import { KEYS } from '../input.js';
import { LEVEL as L, ORDER } from '../level.js';
import { planHere } from '../plans/index.js';
import { load, openSaves, save } from '../saves.js';
import { LOOKS, Q, RK, audio, game, inp, ui } from './context.js';
import { gardens, pickGarden } from './days.js';
import { closeDemo, stageDemo } from './demo-screen.js';
import { callOf, choiceHere, drawChoose, drawGardens, drawPause, drawPlan, drawResults, firstDev } from './draw.js';
import { go } from './flow.js';
import { closePause, helperBot, openPause, pauseAct } from './pause.js';
import { learnAct, offerNew, openLearn, startPractice, startTryout } from './teaching.js';
import { setStaff, staff } from './views.js';
export const gone = [false, false],
  isDead = i => game.slots[i]?.[0] === 'g' && !inp.devs[game.slots[i]].live;
export function seat(i, id) {
  game.slots[i] = id;
  game.bots[i] = id === 'helper' && !game.prac ? helperBot(i) : null;
  gone[i] = false;
  game.menu.why = null;
  audio.play('ui_ok');
  drawPause();
}
function change(i, row, d) {
  const p = game.picks[i];
  if (row) p.role = RK[(RK.indexOf(p.role) + d + RK.length) % RK.length];
  else
    do p.look = (p.look + d + LOOKS.length) % LOOKS.length;
    while (p.look === game.picks[1 - i].look);
  setStaff(i);
  audio.play('ui_move');
  staff[i].st.t += 1;
  game.day.players[i].cheer = 0.35;
}
function sayReady(i) {
  game.picks[i].ready = true;
  audio.play(...callOf(i));
  game.day.players[i].cheer = 0.9;
}
function allReady() {
  if (game.picks.every(p => p.ready)) {
    game.planner = null;
    setTimeout(
      () =>
        game.mode === 'choose' &&
        game.picks.every(p => p.ready) &&
        (game.after === 'practice'
          ? ((game.after = null), startPractice())
          : load('seenLearn', false) || Q.has('nodemo')
            ? (go(gardens() ? 'garden' : 'plan'), offerNew())
            : (go('plan'), openLearn('first', firstDev()))),
      650,
    );
  }
}
function reseat(id, H) {
  // a pad nobody is using: it takes over from a controller that dropped out (they can come back under a new number) or from the helper
  if (
    game.slots.includes(id) ||
    (game.mode !== 'choose' && game.mode !== 'plan' && game.mode !== 'garden') ||
    !Object.values(H).some(Boolean)
  )
    return false;
  let i = id[0] === 'g' ? ([0, 1].find(isDead) ?? -1) : -1;
  if (i < 0 && id[0] === 'g' && H.a && game.mode === 'choose') {
    i = game.slots.indexOf('helper');
    if (i >= 0) game.picks[i].ready = false;
  }
  if (i < 0) return false;
  game.slots[i] = id;
  audio.play('ui_ok');
  game.mode === 'choose' ? drawChoose() : game.mode === 'garden' ? drawGardens() : drawPlan();
  return true;
}
ui.onChoose = (i, row, d) => {
  if (game.mode !== 'choose') return;
  const p = game.picks[i];
  audio.resume();
  if (row === 2) {
    if (game.slots[i] !== 'helper') {
      if (p.ready) p.ready = false;
      else sayReady(i);
    }
  } else if (!p.ready || game.slots[i] === 'helper') {
    p.row = row;
    change(i, row, d);
  }
  allReady();
  drawChoose();
};
/** Something the pair decides before the gate opens (plans/: choice). It is remembered for next time. */
function decide(d) {
  const C = planHere().choice;
  if (!C) return;
  const i = C.options.findIndex(q => q[0] === choiceHere()),
    n = C.options.length;
  save('choice.' + L.id, C.options[(i + d + n) % n][0]);
  audio.play('ui_move');
  drawPlan();
}
ui.onDecide = d => game.mode === 'plan' && decide(d);
export function menus(devs) {
  for (const id in devs) {
    const d = devs[id];
    if (!d.live && !d.tap) continue;
    const H = d.hit;
    if (H.a || H.fx || H.start || H.fy) audio.resume();
    if (d.live && reseat(id, H)) continue;
    let me = game.slots.indexOf(id);
    if (
      me < 0 &&
      KEYS[id] &&
      (game.mode === 'choose' || game.mode === 'plan' || game.mode === 'garden') &&
      !game.slots.some(s => KEYS[s])
    )
      me = game.slots.findIndex(s => s && s !== 'helper'); // a keyboard can always steer the menus
    if (game.mode === 'demo') {
      if (game.time - game.modeStart < 0.4) continue;
      const end = game.demo.d.beat === BEATS.length - 1;
      if (H.fb || (H.start && !H.ok) || (end && (H.a || H.ok))) {
        audio.play(end ? 'ui_ok' : 'ui_back');
        closeDemo();
        return;
      }
      if (H.a || H.ok || H.right || H.left) {
        audio.play('ui_move');
        game.demo.dev = id;
        game.demo.beat = -1;
        game.demo.p = !(H.left && game.demo.d.beat > 8);
        game.demo.d.seek(H.left ? game.demo.d.beat - (game.demo.d.beatT > 2 ? 0 : 1) : game.demo.d.beat + 1);
        stageDemo();
        return;
      }
      continue;
    }
    if (game.mode === 'learn') {
      if (game.time - game.modeStart < 0.3) continue;
      const ud = (H.down ? 1 : 0) - (H.up ? 1 : 0);
      game.menu.dev = id;
      if (ud) {
        game.menu.sel = (game.menu.sel + ud + game.menu.items.length) % game.menu.items.length;
        audio.play('ui_move');
        ui.pause(game.menu, inp);
      }
      if (H.fb || (H.start && !H.ok)) {
        audio.play('ui_back');
        game.menu.sel = game.menu.items.length - 1;
        learnAct();
        return;
      }
      if (H.a || H.ok) {
        audio.play('ui_ok');
        learnAct();
        return;
      }
      continue;
    }
    if (game.mode === 'learnt') {
      if (game.time - game.modeStart < 0.8) continue;
      if (H.fx) {
        audio.play('ui_ok');
        game.wasLesson ? startTryout() : startPractice();
        return;
      }
      if (H.a || H.ok || H.fb) {
        audio.play('ui_ok');
        go('plan');
        return;
      }
      continue;
    }
    if (game.mode === 'title') {
      if (H.fx) {
        audio.play('ui_ok');
        openLearn('title', id);
        return;
      }
      if (H.a || H.start) {
        if (me < 0) {
          const f = game.slots.indexOf(null);
          if (f >= 0) {
            game.slots[f] = id;
            audio.play('ui_ok');
          } else if (game.slots[1] === 'helper') {
            game.slots[1] = id;
            audio.play('ui_ok');
          }
        }
        if (game.slots[0] && game.slots[1]) {
          go('choose');
          return;
        }
        ui.title(game.slots, inp);
      }
      if (H.fb && me >= 0) {
        game.slots[me] = null;
        if (me === 0) {
          game.slots = [game.slots[1] === 'helper' ? null : game.slots[1], null];
        }
        audio.play('ui_back');
        ui.title(game.slots, inp);
      }
      if (H.fy && me === 0 && !game.slots[1]) {
        game.slots[1] = 'helper';
        audio.play('ui_ok');
        go('choose');
        return;
      }
    } else if (game.mode === 'choose' && me >= 0) {
      const p = game.picks[me],
        lr = (H.right ? 1 : 0) - (H.left ? 1 : 0);
      if (!p.ready) {
        if (H.up || H.down) {
          p.row = 1 - p.row;
          audio.play('ui_move');
        }
        if (lr) change(me, p.row, lr);
      }
      if (H.a || H.ok) sayReady(me);
      if (H.fb) {
        if (p.ready) p.ready = false;
        else {
          game.slots = [null, null];
          go('title');
          return;
        }
        audio.play('ui_back');
      }
      allReady();
      drawChoose();
    } else if (game.mode === 'garden' && me >= 0) {
      if (game.time - game.modeStart < 0.35) continue;
      const lr = (H.right ? 1 : 0) - (H.left ? 1 : 0),
        dn =
          H.down && game.gardenSel < 5
            ? Math.min(5, ORDER.length - 1 - game.gardenSel)
            : H.up && game.gardenSel > 4
              ? -5
              : 0;
      if (lr || dn) {
        game.gardenSel = dn ? game.gardenSel + dn : (game.gardenSel + lr + ORDER.length) % ORDER.length;
        audio.play('ui_move');
        drawGardens();
      }
      if (H.fx) {
        save('openall', !load('openall', false));
        audio.play('ui_ok');
        drawGardens();
      }
      if (H.a || H.ok) {
        pickGarden();
        return;
      }
      if (H.fb) {
        audio.play('ui_back');
        go('choose');
        return;
      }
    } else if (game.mode === 'plan' && me >= 0 && game.time - game.modeStart > 0.4) {
      if (H.fx) {
        game.dayMode = game.dayMode === 'regulars' ? 'dropins' : 'regulars';
        if (game.dayMode === 'dropins') game.seedN = 1 + (Date.now() % 9999);
        audio.play('ui_move');
        drawPlan();
      }
      if (H.left || H.right) decide(H.right ? 1 : -1);
      if (H.fy) {
        audio.play('ui_ok');
        openLearn('plan', id);
        return;
      }
      if (H.a || H.ok || (H.start && id[0] === 'g')) {
        audio.play('ui_ok');
        go('intro');
        return;
      }
      if (H.fb) {
        audio.play('ui_back');
        go(gardens() ? 'garden' : 'choose');
        return;
      }
    } else if (game.mode === 'report' && (H.fb || H.a || H.ok || H.start)) {
      if (game.time - game.modeStart < 0.3) continue;
      game.mode = 'pause';
      drawPause();
      return;
    } else if (game.mode === 'book' && (H.fb || H.a || H.ok || H.start)) {
      game.mode = 'pause';
      game.planner = null;
      drawPause();
      return;
    } else if (game.mode === 'play' && H.start && me >= 0) {
      openPause('', id);
      return;
    } else if (game.mode === 'pause' && me < 0 && H.a && [0, 1].some(i => isDead(i) || game.slots[i] === 'helper')) {
      seat([0, 1].find(isDead) ?? game.slots.indexOf('helper'), id);
      return;
    } else if (game.mode === 'pause') {
      if ((H.start && !H.ok) || H.fb) {
        closePause();
        return;
      }
      const ud = (H.down ? 1 : 0) - (H.up ? 1 : 0),
        lr = (H.right ? 1 : 0) - (H.left ? 1 : 0);
      if (ud) {
        game.menu.sel = (game.menu.sel + ud + game.menu.items.length) % game.menu.items.length;
        audio.play('ui_move');
        drawPause();
      }
      if (
        lr &&
        ((game.menu.sel > 3 && game.menu.sel < 10) ||
          ['Helper', 'Working', 'Rumble'].includes(game.menu.items[game.menu.sel][0]))
      )
        pauseAct(d, lr);
      if (H.a || H.ok) {
        audio.play('ui_ok');
        pauseAct(d, 0);
        return;
      }
    } else if (game.mode === 'results' && game.time - game.modeStart > 3) {
      if (H.a || H.ok) {
        go('intro');
        return;
      }
      if (H.fx) {
        game.resTab = 1 - game.resTab;
        audio.play('ui_move');
        drawResults();
      }
      if (H.fy) {
        game.planner = null;
        go(gardens() ? 'garden' : 'choose');
        return;
      }
      if (H.fb) {
        game.slots = [null, null];
        go('title');
        return;
      }
    }
  }
}
ui.onHover = i => {
  if ((game.mode === 'pause' || game.mode === 'learn') && game.menu.sel !== i) {
    game.menu.sel = i;
    game.mode === 'learn' ? ui.pause(game.menu, inp) : drawPause();
  }
};
ui.onPick = i => {
  if (game.mode === 'learn') {
    game.menu.sel = i;
    audio.play('ui_ok');
    return learnAct();
  }
  if (game.mode !== 'pause') return;
  game.menu.sel = i;
  audio.play('ui_ok');
  pauseAct(inp.devs[firstDev()] || inp.devs.k1, 0);
};
ui.onSaves = () => {
  if (game.mode !== 'title' || game.savesOpen) return;
  game.savesOpen = true;
  openSaves(ui.root, () => {
    game.savesOpen = false;
  });
};
ui.onGarden = i => {
  if (game.mode !== 'garden') return;
  if (game.gardenSel === i) return pickGarden();
  game.gardenSel = i;
  audio.play('ui_move');
  drawGardens();
};
ui.onButton = (id, b) => {
  if (id === 'g' && ui.touch) {
    if (game.slots[0]) b = 'y';
    id = game.slots[0] || (inp.padCount() ? Object.keys(inp.devs).find(d => d[0] === 'g' && inp.devs[d].live) : 'k1');
  } else if (id === 'g') id = game.slots[0] ? 'k2' : 'k1';
  inp.click(id, { b: 'fb', x: 'fx', y: 'fy' }[b] || b);
};
