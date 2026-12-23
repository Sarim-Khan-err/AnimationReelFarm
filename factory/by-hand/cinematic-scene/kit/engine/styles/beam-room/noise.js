// One small block of noise that repeats in all directions. Smoke, steam, stone, wood and plaster all read from it.
// red: soft clouds, green: cells, blue: fine grain, alpha: a second set of soft clouds, to bend the first
import * as THREE from 'three';

export function random(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function noiseBlock(size = 64, seed = 3) {
  const rnd = random(seed);
  const lattice = (cells) => Float32Array.from({ length: cells ** 3 }, rnd);
  const layer = (grid, cells) => (x, y, z) => { // smooth value noise that repeats after `cells`
    const X = (x / size) * cells, Y = (y / size) * cells, Z = (z / size) * cells;
    const i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z);
    const s = (v) => v * v * v * (v * (v * 6 - 15) + 10);
    const u = s(X - i), v = s(Y - j), w = s(Z - k);
    const g = (a, b, c) => grid[(a % cells) + cells * ((b % cells) + cells * (c % cells))];
    const m = (a, b, t) => a + (b - a) * t;
    return m(m(m(g(i, j, k), g(i + 1, j, k), u), m(g(i, j + 1, k), g(i + 1, j + 1, k), u), v), m(m(g(i, j, k + 1), g(i + 1, j, k + 1), u), m(g(i, j + 1, k + 1), g(i + 1, j + 1, k + 1), u), v), w);
  };
  const stack = (list) => { const parts = list.map(([cells, weight]) => [layer(lattice(cells), cells), weight]); const sum = list.reduce((n, [, w]) => n + w, 0); return (x, y, z) => parts.reduce((n, [f, w]) => n + f(x, y, z) * w, 0) / sum; };
  const soft = stack([[4, 1], [8, 0.5], [16, 0.25], [32, 0.13]]);
  const bend = stack([[4, 1], [8, 0.45], [16, 0.2]]);
  const fine = stack([[16, 0.5], [32, 0.7], [64, 1]]);
  const cells = 7;
  const points = Array.from({ length: cells ** 3 }, () => [rnd(), rnd(), rnd()]);
  const cell = (x, y, z) => {
    const X = (x / size) * cells, Y = (y / size) * cells, Z = (z / size) * cells;
    const i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z);
    let d = 9;
    for (let c = -1; c <= 1; c += 1) for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) {
      const p = points[((i + a + cells) % cells) + cells * (((j + b + cells) % cells) + cells * ((k + c + cells) % cells))];
      d = Math.min(d, Math.hypot(i + a + p[0] - X, j + b + p[1] - Y, k + c + p[2] - Z));
    }
    return Math.min(1, d);
  };
  const data = new Uint8Array(size ** 3 * 4);
  let n = 0;
  for (let z = 0; z < size; z += 1) for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
    data[n] = soft(x, y, z) * 255; data[n + 1] = cell(x, y, z) * 255; data[n + 2] = fine(x, y, z) * 255; data[n + 3] = bend(x + 0.5, y + 0.5, z + 0.5) * 255;
    n += 4;
  }
  const texture = new THREE.Data3DTexture(data, size, size, size);
  Object.assign(texture, { format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, needsUpdate: true });
  return texture;
}
