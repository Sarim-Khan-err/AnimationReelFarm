import assert from 'node:assert/strict';
import test from 'node:test';
import { narration } from '../src/modules/save/narration.js';

test('the voice WAV follows the final timeline and scales loud peaks without clipping', async (t) => {
  const starts = [];
  const clips = [{ audio: 'first' }, { audio: 'second' }, { audio: 'cut' }];
  const board = { duration: 1.5, scenes: [{ speakAt: 0.15 }, { speakAt: 1 }, { speakAt: 1.5 }] };
  const samples = new Float32Array(72000);
  samples.set([2, -2, 0.5], 7200);
  samples[48000] = -0.5;
  globalThis.OfflineAudioContext = class {
    constructor(channels, size, rate) {
      assert.deepEqual([channels, size, rate], [1, samples.length, 48000]);
    }
    createBufferSource() {
      return {
        connect() {},
        start(time) {
          starts.push([this.buffer, time]);
        },
      };
    }
    startRendering() {
      return { getChannelData: () => samples };
    }
  };
  t.after(() => delete globalThis.OfflineAudioContext);
  const file = await narration(board, clips);
  assert.deepEqual(starts, [
    ['first', 0.15],
    ['second', 1],
  ]);
  assert.equal(file.type, 'audio/wav');
  const wav = Buffer.from(await file.arrayBuffer());
  assert.equal(wav.length, 44 + samples.length * 2);
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.readUInt32LE(4), wav.length - 8);
  assert.equal(wav.toString('ascii', 8, 16), 'WAVEfmt ');
  assert.equal(wav.readUInt16LE(20), 1);
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt32LE(24), 48000);
  assert.equal(wav.readUInt32LE(28), 96000);
  assert.equal(wav.readUInt16LE(32), 2);
  assert.equal(wav.readUInt16LE(34), 16);
  assert.equal(wav.toString('ascii', 36, 40), 'data');
  assert.equal(wav.readUInt32LE(40), wav.length - 44);
  const sample = (i) => wav.readInt16LE(44 + 2 * i);
  assert.deepEqual([0, 7200, 7201, 7202, 48000, 71999].map(sample), [0, 32767, -32767, 8192, -8192, 0]);
});

test('a reel without speech cannot produce a misleading silent download', async () => {
  await assert.rejects(narration({}, []), /no narration/);
});
