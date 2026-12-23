// The way with an AI picture and video model. Two commands:
//   node engine/ai.mjs prompts examples/ai-knocker-upper        writes prompts.md: every prompt of the film, ready to paste
//   node engine/ai.mjs join examples/ai-knocker-upper --twos    joins your clips, adds the voice and the captions: film.mp4
// Both read film.json. A person, a place and the style are written there once. This script puts the same letters into
// every prompt, because a character changes when its description changes.
// --twos   12 poses a second, as in stop motion      --clip-sound   keeps the sound of the clips under the voice
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [command, where, ...flags] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, '..');
const folder = path.resolve(where ?? '.');
if (!['prompts', 'join'].includes(command) || !fs.existsSync(path.join(folder, 'film.json'))) {
  console.log(fs.readFileSync(import.meta.filename, 'utf8').split('\n').slice(0, 7).join('\n'));
  process.exit(1);
}
const film = JSON.parse(fs.readFileSync(path.join(folder, 'film.json'), 'utf8'));
const two = (n) => String(n).padStart(2, '0');
const end = (s) => (/[.!?]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
const NO = 'No text, no letters, no logo, no watermark.';

function prompts() {
  const out = [`# Prompts for "${film.title}"`, '', 'Made by `engine/ai.mjs prompts` from film.json. Change film.json, not this file.', ''];
  const box = (title, text) => out.push(`**${title}**`, '', '```text', text, '```', '');

  out.push('## 1. The people: one approved picture each', '', 'Make 4 of each and choose one. Save it as `<name>-front.png`. All other pictures are made from this one, never from each other.', '');
  for (const [name, who] of Object.entries(film.people)) {
    box(`${name}, front`, `${end(film.style)} One character alone: ${end(who.look)} The whole figure from head to foot, seen from the front, arms a little away from the body, mouth shut, calm. Instead of a set: a plain light grey background. 9:16. ${NO}`);
    box(`${name}, close up (give the model ${name}-front.png)`, `Image 1 is the approved character. The same character, only the head and shoulders, seen from the front, calm, plain light grey background, soft even light. Keep the shape of the head, the eyes, the colours, the clothes and the material exactly as in Image 1. Change nothing else. ${NO}`);
    box(`${name}, from the side (give the model ${name}-front.png)`, `Image 1 is the approved character. The same character, the whole figure, turned three quarters to the right, plain light grey background, soft even light. Keep the shape of the head, the eyes, the colours, the clothes and the material exactly as in Image 1. Change nothing else. ${NO}`);
  }
  out.push('## 2. The places: one empty picture each', '');
  for (const [name, place] of Object.entries(film.places)) box(name, `${end(film.style)} An empty set without any character: ${end(place)} Vertical 9:16, free space in the middle for a character. ${NO}`);

  out.push('## 3. One picture for the start of every shot', '', 'Give the model the images in the order that the prompt names. Make 2 to 4, choose one, save it as `shot-01.png` and so on.', '');
  film.shots.forEach((shot, n) => {
    const cast = shot.people ?? [];
    const roles = [...cast.map((name, i) => `Image ${i + 1} is ${name} (${name}-front.png).`), `Image ${cast.length + 1} is the place (${shot.place}.png).`].join(' ');
    box(`Shot ${two(n + 1)}`, `${roles} Make one vertical 9:16 picture. ${end(shot.frame)} ${cast.map((name) => `${name} is ${end(film.people[name].look)}`).join(' ')} The place: ${end(film.places[shot.place])} ${end(film.style)} Keep every character exactly as in its image: head, eyes, colours, clothes, material. ${NO}`);
  });

  out.push('## 4. The clips', '', 'Way A: the model takes the picture of the shot as its **first frame**. Way B: the model takes **reference images** (then give it the front and close up pictures of each person and the place, and no first frame). Many models do one or the other, not both.', '');
  film.shots.forEach((shot, n) => {
    const cast = shot.people ?? [];
    const speech = shot.says ? ` ${shot.says.who} says in ${shot.says.voice ?? 'a calm voice'}: "${shot.says.text}" Nobody else speaks.` : ' Nobody speaks, the mouths stay shut.';
    const sound = ` Sound: ${end(shot.sound ?? 'quiet room')} No music.`;
    const motion = `${end(shot.camera)} ${end(shot.action)}${speech}`;
    out.push(`### Shot ${two(n + 1)}: ${shot.seconds} seconds, save as ${shot.file}`, '');
    box('Way A, first frame', `${motion} ${cast.map((name) => `${name} stays the same from the first to the last frame: ${end(film.people[name].short)}`).join(' ')} ${end(film.motion)}${sound} No subtitles. ${NO}`);
    const images = [...cast.flatMap((name) => [`${name}-front.png`, `${name}-close.png`]), `${shot.place}.png`];
    const labels = [...cast.map((name, i) => `Image ${i * 2 + 1} and Image ${i * 2 + 2} are ${name}: ${end(film.people[name].short)}`), `Image ${images.length} is the place.`].join(' ');
    box(`Way B, references (${images.join(', ')})`, `${labels} ${end(shot.frame)} ${motion} ${end(film.style)} ${end(film.motion)}${sound} No subtitles. ${NO}`);
  });
  const file = path.join(folder, 'prompts.md');
  fs.writeFileSync(file, out.join('\n'));
  console.log(file);
}

async function join() {
  const { launchHeadlessBrowser } = await import('./core/render/browser.mjs');
  const { startStaticServer } = await import('./core/render/server.mjs');
  const temp = fs.mkdtempSync(path.join(folder, '.join-'));
  const ffmpeg = (...args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
  const keep = flags.includes('--clip-sound');
  try {
    // Every clip: cut to its part, the same size, 30 pictures a second. Clips from video models are weak at both ends:
    // the default leaves out 1 picture at the start and 6 at the end.
    const list = film.shots.map((shot, n) => {
      const clip = path.join(folder, shot.file);
      if (!fs.existsSync(clip)) throw new Error(`${shot.file} is missing`);
      const length = Number(/Duration: (\d+):(\d+):([\d.]+)/.exec(probe(clip)).slice(1).reduce((sum, part) => sum * 60 + Number(part), 0));
      const from = shot.from ?? 1 / 24, to = Math.min(shot.to ?? length - 6 / 24, length);
      const out = path.join(temp, `${two(n)}.mp4`);
      const rate = flags.includes('--twos') ? 'fps=12,fps=30' : 'fps=30';
      const sound = keep && /Audio:/.test(probe(clip));
      ffmpeg('-ss', String(from), '-t', String(to - from), '-i', clip, ...(keep && !sound ? ['-f', 'lavfi', '-t', String(to - from), '-i', 'anullsrc=r=48000:cl=stereo'] : []), '-map', '0:v', ...(keep ? ['-map', sound ? '0:a' : '1:a', '-ar', '48000', '-ac', '2'] : ['-an']),
        '-vf', `scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,${rate}`, '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', '-shortest', out);
      return out;
    });
    const listFile = path.join(temp, 'list.txt');
    fs.writeFileSync(listFile, list.map((file) => `file '${path.basename(file)}'`).join('\n'));
    const joined = path.join(temp, 'joined.mp4');
    ffmpeg('-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', joined);

    // The captions: one see-through picture for every change.
    const inside = path.relative(root, folder).split(path.sep).join('/');
    if (inside.startsWith('..')) throw new Error('Put the film in a folder inside the kit.');
    const seconds = Number(/Duration: \d+:(\d+):([\d.]+)/.exec(probe(joined)).slice(1).reduce((sum, part) => sum * 60 + Number(part), 0));
    const said = JSON.parse(fs.existsSync(path.join(folder, 'voice.json')) ? fs.readFileSync(path.join(folder, 'voice.json'), 'utf8') : '{}');
    if (said.lines?.at(-1).end > seconds) console.warn(`The last word ends at ${said.lines.at(-1).end} s, the clips end at ${seconds} s. Use a longer clip or shorter pauses in words.txt.`);
    const server = await startStaticServer({ rootDir: root }), browser = await launchHeadlessBrowser();
    const cards = [];
    try {
      const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
      await page.goto(`${server.baseUrl}/engine/film/words.html?folder=/${inside}/&look=${film.captions ?? ''}`);
      await page.waitForFunction(() => window.READY || window.FAILED, null, { timeout: 60_000 });
      const failed = await page.evaluate(() => window.FAILED);
      if (failed) throw new Error(failed);
      let last = null;
      for (let n = 0; n < Math.round(seconds * 30); n++) {
        const note = await page.evaluate((t) => window.write(t), n / 30);
        if (note === last) { cards.at(-1).pictures++; continue; }
        last = note;
        const file = path.join(temp, `words-${n}.png`);
        fs.writeFileSync(file, await page.screenshot({ omitBackground: true }));
        cards.push({ file, pictures: 1 });
      }
    } finally { await browser.close(); await server.close(); }
    const words = path.join(temp, 'words.txt');
    fs.writeFileSync(words, [...cards.map((c) => `file '${path.basename(c.file)}'\nduration ${(c.pictures / 30).toFixed(5)}`), `file '${path.basename(cards.at(-1).file)}'`].join('\n'));

    const mix = [path.join(folder, 'sound.wav'), path.join(folder, 'voice.wav')].find((file) => fs.existsSync(file));
    const audio = keep && mix ? ['-filter_complex', '[0:v][1:v]overlay=format=auto:shortest=0,format=yuv420p[v];[0:a]volume=0.5[a];[a][2:a]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5[s]', '-map', '[v]', '-map', '[s]']
      : ['-filter_complex', '[0:v][1:v]overlay=format=auto:shortest=0,format=yuv420p[v]', '-map', '[v]', ...(mix ? ['-map', '2:a'] : keep ? ['-map', '0:a'] : [])];
    const out = path.join(folder, 'film.mp4');
    ffmpeg('-i', joined, '-f', 'concat', '-safe', '0', '-i', words, ...(mix ? ['-i', mix] : []), ...audio, '-r', '30', '-t', String(seconds), '-c:v', 'libx264', '-crf', '18', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', out);
    console.log(out);
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
}

// What ffmpeg says about a file. It ends with an error, because there is no output file; that is expected.
function probe(file) {
  try { execFileSync('ffmpeg', ['-hide_banner', '-i', file], { stdio: 'pipe' }); } catch (error) { return String(error.stderr); }
  return '';
}

if (command === 'prompts') prompts();
else await join();
