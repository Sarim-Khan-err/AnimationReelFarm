// looks.js: complete looks: room, light, reflections and grade. Numbers are our own choice, matched by eye.
// key.width is the size of the lamp (0 = hard sun, 0.4 = big softbox). sky.power is the soft light from above.
const softboxes = [[-5, 6, 5, 5, 4, 9], [6, 4, 3, 2, 6, 5], [0, 9, 0, 6, 6, 5], [0, 2, -8, 9, 1.2, 4]];

export const LOOKS = {
  // Body and everyday life: a plain bright room, glossy organs, warm key from the upper left.
  'bright-room': {
    backdrop: { wall: '#d5dde4', floor: '#c6cdd3' },
    key: { from: [-0.55, 0.75, 0.8], colour: '#fff1dd', power: 2.5, width: 0.2 },
    sky: { top: '#eaf3ff', horizon: '#fff6ea', bounce: '#e6d6c8', power: 1.05, fill: 0.3 },
    rim: { from: [0.8, 0.5, -1], colour: '#dcebff', power: 1.6 },
    env: { room: '#6f7780', panels: softboxes },
    exposure: 0.98, contrast: 0.28, saturation: 1.12, vignette: 0.08, glow: 0.25,
  },
  // Inside the body: the same key, a deep red-brown surrounding, so wet surfaces shine.
  'inside-body': {
    backdrop: { wall: '#5d1f1c', floor: '#4a1715' },
    key: { from: [-0.4, 0.9, 0.7], colour: '#ffe9d6', power: 2.6, width: 0.25 },
    sky: { top: '#ffc9b4', horizon: '#c2564a', bounce: '#8e2f27', power: 0.75, fill: 0.35 },
    rim: { from: [0.7, 0.6, -1], colour: '#ffd2c2', power: 2.6 },
    env: { room: '#3a1512', panels: softboxes },
    exposure: 1, contrast: 0.35, saturation: 1.1, vignette: 0.3, glow: 0.3,
  },
  // Gadgets, taken apart: navy, cool, blue edges.
  'navy-tech': {
    backdrop: { wall: '#0d1a33', floor: '#0a142a' },
    key: { from: [-0.5, 0.9, 0.7], colour: '#eaf1ff', power: 2.4, width: 0.22 },
    sky: { top: '#7fa6ff', horizon: '#2b4a8f', bounce: '#142347', power: 0.6, fill: 0.35 },
    rim: { from: [0.9, 0.3, -0.9], colour: '#3f8cff', power: 5 },
    env: { room: '#0b1530', panels: [[-5, 6, 5, 5, 4, 9], [7, 2, 0, 1, 8, 12], [0, 9, 0, 6, 6, 4]] },
    exposure: 1.05, contrast: 0.35, saturation: 1.1, vignette: 0.28, glow: 0.5,
  },
  // One precious machine on black: brass, steel and glass.
  'black-brass': {
    backdrop: { wall: '#0b0a09', floor: '#0e0c0a' },
    key: { from: [-0.6, 0.9, 0.6], colour: '#ffe6c2', power: 2.6, width: 0.16 },
    sky: { top: '#ffe9cf', horizon: '#5a4630', bounce: '#2a2018', power: 0.4, fill: 0.25 },
    rim: { from: [0.9, 0.4, -0.8], colour: '#ffd9a0', power: 3.6 },
    env: { room: '#1a1510', panels: [[-5, 6, 4, 4, 5, 12], [6, 3, 2, 1, 7, 9], [0, 9, 0, 7, 2, 7], [0, 3, -8, 9, 0.8, 6]] },
    exposure: 1.05, contrast: 0.4, saturation: 1.08, vignette: 0.34, glow: 0.4,
  },
  // Cars and outdoor machines, cut open in low evening sun.
  'sunset': {
    backdrop: { wall: '#f0a56c', floor: '#8c6a5c' },
    key: { from: [-0.9, 0.36, 0.5], colour: '#ffb871', power: 3.4, width: 0.06 },
    sky: { top: '#8fa6d8', horizon: '#ffb98a', bounce: '#a0705c', power: 0.7, fill: 0.3 },
    rim: { from: [0.8, 0.3, -1], colour: '#ff9a5a', power: 2.4 },
    env: { room: '#b07a62', panels: [[-7, 2, 3, 6, 2, 9], [5, 6, 2, 4, 4, 3], [0, 9, 0, 6, 6, 3]] },
    exposure: 0.95, contrast: 0.3, saturation: 1.12, vignette: 0.18, glow: 0.4,
  },
  // Furniture and wood: a calm show room with daylight from the side.
  'showroom': {
    backdrop: { wall: '#e9e4dc', floor: '#cfc4b4' },
    key: { from: [-0.9, 0.7, 0.55], colour: '#fff3e2', power: 2.3, width: 0.3 },
    sky: { top: '#f4f8ff', horizon: '#fff4e6', bounce: '#e8d9c6', power: 1, fill: 0.3 },
    rim: { from: [0.8, 0.5, -1], colour: '#ffffff', power: 1 },
    env: { room: '#8d877d', panels: softboxes },
    exposure: 0.92, contrast: 0.26, saturation: 1.05, vignette: 0.1, glow: 0.15,
  },
  // Toy towns. Noon: strong warm sun, blue in the shadows, soft matte colours.
  'toy-day': {
    backdrop: { wall: '#8fc4ea', floor: '#e2b98a' },
    key: { from: [-0.62, 0.95, 0.72], colour: '#fff3da', power: 2.7, width: 0.06 },
    sky: { top: '#cfe6ff', horizon: '#fff0dc', bounce: '#f0cda6', power: 1.15, fill: 0.55 },
    rim: { from: [0.8, 0.5, -1], colour: '#ffe9c8', power: 0.6 },
    env: { room: '#8c9aa6', panels: [[0, 9, 0, 9, 9, 2.4]] },
    exposure: 0.92, contrast: 0.18, saturation: 1.02, vignette: 0.05, glow: 0.2,
  },
  'toy-evening': {
    backdrop: { wall: '#ffb27a', floor: '#c98f6a' },
    key: { from: [-0.95, 0.4, 0.45], colour: '#ffb063', power: 3.3, width: 0.05 },
    sky: { top: '#9db2ea', horizon: '#ffc79a', bounce: '#d09a76', power: 1.05, fill: 0.5 },
    rim: { from: [0.8, 0.4, -1], colour: '#ff9d62', power: 1.2 },
    env: { room: '#8a7a80', panels: [[0, 9, 0, 9, 9, 2]] },
    exposure: 0.92, contrast: 0.2, saturation: 1.02, vignette: 0.08, glow: 0.35,
  },
  'toy-night': {
    backdrop: { wall: '#16204d', floor: '#2b3560' },
    key: { from: [0.55, 0.9, 0.35], colour: '#9dbcff', power: 1.15, width: 0.06 },
    sky: { top: '#3f5cc0', horizon: '#3a3f86', bounce: '#2a2f5e', power: 0.62, fill: 0.4 },
    rim: { from: [-0.8, 0.5, -1], colour: '#86a8ff', power: 1 },
    env: { room: '#1c2450', panels: [[0, 9, 0, 9, 9, 1]] },
    exposure: 1.1, contrast: 0.26, saturation: 1.15, vignette: 0.2, glow: 0.6,
  },
};
