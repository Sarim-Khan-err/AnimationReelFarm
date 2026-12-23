import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';

// About 30 KB of it is the frame: the list behind the search and the six small pictures at the side.
test('a first visit fits in 390 KB before the person touches the page', async ({ page, baseURL }) => {
  const files = [];
  page.on('response', (response) => {
    const url = response.url();
    if (!url.startsWith(baseURL)) return;
    files.push(
      response.body().then((body) => ({
        path: new URL(url).pathname,
        bytes: /\.(webp|woff2)$/.test(url) ? body.length : gzipSync(body).length,
      })),
    );
  });
  await page.goto('/editor.html');
  await page.waitForFunction(() => window.ready);
  await page.waitForLoadState('networkidle');
  const sizes = await Promise.all(files);
  expect(sizes.some((file) => file.path.endsWith('.woff2'))).toBe(true);
  const total = sizes.reduce((sum, row) => sum + row.bytes, 0);
  test.info().annotations.push({ type: 'First visit', description: `${total} bytes compressed` });
  expect(total, JSON.stringify(sizes)).toBeLessThan(390_000);
});

test('the security policy blocks requests to an unlisted host', async ({ page }) => {
  const sent = [];
  await page.route('https://unlisted.invalid/**', (route) => {
    sent.push(route.request().url());
    return route.fulfill({ body: 'unexpected' });
  });
  await page.goto('/editor.html');
  await page.evaluate(async () => {
    window.blocked = [];
    document.addEventListener('securitypolicyviolation', (e) => window.blocked.push(e.effectiveDirective));
    const image = new Image();
    image.src = 'https://unlisted.invalid/test.png';
    await Promise.allSettled([fetch('https://unlisted.invalid/'), image.decode()]);
  });
  expect(sent).toEqual([]);
  await expect.poll(() => page.evaluate(() => window.blocked.sort())).toEqual(['connect-src', 'img-src']);
});

test('layout: the script field and Create video stay in place while the list loads', async ({ page }) => {
  let release;
  const ready = new Promise((done) => (release = done));
  await page.route('**/assets/editor-*.js', async (route) => {
    await ready;
    await route.continue();
  });
  const positions = () =>
    page.evaluate(() =>
      ['#script', '#make'].map((id) => {
        const { width, y, height } = document.querySelector(id).getBoundingClientRect();
        return [width, y, height].map(Math.round);
      }),
    );
  await page.goto('/editor.html', { waitUntil: 'commit' });
  await page.locator('#make').waitFor();
  await page.evaluate(() => document.fonts.ready);
  const before = await positions();
  release();
  await page.waitForFunction(() => window.ready);
  expect(await positions()).toEqual(before);
});
