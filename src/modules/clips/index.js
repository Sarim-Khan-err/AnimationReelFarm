// Job: turn descriptions into short AI video clips, made by ImagineArt with the person's own key.
// price      In: { seconds: [4, 3, ...] }                          Out: { credits, dollars }   free to ask, no key needed
// makeClips  In: { shots: [{ prompt, seconds }], key, onProgress(0..1), signal }   Out: [Blob]   this spends credits
//            Fails with the code KEY_REFUSED, NO_CREDITS or FILM_FAILED
// unmade     In: { shots }   Out: the shots that are not finished yet, so the price counts only those
// planShots  In: { lines, title, style }   Out: shots. See shots.js
// openFilm   In: [Blob]   Out: { frame(shot, t) => Promise<picture>, close() }
// It uses ImagineArt's official SDK. The key is passed in for each call and is never kept or written anywhere.
import { lengthOf } from './shots.js';
export { FILM_STYLES, planShots } from './shots.js';

const MODEL = 'minimax-h3-turbo';
const SIZE = '768P';
const DOLLARS = 0.003; // for one credit, from the SDK's README

export async function price({ seconds, signal }) {
  if (!seconds.length) return { credits: 0, dollars: 0 };
  const answer = await fetch('https://api.imagine.art/v1/cost', { signal });
  if (!answer.ok) throw new Error('ImagineArt did not give a price');
  const table = (await answer.json()).data['video/generate'][MODEL];
  const each = table.base * table.factors.resolution.values[SIZE];
  const credits = seconds.reduce((sum, s) => sum + each * lengthOf(s), 0);
  if (!Number.isFinite(credits) || credits <= 0) throw new Error('Invalid price');
  return { credits, dollars: credits * DOLLARS };
}

const made = new Map(); // accepted jobs stay here, including those still waiting for a result
const nameOf = ({ prompt, seconds }) => `${lengthOf(seconds)}/${prompt}`;
const unique = (shots) => new Map(shots.map((shot) => [nameOf(shot), shot]));
export const unmade = ({ shots }) => [...unique(shots).values()].filter((shot) => !made.has(nameOf(shot)));

// Our own error with a short code. ImagineArt's error is left behind, because it can hold the request and the key.
const CODES = { 401: 'KEY_REFUSED', 403: 'KEY_REFUSED', 402: 'NO_CREDITS' };
function coded(error) {
  const code = CODES[error?.status] ?? 'FILM_FAILED';
  return Object.assign(new Error(`ImagineArt stopped: ${code}`), { code });
}

export async function makeClips({ shots, key, onProgress = () => {}, signal }) {
  const { Imagine, GenerationFailedError } = await import('@imagineartofficial/sdk');
  const imagine = new Imagine({ apiKey: key });
  const requests = unique(shots);
  let done = 0;
  const one = async (id, { prompt, seconds }) => {
    if (!made.has(id)) {
      const input = {
        prompt,
        duration: lengthOf(seconds),
        resolution: SIZE,
        aspect_ratio: '9:16',
        generate_audio: false,
      };
      const job = await imagine.video.generate({ model: MODEL, input }, { signal, wait: false });
      if (!job.id) throw new Error('Missing job');
      made.set(id, { job: job.id });
    }
    const clip = made.get(id);
    if (!clip.blob) {
      // A lost connection during polling or download must never start a second paid generation.
      try {
        const result = await imagine.generations.wait(clip.job, { signal, pollIntervalMs: 5000 });
        const url = result.videos?.[0]?.url;
        if (!url) throw new Error('Missing video');
        const response = await fetch(url, { signal, credentials: 'omit' });
        if (!response.ok) throw new Error('Download failed');
        const blob = await response.blob();
        if (!blob.size) throw new Error('Empty video');
        clip.blob = blob;
      } catch (error) {
        if (error instanceof GenerationFailedError) made.delete(id); // confirmed failed by ImagineArt
        throw error;
      }
    }
    done += shots.filter((s) => nameOf(s) === id).length;
    onProgress(done / shots.length);
  };
  // Keep finished jobs, but don't start a new batch after an error.
  const queue = requests.entries();
  let failure;
  const work = async () => {
    for (const [id, shot] of queue) {
      if (failure || signal?.aborted) return;
      try {
        await one(id, shot);
      } catch (error) {
        failure ??= coded(error);
      }
    }
  };
  await Promise.all([work(), work(), work()]);
  signal?.throwIfAborted();
  if (failure) throw failure;
  return shots.map((shot) => made.get(nameOf(shot)).blob);
}

// Reads exact frames out of the clips with Mediabunny (MPL-2.0). A shot that ends early holds its last frame.
export async function openFilm(blobs) {
  const { ALL_FORMATS, BlobSource, CanvasSink, Input } = await import('mediabunny');
  const reels = await Promise.all(
    blobs.map(async (blob) => {
      const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(blob) });
      const track = await input.getPrimaryVideoTrack();
      const from = await track.getFirstTimestamp();
      const to = await track.computeDuration();
      const sink = new CanvasSink(track, { width: 1080, height: 1920, fit: 'cover', poolSize: 2 });
      return { input, sink, from, to };
    }),
  );
  return {
    async frame(shot, t) {
      const r = reels[shot];
      const at = Math.min(r.from + t, r.to - 0.05);
      return (await r.sink.getCanvas(at))?.canvas;
    },
    close: () => reels.forEach((r) => r.input.dispose()),
  };
}
