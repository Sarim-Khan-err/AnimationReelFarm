// The street of the Cartoon look. Night is the same street with other colours, a moon and lights in the shops.
import { cloud, dot, fill, flat, sky } from './cartoon-shapes.js';

const DAY = {
  sky: ['#BBDFF5', '#FFF6E6'],
  far: '#DCE5F4',
  walls: ['#F9DCCF', '#D5ECE1', '#FBE9C2', '#DDDAF5', '#F7D8E1'],
  window: '#FFFFFF',
  shop: '#EAF5FA',
  awning: ['#F6B7A6', '#B9C9F2', '#A9D9C4', '#F3CF86', '#CDBDF8'],
  stripe: '#FFFFFF',
  pavement: '#EFEAE4',
  joint: '#DED7CF',
  kerb: '#D3CCC6',
  road: '#C6CAD8',
  cloud: '#FFFFFF',
};
const NIGHT = {
  sky: ['#2B3978', '#8F9DDE'],
  far: '#7584CB',
  walls: ['#8E9BDB', '#8492D4', '#97A3E0', '#8A97D8', '#929FDD'],
  window: '#7382C8',
  shop: '#FFE7A6',
  awning: ['#C08FBF', '#6F7FCB', '#7FB0C8', '#B9A6D0', '#8F7FD6'],
  stripe: '#C3CBF1',
  pavement: '#A3AEE2',
  joint: '#8F9BD5',
  kerb: '#8490CC',
  road: '#7480BF',
  cloud: '#6272BA',
};
// Each house: left edge, width, top of the wall, and the shape of its roof.
const HOUSES = [
  [-40, 214, 830, 'steps'],
  [174, 196, 905, 'flat'],
  [370, 232, 770, 'round'],
  [602, 198, 890, 'steps'],
  [800, 320, 810, 'flat'],
];
const BASE = 1366;

export function street(ctx, night, t, props) {
  const c = night ? NIGHT : DAY;
  sky(ctx, ...c.sky);
  if (night) stars(ctx, t, props);
  else if (!props.some((p) => p.icon === 'sun')) {
    ctx.globalAlpha = 0.4;
    dot(ctx, '#FFF3C2', 180, 190, 116);
    ctx.globalAlpha = 1;
    dot(ctx, '#FFE99A', 180, 190, 74);
  }
  cloud(ctx, c.cloud, 760 + t * 6, 200, 0.9);
  cloud(ctx, c.cloud, 300 + t * 4, 650, 0.7);
  for (const [x, w, top] of [
    [-40, 150, 730],
    [130, 120, 640],
    [270, 90, 740],
    [560, 130, 660],
    [710, 90, 590],
    [820, 150, 700],
    [990, 120, 620],
  ])
    flat(ctx, c.far, x, top, w, BASE - top);
  HOUSES.forEach((h, i) => house(ctx, c, h, i));
  lamp(ctx, c, night, 48);
  // she stands on the pavement
  flat(ctx, c.pavement, -40, BASE, 1160, 170);
  for (let x = -60; x < 1200; x += 190) {
    ctx.beginPath();
    ctx.moveTo(x + (x - 540) * 0.02, BASE);
    ctx.lineTo(x + (x - 540) * 0.16, BASE + 170);
    ctx.strokeStyle = c.joint;
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  flat(ctx, c.joint, -40, BASE, 1160, 8);
  flat(ctx, c.kerb, -40, BASE + 164, 1160, 30);
  flat(ctx, c.road, -40, BASE + 194, 1160, 420);
  for (let x = 30; x < 1080; x += 280) {
    ctx.fillStyle = c.stripe;
    ctx.beginPath();
    ctx.roundRect(x, 1716, 150, 20, 10);
    ctx.fill();
  }
}

function house(ctx, c, [x, w, top, roof], i) {
  const wall = c.walls[i];
  fill(ctx, wall, () => {
    ctx.moveTo(x, BASE);
    ctx.lineTo(x, top);
    if (roof === 'round') ctx.bezierCurveTo(x + w * 0.1, top - 110, x + w * 0.9, top - 110, x + w, top);
    else if (roof === 'steps') {
      for (const [across, up] of [
        [0.18, 0],
        [0.18, 34],
        [0.34, 34],
        [0.34, 68],
        [0.66, 68],
        [0.66, 34],
        [0.82, 34],
        [0.82, 0],
      ])
        ctx.lineTo(x + w * across, top - up);
      ctx.lineTo(x + w, top);
    } else ctx.lineTo(x + w, top);
    ctx.lineTo(x + w, BASE);
    ctx.closePath();
  });
  if (roof === 'flat') fill(ctx, wall, () => ctx.roundRect(x - 8, top - 16, w + 16, 30, 8));
  // windows with a round top
  const across = w > 300 ? 3 : 2;
  const gap = w / across;
  for (let y = top + 46; y < 1100; y += 104)
    for (let n = 0; n < across; n++) {
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = c.window;
      ctx.beginPath();
      ctx.roundRect(x + gap * (n + 0.5) - 23, y, 46, 66, [23, 23, 5, 5]);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  shop(ctx, c, x, w, i);
}

function shop(ctx, c, x, w, i) {
  const [left, wide] = [x + 20, w - 40];
  fill(ctx, c.shop, () => ctx.roundRect(left, 1200, wide * 0.6, 128, 6));
  fill(ctx, c.shop, () => ctx.roundRect(left + wide * 0.68, 1200, wide * 0.32, 164, 6));
  // the awning: stripes that end in half circles
  const count = Math.round(w / 34);
  const each = (w - 16) / count;
  for (let n = 0; n < count; n++) {
    ctx.fillStyle = n % 2 ? c.stripe : c.awning[i];
    ctx.beginPath();
    ctx.roundRect(x + 8 + n * each, 1158, each + 0.5, 66, [0, 0, each / 2, each / 2]);
    ctx.fill();
  }
}

function lamp(ctx, c, night, x) {
  if (night) {
    ctx.globalAlpha = 0.25;
    dot(ctx, '#FFE7A6', x, 1000, 96);
    ctx.globalAlpha = 1;
  }
  fill(ctx, c.kerb, () => ctx.roundRect(x - 7, 1020, 14, 350, 6));
  fill(ctx, c.kerb, () => ctx.roundRect(x - 20, 1346, 40, 26, 8));
  fill(ctx, night ? '#FFE7A6' : '#FFFFFF', () => ctx.arc(x, 1000, 34, 0, Math.PI * 2));
  fill(ctx, c.kerb, () => ctx.roundRect(x - 26, 1028, 52, 14, 7));
}

function stars(ctx, t, props) {
  for (let i = 0; i < 34; i++) {
    const bright = 0.6 + 0.4 * Math.sin(t * 1.5 + i * 2.1);
    ctx.globalAlpha = bright;
    dot(ctx, '#FFFFFF', (i * 397 + 60) % 1080, 40 + ((i * 251) % 560), 3 + (i % 4));
  }
  ctx.globalAlpha = 1;
  if (props.some((p) => p.icon === 'moon')) return;
  ctx.globalAlpha = 0.18;
  dot(ctx, '#FFF6D8', 190, 200, 112);
  ctx.globalAlpha = 1;
  dot(ctx, '#FFF6D8', 190, 200, 74);
  for (const [dx, dy, r] of [
    [-24, -18, 14],
    [22, 14, 18],
    [-10, 34, 9],
  ])
    dot(ctx, '#F2E4B8', 190 + dx, 200 + dy, r);
}
