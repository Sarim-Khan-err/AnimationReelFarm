// Reads the lines of a script aloud and writes down when every word and every mouth shape happens.
//   node engine/voice/voice.mjs examples/my-video
// In:  <folder>/script.json   Out: <folder>/voice.wav and <folder>/timing.json
// The voice is Kokoro-82M (Apache 2.0) through HeadTTS (MIT). It runs on this computer. The first run
// downloads the model (93 MB) and half a megabyte per voice. Words and mouths come from the model itself.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MODEL = 'met4citizen/Kokoro-82M-v1.0-ONNX-HeadTTS';
const REVISION = 'e59760823f255b42c54038c6f274c32bfe9b0fa0';
const RATE = 24000;

// The names on the right are the mouth drawings A to H and X, as Rhubarb Lip Sync calls them.
const SHAPE = {
  PP: 'A', FF: 'G', SS: 'B', DD: 'B', nn: 'B', CH: 'B', kk: 'B', TH: 'H', RR: 'E',
  I: 'B', E: 'C', aa: 'D', O: 'E', U: 'F', sil: 'X',
};

async function getVoice(name, folder) {
  if (!/^[a-z]{2}_[a-z]+$/.test(name)) throw new Error(`"${name}" is not the name of a voice`);
  const file = path.join(folder, `${name}.bin`);
  if (fs.existsSync(file)) return;
  fs.mkdirSync(folder, { recursive: true });
  const reply = await fetch(`https://huggingface.co/${MODEL}/resolve/${REVISION}/voices/${name}.bin`);
  if (!reply.ok) throw new Error(`There is no voice "${name}" (${reply.status})`);
  fs.writeFileSync(file, Buffer.from(await reply.arrayBuffer()));
}

function startSpeaker(voices, folder) {
  const home = path.dirname(createRequire(import.meta.url).resolve('@met4citizen/headtts'));
  const worker = new Worker(path.join(home, 'worker-tts.mjs'));
  const waiting = new Map();
  let next = 0;
  const ready = new Promise((good, bad) => {
    worker.on('error', bad);
    worker.on('message', (m) => {
      if (m.type === 'ready') return good();
      const job = waiting.get(m.ref);
      if (!job) return;
      waiting.delete(m.ref);
      if (m.type === 'error') job.bad(new Error(m.data.error));
      else job.good(m.data);
    });
  });
  worker.postMessage({
    type: 'connect',
    data: {
      // HeadTTS leaves an empty folder with this name inside itself, so point it to the real one.
      transformersModule: import.meta.resolve('@huggingface/transformers'), model: MODEL, dtype: 'q8', device: 'cpu',
      styleDim: 256, frameRate: 40, audioSampleRate: RATE, languages: ['en-us'], voices,
      dictionaryPath: path.join(home, '..', 'dictionaries'), voicePath: folder, deltaStart: -10, deltaEnd: 0, trace: 0,
    },
  });
  return {
    ready,
    say: (input, voice, speed) =>
      new Promise((good, bad) => {
        const id = ++next;
        waiting.set(id, { good, bad });
        worker.postMessage({ type: 'synthesize', id, data: { input, voice, speed, language: 'en-us', audioEncoding: 'pcm' } });
      }),
    stop: () => worker.terminate(),
  };
}

export function writeWav(file, samples, rate) {
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + samples.length * 2, 4); head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22); head.writeUInt32LE(rate, 24);
  head.writeUInt32LE(rate * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34);
  head.write('data', 36); head.writeUInt32LE(samples.length * 2, 40);
  fs.writeFileSync(file, Buffer.concat([head, Buffer.from(samples.buffer, samples.byteOffset, samples.length * 2)]));
}

const round = (n) => Math.round(n * 1000) / 1000;

// Changes when the script changes, so that make.mjs knows when the voice is out of date
export const mark = (folder) => crypto.createHash('sha1').update(fs.readFileSync(path.join(folder, 'script.json'))).digest('hex').slice(0, 12);

export async function speak(folder) {
  const script = JSON.parse(fs.readFileSync(path.join(folder, 'script.json'), 'utf8'));
  const cast = script.cast ?? {};
  const voiceOf = (line) => cast[line.who]?.voice ?? script.voice ?? 'af_bella';
  const voices = [...new Set(script.lines.filter((l) => l.say).map(voiceOf))];
  const store = path.join(HERE, 'voices');
  for (const name of voices) await getVoice(name, store);
  const speaker = startSpeaker(voices, store);
  await speaker.ready;

  const parts = [], lines = [], words = [], mouths = [];
  let now = 0; // seconds
  const quiet = (seconds) => { parts.push(new Int16Array(Math.round(seconds * RATE))); now += Math.round(seconds * RATE) / RATE; };
  quiet(script.start ?? 0.15);
  for (const [i, line] of script.lines.entries()) {
    if (line.before) quiet(line.before);
    const from = now;
    if (line.say) {
      const said = await speaker.say(line.say, voiceOf(line), line.speed ?? script.speed ?? 1);
      // The model puts about a quarter of a second of silence around every line. Cut it, so that the script sets the pauses.
      const whole = new Int16Array(said.audio), lead = Math.max(0, said.wtimes[0] / 1000 - 0.05);
      const tail = Math.min(whole.length / RATE, (said.wtimes.at(-1) + said.wdurations.at(-1)) / 1000 + 0.12);
      const pcm = whole.slice(Math.round(lead * RATE), Math.round(tail * RATE)), shift = from - lead;
      for (const [k, text] of said.words.entries()) {
        const clean = text.trim();
        if (!clean) continue;
        if (!/[\p{L}\p{N}]/u.test(clean) && words.length) { words.at(-1).text += clean; continue; }
        const start = shift + said.wtimes[k] / 1000;
        words.push({ text: clean, start: round(start), end: round(start + said.wdurations[k] / 1000), line: i, who: line.who ?? null });
      }
      for (const [k, name] of said.visemes.entries()) {
        const start = shift + said.vtimes[k] / 1000;
        mouths.push({ shape: SHAPE[name] ?? 'B', start: round(start), end: round(start + said.vdurations[k] / 1000), who: line.who ?? null });
      }
      parts.push(pcm);
      now += pcm.length / RATE;
    }
    lines.push({ id: line.id ?? String(i + 1), who: line.who ?? null, say: line.say ?? '', start: round(from), end: round(now) });
    quiet(line.after ?? script.gap ?? 0.2);
  }
  quiet(script.end ?? 0.5);
  await speaker.stop();

  const all = new Int16Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { all.set(p, at); at += p.length; }
  writeWav(path.join(folder, 'voice.wav'), all, RATE);
  const timing = { script: mark(folder), duration: round(now), lines, words, mouths };
  fs.writeFileSync(path.join(folder, 'timing.json'), JSON.stringify(timing, null, 1));
  return timing;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) { console.error('Usage: node engine/voice/voice.mjs <folder with script.json>'); process.exit(1); }
  const timing = await speak(path.resolve(process.argv[2]));
  const count = timing.words.length, spoken = timing.lines.reduce((s, l) => s + (l.say ? l.end - l.start : 0), 0);
  console.log(`${timing.duration} s, ${count} words, ${Math.round((count / spoken) * 60)} words a minute while speaking`);
}
