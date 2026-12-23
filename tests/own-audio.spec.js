// "Use my own audio": the menu, the dialog, the messages, and captions that follow the file.
// The files in tests/audio are made-up speech: three sentences at 0.5, 2.6 and 4.3 seconds, and the last one ends at 6.2.
import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { board, choose } from './directory.js';

const FILE = (kind) => `tests/audio/spoken.${kind}`;
const SCRIPT = 'The cat sleeps all day long. The dog runs home. A small bird sings a very long song.';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const note = (page) => page.locator('#voicenote');
const menu = (page) => page.locator('#voice');

async function open(page, script = SCRIPT) {
  await page.goto(board());
  await page.waitForFunction(() => window.ready);
  await expect(menu(page).locator('option')).toHaveCount(5);
  await menu(page).selectOption('');
  await page.getByLabel('Your script').fill(script);
  await choose(page, 'Stickman');
}
// Chooses it the way a person does, with a click in the open list.
async function pick(page, files) {
  const asked = page.waitForEvent('filechooser');
  await menu(page).click();
  await menu(page).locator('option', { hasText: 'Use my own audio' }).click();
  const chooser = await asked;
  if (files) await chooser.setFiles(files);
}
async function make(page) {
  await button(page, 'Create video').click();
  await expect(button(page, 'Save video')).toBeVisible();
}
// A silent WAV, for files that are too long or too big to keep in the repo.
function silence(seconds, rate = 8000) {
  const wav = Buffer.alloc(44 + seconds * rate, 128);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + seconds * rate, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(seconds * rate, 40);
  return { name: 'long.wav', mimeType: 'audio/wav', buffer: wav };
}

for (const kind of ['mp3', 'wav', 'm4a'])
  test(`a ${kind} file becomes the voice, and the lines follow it`, async ({ page }) => {
    // The test moves the clock of the reel by hand, so a slow computer gives the same answer.
    await page.addInitScript(() => {
      const real = performance.now.bind(performance);
      performance.now = () => window.heldAt ?? real();
    });
    await open(page);
    await pick(page, FILE(kind));
    await expect(note(page)).toHaveText(`Your reel uses spoken.${kind}.`);
    await expect(menu(page)).toHaveValue('own');
    await expect(page.locator('#count')).toHaveText('18 words, about 6 seconds');
    await make(page);
    await expect(page.locator('#say')).toHaveText('Your reel is ready.');
    const lineAt = async (seconds) => {
      await page.evaluate(() => (window.heldAt = performance.now()));
      await page.locator('.line').first().click();
      await page.evaluate((ms) => (window.heldAt += ms), seconds * 1000);
      await page.waitForTimeout(150);
      return page.evaluate(() => [...document.querySelectorAll('#scenes li')].findIndex((li) => li.matches('.on')));
    };
    const start = 0.5 - 0.15 - 0.03; // the silence at the start is gone, apart from a little room
    for (const [at, line] of [
      [1.5, 0],
      [2.2, 0],
      [2.55, 1],
      [3.8, 1],
      [4.25, 2],
      [6.1, 2],
    ])
      expect(await lineAt(at - start), `at ${at} seconds of the file`).toBe(line);
  });

test('jumping to a line while the sound is mixing keeps that line when the music starts', async ({ page }) => {
  await page.addInitScript(() => {
    const render = OfflineAudioContext.prototype.startRendering;
    const held = new Promise((done) => (window.finishMix = done));
    OfflineAudioContext.prototype.startRendering = async function () {
      await held;
      return render.call(this);
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.context instanceof AudioContext) window.started = true;
      return start.apply(this, args);
    };
    performance.now = () => 1000; // hold the playhead at the selected line
  });
  await open(page);
  await pick(page, FILE('wav'));
  await expect(menu(page)).toHaveValue('own');
  await make(page);
  const last = page.locator('#scenes li').last();
  await last.locator('.line').click();
  await expect(last).toHaveClass('on');
  await page.evaluate(() => window.finishMix());
  await page.waitForFunction(() => window.started);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await expect(last).toHaveClass('on', { timeout: 1000 });
});

test('closing the file chooser keeps the choice from before, and choosing again replaces the file', async ({
  page,
}) => {
  await open(page);
  await menu(page).selectOption('builtin/am_fenrir');
  await pick(page);
  await expect(menu(page)).toHaveValue('builtin/am_fenrir');
  await expect(note(page)).toContainText('Free. Downloads');
  await expect(button(page, 'Choose another file')).toBeHidden();
  await pick(page, FILE('mp3'));
  await expect(note(page)).toHaveText('Your reel uses spoken.mp3.');
  for (const file of ['m4a', 'm4a', 'wav']) {
    const asked = page.waitForEvent('filechooser');
    await button(page, 'Choose another file').click();
    await (await asked).setFiles(FILE(file));
    await expect(note(page)).toHaveText(`Your reel uses spoken.${file}.`);
  }
  await menu(page).selectOption('');
  await expect(note(page)).toBeEmpty();
  await expect(button(page, 'Choose another file')).toBeHidden();
  await expect(page.locator('#count')).toHaveText('18 words, about 8 seconds');
});

test('a file can be chosen or dropped in the "Get more voices" dialog', async ({ page }) => {
  await open(page);
  await button(page, 'Get more voices').click();
  const dialog = page.getByRole('dialog', { name: 'Get more voices' });
  await expect(dialog).toContainText('Rather not? Make the audio in Voicebox and drop the file here.');
  const asked = page.waitForEvent('filechooser');
  await dialog.getByRole('button', { name: 'Choose a file' }).click();
  await (await asked).setFiles(FILE('mp3'));
  await expect(dialog).toBeHidden();
  await expect(note(page)).toHaveText('Your reel uses spoken.mp3.');
  await button(page, 'Get more voices').click();
  await dialog.evaluate(
    (el, bytes) => {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File([Uint8Array.from(bytes)], 'dropped.mp3', { type: 'audio/mpeg' }));
      for (const kind of ['dragover', 'drop'])
        el.dispatchEvent(new DragEvent(kind, { dataTransfer, bubbles: true, cancelable: true }));
    },
    [...fs.readFileSync(FILE('mp3'))],
  );
  await expect(dialog).toBeHidden();
  await expect(note(page)).toHaveText('Your reel uses dropped.mp3.');
});

test('a file that cannot be used says why, and the choice from before stays', async ({ page }) => {
  await open(page);
  const big = { name: 'big.wav', mimeType: 'audio/wav', buffer: Buffer.alloc(10) };
  for (const [file, words] of [
    [
      { name: 'notes.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('this is no sound at all') },
      'That file could not be opened. Try an MP3, WAV or M4A.',
    ],
    [
      { name: 'empty.mp3', mimeType: 'audio/mpeg', buffer: Buffer.alloc(0) },
      'That file could not be opened. Try an MP3, WAV or M4A.',
    ],
    [silence(182), 'That audio is longer than 3 minutes. Please use a shorter one.'],
    [silence(180.25), 'That audio is longer than 3 minutes. Please use a shorter one.'],
    [silence(1000), 'That audio is longer than 3 minutes. Please use a shorter one.'],
    [big, 'That file is bigger than 50 MB. Please use a smaller one, like an MP3.'],
  ]) {
    // The size is asked before anything is read, so a pretend size is enough.
    await page.evaluate((pretend) => {
      const { get } = (window.realSize ??= Object.getOwnPropertyDescriptor(Blob.prototype, 'size'));
      Object.defineProperty(Blob.prototype, 'size', {
        configurable: true,
        get() {
          return pretend ? 51 * 1024 * 1024 : get.call(this);
        },
      });
    }, file === big);
    await pick(page, file);
    await expect(note(page)).toHaveText(words);
    await expect(menu(page)).toHaveValue('');
  }
  await make(page); // the choice from before still makes a reel
});

test('what is wrong with a file stays on the page while the person writes on', async ({ page }) => {
  await open(page);
  await pick(page, { name: 'notes.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('this is no sound at all') });
  const words = 'That file could not be opened. Try an MP3, WAV or M4A.';
  await expect(note(page)).toHaveText(words);
  await page.getByLabel('Your script').fill('The dog runs home.');
  await expect(page.locator('#count')).toHaveText(/^4 words/); // the box has taken the new words
  await expect(note(page)).toHaveText(words);
  await pick(page, FILE('mp3'));
  await expect(note(page)).toHaveText('Your reel uses spoken.mp3.');
});

test('own audio may be in any language, and longer or shorter than the script', async ({ page }) => {
  await open(page, 'چائے کیوں اچھی ہے؟ یہ بہت پرانی ہے۔');
  await pick(page, FILE('mp3'));
  await expect(note(page)).toHaveText('Your reel uses spoken.mp3.');
  await page.getByLabel('Your script').fill('Hi.');
  await expect(page.locator('#count')).toHaveText('1 word, about 6 seconds');
  await page.getByLabel('Your script').fill('The dog ran all the way home because it was hungry. '.repeat(12));
  await expect(page.locator('#count')).toHaveText(/^132 words, about [4-6]\d seconds$/);
  await make(page);
  await expect(page.locator('#scenes li')).toHaveCount(12);
});

test('the audio stays on the device and out of the link', async ({ page, context, baseURL }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const outside = [];
  page.on('request', (r) => /^https?:/.test(r.url()) && !r.url().startsWith(baseURL) && outside.push(r.url()));
  await open(page);
  await pick(page, FILE('mp3'));
  await expect(menu(page)).toHaveValue('own');
  await make(page);
  await button(page, 'Copy a link to this reel').click();
  await expect(button(page, 'Link copied')).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link.length).toBeLessThan(400);
  expect(outside).toEqual([]);
});

test('pressing Make while the file is still being opened waits for it', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const real = OfflineAudioContext.prototype.decodeAudioData;
    const held = new Promise((done) => (window.letItOpen = done));
    OfflineAudioContext.prototype.decodeAudioData = async function (bytes) {
      await held;
      return real.call(this, bytes);
    };
  });
  await pick(page, FILE('mp3'));
  await expect(note(page)).toHaveText('Opening your file');
  await button(page, 'Create video').click();
  await page.waitForTimeout(300);
  await expect(button(page, 'Create video')).toBeVisible();
  await page.evaluate(() => window.letItOpen());
  await expect(page.locator('#scenes li')).toHaveCount(3);
});
