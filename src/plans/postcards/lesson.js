// Tramline Square, one small go at it: a postcard with two places left, and a tram with both of them on board.
import { LEVEL as L } from '../../level.js';
import { guestById, pose } from '../../sim.js';
import { FULL, holdTram, passengers, ticketAt } from './plan.js';

const READ = 60 * 7, // time for the last few words
  LOOK = 60 * 4,
  TOUR = [
    ['bunny', 1, 'Noodle', null, null],
    ['capybara', 0, 'Miso', null, null],
    ['duck', 0, 'Hank', null, null],
    ['panda', 0, 'Waffles', null, null],
    ['bunny', 2, 'Bagel', null, null],
  ],
  WANTED = [1, 3];
export default {
  postcards({ S, m, st, wait, hands }) {
    const T = S.tour;
    if (!m.on) {
      m.on = true;
      T.cards[0] = Object.fromEntries(['bunny', 'duck', 'sheep'].map(sp => [sp, { name: '', variant: 0 }]));
      m.who = holdTram(S, TOUR).map(g => g.id);
    }
    if (T.cards[0].capybara && T.cards[0].panda)
      return (m.t = (m.t || 0) + 1) > READ
        ? null
        : wait(
            'worth',
            `All five animals on one postcard: that pays ${FULL}. Every tram has five passengers and three tickets, so look first: who is still missing?`,
          );
    if (m.posed)
      return (
        hands(() => false) ||
        st('photo', 'shutter', 'a', L.photo.camera, `A bath and a towel later. Take their photo {a}.`)
      );
    const [miso, waffles] = WANTED.map(i => guestById(S, m.who[i])),
      still = [miso, waffles].filter(g => g.aboard);
    if (still.length) {
      if (!T.left) {
        // everybody else was asked first: that is fine, here are three more
        T.left = 3;
        m.again = true;
      }
      const g = still[0],
        text =
          g === miso
            ? 'This postcard still needs a capybara and a red panda. Stand beside Miso on the tram and press {a}.'
            : 'Miso has a place now, in pencil until the photo. Next, Waffles the red panda {a}.';
      return st(
        g === miso ? 'miso' : 'waffles',
        'invite',
        'a',
        ticketAt(g),
        m.again ? `Here are three more tickets. ${text}` : text,
      );
    }
    if ((m.look = (m.look || 0) + 1) < LOOK)
      return wait(
        'pencil',
        `Both places are pencilled in. ${passengers(S).length} passengers ride on: they are enjoying their tour.`,
      );
    // the bath is no news: they come back from it at once
    S.guests = S.guests.filter(g => g.aboard);
    [TOUR[1], TOUR[3]].forEach((who, i) => pose(S, i + 1, who));
    m.posed = true;
    return wait('bath', 'A bath and a towel later…');
  },
};
