// All requests, including those from the real SDK, go to a stand-in here.
import assert from 'node:assert/strict';
import test from 'node:test';
import { makeClips, price, unmade, planShots } from '../src/modules/clips/index.js';

const ok = (data) => Response.json({ status: 'success', data });
const shot = (prompt) => ({ prompt, seconds: 4 });
const run = (shots) => makeClips({ shots, key: 'stand-in' });

test('an invalid or missing price cannot bypass the confirmation', async (t) => {
  for (const base of [undefined, 0, -2, 'oops']) {
    const row = { base, factors: { resolution: { values: { '768P': 5 } } } };
    t.mock.method(globalThis, 'fetch', async () => ok({ 'video/generate': { 'minimax-h3-turbo': row } }));
    await assert.rejects(price({ seconds: [4] }));
    t.mock.restoreAll();
  }
});

test('repeated shots are priced and submitted once, even when they start together', async (t) => {
  const shots = [shot('A red kite'), shot('A red kite')];
  let jobs = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (options?.method === 'POST') return ok({ id: String(++jobs) });
    if (String(url).includes('/status'))
      return ok({ status: 'completed', videos: [{ url: 'https://asset.imagine.art/a.mp4' }] });
    return new Response('video');
  });
  assert.equal(unmade({ shots }).length, 1);
  assert.equal((await run(shots)).length, 2);
  assert.equal(jobs, 1);
});

test('retry after a status or download failure resumes the accepted job without paying again', async (t) => {
  const shots = [shot('The fox runs')];
  let jobs = 0,
    status = 0,
    files = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (options?.method === 'POST') return ok({ id: String(++jobs) });
    if (String(url).includes('/status')) {
      if (++status === 1) return new Response('', { status: 400 });
      return ok({ status: 'completed', videos: [{ url: 'https://asset.imagine.art/b.mp4' }] });
    }
    return ++files === 1 ? new Response('', { status: 503 }) : new Response('video');
  });
  await assert.rejects(run(shots), { code: 'FILM_FAILED' });
  assert.deepEqual(unmade({ shots }), []);
  await assert.rejects(run(shots), { code: 'FILM_FAILED' });
  assert.equal(await (await run(shots))[0].text(), 'video');
  assert.equal(jobs, 1);
});

test('every shot asks for one action with a consistent lead and no captions', () => {
  const lines = ['A cat is sleeping.', 'It wakes up.'].map((text, i) => ({ text, start: 4 * i, seconds: 4 }));
  for (const { prompt } of planShots({ lines, title: 'A cat is sleeping.', style: 'Anime' })) {
    assert.match(prompt, /same main character/i);
    assert.match(prompt, /one clear action/i);
    assert.match(prompt, /no text/i);
  }
});
