// Screen 1. The script, the counter, and the look that was chosen.
import * as reel from '../conductor.js';
import { $, element, screen, show } from './page.js';

// The names of their categories in the directory.
const NAMES = {
  toy: 'Toy worlds',
  clay: 'Claymation',
  paper: 'Paper cutouts',
  cartoon: 'Cartoons',
  stickman: 'Stickman',
  pixel: 'Pixel art',
};
export const LOOKS = Object.keys(NAMES)
  .filter(reel.canDraw)
  .map((id) => ({ id, name: NAMES[id] }));
const EXAMPLE =
  'Why does coffee wake you up? All day long, your brain makes a chemical that says you are tired. It fits into tiny locks, like a key. Coffee has a fake key that jams the lock. So your brain never gets the message. But the tired signal is still waiting. When the coffee wears off, it hits you all at once. That is the crash.';
const LIMIT = 180; // seconds

export function startBox({ onMake, onChange, audio }) {
  const field = $('#script');
  let look = null; // until somebody chooses a category or a creator
  let from = null; // that choice: { kind, id, look }
  let filming = false; // true while AI video is chosen instead of a look
  let board;
  let clips; // only with the person's own audio
  let better; // pictures that the connected AI chose. They are put in once, so a later swap by the person stays
  let timer;

  // ---------- the words ----------
  function refresh() {
    clearTimeout(timer);
    const typed = field.value.trim();
    const made = reel.makeBoard(typed || EXAMPLE, board, audio());
    ({ board, clips } = made);
    if (better && reel.usePictures(board, better)) better = null;
    const counted = typed ? count(typed, made.seconds) : 'Example shown';
    if (made.seconds > LIMIT && counted !== $('#count').textContent) $('#heard').textContent = counted;
    $('#count').textContent = counted;
    $('#clear').hidden = !typed;
    onChange();
  }
  function count(typed, seconds) {
    if (seconds > LIMIT) return `This is about ${Math.round(seconds / 60)} minutes. The reel will stop at 3 minutes.`;
    const words = typed.split(/\s+/).length;
    return `${words} ${words === 1 ? 'word' : 'words'}, about ${Math.round(seconds)} seconds`;
  }
  function setScript(text) {
    field.value = text;
    refresh();
  }
  field.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(refresh, 250);
  });
  $('#clear').addEventListener('click', () => {
    setScript('');
    field.focus();
  });
  $('#example').addEventListener('click', () => {
    setScript(EXAMPLE);
    field.focus();
  });

  // ---------- the look ----------
  // choice: the category or creator that it belongs to. Somebody who only tries another look beside the finished reel
  // still has that choice when they come back to its look.
  function pick(id, choice = null) {
    if (!LOOKS.some((entry) => entry.id === id)) return;
    if (choice) from = { kind: choice.kind, id: choice.id, look: id };
    look = id;
    filming = false;
    mark();
  }
  function useFilm() {
    filming = true;
    mark();
  }
  function mark() {
    $('#film')?.setAttribute('aria-pressed', String(filming));
    document.dispatchEvent(new Event('stylechosen'));
  }

  $('#make').addEventListener('click', () => {
    refresh();
    onMake();
  });

  return {
    refresh,
    setScript,
    pick,
    useFilm,
    // Someone pressed Create video in the directory. Answers false when the link is damaged.
    async startFrom(hash) {
      const start = await reel.openLink(hash);
      if (!start) return false;
      setScript(start.script);
      pick(start.look);
      return start;
    },
    // They come a little later than the words. A reel that is being made or playing does not change by itself.
    usePictures(found) {
      better = found;
      if (screen() === 'write') refresh();
    },
    begin() {
      refresh();
    },
    // Back to this screen, with everything kept.
    open() {
      show('write');
      field.focus();
    },
    get script() {
      return field.value.trim() || EXAMPLE;
    },
    get look() {
      return look;
    },
    get from() {
      return from?.look === look ? from : null;
    },
    get filming() {
      return filming;
    },
    get board() {
      return board;
    },
    get clips() {
      return clips;
    },
    // A slow voice can shorten the preview. Preserve edits on either side of the cutoff.
    draft(preview) {
      if (preview.scenes.length >= board.scenes.length) return preview;
      const scenes = [...preview.scenes, ...board.scenes.slice(preview.scenes.length)];
      return reel.makeBoard(field.value.trim() || EXAMPLE, { scenes }, audio()).board;
    },
    // A reel that was made keeps its own storyboard. The box continues from it, so swapped pictures stay.
    set board(next) {
      board = next;
    },
  };
}
