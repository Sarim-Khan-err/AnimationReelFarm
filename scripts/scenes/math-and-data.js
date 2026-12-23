import { H, LOOP, say, span, TURN, W } from './stage.js';

const FONT = '500 $ Geist, sans-serif';
const back = (pen) => {
  pen.fillStyle = '#15171c';
  pen.fillRect(0, 0, W, H);
  pen.strokeStyle = 'rgba(255,255,255,.045)';
  pen.lineWidth = 2;
  for (let i = 1; i < 16; i++) {
    pen.beginPath();
    if (i < 9) (pen.moveTo(i * 96, 0), pen.lineTo(i * 96, H));
    (pen.moveTo(0, i * 96), pen.lineTo(W, i * 96));
    pen.stroke();
  }
};

// Circles on circles whose tip draws a heart.
function circles() {
  const N = 160;
  const heart = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * TURN;
    return [16 * Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))];
  });
  const arms = [1, -1, 2, -2, 3, -3, 4, -4].map((turns) => {
    let re = 0;
    let im = 0;
    heart.forEach(([x, y], i) => {
      const a = (-turns * i * TURN) / N;
      re += x * Math.cos(a) - y * Math.sin(a);
      im += x * Math.sin(a) + y * Math.cos(a);
    });
    return { turns, size: (Math.hypot(re, im) / N) * 21, start: Math.atan2(im, re) };
  });
  const tip = (k, each) => {
    let x = W / 2;
    let y = H * 0.44;
    for (const { turns, size, start } of arms) {
      const a = start + turns * k * TURN;
      each?.(x, y, size);
      [x, y] = [x + size * Math.cos(a), y + size * Math.sin(a)];
      each?.(x, y);
    }
    return [x, y];
  };
  return (pen, t) => {
    back(pen);
    const k = t / LOOP;
    for (let i = 0; i < 260; i++) {
      const age = 1 - i / 260;
      const [a, b] = [tip(k - age * 0.96), tip(k - (age - 1 / 260) * 0.96)];
      pen.strokeStyle = `hsl(${190 + age * 150} 90% ${72 - age * 18}% / ${1 - age * 0.75})`;
      pen.lineWidth = 11;
      pen.lineCap = 'round';
      pen.beginPath();
      pen.moveTo(...a);
      pen.lineTo(...b);
      pen.stroke();
    }
    let last;
    tip(k, (x, y, size) => {
      if (size) {
        pen.strokeStyle = 'rgba(255,255,255,.32)';
        pen.lineWidth = 3;
        pen.beginPath();
        pen.arc(x, y, size, 0, TURN);
        pen.stroke();
        last = [x, y];
      } else {
        pen.strokeStyle = '#fff';
        pen.lineWidth = 4;
        pen.beginPath();
        pen.moveTo(...last);
        pen.lineTo(x, y);
        pen.stroke();
      }
    });
    const [x, y] = tip(k);
    pen.fillStyle = '#ffd35c';
    pen.beginPath();
    pen.arc(x, y, 13, 0, TURN);
    pen.fill();
    say(pen, ['Every shape is', ['a sum of circles', '#ffd35c']], { font: FONT, size: 66, y: H * 0.77 });
  };
}

// The primes on a spiral, seen from further and further away.
function primes() {
  const MOST = 9000;
  const dead = new Uint8Array(MOST);
  const found = [];
  for (let n = 2; n < MOST; n++) {
    if (dead[n]) continue;
    found.push(n);
    for (let m = n * n; m < MOST; m += n) dead[m] = 1;
  }
  return (pen, t) => {
    back(pen);
    const reach = 60 * (MOST / 60) ** span(t, -0.6, 4.3);
    const scale = 400 / reach;
    let count = 0;
    for (const p of found) {
      if (p > reach * 1.9) break;
      if (p <= reach) count++;
      const x = W / 2 + Math.cos(p) * p * scale;
      const y = H * 0.42 + Math.sin(p) * p * scale;
      const far = p / reach;
      pen.fillStyle = `hsl(${172 + 60 * Math.min(1, far)} 85% 66% / ${far > 1 ? Math.max(0, 1.9 - far) : 1})`;
      pen.beginPath();
      pen.arc(x, y, Math.max(3.4, 9 - reach / 1100), 0, TURN);
      pen.fill();
    }
    say(pen, ['Where do the', ['primes hide?', '#5ff0d0']], { font: FONT, size: 72, y: H * 0.77 });
    say(pen, [`${count.toLocaleString('en')} found`], {
      font: '500 $ Geist, sans-serif',
      size: 34,
      y: H * 0.9,
      colour: '#9aa3b2',
    });
  };
}
export const scenes = [circles, primes];
