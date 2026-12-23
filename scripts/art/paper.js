// What the drawings share: numbers that are the same on every run, and grain.
export function dice(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
export const sheet = (width, height) => {
  const canvas = new OffscreenCanvas(width, height);
  return [canvas, canvas.getContext('2d', { willReadFrequently: true })];
};
// Soft clouds of light and dark, and fine grain on top, like uncoated paper.
export function grain(pen, { width, height }, { fine = 10, soft = 5, seed = 7 } = {}) {
  const roll = dice(seed);
  const cells = 90;
  const [small, ink] = sheet(cells, Math.round((cells * height) / width));
  const rough = ink.createImageData(small.width, small.height);
  for (let i = 0; i < rough.data.length; i += 4) {
    rough.data.fill(roll() * 255, i, i + 3);
    rough.data[i + 3] = 255;
  }
  ink.putImageData(rough, 0, 0);
  const [large, brush] = sheet(width, height);
  brush.imageSmoothingQuality = 'high';
  brush.drawImage(small, 0, 0, width, height);
  const cloud = brush.getImageData(0, 0, width, height).data;
  const image = pen.getImageData(0, 0, width, height);
  for (let i = 0; i < image.data.length; i += 4) {
    const add = (roll() + roll() - 1) * fine + (cloud[i] / 255 - 0.5) * soft;
    for (let c = 0; c < 3; c++) image.data[i + c] += add;
  }
  pen.putImageData(image, 0, 0);
  return large;
}
