import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';
import * as keep from '../src/modules/keep/index.js';

const item = (letter, more) => ({
  kind: 'category',
  id: `ct_${letter.repeat(26)}`,
  name: `Style ${letter}`,
  colours: ['#FFFFFF'],
  ...more,
});
let kept;
beforeEach(() => {
  kept = new Map();
  globalThis.localStorage = {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => kept.set(key, value),
  };
});

test('Save keeps an item, and the second press lets it go', () => {
  assert.equal(keep.toggle(item('a', { secret: 1 })), true);
  assert.equal(keep.isSaved(item('a')), true);
  assert.deepEqual(keep.saved(), [item('a')]); // only what the lists need
  assert.equal(keep.toggle(item('a')), false);
  assert.deepEqual(keep.saved(), []);
});

test('the last eight opened items stay, the latest first and each one once', () => {
  for (const letter of 'abcdefghija') keep.opened(item(letter));
  assert.deepEqual(
    keep.recent().map(({ name }) => name.at(-1)),
    [...'ajihgfed'],
  );
});

test('damaged or strange storage counts as empty', () => {
  for (const value of ['{', 'null', '{"a":1}', '[1,{"kind":"category","id":"x"}]']) {
    kept.set('pedia.saved', value);
    assert.deepEqual(keep.saved(), [], value);
  }
  const wrong = item('b', { colours: ['url(https://example.org)'] });
  kept.set('pedia.saved', JSON.stringify([wrong, item('c')]));
  assert.deepEqual(keep.saved(), [item('c')]);
});

test('without storage, Save says that nothing was kept', () => {
  globalThis.localStorage = {
    getItem() {
      throw new Error('off');
    },
    setItem() {
      throw new Error('off');
    },
  };
  assert.equal(keep.toggle(item('a')), false);
  assert.deepEqual(keep.recent(), []);
});
