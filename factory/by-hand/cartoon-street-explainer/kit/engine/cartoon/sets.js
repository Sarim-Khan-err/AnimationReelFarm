// Backgrounds. They look painted and have no outlines, so the characters stand out. Each one is drawn once.
import { createRng } from '/core/runtime/motion.js';
import { box, curve, ellipse, once, painted, shade } from './draw.js';

const rect = (x, y, w, h) => { const p = new Path2D(); p.rect(x, y, w, h); return p; };
const poly = (points) => { const p = new Path2D(); points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
const fade = (c, x, y, w, h, top, low) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, top); g.addColorStop(1, low); c.fillStyle = g; c.fillRect(x, y, w, h); };

function cloud(c, x, y, s, colour, seed) {
  for (const [dx, dy, r] of [[-90, 14, 46], [-40, -14, 62], [28, -26, 72], [92, 4, 52], [0, 22, 60]]) painted(c, ellipse(x + dx * s, y + dy * s, r * s, r * s * 0.8), colour, { seed: seed + dx, strokes: 5, size: 26 * s, strength: 0.05, area: [x + dx * s - r * s, y + dy * s - r * s, r * 2 * s, r * 2 * s] });
}

function house(c, x, ground, w, h, colour, seed, awning) {
  const rng = createRng(seed), wonk = () => (rng() - 0.5) * 10, top = ground - h;
  painted(c, poly([[x + wonk(), top + wonk()], [x + w + wonk(), top + wonk()], [x + w, ground], [x, ground]]), colour, { seed, strokes: 40, size: 70, area: [x, top, w, h] });
  painted(c, poly([[x - 16, top - 22 + wonk()], [x + w + 16, top - 22 + wonk()], [x + w + 12, top + 14], [x - 12, top + 14]]), shade(colour, -0.18), { seed: seed + 1, strokes: 8, size: 24, area: [x, top - 24, w, 40] });
  const cols = Math.max(2, Math.round(w / 150)), shop = 330, rows = Math.max(1, Math.floor((h - shop - 40) / 200));
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    const ww = 74, wx = x + (w / cols) * (k + 0.5) - ww / 2 + wonk() * 0.3, wy = top + 54 + r * 200;
    painted(c, box(wx - 10, wy - 10, ww + 20, 130, 8), shade(colour, 0.35), { seed: seed + r * 9 + k, strokes: 3, size: 20, area: [wx, wy, ww, 120] });
    const lit = rng() < 0.25;
    painted(c, box(wx, wy, ww, 110, 5), lit ? '#ffe2a0' : '#6d8fa8', { seed: seed + 60 + r * 9 + k, strokes: 6, size: 26, strength: 0.13, angle: -0.9, area: [wx, wy, ww, 110] });
    c.fillStyle = shade(colour, 0.35); c.fillRect(wx + ww / 2 - 4, wy, 8, 110); c.fillRect(wx - 16, wy + 116, ww + 32, 13);
  }
  painted(c, rect(x + 26, ground - 240, w - 52, 196), '#3f5563', { seed: seed + 5, strokes: 16, size: 60, strength: 0.12, angle: -0.9, area: [x + 26, ground - 240, w - 52, 196] });
  painted(c, rect(x + w * 0.62, ground - 246, 104, 246), shade(awning, -0.35), { seed: seed + 6, strokes: 6, size: 30, area: [x + w * 0.62, ground - 246, 104, 246] });
  painted(c, box(x + w * 0.62 + 18, ground - 222, 68, 112, 5), '#8fb0bf', { seed: seed + 8, strokes: 4, size: 24, area: [x + w * 0.62, ground - 222, 80, 112] });
  const n = Math.round(w / 52);
  for (let i = 0; i < n; i++) painted(c, poly([[x + (w / n) * i, ground - 308], [x + (w / n) * (i + 1), ground - 308], [x + (w / n) * (i + 1) + (i + 1 - n / 2) * 4, ground - 232], [x + (w / n) * i + (i - n / 2) * 4, ground - 232]]), i % 2 ? '#f6ead2' : awning, { seed: seed + 20 + i, strokes: 3, size: 18, area: [x + (w / n) * i, ground - 308, w / n, 80] });
}

function tree(c, x, ground, s, seed, colour = '#7fae6b') {
  painted(c, poly([[x - 15 * s, ground], [x - 9 * s, ground - 300 * s], [x + 9 * s, ground - 300 * s], [x + 16 * s, ground]]), '#8a6a55', { seed, strokes: 5, size: 18 * s, angle: 1.5, area: [x - 20, ground - 300 * s, 40, 300 * s] });
  const rng = createRng(seed);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 78 * s * Math.sqrt(i / 9), cx = x + Math.cos(a) * r * 1.3, cy = ground - 380 * s + Math.sin(a) * r, q = (62 + rng() * 26) * s; painted(c, ellipse(cx, cy, q, q * 0.92), shade(colour, (rng() - 0.5) * 0.24), { seed: seed + i, strokes: 7, size: 22 * s, strength: 0.09, area: [cx - q, cy - q, q * 2, q * 2] }); }
}

// A street. Three layers that move at different speeds. ground: where characters stand.
export function street({ seed = 3, night = false } = {}) {
  const W = 2300, H = 1920, ground = 1500, wall = 1360;
  const tone = night ? { sky: ['#23305c', '#6b6fa8'], cloud: '#5a659a', far: '#4a568c', walk: '#77769a', road: '#4b4c6b' } : { sky: ['#8fd0ec', '#dff2ee'], cloud: '#ffffff', far: '#a9cfdc', walk: '#d9cdbb', road: '#8d8c9b' };
  const back = once(W, H, (c) => {
    fade(c, 0, 0, W, wall, ...tone.sky);
    painted(c, rect(0, 0, W, wall), '#ffffff00', { seed, strokes: 60, size: 120, strength: 0.035, angle: -0.06, area: [0, 0, W, wall] });
    for (let i = 0; i < 5; i++) cloud(c, 160 + i * 470, 420 + ((i * 137) % 190), 1 + (i % 3) * 0.25, tone.cloud, seed + i);
    const rng = createRng(seed);
    for (let x = 0; x < W; x += 150) { const h = 280 + rng() * 330; painted(c, rect(x, wall - h, 160, h), shade('#a9cfdc', night ? -0.45 : (rng() - 0.5) * 0.12), { seed: seed + x, strokes: 9, size: 40, area: [x, wall - h, 160, h] }); }
  });
  const mid = once(W, H, (c) => {
    const row = [[-60, 420, 780, '#e9b08d', '#d9574a'], [372, 360, 600, '#a7c4b2', '#4f8f8a'], [744, 470, 860, '#efd08f', '#5f7fb0'], [1226, 380, 660, '#d79a9c', '#7a5b8f'], [1618, 440, 800, '#b7b9d8', '#e08f3f'], [2070, 380, 640, '#e9b08d', '#4f8f8a']];
    row.forEach(([x, w, h, colour, awning], i) => house(c, x, wall, w, h, night ? shade(colour, -0.45) : colour, seed * 31 + i * 7, awning));
    [350, 1210, 2050].forEach((x, i) => tree(c, x, wall + 44, 1.05, seed + 40 + i, night ? '#48705f' : '#7fae6b'));
  });
  const front = once(W, H, (c) => {
    painted(c, rect(0, wall, W, 260), tone.walk, { seed: seed + 9, strokes: 80, size: 90, angle: -0.02, area: [0, wall, W, 260] });
    c.strokeStyle = '#1c103022'; c.lineWidth = 5; for (let x = -200; x < W; x += 190) { c.beginPath(); c.moveTo(x + 90, wall); c.lineTo(x, wall + 250); c.stroke(); }
    painted(c, rect(0, wall + 250, W, 34), shade(night ? '#8f8daf' : '#efe6d8', 0), { seed: seed + 10, strokes: 14, size: 26, angle: 0, area: [0, wall + 250, W, 34] });
    painted(c, rect(0, wall + 284, W, H - wall - 284), tone.road, { seed: seed + 11, strokes: 60, size: 90, angle: 0, area: [0, wall + 284, W, 280] });
    for (let x = 60; x < W; x += 420) painted(c, poly([[x, 1790], [x + 220, 1786], [x + 206, 1816], [x - 14, 1818]]), night ? '#c9c4dc' : '#f4ecd9', { seed: x, strokes: 3, size: 16, area: [x, 1786, 220, 30] });
  });
  return { ground, W, H, layers: [[back, 0.35], [mid, 0.85], [front, 1]] };
}

// A room with a wall, a floor, a window and a picture
export function room({ seed = 5, wall = '#f0c9a0', floor = '#b9805a', window: glass = '#9fd3ea' } = {}) {
  const W = 1700, H = 1920, ground = 1500, edge = 1330;
  const back = once(W, H, (c) => {
    painted(c, rect(0, 0, W, edge), wall, { seed, strokes: 60, size: 130, strength: 0.022, angle: 1.4, area: [0, 0, W, edge] });
    painted(c, box(190, 620, 380, 440, 12), '#fff6e6', { seed: seed + 1, strokes: 8, size: 40, area: [190, 620, 380, 440] });
    painted(c, box(216, 646, 328, 388, 6), glass, { seed: seed + 2, strokes: 16, size: 70, strength: 0.12, angle: -0.9, area: [216, 646, 328, 388] });
    c.fillStyle = '#fff6e6'; c.fillRect(370, 646, 20, 388); c.fillRect(216, 830, 328, 18);
    painted(c, box(1130, 650, 250, 300, 8), shade(wall, -0.3), { seed: seed + 3, strokes: 6, size: 36, area: [1130, 650, 250, 300] });
    painted(c, box(1156, 676, 198, 248, 4), '#fff6e6', { seed: seed + 4, strokes: 6, size: 36, area: [1156, 676, 198, 248] });
    painted(c, curve([[1156, 900], [1220, 800], [1270, 850], [1320, 760], [1354, 924], [1156, 924]], true), '#7fae6b', { seed: seed + 5, strokes: 6, size: 30, area: [1156, 760, 198, 164] });
    painted(c, rect(0, edge - 34, W, 34), '#fff6e6', { seed: seed + 6, strokes: 8, size: 24, angle: 0, area: [0, edge - 34, W, 34] });
  });
  const front = once(W, H, (c) => {
    painted(c, rect(0, edge, W, H - edge), floor, { seed: seed + 7, strokes: 80, size: 90, strength: 0.04, angle: 0, area: [0, edge, W, H - edge] });
    c.strokeStyle = '#1c103020'; c.lineWidth = 6; for (const y of [1400, 1490, 1610, 1760]) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y + 4); c.stroke(); }
  });
  return { ground, W, H, layers: [[back, 0.9], [front, 1]] };
}

// Plain aged paper with a thin border, for calm stories
export function parchment({ seed = 8, colour = '#efe2c4', border = '#b78f3f' } = {}) {
  const W = 1080, H = 1920;
  const back = once(W, H, (c) => {
    painted(c, rect(0, 0, W, H), colour, { seed, strokes: 90, size: 150, strength: 0.01, angle: 0.7, area: [0, 0, W, H] });
    const rng = createRng(seed);
    for (let i = 0; i < 2600; i++) { c.fillStyle = rng() < 0.6 ? '#7a5a2a18' : '#ffffff22'; c.fillRect(rng() * W, rng() * H, 1 + rng() * 3, 1 + rng() * 2); }
    const g = c.createRadialGradient(W / 2, H / 2, 500, W / 2, H / 2, 1180); g.addColorStop(0, '#7a4a1000'); g.addColorStop(1, '#7a4a1044'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (border) { c.strokeStyle = border; c.lineWidth = 5; c.stroke(box(44, 44, W - 88, H - 88, 6)); c.lineWidth = 2; c.stroke(box(58, 58, W - 116, H - 116, 4)); }
  });
  return { ground: 1420, W, H, layers: [[back, 0]] };
}

// cam: { x, y, zoom }. x and y are the point of the set in the middle of the frame. The camera never shows what is
// outside the set: it stops at the edge.
export function view(c, set, wanted, draw, W = 1080, H = 1920) {
  const zoom = Math.max(1, wanted.zoom), half = H / 2 / zoom, side = W / 2 / zoom;
  const cam = { zoom, x: Math.min(set.W - side, Math.max(side, wanted.x)), y: Math.min(set.H - half, Math.max(half, wanted.y)) };
  c.save(); c.translate(W / 2, H / 2); c.scale(cam.zoom, cam.zoom);
  for (const [picture, speed] of set.layers) {
    const x = -((cam.x - W / 2) * speed + W / 2);
    c.drawImage(picture, x, -cam.y);
  }
  c.translate(-cam.x, -cam.y);
  draw(c);
  c.restore();
}
