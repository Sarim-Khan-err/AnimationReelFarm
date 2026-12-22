import assert from 'node:assert/strict';
import test from 'node:test';
import { colourOf } from '../src/modules/draw/colours.js';

test('the moon stays pale yellow and waves stay blue, even when their order changes', () => {
  const fallback = '#123456';
  assert.equal(colourOf('moon', fallback), '#FFDE65');
  assert.equal(colourOf('ripple', fallback), '#5AB0FF');
  assert.equal(colourOf('home', fallback), fallback);
});
