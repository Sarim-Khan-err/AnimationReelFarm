// Job: turn frames and sound into a video file, on this device.
// In:  { seconds, width, height, fps, audio: AudioBuffer, drawFrame(ctx, t) (may be async), onProgress(0..1), signal }
// Out: { blob, extension }   'mp4', or 'webm' in a browser that cannot make an MP4. Fails with NO_ENCODER when it can make neither
// It does not know what a script, a look or a storyboard is.
import {
  AudioBufferSource,
  BufferTarget,
  canEncodeAudio,
  canEncodeVideo,
  CanvasSource,
  Mp4OutputFormat,
  Output,
  WebMOutputFormat,
} from 'mediabunny';

const VIDEO_BITRATE = 6_000_000;
const AUDIO_BITRATE = 128_000;

// The first kind that this browser can make. MP4 plays everywhere, so it comes first.
async function chooseKind(size) {
  const can = (codec) => canEncodeVideo(codec, { ...size, bitrate: VIDEO_BITRATE });
  if (await can('avc')) {
    // Only for browsers without their own AAC encoder, such as Chrome on Linux and Firefox.
    if (!(await canEncodeAudio('aac'))) (await import('@mediabunny/aac-encoder')).registerAacEncoder();
    return { video: 'avc', audio: 'aac', format: new Mp4OutputFormat({ fastStart: 'in-memory' }) };
  }
  if ((await can('vp9')) && (await canEncodeAudio('opus')))
    return { video: 'vp9', audio: 'opus', format: new WebMOutputFormat() };
  throw Object.assign(new Error('This browser has no video encoder'), { code: 'NO_ENCODER' });
}

export async function saveVideo({ seconds, width, height, fps, audio, drawFrame, onProgress = () => {}, signal }) {
  const kind = await chooseKind({ width, height });
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d', { alpha: false });
  const target = new BufferTarget();
  const output = new Output({ format: kind.format, target });
  const picture = new CanvasSource(canvas, { codec: kind.video, bitrate: VIDEO_BITRATE, keyFrameInterval: 2 });
  const sound = new AudioBufferSource({ codec: kind.audio, bitrate: AUDIO_BITRATE });
  output.addVideoTrack(picture, { frameRate: fps });
  output.addAudioTrack(sound);
  try {
    await output.start();
    await sound.add(audio);
    sound.close();
    const frames = Math.round(seconds * fps);
    for (let i = 0; i < frames; i++) {
      signal?.throwIfAborted();
      await drawFrame(ctx, i / fps);
      await picture.add(i / fps, 1 / fps);
      if (i % 15 === 0) onProgress(i / frames);
    }
    await output.finalize();
  } catch (error) {
    await output.cancel().catch(() => {}); // gives the encoders and the memory back
    throw error;
  }
  const { mimeType, fileExtension } = kind.format;
  return { blob: new Blob([target.buffer], { type: mimeType }), extension: fileExtension.slice(1) };
}
