#!/usr/bin/env node
// Renders the shots of a film page to clips, one MP4 for each shot, without words. finish.py puts the clips together.
//   node tools/render.mjs examples/<film>                      all shots -> examples/<film>/out/clips/<shot name>.mp4
//   node tools/render.mjs examples/<film> --shots 2,3          only these shots
//   node tools/render.mjs examples/<film> --still 1.5,7,12     single pictures at these seconds -> out/stills/
//   node tools/render.mjs examples/<film> --half               half size, for a quick look at the movement
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { startStaticServer } from '../engine/core/render/server.mjs';
import { launchHeadlessBrowser, resolveTargetUrl } from '../engine/core/render/browser.mjs';

const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../engine');
const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(`--${name}`); return i < 0 ? null : args[i + 1]; };
const film = path.resolve(args[0] ?? '.');
const out = path.resolve(flag('out') ?? path.join(film, 'out'));
const FPS = 30;
const scale = args.includes('--half') ? 0.5 : 1;

const target = resolveTargetUrl(path.join(film, 'index.html'), '', ENGINE);
const server = await startStaticServer({ rootDir: ENGINE, extraMount: target.extraMount });
const browser = await launchHeadlessBrowser();
let failed = false;
try {
  const context = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: scale });
  const page = await context.newPage();
  page.on('pageerror', (e) => { failed = true; console.error('page error:', e.message); });
  page.on('console', (m) => { if (m.type() === 'error') console.error('page:', m.text()); });
  await page.goto(`${server.baseUrl}${target.urlPath}?aspect=9%3A16&capture=1`, { waitUntil: 'load', timeout: 60000 });
  // a whole town takes a while to build
  await page.waitForFunction(() => window.READY === true, null, { timeout: 180000 });
  const shots = await page.evaluate(() => window.SHOTS ?? [{ name: 'film', start: 0, seconds: window.DUR }]);
  // a page may hand over its picture itself with window.grab(), which is quicker than a screenshot
  const picture = async (t) => {
    const url = await page.evaluate((s) => { window.seekTo(s); return window.grab ? window.grab() : null; }, t);
    return url ? Buffer.from(url.slice(url.indexOf(',') + 1), 'base64') : page.screenshot({ type: 'jpeg', quality: 95 });
  };
  const stills = flag('still');
  if (stills) {
    fs.mkdirSync(path.join(out, 'stills'), { recursive: true });
    for (const t of stills.split(',').map(Number)) {
      const file = path.join(out, 'stills', `${t.toFixed(2)}.jpg`);
      fs.writeFileSync(file, await picture(t));
      console.log(file);
    }
  } else {
    const wanted = flag('shots')?.split(',').map(Number);
    fs.mkdirSync(path.join(out, 'clips'), { recursive: true });
    for (const [i, shot] of shots.entries()) {
      if (wanted && !wanted.includes(i + 1)) continue;
      const file = path.join(out, 'clips', `${shot.name}.mp4`);
      const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-vf', 'scale=out_range=tv:out_color_matrix=bt709,format=yuv420p',
        '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
      const done = new Promise((ok, no) => { ff.on('error', no); ff.on('close', (code) => (code ? no(new Error(`ffmpeg stopped with ${code}`)) : ok())); });
      const frames = Math.round(shot.seconds * FPS);
      const began = Date.now();
      for (let f = 0; f < frames; f += 1) if (!ff.stdin.write(await picture(shot.start + f / FPS))) await new Promise((r) => ff.stdin.once('drain', r));
      ff.stdin.end();
      await done;
      console.log(`${file}  ${shot.seconds} s, ${((Date.now() - began) / 1000).toFixed(0)} s to render`);
    }
  }
  await context.close();
} finally {
  await browser.close();
  await server.close();
}
if (failed) process.exitCode = 1;
