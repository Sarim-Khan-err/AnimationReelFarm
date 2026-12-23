// Build the exact edition deployed by Pages. No GitHub account or network needed.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

test('GitHub Pages links to the release in the publishing repository and carries no desktop files', (t) => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-site-'));
  t.after(() => fs.rmSync(out, { recursive: true, force: true }));
  execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--mode', 'github', '--outDir', out], {
    env: { ...process.env, GITHUB_REPOSITORY: 'Example/film' },
    stdio: 'pipe',
  });
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.match(
    html,
    /href="https:\/\/github.com\/Example\/film\/releases\/latest\/download\/AnimationReelFarm-local.zip"/,
  );
  assert.ok(html.includes('https://example.github.io/film/social.png'));
  assert.ok(html.includes("connect-src 'self' blob: data:"));
  assert.doesNotMatch(html, /type="password"|id="film"|api\.imagine\.art|openrouter\.ai|api\.deepseek\.com/);
  assert.equal(fs.existsSync(path.join(out, 'AnimationReelFarm-local.zip')), false);
  for (const item of ['headtts/modules/worker-tts.mjs', 'headtts/dictionaries/en-us.txt', 'cores-worker.js'])
    assert.ok(fs.statSync(path.join(out, item)).size, item);
  // The directory is on the site too, and its page connects to nothing but the site.
  const category = fs.readFileSync(path.join(out, 'category.html'), 'utf8');
  assert.ok(category.includes("default-src 'self';"));
  assert.doesNotMatch(category, /connect-src|huggingface|jsdelivr/);
  assert.ok(fs.statSync(path.join(out, 'catalog/release.json')).size);
});
