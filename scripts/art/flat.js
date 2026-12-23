// Cartoons: hills at sunset in flat shapes, with sprayed shadows.
import { dice, sheet } from './paper.js';

export const size = [1, 1];
export async function draw(width, height) {
  const [canvas, pen] = sheet(width, height);
  const roll = dice(9);
  pen.scale(width / 1000, height / 1000);
  // Dots inside a shape that get fewer away from its edge line.
  const spray = (shape, colour, from, to, dots, turn = 0) => {
    pen.save();
    pen.clip(shape);
    pen.fillStyle = colour;
    pen.globalAlpha = 0.5;
    for (let i = 0; i < dots; i++) {
      const [x, y] = [roll() * 1000, from + (to - from) * roll()];
      const at = (y - from + turn * (x - 500)) / (to - from);
      if (roll() < Math.pow(Math.max(0, 1 - at), 1.8)) pen.fillRect(x, y, 1.7, 1.7);
    }
    pen.restore();
  };
  const all = new Path2D('M0 0H1000V1000H0Z');
  const sky = pen.createLinearGradient(0, 0, 0, 640);
  sky.addColorStop(0, '#1f2a5c');
  sky.addColorStop(0.55, '#c4506a');
  sky.addColorStop(1, '#f6a15b');
  pen.fillStyle = sky;
  pen.fill(all);
  const sun = new Path2D();
  sun.arc(640, 420, 132, 0, 7);
  pen.fillStyle = '#ffe2a8';
  pen.fill(sun);
  spray(sun, '#f08a4b', 560, 300, 30000);
  pen.fillStyle = '#f7b48a';
  for (const [x, y, w] of [
    [90, 210, 250],
    [180, 236, 230],
    [560, 150, 300],
    [690, 176, 210],
    [420, 470, 330],
    [380, 496, 180],
  ]) {
    pen.globalAlpha = 0.75;
    pen.beginPath();
    pen.roundRect(x, y, w, 14, 7);
    pen.fill();
  }
  pen.globalAlpha = 1;
  const hill = (points, bottom = 1000) => {
    const path = new Path2D(`M-20 ${points[0]}`);
    const step = 1040 / (points.length - 1);
    for (let i = 1; i < points.length; i++) {
      const [x0, x1] = [-20 + step * (i - 1), -20 + step * i];
      path.bezierCurveTo(x0 + step / 2, points[i - 1], x1 - step / 2, points[i], x1, points[i]);
    }
    path.lineTo(1020, bottom);
    path.lineTo(-20, bottom);
    path.closePath();
    return path;
  };
  const layers = [
    [[590, 520, 600, 540, 610, 530], '#a9435f', '#7a2b55'],
    [[640, 680, 600, 690, 620, 660], '#74305a', '#481d47'],
    [[760, 700, 770, 690, 760, 720], '#472450', '#26143a'],
    [[830, 860, 800, 880, 820, 800], '#241a42', '#120d28'],
  ];
  for (const [points, colour, shade] of layers) {
    const path = hill(points);
    pen.fillStyle = colour;
    pen.fill(path);
    spray(path, shade, Math.min(...points) + 210, Math.min(...points) - 30, 90000, 0.18);
  }
  // Two rows of narrow trees give the hills their size.
  const tree = (x, y, h, colour) => {
    pen.fillStyle = colour;
    pen.beginPath();
    pen.ellipse(x, y - h / 2, h * 0.17, h / 2, 0, 0, 7);
    pen.fill();
  };
  for (let i = 0; i < 9; i++) tree(90 + i * 27 + roll() * 9, 716 + roll() * 12, 58 + roll() * 34, '#26143a');
  for (let i = 0; i < 6; i++) tree(770 + i * 36 + roll() * 10, 838 + roll() * 10, 96 + roll() * 62, '#120d28');
  return canvas;
}
