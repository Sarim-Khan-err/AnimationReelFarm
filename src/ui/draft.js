// Keeps what somebody was writing when they look around in the directory, and brings it back when they return.
import * as reel from '../conductor.js';
import { $ } from './page.js';

export function startDraft({ box, music, resume }) {
  const work = resume && reel.draft();
  if (work) {
    box.setScript(work.script);
    if (work.look) box.pick(work.look, work.from);
    music.restore(work.mood);
  }
  addEventListener('pagehide', () => {
    if (document.body.classList.contains('guest')) return; // somebody else's reel
    reel.keepDraft({ script: $('#script').value.trim(), look: box.look, mood: music.mood, from: box.from });
  });
}
