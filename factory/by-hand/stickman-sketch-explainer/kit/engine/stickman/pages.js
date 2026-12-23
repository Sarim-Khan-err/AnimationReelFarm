// What the drawing is on. Each page is made once and does not shake: only the ink does.
import { createRng } from '/core/runtime/motion.js';
import { Ink, box, draw, line, pen } from './ink.js';

function once(draws) { const e = document.createElement('canvas'); e.width = 1080; e.height = 1920; draws(e.getContext('2d')); return e; }
function grain(c, seed, dark, light, many = 5200) { const rng = createRng(seed); for (let i = 0; i < many; i++) { c.fillStyle = rng() < 0.6 ? dark : light; const s = 1 + rng() * 2; c.fillRect(rng() * 1080, rng() * 1920, s * (1 + rng() * 3), s); } }

// Cream paper with blue squares, a red margin line and two punched holes
export function squared({ colour = '#fcf8ed', lines = '#a9c6d8', margin = '#e08d86', gap = 60, holes = true } = {}) {
  return once((c) => {
    c.fillStyle = colour; c.fillRect(0, 0, 1080, 1920);
    c.strokeStyle = lines; c.globalAlpha = 0.5; c.lineWidth = 2.2;
    for (let x = gap / 2; x < 1080; x += gap) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 2, 1920); c.stroke(); }
    for (let y = gap / 2; y < 1920; y += gap) { c.beginPath(); c.moveTo(0, y); c.lineTo(1080, y + 1.5); c.stroke(); }
    c.globalAlpha = 0.6; if (margin) { c.strokeStyle = margin; c.lineWidth = 3; c.beginPath(); c.moveTo(90, 0); c.lineTo(92, 1920); c.stroke(); }
    c.globalAlpha = 1; grain(c, 4, '#8a7a5a14', '#ffffff40');
    if (holes) for (const y of [560, 1360]) { c.fillStyle = '#d9cfb8'; c.beginPath(); c.arc(42, y, 19, 0, 7); c.fill(); c.strokeStyle = '#00000022'; c.lineWidth = 3; c.beginPath(); c.arc(42, y + 1, 19, 3.4, 6.1); c.stroke(); }
    const g = c.createLinearGradient(0, 0, 1080, 1920); g.addColorStop(0, '#ffffff22'); g.addColorStop(1, '#7a5a2a1c'); c.fillStyle = g; c.fillRect(0, 0, 1080, 1920);
  });
}
// Black page. The grid is drawn by grid(), because in this look it shakes too
export const night = () => once((c) => { c.fillStyle = '#0d0d0f'; c.fillRect(0, 0, 1080, 1920); });
export function grid(c, { colour = '#ffffff', alpha = 0.2, gap = 135 } = {}) {
  for (let x = gap / 2; x < 1080; x += gap) draw(c, line([x, -20], [x, 1940]), { ink: colour, width: 3, alpha, seed: x, shake: 3.4 });
  for (let y = gap / 2; y < 1920; y += gap) draw(c, line([-20, y], [1100, y]), { ink: colour, width: 3, alpha, seed: y + 3, shake: 3.4 });
}
// A pastel room for figures with thin limbs: wall, floor, skirting board, all with shaking edges
export function room(c, { wall = '#cfe3ee', floor = '#e9d3b4', edge = 1290, ink = '#191919' } = {}) {
  c.fillStyle = wall; c.fillRect(0, 0, 1080, 1920); c.fillStyle = floor; c.fillRect(0, edge, 1080, 1920 - edge);
  draw(c, line([-20, edge], [1100, edge]), { ink, width: 8, seed: 5 }); draw(c, line([-20, edge - 38], [1100, edge - 38]), { ink, width: 5, seed: 6 });
}
// A white strip with a title in capital letters at the top
export function strip(stage, text, { size = 84, height = 300, ink = '#191919' } = {}) {
  const c = stage.ctx, lines = text.split('\n'); c.fillStyle = '#ffffff'; c.fillRect(0, 0, 1080, height); draw(c, line([-20, height], [1100, height]), { ink, width: 8, seed: 8 });
  lines.forEach((l, i) => word(stage, l.toUpperCase(), 540, height / 2 + 50 + (i - (lines.length - 1) / 2) * size, { size, colour: ink, seed: i }));
}
// Handwriting that shakes with the drawings
export function word(stage, text, x, y, { size = 92, colour = '#191919', seed = 1, alpha = 1, turn = 0, align = 'center', role } = {}) {
  const c = stage.ctx, r = createRng(seed * 31 + (pen.n % 4) * 7);
  c.save(); c.translate(x + (r() - 0.5) * 3 * pen.shake, y + (r() - 0.5) * 3 * pen.shake); c.rotate(turn + (r() - 0.5) * 0.008 * pen.shake);
  stage.drawText(text, 0, 0, { size, weight: 400, family: '"Patrick Hand"', align, baseline: 'middle', color: colour, alpha, role }); c.restore();
}
// Marks: a red cross, an underline, an arrow, a circle around something
export const cross = (c, x, y, size, k, colour = '#cf3032') => draw(c, new Ink().moveTo(x - size, y - size).lineTo(x + size, y + size).moveTo(x + size, y - size).lineTo(x - size, y + size), { ink: colour, width: 18, k, seed: 71 });
export const circle = (c, x, y, rx, ry, k, colour = '#cf3032') => draw(c, new Ink().ellipse(x, y, rx, ry, 0.05, -2.4, 4.4), { ink: colour, width: 10, k, seed: 72 });
export function arrow(c, from, to, k, { colour = '#cf3032', bend = 0.2, width = 10, seed = 73 } = {}) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]], mid = [(from[0] + to[0]) / 2 - dy * bend, (from[1] + to[1]) / 2 + dx * bend], a = Math.atan2(to[1] - mid[1], to[0] - mid[0]);
  const i = new Ink().moveTo(...from).quadraticCurveTo(...mid, ...to); i.moveTo(to[0] - Math.cos(a - 0.5) * 38, to[1] - Math.sin(a - 0.5) * 38).lineTo(...to).lineTo(to[0] - Math.cos(a + 0.5) * 38, to[1] - Math.sin(a + 0.5) * 38);
  draw(c, i, { ink: colour, width, k, seed });
}
export { box };
