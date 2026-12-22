import assert from 'node:assert/strict';
import test from 'node:test';
import { FILM_STYLES, planShots } from '../src/modules/clips/shots.js';

const lines = (...seconds) => {
  let start = 0;
  return seconds.map((s, i) => {
    const line = { text: `Line ${i + 1}.`, start, seconds: s };
    start += s;
    return line;
  });
};
const plan = (...seconds) => planShots({ lines: lines(...seconds), title: 'A title', style: '3D cartoon' });
const lengths = (shots) => shots.map((s) => Math.round(s.seconds * 100) / 100);

test('short lines are joined until a shot is at least three seconds', () => {
  assert.deepEqual(lengths(plan(1.6, 2, 4)), [3.6, 4]);
});

test('a short last line joins the shot before it, so nobody pays for seconds that are not shown', () => {
  assert.deepEqual(lengths(plan(4, 5, 1.8)), [4, 6.8]);
});

test('a line longer than the longest clip becomes several shots with no gap', () => {
  const shots = plan(4, 26);
  assert.deepEqual(lengths(shots), [4, 8.67, 8.67, 8.67]);
  let end = 0;
  for (const s of shots) {
    assert.ok(Math.abs(s.start - end) < 1e-9);
    end = s.start + s.seconds;
    assert.ok(s.seconds <= 12);
  }
  assert.ok(Math.abs(end - 30) < 1e-9);
  assert.equal(new Set(shots.map((s) => s.prompt)).size, 4, 'every shot asks for something different');
});

test('one short script still gives one shot', () => {
  assert.deepEqual(lengths(plan(1.6)), [1.6]);
});

test('each style describes the words, and asks for no text in the picture', () => {
  assert.deepEqual(FILM_STYLES, ['3D cartoon', 'Claymation', 'Anime', 'Cinematic']);
  for (const style of FILM_STYLES) {
    const [{ prompt }] = planShots({ lines: lines(4), title: 'A title', style });
    assert.match(prompt, /Line 1\./);
    assert.match(prompt, /No text/);
  }
});
