// On a computer without a good graphics chip, the voice is quicker with several processor cores. docs/speed.md has numbers.
// The browser allows that only for a page that comes with two headers, and public/cores-worker.js adds them.
// They count from the next load. So a first visit loads once more, right away, and only while nothing was touched.
import { canSpeak } from '../conductor.js';

let touched = false;
const EVENTS = ['pointerdown', 'keydown', 'input', 'change'];

export function watchForTouch() {
  for (const kind of EVENTS) addEventListener(kind, () => (touched = true), { once: true, capture: true });
}

export async function allowCores() {
  if (crossOriginIsolated || !isSecureContext || !navigator.serviceWorker) return;
  if ((await canSpeak()).fast) return;
  const isNew = !navigator.serviceWorker.controller; // when it is already at work, loading again would change nothing
  try {
    await navigator.serviceWorker.register(new URL('cores-worker.js', document.baseURI));
    await navigator.serviceWorker.ready;
  } catch {
    return; // the voice still works, with one core
  }
  if (isNew && !touched) location.reload();
}
