// Retro 3D: mountains from few triangles, in the size and the number of colours that the first consoles had.
import { dice, sheet } from './paper.js';

export const size = [1, 1];
const S = 240;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export async function draw(width, height) {
  const [small, pen] = sheet(S, S);
  const roll = dice(31);
  const N = 22;
  const rise = Array.from({ length: (N + 1) ** 2 }, (_, i) => {
    const [x, z] = [(i % (N + 1)) / N - 0.5, Math.floor(i / (N + 1)) / N];
    const ridge = Math.exp(-((z - 0.42 - 0.16 * Math.sin(x * 7)) ** 2) * 26);
    const peak = Math.exp(-((x - 0.1) ** 2 * 26 + (z - 0.46) ** 2 * 40));
    return Math.max(0, ridge * (0.16 + 0.34 * roll()) + peak * 0.62 - 0.08 + 0.05 * roll());
  });
  const at = (i, j) => [(i / N - 0.5) * 9, rise[j * (N + 1) + i] * 4.2, 9.5 - (j / N) * 8];
  const see = ([x, y, z]) => [S / 2 + (x / z) * S * 0.92, S * 0.6 - ((y - 1.35) / z) * S * 0.92];
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const image = pen.createImageData(S, S);
  const put = (x, y, c) => {
    const d = (BAYER[(y % 4) * 4 + (x % 4)] / 16 - 0.5) * 34; // few steps for each colour, so neighbours take turns
    for (let k = 0; k < 3; k++) image.data[(y * S + x) * 4 + k] = Math.round((c[k] + d) / 34) * 34;
    image.data[(y * S + x) * 4 + 3] = 255;
  };
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const k = y / (S * 0.62);
      let c =
        k < 0.5
          ? mix([22, 18, 66], [120, 54, 128], k * 2)
          : mix([120, 54, 128], [255, 150, 110], Math.min(1, k * 2 - 1));
      const [dx, dy] = [x - 74, y - 92];
      if (dx * dx + dy * dy < 24 * 24) c = mix([255, 236, 170], [255, 120, 120], (dy + 24) / 48);
      put(x, y, c);
    }
  const light = [-0.72, 0.52, 0.46];
  const face = (a, b, c) => {
    const [u, v] = [b.map((n, i) => n - a[i]), c.map((n, i) => n - a[i])];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[1] < 0) n = n.map((q) => -q);
    const l = Math.hypot(...n);
    const lit = Math.max(
      0,
      n.reduce((sum, q, i) => sum + (q / l) * light[i], 0),
    );
    const [high, far] = [(a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    const ground = high > 1.75 ? [244, 238, 250] : high > 0.42 ? [128, 92, 122] : [58, 104, 98];
    const colour = mix(
      ground.map((q, i) => q * (0.26 + 0.95 * lit) + [16, 6, 34][i]),
      [214, 110, 126],
      Math.min(0.72, Math.max(0, (far - 3) / 9)),
    );
    const [p, q, r] = [a, b, c].map(see);
    const area = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    if (!area) return;
    const box = (k, f, g) => Math.min(S - 1, Math.max(0, g(f(p[k], q[k], r[k]))));
    for (let y = box(1, Math.min, Math.floor); y <= box(1, Math.max, Math.ceil); y++)
      for (let x = box(0, Math.min, Math.floor); x <= box(0, Math.max, Math.ceil); x++) {
        const w0 = ((q[0] - x) * (r[1] - y) - (q[1] - y) * (r[0] - x)) / area;
        const w1 = ((r[0] - x) * (p[1] - y) - (r[1] - y) * (p[0] - x)) / area;
        if (w0 >= -0.001 && w1 >= -0.001 && 1 - w0 - w1 >= -0.001) put(x, y, colour);
      }
  };
  for (let j = 0; j < N - 1; j++)
    for (let i = 0; i < N; i++) {
      face(at(i, j), at(i + 1, j), at(i, j + 1));
      face(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
    }
  pen.putImageData(image, 0, 0);
  const [large, brush] = sheet(width, height);
  brush.imageSmoothingEnabled = false;
  brush.drawImage(small, 0, 0, width, height);
  return large;
}
