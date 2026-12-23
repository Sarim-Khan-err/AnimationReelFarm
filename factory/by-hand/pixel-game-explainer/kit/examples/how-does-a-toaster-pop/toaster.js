// The toaster, drawn from shapes. All numbers are art pixels on the 270 x 480 grid.
import { Pixels, ramp, across, down, around, mix, lerp, clamp, bayer, NONE } from "/pixel/pixel.js";
import { hash } from "/pixel/motion.js";
import { KITCHEN as K } from "/pixel/palettes.js";
export const BODY = { x: 44, y: 214, w: 172, h: 172 }, DOWN = 342, UP = 276;                      // DOWN and UP: height of the carriage
const { ink, steel, fire, bread, night, wood } = K;

export function slice(brown) {                                                                    // one slice, 80 x 84, on its own layer
  const L = new Pixels(80, 84), n = (x, y) => hash(x >> 1, y >> 1), b = (x, y) => { const d = Math.hypot((x - 40) / 44, (y - 44) / 46); return clamp(brown * (1.12 - d * 0.35) + (n(x, y) - 0.5) * 0.13) * 0.86; };
  const crust = (x, y) => (brown > 0.6 ? 18 : brown > 0.3 ? 19 : 20), face = (x, y) => ramp(bread, b, 0.8)(x, y);
  const form = (o, c) => { L.oval(22, 20, 21 - o, 18 - o, c).oval(58, 20, 21 - o, 18 - o, c); L.rect(20, 2 + o, 40, 20, c); L.round(5 + o, 18, 70 - 2 * o, 65 - o, c, 4); };
  form(0, crust); form(3, face); for (let i = 0; i < 26; i++) { const x = 10 + hash(i, 1) * 58, y = 10 + hash(i, 2) * 66; if (L.get(Math.round(x), Math.round(y)) !== NONE) L.rect(x, y, 1 + (i % 2), 1, bread[clamp(Math.round(1 + brown * 4.6), 0, 6)]); }
  return L;
}
export function kitchen(px) {
  px.rect(0, 0, 270, 392, ramp(night.slice(0, 3), (x, y) => around(135, 250, 260)(x, y) * 0.95, 0.9));
  for (let j = 0; j < 14; j++) { px.rect(0, j * 28 + 4, 270, 1, 2); for (let i = -1; i < 5; i++) px.rect(i * 56 + (j % 2) * 28 + 14, j * 28 + 4, 1, 28, 2); }
  px.rect(0, 392, 270, 88, ramp([31, 19, 18, 11], down(388, 480), 0.7)); px.rect(0, 392, 270, 2, 21); px.rect(0, 394, 270, 1, 18);
  for (let i = 0; i < 26; i++) { const y = 398 + hash(i, 4) * 78, x = hash(i, 5) * 260; px.rect(x, y, 14 + hash(i, 6) * 40, 1, 18); }
  px.oval(132, 402, 104, 9, (x, y) => (bayer(x, y) < 0.7 ? ink : 18));                            // the shadow it stands on
}
export function shell(px, inside) {                                                               // the closed toaster. inside(x, y) = true: leave this pixel open
  const { x, y, w, h } = BODY, L = new Pixels(270, 480), side = (i, j) => { const u = (i - x) / w; return 0.34 + 0.5 * Math.exp(-(((u - 0.2) / 0.08) ** 2)) + 0.22 * Math.exp(-(((u - 0.78) / 0.12) ** 2)) - 0.3 * u - 0.12 * ((j - y) / h); };
  L.round(x, y, w, h, ramp(steel, side, 0.6), 18); L.rect(x, y + h - 26, w, 1, 6); L.round(x, y + h - 24, w, 24, ramp([7, 6, 3], down(y + h - 24, y + h), 0.5), 8); L.rect(x + 4, y + h - 25, w - 8, 1, 9);
  L.round(x + 20, y + 4, 108, 9, ink, 3); L.rect(x + 24, y + 12, 100, 1, 9);                       // the slot
  L.rect(x + w - 26, y + 40, 6, 96, ink); L.rect(x + w - 20, y + 40, 1, 96, 9);                     // the slit of the lever
  L.disc(x + 26, y + h - 12, 8, ink).disc(x + 26, y + h - 12, 6, 8).line(x + 26, y + h - 12, x + 29, y + h - 16, ink, 2);
  px.stamp(L, 0, 0, { outline: ink, inside: inside ? (i, j) => !inside(i, j) : null });
}
export function feet(px) { for (const f of [BODY.x + 14, BODY.x + BODY.w - 34]) { px.rect(f, 386, 20, 7, ink); px.rect(f + 2, 387, 16, 3, 7); } }
export function hollow(px, heat) {                                                                 // what you see when the front is gone
  const { x, y, w, h } = BODY, L = new Pixels(270, 480);
  L.round(x, y, w, h, ramp(steel, (i) => 0.72 - 0.4 * (i - x) / w, 0.5), 18); L.round(x + 6, y + 6, w - 12, h - 12, ink, 13);
  L.round(x + 7, y + 7, w - 14, h - 14, (i, j) => { const g = heat * (0.95 * around(116, 296, 96)(i, j)); return g > 0.12 ? ramp([6, 11, 12, 13], () => (g - 0.12) * 1.1, 0.95)(i, j) : ramp([2, 6], () => 0.3 + 0.4 * around(116, 270, 150)(i, j), 0.9)(i, j); }, 12);
  L.rect(x + 20, y - 1, 108, 9, NONE); for (let i = x + 20; i < x + 128; i++) for (let j = y - 1; j < y + 7; j++) L.p[j * 270 + i] = 2;
  px.stamp(L, 0, 0, { outline: ink });
}
export function wires(px, heat, t) {                                                              // the wire is wound around a thin board: straight lines and turns
  const c = heat < 0.08 ? 8 : heat < 0.3 ? 12 : heat < 0.55 ? 13 : heat < 0.8 ? 14 : 15;
  for (let i = 0; i < 9; i++) { const y = 248 + i * 11; if (heat > 0.45) px.rect(58, y - 1, 116, 4, (a, b) => (bayer(a, b) < heat * 0.5 ? 13 : NONE)); px.rect(58, y, 116, 2, c); if (heat > 0.7) for (let k = 0; k < 9; k++) if (hash(k + i * 9, Math.floor(t * 15)) > 0.5) px.rect(60 + k * 13, y, 6, 1, 17); px.rect(i % 2 ? 58 : 172, y, 2, i < 8 ? 13 : 2, c); }
}
export function works(px, { at, magnet, current, t }) {                                      // carriage, rod, spring, magnet, board. `at` is the height of the carriage
  px.rect(191, 226, 3, 134, 7); px.rect(191, 226, 1, 134, 9);                                       // the rod
  const top = 230, n = 9, pts = []; for (let i = 0; i <= n * 2; i++) pts.push([192 + (i % 2 ? 7 : -7), top + (at - 4 - top) * i / (n * 2)]); px.path(pts, ink, 4); px.path(pts, 10, 2); px.path(pts.map(([a, b]) => [a, b + 1]), 8); px.rect(182, 225, 21, 5, ink); px.rect(183, 226, 19, 3, 9);
  // the magnet: an iron core with copper wire around it
  px.rect(178, 352, 30, 23, ink); px.rect(179, 353, 28, 3, 9); for (let i = 0; i < 5; i++) { px.rect(180, 357 + i * 3, 26, 2, 31); px.rect(182, 357 + i * 3, 8, 1, 22); } px.rect(179, 371, 28, 3, 8);
  if (magnet) { const k = Math.floor(t * 8) % 3; for (let r = 0; r < 3; r++) if (r !== k) { const d = 5 + r * 5; for (const s of [-1, 1]) px.path([[193 + s * (14 + d * 0.3), 354], [193 + s * (15 + d), 360], [193 + s * (15 + d), 367], [193 + s * (14 + d * 0.3), 373]], 29); } }
  // the board with the timer, and the wires to the magnet
  px.rect(62, 354, 84, 20, ink); px.rect(63, 355, 82, 18, 26); px.rect(63, 355, 82, 1, 27); px.rect(72, 359, 20, 10, ink); for (let i = 0; i < 5; i++) { px.rect(74 + i * 4, 357, 2, 2, 10); px.rect(74 + i * 4, 369, 2, 2, 10); } px.disc(106, 364, 5, ink).disc(106, 364, 4, 22); px.rect(124, 360, 6, 6, ink); px.rect(125, 361, 4, 4, current && Math.floor(t * 4) % 2 ? 27 : current ? 26 : 13); px.rect(136, 358, 4, 11, 16);
  px.rect(146, 359, 33, 2, 12); px.rect(146, 368, 33, 2, 28); if (current) for (let i = 0; i < 4; i++) { const u = (t * 26 + i * 9) % 33; px.rect(146 + u, 359, 3, 2, 17); px.rect(178 - u, 368, 3, 2, 29); }
  px.rect(68, at, 130, 5, ink); px.rect(69, at + 1, 128, 2, 10); px.rect(69, at + 3, 128, 1, 8);     // the carriage: the bread stands on it
  px.rect(180, at + 5, 26, 5, ink); px.rect(181, at + 5, 24, 4, 9);                                  // the iron plate that the magnet can hold
}
export function handle(px, at) { px.rect(204, at - 1, 22, 7, ink); px.rect(204, at, 21, 4, 8); px.round(222, at - 8, 22, 20, ink, 5); px.round(223, at - 7, 20, 18, 13, 4); px.rect(226, at - 5, 14, 3, 15); px.rect(225, at + 7, 16, 3, 12); }
