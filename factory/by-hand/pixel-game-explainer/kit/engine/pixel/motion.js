// Time, the way an old game has it: whole poses, whole pixels, hard hits.
import { clamp, bayer } from "./pixel.js";
export const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
export const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const out = (k) => 1 - (1 - clamp(k)) ** 3;
export const into = (k) => clamp(k) ** 2;
// Poses per second. In a 30 fps video use 15 or 10: every pose then stays for the same number of frames (12 gives 2, 3, 2, 3).
export const steps = (t, fps = 15) => Math.floor(t * fps + 1e-6) / fps;
export const pose = (t, count, fps = 10) => Math.floor(t * fps + 1e-6) % count;
// Hit-stop: the picture stands still at `t` for `time` seconds. Give the video time, get the story time.
export const stops = (t, list) => { let s = t; for (const h of list) s -= clamp(t - h.t, 0, h.time); return s; };
// Screen shake in whole art pixels. Light: size 1 to 2 for 0.1 s. Heavy: 4 to 8 for 0.25 s.
export function shake(t, hits) { let x = 0, y = 0; for (const { t: a, size = 4, time = 0.25 } of hits) { const u = t - a; if (u < 0 || u >= time) continue; const n = Math.floor(u * 30), s = size * (1 - u / time); x += (n % 2 ? -1 : 1) * s * (0.6 + 0.4 * hash(n, a)); y += (hash(n, a + 9) > 0.5 ? 1 : -1) * s * 0.7; } return [Math.round(x), Math.round(y)]; }
// Bits that fly away and fall. They need no memory: the same t always gives the same picture.
export function bits(px, t, { x, y, count = 14, speed = 60, spread = 6.28, angle = -1.57, fall = 160, life = 0.8, colours, size = 2, seed = 1, floor = 1e9 }) {
  if (t < 0) return; for (let i = 0; i < count; i++) { const l = life * (0.5 + 0.5 * hash(i, seed)); if (t > l) continue; const a = angle + (hash(i, seed + 3) - 0.5) * spread, v = speed * (0.35 + 0.65 * hash(i, seed + 7)), k = t / l; const s = Math.max(1, Math.round(size * (1 - k * 0.7))); px.rect(x + Math.cos(a) * v * t, Math.min(floor, y + Math.sin(a) * v * t + fall * t * t / 2), s, s, colours[Math.min(colours.length - 1, Math.floor(k * colours.length))]); }
}
// Slow dots that rise: steam, dust in the light.
export function motes(px, t, { x, y, w, h, count = 20, speed = 8, colour, seed = 1, sway = 4 }) { for (let i = 0; i < count; i++) { const k = (hash(i, seed) + t * speed / h * (0.6 + 0.8 * hash(i, seed + 2))) % 1; if (hash(i, seed + 5) < Math.sin(k * 3.14)) px.set(x + hash(i, seed + 1) * w + Math.sin(t * 1.3 + i) * sway, y + h - k * h, colour); } }
// Cuts. k goes from 0 (the picture) to 1 (one flat colour).
export function dissolve(px, k, colour) { if (k <= 0) return; px.recolour((c, x, y) => (k > bayer(x >> 1, y >> 1) ? colour : c)); }
export function iris(px, k, colour, x = px.w / 2, y = px.h / 2) { if (k <= 0) return; const r = (1 - k) * Math.hypot(px.w, px.h) * 0.56; px.recolour((c, i, j) => (Math.hypot(i - x, j - y) > r ? colour : c)); }
