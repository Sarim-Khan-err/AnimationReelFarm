// Math and data: twelve million steps of one short formula. Bright where the point passes often.
export const size = [1, 1];
export async function draw(width, height) {
  const canvas = new OffscreenCanvas(width, height);
  const pen = canvas.getContext('2d');
  const [a, b, c, d] = [-1.7, 1.8, -1.9, -0.4];
  const count = new Float32Array(width * height * 3);
  let [x, y] = [0.1, 0.1];
  const scale = width / 5.7;
  const steps = 46 * width * height * 0.35;
  for (let i = 0; i < steps; i++) {
    const nx = Math.sin(a * y) + c * Math.cos(a * x);
    const ny = Math.sin(b * x) + d * Math.cos(b * y);
    const speed = Math.min(1, Math.hypot(nx - x, ny - y) / 4.2);
    [x, y] = [nx, ny];
    const [px, py] = [Math.floor(width / 2 + y * scale * 1.72), Math.floor(height / 2 + x * scale * 0.86)];
    if (px < 0 || py < 0 || px >= width || py >= height) continue;
    const at = (py * width + px) * 3;
    count[at] += 0.12 + 1.75 * speed * speed;
    count[at + 1] += 0.16 + 0.62 * Math.max(0, 1 - Math.abs(speed - 0.42) * 2.4);
    count[at + 2] += 1.5 - 1.2 * speed;
  }
  const image = pen.createImageData(width, height);
  const paper = [9, 10, 16];
  for (let i = 0; i < width * height; i++) {
    for (let k = 0; k < 3; k++) {
      const v = 1 - Math.exp(-Math.pow(count[i * 3 + k], 0.72) * 0.068);
      image.data[i * 4 + k] = paper[k] + (255 - paper[k]) * Math.pow(v, 0.94);
    }
    image.data[i * 4 + 3] = 255;
  }
  pen.putImageData(image, 0, 0);
  return canvas;
}
