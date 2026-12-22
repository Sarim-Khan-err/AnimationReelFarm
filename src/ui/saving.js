// The Save video button, and Share on devices that have a share sheet.
import * as reel from '../conductor.js';
import { keepAwake } from './awake.js';
import { $, announceProgress, element, face } from './page.js';
import { wordsFor } from './words.js';

export function startSaving({ what, waiting, say, onStart, onEnd }) {
  const button = $('#save');
  const share = $('#share');
  face(share, 'Share', 'share');
  let job = null; // set while a video is being saved
  let file = null; // the last finished video, kept for Share

  function label() {
    if (job) return;
    const early = waiting(); // waiting for the voice is the better choice, so saving without it is the quiet button
    face(button, early ? 'Save without the voice' : 'Save video', 'download');
    button.classList.toggle('soft', early || document.body.classList.contains('guest'));
  }
  // Nothing that is in the picture may change while the video is being made.
  function lock(on) {
    button.setAttribute('aria-disabled', String(on)); // keep keyboard focus here. The click handler guards against a second save.
    for (const part of ['#swap', '#scenes', '#extras']) $(part).inert = on;
  }
  function forget() {
    file = null;
    share.hidden = true;
  }

  button.addEventListener('click', async () => {
    if (job) return;
    const mine = (job = new AbortController());
    forget();
    onStart();
    lock(true);
    button.textContent = 'Saving, 0%';
    announceProgress('Saving,', 0);
    const letGo = keepAwake();
    let words;
    try {
      const { blob, name } = await reel.saveReel({
        ...what(),
        signal: mine.signal,
        onProgress: (k) => {
          if (job !== mine) return;
          button.textContent = `Saving, ${Math.round(k * 100)}%`;
          announceProgress('Saving,', k);
        },
      });
      if (job !== mine) return;
      file = new File([blob], name, { type: blob.type });
      download(file);
      share.hidden = !(matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] }));
      words = name.endsWith('.webm') ? 'Saved to your downloads as a WebM file.' : 'Saved to your downloads.';
    } catch (error) {
      if (job !== mine) return;
      console.error(error);
      words = wordsFor(error, 'SAVE_FAILED');
    } finally {
      letGo();
    }
    job = null;
    lock(false);
    label();
    say(words);
    await onEnd();
  });

  share.addEventListener('click', () => {
    // Closing the share sheet is a choice, so it shows no message.
    navigator.share({ files: [file] }).catch((error) => error.name !== 'AbortError' && console.error(error));
  });

  return {
    label,
    forget,
    get busy() {
      return job !== null;
    },
    cancel() {
      job?.abort();
      job = null;
      forget();
      lock(false);
      label();
    },
  };
}

function download(file) {
  const url = URL.createObjectURL(file);
  element('a', { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
