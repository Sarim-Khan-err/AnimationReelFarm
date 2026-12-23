// The homepage, the search, the lists and the page of a creator.
import { expect, test } from '@playwright/test';
import { addressOf, open, watch } from './directory.js';

const field = (page) => page.getByRole('combobox', { name: 'Search categories and creators' });
const title = (page) => page.getByRole('heading', { level: 1 });

test('the homepage shows the top categories and the trending creators in every browser', async ({ page }) => {
  const issues = watch(page);
  await open(page, '/');
  await expect(title(page)).toHaveText('Discover');
  await expect(page.locator('#categories .tile')).toHaveCount(6);
  await expect(page.locator('#rising .creator')).toHaveCount(12);
  await expect(page.locator('#schemes li')).toHaveCount(6);
  await expect(page.locator('#side-categories a')).toHaveCount(6);
  const growth = (await page.locator('#rising .up').allTextContents()).map((text) => parseInt(text, 10));
  expect(growth).toEqual([...growth].sort((a, b) => b - a));
  await expect(page.locator('#rising-note')).toContainText('These creators are samples.');
  await expect(page.locator('#places [aria-current=page]')).toHaveText('Home');
  await expect(page.locator('.screen')).toHaveAttribute('data-live', '');
  expect(await page.locator('body').innerText()).not.toMatch(/\b(API|model|render|token)s?\b/i);
  expect(issues).toEqual([]);
});

test('the search finds a creator, and Enter opens the whole page', async ({ page }) => {
  const issues = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '/');
  await page.keyboard.press('/');
  await expect(field(page)).toBeFocused();
  await expect(page.getByRole('option')).toHaveCount(4); // the top categories, before anything is typed
  await page.keyboard.type('paper');
  const options = page.getByRole('option');
  await expect(options.first()).toContainText('Paper cutout explainers');
  await expect(options.first()).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowDown');
  await expect(options.nth(1)).toContainText('Paper Moon Lab');
  await expect(options.nth(1)).toContainText('Sample creator');
  await expect(field(page)).toHaveAttribute('aria-activedescendant', await options.nth(1).getAttribute('id'));
  await page.keyboard.press('Enter');
  await expect(title(page)).toHaveText('Paper Moon Lab');
  expect(new URL(page.url()).pathname).toBe('/creator.html');
  expect(issues).toEqual([]);
});

test('the search says when nothing fits, and Escape closes it', async ({ page }) => {
  await open(page, '/');
  await field(page).fill('<b>zebra');
  await expect(page.locator('#found')).toContainText('Nothing found for “<b>zebra”');
  await expect(page.locator('#found b')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('#found')).toBeHidden();
  await expect(field(page)).toHaveValue('');
  await page.keyboard.press('ControlOrMeta+k');
  await expect(field(page)).toBeFocused();
});

test('the page of a creator has the details, the categories, the screenshots and Create video', async ({ page }) => {
  const issues = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, addressOf('Tiny Tall Facts')); // a 3D style, so the strictest case for the security policy
  const details = page.getByRole('complementary', { name: 'Details' });
  await expect(title(page)).toHaveText('Tiny Tall Facts');
  await expect(details).toContainText('Sample creator');
  await expect(details.locator('#info')).toContainText('Followers');
  await expect(details.locator('#in a').first()).toContainText('Toy world explainers');
  await expect(details.locator('a[target=_blank]')).toHaveCount(0); // an invented creator has no profile to open
  await expect(page.locator('#shots img')).toHaveCount(4);
  await expect(page.locator('.screen')).toHaveAttribute('data-live', '');
  expect(issues).toEqual([]);

  await page.getByRole('button', { name: 'Create video' }).click();
  await expect(page.locator('#step-title')).toHaveText('Choose your voice');
  await expect(page.locator('.look[aria-checked=true]')).toHaveText('Toy');
});

test('a real creator links to their profile and videos, but never to an address that is not a web page', async ({
  page,
}) => {
  await page.route('**/catalog/cards/**', async (route) => {
    const value = await (await route.fetch()).json();
    delete value.profile.sample;
    value.profile.name = '<img src=x onerror=alert(1)>';
    value.profile.url = 'https://www.youtube.com/@real';
    value.links = ['javascript:alert(1)', 'https://www.youtube.com/watch?v=1'];
    await route.fulfill({ json: value });
  });
  await open(page, addressOf('Paper Moon Lab'));
  await expect(title(page)).toHaveText('<img src=x onerror=alert(1)>');
  await expect(page.locator('#details .tag')).toHaveCount(0);
  const links = page.locator('#details a[target=_blank]');
  await expect(links).toHaveText([/^Open on /, 'Video 2']);
  await expect(links.first()).toHaveAttribute('href', 'https://www.youtube.com/@real');
});

test('Save keeps a page, and the homepage remembers what was opened', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '/');
  await expect(page.locator('#again')).toBeHidden();
  await page.locator('#rising').getByRole('link', { name: 'Paper Moon Lab' }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Saved' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#saved-count')).toHaveText('1');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(title(page)).toHaveText('Discover');
  await page.reload();
  await expect(page.locator('#recent')).toContainText('Paper Moon Lab');
  await page.locator('#places').getByRole('link', { name: 'Saved' }).click();
  await expect(title(page)).toHaveText('Saved');
  await page.locator('#rising').getByRole('link', { name: 'Paper Moon Lab' }).click();
  await page.getByRole('button', { name: 'Saved' }).click();
  await expect(page.locator('#saved-count')).toHaveText('');
  await open(page, '/browse.html?show=saved');
  await expect(page.locator('#none')).toContainText('Nothing here yet');
});

test('the list of creators can show one platform', async ({ page }) => {
  await open(page, '/browse.html?show=creators');
  const rows = page.locator('#rising .creator');
  const all = await rows.count();
  await page.getByRole('button', { name: 'YouTube' }).click();
  await expect(page.getByRole('button', { name: 'YouTube' })).toHaveAttribute('aria-pressed', 'true');
  const some = await rows.count();
  expect(some).toBeGreaterThan(0);
  expect(some).toBeLessThan(all);
  await page.getByRole('button', { name: 'All' }).click();
  await expect(rows).toHaveCount(all);
});

test('a link to a reel from before the homepage existed still opens the editor', async ({ page }) => {
  await page.goto('/#m=nothing');
  await page.waitForURL('**/editor.html*');
  await expect(page.locator('#script')).toBeVisible();
});

test('the directory layout fits every width', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const pages = ['/', '/browse.html', '/browse.html?show=creators', addressOf('Paper cutout explainers')];
  for (const address of [...pages, addressOf('Wizard of Small Things')]) {
    await open(page, address);
    for (const width of [320, 360, 390, 768, 860, 1024, 1280, 1920]) {
      await page.setViewportSize({ width, height: 840 });
      const outside = await page.evaluate(() =>
        [...document.querySelectorAll('a, button, input, textarea, canvas, pre, h1, h2')]
          .filter((el) => !el.closest('#shots')) // on a phone the screenshots scroll sideways
          .filter((el) => {
            const box = el.getBoundingClientRect();
            return box.width && (box.left < -1 || box.right > innerWidth + 1);
          })
          .map((el) => el.id || el.textContent),
      );
      expect(outside, `${address} at ${width}`).toEqual([]);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow, `${address} at ${width}`).toBeLessThanOrEqual(0);
    }
  }
});
