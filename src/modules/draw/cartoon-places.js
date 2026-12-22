// The places of the Cartoon look: a park, a room, and a street by day and at night.
// In:  a canvas of 1080 by 1920, the setting of the scene and the time in seconds. Out: pixels.
// Colours stay pale, so that the character and the pictures stand out. She stands at y = 1430.
// Nothing bright is behind the pictures, which are around (205, 860) and (875, 860).
import { cloud, curve, dot, fill, flat, ring, sky } from './cartoon-shapes.js';
import { street } from './cartoon-street.js';

export function drawPlace(ctx, name, t, props = []) {
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  if (name === 'room') room(ctx);
  else if (name === 'city' || name === 'night') street(ctx, name === 'night', t, props);
  else park(ctx, t, props);
  ctx.restore();
}

function park(ctx, t, props) {
  sky(ctx, '#B9E2F6', '#FFF8E8');
  if (!props.some((p) => p.icon === 'sun')) {
    ctx.globalAlpha = 0.4;
    dot(ctx, '#FFF3C2', 180, 190, 120);
    ctx.globalAlpha = 1;
    dot(ctx, '#FFE99A', 180, 190, 78);
  }
  cloud(ctx, '#FFFFFF', 640 + t * 7, 175, 1);
  cloud(ctx, '#FFFFFF', 180 + t * 5, 640, 0.8);
  // far hills with small trees, and then the lawn
  curve(ctx, '#D3ECD2', [-40, 1060, 200, 930, 560, 1080, 820, 940, 1120, 1040]);
  for (const [x, y, size] of [
    [470, 1040, 0.5],
    [545, 1050, 0.65],
    [615, 1046, 0.45],
  ])
    tree(ctx, x, y, size, '#BFE0BC');
  curve(ctx, '#C2E4AE', [-40, 1180, 240, 1120, 540, 1190, 840, 1130, 1120, 1170]);
  tree(ctx, 20, 1240, 2, '#ABD8A2');
  tree(ctx, 1085, 1215, 1.5, '#B3DCA8');
  bench(ctx, 690, 1290);
  // the path under her feet
  curve(ctx, '#F5E8C8', [-40, 1372, 260, 1352, 540, 1370, 820, 1386, 1120, 1362]);
  curve(ctx, '#B4DDA0', [-40, 1540, 260, 1522, 540, 1536, 820, 1556, 1120, 1530]);
  for (const [x, y, colour] of [
    [110, 1640, '#FFFFFF'],
    [250, 1780, '#FFE08A'],
    [420, 1660, '#F9BFC9'],
    [690, 1750, '#FFFFFF'],
    [850, 1640, '#FFE08A'],
    [985, 1800, '#F9BFC9'],
  ])
    flower(ctx, x, y, colour);
}

function tree(ctx, x, y, size, colour) {
  const at = (n) => n * size;
  fill(ctx, '#DDBE94', () => ctx.roundRect(x - at(15), y - at(120), at(30), at(125), at(8)));
  fill(ctx, colour, () => {
    ctx.moveTo(x - at(60), y - at(90));
    ctx.bezierCurveTo(x - at(125), y - at(95), x - at(125), y - at(190), x - at(72), y - at(200));
    ctx.bezierCurveTo(x - at(70), y - at(280), x + at(70), y - at(280), x + at(72), y - at(200));
    ctx.bezierCurveTo(x + at(125), y - at(190), x + at(125), y - at(95), x + at(60), y - at(90));
    ctx.quadraticCurveTo(x, y - at(66), x - at(60), y - at(90));
  });
}

function bench(ctx, x, y) {
  for (const leg of [24, 196]) fill(ctx, '#C9BFD9', () => ctx.roundRect(x + leg, y - 62, 14, 66, 5));
  for (const [up, high] of [
    [128, 24],
    [96, 24],
    [62, 18],
  ])
    fill(ctx, '#EBD2AA', () => ctx.roundRect(x, y - up, 234, high, 9));
}

function flower(ctx, x, y, colour) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 5, y + 22, x, y + 44);
  ctx.strokeStyle = '#93C784';
  ctx.lineWidth = 7;
  ctx.stroke();
  for (let i = 0; i < 5; i++) dot(ctx, colour, x + Math.sin(i * 1.257) * 13, y - Math.cos(i * 1.257) * 13, 10);
  dot(ctx, '#F5B95F', x, y, 8);
}

function room(ctx) {
  flat(ctx, '#FCF2E0', -40, -40, 1160, 1400);
  for (let x = -14; x < 1120; x += 108) flat(ctx, '#FAEBD2', x, -40, 54, 1200);
  // the window, between the places of the two pictures
  fill(ctx, '#FFFFFF', () => ctx.roundRect(388, 636, 304, 384, 16));
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(408, 656, 264, 344, 8);
  ctx.clip();
  flat(ctx, '#CDEAF7', 400, 640, 280, 380);
  cloud(ctx, '#FFFFFF', 520, 740, 0.5);
  curve(ctx, '#CBE7C4', [400, 930, 460, 890, 540, 930, 610, 960, 690, 900]);
  ctx.restore();
  flat(ctx, '#FFFFFF', 533, 650, 14, 356);
  flat(ctx, '#FFFFFF', 400, 806, 280, 14);
  for (const s of [-1, 1])
    fill(ctx, '#F9D6CB', () => {
      ctx.moveTo(540 + s * 196, 618);
      ctx.lineTo(540 + s * 104, 618);
      ctx.quadraticCurveTo(540 + s * 112, 850, 540 + s * 168, 900);
      ctx.quadraticCurveTo(540 + s * 150, 980, 540 + s * 164, 1040);
      ctx.lineTo(540 + s * 200, 1040);
      ctx.closePath();
    });
  fill(ctx, '#E8CDA6', () => ctx.roundRect(326, 604, 428, 18, 9));
  // lower wall and floor
  flat(ctx, '#ECE4FA', -40, 1130, 1160, 200);
  for (let x = 60; x < 1080; x += 192) ring(ctx, '#DDD2F3', () => ctx.roundRect(x, 1172, 150, 118, 10));
  flat(ctx, '#FFFFFF', -40, 1118, 1160, 20);
  shelf(ctx);
  plant(ctx, 1000, 1352);
  flat(ctx, '#FFFFFF', -40, 1326, 1160, 24);
  flat(ctx, '#EDD5AE', -40, 1350, 1160, 640);
  const boards = [1350, 1392, 1450, 1530, 1636, 1772, 1940];
  boards.slice(0, -1).forEach((y, i) => {
    flat(ctx, '#DEC094', -40, y, 1160, 4);
    for (let x = 90 + ((i * 230) % 360); x < 1120; x += 360) flat(ctx, '#DEC094', x, y, 4, boards[i + 1] - y);
  });
  for (const [colour, wide, high] of [
    ['#CDBDF8', 452, 74],
    ['#E9E1FF', 410, 62],
    ['#DACEFC', 350, 48],
  ]) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(540, 1446, wide, high, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function shelf(ctx) {
  fill(ctx, '#EBCFA5', () => ctx.roundRect(-30, 1080, 210, 260, 12));
  for (const y of [1100, 1216]) {
    flat(ctx, '#D8B98A', -30, y, 192, 100);
    const books = ['#F4B9A9', '#BFE0D0', '#FBE0A0', '#CFC3F5', '#F6CBD6'];
    books.forEach((colour, i) => {
      const high = 62 + ((i * 17 + y) % 5) * 7;
      flat(ctx, colour, 4 + i * 29, y + 100 - high, 25, high);
    });
  }
}

function plant(ctx, x, y) {
  for (const [dx, up, lean] of [
    [-78, 170, -60],
    [74, 180, 60],
    [-34, 236, -30],
    [40, 226, 34],
    [2, 262, 0],
  ])
    fill(ctx, '#B5DBB4', () => {
      ctx.moveTo(x, y - 96);
      ctx.quadraticCurveTo(x + dx + lean * 0.2 - 34, y - up * 0.8, x + dx, y - up);
      ctx.quadraticCurveTo(x + dx + lean * 0.2 + 34, y - up * 0.7, x, y - 96);
    });
  fill(ctx, '#F6C3AE', () => {
    ctx.moveTo(x - 56, y - 106);
    ctx.lineTo(x + 56, y - 106);
    ctx.lineTo(x + 42, y);
    ctx.lineTo(x - 42, y);
    ctx.closePath();
  });
}
