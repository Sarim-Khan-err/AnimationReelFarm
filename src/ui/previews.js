// The six small previews. They play the words in the field, do less on a slow device, and hold still when asked to.
import * as reel from '../conductor.js';
import { element, screen, still } from './page.js';

const SOLID = new Set(['toy', 'clay']); // 3D looks load at the first sign of life. Until then they are still pictures
const SLOW = 1000 / 15; // milliseconds. A 3D picture that takes longer is too much for this device
const SIZES = [1, 0.5, 0.25]; // parts of the full drawing size, tried in this order
const PHONE = 1000 / 12; // milliseconds between two pictures of one preview on a phone, to save its battery

// tiles: [{ id, pen }]   board(): the storyboard to play   onSlow(): called once, when 3D stays too slow at every size
export function startPreviews({ tiles, board, onSlow }) {
  const canvas = element('canvas', reel.FRAME);
  const pen = canvas.getContext('2d', { alpha: false });
  const phone = matchMedia('(pointer: coarse)');
  let ready = false; // true when the 3D characters for the words in the field are loaded
  let loading = false;
  let slow = false;
  let began = performance.now();
  let turn = 0;

  for (const tile of tiles.filter(({ id }) => SOLID.has(id))) {
    tile.poster = new Image();
    tile.poster.onload = () => ready || showPoster(tile);
    tile.poster.src = `${import.meta.env.BASE_URL}posters/${tile.id}.webp`;
  }
  const showPoster = ({ pen: small, poster }) => small.drawImage(poster, 0, 0, 270, 360);

  // ---------- loading the 3D looks ----------
  // Their previews keep the last picture until the character for these words is here.
  function wake() {
    ready = false;
    if (loading || slow || !tiles.some(({ id }) => SOLID.has(id))) return;
    loading = true;
    const mine = board();
    reel
      .prepare(mine, [...SOLID])
      .then(() => {
        ready = mine === board();
        again();
      })
      .catch((error) => console.error(error)) // the still pictures stay, and the next sign of life tries again
      .finally(() => {
        loading = false;
        if (mine !== board()) wake();
      });
  }
  for (const kind of ['pointermove', 'pointerdown', 'keydown', 'touchstart'])
    addEventListener(kind, () => board() && !ready && screen() === 'write' && wake(), { passive: true });

  // ---------- can this device keep up? ----------
  let size = 0;
  let times = [];
  let last = 0; // when the drawing of a 3D picture began that is not measured yet
  document.addEventListener('visibilitychange', () => (last = 0)); // the time in another tab does not count
  function measure(took) {
    if (times.push(took) < 5) return;
    const middle = times.slice(2).sort((a, b) => a - b)[1]; // the first two pictures are always slow
    times = [];
    if (middle < SLOW) return (size = SIZES.length); // quick enough, so stop measuring
    if (SIZES[++size]) {
      Object.assign(canvas, { width: reel.FRAME.width * SIZES[size], height: reel.FRAME.height * SIZES[size] });
      return pen.setTransform(SIZES[size], 0, 0, SIZES[size], 0, 0);
    }
    slow = true;
    ready = false;
    tiles.filter((t) => t.poster).forEach(showPoster);
    onSlow();
  }

  // ---------- drawing ----------
  // One preview is drawn in each frame, so six of them cost no more than one. In a hidden tab the browser asks for none.
  let paperFor;
  let drawn = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (last) measure(now - last);
    last = 0;
    if (document.hidden || screen() !== 'write') return;
    if (document.body.classList.contains('guided') && document.body.dataset.current !== 'style') return;
    if (paperFor !== board()) {
      paperFor = board();
      reel.prepare(paperFor).then(again);
    }
    const live = tiles.filter((t) => (ready || !SOLID.has(t.id)) && !(still.matches && t.held));
    if (!live.length || (phone.matches && now - drawn < PHONE / tiles.length)) return;
    const tile = live[turn++ % live.length];
    const { duration } = board();
    const t = still.matches ? Math.min(1.8, duration / 2) : ((performance.now() - began) / 1000) % duration;
    reel.drawFrame(pen, board(), tile.id, t, { small: true });
    tile.pen.drawImage(canvas, 0, -80, 270, 480);
    tile.held = true;
    drawn = now;
    if (tile.id === 'toy' && size < SIZES.length) last = now;
  }
  // Someone who asked for less movement sees one picture of each look. This lets them all be drawn once more.
  const again = () => tiles.forEach((tile) => (tile.held = false));

  return {
    start: () => requestAnimationFrame(frame),
    // From the first second again. Other words can have another 3D character.
    restart() {
      began = performance.now();
      again();
      if (ready) wake();
    },
  };
}
