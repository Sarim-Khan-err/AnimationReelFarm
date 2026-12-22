// How loud something sounds, in LUFS (ITU-R BS.1770-4, 48 kHz). Plain arrays in, one number out.
const filter = (x, [b0, b1, b2], [a1, a2]) => {
  const y = new Float32Array(x.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x[i];
    y2 = y1;
    y1 = v;
    y[i] = v;
  }
  return y;
};
const weigh = (x) =>
  filter(
    filter(x, [1.53512485958697, -2.69169618940638, 1.19839281085285], [-1.69065929318241, 0.73248077421585]),
    [1, -2, 1],
    [-1.99004745483398, 0.99007225036621],
  );
const toLufs = (power) => -0.691 + 10 * Math.log10(power);

export function lufs(channels, rate = 48000) {
  const weighted = channels.map(weigh);
  const size = Math.round(rate * 0.4);
  const blocks = [];
  for (let at = 0; at + size <= weighted[0].length; at += Math.round(size / 4)) {
    let power = 0;
    for (const c of weighted) for (let i = at; i < at + size; i++) power += (c[i] * c[i]) / size;
    blocks.push(power);
  }
  const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
  const loud = blocks.filter((p) => toLufs(p) > -70);
  if (!loud.length) return -Infinity;
  const gate = toLufs(mean(loud)) - 10;
  return toLufs(mean(loud.filter((p) => toLufs(p) > gate)));
}
