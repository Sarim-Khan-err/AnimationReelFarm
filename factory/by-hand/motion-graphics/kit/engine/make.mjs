#!/usr/bin/env node
// From film.json to a finished vertical video.
//
//   node engine/make.mjs <project folder>                 the whole video: out/video.mp4
//   node engine/make.mjs <project folder> --stills 2,7,12  only these seconds as pictures: out/still-*.png
//   node engine/make.mjs <project folder> --draft          half the size, three times as fast
//   node engine/make.mjs <project folder> --no-voice       times from the reading speed, no spoken voice
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { launchHeadlessBrowser } from './core/render/browser.mjs';
import { renderExplainer } from './core/render/render-video.mjs';
import { REPO_ROOT, startStaticServer } from './core/render/server.mjs';
import { makeBed } from './sound/bed.mjs';
import { guessTiming } from './voice/speak.mjs';

const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const value = (flag) => (has(flag) ? args[args.indexOf(flag) + 1] : null);
if (!args[0] || args[0].startsWith('--')) {
  console.log('Usage: node engine/make.mjs <project folder> [--stills 2,7,12] [--draft] [--no-voice]');
  process.exit(1);
}
const dir = path.resolve(args[0]);
const film = JSON.parse(fs.readFileSync(path.join(dir, 'film.json'), 'utf8'));
const out = path.join(dir, 'out');
fs.mkdirSync(out, { recursive: true });

// Verses of the Quran come from verses.json only, exactly as the source sent them
const verses = film.scenes.filter((s) => s.verse);
if (verses.length) {
  const { seal } = await import('./verses/get.mjs');
  const file = path.join(dir, 'verses.json');
  const saved = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  for (const scene of verses) {
    const verse = saved[scene.verse];
    if (!verse) throw new Error(`Get the verse first: node engine/verses/get.mjs ${scene.verse} ${args[0]}`);
    if (verse.seal !== seal(verse)) throw new Error(`Verse ${scene.verse} in verses.json was changed after it came from the source. Get it again.`);
    if (scene.say) throw new Error(`The scene with verse ${scene.verse} has "say". A computer voice does not read a verse. Remove "say".`);
  }
}

// 1. The voice. It is made again only when the words, the voice or the pauses change
const spoken = crypto
  .createHash('sha256')
  .update(JSON.stringify([film.voice, film.speed, film.scenes.map((s) => [s.say, s.aloud, s.seconds, s.pause])]))
  .digest('hex');
const timingFile = path.join(dir, 'voice/timing.json');
let timing = fs.existsSync(timingFile) ? JSON.parse(fs.readFileSync(timingFile, 'utf8')) : null;
if (has('--no-voice')) timing = guessTiming(film);
else if (film.recitation) {
  // Somebody recites. Its times come from the file that belongs to the recording, never from a computer voice
  if (!timing) throw new Error('A film with a recitation needs voice/timing.json: the seconds where each verse starts and ends');
} else if (timing?.of !== spoken) {
  // In its own process: the voice library does not like to be stopped halfway
  execFileSync(process.execPath, [path.join(REPO_ROOT, 'voice/speak.mjs'), dir], { stdio: 'inherit' });
  timing = { ...JSON.parse(fs.readFileSync(timingFile, 'utf8')), of: spoken };
  fs.writeFileSync(timingFile, JSON.stringify(timing, null, 1));
}
const seconds = timing.duration;

if (film.style === 'manim') {
  await finish(manim());
  process.exit();
}

// 2. The page reads the project from engine/projects/
const name = path.basename(dir).replace(/[^A-Za-z0-9_-]/g, '-');
const stage = path.join(REPO_ROOT, 'projects', name);
fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });
for (const file of fs.readdirSync(dir)) if (/\.(json|svg|png|jpg|webp|csv)$/.test(file)) fs.copyFileSync(path.join(dir, file), path.join(stage, file));
fs.writeFileSync(path.join(stage, 'timing.json'), JSON.stringify(timing));
const target = `${film.style}?project=${name}`;

// 3. Look before the long render: page errors, words that touch each other, words outside the picture
const server = await startStaticServer({ rootDir: REPO_ROOT });
const browser = await launchHeadlessBrowser();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
const wrong = [];
page.on('pageerror', (e) => wrong.push(e.message));
page.on('response', (r) => r.status() >= 400 && !r.url().endsWith('favicon.ico') && wrong.push(`${r.status()} ${r.url()}`));
await page.goto(`${server.baseUrl}/styles/${film.style}/demo/index.html?aspect=9:16&capture=1&project=${name}`);
await page.waitForFunction(() => window.READY === true || window.FAILED, null, { timeout: 30000 }).catch(() => wrong.push('The page never became ready'));
if (wrong.length) {
  console.error(wrong.join('\n'));
  process.exit(1);
}
const found = new Set();
for (let i = 0; i < 40; i++) {
  const t = ((i + 0.5) / 40) * seconds;
  const { texts } = await page.evaluate((s) => window.__EXPLAINER_READCHECK__(s), t);
  // Kinetic type is stacked on purpose: its role is "stamp"
  const seen = texts.filter((box) => box.alpha > 0.5 && box.role !== 'stamp');
  for (const box of seen) if (box.x0 < 40 || box.x1 > 1040 || box.y0 < 100 || box.y1 > 1720) found.add(`${t.toFixed(1)} s: "${box.text}" is too close to the edge`);
  seen.forEach((a, k) =>
    seen.slice(k + 1).forEach((b) => {
      const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
      const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      if (w > 4 && h > 4 && (w * h) / Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0)) > 0.12)
        found.add(`${t.toFixed(1)} s: "${a.text}" touches "${b.text}"`);
    }),
  );
}
console.log(found.size ? [...found].join('\n') : 'No words touch each other or leave the picture.');
const events = await page.evaluate(() => window.EV ?? []);
if (has('--stills')) {
  for (const t of value('--stills').split(',')) {
    await page.evaluate((s) => window.seekTo(s), Number(t));
    await page.screenshot({ path: path.join(out, `still-${t}.png`) });
  }
  await browser.close();
  await server.close();
  console.log(`Stills are in ${path.relative(process.cwd(), out)}. The film is ${seconds} seconds long.`);
  process.exit(0);
}
await browser.close();
await server.close();

// 4. The picture
const silent = path.join(out, 'silent.mp4');
await renderExplainer({ target, aspect: '9:16', fps: 30, duration: seconds, scale: has('--draft') ? 0.5 : 1, outMp4: silent });
await finish(silent, events);

// A film in Python: film.py in the project draws it with engine/manim/reel.py
function manim() {
  const home = path.join(REPO_ROOT, 'manim');
  const own = path.join(home, process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python');
  const python = process.env.MANIM_PYTHON ?? own;
  if (!fs.existsSync(python)) throw new Error('Manim is not installed yet. Run: bash engine/manim/setup.sh');
  const draft = has('--draft') || has('--stills');
  const media = path.join(out, 'manim');
  if (has('--no-voice')) {
    fs.mkdirSync(path.dirname(timingFile), { recursive: true });
    fs.writeFileSync(timingFile, JSON.stringify(timing));
  }
  const paths = [home, process.env.PYTHONPATH].filter(Boolean).join(path.delimiter);
  execFileSync(
    python,
    [
      '-W',
      'ignore',
      '-m',
      'manim',
      'render',
      '--disable_caching',
      '--progress_bar',
      'none',
      '-v',
      'WARNING',
      '--media_dir',
      media,
      '-o',
      'silent',
      path.join(dir, 'film.py'),
      'Film',
    ],
    {
      stdio: 'inherit',
      env: { ...process.env, PROJECT: dir, PYTHONPATH: paths, ...(draft ? { DRAFT: '1' } : {}) },
    },
  );
  const made = fs.readdirSync(media, { recursive: true }).find((file) => path.basename(file) === 'silent.mp4');
  const silent = path.join(out, 'silent.mp4');
  fs.copyFileSync(path.join(media, made), silent);
  fs.rmSync(media, { recursive: true });
  if (has('--stills')) {
    for (const t of value('--stills').split(',')) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', t, '-i', silent, '-frames:v', '1', path.join(out, `still-${t}.png`)]);
    fs.rmSync(silent);
    console.log(`Stills are in ${path.relative(process.cwd(), out)}. The film is ${seconds} seconds long.`);
    process.exit();
  }
  return silent;
}

// 5. The sound. In a film with a verse or a recitation there is no music and no other sound, whatever film.json says
async function finish(silent, events = film.sounds ?? []) {
  const quiet = Boolean(film.recitation || film.scenes.some((s) => s.verse));
  const musicFile = path.join(out, 'music.wav');
  const soundFile = path.join(out, 'sounds.wav');
  makeBed({ seconds, mood: quiet ? 'none' : (film.music ?? 'glow'), events: quiet ? [] : events, musicFile, soundFile });
  const voice = film.recitation ? path.join(dir, film.recitation) : timing.voice ? path.join(dir, 'voice/voice.wav') : null;
  const video = path.join(out, 'video.mp4');
  const inputs = ['-i', silent, '-i', musicFile, '-i', soundFile, ...(voice ? ['-i', voice] : [])];
  const mix = quiet
    ? `[${voice ? 3 : 1}:a]aresample=48000[a]`
    : voice
      ? '[3:a]aresample=48000,aformat=channel_layouts=stereo,asplit[v][k];[1:a]volume=0.55[m];[m][k]sidechaincompress=threshold=0.03:ratio=5:attack=30:release=500[low];[v][low][2:a]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]'
      : '[1:a][2:a]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[a]';
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-loglevel',
      'error',
      ...inputs,
      '-filter_complex',
      mix,
      '-map',
      '0:v',
      '-map',
      '[a]',
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-ar',
      '48000',
      '-t',
      String(seconds),
      '-movflags',
      '+faststart',
      video,
    ],
    { stdio: 'inherit' },
  );
  for (const file of [silent, musicFile, soundFile]) fs.rmSync(file);
  console.log(`${path.relative(process.cwd(), video)}: ${seconds} seconds, 1080 by 1920, 30 frames a second`);
}
