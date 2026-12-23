// Screen 1. The script, the six looks and the counter.
import * as reel from '../conductor.js';
import { $, element, screen, show } from './page.js';
import { startPreviews } from './previews.js';

const NAMES = { toy: 'Toy', clay: 'Clay', paper: 'Paper', cartoon: 'Cartoon', stickman: 'Stickman', pixel: 'Pixel' };
export const LOOKS = Object.keys(NAMES)
  .filter(reel.canDraw)
  .map((id) => ({ id, name: NAMES[id] }));
const EXAMPLE =
  'Why does coffee wake you up? All day long, your brain makes a chemical that says you are tired. It fits into tiny locks, like a key. Coffee has a fake key that jams the lock. So your brain never gets the message. But the tired signal is still waiting. When the coffee wears off, it hits you all at once. That is the crash.';
const LIMIT = 180; // seconds

export function startBox({ onMake, onChange, audio }) {
  const field = $('#script');
  let look = LOOKS[0].id;
  let chosen = false; // true once the person has picked a look. Then nothing else may change it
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
    previews.restart();
    const counted = typed ? count(typed, made.seconds) : 'Example shown';
    if (made.seconds > LIMIT && counted !== $('#count').textContent) $('#heard').textContent = counted;
    $('#count').textContent = counted;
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
  $('#example').addEventListener('click', () => {
    setScript(EXAMPLE);
    field.focus();
  });

  // ---------- the looks ----------
  const tiles = LOOKS.map(({ id, name }) => {
    const canvas = element('canvas', { width: 270, height: 360 });
    canvas.setAttribute('aria-hidden', 'true');
    const tile = element('button', { className: 'look', onclick: () => pick(id) }, canvas, element('span', {}, name));
    tile.setAttribute('role', 'radio');
    $('#looks').append(tile);
    return { id, tile, pen: canvas.getContext('2d') };
  });
  function pick(id) {
    if (!LOOKS.some((entry) => entry.id === id)) return;
    look = id;
    chosen = true;
    filming = false;
    mark();
  }
  function useFilm() {
    filming = true;
    mark();
  }
  // One stop for the Tab key, as in any group of round buttons. The arrow keys move inside it.
  function mark() {
    for (const { id, tile } of tiles) {
      tile.setAttribute('aria-checked', String(!filming && id === look));
      tile.tabIndex = id === look ? 0 : -1;
    }
    $('#film')?.setAttribute('aria-pressed', String(filming));
  }
  $('#looks').addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const at = tiles.findIndex((t) => t.id === look);
    const next = tiles[(at + step + tiles.length) % tiles.length];
    pick(next.id);
    next.tile.focus();
  });

  const previews = startPreviews({
    tiles,
    board: () => board,
    onSlow() {
      if (chosen || filming) return;
      look = 'paper';
      mark();
    },
  });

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
      mark();
      refresh();
      previews.start();
    },
    // Back to this screen, with everything kept.
    open() {
      show('write');
      previews.restart();
      field.focus();
    },
    get script() {
      return field.value.trim() || EXAMPLE;
    },
    get look() {
      return look;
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
      previews.restart();
    },
  };
}
