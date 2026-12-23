// The complete box: every word, the limits, swapped pictures, links and the closing line.
import { expect, test } from '@playwright/test';

const button = (page, name) => page.getByRole('button', { name, exact: true });
async function open(page, script = 'Coffee has a fake key. It jams the lock.', look = 'Stickman') {
  await page.goto('/editor.html');
  await page.waitForFunction(() => window.ready);
  await page.locator('#voice').selectOption('');
  if (script) await page.getByLabel('Your script').fill(script);
  await page.getByRole('radio', { name: look }).click();
}
async function make(page) {
  await button(page, 'Make my reel').click();
  await expect(button(page, 'Save video')).toBeVisible();
}

test('screen 1 uses the exact words', async ({ page }) => {
  await page.goto('/editor.html');
  await page.waitForFunction(() => window.ready);
  await expect(page.locator('h1')).toHaveText('Paste a script.Get an animated reel.');
  await expect(page.locator('.sub')).toHaveText('Free, with no sign-up. Your video is made on your own device.');
  await expect(page.getByLabel('Your script')).toHaveAttribute(
    'placeholder',
    'Paste or type what the reel should say. Short sentences work best.',
  );
  for (const name of ['Help me write one', 'Use an example', 'Get more voices', 'Make my reel'])
    await expect(button(page, name)).toBeVisible();
  await expect(page.locator('#count')).toHaveText('Example shown');
  await expect(page.getByRole('radio')).toHaveText(['Toy', 'Clay', 'Paper', 'Cartoon', 'Stickman', 'Pixel']);
  await expect(page.locator('#film')).toHaveText('AI videoMade by ImagineArt, with your account');
  await expect(page.locator('#voice option')).toHaveText([
    'No voice, music only',
    'Bella',
    'Fenrir',
    'Emma, British',
    'Use my own audio',
  ]);
  await expect(page.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/imagine-art/AnimationReelFarm',
  );
});

test('screen 3 uses the exact words', async ({ page }) => {
  await open(page);
  await make(page);
  await expect(page.locator('#say')).toHaveText('Your reel is ready.');
  for (const name of ['Save video', 'Copy a link to this reel', 'Change the words'])
    await expect(button(page, name)).toBeVisible();
  await expect(page.locator('#swap button')).toHaveText(['Toy', 'Clay', 'Paper', 'Cartoon', 'Stickman', 'Pixel']);
  await expect(page.getByLabel('Show "Made free with AnimationReelFarm" at the end')).toBeChecked();
  await expect(page.locator('.right h2')).toHaveText('Want to change a picture?');
  await expect(page.locator('.right > p')).toHaveText("Click a line to jump to it. Swap any picture you don't like.");
  await expect(button(page, 'Make your own')).toBeHidden();
});

test('the buttons under the reel line up, are easy to press and stay on one line', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // so that nothing is still on its way
  await open(page);
  await make(page);
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 860 });
    const save = await button(page, 'Save video').boundingBox();
    for (const name of ['Copy a link to this reel', 'Change the words']) {
      const box = await button(page, name).boundingBox();
      expect([box.x, box.width], `${name} at ${width}`).toEqual([save.x, save.width]);
      expect(box.height, `${name} at ${width}`).toBeGreaterThanOrEqual(44);
      expect(box.height, `${name} at ${width}`).toBeLessThan(60);
    }
    for (const look of await page.locator('#swap button').all())
      expect((await look.boundingBox()).height).toBeGreaterThanOrEqual(40);
  }
  const link = button(page, 'Copy a link to this reel');
  await expect(link.locator('svg')).toBeVisible();
  await link.click();
  await expect(button(page, 'Link copied').locator('svg')).toBeVisible();
});

test('new words can bring in the other 3D character while the previews move', async ({ page }) => {
  const broken = [];
  page.on('pageerror', (error) => broken.push(error.message));
  const heroes = new Set();
  page.on('response', (r) => /hero-/.test(r.url()) && heroes.add(r.url().match(/hero-\w+/)[0]));
  await open(page);
  await page.mouse.move(200, 200);
  await expect.poll(() => heroes.size, { timeout: 20_000 }).toBe(2); // one for Toy and one for Clay
  await page.waitForTimeout(1500);
  for (const words of [
    'The moon pulls the sea.',
    'Bees dance to talk.',
    'A cat sleeps all day.',
    'Gold never rusts.',
  ]) {
    await page.getByLabel('Your script').fill(words);
    await page.waitForTimeout(600);
  }
  await expect.poll(() => heroes.size).toBeGreaterThan(2);
  await page.waitForTimeout(1000);
  expect(broken).toEqual([]);
});

test('an empty field makes the example, within 10 seconds', async ({ page }) => {
  await open(page, '', 'Paper');
  const began = Date.now();
  await make(page);
  expect(Date.now() - began).toBeLessThan(10_000);
  await expect(page.locator('#scenes li')).toHaveCount(8);
  await expect(page.locator('#scenes li').first()).toContainText('Why does coffee wake you up?');
});

test('the counter counts, and says so when a script is too long', async ({ page }) => {
  await open(page, 'Hello');
  await expect(page.locator('#count')).toHaveText('1 word, about 2 seconds');
  await page.getByLabel('Your script').fill('The dog ran all the way home because it was very hungry. '.repeat(50));
  await expect(page.locator('#count')).toHaveText('This is about 4 minutes. The reel will stop at 3 minutes.');
});

test('a swapped picture stays when another line changes', async ({ page }) => {
  await open(page, 'Coffee has a fake key. The dog ran home. The cat slept.');
  await make(page);
  const second = page.locator('#scenes li').nth(1);
  await second
    .getByRole('button', { name: /^Change the/ })
    .first()
    .click();
  await page.getByLabel('Search pictures').fill('rocket');
  await button(page, 'rocket').click();
  await expect(button(second, 'Change the rocket picture')).toBeVisible();
  await button(page, 'Change the words').click();
  await page.getByLabel('Your script').fill('Tea has a real key. The dog ran home. The cat slept.');
  await make(page);
  await expect(page.locator('#scenes li').first()).toContainText('Tea has a real key.');
  await expect(button(second, 'Change the rocket picture')).toBeVisible();
});

test('a copied link opens the same reel somewhere else', async ({ page, context, browser }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, 'Coffee has a fake key. <b>The dog</b> ran home.', 'Paper');
  await make(page);
  await page
    .locator('#scenes li')
    .nth(1)
    .getByRole('button', { name: /^Change the/ })
    .first()
    .click();
  await page.getByLabel('Search pictures').fill('rocket');
  await button(page, 'rocket').click();
  await expect(button(page, 'Change the rocket picture')).toBeVisible();
  await button(page, 'Copy a link to this reel').click();
  await expect(button(page, 'Link copied')).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toMatch(/#r=[\w-]+$/);

  const friend = await (await browser.newContext()).newPage();
  const outside = [];
  friend.on(
    'request',
    (r) => /^https?:/.test(r.url()) && !r.url().startsWith(new URL('/', link).href) && outside.push(r.url()),
  );
  await friend.goto(link);
  await expect(button(friend, 'Make your own')).toBeVisible();
  await expect(button(friend, 'Save video')).toBeVisible();
  await expect(button(friend, 'Make your own')).toBeFocused();
  await expect(button(friend, 'Save video')).toHaveClass(/soft/);
  for (const name of ['Change the words', 'Copy a link to this reel']) await expect(button(friend, name)).toBeHidden();
  await button(friend, 'Make your own').click();
  await expect(friend.getByLabel('Your script')).toHaveValue('Coffee has a fake key. <b>The dog</b> ran home.');
  await expect(friend.getByRole('radio', { name: 'Paper' })).toBeChecked();
  expect(friend.url()).not.toContain('#');
  await friend.locator('#voice').selectOption('');
  await make(friend);
  await expect(button(friend, 'Change the rocket picture')).toBeVisible();
  await expect(friend.locator('#scenes b')).toHaveCount(0);
  expect(outside).toEqual([]);
});

test('a damaged link opens the normal box', async ({ page }) => {
  for (const hash of ['#r=AAAA', '#r=', '#r=%3Cscript%3E']) {
    await page.goto('about:blank');
    await page.goto(`/editor.html${hash}`);
    await expect(button(page, 'Make my reel')).toBeVisible();
    await expect(page.locator('#count')).toHaveText('Example shown');
  }
});

test('the closing line shows at the end when it is on, and never otherwise', async ({ page }) => {
  // The test moves the clock of the reel by hand, so a slow computer gives the same answer.
  await page.addInitScript(() => {
    const real = performance.now.bind(performance);
    performance.now = () => window.heldAt ?? real();
  });
  await open(page, 'Coffee has a fake key. It jams the lock.', 'Pixel');
  await make(page);
  const strip = () =>
    page.evaluate(async () => {
      await new Promise((done) => setTimeout(done, 150));
      const { data } = document.querySelector('#reel').getContext('2d').getImageData(200, 1465, 680, 45);
      return data.reduce((sum, v, i) => (sum * 31 + v * (i % 7)) % 1_000_003, 7);
    });
  const tick = page.locator('#endline');
  const at = async (line, later) => {
    await page.evaluate(() => (window.heldAt = performance.now()));
    await page.locator('.line').nth(line).click();
    await page.evaluate((ms) => (window.heldAt += ms), later);
    await button(page, 'Pause the reel').click();
    const on = await strip();
    await tick.uncheck();
    const off = await strip();
    await tick.check();
    await button(page, 'Play the reel').click();
    return on !== off;
  };
  expect(await at(0, 600)).toBe(false);
  expect(await at(1, 1400)).toBe(true);
});

test('when the 3D look cannot load, there is still a reel and a reason', async ({ page }) => {
  await page.route(/hero-|places/, (route) => route.abort());
  await open(page, 'The dog ran home.', 'Toy');
  await make(page);
  await expect(page.locator('#say')).toHaveText('The 3D look did not load. Check your connection and pick it again.');
  await expect(page.locator('#swap').getByRole('button', { name: 'Paper' })).toHaveAttribute('aria-pressed', 'true');
  await page.unroute(/hero-|places/);
  await page.locator('#swap').getByRole('button', { name: 'Toy' }).click();
  await expect(page.locator('#swap').getByRole('button', { name: 'Toy' })).toHaveAttribute('aria-pressed', 'true');
});

test('leaving while a video is being saved stops the save and gives a clean box', async ({ page }) => {
  await open(page);
  await make(page);
  await button(page, 'Save video').click();
  await expect(page.getByRole('button', { name: /^Saving/ })).toBeVisible();
  await button(page, 'Change the words').click();
  await expect(button(page, 'Make my reel')).toBeVisible();
  await make(page);
  const download = page.waitForEvent('download');
  await button(page, 'Save video').click();
  await download;
  await expect(page.locator('#say')).toHaveText('Saved to your downloads.');
});

test('layout: no sideways scrolling at any width', async ({ page }) => {
  for (const width of [360, 390, 768, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    const over = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(await over(), `the box at ${width}`).toBeLessThanOrEqual(0);
    await make(page);
    expect(await over(), `the reel at ${width}`).toBeLessThanOrEqual(0);
  }
});

test('Get more voices explains Voicebox and copies the command', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page);
  await button(page, 'Get more voices').click();
  await expect(page.getByRole('dialog', { name: 'Get more voices' })).toBeVisible();
  await button(page, 'Copy the command').click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('node local/server.mjs');
  await page.keyboard.press('Escape');
  await expect(button(page, 'Get more voices')).toBeFocused();
});

test('undo goes back one real change when a picture is chosen twice before it has loaded', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'The dog runs. A cat sleeps.');
  await make(page);
  const first = page.locator('#scenes li').first();
  await button(first, 'Change the dog picture').click();
  await page.getByLabel('Search pictures').fill('rocket');
  await button(page, 'rocket').evaluate((hit) => (hit.click(), hit.click()));
  const undo = button(first, 'Undo picture change in scene 1');
  await undo.click();
  await expect(button(first, 'Change the dog picture')).toBeVisible();
  await expect(undo).toHaveCount(0);
});

test('undo and redo change only the selected scene, including an added picture', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'The dog runs. A cat sleeps.');
  await make(page);
  const first = page.locator('#scenes li').first();
  const second = page.locator('#scenes li').last();
  const picture = (scope, name) => button(scope, 'Change the ' + name + ' picture');
  const undo = button(first, 'Undo picture change in scene 1');
  const redo = button(first, 'Redo picture change in scene 1');
  const choose = async (target, name) => {
    await target.click();
    await page.getByLabel('Search pictures').fill(name);
    await button(page, name).click();
  };
  await choose(picture(first, 'dog'), 'rocket');
  await choose(button(first, 'Add a picture'), 'heart');
  await choose(picture(second, 'cat'), 'clock');
  await undo.click();
  await expect(button(first, 'Add a picture')).toBeFocused();
  await expect(picture(first, 'rocket')).toBeVisible();
  await undo.click();
  await expect(picture(first, 'dog')).toBeFocused();
  await expect(undo).toHaveCount(0);
  await redo.click();
  await expect(picture(first, 'rocket')).toBeVisible();
  await redo.click();
  await expect(picture(first, 'heart')).toBeVisible();
  await undo.click();
  await choose(button(first, 'Add a picture'), 'clock');
  await expect(redo).toHaveCount(0);
  await expect(picture(second, 'clock')).toBeVisible();
});
