// The voice library gives up after 10 seconds without news. After the download, a slow computer needs longer than
// that to start the voice. So while it is quiet, the last news is repeated, until nothing has moved for three minutes.
const EVERY = 5000;
const LIMIT = 180_000;

export async function connectPatiently(tts, onProgress) {
  let news = { loaded: 0, total: 0 };
  let moved = performance.now();
  // In a background worker, because browsers slow the timers of a hidden tab down, and people do look elsewhere.
  const code = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${EVERY})`]));
  const clock = new Worker(code);
  clock.onmessage = () => {
    if (performance.now() - moved < LIMIT) tts.ww?.onmessage({ data: { type: 'progress', data: news } });
  };
  try {
    await tts.connect(null, (e) => {
      if (e.loaded !== news.loaded) moved = performance.now();
      news = { loaded: e.loaded, total: e.total };
      onProgress(e);
    });
  } finally {
    clock.terminate();
    URL.revokeObjectURL(code);
  }
}
