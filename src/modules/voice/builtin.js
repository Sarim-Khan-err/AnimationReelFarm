// The voice inside the page: Kokoro (Apache-2.0) through HeadTTS (MIT).
// The model comes from Hugging Face the first time and stays in the browser. The words never leave the device.
import { HeadTTS } from '@met4citizen/headtts/modules/headtts.mjs';
import modelLibrary from './model-library.js?url&no-inline';
import { mouthOf } from './mouth.js';
import { connectPatiently } from './patience.js';
import { downloadProgress } from './progress.js';

let engine;
let current;
let listener = () => {}; // the last caller, so that someone who starts again during the download still sees it move
const here = (path) => new URL(`headtts/${path}`, document.baseURI).href; // filled by scripts/copy-voice.mjs

async function start(voice, fast) {
  const tts = new HeadTTS({
    // The library tries WebGPU whenever the browser has it, even on a computer with no chip for it. It then downloads
    // a voice that cannot start, and after that the right one. So it only hears about WebGPU when that will work.
    endpoints: fast ? ['webgpu', 'wasm'] : ['wasm'],
    dtypeWebgpu: 'q8f16', // 86 MB
    dtypeWasm: 'uint8', // 178 MB
    languages: ['en-us'],
    voices: [voice],
    audioCtx: new AudioContext(),
    workerModule: here('modules/worker-tts.mjs'),
    dictionaryURL: here('dictionaries/'),
    transformersModule: new URL(modelLibrary, document.baseURI).href,
  });
  await connectPatiently(
    tts,
    downloadProgress((k) => listener(k)),
  );
  return tts;
}

// Returns a function that reads one line.
export async function open({ voice, fast, onProgress, signal }) {
  listener = onProgress;
  engine ??= start(voice, fast).catch((error) => {
    engine = undefined; // so the next press tries again
    throw error;
  });
  const tts = await engine;
  signal?.throwIfAborted();
  if (current !== voice) {
    await tts.setup({ voice, language: 'en-us', speed: 1.05, audioEncoding: 'wav' });
    current = voice;
  }
  return async (text) => {
    const messages = await tts.synthesize({ input: text });
    const parts = messages.filter((m) => m.type === 'audio').map((m) => m.data);
    if (!parts.length)
      throw new Error(messages.find((m) => m.type === 'error')?.data?.error ?? 'The voice said nothing');
    return join(parts);
  };
}
function join(parts) {
  const rate = parts[0].audio.sampleRate;
  const audio = new AudioBuffer({
    length: parts.reduce((n, p) => n + p.audio.length, 0),
    sampleRate: rate,
    numberOfChannels: 1,
  });
  const words = [];
  const mouth = [];
  let at = 0;
  for (const p of parts) {
    audio.copyToChannel(p.audio.getChannelData(0), 0, at);
    p.words.forEach((text, i) => {
      const start = at / rate + p.wtimes[i] / 1000;
      words.push({ text: text.trim(), start, end: start + p.wdurations[i] / 1000 });
    });
    mouth.push(...mouthOf(p, at / rate));
    at += p.audio.length;
  }
  return { audio, words, mouth };
}
