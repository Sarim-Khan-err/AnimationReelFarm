// Check the files that would go on GitHub Pages. The rest of the suite tests the full local app.
import { expect, test } from '@playwright/test';

let server;
const origin = 'http://127.0.0.1:41739';
test.beforeAll(async () => {
  const { preview } = await import('vite');
  server = await preview({
    mode: 'pages',
    build: { outDir: 'pages' },
    preview: { host: '127.0.0.1', port: 41739, strictPort: true },
  });
});
test.afterAll(async () => server?.close());

async function checkWidths(page, screen) {
  for (const width of [320, 360, 390, 768, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 840 });
    const outside = await page.evaluate(() => {
      const elements = document.querySelectorAll('button, a, select, textarea, input:not([hidden])');
      return Array.from(elements)
        .filter((el) => {
          const box = el.getBoundingClientRect();
          return box.width && (box.left < -1 || box.right > innerWidth + 1);
        })
        .map((el) => el.id || el.textContent);
    });
    expect(outside, `${screen} at ${width}`).toEqual([]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow, `${screen} at ${width}`).toBeLessThanOrEqual(0);
  }
}

test('the public site makes, saves and remixes reels without an account or a voice download', async ({
  page,
  context,
  request,
}) => {
  const issues = [];
  page.on('pageerror', (error) => issues.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') issues.push(message.text());
  });
  await context.route(/^https?:/, (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin && !/^\/(local\/|headtts\/|cores-worker\.js)/.test(url.pathname)) return route.continue();
    issues.push(url.href);
    return route.abort();
  });
  await page.addInitScript(() => {
    if (location.protocol === 'about:') return;
    window.LanguageModel = { availability: async () => 'available' };
    navigator.clipboard.writeText = async (text) => (window.copied = text);
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(origin);
  await page.waitForFunction(() => window.ready);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(policy.split(';').map((line) => line.trim())).toContain("connect-src 'self' blob: data:");
  expect(policy.split(';').map((line) => line.trim())).toContain("script-src 'self' 'wasm-unsafe-eval'");
  await expect(page.locator('input[type=password], #film, #studio, #account')).toHaveCount(0);
  await expect(page.getByRole('radio')).toHaveCount(6);
  await expect(page.locator('#voice option')).toHaveText(['No voice, music only', 'Use my own audio']);
  await expect(page.locator('#voice')).toHaveValue('');
  await checkWidths(page, 'the box');
  await page.locator('#morevoices').click();
  const download = page.locator('#download');
  await expect(download).toBeVisible();
  await expect(download).toHaveAttribute('href', './AnimationReelFarm-local.zip');
  const zip = await request.head(await download.evaluate((a) => a.href));
  expect(zip.ok()).toBe(true);
  expect(zip.headers()['content-type']).toContain('zip');
  await checkWidths(page, 'the download');
  await page.keyboard.press('Escape');

  const words = 'Coffee wakes you up.';
  await button('Help me write one').click();
  await expect(button('Write it for me')).toBeHidden();
  await page.getByLabel('What is it about?').fill('coffee');
  await button('Copy request').click();
  await expect.poll(() => page.evaluate(() => window.copied)).toContain('about: coffee.');
  await checkWidths(page, 'the writer');
  await page.getByLabel('Paste the answer here').fill(words);
  await button('Use this script').click();
  await page.getByRole('radio', { name: 'Stickman' }).click();
  await button('Make my reel').click();
  await expect(button('Save video')).toBeVisible();
  await checkWidths(page, 'the reel');
  const file = page.waitForEvent('download');
  await button('Save video').click();
  expect((await file).suggestedFilename()).toMatch(/^animationreelfarm-.*\.(mp4|webm)$/);
  await button('Copy a link to this reel').click();
  await expect(button('Link copied')).toBeVisible();
  const link = await page.evaluate(() => window.copied);
  expect(link.startsWith(origin + '/#r=')).toBe(true);
  await page.goto('about:blank');
  await page.goto(link);
  await button('Make your own').click();
  await expect(page.getByLabel('Your script')).toHaveValue(words);
  await expect(page.getByRole('radio', { name: 'Stickman' })).toBeChecked();
  await page.locator('#ownfile').setInputFiles('tests/audio/spoken.mp3');
  await expect(page.locator('#voice')).toHaveValue('own');
  await button('Make my reel').click();
  await expect(button('Save video')).toBeVisible();
  expect(issues).toEqual([]);
});
