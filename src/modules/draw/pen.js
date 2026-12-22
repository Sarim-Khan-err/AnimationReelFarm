// Lines that look drawn by hand. Used by the Stickman and Pixel figures and by the outlines of pictures.
import { hash } from './maths.js';

export const lerp = (a, b, k) => a + (b - a) * k;
const noise = (i, s) => hash(i * 1.37 + s * 17.9) * 2 - 1;

// A path through points. amp: how far the hand trembles.
export function trace(ctx, pts, amp, seed) {
  ctx.beginPath();
  pts.forEach((p, i) => {
    const x = p[0] + noise(i, seed) * amp;
    const y = p[1] + noise(i + 99, seed) * amp;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  });
}
export function limb(ctx, a, b, width, color, amp = 0, seed = 0) {
  trace(
    ctx,
    [0, 1, 2, 3, 4, 5].map((i) => [lerp(a[0], b[0], i / 5), lerp(a[1], b[1], i / 5)]),
    amp,
    seed,
  );
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.stroke();
}
