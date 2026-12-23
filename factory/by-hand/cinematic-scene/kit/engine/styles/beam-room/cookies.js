// A "cookie" is a card with holes in front of a lamp. It decides the shape of the light: a window, a blind, leaves.
import * as THREE from 'three';
import { random } from './noise.js';

function card(draw, blur = 5) {
  const size = 1024;
  const a = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const g = a.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, size, size);
  g.fillStyle = '#fff';
  draw(g, size);
  const b = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const h = b.getContext('2d');
  h.fillStyle = '#000'; h.fillRect(0, 0, size, size);
  h.filter = `blur(${blur}px)`; h.drawImage(a, 0, 0);
  const texture = new THREE.CanvasTexture(b);
  texture.generateMipmaps = false; texture.minFilter = THREE.LinearFilter;
  return texture;
}
function panes(g, x, y, w, h, across, down, bar) {
  const pw = (w - bar * (across - 1)) / across, ph = (h - bar * (down - 1)) / down;
  for (let i = 0; i < across; i += 1) for (let j = 0; j < down; j += 1) g.fillRect(x + i * (pw + bar), y + j * (ph + bar), pw, ph);
}

export const COOKIES = {
  // a round lamp with a soft edge
  round: () => card((g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s * 0.46); r.addColorStop(0, '#fff'); r.addColorStop(0.55, '#ddd'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, s, s); }, 2),
  // a window with two by three panes
  window: () => card((g, s) => panes(g, s * 0.25, s * 0.15, s * 0.5, s * 0.7, 2, 3, s * 0.035)),
  // a blind: thin lines of light
  blind: () => card((g, s) => { for (let i = 0; i < 13; i += 1) g.fillRect(s * 0.18, s * (0.14 + i * 0.056), s * 0.64, s * 0.03); }, 4),
  // a door that stands a little open
  door: () => card((g, s) => g.fillRect(s * 0.43, s * 0.08, s * 0.14, s * 0.84), 8),
  // light through leaves
  leaves: () => card((g, s) => {
    const r = random(21);
    panes(g, s * 0.2, s * 0.12, s * 0.6, s * 0.76, 2, 2, s * 0.03);
    g.fillStyle = '#000';
    for (let i = 0; i < 230; i += 1) { g.save(); g.translate((r() * 0.75 + 0.05) * s, (r() ** 0.7 * 0.95) * s); g.rotate(r() * 6.3); g.beginPath(); g.ellipse(0, 0, s * (0.018 + 0.03 * r()), s * (0.007 + 0.011 * r()), 0, 0, 7); g.fill(); g.restore(); }
  }, 7),
};
