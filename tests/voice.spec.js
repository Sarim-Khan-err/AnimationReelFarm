import { expect, test } from '@playwright/test';

// Stands in for the model library. It only reports which model file it was asked for, and then stops.
const LIBRARY = `
  // Like the real ONNX runtime, load an in-memory module inside the worker.
  const moduleUrl = URL.createObjectURL(new Blob(['export default true'], { type: 'text/javascript' }));
  await import(moduleUrl);
  URL.revokeObjectURL(moduleUrl);
  export const LogLevel = {}, env = {}, Tensor = class {};
  export const AutoTokenizer = { from_pretrained: async () => ({}) };
  export const StyleTextToSpeech2Model = {
    from_pretrained: async (name, { dtype, device, model_file_name = 'model' }) => {
      const end = { fp32: '', uint8: '_uint8' }[dtype]; // the real library also knows more, but not q8f16
      await fetch('https://huggingface.co/asked/' + device + '/' + model_file_name + (end ?? ' unknown size ' + dtype));
      throw new Error('stop here');
    },
  };`;

// This one has its files at once, is then busy for 12 seconds, as a slow computer is, and says when it is asked to speak.
const SLOW_LIBRARY = `
  export const LogLevel = {}, env = {}, Tensor = class {};
  export const AutoTokenizer = { from_pretrained: async () => () => ({ input_ids: { size: 9 } }) };
  export const StyleTextToSpeech2Model = {
    from_pretrained: async (name, { progress_callback }) => {
      progress_callback({ status: 'progress', file: 'model', loaded: 178e6, total: 178e6 });
      await fetch('https://huggingface.co/asked/started');
      const end = performance.now() + 12000;
      while (performance.now() < end);
      return async () => {
        await fetch('https://huggingface.co/asked/spoken');
        throw new Error('stop here');
      };
    },
  };`;

async function filesAsked(page, adapter, { library = LIBRARY, files = 1 } = {}) {
  const asked = [];
  await page.addInitScript((features) => {
    const found = features && { features: new Set(features) };
    Object.defineProperty(navigator, 'gpu', { value: { requestAdapter: async () => found } });
  }, adapter);
  const headers = { 'access-control-allow-origin': '*' };
  await page.route('https://cdn.jsdelivr.net/**', (r) =>
    r.fulfill({ contentType: 'text/javascript', headers, body: library }),
  );
  await page.route('https://huggingface.co/**', (r) => {
    const { pathname } = new URL(r.request().url());
    if (pathname.startsWith('/asked/')) asked.push(decodeURIComponent(pathname.slice('/asked/'.length)));
    return r.fulfill({ headers, body: Buffer.alloc(510 * 256 * 4) }); // the size of a real voice file
  });
  await page.goto('/');
  await expect(page.locator('#voice option')).toHaveCount(5);
  await page.locator('#voice').selectOption('builtin/af_bella');
  const promised = await page.locator('#voicenote').textContent();
  await page.getByRole('radio', { name: 'Paper' }).click();
  await page.locator('#script').fill('Coffee has a fake key.');
  await page.getByRole('button', { name: 'Make my reel' }).click();
  await expect.poll(() => asked.length).toBeGreaterThanOrEqual(files);
  return { asked, promised };
}

test('without a usable graphics chip, only the 178 MB voice is downloaded', async ({ page }) => {
  const { asked, promised } = await filesAsked(page, null); // the browser has the feature, the computer has no chip for it
  expect(promised).toContain('178 MB');
  expect(asked[0]).toBe('wasm/model_uint8');
});

test('with a good graphics chip, the 86 MB voice is downloaded', async ({ page }) => {
  const { asked, promised } = await filesAsked(page, ['shader-f16']);
  expect(promised).toContain('86 MB');
  expect(asked[0]).toBe('webgpu/model_q8f16');
});

test('a graphics chip that cannot run the small voice gets the other one', async ({ page }) => {
  const { asked, promised } = await filesAsked(page, []);
  expect(promised).toContain('178 MB');
  expect(asked[0]).toBe('wasm/model_uint8');
});

test('a slow computer gets the time it needs to start the voice', async ({ page }) => {
  const { asked } = await filesAsked(page, null, { library: SLOW_LIBRARY, files: 2 });
  expect(asked.slice(0, 2)).toEqual(['started', 'spoken']); // started once, not given up on and started again
});
