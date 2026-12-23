// The hand-drawn line. Every line is kept as points, and is traced again for every new drawing with a slightly
// different hand. That is what makes it shake ("line boil"). Same second, same picture.
import { clamp, createRng } from '/core/runtime/motion.js';

export const DRAWINGS = 8; // new drawings in one second
export const TRACES = 4; // different drawings before the first one comes back
export const pen = { n: 0, shake: 1 }; // set for every frame by show.js

const smooth = (k) => k * k * (3 - 2 * k), dice = (i, seed) => { let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(seed + 101, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return ((h ^ (h >>> 13)) >>> 0) / 2147483648 - 1; };
const wave = (x, seed) => { const i = Math.floor(x), k = smooth(x - i); return dice(i, seed) * (1 - k) + dice(i + 1, seed) * k; };

// Collects lines like a canvas path does, but keeps the points
export class Ink {
  constructor(d) { this.lines = []; this.now = null; if (d) this.svg(d); }
  static STEP = 9;
  begin(x, y) { this.now = { points: [[x, y]], closed: false }; this.lines.push(this.now); }
  get last() { return this.now.points.at(-1); }
  moveTo(x, y) { this.begin(x, y); return this; }
  along(f, long) { const n = Math.max(1, Math.ceil(long / Ink.STEP)); for (let i = 1; i <= n; i++) this.now.points.push(f(i / n)); return this; }
  lineTo(x, y) { const [a, b] = this.last; return this.along((k) => [a + (x - a) * k, b + (y - b) * k], Math.hypot(x - a, y - b)); }
  quadraticCurveTo(p, q, x, y) { const [a, b] = this.last; return this.along((k) => { const m = 1 - k; return [m * m * a + 2 * m * k * p + k * k * x, m * m * b + 2 * m * k * q + k * k * y]; }, Math.hypot(p - a, q - b) + Math.hypot(x - p, y - q)); }
  bezierCurveTo(p, q, r, s, x, y) { const [a, b] = this.last; return this.along((k) => { const m = 1 - k; return [m ** 3 * a + 3 * m * m * k * p + 3 * m * k * k * r + k ** 3 * x, m ** 3 * b + 3 * m * m * k * q + 3 * m * k * k * s + k ** 3 * y]; }, Math.hypot(p - a, q - b) + Math.hypot(r - p, s - q) + Math.hypot(x - r, y - s)); }
  closePath() { const [x, y] = this.now.points[0]; this.lineTo(x, y); this.now.closed = true; return this; }
  // A circle drawn by hand does not end exactly where it began
  ellipse(x, y, rx, ry, turn = 0, from = -1.9, to = from + Math.PI * 2) {
    const c = Math.cos(turn), s = Math.sin(turn), at = (a) => [x + Math.cos(a) * rx * c - Math.sin(a) * ry * s, y + Math.cos(a) * rx * s + Math.sin(a) * ry * c];
    this.begin(...at(from)); this.along((k) => at(from + (to - from) * k), Math.abs(to - from) * Math.max(rx, ry)); this.now.closed = Math.abs(to - from) > 6.2; return this;
  }
  rect(x, y, w, h, r = 0) {
    r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y).lineTo(x + w - r, y); if (r) this.quadraticCurveTo(x + w, y, x + w, y + r); this.lineTo(x + w, y + h - r); if (r) this.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    this.lineTo(x + r, y + h); if (r) this.quadraticCurveTo(x, y + h, x, y + h - r); this.lineTo(x, y + r); if (r) this.quadraticCurveTo(x, y, x + r, y); this.now.closed = true; return this;
  }
  // A smooth curve through points
  curve(p, closed = false) {
    const n = p.length, get = (i) => (closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]);
    this.moveTo(...p[0]);
    for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)]; this.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); }
    this.now.closed = closed; return this;
  }
  // The text of an SVG path
  svg(d, scale = 1) {
    const long = (text) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', text); return e; };
    const whole = long(d), pieces = d.split(/(?=[Mm])/).filter((s) => s.trim()); let before = '', from = 0;
    for (const piece of pieces) {
      before += piece; const to = long(before).getTotalLength(); if (to - from < 0.01) continue;
      const first = whole.getPointAtLength(from + 0.001); this.begin(first.x * scale, first.y * scale);
      const start = from; this.along((k) => { const p = whole.getPointAtLength(start + (to - start) * k); return [p.x * scale, p.y * scale]; }, (to - start) * scale);
      this.now.closed = /[zZ]\s*$/.test(piece); from = to;
    }
    return this;
  }
  get length() { return (this.long ??= this.lines.reduce((s, l) => { l.long = l.points.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - l.points[i - 1][0], p[1] - l.points[i - 1][1]) : 0), 0); return s + l.long; }, 0)); }
}

export const line = (...points) => { const i = new Ink(); i.moveTo(...points[0]); points.slice(1).forEach((p) => i.lineTo(...p)); return i; };
export const curve = (points, closed) => new Ink().curve(points, closed);
export const oval = (x, y, rx, ry = rx, turn = 0) => new Ink().ellipse(x, y, rx, ry, turn);
export const box = (x, y, w, h, r) => new Ink().rect(x, y, w, h, r);

function trace(points, seed, shake, slow = 46) {
  const out = new Path2D(); let s = 0;
  points.forEach(([x, y], i) => {
    if (i) s += Math.hypot(x - points[i - 1][0], y - points[i - 1][1]);
    const dx = wave(s / slow, seed) * shake + wave(s / 11, seed + 7) * shake * 0.22, dy = wave(s / slow, seed + 31) * shake + wave(s / 11, seed + 43) * shake * 0.22;
    if (i) out.lineTo(x + dx, y + dy); else out.moveTo(x + dx, y + dy);
  });
  return out;
}

// Draws one shape. k: how much of it is drawn, 0 to 1. The colour comes in when the outline is nearly done.
//   { ink, width, fill, k, seed, shake, slip, hatch }
export function draw(c, shape, { ink = '#191919', width = 9, fill = null, k = 1, seed = 1, shake = 2.6, slip = 0, hatch = null, alpha = 1 } = {}) {
  if (k <= 0) return;
  const s = seed * 53 + (pen.n % TRACES) * 977, wobble = shake * pen.shake, whole = shape.length;
  c.save(); c.globalAlpha *= alpha; c.lineCap = c.lineJoin = 'round';
  const tone = clamp((k - 0.72) / 0.28, 0, 1);
  if ((fill || hatch) && tone > 0) {
    const body = new Path2D(); shape.lines.forEach((l, i) => body.addPath(trace(l.points, s + i * 11, wobble)));
    c.save(); c.globalAlpha *= tone; c.translate(slip, slip * 0.7); if (fill) { c.fillStyle = fill; c.fill(body); } if (hatch) scratch(c, body, shape, hatch, s); c.restore();
  }
  if (ink && width) {
    c.strokeStyle = ink; let left = k * whole;
    shape.lines.forEach((l, i) => {
      if (left <= 0) return;
      let points = l.points;
      if (left < l.long) { let sum = 0, j = 1; while (j < points.length && sum < left) { sum += Math.hypot(points[j][0] - points[j - 1][0], points[j][1] - points[j - 1][1]); j++; } points = points.slice(0, Math.max(2, j)); }
      left -= l.long;
      // Two strokes that do not lie exactly on each other: the line gets thicker and thinner, as with a real pen
      c.lineWidth = width; c.stroke(trace(points, s + i * 11, wobble));
      c.lineWidth = width * 0.55; c.stroke(trace(points, s + i * 11 + 5, wobble + width * 0.16, 70));
    });
  }
  c.restore();
}

// Pencil shading: loose strokes in one direction, new for every drawing
function scratch(c, body, shape, { colour, gap = 13, width = 5, angle = -0.85, alpha = 0.5 }, seed) {
  let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9]; for (const l of shape.lines) for (const [x, y] of l.points) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.hypot(x1 - x0, y1 - y0) / 2 + 8, rng = createRng(seed);
  c.save(); c.clip(body); c.translate(cx, cy); c.rotate(angle); c.strokeStyle = colour; c.lineWidth = width; c.globalAlpha *= alpha; c.beginPath();
  for (let y = -r; y < r; y += gap) { c.moveTo(-r + rng() * 20, y + (rng() - 0.5) * gap * 0.6); c.quadraticCurveTo(0, y + (rng() - 0.5) * gap, r - rng() * 20, y + (rng() - 0.5) * gap * 0.6); }
  c.stroke(); c.restore();
}

export function shade(hex, k) {
  const n = parseInt(hex.slice(1, 7), 16), part = (v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return `rgb(${part((n >> 16) & 255)},${part((n >> 8) & 255)},${part(n & 255)})`;
}
