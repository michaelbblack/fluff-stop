// Who sits in which tram. The regulars have a timetable of their own; drop-ins get a new one every day, made by the same rules, so
// that every evening can fill as many postcards as any other.
import { regulars } from '../../sim/rules.js';

export const TRAMS = 6,
  SEATS = 5,
  KINDS = ['bunny', 'duck', 'sheep', 'capybara', 'panda'];
const PICKS = 3,
  LETTER = { b: 'bunny', d: 'duck', s: 'sheep', c: 'capybara', p: 'panda' },
  REGULAR = ['bbpdc', 'bdbsb', 'pbbcd', 'sbbdp', 'cbdsb', 'bpscd'];
/** What a rack of cards is worth: 3 different animals on a card pay a little, 4 more, all five a lot. */
export const cardsWorth = (cards, worth) => cards.reduce((a, c) => a + worth[Object.keys(c).length], 0);

function dice(names) {
  // the same names in the same order always roll the same numbers
  let s = 2166136261;
  for (const n of names) for (let i = 0; i < n.length; i++) s = Math.imul(s ^ n.charCodeAt(i), 16777619) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** How many of each animal somebody brings along who always asks for whoever is missing. */
function picked(trams) {
  const n = Object.fromEntries(KINDS.map(k => [k, 0]));
  for (const t of trams) {
    const left = [...t];
    for (let i = 0; i < PICKS; i++) {
      const best = left.reduce((a, b) => (n[b] < n[a] ? b : a));
      n[best]++;
      left.splice(left.indexOf(best), 1);
    }
  }
  return n;
}
/**
 * Fair: at least three different animals in every tram, four in the first; the animals that are rare sit in four of the six trams
 * and never two together; and asking for whoever is missing always fills all three cards, with a few tickets to spare.
 */
function fair(trams, rare) {
  const kinds = t => new Set(t).size;
  if (kinds(trams[0]) < 4 || trams.some(t => kinds(t) < 3)) return false;
  if (trams.some(t => rare.some(k => t.filter(q => q === k).length > 1))) return false;
  const n = Object.values(picked(trams));
  return n.filter(v => v >= 3).length === KINDS.length && n.filter(v => v >= 4).length >= 3;
}
function draw(names) {
  const r = dice(names),
    shuffle = a => {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
  // one animal is about everywhere today, one is common, three are rare. Capybaras soak for so long that they are always rare
  const [many, some] = shuffle(KINDS.filter(k => k !== 'capybara')),
    rare = KINDS.filter(k => k !== many && k !== some),
    all = [...Array(12).fill(many), ...Array(6).fill(some), ...rare.flatMap(k => Array(4).fill(k))];
  for (let tries = 0; tries < 4000; tries++) {
    shuffle(all);
    const trams = Array.from({ length: TRAMS }, (_, n) => all.slice(n * SEATS, (n + 1) * SEATS));
    if (fair(trams, rare)) return trams;
  }
  return REGULAR.map(t => [...t].map(c => LETTER[c]));
}
/** The guest list for a day in the square: names, colours and scents as they were drawn, the animals by the timetable. */
export function timetable(book) {
  const plain = book.map(g => [...g.slice(0, 4), null]);
  if (book.length < TRAMS * SEATS) return plain;
  const names = book.slice(0, TRAMS * SEATS).map(g => g[2]),
    same = regulars().every((g, i) => i >= names.length || g[2] === names[i]),
    trams = same ? REGULAR.map(t => [...t].map(c => LETTER[c])) : draw(names);
  return plain.slice(0, names.length).map((g, i) => [trams[(i / SEATS) | 0][i % SEATS], ...g.slice(1)]);
}
