import { expect, test } from '@playwright/test';
import { addressOf, board, choose, copies } from './directory.js';

const script = 'A cat taps a mug. It falls off the table.';
const step = (page, id) => page.locator(`#steps [data-step="${id}"]`);
const current = (page, id) => expect(page.locator('#steps [aria-current="step"]')).toHaveAttribute('data-step', id);

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(board());
  await page.waitForFunction(() => window.ready);
  await page.locator('#voice').selectOption('');
});

test('the guide keeps the script, style, voice and music through editing and export', async ({ page }) => {
  for (const id of ['style', 'script', 'voice', 'music', 'create']) await expect(step(page, id)).toBeEnabled();
  for (const id of ['watch', 'edit', 'export']) await expect(step(page, id)).toBeDisabled();
  for (const id of ['source', 'script', 'voice', 'music', 'make']) await expect(page.locator(`#${id}`)).toBeVisible();

  await step(page, 'style').click();
  await current(page, 'style');
  await expect(page.locator('#script')).toBeHidden();
  await choose(page, 'Stickman');
  const next = page.locator('#next');
  await next.click();
  await current(page, 'script');
  await expect(page.locator('#source')).toBeHidden();
  await page.locator('#script').fill(script);
  await next.click();
  await current(page, 'voice');
  await page.locator('#voice').selectOption('');
  await next.click();
  await current(page, 'music');
  await page.locator('#music').selectOption('calm');
  await page.locator('#previous').click();
  await current(page, 'voice');
  await next.click();
  await expect(page.locator('#music')).toHaveValue('calm');
  await next.click();
  await current(page, 'create');
  for (const choice of [script, 'Stickman', 'No voice', 'Calm'])
    await expect(page.locator('#summary')).toContainText(choice);

  await page.locator('#make').click();
  await current(page, 'watch');
  await expect(page.locator('#reel')).toBeVisible();
  await page.locator('#advance').click();
  await current(page, 'edit');
  await expect(page.locator('#scenes')).toBeVisible();
  await page.locator('#advance').click();
  await current(page, 'export');
  await expect(page.locator('#export-info')).toBeVisible();
  await expect(page.locator('#scenes')).toBeHidden();
  await expect(page.locator('#save')).toBeFocused();
  await expect(page.locator('#export-time')).toContainText('2 scenes');
  await expect(page.locator('#export-voice')).toHaveText('None');
  await expect(page.locator('#export-music')).toHaveText('Calm');
  await expect(page.locator('#export-credit')).toHaveText('On');
  await page.locator('#endline').uncheck();
  await expect(page.locator('#export-credit')).toHaveText('Off');
  await page.locator('#return-edit').click();
  await current(page, 'edit');
  await expect(page.locator('#export-info')).toBeHidden();
  await step(page, 'watch').click();
  await expect(page.locator('#pause')).toBeFocused();
  await step(page, 'export').click();
  await expect(page.locator('#export-info')).toBeVisible();

  await step(page, 'music').click();
  await current(page, 'music');
  await expect(page.locator('#music')).toHaveValue('calm');
  await expect(page.locator('#script')).toBeHidden();
  await page.locator('#overview').click();
  await expect(page.locator('#script')).toHaveValue(script);
  await copies(page, 'Stickman');
  await expect(page.locator('#voice')).toHaveValue('');
  await expect(page.locator('#music')).toHaveValue('calm');
  await expect(page.locator('#make')).toBeVisible();
});

test('nothing is made before a category or a creator is chosen', async ({ page }) => {
  await page.goto('/editor.html');
  await page.waitForFunction(() => window.ready);
  await expect(page.locator('#chosen')).toBeHidden();
  await expect(page.locator('#picker').getByRole('option', { selected: true })).toHaveCount(0);
  const need = page.locator('#choose-first');
  await expect(need).toBeHidden();
  await page.locator('#script').fill(script);
  await page.locator('#make').click();
  await expect(need).toHaveText('Choose a category or a creator first.');
  await expect(page.locator('body')).toHaveAttribute('data-state', 'write');

  // The same, one step at a time.
  await step(page, 'create').click();
  await expect(page.locator('#summary')).toContainText('Not chosen yet');
  await page.locator('#make').click();
  await current(page, 'style');
  await page.locator('#next').click();
  await current(page, 'style');
  await expect(need).toBeVisible();
  await page.getByRole('option', { name: 'Clayrified' }).click();
  await expect(need).toBeHidden();
  await copies(page, 'Clayrified');
  await page.locator('#next').click();
  await current(page, 'script');
  await expect(page.locator('#script')).toHaveValue(script);
});

test('the board shows the real profile of the creator, and the address keeps the choice', async ({ page }) => {
  await page.goto('/editor.html');
  await page.waitForFunction(() => window.ready);
  await page.getByRole('option', { name: 'Clayrified' }).click();
  const clayrified = addressOf('Clayrified').split('id=')[1];
  expect(new URL(page.url()).search).toBe(`?creator=${clayrified}`);
  await page.reload();
  await page.waitForFunction(() => window.ready);
  await copies(page, 'Clayrified');
  const frame = page.locator('#chosen iframe');
  await expect(frame).toHaveAttribute('src', 'https://www.instagram.com/clayrified_/embed/');

  // Escape keeps the choice, and the search goes through creators and categories.
  await page.locator('#change').click();
  await page.getByLabel('Find a category or creator').fill('pixel');
  await expect(page.locator('#picker').getByRole('option', { name: 'Pixel art' }).first()).toBeVisible();
  await page.keyboard.press('Escape');
  await copies(page, 'Clayrified');
  await choose(page, 'Pixel');
  await copies(page, 'Pixel');
  expect(new URL(page.url()).search).toMatch(/^\?category=ct_/);
});

test('layout: the guide and all eight steps fit on narrow and wide screens', async ({ page }) => {
  await page.locator('#script').fill(script);
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 840 });
    for (const id of ['script', 'style', 'voice', 'music', 'create']) {
      await step(page, id).click();
      await current(page, id);
      const fits = await page.evaluate(() => {
        const buttons = document.querySelectorAll('#steps button');
        return (
          document.documentElement.scrollWidth <= innerWidth &&
          buttons.length === 8 &&
          [...buttons].every((b) => {
            const { left, right, width } = b.getBoundingClientRect();
            return width > 0 && left >= 0 && right <= innerWidth;
          })
        );
      });
      expect(fits, `${id} at ${width}px`).toBe(true);
    }
  }
});

test('voice previews play local MP3s only on request and stop when leaving Voice', async ({ page, baseURL }) => {
  const outside = [];
  const clips = new Set();
  await page.route(/^https?:/, (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL) {
      outside.push(url.href);
      return route.abort();
    }
    if (url.pathname.endsWith('.mp3')) clips.add(url.pathname);
    return route.continue();
  });
  await page.evaluate(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      this.muted = true;
      this.loop = true; // A natural ending must not count as stopping when we leave the step.
      window.preview = this;
      return play.call(this);
    };
  });

  const preview = page.locator('#hear-voice');
  await step(page, 'voice').click();
  await expect(preview).toBeHidden();
  for (const id of ['af_bella', 'am_fenrir', 'bf_emma']) {
    await page.locator('#voice').selectOption(`builtin/${id}`);
    await expect(preview).toHaveText('Preview voice');
    const path = `/voices/${id}.mp3`;
    expect(clips.has(path)).toBe(false);
    await preview.click();
    await expect(preview).toHaveText('Stop preview');
    await expect.poll(() => page.evaluate(() => !window.preview.paused && window.preview.currentTime > 0)).toBe(true);
    expect(clips.has(path)).toBe(true);
    await page.locator('#next').click();
    await current(page, 'music');
    expect(await page.evaluate(() => window.preview.paused)).toBe(true);
    await page.locator('#previous').click();
    await expect(preview).toHaveText('Preview voice');
  }
  expect(outside).toEqual([]);
});

for (const valid of [true, false]) {
  test(`Create handles a recording that finishes opening late (${valid ? 'valid' : 'unreadable'})`, async ({
    page,
  }) => {
    await page.evaluate(() => {
      const decode = OfflineAudioContext.prototype.decodeAudioData;
      const wait = new Promise((done) => (window.resumeFile = done));
      OfflineAudioContext.prototype.decodeAudioData = async function (bytes) {
        await wait;
        return decode.call(this, bytes);
      };
    });
    await step(page, 'voice').click();
    await page
      .locator('#ownfile')
      .setInputFiles(
        valid
          ? 'tests/audio/spoken.mp3'
          : { name: 'bad.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('bad sound') },
      );
    await step(page, 'create').click();
    await expect(page.locator('#summary')).toContainText('Opening your file');
    await page.evaluate(() => window.resumeFile());
    if (valid) {
      await expect(page.locator('#summary')).toContainText('spoken.mp3');
      await current(page, 'create');
    } else {
      await current(page, 'voice');
      await expect(page.locator('#voice')).toBeFocused();
      await expect(page.locator('#voicenote')).toContainText('could not be opened');
    }
  });
}
