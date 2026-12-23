// The Paper look fetches only the drawings that a script needs, and works without them when they do not arrive.
import { expect, test } from '@playwright/test';

const drawing = /\/assets\/(brain|key|flask|dog|cat)-[\w-]+\.js$/;

test('only the drawings in the script are fetched', async ({ page }) => {
  const fetched = new Set();
  page.on('request', (request) => fetched.add(request.url().match(drawing)?.[1]));
  await page.goto('/editor.html');
  await expect.poll(() => ['brain', 'key', 'flask'].every((name) => fetched.has(name)), 'the example').toBe(true);
  expect(fetched).not.toContain('dog');
  await page.getByLabel('Your script').fill('The dog ran home.');
  await expect.poll(() => fetched.has('dog')).toBe(true);
  expect(fetched).not.toContain('cat');
});

test('a drawing that does not arrive never stops a reel', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(drawing, (route) => route.abort());
  await page.goto('/editor.html');
  await page.waitForFunction(() => window.ready);
  await page.locator('#voice').selectOption('');
  await page.getByLabel('Your script').fill('Your brain needs a key.');
  await page.getByRole('radio', { name: 'Paper' }).click();
  await page.getByRole('button', { name: 'Make my reel' }).click();
  await expect(page.getByRole('button', { name: 'Save video' })).toBeVisible();
  await expect(page.locator('#say')).toHaveText('Your reel is ready.');
  expect(errors).toEqual([]);
});
