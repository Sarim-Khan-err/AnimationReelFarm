// Voices from the free Voicebox app, through the small helper in local/server.mjs.
// Used only when the page runs on the person's own computer. On the website this asks nothing.
const home = () => ['localhost', '127.0.0.1'].includes(location.hostname);

export async function voicesLocal() {
  if (!home()) return [];
  try {
    const { voices } = await (await fetch('/local/status')).json();
    return voices.map((v) => ({ kind: 'local', id: v.id, name: `${v.name} (Voicebox)` }));
  } catch {
    return [];
  }
}
export async function speakLocal({ text, voice, signal }) {
  const answer = await fetch('/local/voice', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text, voice }),
    signal,
  });
  // 502 is closed. Any other number is Voicebox itself saying no, for example because this voice is not downloaded in it.
  if (!answer.ok) {
    const { error } = await answer.json();
    throw Object.assign(new Error(error), answer.status === 502 ? { code: 'VOICEBOX_CLOSED' } : {});
  }
  const audio = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(await answer.arrayBuffer());
  return { audio, words: [] };
}
