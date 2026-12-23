// From a project folder to a finished MP4:
//   node engine/make.mjs examples/my-video                       voice, sound, picture
//   node engine/make.mjs examples/my-video --own recording.wav   your own voice in place of the made one
//   node engine/make.mjs examples/my-video --look 1.5,4,9        only pictures of these seconds, to check
// The project folder holds script.json and index.html. The voice is made again only when script.json changes.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ENGINE = path.dirname(fileURLToPath(import.meta.url));
const [given, ...rest] = process.argv.slice(2);
if (!given || given.startsWith('--')) { console.error('Usage: node engine/make.mjs <project folder> [--own recording.wav] [--look 1.5,4] [--out video.mp4] [--silent]'); process.exit(1); }
const folder = path.resolve(given), option = (name) => { const i = rest.indexOf(name); return i < 0 ? null : rest[i + 1]; };
const has = (name) => fs.existsSync(path.join(folder, name)), file = (name) => path.join(folder, name);
const say = (...text) => console.log('·', ...text);

if (spawnSync('ffmpeg', ['-version']).status !== 0) throw new Error('ffmpeg is missing. Install it first: https://ffmpeg.org/download.html');

// 1. the voice
if (has('script.json')) {
  const { mark, speak } = await import('./voice/voice.mjs'), old = has('timing.json') ? JSON.parse(fs.readFileSync(file('timing.json'), 'utf8')) : null;
  const sound = ['voice.wav', 'voice.mp3'].find(has);
  if (option('--own')) {
    const { useRecording } = await import('./voice/own-voice.mjs');
    const timing = await useRecording(folder, path.resolve(option('--own'))); say(`your recording: ${timing.words.length} words in ${timing.duration} s`);
  } else if (!old || !sound || old.script !== mark(folder)) {
    if (old?.own) throw new Error('The script changed after your recording. Run again with --own recording.wav');
    say('making the voice. The first time this downloads about 94 MB'); const timing = await speak(folder); say(`${timing.words.length} words in ${timing.duration} s`);
  } else say('the voice is up to date');
}

const { launchHeadlessBrowser, resolveTargetUrl } = await import('./core/render/browser.mjs');
const { resolvePythonBin, startStaticServer } = await import('./core/render/server.mjs');
const page = file('index.html'), target = resolveTargetUrl(page, '', ENGINE);
const server = await startStaticServer({ rootDir: ENGINE, extraMount: target.extraMount }), browser = await launchHeadlessBrowser();
let info;
try {
  const tab = await (await browser.newContext({ viewport: { width: 1080, height: 1920 } })).newPage(), problems = [];
  tab.on('pageerror', (e) => problems.push(e.message));
  await tab.goto(`${server.baseUrl}${target.urlPath}?aspect=9:16&capture=1`);
  await tab.waitForFunction(() => window.READY === true, null, { timeout: 30000 }).catch(() => { throw new Error(problems[0] ?? 'The page did not start'); });
  // The page says its length, its sounds and its music
  info = await tab.evaluate(() => ({ duration: window.DUR, events: window.EV ?? [], music: window.EXPLAINER_META?.bgm }));
  if (option('--look')) {
    fs.mkdirSync(file('look'), { recursive: true });
    for (const t of option('--look').split(',')) { await tab.evaluate((x) => window.seekTo(x), Number(t)); await tab.screenshot({ path: file(`look/${t}.png`) }); }
    say(`pictures in ${path.join(given, 'look')}`);
  }
  if (problems.length) throw new Error(problems[0]);
} finally { await browser.close(); await server.close(); }
if (option('--look')) process.exit(0);

// 2. the sound
const python = process.env.EXPLAINER_PYTHON || resolvePythonBin(), voice = ['voice.wav', 'voice.mp3'].find(has), tune = ['music.mp3', 'music.wav'].find(has);
if (!rest.includes('--silent')) {
  const job = { duration: info.duration, out: file('mix.wav'), folder, voice: voice && file(voice), events: info.events, music: info.music, own_music: tune && file(tune) };
  say('sound', execFileSync(python, [path.join(ENGINE, 'voice/mix.py')], { input: JSON.stringify(job), encoding: 'utf8' }).trim());
}

// 3. the picture
const { renderExplainer } = await import('./core/render/render-video.mjs'), out = path.resolve(option('--out') ?? file('video.mp4')), began = Date.now();
await renderExplainer({ target: page, aspect: '9:16', fps: 30, outMp4: out, audioPath: rest.includes('--silent') ? null : file('mix.wav') });
say(`${path.relative(process.cwd(), out)}, ${info.duration} s, made in ${Math.round((Date.now() - began) / 1000)} s`);
