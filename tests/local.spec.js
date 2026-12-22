// The full app with the real helper and a pretend Voicebox, plus a static copy with no helper.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { createServer } from '../local/server.mjs';

const DIST = path.resolve(import.meta.dirname, '../dist'); // built by playwright.config.js before the tests
const LINES = ['Coffee has a fake key.', 'It jams the lock.', 'Then you stay awake.'];
// The fields of the real app: backend/services/voices.py in github.com/jamiepine/voicebox.
const VOICES = [
  { id: '7f3a', object: 'voice', name: 'Zoya', language: 'ur', engine: 'qwen', kind: 'cloned' },
  { id: 'kokoro:af_heart', object: 'voice', name: 'Heart', language: 'en', engine: 'kokoro', kind: 'preset' },
];
const BUILTIN = ['No voice, music only', 'Bella', 'Fenrir', 'Emma, British'];

// One second of sound as a WAV file, 24 kHz and one channel, like the ones from Voicebox.
function tone() {
  const rate = 24000;
  const wav = Buffer.alloc(44 + rate * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + rate * 2, 4);
  wav.write('WAVEfmt ', 8);
  for (const [at, value] of [
    [16, 16],
    [24, rate],
    [28, rate * 2],
    [40, rate * 2],
  ])
    wav.writeUInt32LE(value, at);
  for (const [at, value] of [
    [20, 1],
    [22, 1],
    [32, 2],
    [34, 16],
  ])
    wav.writeUInt16LE(value, at);
  wav.write('data', 36);
  for (let i = 0; i < rate; i++) wav.writeInt16LE(Math.round(Math.sin(i / 12) * 9000), 44 + i * 2);
  return wav;
}
const listen = (server) => new Promise((done) => server.listen(0, '127.0.0.1', () => done(server.address().port)));
function stop(server) {
  server.close();
  server.closeAllConnections();
}

// answer(n) decides what happens to the n-th line: a number, or 'close' for an app that is closed at that moment.
async function openVoicebox({ answer = () => 200 } = {}) {
  const asked = [];
  const server = http.createServer(async (req, res) => {
    if (req.url === '/v1/audio/voices') return res.end(JSON.stringify({ object: 'list', data: VOICES }));
    let body = '';
    for await (const chunk of req) body += chunk;
    asked.push(JSON.parse(body));
    const status = answer(asked.length);
    if (status === 'close') return stop(server);
    if (status === 200) return res.end(tone());
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end('{"error":{"message":"The model for \'tts-1\' is not downloaded yet.","code":"model_not_downloaded"}}');
  });
  return { asked, server, url: `http://127.0.0.1:${await listen(server)}` };
}

const running = [];
test.afterEach(() => running.splice(0).forEach(stop));
async function openLocal(page, box) {
  const helper = createServer({ folder: DIST, voicebox: box?.url ?? 'http://127.0.0.1:9' });
  running.push(helper, ...(box ? [box.server] : []));
  await page.goto(`http://localhost:${await listen(helper)}/`);
  await page.waitForFunction(() => window.ready);
}
async function make(page, voice) {
  await page.locator('#voice').selectOption(voice);
  await page.getByLabel('Your script').fill(LINES.join(' '));
  await page.getByRole('radio', { name: 'Paper' }).click();
  await page.getByRole('button', { name: 'Make my reel' }).click();
}
const button = (page, name) => page.getByRole('button', { name, exact: true });
const say = (page) => page.locator('#say');

test('Voicebox voices come after the built-in ones, and one of them speaks the whole reel', async ({ page }) => {
  const box = await openVoicebox();
  await openLocal(page, box);
  const menu = page.locator('#voice option');
  await expect(menu).toHaveText([...BUILTIN, 'Heart (Voicebox)', 'Zoya (Voicebox)', 'Use my own audio']);
  await make(page, 'local/kokoro:af_heart');
  await expect.poll(() => box.asked.length).toBe(LINES.length);
  await expect(button(page, 'Save video')).toBeVisible();
  await expect(say(page)).toHaveText('Your reel is ready.');
  expect(box.asked).toEqual(
    LINES.map((input) => ({ model: 'tts-1', voice: 'kokoro:af_heart', input, response_format: 'wav' })),
  );
});

test('the first chance to save already says the voice is missing', async ({ page }) => {
  await page.addInitScript(() => {
    // A long reel can take seconds to mix, before the voice starts.
    const start = OfflineAudioContext.prototype.startRendering;
    const held = new Promise((done) => (window.continueMix = done));
    OfflineAudioContext.prototype.startRendering = async function () {
      await held;
      return start.call(this);
    };
  });
  const box = await openVoicebox();
  await openLocal(page, box);
  await make(page, 'local/kokoro:af_heart');
  await page.locator('#save').waitFor();
  expect(await page.locator('#save').textContent()).toBe('Save without the voice');
  await page.evaluate(() => window.continueMix());
  await expect.poll(() => box.asked.length).toBe(LINES.length);
  await expect(button(page, 'Save video')).toBeVisible();
});

test('when Voicebox is closed halfway, the page says so and the reel is still saved', async ({ page }) => {
  const box = await openVoicebox({ answer: (n) => (n === 1 ? 200 : 'close') });
  await openLocal(page, box);
  await make(page, 'local/kokoro:af_heart');
  await expect(say(page)).toHaveText('Voicebox is not open. Open it and try again, or pick another voice.');
  expect(box.asked).toHaveLength(2);
  const download = page.waitForEvent('download');
  await button(page, 'Save video').click();
  const file = await (await download).path();
  expect(fs.readFileSync(file).subarray(4, 8).toString()).toBe('ftyp');
});

test('a voice that Voicebox cannot make is not called a closed Voicebox', async ({ page }) => {
  await openLocal(page, await openVoicebox({ answer: () => 400 }));
  await make(page, 'local/kokoro:af_heart');
  await expect(say(page)).toHaveText('The voice did not load. Your reel still works with music.');
  await expect(button(page, 'Save video')).toBeVisible();
});

test('without Voicebox nothing looks broken', async ({ page }) => {
  const problems = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));
  await openLocal(page);
  await expect(page.locator('#voice option')).toHaveText([...BUILTIN, 'Use my own audio']);
  await make(page, '');
  await expect(say(page)).toHaveText('Your reel is ready.');
  await expect(page.locator('#voicenote')).toHaveText('');
  expect(problems).toEqual([]);
});

test.describe('with service workers allowed', () => {
  test.use({ serviceWorkers: 'allow' });
  test('the helper gives several cores at once, so the page loads one time and adds nothing', async ({ page }) => {
    const loads = [];
    page.on('load', () => loads.push(page.url()));
    await openLocal(page);
    expect(await page.evaluate(() => crossOriginIsolated)).toBe(true);
    await page.waitForTimeout(1000);
    expect(loads).toHaveLength(1);
    expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
  });
});

// The real address, answered from our own build. Nothing goes out to the internet.
test('a static copy of the full app works in a subfolder and never asks for the local helper', async ({
  page,
  context,
}) => {
  const SITE = 'https://example.org/AnimationReelFarm/';
  const asked = [];
  const missing = [];
  await context.route(/^https?:/, (route) => {
    const url = route.request().url().split('?')[0];
    asked.push(url);
    const file = path.join(DIST, url.slice(SITE.length) || 'index.html');
    if (url.startsWith(SITE) && fs.existsSync(file)) return route.fulfill({ path: file });
    missing.push(url);
    return route.fulfill({ status: 404 });
  });
  await page.goto(SITE);
  await page.waitForFunction(() => window.ready);
  await expect(page.locator('#voice option')).toHaveText([...BUILTIN, 'Use my own audio']);
  await make(page, '');
  await expect(button(page, 'Save video')).toBeVisible();
  await page.locator('#swap').getByRole('button', { name: 'Toy' }).click();
  await expect(page.locator('#swap').getByRole('button', { name: 'Toy' })).toHaveAttribute('aria-pressed', 'true');
  expect(asked.filter((url) => url.includes('/local/'))).toEqual([]);
  expect(missing).toEqual([]);
  expect(asked.some((url) => url.endsWith('.glb'))).toBe(true);
});
