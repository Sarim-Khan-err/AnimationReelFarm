// Pixel art: a wet street at night. Everything sits on a grid of 168 by 210.
import { dice, sheet } from './paper.js';

export const size = [4, 5];
const [W, H, ROAD] = [168, 210, 158];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export async function draw(width, height) {
  const [small, pen] = sheet(W, H);
  const roll = dice(23);
  const dot = (x, y, c, w = 1, h = 1) => ((pen.fillStyle = c), pen.fillRect(Math.round(x), Math.round(y), w, h));
  // The sky steps through its colours in a fixed pattern of dots, as games did.
  const sky = ['#0b0b26', '#17123c', '#2b1a55', '#4b2270', '#7a2c82', '#b23f86', '#e8667a'].map(hex);
  for (let y = 0; y < ROAD; y++)
    for (let x = 0; x < W; x++) {
      const at = Math.min(sky.length - 1.001, (y / 128) * (sky.length - 1));
      const c = sky[Math.floor(at) + (at % 1 > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? 1 : 0)];
      dot(x, y, `rgb(${c})`);
    }
  for (let i = 0; i < 60; i++) dot(roll() * W, roll() * 62, roll() > 0.75 ? '#fff3d6' : '#8f86c9');
  const [mx, my, mr] = [122, 34, 15];
  for (let y = -mr; y <= mr; y++)
    for (let x = -mr; x <= mr; x++)
      if (x * x + y * y <= mr * mr) dot(mx + x, my + y, x + y > 9 ? '#f3c98d' : '#ffe9b8');
  [
    [-5, -4, 4],
    [4, 3, 3],
    [-3, 6, 2],
    [6, -6, 2],
  ].forEach(([x, y, r]) => {
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) dot(mx + x + i, my + y + j, '#f0cf96');
  });
  const block = (x, w, top, c, { lit, rate, edge, step = [4, 5], size: s = [2, 2] }) => {
    dot(x, top, c, w, ROAD - top);
    if (edge) (dot(x, top, edge, 1, ROAD - top), dot(x, top, edge, w, 1));
    for (let j = top + 4; j < ROAD - 4; j += step[1])
      for (let i = x + 3; i < x + w - 3; i += step[0])
        if (roll() < rate) dot(i, j, lit[Math.floor(roll() * lit.length)], ...s);
  };
  for (let x = -4; x < W;) {
    const w = 10 + Math.floor(roll() * 12);
    block(x, w, 74 + Math.floor(roll() * 34), '#4a2168', {
      lit: ['#c4588c', '#7d3a86'],
      rate: 0.25,
      step: [3, 4],
      size: [1, 1],
    });
    x += w;
  }
  for (let x = -6; x < W;) {
    const w = 16 + Math.floor(roll() * 14);
    const top = 62 + Math.floor(roll() * 44);
    block(x, w, top, '#251447', { lit: ['#ffb35c', '#ff7d6b', '#6f4aa8', '#ffd98a'], rate: 0.34, edge: '#3d2166' });
    if (roll() > 0.5) (dot(x + w / 2, top - 9, '#251447', 1, 9), dot(x + w / 2, top - 10, '#ff4d5e'));
    x += w + 1;
  }
  // The near houses at both sides
  const near = (x, w, top, c, edge) => {
    dot(x, top, c, w, ROAD - top);
    dot(x, top, edge, w, 2);
    dot(x, top + 5, edge, w, 1);
    for (let j = top + 10; j < ROAD - 34; j += 13)
      for (let i = x + 4; i < x + w - 7; i += 11) {
        const on = roll() < 0.55;
        dot(i - 1, j - 1, edge, 9, 10);
        dot(i, j, on ? '#ffc46b' : '#141031', 7, 8);
        if (on) {
          dot(i, j, '#ffe2a0', 7, 2);
          if (roll() < 0.4) (dot(i + 2, j + 3, '#7a3b3b', 3, 5), dot(i + 2.5, j + 2, '#7a3b3b', 2, 2));
        }
        dot(i + 3, j, edge, 1, 8);
      }
  };
  near(-3, 47, 40, '#1a1036', '#33205c');
  near(122, 50, 56, '#160e30', '#2e1c55');
  // Shops with light behind the glass
  const shop = (x, w, c, deep, stripes) => {
    dot(x, ROAD - 32, '#0f0a24', w, 32);
    dot(x + 3, ROAD - 23, c, w - 6, 18);
    dot(x + 3, ROAD - 23, deep, w - 6, 3);
    for (let i = 0; i < w; i++) dot(x + i, ROAD - 32, stripes[Math.floor(i / 4) % 2], 1, 6 + (i % 4 === 3 ? 0 : 1));
    for (let i = x + 6; i < x + w - 8; i += 7)
      (dot(i, ROAD - 12, '#5a2a2a', 4, 7),
        dot(i + 1, ROAD - 16, ['#e85a4f', '#58b09c', '#f0f0d8'][Math.floor(roll() * 3)], 2, 4));
    dot(x + 3, ROAD - 5, '#23163f', w - 6, 5);
  };
  shop(-3, 47, '#ffce72', '#fff0b3', ['#e2434f', '#ffe9cf']);
  shop(122, 50, '#7fe0d4', '#d2fff2', ['#1f8f8b', '#e8fff6']);
  // Neon
  const glow = (x, y, w, h, c) => {
    pen.globalAlpha = 0.16;
    for (let k = 5; k > 0; k -= 2) dot(x - k, y - k, c, w + k * 2, h + k * 2);
    pen.globalAlpha = 1;
  };
  glow(45, 74, 9, 42, '#ff3f9e');
  dot(45, 74, '#170b2c', 9, 42);
  [
    [46, 75, 7, 1],
    [46, 114, 7, 1],
    [46, 75, 1, 40],
    [52, 75, 1, 40],
  ].forEach(([x, y, w, h]) => dot(x, y, '#ff3f9e', w, h));
  for (let i = 0; i < 4; i++) {
    dot(48, 79 + i * 9, '#ffd1ea', 3, 1);
    dot(48, 81 + i * 9, '#ffd1ea', 3, 1);
    dot(49, 79 + i * 9, '#ffd1ea', 1, 5);
  }
  glow(108, 88, 13, 11, '#35e0ff');
  dot(108, 88, '#0c1230', 13, 11);
  [
    [109, 89, 11, 1],
    [109, 97, 11, 1],
    [109, 89, 1, 9],
    [119, 89, 1, 9],
  ].forEach(([x, y, w, h]) => dot(x, y, '#35e0ff', w, h));
  dot(112, 92, '#d8fbff', 4, 3);
  dot(116, 93, '#d8fbff', 1, 1);
  dot(112, 91, '#35e0ff', 1, 1);
  dot(114, 91, '#35e0ff', 1, 1);
  // Cables, a lamp and its light
  for (let x = 40; x < 126; x++) {
    const k = (x - 40) / 86;
    dot(x, 60 + Math.sin(k * Math.PI) * 9 + k * 12, '#0d0820');
    dot(x, 66 + Math.sin(k * Math.PI) * 12 + k * 9, '#0d0820');
    if (x % 9 === 0) {
      dot(x, 68 + Math.sin(k * Math.PI) * 12 + k * 9, '#ffd27a', 2, 2);
    }
  }
  pen.globalAlpha = 0.09;
  for (let k = 0; k < 44; k += 1) dot(99 - k * 0.32, 114 + k, '#ffe1a0', 3 + k * 0.64, 1);
  pen.globalAlpha = 1;
  dot(107, 108, '#0c081c', 2, 50);
  dot(97, 107, '#0c081c', 12, 2);
  dot(97, 109, '#fff0bf', 6, 2);
  // The street is a mirror with small waves
  const above = pen.getImageData(0, 0, W, ROAD);
  for (let y = ROAD; y < H; y++)
    for (let x = 0; x < W; x++) {
      const d = y - ROAD;
      const from = Math.max(0, ROAD - 2 - Math.round(d * 1.55));
      const sx = Math.min(
        W - 1,
        Math.max(0, x + Math.round(Math.sin(y * 1.7 + Math.floor(x / 9)) * (d > 6 ? 1.6 : 0.6))),
      );
      const i = (from * W + sx) * 4;
      const dim = 0.62 - d * 0.0055;
      const c = [0, 1, 2].map((k) => Math.round((above.data[i + k] * dim + [10, 8, 26][k] * 0.55) / 10) * 10);
      dot(x, y, `rgb(${c})`);
    }
  dot(0, ROAD, '#0f0a24', W, 2);
  dot(0, ROAD + 2, '#3a2560', W, 1);
  for (let i = 0; i < 40; i++) {
    const y = ROAD + 8 + roll() * 42;
    dot(roll() * W, y, 'rgba(255,190,140,.28)', 3 + roll() * 9, 1);
  }
  // Someone with a red umbrella, and a cat
  const [px, py] = [78, 180];
  const body = (flip) => {
    const f = (y) => (flip ? py * 2 - y - 1 : y);
    const r = (x, y, w, h, c) => dot(x, flip ? f(y + h - 1) : y, c, w, h);
    r(px, py - 19, 7, 12, '#2b3a6b');
    r(px + 5, py - 19, 2, 12, '#3f5596');
    r(px + 1, py - 7, 2, 7, '#0e0a1f');
    r(px + 4, py - 7, 2, 7, '#0e0a1f');
    r(px + 1, py - 25, 5, 6, '#f0b48a');
    r(px, py - 27, 7, 4, '#2a1428');
    r(px, py - 24, 2, 4, '#2a1428');
    r(px + 7, py - 28, 1, 13, '#d8d3e8');
    r(px + 6, py - 16, 2, 2, '#f0b48a');
    for (let k = 0; k < 7; k++) {
      const w = [5, 13, 19, 23, 25, 27, 27][k];
      r(px + 7 - (w >> 1), py - 39 + k, w, 1, k < 2 ? '#ff7a6b' : k < 5 ? '#e23b45' : '#a82238');
    }
    for (let k = 0; k < 4; k++) r(px - 5 + k * 8, py - 32, 4, 1, '#a82238');
  };
  pen.globalAlpha = 0.42;
  body(true);
  pen.globalAlpha = 1;
  body(false);

  for (let i = 0; i < 120; i++) {
    pen.globalAlpha = 0.24 + roll() * 0.2;
    const [x, y] = [roll() * W, roll() * H];
    dot(x, y, '#b9c4ff', 1, 3 + roll() * 3);
  }
  pen.globalAlpha = 1;
  const [large, brush] = sheet(width, height);
  brush.imageSmoothingEnabled = false;
  brush.drawImage(small, 0, 0, width, height);
  return large;
}
