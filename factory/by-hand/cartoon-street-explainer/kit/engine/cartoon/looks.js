// The page around the picture, and the captions that belong to it. Pass a look to show(): look: LOOKS.painted.captions
import { box, shape } from './draw.js';

export const LOOKS = {
  // Painted sets, outlined characters, big captions in the sky
  painted: { captions: { y: 330, size: 92, most: 4 } },
  // Flat shapes, a yellow title, a yellow box behind the word that is spoken
  flat: { title: { y: 236, size: 104, colour: '#ffd23e', edge: '#16151a', thick: 22 }, captions: { y: 1440, size: 76, most: 4, box: '#ffd23e', edge: '#16151a', thick: 18 } },
  // A white strip with the question in black, all the time. Thin limbs, round white heads
  strip: { title: { strip: 250, size: 74, colour: '#101010', thick: 0 }, captions: { y: 1480, size: 70, most: 3, edge: '#101010', thick: 16 } },
  // A black page, the question in white, a square picture in the middle
  template: { page: '#0c0c0e', title: { y: 268, size: 72, colour: '#ffffff', thick: 0 }, window: [60, 440, 960, 960, 28], captions: { y: 1500, size: 70, most: 4, thick: 0, light: '#ffd23e' } },
  // Aged paper, dark words, no outline around the letters
  paper: { title: { y: 210, size: 74, colour: '#4a2f18', thick: 0 }, captions: { y: 1540, size: 64, most: 5, colour: '#4a2f18', light: '#a4501c', thick: 0 } },
};

// The title. One or two lines: write the break yourself with \n
export function title(stage, look, text) {
  const o = look.title, lines = text.split('\n'), c = stage.ctx, size = o.size;
  if (!o) return;
  if (o.strip) { c.fillStyle = '#ffffff'; c.fillRect(0, 0, stage.W, o.strip + size * 1.1 * (lines.length - 1) + 40); }
  const y = o.strip ? o.strip - size * 0.55 : o.y;
  lines.forEach((line, i) => stage.drawText(line, stage.W / 2, y + i * size * 1.12, { size, weight: 800, family: o.family ?? 'Gabarito', align: 'center', baseline: 'middle', color: o.colour, strokeColor: o.thick ? o.edge : null, strokeWidth: o.thick, role: 'title' }));
}

// Draws inside the window of the template look. Inside, (0, 0) is the top left corner of a square of 1080 x 1080
export function inWindow(c, look, draw) {
  const [x, y, w, h, r] = look.window;
  c.fillStyle = look.page; c.fillRect(0, 0, 1080, 1920);
  c.save(); c.clip(box(x, y, w, h, r)); c.translate(x, y); c.scale(w / 1080, w / 1080); draw(c); c.restore();
}

// A number that counts up to its value and then rests: "8,000 a day"
export function counter(stage, t, at, { from = 0, to, x = 540, y, size = 190, before = '', after = '', long = 0.9, colour = '#ffd23e', edge = '#16151a' }) {
  if (t < at) return;
  const k = Math.min(1, (t - at) / long), now = Math.round(from + (to - from) * (1 - (1 - k) ** 3));
  stage.drawText(`${before}${now.toLocaleString('en-US')}${after}`, x, y, { size: size * (1 + 0.06 * Math.sin(k * Math.PI)), weight: 900, family: 'Gabarito', align: 'center', baseline: 'middle', color: colour, strokeColor: edge, strokeWidth: size * 0.14, role: 'title' });
}

// A speech balloon. tip: where the voice comes from
export function balloon(c, x, y, w, h, tip, { fill = '#ffffff', ink = '#3a2015', line = 9 } = {}) {
  const p = new Path2D(), below = tip[1] > y, base = below ? y + h / 2 : y - h / 2;
  p.moveTo(x - 34, base); p.lineTo(...tip); p.lineTo(x + 26, base);
  shape(c, box(x - w / 2, y - h / 2, w, h, Math.min(w, h) * 0.36), fill, ink, line);
  shape(c, p, fill, ink, line);
  c.fillStyle = fill; c.fillRect(x - 33, base - (below ? line * 1.2 : -line * 0.2), 58, line);
}
