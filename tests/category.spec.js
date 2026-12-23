// The page of a category, in the build that goes on GitHub Pages and in the full app.
import fs from 'node:fs';
import { expect, test } from '@playwright/test';

const PAGE = '/category.html';
const open = async (page, address = PAGE) => {
  await page.goto(address);
  await page.waitForFunction(() => window.ready);
};
const watch = (page) => {
  const issues = [];
  // Under Playwright, Chrome sometimes skips the fade between two pages and says so. By itself, it never does.
  const skipped = 'Transition was aborted because of invalid state. ViewTransition opt-in disabled';
  page.on('pageerror', (error) => error.message !== skipped && issues.push(error.message));
  page.on('console', (message) => message.type() === 'error' && issues.push(message.text()));
  return issues;
};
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
  await page.getByRole('link', { name: 'Styles' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Paper cutout explainers');
  await expect(page.locator('#length')).toContainText('Playing the example');
  // The page never says how the pictures are made. The person doesn't have to know.
  expect(await page.locator('.hero').innerText()).not.toMatch(/\b(API|model|code|render|token|drawn|generated)s?\b/i);

  const words = 'Why is the sky blue? Sunlight has many colours. Air throws the blue around.';
  await page.getByLabel('What should your video say?').fill(words);
  await expect(page.locator('#length')).toContainText('About');
  await expect(page.locator('#preview')).toHaveAttribute('aria-label', `Preview: ${words}`);
  await page.getByRole('button', { name: 'Create video' }).click();

  await expect(page.locator('#step-title')).toHaveText('Choose your voice');
  await expect(page.locator('#script')).toHaveValue(words);
  await expect(page.locator('.look[aria-checked=true]')).toHaveText('Paper');
  expect(new URL(page.url()).hash).toBe(''); // loading the page again doesn't bring the old words back
  await page.getByRole('button', { name: 'All settings' }).click();
  await page.getByRole('button', { name: 'Make my reel' }).click();
  await expect(page.getByRole('button', { name: 'Save video' })).toBeVisible();
  expect(issues).toEqual([]);
});

test('the preview plays, pauses and follows the words', async ({ page }) => {
  await open(page);
  const picture = () => page.locator('#preview').evaluate((canvas) => canvas.toDataURL('image/jpeg', 0.4));
  const first = await picture();
  await expect.poll(picture).not.toBe(first);
  await page.getByRole('button', { name: 'Pause the preview' }).click();
  await page.waitForTimeout(100);
  const held = await picture();
  await page.waitForTimeout(500);
  expect(await picture()).toBe(held);
  await page.getByLabel('What should your video say?').fill('A cat taps a mug.');
  await expect.poll(picture).not.toBe(held);
});

test('the pack downloads whole, and its files open on the page', async ({ page }) => {
  await open(page);
  const whole = page.waitForEvent('download');
  await page.getByRole('link', { name: /Download pack/ }).click();
  const file = await whole;
  expect(file.suggestedFilename()).toBe('paper-cutout-explainers.zip');
  const bytes = fs.readFileSync(await file.path());
  expect(bytes.subarray(0, 2).toString()).toBe('PK');
  for (const name of ['SKILL.md', 'DESIGN.md', 'LOOK.md', 'ACCOUNTS.md', 'style.json', 'screenshots/01.webp'])
    expect(bytes.includes(name), name).toBe(true);

  const text = page.locator('#text');
  await expect(text).toContainText('name: paper-cutout-explainer');
  await page.getByRole('tab', { name: 'SKILL.md' }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('tab', { name: 'DESIGN.md' })).toBeFocused();
  await expect(text).toContainText('# Design rules');
  await page.getByRole('tab', { name: 'LOOK.md' }).click();
  await expect(text).toContainText('#8FCBD6');
  await expect(page.locator('#shots img')).toHaveCount(4);
  for (const image of await page.locator('#shots img').all()) await expect(image).toHaveAttribute('alt', /\w+ \w+/);
});

test('a screenshot opens large, moves on with the arrow keys and closes', async ({ page }) => {
  const issues = watch(page);
  await open(page);
  const large = page.getByRole('dialog');
  const second = page.locator('#shots button').nth(1);
  await second.click();
  await expect(large).toBeVisible();
  await expect(page.locator('#large-about')).toHaveText(/paper hand/);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#large-about')).toHaveText(/tears/);
  await page.getByRole('button', { name: 'Previous screenshot' }).click();
  await expect(page.locator('#large-about')).toHaveText(/paper hand/);
  await page.keyboard.press('Escape');
  await expect(large).toBeHidden();
  await expect(second).toBeFocused();
  await second.click();
  await large.getByRole('button', { name: 'Close' }).click();
  await expect(large).toBeHidden();
  expect(issues).toEqual([]);
});

test('someone who asked for less movement gets none', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await expect(page.getByRole('button', { name: 'Play the preview' })).toBeVisible();
  await page.locator('#shots button').first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('.screen').hover();
  await page.getByRole('button', { name: 'Create video' }).hover();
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
  await expect(page.locator('#creators-title')).toHaveText('Creators (3)');
  await expect(page.locator('#creators b').first()).toHaveText('<img src=x onerror=alert(1)>');
  await expect(page.locator('#creators img')).toHaveCount(0);
  await expect(page.locator('#creators a')).toHaveCount(1); // an address that isn't a web page is no link
  await page.getByRole('button', { name: 'Show more' }).click();
  await expect(page.locator('#creators li')).toHaveCount(3);
  await expect(page.locator('#more')).toBeHidden();
});

test('an old link and a lost connection each say what to do', async ({ page }) => {
  await open(page, `${PAGE}?id=ct_${'a'.repeat(26)}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("This style isn't here");
  await page.getByRole('link', { name: 'Open the first style' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Paper cutout explainers');
  await page.route('**/catalog/**', (route) => route.abort());
  await open(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("This style didn't load");
  await page.unroute('**/catalog/**');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Paper cutout explainers');
});

test('a style that the app cannot make yet still offers its pack', async ({ page }) => {
  await page.route('**/style.json', async (route) => {
    const value = await (await route.fetch()).json();
    value.recipe.renderer.id = 'not-made-yet';
    await route.fulfill({ json: value });
  });
  await open(page);
  await expect(page.getByRole('button', { name: 'Create video' })).toBeHidden();
  await expect(page.locator('#create-hint')).toContainText("can't be made here yet");
  await expect(page.getByRole('link', { name: /Download pack/ })).toBeVisible();
});

test('the category layout fits every width', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const address of [PAGE, '/']) {
    await open(page, address);
    for (const width of [320, 360, 390, 768, 860, 1024, 1280, 1920]) {
      await page.setViewportSize({ width, height: 840 });
      const outside = await page.evaluate(() =>
        [...document.querySelectorAll('header a, main button, main a, main textarea, main canvas, main pre')]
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
