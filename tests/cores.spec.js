// Several processor cores for the voice, on computers without a good graphics chip.
import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'allow' }); // every other test runs without the helper

const isolated = (page) => page.evaluate(() => crossOriginIsolated);
async function countLoads(page, { features = null, wait = 0 } = {}) {
  await page.addInitScript(
    ([features, wait]) => {
      const answer = features && { features: new Set(features) };
      const requestAdapter = () => new Promise((done) => setTimeout(done, wait, answer));
      Object.defineProperty(navigator, 'gpu', { value: { requestAdapter } });
    },
    [features, wait],
  );
  const loads = [];
  page.on('load', () => loads.push(page.url()));
  return loads;
}

test('a first visit gets several cores after one more load, and a second visit has them at once', async ({
  page,
  context,
  baseURL,
}) => {
  const outside = [];
  context.on('request', (r) => /^https?:/.test(r.url()) && !r.url().startsWith(baseURL) && outside.push(r.url()));
  const loads = await countLoads(page);
  await page.goto('/');
  await expect.poll(() => isolated(page).catch(() => false)).toBe(true);
  await page.waitForFunction(() => window.ready);
  await page.waitForTimeout(500);
  expect(loads).toHaveLength(2);
  expect(outside).toEqual([]);

  await page.locator('#voice').selectOption('');
  await page.getByRole('radio', { name: 'Paper' }).click();
  await page.getByRole('button', { name: 'Make my reel' }).click();
  await expect(page.getByRole('button', { name: 'Save video' })).toBeVisible();

  const later = await context.newPage();
  const again = await countLoads(later);
  await later.goto('/');
  expect(await isolated(later)).toBe(true);
  await later.waitForTimeout(800);
  expect(again).toHaveLength(1);
});

test('a script that someone has started is never lost', async ({ page }) => {
  const loads = await countLoads(page, { wait: 1200 }); // the page is still finding out what the computer can do
  await page.goto('/');
  await page.getByLabel('Your script').fill('My own words.');
  await page.waitForTimeout(2500);
  expect(loads).toHaveLength(1);
  await expect(page.getByLabel('Your script')).toHaveValue('My own words.');
});

test('a computer with a good graphics chip does not need it, so nothing is added', async ({ page }) => {
  const loads = await countLoads(page, { features: ['shader-f16'] });
  await page.goto('/');
  await page.waitForFunction(() => window.ready);
  await page.waitForTimeout(800);
  expect(loads).toHaveLength(1);
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
});
