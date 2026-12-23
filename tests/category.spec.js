// The page of a category, in the build that goes on GitHub Pages and in the full app.
import fs from 'node:fs';
import { expect } from '@playwright/test';
import { addressOf, copies, open as go, test, useVoice, watch } from './directory.js';

const open = (page, address = addressOf('Paper cutouts')) => go(page, address);
const shelf = async (page, change) =>
  page.route('**/catalog/shelves/**/0.json', async (route) => {
    const answer = await route.fetch();
    const value = await answer.json();
    change(value);
    await route.fulfill({ json: value });
  });

test('from a category to a finished video in every browser', async ({ page }) => {
  const issues = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '/');
  await page.getByRole('link', { name: 'See all categories' }).click();
  await page.locator('#categories').getByRole('link', { name: 'Paper cutouts' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Paper cutouts');
  // The page never says how the pictures are made. The person doesn't have to know.
  expect(await page.locator('#details').innerText()).not.toMatch(
    /\b(API|model|code|render|token|drawn|generated)s?\b/i,
  );

  const words = 'Why is the sky blue? Sunlight has many colours. Air throws the blue around.';
  await page.getByRole('link', { name: 'Create video' }).click();
  await page.waitForFunction(() => window.ready);
  await copies(page, 'Paper');
  await useVoice(page, '');
  await page.locator('#script').fill(words);
  await page.getByRole('button', { name: 'Create video' }).click();
  await expect(page.getByRole('button', { name: 'Save video' })).toBeVisible();
  expect(issues).toEqual([]);
});

test('the only videos on the page are the ones by the creators', async ({ page }) => {
  for (const name of ['Paper cutouts', 'Cinematic', 'Clayrified']) {
    await open(page, addressOf(name));
    await expect(page.locator('.embed.video').first()).toBeAttached();
    await expect(page.locator('#detail :is(video, canvas)')).toHaveCount(0);
    await expect(page.locator('#detail section:not(#also) img:not(#picture)')).toHaveCount(0);
  }
});

test('a style whose videos play only on Instagram starts with its creators, and its files link to the videos', async ({
  page,
}) => {
  await shelf(page, (value) => (value.videos = []));
  await open(page, addressOf('Cinematic'));
  await expect(page.locator('#videos-title')).toBeHidden();
  const top = (selector) =>
    page
      .locator(selector)
      .first()
      .evaluate((el) => el.getBoundingClientRect().top);
  expect(Math.abs((await top('.body')) - (await top('.body > section:not([hidden])')))).toBeLessThan(2);
  await page.getByRole('tab', { name: 'VIDEOS.md' }).click();
  await expect(page.locator('#text')).toContainText('https://www.instagram.com/');
});

test('the pack downloads whole, and its files open on the page', async ({ page }) => {
  await open(page);
  const whole = page.waitForEvent('download');
  await page.getByRole('link', { name: /Get the files/ }).click();
  const file = await whole;
  expect(file.suggestedFilename()).toBe('paper-cutouts.zip');
  const bytes = fs.readFileSync(await file.path());
  expect(bytes.subarray(0, 2).toString()).toBe('PK');
  for (const name of ['SKILL.md', 'DESIGN.md', 'LOOK.md', 'VIDEOS.md', 'ACCOUNTS.md', 'style.json'])
    expect(bytes.includes(name), name).toBe(true);

  const text = page.locator('#text');
  await page.getByRole('tab', { name: 'SKILL.md' }).click();
  await expect(text).toContainText('name: paper-cutouts');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('tab', { name: 'DESIGN.md' })).toBeFocused();
  await expect(text).toContainText('# Design rules');
  await page.getByRole('tab', { name: 'LOOK.md' }).click();
  await expect(text).toContainText(/Background \| `#[0-9A-F]{6}`/);
  await page.getByRole('tab', { name: 'VIDEOS.md' }).click();
  await expect(text).toContainText('https://www.instagram.com/');
});

test('the whole folder opens on the page, straight out of the ZIP', async ({ page }) => {
  await open(page, addressOf('Cartoons'));
  await expect(page.locator('#text')).toContainText('# ');
  await expect(page.getByRole('tab').first()).toHaveText('README.md');
  const folder = (name) => page.locator('#folders summary').getByText(name, { exact: true });
  await folder('engine').click();
  await folder('cartoon').click();
  const file = page.locator('#folders').getByRole('button', { name: 'face.js' });
  await file.click();
  await expect(page.locator('#text')).toContainText('export');
  await expect(file).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('#guide-about')).toHaveText('engine/cartoon/face.js');
  const download = page.waitForEvent('download');
  await page.locator('#download').click();
  expect((await download).suggestedFilename()).toBe('face.js');
  await page.getByRole('tab', { name: 'LOOK.md' }).click();
  await expect(file).not.toHaveAttribute('aria-current', 'true');
  await expect(page.locator('#text')).toContainText('# The look');
});

test('someone who asked for less movement gets none', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.locator('#creators li').first().hover();
  await page.getByRole('link', { name: 'Create video' }).hover();
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
  expect(await page.locator('#create').evaluate((el) => getComputedStyle(el).transform)).toBe('none');
});

test('creators show as text, and the next page joins the list', async ({ page }) => {
  const id = (letter) => `pr_${letter.repeat(26)}`;
  const base = { platform: 'exampletube', confidence: 0.9 };
  await shelf(page, (value) => {
    value.counts.profiles = 3;
    value.more = true;
    value.profiles = [
      {
        ...base,
        id: id('a'),
        handle: 'one',
        name: '<img src=x onerror=alert(1)>',
        url: 'https://exampletube.example/@one',
      },
      { ...base, id: id('b'), handle: 'two', name: 'Two', url: 'javascript:alert(1)' },
    ];
    value.release = 1;
  });
  await page.route('**/catalog/shelves/**/1.json', (route) =>
    route.fulfill({
      json: {
        schema: 'shelf/1',
        profiles: [{ ...base, id: id('c'), handle: 'three', name: 'Three', url: 'https://exampletube.example/@three' }],
        more: false,
      },
    }),
  );
  await open(page);
  await expect(page.locator('#gist')).toHaveText('3 creators use this style');
  await expect(page.locator('#creators b').first()).toHaveText('<img src=x onerror=alert(1)>');
  await expect(page.locator('#creators img')).toHaveCount(0);
  // Each one opens its own page here. Addresses from outside stay off this list.
  for (const link of await page.locator('#creators a').all())
    await expect(link).toHaveAttribute('href', /^\.\/creator\.html\?id=pr_/);
  await page.getByRole('button', { name: 'Show more' }).click();
  await expect(page.locator('#creators li')).toHaveCount(3);
  await expect(page.locator('#more')).toBeHidden();
});

test('an old link and a lost connection each say what to do', async ({ page }) => {
  await open(page, `/category.html?id=ct_${'a'.repeat(26)}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("This page isn't here");
  await page.getByRole('link', { name: 'Go to the homepage' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Copy any creator’s style');
  await page.route('**/catalog/**', (route) => route.abort());
  await open(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("This page didn't load");
  await page.unroute('**/catalog/**');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Paper cutouts');
});

test('a style that the app cannot make yet still offers its pack', async ({ page }) => {
  await page.route('**/style.json', async (route) => {
    const value = await (await route.fetch()).json();
    value.recipe.renderer.id = 'not-made-yet';
    await route.fulfill({ json: value });
  });
  await open(page);
  await expect(page.getByRole('link', { name: 'Create video' })).toBeHidden();
  await expect(page.locator('#stage')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Get the files/ })).toBeVisible();
});
