// Makes pictures and videos from a story. Run it in the kit folder:
//   node engine/render.mjs examples/knocker-upper --still 3.2          one picture at 3.2 seconds
//   node engine/render.mjs examples/knocker-upper --sheet 12           12 pictures side by side, to check the film
//   node engine/render.mjs examples/knocker-upper --out film.mp4       the film, 1080x1920 at 30 pictures a second
//   node engine/render.mjs examples/knocker-upper --play               a small player for your browser
// More: --from 4 --to 9 (a part), --sharp 1 (faster, rougher), --sounds (writes sounds.json for engine/sound.py)
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchHeadlessBrowser } from './core/render/browser.mjs';
import { startStaticServer } from './core/render/server.mjs';

const root = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const option = (name, value) => (args.includes(`--${name}`) ? (args[args.indexOf(`--${name}`) + 1] ?? true) : value);
if (!args[0] || args[0].startsWith('--')) {
  console.log(fs.readFileSync(import.meta.filename, 'utf8').split('\n').slice(0, 7).join('\n'));
  process.exit(1);
}
const folder = path.resolve(args[0]);
const inside = path.relative(root, folder).split(path.sep).join('/');
if (inside.startsWith('..')) throw new Error('Put the story in a folder inside the kit.');
const FPS = 30;

const server = await startStaticServer({ rootDir: root });
if (args.includes('--play')) {
  console.log(`${server.baseUrl}/engine/film/index.html?story=/${inside}/story.js&sharp=1   (space starts and stops it, Ctrl+C ends)`);
  await new Promise(() => {});
}
const browser = await launchHeadlessBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('console', (m) => console.log(`  ${m.text()} ${m.type() === 'error' ? m.location().url : ''}`));
  page.on('pageerror', (e) => console.error(`  ${e.message}`));
  const first = Number(option('still', option('from', 0)));
  await page.goto(`${server.baseUrl}/engine/film/index.html?capture=1&story=/${inside}/story.js&sharp=${option('sharp', 2)}&t=${first}`);
  await page.waitForFunction(() => window.READY || window.FAILED, null, { timeout: 180_000 });
  const failed = await page.evaluate(() => window.FAILED);
  if (failed) throw new Error(failed);
  const seconds = await page.evaluate(() => window.DUR);
  const shoot = async (t, type = 'png') => {
    const fresh = await page.evaluate((s) => window.seekTo(s), t);
    return { fresh, picture: () => page.screenshot({ type, ...(type === 'jpeg' && { quality: 95 }) }) };
  };

  if (args.includes('--sounds')) {
    const file = path.join(folder, 'sounds.json');
    fs.writeFileSync(file, JSON.stringify({ seconds, sounds: await page.evaluate(() => window.EVENTS) }, null, 1));
    console.log(file);
  } else if (args.includes('--still')) {
    const file = path.resolve(option('out', path.join(folder, 'still.png')));
    fs.writeFileSync(file, await (await shoot(first)).picture());
    console.log(file);
  } else if (args.includes('--sheet')) {
    const count = Number(option('sheet', 12));
    const file = path.resolve(option('out', path.join(folder, 'sheet.png')));
    const from = Number(option('from', 0));
    const to = Number(option('to', seconds));
    const pictures = [];
    for (let n = 0; n < count; n++) pictures.push((await (await shoot(from + ((n + 0.5) / count) * (to - from), 'jpeg')).picture()).toString('base64'));
    const view = await browser.newPage({ viewport: { width: 1620, height: Math.ceil(count / 6) * 480 } });
    await view.setContent(`<body style="margin:0;font-size:0">${pictures.map((p) => `<img width="270" height="480" src="data:image/jpeg;base64,${p}">`).join('')}`);
    fs.writeFileSync(file, await view.screenshot());
    console.log(file);
  } else {
    const out = path.resolve(option('out', path.join(folder, 'film.mp4')));
    const from = Number(option('from', 0));
    const to = Math.min(Number(option('to', seconds)), seconds);
    const sound = path.join(folder, 'sound.wav');
    const silent = fs.existsSync(sound) ? `${out}.silent.mp4` : out;
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-vf', 'scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '16M', '-bufsize', '32M', '-movflags', '+faststart', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((good, bad) => { ff.on('close', (code) => (code ? bad(new Error(`ffmpeg stopped with ${code}`)) : good())); ff.on('error', () => bad(new Error('ffmpeg is not installed.'))); });
    done.catch(() => {});
    let picture;
    const frames = Math.round((to - from) * FPS);
    for (let n = 0; n < frames; n++) {
      const now = await shoot(from + n / FPS, 'jpeg');
      if (now.fresh || !picture) picture = await now.picture(); // the same picture is not taken twice
      if (!ff.stdin.write(picture)) await new Promise((next) => ff.stdin.once('drain', next));
      if (n % 60 === 0) console.log(`  ${n} of ${frames}`);
    }
    ff.stdin.end();
    await done;
    if (silent !== out) {
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', silent, '-ss', String(from), '-i', sound, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]);
      fs.unlinkSync(silent);
    }
    console.log(out);
  }
} finally {
  await browser.close();
  await server.close();
}
