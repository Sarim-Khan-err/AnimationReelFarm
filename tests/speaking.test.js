// The mouth of a character follows the words of the storyboard, and nothing else.
import assert from 'node:assert/strict';
import test from 'node:test';
import { mouthAt } from '../src/modules/draw/speaking.js';

const word = (text, start, end) => ({ text, start, end });
const scene = { start: 10, dur: 3, words: [word('Coffee', 0.2, 0.8), word('works.', 0.8, 1.9)] };
const over = (scene, from, to) => {
  const out = [];
  for (let i = Math.round(from * 48); i <= Math.round(to * 48); i++) out.push(mouthAt(scene, i / 48));
  return out;
};
// how often the mouth goes from closed to open
const openings = (values) => values.filter((v, i) => v > 0.25 && (values[i - 1] ?? 0) <= 0.25).length;

test('the mouth is shut before the first word, after the last one, and in a scene without words', () => {
  assert.equal(mouthAt(scene, 10.1), 0);
  assert.equal(mouthAt(scene, 12.5), 0);
  assert.equal(mouthAt({ start: 0, dur: 2 }, 1), 0);
  assert.equal(mouthAt({ start: 0, dur: 2, words: [] }, 1), 0);
});

test('it opens once for each syllable, and stays between 0 and 1', () => {
  const said = over(scene, 10.2, 10.8);
  assert.equal(openings(said), 2, 'cof-fee');
  assert.ok(Math.max(...said) > 0.6);
  for (const v of over(scene, 9, 14)) assert.ok(v >= 0 && v <= 1);
});

test('a pause after a word is quiet, because a word lasts until the next one starts', () => {
  assert.ok(mouthAt(scene, 10.95) > 0.4);
  assert.equal(Math.max(...over(scene, 11.3, 11.9)), 0);
});

test('numbers and other alphabets move the mouth too', () => {
  for (const text of ['1984', '$5', 'кофе', 'コーヒー'])
    assert.ok(openings(over({ start: 0, dur: 2, words: [word(text, 0, 0.8)] }, 0, 0.8)) >= 2, text);
});

test('when the voice reports its mouth shapes, the mouth follows those and glides between them', () => {
  const mouth = [
    { start: 0.2, end: 0.3, open: 0 },
    { start: 0.3, end: 0.5, open: 1 },
    { start: 0.5, end: 0.7, open: 0.4 },
  ];
  const spoken = { ...scene, mouth };
  assert.equal(mouthAt(spoken, 10.1), 0);
  assert.equal(mouthAt(spoken, 10.25), 0, 'the lips meet, although a word is being spoken');
  assert.equal(mouthAt(spoken, 10.45), 1);
  assert.ok(Math.abs(mouthAt(spoken, 10.65) - 0.4) < 1e-9);
  assert.equal(mouthAt(spoken, 11), 0);
  const between = mouthAt(spoken, 10.32);
  assert.ok(between > 0 && between < 1);
});

test('the same moment always gives the same mouth', () => {
  assert.deepEqual(over(scene, 10, 13), over(structuredClone(scene), 10, 13));
});
