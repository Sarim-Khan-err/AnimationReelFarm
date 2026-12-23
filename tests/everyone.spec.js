// The page for everyone: every browser, the keyboard, screen readers, less movement and slow devices.
import { expect, test } from '@playwright/test';
import { toLink } from '../src/modules/share/index.js';

const SHORT = 'Coffee has a fake key. It jams the lock.';
const NO_SAVE = 'This browser cannot save video. Open this page in Chrome, Edge or Safari 26.';
const button = (page, name) => page.getByRole('button', { name, exact: true });
async function open(page, { script = SHORT, look = 'Stickman', address = '/editor.html' } = {}) {
  await page.goto(address);
  await page.waitForFunction(() => window.ready);
  await page.locator('#voice').selectOption('');
  if (script) await page.getByLabel('Your script').fill(script);
  if (look) await page.getByRole('radio', { name: look }).click();
}
async function make(page) {
  await button(page, 'Make my reel').click();
  await expect(button(page, 'Save video')).toBeVisible();
}
// Encoding in software can outlast the default 30s assertion timeout, especially beside other tests or on a shared runner.
const saveEnds = (page) => expect(page.locator('#save')).toHaveAttribute('aria-disabled', 'false', { timeout: 75_000 });
const picture = (page, selector = '#reel') =>
  page.locator(selector).evaluate((canvas) => {
    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    return data.reduce((sum, v, i) => (i % 97 ? sum : (sum * 31 + v) % 1_000_003), 7);
  });

// ---------- every browser. Firefox and WebKit run these three ----------
test('every browser: the box opens with its looks and voices, and nothing breaks', async ({ page }) => {
  const broken = [];
  page.on('pageerror', (e) => broken.push(e.message));
  page.on('console', (m) => m.type() === 'error' && broken.push(m.text()));
  await open(page);
  await expect(page.locator('#voice option')).toHaveText([
    'No voice, music only',
    'Bella',
    'Fenrir',
    'Emma, British',
    'Use my own audio',
  ]);
  await expect(page.getByRole('radio', { name: 'Paper' })).toBeVisible();
  const before = await picture(page, '.look:nth-child(4) canvas');
  await expect.poll(() => picture(page, '.look:nth-child(4) canvas')).not.toBe(before);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(broken).toEqual([]);
});

test('every browser: a reel plays, and is saved or the page says why not', async ({ page }) => {
  await open(page);
  await make(page);
  const before = await picture(page);
  await expect.poll(() => picture(page)).not.toBe(before);
  const download = page.waitForEvent('download').catch(() => null);
  await button(page, 'Save video').click();
  await saveEnds(page);
  await expect(page.locator('#say')).toHaveText(
    new RegExp(`^(Saved to your downloads\\..*|Saved .* WebM.*|${NO_SAVE})$`),
  );
  if ((await page.locator('#say').textContent()) === NO_SAVE) return;
  expect((await download).suggestedFilename()).toMatch(/^animationreelfarm-coffee-has-a-fake\.(mp4|webm)$/);
});

test('every browser: a shared link plays the same reel', async ({ page }) => {
  // The editor's Paper preview takes a long time to decode in WebKit. Cartoon playback needs none of it.
  await page.addInitScript(() => {
    window.previewDecodes = 0;
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = function (...args) {
      if (this.src.startsWith('blob:')) window.previewDecodes++;
      return decode.apply(this, args);
    };
  });
  const link = await toLink({ script: SHORT, look: 'cartoon', swaps: [] });
  await page.goto(`/editor.html${link}`);
  await expect(button(page, 'Make your own')).toBeVisible();
  expect(await page.evaluate(() => window.previewDecodes)).toBe(0);
  const before = await picture(page);
  await expect.poll(() => picture(page)).not.toBe(before);
  await button(page, 'Make your own').click();
  await expect.poll(() => page.evaluate(() => window.previewDecodes)).toBeGreaterThan(0);
  await expect(page.getByLabel('Your script')).toHaveValue(SHORT);
  await expect(page.getByRole('radio', { name: 'Cartoon' })).toBeChecked();
});

// ---------- the keyboard ----------
// Counts the pictures of the screen in which no control has the focus, once something has had it.
const watchFocus = (page) =>
  page.addInitScript(() => {
    window.lost = [];
    let had = false;
    const look = () => {
      const { activeElement: now, body } = document;
      if (now && now !== body) had = true;
      else if (had && lost.at(-1) !== body.dataset.state) lost.push(body.dataset.state);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });

test('the whole flow works with the keyboard alone, and the focus is never lost', async ({ page }) => {
  await watchFocus(page);
  await page.goto('/editor.html');
  await page.waitForFunction(() => window.ready);
  const press = (...keys) =>
    keys.reduce((before, key) => before.then(() => page.keyboard.press(key)), Promise.resolve());
  const tabTo = async (target) => {
    for (let i = 0; i < 40; i++) {
      if (await target.evaluate((el) => el === document.activeElement)) return;
      await press('Tab');
    }
    throw new Error(`the Tab key never reached ${target}`);
  };
  await tabTo(page.getByLabel('Your script'));
  await page.keyboard.type('The dog ran home. The cat slept.');
  for (const name of ['Help me write one', 'Get more voices']) {
    await tabTo(button(page, name));
    await press('Enter');
    await expect(page.getByRole('dialog', { name })).toBeVisible();
    await press('Escape');
    await expect(button(page, name)).toBeFocused();
  }
  await page.getByLabel('Your script').focus();
  // A slow computer may already have moved from Toy to Paper, so start from whichever look is chosen.
  await tabTo(page.getByRole('radio', { checked: true }));
  for (let i = 0; i < 6 && !(await page.getByRole('radio', { name: 'Stickman' }).isChecked()); i++)
    await press('ArrowLeft');
  await expect(page.getByRole('radio', { name: 'Stickman' })).toBeFocused();
  await expect(page.getByRole('radio', { name: 'Stickman' })).toBeChecked();
  await press('Tab');
  await expect(page.locator('#film')).toBeFocused(); // one stop for all six looks
  await tabTo(page.locator('#voice'));
  await page.locator('#voice').selectOption('');
  await tabTo(button(page, 'Make my reel'));
  await press('Enter');
  await expect(page.locator('#say')).toBeFocused(); // while the box is closed
  await expect(button(page, 'Save video')).toBeFocused();

  const change = page
    .locator('#scenes li')
    .nth(1)
    .getByRole('button', { name: /^Change the/ });
  await tabTo(change.first());
  await press('Enter');
  await expect(page.getByLabel('Search pictures')).toBeFocused();
  await press('Escape');
  await expect(change.first()).toBeFocused();
  await expect(page.getByLabel('Search pictures')).toHaveCount(0);
  await press('Enter');
  await page.keyboard.type('rocket');
  await tabTo(button(page, 'rocket'));
  await press('Enter');
  await expect(button(page, 'Change the rocket picture')).toBeFocused();

  await button(page, 'Save video').focus();
  await press('Enter');
  await expect(page.locator('#save')).toHaveText(/^Saving, [1-9]/);
  await expect(page.locator('#save')).toBeFocused();
  await press('Enter'); // a second press while it is busy does nothing
  await saveEnds(page);
  await expect(page.locator('#say')).toHaveText('Saved to your downloads.');
  await expect(button(page, 'Save video')).toBeFocused();
  await tabTo(button(page, 'Change the words'));
  await press('Enter');
  await expect(page.getByLabel('Your script')).toBeFocused();
  expect(await page.evaluate(() => window.lost)).toEqual([]);
});

test('someone who moves on while a video is saved is not pulled back to the button', async ({ page }) => {
  await open(page);
  await make(page);
  await button(page, 'Save video').click();
  await button(page, 'Change the words').focus();
  await saveEnds(page);
  await expect(page.locator('#say')).toHaveText('Saved to your downloads.');
  await expect(button(page, 'Change the words')).toBeFocused();
});

// ---------- screen readers ----------
const NEEDS_NAME =
  /- (button|link|textbox|searchbox|combobox|radio|radiogroup|checkbox|switch|dialog|region|group)\b(?! ")/;
async function checkOutline(page, where) {
  expect(await page.locator('body').ariaSnapshot(), `every control has a name: ${where}`).not.toMatch(NEEDS_NAME);
  for (const role of ['banner', 'main', 'contentinfo']) await expect(page.getByRole(role), where).toHaveCount(1);
  const levels = await page
    .getByRole('heading')
    .evaluateAll((all) => all.filter((h) => h.checkVisibility()).map((h) => Number(h.ariaLevel || h.tagName[1])));
  expect(levels[0], `the first heading: ${where}`).toBe(1);
  levels.forEach((level, i) => expect(level - (levels[i - 1] ?? 0), `no level is skipped: ${where}`).toBeLessThan(2));
}

test('every control has a name, and headings and landmarks are in order on each screen', async ({ page }) => {
  await open(page);
  await checkOutline(page, 'the box');
  await page.route('https://api.imagine.art/**', (route) => route.abort());
  for (const [name, title] of [
    ['Help me write one', 'Help me write one'],
    ['Get more voices', 'Get more voices'],
    ['AI video Made by ImagineArt, with your account', 'AI video with ImagineArt'],
  ]) {
    await button(page, name).click();
    const dialog = page.getByRole('dialog', { name: title });
    expect(await dialog.ariaSnapshot(), title).not.toMatch(NEEDS_NAME);
    await page.keyboard.press('Escape');
  }
  await make(page);
  await page.locator('.pic').first().click();
  await checkOutline(page, 'the reel');
  await page.goto('about:blank');
  await page.goto(`/editor.html${await toLink({ script: SHORT, look: 'cartoon', swaps: [] })}`);
  await expect(button(page, 'Make your own')).toBeVisible();
  await checkOutline(page, 'a shared reel');
  // Its words are there as text too, because the list beside the reel is not shown.
  expect(await page.getByRole('main').ariaSnapshot()).toContain(SHORT);
});

test('progress is told politely and only at each quarter', async ({ page }) => {
  await page.addInitScript(() => {
    window.told = [];
    addEventListener('DOMContentLoaded', () =>
      new MutationObserver(() => told.push(document.querySelector('#heard').textContent)).observe(
        document.querySelector('#heard'),
        { childList: true, characterData: true, subtree: true },
      ),
    );
  });
  await open(page);
  await make(page);
  await button(page, 'Save video').click();
  await saveEnds(page);
  await expect(page.locator('#say')).toHaveText('Saved to your downloads.');
  expect(await page.evaluate(() => window.told)).toEqual([
    'Reading your script',
    'Choosing the pictures',
    'Drawing your reel',
    'Your reel is ready.',
    'Saving, 0%',
    'Saving, 25%',
    'Saving, 50%',
    'Saving, 75%',
    'Saved to your downloads.',
  ]);
  await expect(page.locator('#heard')).toHaveAttribute('role', 'status'); // waits for its turn, never interrupts
});

// ---------- less movement ----------
test('with less movement asked for, nothing moves by itself', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, { look: 'Paper' });
  await page.waitForTimeout(1500);
  const all = async () => {
    const seen = [];
    for (const i of [3, 4, 5, 6]) seen.push(await picture(page, `.look:nth-child(${i}) canvas`));
    return seen;
  };
  const before = await all();
  expect(new Set(before).size).toBe(4);
  await page.waitForTimeout(1200);
  expect(await all()).toEqual(before);

  await page.evaluate(() => {
    window.moved = [];
    const look = () => {
      for (const a of document.getAnimations()) moved.push(a.animationName ?? a.transitionProperty);
      if (document.body.dataset.state === 'making')
        for (const flap of document.querySelectorAll('.flap'))
          if (getComputedStyle(flap).transform !== 'none') moved.push(flap.className);
      requestAnimationFrame(look);
    };
    look();
  });
  await make(page);
  expect(await page.evaluate(() => [...new Set(window.moved)])).toEqual([]);

  await page.goto('about:blank');
  await page.goto(`/editor.html${await toLink({ script: SHORT, look: 'cartoon', swaps: [] })}`);
  await button(page, 'Play the reel').waitFor(); // a link does not start by itself then
  await page.waitForTimeout(600);
  const held = await picture(page);
  await page.waitForTimeout(600);
  expect(await picture(page)).toBe(held);
  await button(page, 'Play the reel').click();
  await expect.poll(() => picture(page)).not.toBe(held);
});

// ---------- slow devices ----------
// Simulate a 60 Hz display and charge each 3D picture its specified time. A busy test machine
// must not make the simulated fast device slow, especially when other tests are encoding video.
const slow3d = (page, cost) =>
  page.addInitScript(({ large, small }) => {
    window.widths = new Set();
    const schedule = window.requestAnimationFrame.bind(window);
    let frameTime = performance.now();
    let last;
    window.requestAnimationFrame = (draw) =>
      schedule((now) => {
        if (now !== last) {
          last = now;
          frameTime += 1000 / 60;
        }
        draw(frameTime);
      });
    const real = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (source, ...rest) {
      if (source instanceof HTMLCanvasElement && !source.getContext('2d')) {
        widths.add(this.canvas.width);
        frameTime += this.canvas.width > 600 ? large : small;
      }
      return real.call(this, source, ...rest);
    };
  }, cost);
const widths = (page) => page.evaluate(() => [...window.widths]);

test('when 3D is slow, the previews get smaller first and Toy stays', async ({ page }) => {
  await slow3d(page, { large: 120, small: 0 });
  await open(page, { look: null });
  await page.mouse.move(200, 200);
  await expect.poll(() => widths(page), { timeout: 40_000 }).toContain(540);
  await page.waitForTimeout(2500);
  expect(await widths(page)).toEqual([1080, 540]);
  await expect(page.getByRole('radio', { name: 'Toy' })).toBeChecked();
});

test('when 3D stays slow, the box starts with Paper and stops drawing 3D', async ({ page }) => {
  await slow3d(page, { large: 100, small: 100 });
  await open(page, { look: null });
  await page.mouse.move(200, 200);
  await expect(page.getByRole('radio', { name: 'Paper' })).toBeChecked({ timeout: 40_000 });
  await page.evaluate(() => window.widths.clear());
  await page.mouse.move(300, 300);
  await page.waitForTimeout(1500);
  expect(await widths(page)).toEqual([]);
  await expect(page.getByRole('radio')).toHaveCount(6); // they can still be chosen
});

test('a look that the person chose is never changed, also on a slow device', async ({ page }) => {
  await slow3d(page, { large: 100, small: 100 });
  await open(page, { look: 'Clay' });
  await expect.poll(() => widths(page), { timeout: 40_000 }).toContain(270);
  await page.waitForTimeout(4000);
  await expect(page.getByRole('radio', { name: 'Clay' })).toBeChecked();
});

test('without 3D support the box starts with Paper and leaves Toy and Clay out', async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      return kind.startsWith('webgl') ? null : real.call(this, kind, ...rest);
    };
  });
  await open(page, { look: null });
  await expect(page.getByRole('radio')).toHaveText(['Paper', 'Cartoon', 'Stickman', 'Pixel']);
  await expect(page.getByRole('radio', { name: 'Paper' })).toBeChecked();
  await make(page);
});

test('making another reel gives the sound of the last one back', async ({ page }) => {
  await page.addInitScript(() => {
    window.players = [];
    const Real = AudioContext;
    window.AudioContext = class extends Real {
      constructor(...all) {
        super(...all);
        players.push(this);
      }
    };
  });
  await open(page);
  for (let i = 0; i < 3; i++) {
    await make(page);
    await button(page, 'Change the words').click();
  }
  await expect
    .poll(() => page.evaluate(() => window.players.map((p) => p.state)))
    .toEqual(['closed', 'closed', 'closed']);
});

test('unusual scripts stay on screen as text, even at phone width', async ({ page }) => {
  test.slow();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  const cases = [
    '...',
    'Sun',
    '<img src=x onerror=alert(1)>',
    '🐈 💡',
    'آپ کا دن کیسا ہے؟',
    'ما لون السماء؟',
    'सूरज चमक रहा है।',
    '3.5 miles in 30 minutes.',
    'Sun. '.repeat(400),
    'a line without punctuation',
    'w'.repeat(600),
    'First line.\r\nSecond line.',
  ];
  for (const words of cases) {
    await page.getByLabel('Your script').fill(words);
    await make(page);
    const scenes = page.locator('#scenes');
    await expect(scenes.locator('.line').first()).toBeVisible();
    await expect(scenes.locator('img')).toHaveCount(0);
    expect(await scenes.evaluate((list) => list.scrollWidth - list.clientWidth)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors, words).toEqual([]);
    await button(page, 'Change the words').click();
  }
});
