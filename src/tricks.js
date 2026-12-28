import { PLANS } from './plans/index.js';
// The rules that change from garden to garden. Each has a name, a line that says how it works, and (if leaving it alone
// goes wrong) how to put it right. Every place that explains a rule reads it from here.
export const TRICKS = {
  doze: {
    icon: 'zzz',
    name: 'Sleepyheads',
    text: 'Guests left in a warm pool too long doze off.',
    late: 'Hold A beside the pool to wake them gently.',
  },
  kettle: {
    icon: 'kettle',
    name: 'Kettles',
    text: 'Drop a herb in and walk away. It brews by itself. Pour it, then bring the kettle back to its stove.',
    late: 'Forget it and it boils over. Hold A to mop up.',
  },
  leaves: { icon: 'leaf', name: 'Leaf piles', text: 'Run through a leaf pile for a burst of zoomies.' },
  flit: {
    icon: 'flit',
    name: 'Golden butterfly',
    text: 'It flutters just out of reach. Dash to it for a third of a high paw.',
  },
  shy: {
    icon: 'shy',
    name: 'Shy guests',
    text: 'Some guests hide until somebody pets them. Then they follow you straight away.',
  },
  dryer: {
    icon: 'dryer',
    name: 'Warm-air dryers',
    text: 'No towels here. Seat a guest on a dryer and it does the rest.',
  },
  poof: {
    icon: 'poof',
    name: 'Poof',
    text: 'Guests left on a dryer too long go poof.',
    late: 'Hold A to brush them smooth.',
  },
  ice: { icon: 'snow', name: 'Frozen river', text: 'Cross the ice anywhere. It is slippery, so start stopping early.' },
  stove: {
    icon: 'log',
    name: 'Feed the fires',
    text: 'Pools cool down. Carry a log from the woodpile to warm one up.',
    late: 'In a cool pool, baths and rings stop until somebody brings a log.',
  },
  wilt: {
    icon: 'wilt',
    name: 'Thirsty flowers',
    text: 'Crowns droop if you hang on to them.',
    late: 'Dip a droopy crown in any pool to freshen it.',
  },
  fireflies: {
    icon: 'sparkle',
    name: 'Fireflies',
    text: 'Fireflies visit one pool at a time. Guests who hop in there score 30 extra.',
  },
  tram: {
    icon: 'tram',
    name: 'The tram',
    text: 'A bell rings, then the gates close while the tram rolls by. It waits until everyone is clear.',
  },
  roll: {
    icon: 'roll',
    name: 'Snowballs',
    text: 'Roll a ball until it chimes, push it to a glowing spot and let go.',
  },
  nap: {
    icon: 'zzz',
    name: 'Tucking in',
    text: 'Friends side by side make hearts. Snug on every side turns a sleeper golden.',
  },
  ribbon: {
    icon: 'ribbon',
    name: 'Ribbons',
    text: 'Hold an end each. Two colors crossing over a rug sends that pair to sleep.',
  },
  scarves: {
    icon: 'scarf',
    name: 'The scarf trio',
    text: 'Three friends in matching scarves want to be in one picture. When they are, the best of them counts twice.',
  },
  belt: { icon: 'belt', name: 'Belts', text: 'Put anything on a belt and it rides across to your partner.' },
  ...Object.fromEntries(
    Object.entries(PLANS)
      .filter(([, P]) => P.trick)
      .map(([k, P]) => [k, P.trick]),
  ),
};
