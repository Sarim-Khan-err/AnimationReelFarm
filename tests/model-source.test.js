import test from 'node:test';
import assert from 'node:assert/strict';
import { loadModel } from '../src/modules/draw/model-source.js';

const local = '/assets/hero-mage-hash.glb';
const base = 'https://cdn.jsdelivr.net/gh/example/site@v1/models/';
test('models come from our site unless a CDN is set', async () => {
  assert.equal(await loadModel('hero-mage', local, async (url) => url), local);
  assert.equal(await loadModel('hero-mage', local, async (url) => url, base), base + 'hero-mage.glb');
});

test('the local model takes over after a failed CDN request', async () => {
  const seen = [];
  const read = async (url) => {
    seen.push(url);
    if (url !== local) throw new Error('unavailable');
    return 'mage';
  };
  assert.equal(await loadModel('hero-mage', local, read, base), 'mage');
  assert.deepEqual(seen, [base + 'hero-mage.glb', local]);
});
