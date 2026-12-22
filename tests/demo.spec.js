// The one-file demo, opened from the disk with a double click. It has no voice, no helper and no other files.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';

const root = path.resolve(import.meta.dirname, '..');
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'arf-demo-'));
test.beforeAll(() => {
  const vite = path.join(root, 'node_modules/vite/bin/vite.js');
  const args = [vite, 'build', '--config', 'vite.demo.config.js', '--outDir', folder, '--emptyOutDir'];
  execFileSync(process.execPath, args, { cwd: root, stdio: 'ignore' });
});
test.afterAll(() => fs.rmSync(folder, { recursive: true, force: true }));

test('the demo is one file, and it makes a reel in 3D without asking for anything else', async ({ page }) => {
  expect(fs.readdirSync(folder)).toEqual(['index.html']);
  const problems = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('request', (r) => /^(https?|file):/.test(r.url()) && problems.push(r.url()));
  const address = pathToFileURL(path.join(folder, 'index.html')).href;
  await page.goto(address);
  await page.waitForFunction(() => window.ready);
  await expect(page.locator('#voicenote')).toHaveText(
    'The voice works in the full app. This demo file has music only.',
  );
  const toy = page.locator('.look canvas').first();
  const painted = () => toy.evaluate((c) => c.getContext('2d').getImageData(135, 180, 1, 1).data[3]);
  await expect.poll(painted, 'the still picture of Toy, before anything is touched').toBe(255);

  await page.getByLabel('Your script').fill('Coffee has a fake key. It jams the lock.');
  await page.getByRole('button', { name: 'Make my reel' }).click();
  await expect(page.getByRole('button', { name: 'Save video' })).toBeVisible();
  await expect(page.locator('#swap').getByRole('button', { name: 'Toy' })).toHaveAttribute('aria-pressed', 'true');

  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Licenses' }).click();
  expect(fs.readFileSync(await (await download).path(), 'utf8')).toContain('AnimationReelFarm: third-party notices');
  expect(problems.filter((p) => p !== address)).toEqual([]);
});
