// The four looks. Every colour and size is here. film.json can change one: "colours": { "gold": "#FFFFFF" }
import { createRng, noise2D } from '/core/runtime/motion.js';

export const LOOKS = {
  // Deep green with light from above, warm white serif, gold key words
  emerald: {
    ground: ['#0E4A38', '#041510'],
    light: [0.5, 0.42, 0.75],
    rays: '#7BE0B4',
    dust: 46,
    dustColour: '#D9F5E6',
    grain: 5,
    ink: '#F6EFDC',
    gold: '#FFCD69',
    white: '#F3FFF9',
    silver: '#CFE6DC',
    teal: '#57F0B8',
    line: 6,
    glow: [
      [2.2, 1.0],
      [11, 1.5],
    ],
    captions: 'top',
    caption: { size: 80, family: 'Lora', weight: 500, keyWeight: 600, ink: '#F6EFDC', key: '#FFD27A', keyShine: 'rgba(255,190,80,.75)', shine: 14 },
  },
  // Navy sky with fine stars, white lines, pale gold key words
  night: {
    ground: ['#152C54', '#050A17'],
    light: [0.5, 0.52, 0.8],
    rays: null,
    dust: 120,
    dustColour: '#E9F0FF',
    grain: 9,
    ink: '#EEF2FA',
    gold: '#F2D58A',
    white: '#F2F6FF',
    silver: '#B9C7E2',
    teal: '#8CC4FF',
    line: 4,
    glow: [
      [2, 0.9],
      [10, 1.2],
    ],
    captions: 'top',
    caption: { size: 74, family: 'Marcellus', weight: 400, ink: '#EEF2FA', key: '#F2D58A', keyShine: 'rgba(242,213,138,.6)', shine: 12 },
  },
  // Warm black, silver on one side and gold on the other
  gold: {
    ground: ['#17140C', '#0A0907'],
    light: [0.5, 0.5, 0.7],
    rays: null,
    dust: 26,
    dustColour: '#E8CF94',
    grain: 6,
    ink: '#EDE4CF',
    gold: '#E2B558',
    white: '#FFF8E6',
    silver: '#C9CEDB',
    teal: '#8FB7C9',
    line: 4,
    glow: [
      [2, 0.8],
      [12, 1.3],
    ],
    captions: 'bottom',
    caption: { size: 78, family: 'Cormorant Garamond', weight: 500, keyWeight: 600, keyStyle: 'italic', ink: '#EDE4CF', key: '#F0CB78', keyShine: 'rgba(226,181,88,.7)', shine: 8 },
  },
  // Black paper, the glow falls apart into small dots
  dots: {
    ground: ['#15181A', '#08090A'],
    light: [0.5, 0.45, 0.8],
    rays: null,
    dust: 0,
    dustColour: '#FFFFFF',
    grain: 13,
    halftone: 9,
    ink: '#F2F2EC',
    gold: '#F0D84A',
    white: '#F5F5EF',
    silver: '#B9BDBD',
    teal: '#4FE0CF',
    line: 6,
    glow: [
      [2, 0.7],
      [8, 3.2],
    ],
    captions: 'bottom',
    caption: { size: 68, family: 'Poppins', weight: 400, keyWeight: 700, ink: '#F2F2EC', key: '#F5DE4E', keyShine: 'rgba(240,216,74,.8)', shine: 6 },
  },
};

const mixed = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export function paintGround(g, W, H, look) {
  const [near, far] = look.ground.map(mixed);
  const [lx, ly, reach] = look.light;
  const image = g.createImageData(W, H);
  const rnd = createRng(11);
  for (let y = 0, i = 0; y < H; y++)
    for (let x = 0; x < W; x++, i += 4) {
      const d = Math.min(1, Math.hypot((x / W - lx) * 0.8, y / H - ly) / reach);
      const p = d * d * (3 - 2 * d);
      const cloud = noise2D(x / 210, y / 210, 4) * 0.6 + noise2D(x / 60, y / 60, 8) * 0.4;
      // The noise also hides the steps that a dark gradient shows on a phone
      const n = (rnd() - 0.5) * look.grain + cloud * look.grain * 0.5;
      for (let c = 0; c < 3; c++) image.data[i + c] = near[c] + (far[c] - near[c]) * p + n;
      image.data[i + 3] = 255;
    }
  g.putImageData(image, 0, 0);
}
