// What each apron and each gift comes to in the garden at hand, in words. The plan page shows these lines, so nobody reads about
// a bridge in a garden without one. rules.js keeps the short version for the card, which has to be true everywhere.
import { LEVEL as L, has } from '../level.js';
import { planHere } from '../plans/index.js';
import { ROLES, TRAITS } from './rules.js';

const list = a => (a.length < 3 ? a.join(' and ') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`),
  upper = s => s[0].toUpperCase() + s.slice(1);

/** What there is to do here. */
export function jobsHere() {
  const P = planHere(),
    off = !!L.game;
  return {
    off,
    herbs: !off && L.herbs.length > 0,
    crowns: !off && L.flowers.length > 0 && (P.pay?.crown ?? 1) > 0,
    garlands: has('garland'),
    dig: !!P.strokes?.dig,
    fires: has('stove'),
    towels: !off && L.pegs.length > 0,
    streams: !off && L.streams.length > 0,
  };
}
export function apronHere(role, J = jobsHere()) {
  if (J.off) return 'Aprons make no difference on a day off.';
  if (role === 'herbalist') {
    const does = [
      J.herbs && 'grinds herbs',
      J.crowns && 'weaves crowns',
      J.garlands && 'weaves garlands',
      J.dig && 'digs hollows',
    ].filter(Boolean);
    return [does.length && `${upper(list(does))} 50% faster.`, J.fires && 'Fires they light burn 50% longer.']
      .filter(Boolean)
      .join(' ');
  }
  if (role === 'fluffer') return J.towels ? 'Dries guests 50% faster.' : 'Guests they seat dry 50% faster.';
  return ROLES[role].text;
}

const OFF = {
  snowday: {
    bee: 'Big balls roll much faster for her.',
    pj: 'His cuddles score 12 extra.',
    marmalade: 'Deep snow never slows Marmalade’s balls.',
    patches: 'Every friend Patches helps build scores 12 extra.',
    juniper: 'Every friend Juniper helps build scores 12 extra.',
    sunny: 'A ball brought home gives you both the zoomies.',
    crumpet: 'You two push together 10% faster.',
    ranger: 'Every friend Ranger helps build scores 12 extra.',
  },
  nap: {
    bee: 'Tucks guests in 60% faster.',
    pj: 'Wakes sleepers twice as fast.',
    marmalade: 'Tucks in a capybara as fast as a bunny.',
    patches: 'Good with quilts: tucks guests in 70% faster.',
    juniper: 'So quiet: no tiptoeing between the sleepers.',
    sunny: 'Fetches guests from far away.',
    crumpet: 'Leads two guests at once.',
    ranger: 'Fetches guests from far away.',
  },
  ribbon: {
    bee: 'Ties knots 60% faster.',
    pj: 'The first cuddle for a pair fills the paw meter twice as far.',
    marmalade: 'Naps are catching: pairs fall asleep under stars further off.',
    patches: 'Ties knots 70% faster.',
    juniper: 'So calm: pairs fall asleep under stars further off.',
    sunny: 'Ties to a post from far away.',
    crumpet: 'Ribbons Crumpet takes are 2 meters longer.',
    ranger: 'Good with knots: ties them 50% faster.',
  },
};
const BUMP = 'Dash into each other for a hip bump: zoomies for both.';
/** One or two sentences about this person's gift, here. */
export function giftHere(id, J = jobsHere()) {
  if (J.off)
    return (
      OFF[L.game][id] ||
      { kiko: BUMP, koda: 'Dashes come back twice as fast.', cocoa: 'Nobody to bathe, so Cocoa runs faster.' }[id]
    );
  const hands = [
    J.herbs && 'grinds',
    (J.crowns || J.garlands) && 'weaves',
    J.dig && 'digs',
    J.towels && 'dries',
  ].filter(Boolean);
  const seats = (who, much) => `Guests ${who} seats dry ${much} faster.`;
  switch (id) {
    case 'bee':
      return [hands.length && `${upper(list(hands))} 60% faster.`, !J.towels && seats('Bee', '50%')]
        .filter(Boolean)
        .join(' ');
    case 'pj':
      return 'Each guest he pets scores 15 extra, and everyone nearby cheers up.';
    case 'kiko':
      return [
        `Bunnies, ducks and red pandas ride on his back${J.streams ? ', even over the stream' : ''}.`,
        J.towels && 'Carries two towels.',
        BUMP,
      ]
        .filter(Boolean)
        .join(' ');
    case 'marmalade':
      return J.towels
        ? 'Guests Marmalade seats dry by themselves. Hung towels dry three times as fast.'
        : seats('Marmalade', '60%');
    case 'patches':
      return J.crowns
        ? 'Weaves 70% faster. A guest who gets a crown from Patches scores 20 extra.'
        : J.garlands
          ? 'Weaves garlands 70% faster.'
          : J.towels
            ? 'No crowns to weave, so Patches dries guests 40% faster.'
            : `No crowns to weave. ${seats('Patches', '40%')}`;
    case 'juniper':
      return 'Guests near Juniper bathe and dry 25% faster, and stay perfectly calm.';
    case 'sunny':
      return 'Tosses fly much further. Every catch gives you both the zoomies.';
    case 'crumpet':
      return 'Leads one more guest, and they trot 50% faster.';
    case 'ranger':
      return 'Photos Ranger takes score 10 extra for every guest.';
    case 'koda':
      return 'Dashes come back twice as fast.';
    case 'cocoa':
      return `${J.streams ? 'Swims straight across the stream. ' : ''}Guests Cocoa leads to a pool soak 15% faster.`;
  }
  return TRAITS[id].text;
}
