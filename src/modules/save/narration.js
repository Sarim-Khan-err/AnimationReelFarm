// Render only the voice. Keep the same lead-in, pauses and trailing silence as the video.
const RATE = 48000;

export async function narration(board, clips) {
  if (!clips?.length) throw new Error('There is no narration to save.');
  const ctx = new OfflineAudioContext(1, Math.ceil(board.duration * RATE), RATE);
  for (const [i, { speakAt }] of board.scenes.entries()) {
    const audio = clips[i]?.audio;
    if (!audio || speakAt >= board.duration) continue;
    const source = ctx.createBufferSource();
    source.buffer = audio;
    source.connect(ctx.destination);
    source.start(Math.max(0, speakAt));
  }
  const rendered = await ctx.startRendering();
  return wav(rendered.getChannelData(0));
}

function wav(samples) {
  const size = samples.length * 2;
  const data = new DataView(new ArrayBuffer(44 + size));
  const tag = (offset, name) => {
    for (let i = 0; i < name.length; i++) data.setUint8(offset + i, name.charCodeAt(i));
  };
  tag(0, 'RIFF');
  data.setUint32(4, size + 36, true);
  tag(8, 'WAVEfmt ');
  data.setUint32(16, 16, true);
  data.setUint16(20, 1, true); // PCM
  data.setUint16(22, 1, true); // mono
  data.setUint32(24, RATE, true);
  data.setUint32(28, RATE * 2, true);
  data.setUint16(32, 2, true);
  data.setUint16(34, 16, true);
  tag(36, 'data');
  data.setUint32(40, size, true);

  // Lower the whole track only when a peak would clip, preserving relative levels between lines.
  let peak = 1;
  for (let i = 0; i < samples.length; i++) {
    if (Number.isFinite(samples[i])) peak = Math.max(peak, Math.abs(samples[i]));
  }
  const gain = 32767 / peak;
  for (let i = 0; i < samples.length; i++) data.setInt16(44 + 2 * i, Math.round(samples[i] * gain), true);
  return new Blob([data], { type: 'audio/wav' });
}
