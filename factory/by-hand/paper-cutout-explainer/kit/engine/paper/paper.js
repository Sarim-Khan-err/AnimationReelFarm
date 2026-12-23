// Cuts, tears and prints pieces of paper. A piece is made once and then moved, turned and lifted.
//   const hill = cut(smooth([[0, 80], [400, 0], [900, 60], [900, 400], [0, 400]]), { colour: '#c79838', edge: 'torn' });
//   hill.draw(c, { x: 0, y: 1300, lift: 2 });
import { clamp, createRng } from '/core/runtime/motion.js';

const DENSE = 1.4; // pieces are made a little larger than they are shown, so that the camera can go closer
const dice = (i, seed) => { let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(seed + 101, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return ((h ^ (h >>> 13)) >>> 0) / 2147483648 - 1; };
export const wave = (x, seed) => { const i = Math.floor(x), k = x - i, s = k * k * (3 - 2 * k); return dice(i, seed) * (1 - s) + dice(i + 1, seed) * s; };
export const canvas = (w, h) => { const e = document.createElement('canvas'); e.width = Math.ceil(w); e.height = Math.ceil(h); return e; };
export function shade(hex, k) { const n = parseInt(hex.slice(1, 7), 16), p = (v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k), h = (v) => p(v).toString(16).padStart(2, '0'); return `#${h((n >> 16) & 255)}${h((n >> 8) & 255)}${h(n & 255)}`; }

// ---- outlines: a list of closed lines, each a list of points close to each other
const dense = (p, step = 5) => { const out = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }); return out; };
export const poly = (points) => [dense(points)];
export const rect = (x, y, w, h) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
export const disc = (x, y, rx, ry = rx) => poly(Array.from({ length: 72 }, (_, i) => [x + Math.cos((i / 72) * Math.PI * 2) * rx, y + Math.sin((i / 72) * Math.PI * 2) * ry]));
export function smooth(p) { // through the points, with soft corners
  const n = p.length, out = [], at = (i) => p[(i + n) % n];
  for (let i = 0; i < n; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; for (let k = 0; k < 14; k++) { const t = k / 14, u = t * t, v = u * t, f = (m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * u + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * v); out.push([f(0), f(1)]); } }
  return poly(out);
}
export function svg(d, scale = 1, dx = 0, dy = 0) { // the text of an SVG path
  const make = (t) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', t); return e; }, whole = make(d); let before = '', from = 0; const out = [];
  for (const piece of d.split(/(?=[Mm])/).filter((s) => s.trim())) { before += piece; const to = make(before).getTotalLength(), n = Math.max(8, Math.round(((to - from) * scale) / 5)); if (to > from) out.push(Array.from({ length: n }, (_, i) => { const q = whole.getPointAtLength(from + ((to - from) * i) / n); return [q.x * scale + dx, q.y * scale + dy]; })); from = to; }
  return out;
}

// ---- the paper itself: grain and fibres, made once
let grainTile = null;
function grain() {
  if (grainTile) return grainTile;
  const s = 420, e = canvas(s, s), c = e.getContext('2d'), d = c.createImageData(s, s), rng = createRng(77);
  const soft = Array.from({ length: 3600 }, () => rng() - 0.5), at = (x, y) => { const g = 7, i = Math.floor(x / g), k = Math.floor(y / g), u = x / g - i, v = y / g - k, q = (a, b) => soft[(((b + 60) % 60) * 60) + ((a + 60) % 60)]; return (q(i, k) * (1 - u) + q(i + 1, k) * u) * (1 - v) + (q(i, k + 1) * (1 - u) + q(i + 1, k + 1) * u) * v; };
  for (let i = 0; i < s * s; i++) { const x = i % s, y = Math.floor(i / s), v = (rng() - 0.5) * 1.05 + at(x, y) * 0.42; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v > 0 ? 255 : 0; d.data[i * 4 + 3] = Math.min(255, Math.abs(v) * 56); }
  c.putImageData(d, 0, 0);
  for (let i = 0; i < 260; i++) { c.strokeStyle = rng() < 0.5 ? '#ffffff2e' : '#3a24102a'; c.lineWidth = 0.8 + rng(); const x = rng() * s, y = rng() * s, a = rng() * 6.3, l = 6 + rng() * 16; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rng() * 6, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  return (grainTile = e);
}

// How rough the edge is. torn: fibres and a white core. scissors: long flat cuts. smooth: a knife
const EDGES = { torn: { big: 6.5, mid: 3, small: 1.5, rim: 11 }, scissors: { big: 1.6, mid: 0.5, small: 0, rim: 3.5 }, smooth: { big: 0.5, mid: 0, small: 0, rim: 0 } };
function edge(points, e, seed, out) {
  const n = points.length; let area = 0; for (let i = 0; i < n; i++) { const [a, b] = [points[i], points[(i + 1) % n]]; area += a[0] * b[1] - b[0] * a[1]; }
  const side = area > 0 ? 1 : -1, p = new Path2D(); let s = 0;
  for (let i = 0; i <= n; i++) {
    const a = points[(i - 1 + n) % n], b = points[i % n], c = points[(i + 1) % n], tx = c[0] - a[0], ty = c[1] - a[1], l = Math.hypot(tx, ty) || 1, nx = (ty / l) * side, ny = (-tx / l) * side;
    if (i) s += Math.hypot(b[0] - a[0], b[1] - a[1]);
    const k = Math.min(1, s / 40, 1), rough = wave(s / 34, seed) * e.big + wave(s / 11, seed + 5) * e.mid + wave(s / 4.2, seed + 9) * e.small;
    // The core shows more on the side that was pulled up, here the lower left
    const rim = out ? e.rim * (0.45 + 0.55 * clamp(-nx * 0.5 + ny * 0.8 + 0.5, 0, 1)) * (0.75 + 0.45 * wave(s / 23, seed + 40)) + wave(s / 3.1, seed + 60) * e.small * 1.4 : 0;
    const d = rough * k + rim; if (i) p.lineTo(b[0] + nx * d, b[1] + ny * d); else p.moveTo(b[0] + nx * d, b[1] + ny * d);
  }
  p.closePath(); return p;
}

// Light comes from the upper left. The higher a piece lies, the farther away and softer its shadow is.
const LIFT = [[0, 0, 0, 0], [2, 3, 3, 0.4], [4, 7, 8, 0.4], [8, 14, 17, 0.36], [16, 28, 32, 0.3]];

export function cut(outline, { colour = '#f4efe3', edge: kind = 'torn', core = '#fbf7ec', rim, seed = 1, print = null, strong = 1, folds = [] } = {}) {
  const e = { ...EDGES[kind], ...(rim === undefined ? {} : { rim }) }, all = outline.flat(), pad = 26;
  let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9]; for (const [x, y] of all) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const w = x1 - x0 + pad * 2, h = y1 - y0 + pad * 2, pic = canvas(w * DENSE, h * DENSE), c = pic.getContext('2d');
  c.scale(DENSE, DENSE); c.translate(pad - x0, pad - y0);
  const inner = new Path2D(), outer = new Path2D(); outline.forEach((l, i) => { inner.addPath(edge(l, e, seed * 37 + i * 7, false)); if (e.rim) outer.addPath(edge(l, e, seed * 37 + i * 7, true)); });
  const texture = (path, k) => { c.save(); c.clip(path, 'evenodd'); c.globalAlpha = k; c.fillStyle = c.createPattern(grain(), 'repeat'); c.translate(x0 + dice(seed, 3) * 200, y0 + dice(seed, 4) * 200); c.fillRect(-900, -900, w + 1800, h + 1800); c.restore(); };
  if (e.rim) { c.fillStyle = core; c.fill(outer, 'evenodd'); texture(outer, 0.75 * strong); }
  c.fillStyle = colour; c.fill(inner, 'evenodd');
  c.save(); c.clip(inner, 'evenodd'); if (print) print(c, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
  for (const [a, b] of folds) { // a fold: a light side and a dark side
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
    for (const s of [-1, 1]) { const g = c.createLinearGradient(a[0], a[1], a[0] + nx * 46 * s, a[1] + ny * 46 * s), t = s > 0 ? '30,16,8' : '255,255,255'; g.addColorStop(0, `rgba(${t},0.2)`); g.addColorStop(1, `rgba(${t},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.lineTo(b[0] + nx * 46 * s, b[1] + ny * 46 * s); c.lineTo(a[0] + nx * 46 * s, a[1] + ny * 46 * s); c.fill(); }
  }
  const light = c.createLinearGradient(x0, y0, x1, y1); light.addColorStop(0, '#ffffff1f'); light.addColorStop(0.5, '#ffffff00'); light.addColorStop(1, '#1c102024'); c.fillStyle = light; c.fillRect(x0 - 40, y0 - 40, w + 80, h + 80); c.restore();
  texture(inner, strong);
  // The thickness of the paper: a fine light line above, a fine dark one below
  c.save(); c.clip(inner, 'evenodd'); c.lineWidth = 2.4; c.strokeStyle = '#ffffff40'; c.translate(1.2, 1.6); c.stroke(inner); c.strokeStyle = '#1c102030'; c.translate(-2.4, -3.2); c.stroke(inner); c.restore();
  return {
    pic, x0, y0, x1, y1,
    // x, y: where the point (0, 0) of the outline goes. lift 0 to 4 may be a fraction
    draw(to, { x = 0, y = 0, turn = 0, scale = 1, flip = false, lift = 1, alpha = 1 } = {}) {
      const i = clamp(lift, 0, 4), a = LIFT[Math.floor(i)], b = LIFT[Math.min(4, Math.floor(i) + 1)], k = i - Math.floor(i), s = a.map((v, n) => v + (b[n] - v) * k), zoom = Math.hypot(to.getTransform().a, to.getTransform().b);
      to.save(); to.globalAlpha *= alpha; to.translate(x, y); to.rotate(turn); to.scale(flip ? -scale : scale, scale);
      if (s[3] > 0) { to.shadowColor = `rgba(24,14,30,${s[3]})`; to.shadowOffsetX = s[0] * zoom; to.shadowOffsetY = s[1] * zoom; to.shadowBlur = s[2] * zoom; }
      to.drawImage(pic, x0 - pad, y0 - pad, w, h); to.restore();
    },
  };
}

// A picture as printed dots. cell: the distance of the dots. Give it to print: (c, box) => c.drawImage(halftone(...), box.x, box.y)
export function halftone(img, w, h, { cell = 8, ink = '#23202c', paper = null, angle = 0.4, light = 1.05, contrast = 1.35, focus = [0.5, 0.5] } = {}) {
  const small = canvas(w / 2, h / 2), s = small.getContext('2d', { willReadFrequently: true }), k = Math.max(small.width / img.width, small.height / img.height), iw = img.width * k, ih = img.height * k;
  s.drawImage(img, (small.width - iw) * focus[0], (small.height - ih) * focus[1], iw, ih);
  const px = s.getImageData(0, 0, small.width, small.height).data, tone = (x, y) => { const X = Math.floor(x / 2), Y = Math.floor(y / 2); if (X < 0 || Y < 0 || X >= small.width || Y >= small.height) return 1; const i = (Y * small.width + X) * 4; return clamp(((px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / 255 - 0.5) * contrast + 0.5 * light, 0, 1); };
  const out = canvas(w * DENSE, h * DENSE), c = out.getContext('2d'); c.scale(DENSE, DENSE); if (paper) { c.fillStyle = paper; c.fillRect(0, 0, w, h); }
  c.fillStyle = ink; const r = Math.hypot(w, h) / 2, cos = Math.cos(angle), sin = Math.sin(angle);
  for (let v = -r; v < r; v += cell) for (let u = -r; u < r; u += cell) { const x = w / 2 + u * cos - v * sin, y = h / 2 + u * sin + v * cos; if (x < -cell || y < -cell || x > w + cell || y > h + cell) continue; const d = Math.sqrt(1 - tone(x, y)) * cell * 0.74; if (d > 0.35) { c.beginPath(); c.arc(x, y, d, 0, 7); c.fill(); } }
  return out;
}
// An old photo printed in two colours. It keeps its details, with a fine dot in the middle tones. For pictures that people have to recognise
export function photo(img, w, h, { ink = '#2c2026', paper = '#ecdcb6', cell = 4.5, dots = 0.3, contrast = 1.25, light = 1.08, focus = [0.5, 0.5] } = {}) {
  const out = canvas(w * DENSE, h * DENSE), c = out.getContext('2d', { willReadFrequently: true }), k = Math.max(out.width / img.width, out.height / img.height), iw = img.width * k, ih = img.height * k; c.drawImage(img, (out.width - iw) * focus[0], (out.height - ih) * focus[1], iw, ih);
  const d = c.getImageData(0, 0, out.width, out.height), rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), [a, b] = [rgb(ink), rgb(paper)];
  for (let i = 0; i < d.data.length; i += 4) { const v = clamp(((d.data[i] * 0.3 + d.data[i + 1] * 0.59 + d.data[i + 2] * 0.11) / 255 - 0.5) * contrast + 0.5 * light, 0, 1); for (let n = 0; n < 3; n++) d.data[i + n] = a[n] + (b[n] - a[n]) * v; }
  c.putImageData(d, 0, 0); if (dots) { c.globalAlpha = dots; c.drawImage(halftone(img, w, h, { cell, ink, contrast, light, focus }), 0, 0); } return out;
}
export const image = (src) => new Promise((good, bad) => { const i = new Image(); i.onload = () => good(i); i.onerror = () => bad(new Error(`This picture is missing: ${src}`)); i.src = src; });

// A brass pin, as in a paper puppet
export function pin(c, x, y, r = 11) {
  c.save(); c.shadowColor = '#180e1e66'; c.shadowOffsetX = 2; c.shadowOffsetY = 3; c.shadowBlur = 3; c.fillStyle = '#b98a35'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.shadowColor = 'transparent';
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.45, '#dcae52'); g.addColorStop(1, '#8a6120'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 0.93, 0, 7); c.fill(); c.restore();
}
// Sticky tape
export function tape(c, x, y, long = 130, turn = 0, colour = '#f0e2a8') { c.save(); c.translate(x, y); c.rotate(turn); c.globalAlpha *= 0.72; c.shadowColor = '#180e1e40'; c.shadowOffsetY = 2; c.shadowBlur = 4; c.fillStyle = colour; c.beginPath(); c.moveTo(-long / 2, -21); for (let i = 0; i < 7; i++) c.lineTo(long / 2 - (i % 2) * 5, -21 + i * 7); for (let i = 0; i < 7; i++) c.lineTo(-long / 2 + (i % 2) * 5, 21 - i * 7); c.fill(); c.shadowColor = 'transparent'; c.fillStyle = '#ffffff50'; c.fillRect(-long / 2 + 6, -16, long - 12, 6); c.restore(); }
