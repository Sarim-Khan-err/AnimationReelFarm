// The last step of the sound: as loud as the big apps play it, and never above the ceiling.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CEILING, limit, master } from '../src/modules/sound/limiter.js';
import { lufs } from '../src/modules/sound/loudness.js';

const RATE = 48000;
const peak = (channels) => channels.reduce((top, c) => c.reduce((m, v) => Math.max(m, Math.abs(v)), top), 0);
// Quiet music with hard, short plucks, which is what our own music looks like.
const plucks = (seconds, loud) =>
  Float32Array.from({ length: seconds * RATE }, (_, i) => {
    const t = i / RATE;
    const since = t % 0.31;
    return loud * Math.exp(-since * 14) * Math.sin(2 * Math.PI * 220 * t) + 0.02 * Math.sin(2 * Math.PI * 110 * t);
  });

test('the sound ends at -14 LUFS and under the ceiling, however loud it starts', () => {
  for (const loud of [0.02, 0.3, 1.4]) {
    const channels = [plucks(6, loud), plucks(6, loud * 0.8)];
    master(channels, RATE);
    assert.ok(Math.abs(lufs(channels, RATE) + 14) < 0.3, `${loud} ends at ${lufs(channels, RATE)}`);
    assert.ok(peak(channels) <= CEILING + 1e-6, `${loud} peaks at ${peak(channels)}`);
  }
});

test('the volume goes down before a peak and does not bend the wave', () => {
  const tone = Float32Array.from({ length: RATE }, (_, i) => 0.5 * Math.sin((2 * Math.PI * 440 * i) / RATE));
  tone[RATE / 2] = 2;
  const before = tone.slice();
  limit([tone], RATE);
  assert.ok(Math.abs(tone[RATE / 2]) <= CEILING + 1e-6);
  assert.equal(tone[RATE / 4], before[RATE / 4], 'far from the peak nothing changes');
  const gain = (i) => tone[i] / before[i];
  assert.ok(gain(RATE / 2 - 20) < 0.6, 'it is already lower just before the peak');
  for (let i = RATE / 2 - 400; i < RATE / 2 + 400; i++) {
    if (Math.abs(before[i]) < 0.05 || Math.abs(before[i + 1]) < 0.05) continue;
    assert.ok(Math.abs(gain(i + 1) - gain(i)) < 0.02, `a jump at ${i}`);
  }
});

test('silence stays silence', () => {
  const channels = [new Float32Array(RATE), new Float32Array(RATE)];
  master(channels, RATE);
  assert.equal(peak(channels), 0);
});
