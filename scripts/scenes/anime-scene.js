import { dice, fill, H, LOOP, mix, say, TURN, W } from './stage.js';

const SERIF = 'italic 600 $ Georgia, serif';
// A heap of round puffs, painted from the shade to the lit edge.
function cloud(seed, wide, tall) {
  const roll = dice(seed);
  const puffs = Array.from({ length: 70 }, () => {
    const k = roll() * 2 - 1;
    const high = roll() ** 1.4 * (1 - Math.abs(k) ** 1.7);
    return [k * wide, -high * tall, mix(0.13, 0.3, roll()) * tall * (1.15 - high * 0.45)];
  }).sort((a, b) => b[1] - a[1]);
  return (pen, x, y, colours) => {
    colours.forEach(([dx, dy, size, colour]) => {
      pen.fillStyle = colour;
      pen.beginPath();
      for (const [px, py, r] of puffs) {
        const [cx, cy, cr] = [x + px + dx * r, y + py + dy * r, r * size];
        pen.moveTo(cx + cr, cy);
        pen.arc(cx, cy, cr, 0, TURN);
      }
      pen.fill();
    });
  };
}

function train() {
  const heaps = [cloud(7, 430, 620), cloud(12, 360, 330), cloud(31, 300, 240)];
  const roll = dice(9);
  const petals = Array.from({ length: 34 }, () => [roll(), roll(), roll(), mix(7, 15, roll())]);
  return (pen, t) => {
    const k = t / LOOP;
    fill(pen, [
      [0, '#2a3f8f'],
      [0.3, '#5d6fc4'],
      [0.52, '#f08fa0'],
      [0.68, '#ffc48a'],
      [0.8, '#ffe6b0'],
    ]);
    const sun = pen.createRadialGradient(610, 1085, 0, 610, 1085, 620);
    sun.addColorStop(0, 'rgba(255,246,214,1)');
    sun.addColorStop(0.12, 'rgba(255,232,170,.95)');
    sun.addColorStop(1, 'rgba(255,170,130,0)');
    pen.fillStyle = sun;
    pen.fillRect(0, 0, W, H);
    const lit = (a, b, c) => [
      [0, 0, 1, a],
      [0.14, 0.1, 0.86, b],
      [0.3, 0.2, 0.62, c],
    ];
    heaps[0](pen, 250 + k * 36, 1010, lit('#a77cc0', '#e79bb4', '#ffd9c2'));
    heaps[1](pen, 720 + k * 60, 1050, lit('#b787bd', '#f3a8ab', '#ffe3c0'));
    heaps[2](pen, 120 + k * 90, 1120, lit('#c78fb4', '#fbb9a4', '#fff0cf'));
    pen.fillStyle = '#5a3a72';
    pen.beginPath();
    pen.moveTo(0, 1190);
    for (let x = 0; x <= W; x += 24) pen.lineTo(x, 1165 + 22 * Math.sin(x / 90) + 14 * Math.sin(x / 37));
    pen.lineTo(W, H);
    pen.lineTo(0, H);
    pen.fill();
    const ground = pen.createLinearGradient(0, 1230, 0, H);
    ground.addColorStop(0, '#3a2656');
    ground.addColorStop(1, '#1b1232');
    pen.fillStyle = ground;
    pen.fillRect(0, 1262, W, H);
    const head = -760 + k * 2100;
    for (let car = 0; car < 3; car++) {
      const x = head - car * 372 + 380;
      pen.fillStyle = '#241640';
      pen.beginPath();
      pen.roundRect(x, 1140, 360, 118, 16);
      pen.fill();
      for (let i = 0; i < 6; i++) {
        pen.fillStyle = i % 5 ? '#ffe7a3' : '#ffd27d';
        pen.fillRect(x + 22 + i * 55, 1162, 42, 44);
      }
    }
    pen.strokeStyle = '#1f1338';
    pen.lineWidth = 5;
    pen.beginPath();
    (pen.moveTo(0, 1264), pen.lineTo(W, 1264));
    pen.stroke();
    for (const x of [140, 740]) {
      pen.fillStyle = '#1f1338';
      pen.fillRect(x, 640, 15, 640);
      pen.fillRect(x - 62, 690, 140, 10);
      pen.fillRect(x - 46, 740, 108, 8);
    }
    pen.lineWidth = 3;
    for (const [y, sag] of [
      [690, 60],
      [740, 70],
    ])
      for (const side of [-1, 1]) {
        pen.beginPath();
        pen.moveTo(-460 + side * 60, y);
        pen.quadraticCurveTo(-150, y + sag, 148 + side * 60, y);
        pen.quadraticCurveTo(448, y + sag, 748 + side * 60, y);
        pen.quadraticCurveTo(1050, y + sag, 1340, y);
        pen.stroke();
      }
    for (const [a, b, c, r] of petals) {
      const x = ((a + k * (0.5 + c * 0.5)) % 1) * (W + 80) - 40;
      const y = ((b + k * (c > 0.5 ? 1 : 0.5)) % 1) * H;
      pen.save();
      pen.translate(x, y);
      pen.rotate((c + k * 2) * TURN);
      pen.fillStyle = c > 0.4 ? '#ffd0dc' : '#ffb1c6';
      pen.beginPath();
      pen.ellipse(0, 0, r, r * 0.55, 0, 0, TURN);
      pen.fill();
      pen.restore();
    }
    say(pen, ['The last train home'], { font: SERIF, size: 66, y: 1390, shade: 'rgba(20,10,40,.8)' });
  };
}

function comet() {
  const roll = dice(22);
  const stars = Array.from({ length: 420 }, () => [roll() * W, roll() ** 1.3 * 1010, roll() ** 3 * 3.4 + 0.8, roll()]);
  const heaps = [cloud(41, 520, 190), cloud(44, 460, 150)];
  const hill = (pen, y, tall, colour, shift) => {
    pen.fillStyle = colour;
    pen.beginPath();
    pen.moveTo(0, H);
    for (let x = 0; x <= W; x += 12)
      pen.lineTo(x, y - tall * Math.sin((x / W) * 2.4 + shift) - 9 * Math.sin(x / 26 + shift));
    pen.lineTo(W, H);
    pen.fill();
  };
  return (pen, t) => {
    const k = t / LOOP;
    fill(pen, [
      [0, '#0b1145'],
      [0.35, '#273a93'],
      [0.6, '#7b58b8'],
      [0.72, '#f29bb0'],
      [0.8, '#ffd9a8'],
    ]);
    const haze = pen.createLinearGradient(0, 900, W, 120);
    haze.addColorStop(0.2, 'rgba(120,190,255,0)');
    haze.addColorStop(0.5, 'rgba(150,200,255,.28)');
    haze.addColorStop(0.8, 'rgba(120,190,255,0)');
    pen.fillStyle = haze;
    pen.fillRect(0, 0, W, 1100);
    for (const [x, y, r, p] of stars) {
      pen.fillStyle = `rgba(255,255,255,${0.55 + 0.45 * Math.sin((k * 2 + p) * TURN)})`;
      pen.beginPath();
      pen.arc(x, y, r, 0, TURN);
      pen.fill();
    }
    for (const [x0, y0, long, wide, shift] of [
      [640, 330, 900, 34, 0],
      [760, 170, 420, 14, 0.2],
      [420, 250, 300, 10, 0.5],
    ]) {
      const [x, y] = [x0 - 130 * (k + shift), y0 + 95 * (k + shift)];
      const [ux, uy] = [0.81, -0.59];
      const tail = pen.createLinearGradient(x, y, x + ux * long, y + uy * long);
      tail.addColorStop(0, 'rgba(255,255,255,.98)');
      tail.addColorStop(0.14, 'rgba(140,225,255,.8)');
      tail.addColorStop(0.5, 'rgba(190,130,255,.4)');
      tail.addColorStop(1, 'rgba(190,130,255,0)');
      pen.fillStyle = tail;
      pen.beginPath();
      pen.arc(x, y, wide * 0.5, 0.94, 0.94 + Math.PI);
      pen.lineTo(x + ux * long, y + uy * long);
      pen.fill();
      const glow = pen.createRadialGradient(x, y, 0, x, y, wide * 4);
      glow.addColorStop(0, 'rgba(255,255,255,.95)');
      glow.addColorStop(0.2, 'rgba(190,240,255,.5)');
      glow.addColorStop(1, 'rgba(160,210,255,0)');
      pen.fillStyle = glow;
      pen.fillRect(x - 200, y - 200, 400, 400);
    }
    const lit = (a, b, c) => [
      [0, 0, 1, a],
      [0.1, -0.12, 0.84, b],
      [0.18, -0.26, 0.55, c],
    ];
    heaps[0](pen, 180 + k * 40, 1120, lit('#6b4fa6', '#b173b4', '#f7a9b4'));
    heaps[1](pen, 760 + k * 60, 1130, lit('#7a56ab', '#c97fb3', '#ffc0b0'));
    hill(pen, 1130, 60, '#3a2c74', 0.4);
    hill(pen, 1215, 90, '#1d184c', 1.1);
    const wind = 6 * Math.sin(k * TURN);
    pen.fillStyle = '#0c0a2b';
    hill(pen, 1300, 105, '#0c0a2b', 0.35);
    // two friends who look up
    for (const [x, tall, hair] of [
      [404, 1, 1],
      [486, 1.12, 0],
    ]) {
      const foot = 1212;
      const top = foot - 150 * tall;
      pen.fillStyle = '#0c0a2b';
      pen.beginPath();
      pen.arc(x, top, 24, 0, TURN);
      pen.fill();
      pen.beginPath();
      pen.moveTo(x - 17, top + 22);
      pen.lineTo(x + 17, top + 22);
      pen.lineTo(x + (hair ? 34 : 21), foot - 52);
      pen.lineTo(x - (hair ? 34 : 21), foot - 52);
      pen.fill();
      pen.fillRect(x - 14, foot - 56, 10, 80);
      pen.fillRect(x + 5, foot - 56, 10, 80);
      if (hair) {
        pen.beginPath();
        pen.moveTo(x - 22, top - 10);
        pen.quadraticCurveTo(x - 66 - wind, top + 26, x - 74 - wind * 2, top + 74);
        pen.quadraticCurveTo(x - 38, top + 58, x - 4, top + 26);
        pen.fill();
      } else {
        for (let i = 0; i < 5; i++) {
          pen.beginPath();
          pen.moveTo(x - 24 + i * 10, top - 6);
          pen.lineTo(x - 26 + i * 12 - wind * 0.5, top - 38);
          pen.lineTo(x - 10 + i * 9, top - 12);
          pen.fill();
        }
      }
    }
    say(pen, ['The night', 'the sky fell'], { font: SERIF, size: 68, y: 1368, shade: 'rgba(4,2,30,.9)' });
  };
}
export const scenes = [comet, train];
