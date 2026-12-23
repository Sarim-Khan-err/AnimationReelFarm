// AI video, with a pretend ImagineArt. No test ever talks to the real one.
import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { board } from './directory.js';

const CLIP = fs.readFileSync(new URL('./clip.mp4', import.meta.url));
const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const cost = { 'minimax-h3-turbo': { base: 1, factors: { resolution: { values: { '768P': 5 } } } } };

// answer(n) decides what happens to the n-th clip: a status code, or 'lost' for a broken connection.
async function pretend(page, { answer = () => 200, wait = 0 } = {}) {
  const sent = [];
  await page.route('https://api.imagine.art/**', async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 200, headers });
    if (request.url().endsWith('/cost')) return route.fulfill({ headers, json: { data: { 'video/generate': cost } } });
    // A POST starts a clip and costs credits. The library then asks with GET whether it is ready.
    if (request.method() === 'POST') sent.push({ key: request.headers().authorization, body: request.postDataJSON() });
    const status = request.method() === 'POST' ? answer(sent.length) : 200;
    if (wait) await new Promise((done) => setTimeout(done, wait));
    if (status === 'lost') return route.abort();
    if (status !== 200)
      return route.fulfill({ status, headers, json: { status: 'error', error: 'no', message: 'no' } });
    const data = { id: 'x', status: 'completed', images: [], videos: [{ url: 'https://asset.imagine.art/clip.mp4' }] };
    return route.fulfill({ headers, json: { status: 'success', data } });
  });
  await page.route('https://asset.imagine.art/**', (route) =>
    route.fulfill({ headers, contentType: 'video/mp4', body: CLIP }),
  );
  return sent;
}
const TWO = 'Coffee has a fake key that jams the little lock. The dog ran all the way home in the rain.';
async function open(page, script = TWO) {
  await page.goto(board());
  await page.waitForFunction(() => window.ready);
  await page.locator('#voice').selectOption('');
  await page.getByLabel('Your script').fill(script);
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'AI video' }).click();
  await expect(page.locator('#cost')).toContainText('credits');
  await page.getByLabel('Your ImagineArt key').fill('secret-key');
  await page.getByRole('button', { name: 'Use AI video' }).click();
}
const press = (page, name) => page.getByRole('button', { name, exact: true }).click();
const question = (page) => page.locator('#spend');
async function shoot(page) {
  await press(page, 'Create video');
  await expect(question(page)).toBeVisible();
  const words = await page.locator('#spendtext').textContent();
  await press(page, 'Yes, make the video');
  return Number(words.match(/use (\d+) credits/)[1]);
}

test('nothing is spent when the person says no to the price', async ({ page }) => {
  const sent = await pretend(page);
  await open(page);
  for (const no of [() => press(page, 'No'), () => page.keyboard.press('Escape')]) {
    await press(page, 'Create video');
    await expect(question(page)).toHaveAttribute('open'); // the one from before can still be seen while it fades away
    await expect(page.locator('#spendtext')).toHaveText(
      /^ImagineArt will use \d+ credits \(\$\d+\.\d\d\) from your account\. Make the video\?$/,
    );
    await no();
    await expect(page.getByRole('button', { name: 'Create video' })).toBeVisible();
  }
  expect(sent).toEqual([]);
});

test('AI clips become one saved reel, and the key is kept nowhere', async ({ page }) => {
  const sent = await pretend(page);
  const logs = [];
  page.on('console', (m) => logs.push(m.text()));
  await open(page);
  await shoot(page);
  await expect(page.getByRole('button', { name: 'Save video' })).toBeVisible();
  expect(sent.length).toBe(2);
  expect(sent[0].key).toBe('Bearer secret-key');
  expect(sent[0].body.input.aspect_ratio).toBe('9:16');
  await expect(page.locator('#swap')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Copy a link to this reel' })).toBeHidden();
  const kept = await page.evaluate(() =>
    JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie, location.href]),
  );
  expect(kept + logs.join()).not.toContain('secret-key');
  const download = page.waitForEvent('download');
  await press(page, 'Save video');
  expect(fs.statSync(await (await download).path()).size).toBeGreaterThan(50_000);
});

const STOPS =
  'ImagineArt could not finish the video. Clips that were finished are kept, so trying again does not pay for them twice.';
for (const [name, answer, words] of [
  ['a wrong key', () => 401, 'ImagineArt did not accept that key.'],
  ['too few credits', () => 402, 'Your ImagineArt account needs more credits.'],
  ['a lost connection', () => 'lost', STOPS],
])
  test(`${name} gets its own message, and the key is not in it`, async ({ page }) => {
    test.slow();
    const logs = [];
    page.on('console', (m) => logs.push(m.text()));
    await pretend(page, { answer });
    await open(page);
    await shoot(page);
    await expect(page.locator('#cost')).toHaveText(words, { timeout: 60_000 });
    expect(logs.join() + (await page.locator('body').textContent())).not.toContain('secret-key');
  });

test('when one clip fails, trying again pays only for that clip', async ({ page }) => {
  let broken = true;
  const sent = await pretend(page, {
    answer: () => (broken && sent.at(-1).body.input.prompt.includes('dog') ? 422 : 200),
  });
  await open(page);
  const first = await shoot(page);
  await expect(page.locator('#cost')).toHaveText(STOPS);
  broken = false;
  const before = sent.length;
  await press(page, 'Use AI video');
  const second = await shoot(page);
  await expect(page.getByRole('button', { name: 'Save video' })).toBeVisible();
  expect(second).toBeLessThan(first);
  expect(sent.length - before).toBe(1);
});

test('Stop leaves the clips behind and warns before the tab closes', async ({ page }) => {
  await pretend(page, { wait: 3000 });
  await open(page);
  await shoot(page);
  await expect(page.locator('#say')).toContainText('ImagineArt is making your clips.');
  const guarded = () => page.evaluate(() => !dispatchEvent(new Event('beforeunload', { cancelable: true })));
  expect(await guarded()).toBe(true);
  await press(page, 'Stop');
  await expect(page.locator('#cost')).toContainText('Stopped.');
  expect(await guarded()).toBe(false);
});

test('a script that grew past 60 seconds is refused before anything is spent', async ({ page }) => {
  const sent = await pretend(page);
  await open(page);
  await page.getByLabel('Your script').fill('The dog ran all the way home because it was very hungry. '.repeat(20));
  await press(page, 'Create video');
  await expect(page.locator('#cost')).toHaveText(/^AI video works up to 60 seconds\. Your script is about \d+\.$/);
  expect(sent).toEqual([]);
});

test('Try again requotes the unfinished work and waits for another yes', async ({ page }) => {
  const sent = await pretend(page, { answer: () => 422 });
  await open(page);
  await shoot(page);
  await expect(page.locator('#cost')).toHaveText(STOPS);
  const before = sent.length;
  await press(page, 'Try again');
  await expect(question(page)).toBeVisible();
  await press(page, 'No');
  await expect(page.locator('#make')).toBeVisible();
  expect(sent.length).toBe(before);
});
