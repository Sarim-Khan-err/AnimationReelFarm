// Picks up to two pictures for one line. A line with no good picture gets none.
import { formsOf, hints, ODD_NAMES, things } from './words.js';

const LONGEST_PHRASE = 4; // words, as in "save a little"

export function choosePictures({ line, vocabulary, most = 2 }) {
  // Caption words include numbers and punctuation. Keep their positions while matching English phrases.
  const positions = [];
  const words = line
    .trim()
    .toLowerCase()
    .replaceAll('’', "'")
    .split(/\s+/)
    .flatMap((word, i) => {
      const tokens = word.match(/[a-z]+(?:['-][a-z]+)*/g) ?? []; // a quote or dash only counts between letters
      for (const token of tokens) positions.push(i);
      return tokens;
    });
  const known = (name) => Object.hasOwn(vocabulary, name);
  const named = (name) => (known(name) && !ODD_NAMES.has(name) ? name : undefined);

  // Tries the longest phrase first, so that "ice cream" is not ice.
  const find = (at, table, names) => {
    for (let size = Math.min(LONGEST_PHRASE, words.length - at); size > 0; size--) {
      const start = words.slice(at, at + size - 1);
      for (const last of formsOf(words[at + size - 1])) {
        const phrase = [...start, last];
        const picture = table.get(phrase.join(' ')) ?? (names && named(phrase.join('-')));
        if (picture && known(picture)) return { picture, size };
      }
    }
  };
  const all = (table, names, limit) => {
    const found = [];
    for (let at = 0; at < words.length && found.length < limit;) {
      const hit = find(at, table, names);
      if (hit && !found.some((p) => p.icon === hit.picture)) found.push({ icon: hit.picture, word: positions[at] });
      at += hit?.size ?? 1;
    }
    return found;
  };
  const best = all(things, true, most);
  return best.length ? best : all(hints, false, 1);
}
