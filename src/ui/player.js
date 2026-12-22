// Plays the sound of a reel and knows which moment to show.
// The clock runs even when the browser holds the sound back until the first click, as it does when a link opens.
export function makePlayer({ onSound }) {
  let context;
  let sound;
  let source;
  let from = 0; // where the reel was when the clock started, in seconds
  let since = null; // when the clock started, or null while paused
  let turn = 0;

  const now = () => performance.now() / 1000;
  const time = () => (since === null ? from : from + now() - since);
  function hush() {
    source?.stop();
    source = undefined;
  }
  function sing() {
    hush();
    if (!sound || since === null || context?.state !== 'running' || time() >= sound.duration) return;
    source = context.createBufferSource();
    source.buffer = sound;
    source.connect(context.destination);
    source.start(0, time());
  }
  const wake = () => context?.state === 'suspended' && context.resume().catch(() => {});
  for (const kind of ['pointerdown', 'keydown']) addEventListener(kind, wake, { passive: true });

  return {
    time,
    get playing() {
      return since !== null;
    },
    get silent() {
      return context?.state !== 'running';
    },
    // Call this inside a click. Browsers allow sound only after one.
    open() {
      if (!context) {
        context = new AudioContext();
        context.onstatechange = () => {
          sing();
          if (context?.state === 'running') onSound();
        };
      }
      wake();
    },
    // Changes the sound and keeps the place. When two changes overlap, the last one wins.
    async load(making) {
      const mine = ++turn;
      const made = await making;
      if (mine !== turn) return false;
      sound = made;
      sing();
      return true;
    },
    play(at = time()) {
      from = Math.max(0, at);
      since = now();
      sing();
    },
    pause(at = time()) {
      from = at;
      since = null;
      hush();
    },
    // Gives the memory back.
    close() {
      turn++;
      hush();
      context?.close();
      context = sound = undefined;
      since = null;
      from = 0;
    },
  };
}
