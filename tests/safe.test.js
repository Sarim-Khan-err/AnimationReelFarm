// Phone apps cover the edges of a reel with buttons, so pictures stay between 60 and 960 of the 1080 points.
import assert from 'node:assert/strict';
import test from 'node:test';
import { inside } from '../src/modules/draw/safe.js';

const VIEW = 1.35; // half of what the camera sees at the distance of a picture
const point = (x) => 540 + (x / VIEW) * 540;

test('a wide picture moves inwards until all of it is in the safe area', () => {
  const x = inside(0.82, 0.56, VIEW);
  assert.ok(Math.abs(point(x + 0.56) - 960) < 1e-6);
  const left = inside(-0.82, 0.56, VIEW);
  assert.ok(Math.abs(point(left - 0.56) - 60) < 1e-6);
});
test('a picture that fits stays where it is', () => {
  assert.equal(inside(0.5, 0.4, VIEW), 0.5);
  assert.equal(inside(0, 0.4, VIEW), 0);
});
test('a picture wider than the safe area stands in its middle', () => {
  assert.ok(Math.abs(point(inside(0.82, 3, VIEW)) - 510) < 1e-6);
});
