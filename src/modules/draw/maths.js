// Small sums that the drawing files share. hash() stands in for Math.random(), so a frame always comes out the same.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const easeOut = (k) => 1 - Math.pow(1 - clamp(k), 3);
export const back = (k) => 1 + 2.7 * Math.pow(clamp(k) - 1, 3) + 1.7 * Math.pow(clamp(k) - 1, 2);
export const hash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
