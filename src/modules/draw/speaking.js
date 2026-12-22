// How far the mouth is open while the words of a scene are spoken.
// In:  a scene of the storyboard and the time in the reel, in seconds
// Out: 0 for shut to 1 for wide open
// Our own voice reports its mouth shapes. Without them, the mouth opens once for each syllable of the words.
const WIDE = { a: 1, o: 0.95, e: 0.8, i: 0.7, u: 0.65, y: 0.7 };
const GLIDE = 0.05; // seconds from one shape to the next
const SYLLABLE = 0.28; // seconds, at most. What is left of a word is the pause after it

export function mouthAt(scene, t) {
  const local = t - scene.start;
  if (scene.mouth) return shapeAt(scene.mouth, local);
  const word = scene.words?.find((w) => local >= w.start && local < w.end);
  if (!word) return 0;
  const long = word.end - word.start;
  const vowels = word.text.toLowerCase().match(/[aeiouy]+/g);
  if (vowels?.length > 1 && /[^aeiouy]e\W*$/i.test(word.text)) vowels.pop(); // the e in "like" is silent
  const count = vowels?.length ?? Math.max(1, Math.round(long / 0.22)); // numbers and other alphabets
  const at = ((local - word.start) / Math.min(long, count * SYLLABLE)) * count;
  if (at >= count) return 0;
  return Math.sin((at % 1) * Math.PI) * (vowels ? WIDE[vowels[Math.floor(at)][0]] : 0.85);
}

function shapeAt(shapes, local) {
  const i = shapes.findIndex((m) => local >= m.start && local < m.end);
  if (i < 0) return 0;
  const before = shapes[i - 1]?.open ?? 0;
  const k = Math.min(1, (local - shapes[i].start) / GLIDE);
  return before + (shapes[i].open - before) * k;
}
