// Drawing helpers for outlined cartoons on a 2D canvas. Everything is a pure function: same input, same picture.
import { clamp, createRng, lerp } from '/core/runtime/motion.js';

export const TAU = Math.PI * 2;
export const mix = lerp;

// Lighter (k > 0) or darker (k < 0) version of a #rrggbb colour
export function shade(hex, k) {
  const n = parseInt(hex.slice(1, 7), 16);
  const part = (v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return `rgb(${part((n >> 16) & 255)},${part((n >> 8) & 255)},${part(n & 255)})`;
}

// A smooth closed or open curve through points
export function curve(points, closed = false) {
  const p = new Path2D(), n = points.length;
  if (n < 3) { p.moveTo(...points[0]); points.slice(1).forEach((q) => p.lineTo(...q)); return p; }
  const get = (i) => (closed ? points[(i + n) % n] : points[clamp(i, 0, n - 1)]);
  p.moveTo(...points[0]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
    p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (closed) p.closePath();
  return p;
}

export function ellipse(x, y, rx, ry, turn = 0) {
  const p = new Path2D();
  p.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), turn, 0, TAU);
  return p;
}

export function box(x, y, w, h, r = 0) {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
}

// A filled shape with an even outline. The outline sits outside and inside the edge by half its width
export function shape(c, path, fill, ink, line) {
  if (fill) { c.fillStyle = fill; c.fill(path); }
  if (ink && line) { c.strokeStyle = ink; c.lineWidth = line; c.lineJoin = c.lineCap = 'round'; c.stroke(path); }
}

// An arm or a leg: a thick line with an outline around it
export function limb(c, points, width, fill, ink, line, bend = 0.5) {
  const [a, b, d] = points;
  const p = new Path2D();
  p.moveTo(...a);
  const cut = (from, to, k) => [mix(from[0], to[0], k), mix(from[1], to[1], k)];
  p.lineTo(...cut(b, a, bend));
  p.quadraticCurveTo(...b, ...cut(b, d, bend));
  p.lineTo(...d);
  c.lineCap = c.lineJoin = 'round';
  if (line) { c.strokeStyle = ink; c.lineWidth = width + line * 2; c.stroke(p); }
  c.strokeStyle = fill; c.lineWidth = width; c.stroke(p);
}

// Two bones from a to b. bend is 1 or -1: the side on which the elbow or the knee sticks out
export function joint(a, b, upper, lower, bend = 1) {
  const dx = b[0] - a[0], dy = b[1] - a[1], far = Math.hypot(dx, dy) || 0.001;
  const d = clamp(far, Math.abs(upper - lower) + 1, upper + lower - 0.5);
  const angle = Math.atan2(dy, dx), k = Math.acos(clamp((upper * upper + d * d - lower * lower) / (2 * upper * d), -1, 1));
  const mid = [a[0] + Math.cos(angle + k * bend) * upper, a[1] + Math.sin(angle + k * bend) * upper];
  return { mid, end: [a[0] + (dx / far) * d, a[1] + (dy / far) * d], angle: Math.atan2(a[1] + (dy / far) * d - mid[1], a[0] + (dx / far) * d - mid[0]) };
}

// Colour that looks painted by hand: a flat fill with broad strokes over it. No outline.
export function painted(c, path, colour, { seed = 1, strokes = 26, size = 60, strength = 0.07, angle = -0.25, area } = {}) {
  const rng = createRng(seed), [x, y, w, h] = area;
  c.save();
  c.fillStyle = colour; c.fill(path); c.clip(path);
  c.lineCap = 'round';
  for (let i = 0; i < strokes; i++) {
    const light = rng() < 0.5, px = x + rng() * w, py = y + rng() * h, long = size * (1.5 + rng() * 3.5), a = angle + (rng() - 0.5) * 0.35;
    c.strokeStyle = light ? '#ffffff' : '#1c1030';
    for (let k = 0; k < 4; k++) {
      c.globalAlpha = strength * (0.35 + rng() * 0.65);
      c.lineWidth = size * (0.18 + rng() * 0.5);
      const off = (k - 1.5) * size * 0.22;
      c.beginPath(); c.moveTo(px, py + off);
      c.quadraticCurveTo(px + Math.cos(a) * long * 0.5, py + off + Math.sin(a) * long * 0.5 - 6, px + Math.cos(a) * long, py + off + Math.sin(a) * long);
      c.stroke();
    }
  }
  c.restore();
}

// Draws something once and keeps the picture, for sets that do not change
export function once(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  return canvas;
}
