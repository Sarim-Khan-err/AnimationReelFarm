// Plays a script in the category's own look. It holds still when asked to, and rests when out of sight.
import * as reel from '../conductor.js';
import { $, still } from './page.js';

const FONTS = ['90px "Patrick Hand"', '800 90px Gabarito', '60px Silkscreen']; // the reels draw with these
const GAP = 1000 / 31; // milliseconds. The reels have 30 pictures a second, also on a faster screen

export async function startPreview({ look }) {
  const canvas = $('#preview');
  const button = $('#play');
  const pen = canvas.getContext('2d', { alpha: false });
  pen.scale(canvas.width / reel.FRAME.width, canvas.height / reel.FRAME.height);
  await Promise.allSettled(FONTS.map((font) => document.fonts.load(font)));

  let board;
  let playing = !still.matches;
  let at = 0; // seconds
  let last = 0;
  let seen = true;
  new IntersectionObserver(([entry]) => (seen = entry.isIntersecting)).observe(canvas);

  const paint = () => reel.drawFrame(pen, board, look, at);
  function frame(now) {
    requestAnimationFrame(frame);
    if (now - last < GAP) return;
    const passed = Math.min(now - last, 100) / 1000; // after a pause in another tab, go on from the same picture
    last = now;
    if (!playing || !board || !seen || document.hidden) return;
    at = (at + passed) % board.duration;
    paint();
  }
  function mark() {
    button.dataset.playing = String(playing);
    button.setAttribute('aria-label', playing ? 'Pause the preview' : 'Play the preview');
  }
  button.addEventListener('click', () => {
    playing = !playing;
    mark();
  });
  mark();
  requestAnimationFrame(frame);

  lean();

  let turn = 0;
  return {
    async show(next) {
      const mine = ++turn;
      await reel.prepare(next, [look]);
      if (mine !== turn) return; // newer words came in the meantime
      board = next;
      at = playing ? 0 : Math.min(1.8, board.duration / 2);
      paint();
      $('.screen').dataset.live = ''; // it fades in over the still picture
    },
  };
}

// With a mouse, the phone leans a little towards the pointer.
const MOST = 7; // degrees
function lean() {
  const stage = $('.screen');
  const set = (x, y) => {
    stage.style.setProperty('--lean-x', `${x.toFixed(2)}deg`);
    stage.style.setProperty('--lean-y', `${y.toFixed(2)}deg`);
  };
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || still.matches) return;
    const { left, top, width, height } = stage.getBoundingClientRect();
    stage.classList.add('leaning');
    set((0.5 - (e.clientY - top) / height) * MOST, ((e.clientX - left) / width - 0.5) * MOST);
  });
  stage.addEventListener('pointerleave', () => {
    stage.classList.remove('leaning');
    set(0, 0);
  });
}
