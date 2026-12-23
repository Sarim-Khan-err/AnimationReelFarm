import { dice, fill, H, LOOP, say, span, TURN, vignette, W } from './stage.js';

// One gold line that folds into a rosette.
function rosette() {
  const FOLDS = 12;
  const point = (k, ring) => {
    const a = k * TURN * 5;
    const r = 300 * ring * (0.62 + 0.38 * Math.cos((a * FOLDS) / 5));
    return [W / 2 + r * Math.cos(a), H * 0.41 + r * Math.sin(a)];
  };
  const roll = dice(4);
  const dust = Array.from({ length: 90 }, () => [roll() * W, roll() * H, roll() * 2.6 + 0.6, roll()]);
  return (pen, t) => {
    fill(pen, [
      [0, '#04231c'],
      [0.5, '#0a3b2e'],
      [1, '#021510'],
    ]);
    for (const [x, y, r, p] of dust) {
      pen.fillStyle = `rgba(255,224,150,${0.25 + 0.25 * Math.sin((t / LOOP + p) * TURN)})`;
      pen.beginPath();
      pen.arc(x, y, r, 0, TURN);
      pen.fill();
    }
    const done = span(t, -0.5, 3.4);
    pen.save();
    pen.lineJoin = 'round';
    for (const [ring, width, strength] of [
      [1.16, 3, 0.45],
      [0.86, 5, 1],
      [0.5, 3, 0.7],
    ]) {
      pen.beginPath();
      for (let i = 0; i <= 900 * done; i++) pen.lineTo(...point(i / 900, ring));
      Object.assign(pen, { strokeStyle: `rgba(255,205,105,${strength})`, lineWidth: width });
      Object.assign(pen, { shadowColor: '#ffb938', shadowBlur: 26 });
      pen.stroke();
      const [x, y] = point(done, ring);
      pen.fillStyle = '#fff6da';
      pen.beginPath();
      pen.arc(x, y, width * 2.2, 0, TURN);
      pen.fill();
    }
    pen.restore();
    vignette(pen, 0.5);
    const serif = '500 $ Georgia, serif';
    say(pen, ['One line,', ['twelve folds', '#ffd27a']], { font: serif, size: 78, y: H * 0.77, colour: '#f6efdc' });
  };
}

// A small sum that grows, told with cards, a line and a counter.
function counter() {
  const card = (pen, x, y, w, h, r) => {
    pen.save();
    Object.assign(pen, { shadowColor: 'rgba(24,32,74,.18)', shadowBlur: 60, shadowOffsetY: 24, fillStyle: '#fff' });
    pen.beginPath();
    pen.roundRect(x, y, w, h, r);
    pen.fill();
    pen.restore();
  };
  return (pen, t) => {
    pen.fillStyle = '#eef1f8';
    pen.fillRect(0, 0, W, H);
    pen.fillStyle = '#d3d9ea';
    for (let x = 36; x < W; x += 72)
      for (let y = 36; y < H; y += 72) {
        pen.beginPath();
        pen.arc(x, y, 3, 0, TURN);
        pen.fill();
      }
    const grow = span(t, 0.2, 3.2);
    const lift = (1 - span(t, -0.4, 0.5)) * 90;
    card(pen, 82, 330 + lift, W - 164, 720, 56);
    const text = { font: '600 $ Geist, sans-serif', align: 'left', x: 146 };
    say(pen, ['One coffee less a day'], { ...text, size: 40, y: 418 + lift, colour: '#667089' });
    say(pen, [`$${Math.round(grow * 1460).toLocaleString('en')}`], {
      ...text,
      size: 150,
      y: 540 + lift,
      colour: '#10131c',
    });
    const curve = (k) => [146 + k * (W - 292), 960 + lift - 270 * k ** 1.6];
    pen.beginPath();
    for (let i = 0; i <= 60; i++) pen.lineTo(...curve((i / 60) * grow));
    const path = new Path2D();
    for (let i = 0; i <= 60; i++) path.lineTo(...curve((i / 60) * grow));
    const [tx, ty] = curve(grow);
    const under = new Path2D(path);
    under.lineTo(tx, 970 + lift);
    under.lineTo(146, 970 + lift);
    const tint = pen.createLinearGradient(0, 690, 0, 970);
    tint.addColorStop(0, 'rgba(70,92,255,.34)');
    tint.addColorStop(1, 'rgba(70,92,255,0)');
    pen.fillStyle = tint;
    pen.fill(under);
    Object.assign(pen, { strokeStyle: '#465cff', lineWidth: 13, lineCap: 'round', lineJoin: 'round' });
    pen.stroke(path);
    pen.fillStyle = '#fff';
    pen.beginPath();
    pen.arc(tx, ty, 19, 0, TURN);
    pen.fill();
    pen.lineWidth = 10;
    pen.stroke();
    ['Week', 'Month', 'Year'].forEach((name, i) => {
      const on = Math.min(2, Math.floor(grow * 3)) === i;
      const pop = span(t, 0.3 + i * 0.15, 0.8 + i * 0.15);
      card(pen, 82 + i * 240, 1096 + (1 - pop) * 80, 220, 96, 48);
      if (on) {
        pen.fillStyle = '#10131c';
        pen.beginPath();
        pen.roundRect(82 + i * 240, 1096, 220, 96, 48);
        pen.fill();
      }
      const size = { font: '600 $ Geist, sans-serif', size: 38, x: 192 + i * 240, y: 1146 + (1 - pop) * 80 };
      say(pen, [name], { ...size, colour: on ? '#fff' : '#667089' });
    });
    say(pen, ['Small habits', ['add up fast', '#465cff']], {
      font: '700 $ Geist, sans-serif',
      size: 74,
      y: 1310,
      colour: '#10131c',
    });
  };
}
export const scenes = [rosette, counter];
