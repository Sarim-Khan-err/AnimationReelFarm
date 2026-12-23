// "Help me write one", with pretend AI services. No test ever talks to a real one.
import { createHash } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { board, choose, copies } from './directory.js';

const KEY = 'sk-secret-key-123';
const MINE = 'My own words about tea. They must never get lost.';
const ANSWER = 'Here is your script:\n\n1. Why does **coffee** wake you up?\n2. The dog ran home. 🐶';
const CLEAN = 'Why does coffee wake you up?\nThe dog ran home.';
const BUSY = 'The free AI service is busy. Wait a minute, or copy the request into a chat instead.';
const REFUSED = 'That key did not work. Check it and try again.';
const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };

const dialog = (page) => page.locator('#writer');
const press = (page, name) => page.getByRole('button', { name, exact: true }).click();
const script = (page) => page.getByLabel('Your script');
const answer = (page) => page.getByLabel('Paste the answer here');
const white = (page) => dialog(page).locator('.mid:not(.quiet):visible');

async function open(page, path = board()) {
  await page.goto(path);
  await page.waitForFunction(() => window.ready);
  await page.locator('#voice').selectOption('');
  await script(page).fill(MINE);
  await press(page, 'Help me write one');
  await page.getByLabel('What is it about?').fill('coffee');
}
// Everything the page could leave a key in. What it wrote to the console is collected from the start.
function watch(page) {
  const logs = [];
  page.on('console', (m) => logs.push(m.text()));
  page.on('pageerror', (e) => logs.push(`${e.message} ${e.stack}`));
  return async () =>
    JSON.stringify([
      logs,
      await page.evaluate(() => [
        { ...localStorage },
        { ...sessionStorage },
        document.cookie,
        location.href,
        document.body.innerText,
        document.documentElement.outerHTML,
        [...document.querySelectorAll('input, textarea')].map((field) => field.value),
      ]),
    ]);
}

// A service that writes scripts. reply(n) decides about the n-th request: text, a status code or 'lost'.
async function pretendWriter(page, host, reply) {
  const sent = [];
  await page.route(`https://${host}/**/completions`, async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    sent.push({ key: request.headers().authorization, body: request.postDataJSON() });
    const what = await reply(sent.length, request.postDataJSON());
    if (what === 'lost') return route.abort();
    if (typeof what === 'number')
      return route.fulfill({ status: what, headers, json: { error: { message: `Your key ${KEY} is wrong` } } });
    return route.fulfill({ headers, json: { choices: [{ message: { content: what } }] } });
  });
  return sent;
}
const writes = (n) => (n === 1 ? ANSWER : 'no pictures');
async function useDeepSeek(page) {
  await page.getByText('Connect an AI account instead').click();
  await press(page, 'Use a DeepSeek key');
  await page.getByLabel('Your DeepSeek key').fill(KEY);
  await press(page, 'Use this key');
}

// OpenRouter's own page, where the person says yes or no, and the address that gives the key.
async function pretendOpenRouter(page, { reply = writes, exchange = 200, change = (back) => back } = {}) {
  const seen = { asked: [], codes: [] };
  await page.route('https://openrouter.ai/auth?**', (route) => {
    const asked = Object.fromEntries(new URL(route.request().url()).searchParams);
    seen.asked.push(asked);
    const back = change(`${asked.callback_url}?code=one-time-code&state=${asked.state}`, asked);
    const body = `<a href="${back}">Authorize</a> <a href="${asked.callback_url}?error=access_denied">Deny</a>`;
    return route.fulfill({ contentType: 'text/html', body });
  });
  await page.route('https://openrouter.ai/api/v1/auth/keys', (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    seen.codes.push(route.request().postDataJSON());
    if (exchange === 'lost') return route.abort();
    return route.fulfill({ status: exchange, headers, json: exchange === 200 ? { key: KEY } : { error: 'no' } });
  });
  seen.sent = await pretendWriter(page, 'openrouter.ai', reply);
  return seen;
}
async function goToOpenRouter(page) {
  await page.getByText('Connect an AI account instead').click();
  await press(page, 'Connect OpenRouter (free)');
  await expect(page.getByText('Authorize')).toBeVisible();
}

test('by hand: copy the request, paste the answer, and no outside address is called', async ({
  page,
  baseURL,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const outside = [];
  page.on('request', (r) => /^https?:/.test(r.url()) && !r.url().startsWith(baseURL) && outside.push(r.url()));
  await open(page);
  await expect(page.getByRole('button', { name: 'Write it for me' })).toBeHidden();
  await expect(page.locator('#account')).not.toHaveAttribute('open');
  await expect(white(page)).toHaveText(['Copy request']);
  await press(page, 'Copy request');
  await expect(page.locator('#copy')).toHaveText('Copied. Now paste it into a chat');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'Write a script for a 30 second vertical video about: coffee.\nRules: 8 short sentences. The first one is a question or a surprising fact. Everyday words. One clear thing to picture in every sentence. No emojis, no headings, no camera directions. Reply with the script only.',
  );
  await answer(page).fill(ANSWER);
  await expect(white(page)).toHaveText(['Use this script']);
  await press(page, 'Use this script');
  await expect(dialog(page)).toBeHidden();
  await expect(script(page)).toHaveValue(CLEAN);
  expect(outside).toEqual([]);
});

test('an empty answer never wipes the words in the box, and HTML in an answer stays text', async ({ page }) => {
  await open(page);
  for (const nothing of ['', '# Only a title']) {
    await answer(page).fill(nothing);
    await press(page, 'Use this script');
    await expect(answer(page)).toBeFocused();
    await expect(script(page)).toHaveValue(MINE);
  }
  await answer(page).fill('<img src=x onerror=alert(1)> Buy now.');
  await press(page, 'Use this script');
  await expect(script(page)).toHaveValue('<img src=x onerror=alert(1)> Buy now.');
  await expect(page.locator('img[src=x]')).toHaveCount(0);
});

test('the AI in the browser writes with one click', async ({ page }) => {
  await page.addInitScript((text) => {
    window.LanguageModel = {
      availability: async () => 'available',
      create: async () => ({ prompt: async (asked) => (window.asked = asked) && text, destroy() {} }),
    };
  }, ANSWER);
  await open(page);
  await expect(page.locator('#whowrites')).toHaveText(
    'This uses the AI built into your browser. It is free and private.',
  );
  await expect(page.getByRole('button', { name: 'Copy request' })).toBeHidden();
  await expect(white(page)).toHaveText(['Write it for me']);
  await press(page, 'Write it for me');
  await expect(answer(page)).toHaveValue(CLEAN);
  expect(await page.evaluate(() => window.asked)).toContain('about: coffee.');
  await expect(page.getByRole('button', { name: 'Use this script' })).toBeFocused();
  await expect(script(page)).toHaveValue(MINE); // until the person says so
  await page.keyboard.press('Enter');
  await expect(script(page)).toHaveValue(CLEAN);
});

test('the browser first downloads its AI, and when it fails the way by hand is there', async ({ page }) => {
  await page.addInitScript(() => {
    window.LanguageModel = {
      availability: async () => 'downloadable',
      create: ({ monitor }) =>
        new Promise((_, no) => {
          const news = new EventTarget();
          monitor(news);
          news.dispatchEvent(new ProgressEvent('downloadprogress', { loaded: 0.4, total: 1 }));
          window.breakIt = () => no(new DOMException('no space', 'NetworkError'));
        }),
    };
  });
  await open(page);
  await expect(page.locator('#whowrites')).toContainText('Your browser will download its AI first. This happens once.');
  await press(page, 'Write it for me');
  await expect(page.locator('#writersay')).toHaveText("Getting the browser's AI ready, 40%");
  await page.evaluate(() => window.breakIt());
  await expect(page.locator('#writersay')).toHaveText(BUSY);
  await expect(white(page)).toHaveText(['Copy request']);
  await expect(page.getByRole('button', { name: 'Write it for me' })).toBeEnabled();
});

test('without a usable AI in the browser the dialog never mentions one', async ({ page }) => {
  await page.addInitScript(() => (window.LanguageModel = { availability: async () => 'unavailable' }));
  await open(page);
  await expect(dialog(page)).not.toContainText('built into your browser');
  await expect(white(page)).toHaveText(['Copy request']);
});

test('a DeepSeek key writes a script and is found nowhere', async ({ page }) => {
  const kept = watch(page);
  const sent = await pretendWriter(page, 'api.deepseek.com', writes);
  await open(page);
  await page.getByText('Connect an AI account instead').click();
  await expect(page.locator('#accountnote')).toHaveText(
    'Your topic goes straight from your browser to the service you choose. We never see it or your key.',
  );
  await press(page, 'Use a DeepSeek key');
  await expect(white(page)).toHaveText(['Use this key']);
  await press(page, 'Use this key');
  await expect(page.getByLabel('Your DeepSeek key')).toBeFocused(); // it is still empty
  await page.keyboard.type(KEY);
  await page.keyboard.press('Enter');
  await expect(white(page)).toHaveText(['Write it for me']);
  expect(sent).toEqual([]); // nothing is sent before the person asks for a script
  await press(page, 'Write it for me');
  await expect(answer(page)).toHaveValue(CLEAN);
  expect(sent[0].key).toBe(`Bearer ${KEY}`);
  expect(sent[0].body.model).toBe('deepseek-flash');
  await press(page, 'Use this script');
  await expect(script(page)).toHaveValue(CLEAN);
  expect(await kept()).not.toContain(KEY);
});

for (const [what, reply, words] of [
  ['refused', () => 401, REFUSED],
  ['forbidden', () => 403, REFUSED],
  ['out of money', () => 402, REFUSED],
  ['too busy', () => 429, BUSY],
  ['broken', () => 503, BUSY],
  ['offline', () => 'lost', BUSY],
  ['silent', () => '', BUSY],
])
  test(`when a service is ${what}, the page says so and the way by hand works`, async ({ page }) => {
    const kept = watch(page);
    await pretendWriter(page, 'api.deepseek.com', reply);
    await open(page);
    await useDeepSeek(page);
    await press(page, 'Write it for me');
    await expect(dialog(page).locator('.said:not(:empty):visible')).toHaveText([words]);
    if (words === REFUSED) await expect(page.getByLabel('Your DeepSeek key')).toBeFocused();
    expect(await kept()).not.toContain(KEY);
    await expect(page.getByRole('button', { name: 'Copy request' })).toBeVisible();
    await answer(page).fill(ANSWER);
    await press(page, 'Use this script');
    await expect(script(page)).toHaveValue(CLEAN);
  });

test('no answer in 60 seconds, and closing the dialog stops the writing', async ({ page }) => {
  await page.clock.install();
  let finish;
  const sent = await pretendWriter(page, 'api.deepseek.com', () => new Promise((done) => (finish = done)));
  await open(page);
  await useDeepSeek(page);
  await press(page, 'Write it for me');
  await expect(page.locator('#writersay')).toHaveText('Writing your script');
  await expect(page.getByRole('button', { name: 'Write it for me' })).toBeDisabled();
  await expect.poll(() => sent.length).toBe(1);
  await page.clock.fastForward(61_000); // skip the preview frames while the request times out
  await expect(page.locator('#writersay')).toHaveText(BUSY);
  finish('lost');

  await press(page, 'Write it for me');
  await expect(page.locator('#writersay')).toHaveText('Writing your script');
  await expect.poll(() => sent.length).toBe(2);
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  finish(ANSWER);
  await press(page, 'Help me write one');
  await expect(page.locator('#writersay')).toHaveText('');
  await expect(answer(page)).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Write it for me' })).toBeEnabled();
  await expect(script(page)).toHaveValue(MINE);
});

// What the browser still keeps, apart from the draft of the words and what the side shows, which are there on purpose.
const leftovers = (page) =>
  page.evaluate(() =>
    [...Object.keys(sessionStorage), ...Object.keys(localStorage)].filter(
      (name) => !['pedia.draft', 'cfp-frame'].includes(name),
    ),
  );

for (const folder of ['/editor.html', '/AnimationReelFarm/editor.html'])
  test(`OpenRouter connects and the box is as it was, at ${folder}`, async ({ page, baseURL }) => {
    if (folder !== '/editor.html')
      await page.route('**/AnimationReelFarm/**', (route) =>
        route.continue({ url: route.request().url().replace('/AnimationReelFarm/', '/') }),
      );
    const kept = watch(page);
    const seen = await pretendOpenRouter(page);
    await open(page, folder);
    await page.keyboard.press('Escape');
    await choose(page, 'Stickman');
    await page.locator('#voice').selectOption({ label: 'Emma, British' });
    await page.locator('#music').selectOption('none');
    await press(page, 'Help me write one');
    await goToOpenRouter(page);
    expect(seen.asked[0].callback_url).toBe(baseURL + folder);
    expect(seen.asked[0].code_challenge_method).toBe('S256');
    await page.getByText('Authorize').click();

    await expect(white(page)).toHaveText(['Write it for me']);
    await expect(page).toHaveURL(new RegExp(`^${baseURL}${folder}\\?category=ct_\\w+$`)); // the code is gone
    // The dialog opens while the code exchange is still in flight.
    await expect.poll(() => seen.codes.length).toBe(1);
    const { code, code_verifier: verifier } = seen.codes[0];
    expect(code).toBe('one-time-code');
    expect(createHash('sha256').update(verifier).digest('base64url')).toBe(seen.asked[0].code_challenge);
    await expect(script(page)).toHaveValue(MINE);
    await expect(page.locator('#voice')).toHaveValue('builtin/bf_emma');
    await expect(page.locator('#music')).toHaveValue('none');
    await expect(page.locator('#sample')).toBeDisabled();
    await expect(page.locator('#voice option[value=""]')).toHaveText('No voice');
    await expect(page.getByLabel('What is it about?')).toHaveValue('coffee');
    await copies(page, 'Stickman');
    await expect(page.locator('#account')).toBeHidden();
    const left = await kept();
    for (const secret of [KEY, verifier, 'one-time-code']) expect(left).not.toContain(secret);
    expect(await leftovers(page)).toEqual([]);

    await press(page, 'Write it for me');
    await expect(answer(page)).toHaveValue(CLEAN);
    expect(seen.sent[0].key).toBe(`Bearer ${KEY}`);
    expect(seen.sent[0].body.model).toBe('openrouter/free');
    expect(await kept()).not.toContain(KEY);
  });

for (const [what, options, words] of [
  ['a refused code', { exchange: 403 }, BUSY],
  ['a lost connection', { exchange: 'lost' }, BUSY],
  ['somebody else’s code', { change: (_, { callback_url: back }) => `${back}?code=foreign&state=foreign` }, BUSY],
  ['another error', { change: (_, { callback_url: back }) => `${back}?error=server_error` }, BUSY],
])
  test(`coming back from OpenRouter with ${what} keeps the words in the box`, async ({ page, baseURL }) => {
    const seen = await pretendOpenRouter(page, options);
    await open(page);
    await goToOpenRouter(page);
    await page.getByText('Authorize').click();
    await expect(page.locator('#writersay')).toHaveText(words);
    await expect(page).toHaveURL(new RegExp(`^${baseURL}/editor.html\\?category=ct_\\w+$`));
    await expect(script(page)).toHaveValue(MINE);
    await expect(white(page)).toHaveText(['Copy request']);
    await expect(page.getByRole('button', { name: 'Connect OpenRouter (free)' })).toBeVisible();
    expect(await leftovers(page)).toEqual([]);
    if (options.change) expect(seen.codes).toEqual([]);
  });

test('saying no to OpenRouter, or pressing Back, keeps the words and shows no error', async ({ page }) => {
  await pretendOpenRouter(page);
  await open(page);
  for (const leave of [() => page.getByText('Deny').click(), () => page.goBack()]) {
    await goToOpenRouter(page);
    await leave();
    await expect(script(page)).toHaveValue(MINE);
    await expect(white(page)).toHaveText(['Copy request']);
    await expect(page.locator('#writersay')).toHaveText('');
    expect(await leftovers(page)).toEqual([]);
    await page.goto(board());
    await page.waitForFunction(() => window.ready);
    await script(page).fill(MINE);
    await press(page, 'Help me write one');
  }
});

test('a link with a foreign code opens the normal box and sends nothing', async ({ page, baseURL }) => {
  const seen = await pretendOpenRouter(page);
  await page.goto('/editor.html?code=foreign&state=x');
  await page.waitForFunction(() => window.ready);
  expect(page.url()).toBe(`${baseURL}/editor.html`);
  await expect(dialog(page)).toBeHidden();
  expect(seen.codes).toEqual([]);
});

test.describe('with the helper for several processor cores', () => {
  test.use({ serviceWorkers: 'allow' });
  test('the page does not load once more after OpenRouter, because the key would be gone', async ({ page }) => {
    // The computer is still finding out what it can do when the person leaves, and is quick when they come back.
    await page.addInitScript(() => {
      const wait = location.search.includes('code=') ? 0 : 60_000;
      const requestAdapter = () => new Promise((done) => setTimeout(done, wait, null));
      Object.defineProperty(navigator, 'gpu', { value: { requestAdapter } });
    });
    await pretendOpenRouter(page);
    await page.goto(board());
    await page.waitForFunction(() => window.ready);
    await press(page, 'Help me write one');
    await goToOpenRouter(page);
    const loads = [];
    page.on('load', () => loads.push(page.url()));
    await page.getByText('Authorize').click();
    await expect(white(page)).toHaveText(['Write it for me']);
    // The button can be there before the page has finished loading, by seconds on a slow computer.
    await expect.poll(() => loads.length).toBeGreaterThan(0);
    await page.waitForTimeout(2000);
    expect(loads).toHaveLength(1);
    await press(page, 'Write it for me');
    await expect(answer(page)).toHaveValue(CLEAN);
  });
});

// ---------- pictures ----------
const LINES = 'Why does coffee wake you up?\nThe dog ran home.\nThat is the end of it.';
const icons = (page, line) => page.locator('#scenes li').nth(line).locator('.pic[aria-label^=Change]');
async function makeReel(page) {
  await press(page, 'Create video');
  await expect(page.getByRole('button', { name: 'Save video' })).toBeVisible();
}

test('a connected AI picks the pictures for the script it wrote, and unknown names are dropped', async ({ page }) => {
  const reply = (n) => (n === 1 ? LINES : '[["brain","no-such-picture"],["moon"],[]]');
  const sent = await pretendWriter(page, 'api.deepseek.com', reply);
  await open(page);
  await useDeepSeek(page);
  await press(page, 'Write it for me');
  await expect.poll(() => sent.length).toBe(2);
  const asked = sent[1].body.messages[0].content;
  expect(asked).toContain('2. The dog ran home.');
  expect(asked).not.toContain('My own words'); // only words that came from this service go back to it
  await press(page, 'Use this script');
  await choose(page, 'Pixel');
  await makeReel(page);
  await expect(icons(page, 0)).toHaveCount(1);
  await expect(icons(page, 0)).toHaveAttribute('aria-label', 'Change the brain picture');
  await expect(icons(page, 1)).toHaveAttribute('aria-label', 'Change the moon picture');

  // A swap by the person stays, also after the words changed.
  await icons(page, 0).click();
  await page.getByLabel('Search pictures').fill('rocket');
  await page.getByRole('button', { name: 'rocket', exact: true }).click();
  await press(page, 'Change the words');
  await script(page).fill(`${LINES}\nOne more line about a tree.`);
  await makeReel(page);
  await expect(icons(page, 0)).toHaveAttribute('aria-label', 'Change the rocket picture');
  await expect(icons(page, 1)).toHaveAttribute('aria-label', 'Change the moon picture');
});

test('Create video never waits for the pictures, and a late answer does not touch what was swapped', async ({
  page,
}) => {
  let finish;
  const late = new Promise((done) => (finish = done));
  await pretendWriter(page, 'api.deepseek.com', (n) => (n === 1 ? LINES : late));
  await open(page);
  await useDeepSeek(page);
  await press(page, 'Write it for me');
  await press(page, 'Use this script');
  await choose(page, 'Pixel');
  await makeReel(page);
  const first = await icons(page, 1).first().getAttribute('aria-label');
  await icons(page, 0).first().click();
  await page.getByLabel('Search pictures').fill('rocket');
  await page.getByRole('button', { name: 'rocket', exact: true }).click();
  await Promise.all([page.waitForResponse('https://api.deepseek.com/**'), finish('[["brain"],["moon"],["flag"]]')]);
  await page.waitForTimeout(300);
  await expect(icons(page, 1).first()).toHaveAttribute('aria-label', first); // the reel that plays stays as it is
  await press(page, 'Change the words');
  await makeReel(page);
  await expect(icons(page, 0).first()).toHaveAttribute('aria-label', 'Change the rocket picture');
  await expect(icons(page, 1)).toHaveAttribute('aria-label', 'Change the moon picture');
});

test('layout: the dialog fits the screen in each state', async ({ page }) => {
  await pretendWriter(page, 'api.deepseek.com', () => 401);
  await open(page);
  const fits = async (state) => {
    // It grows a little while it opens, so its size counts only once it stands still.
    await dialog(page).evaluate((el) => Promise.allSettled(el.getAnimations({ subtree: true }).map((a) => a.finished)));
    const { left, right, width, inner } = await dialog(page).evaluate((el) => {
      const { left, right } = el.getBoundingClientRect();
      return { left, right, width: innerWidth, inner: el.scrollWidth - el.clientWidth };
    });
    expect(left, state).toBeGreaterThanOrEqual(0);
    expect(right, state).toBeLessThanOrEqual(width);
    expect(inner, state).toBeLessThanOrEqual(0);
    await expect(white(page), state).toHaveCount(1);
    for (const button of await dialog(page).locator('.mid:visible').all())
      expect((await button.boundingBox()).height, state).toBeGreaterThanOrEqual(44);
  };
  await fits('by hand');
  await page.getByText('Connect an AI account instead').click();
  await fits('accounts');
  await press(page, 'Use a DeepSeek key');
  await fits('key');
  await page.getByLabel('Your DeepSeek key').fill(KEY);
  await press(page, 'Use this key');
  await fits('one click');
  await press(page, 'Write it for me');
  await expect(page.locator('#keysay')).toHaveText(REFUSED);
  await fits('refused');
});

test('a writer can be disconnected, and a key that was never used is cleared when the dialog closes', async ({
  page,
}) => {
  const kept = watch(page);
  const sent = await pretendWriter(page, 'api.deepseek.com', writes);
  await open(page);
  await page.getByText('Connect an AI account instead').click();
  await press(page, 'Use a DeepSeek key');
  await page.getByLabel('Your DeepSeek key').fill(KEY);
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  await press(page, 'Help me write one');
  expect(await kept()).not.toContain(KEY);
  await page.getByLabel('Your DeepSeek key').fill(KEY);
  await press(page, 'Use this key');
  await expect(page.locator('#whowrites')).toContainText('DeepSeek');
  await expect(page.locator('#whowrites')).toContainText('cent');
  await press(page, 'Disconnect');
  await expect(white(page)).toHaveText(['Copy request']);
  expect(sent).toEqual([]);
});

test('an invalid draft cannot break the box on the way back from OpenRouter', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('arf-draft', JSON.stringify({ board: {}, look: 'missing', script: 'Hello.' }));
  });
  await page.goto(board());
  await page.waitForFunction(() => window.ready, null, { timeout: 5000 });
  await copies(page, 'Toy'); // the one in the address
  await expect(page.getByRole('button', { name: 'Create video' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('a remix keeps the music and one chosen picture when the original line had two', async ({ page, context }) => {
  await pretendWriter(page, 'api.deepseek.com', (n) => (n === 1 ? 'Coffee has a fake key.' : '[["brain"]]'));
  await open(page);
  await useDeepSeek(page);
  await press(page, 'Write it for me');
  await press(page, 'Use this script');
  await choose(page, 'Pixel');
  await page.locator('#music').selectOption('calm');
  await makeReel(page);
  await expect(icons(page, 0)).toHaveAttribute('aria-label', 'Change the brain picture');
  await page.evaluate(() => {
    navigator.clipboard.writeText = async (text) => {
      window.copiedLink = text;
    };
  });
  await press(page, 'Copy a link to this reel');
  const friend = await context.newPage();
  await friend.goto(await page.evaluate(() => window.copiedLink));
  await press(friend, 'Make your own');
  await expect(friend.locator('#music')).toHaveValue('calm');
  await friend.locator('#voice').selectOption('');
  await makeReel(friend);
  await expect(icons(friend, 0)).toHaveCount(1, { timeout: 2500 });
  await expect(icons(friend, 0)).toHaveAttribute('aria-label', 'Change the brain picture');
});
