// The shapes. Each one has its first values and a function that draws it from draw = 0 (nothing) to draw = 1 (all of it).
// 0,0 is the middle of the picture, x to the right, y down, in pixels of a 1080 by 1920 picture.
import { clamp, createRng, lerp } from '/core/runtime/motion.js';

const TAU = Math.PI * 2;

// Draws a part of a line, and the light that runs in front of it
function trace(g, points, from, to, state, colour) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const all = lengths.at(-1);
  const at = (d) => {
    let i = lengths.findIndex((l) => l >= d);
    if (i <= 0) i = 1;
    const p = (d - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
    return [lerp(points[i - 1][0], points[i][0], p), lerp(points[i - 1][1], points[i][1], p)];
  };
  const [a, b] = [from * all, to * all];
  if (b - a < 0.5) return;
  if (state.dots) {
    // A dotted line: the same light, in steps
    const step = state.dots;
    for (let d = Math.ceil(a / step) * step; d <= b; d += step) {
      const [x, y] = at(d);
      g.beginPath();
      g.arc(x, y, g.lineWidth * 0.62, 0, TAU);
      g.fill();
    }
  } else {
    g.beginPath();
    g.moveTo(...at(a));
    points.forEach((p, i) => lengths[i] > a && lengths[i] < b && g.lineTo(...p));
    g.lineTo(...at(b));
    g.stroke();
  }
  if (state.tip !== false && to < 1 && to > 0) light(g, ...at(b), state.tip ?? 9, colour('white'));
}

function light(g, x, y, r, fill) {
  g.save();
  g.fillStyle = fill;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  g.restore();
}

const curve = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

// One line that bends the same way again and again. folds = 12 and skip = 5 gives a flower with an open middle
export function foldPoint({ folds, skip, size, open }, u) {
  const t = u * TAU;
  const a = (1 + open) / 2;
  return [
    size * (a * Math.cos(skip * t - Math.PI / 2) + (1 - a) * Math.cos(-(folds - skip) * t - Math.PI / 2)),
    size * (a * Math.sin(skip * t - Math.PI / 2) + (1 - a) * Math.sin(-(folds - skip) * t - Math.PI / 2)),
  ];
}

const pictures = new Map();

export const SHAPES = {
  fold: {
    start: { folds: 12, skip: 5, size: 380, open: 0.3, heart: 0 },
    draw({ g, state, colour }) {
      const points = curve(state.folds * 90, (u) => foldPoint(state, u));
      trace(g, points, 0, state.draw, state, colour);
      if (state.heart > 0) {
        // The middle: only the pieces of the same line that lie near the centre
        const near = state.size * (state.open + 0.17);
        g.save();
        g.globalAlpha *= state.heart;
        g.strokeStyle = colour('white');
        g.lineWidth *= 1.5;
        g.beginPath();
        let down = false;
        for (const [x, y] of points) {
          const inside = Math.hypot(x, y) < near;
          if (inside) g[down ? 'lineTo' : 'moveTo'](x, y);
          down = inside;
        }
        g.stroke();
        g.restore();
      }
      if (state.runner !== undefined) light(g, ...foldPoint(state, ((state.runner % 1) + 1) % 1), 12, colour('white'));
    },
  },
  // A circle. count = 12 puts marks on it, lit = 7 makes seven of them bright, every = 5 lights each fifth one next
  circle: {
    start: { size: 380, count: 0, lit: 0, every: 1 },
    draw({ g, state, colour }) {
      if (state.line !== false)
        trace(
          g,
          curve(240, (u) => [state.size * Math.sin(u * TAU), -state.size * Math.cos(u * TAU)]),
          0,
          state.draw,
          state,
          colour,
        );
      for (let i = 0; i < state.count; i++) {
        const a = ((i * state.every) / state.count) * TAU;
        const p = clamp(state.draw * state.count - i);
        const on = clamp(state.lit - i);
        g.save();
        g.globalAlpha *= p * lerp(0.35, 1, on);
        light(g, state.size * Math.sin(a), -state.size * Math.cos(a), lerp(5, state.mark ?? 11, on), on > 0 ? colour(state.lit_colour ?? 'white') : g.fillStyle);
        g.restore();
      }
    },
  },
  // A star polygon: 12 points, always 5 further
  star: {
    start: { size: 380, points: 8, skip: 3 },
    draw({ g, state, colour }) {
      const gcd = (a, b) => (b ? gcd(b, a % b) : a);
      const parts = gcd(state.points, state.skip);
      const each = state.points / parts;
      for (let k = 0; k < parts; k++)
        trace(
          g,
          curve(each, (u) => {
            const a = ((k + Math.round(u * each) * state.skip) / state.points) * TAU;
            return [state.size * Math.sin(a), -state.size * Math.cos(a)];
          }),
          0,
          state.draw,
          state,
          colour,
        );
    },
  },
  // Your own drawing: the d of an SVG path, or a list of them, in a box of 1000 by 1000 with 500,500 in the middle.
  // Every part that starts with a big M is its own line. All lines are drawn at the same time
  path: {
    start: { size: 760, d: '' },
    draw({ g, state, colour }) {
      for (const d of [state.d]
        .flat()
        .flatMap((text) => text.split(/(?=M)/))
        .filter((text) => text.trim())) {
        if (!pictures.has(d)) {
          const node = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          node.setAttribute('d', d);
          const long = node.getTotalLength();
          pictures.set(
            d,
            curve(Math.max(40, Math.round(long / 5)), (u) => {
              const p = node.getPointAtLength(u * long);
              return [p.x - 500, p.y - 500];
            }),
          );
        }
        const s = state.size / 1000;
        trace(
          g,
          pictures.get(d).map(([x, y]) => [x * s, y * s]),
          0,
          state.draw,
          state,
          colour,
        );
      }
    },
  },
  line: {
    start: { x2: 0, y2: 400 },
    draw({ g, state, colour }) {
      trace(
        g,
        [
          [0, 0],
          [state.x2, state.y2],
        ],
        0,
        state.draw,
        { tip: false, ...state },
        colour,
      );
    },
  },
  // A wall of dots, with a bar of light that goes down and leaves the counted ones bright
  grid: {
    start: { count: 1000, across: 40, size: 780 },
    draw({ g, state, colour }) {
      const step = state.size / (state.across - 1);
      const down = Math.ceil(state.count / state.across);
      const top = (-step * (down - 1)) / 2;
      const y = top - step + state.draw * step * (down + 1);
      const r = Math.min(5, step * 0.24);
      for (let i = 0; i < state.count; i++) {
        const row = Math.floor(i / state.across);
        const py = top + row * step;
        const lit = clamp((y - py) / (step * 3));
        g.save();
        g.globalAlpha *= lerp(0.16, 0.9, lit);
        g.beginPath();
        g.arc(-state.size / 2 + (i % state.across) * step, py, r, 0, TAU);
        g.fill();
        g.restore();
      }
      if (state.draw > 0 && state.draw < 1) {
        g.fillStyle = colour('white');
        g.beginPath();
        g.roundRect(-state.size / 2 - 24, y - 9, state.size + 48, 18, 9);
        g.fill();
      }
    },
  },
  // A number or a short word made of points of light that fly together
  sparks: {
    start: { text: '309', size: 380, amount: 900, seed: 5 },
    draw({ g, state, look }) {
      const key = `${state.text}/${state.size}/${state.amount}/${look.caption.family}`;
      if (!pictures.has(key)) {
        const c = new OffscreenCanvas(1080, 700);
        const h = c.getContext('2d', { willReadFrequently: true });
        h.font = `400 ${state.size}px ${look.caption.family}`;
        h.textAlign = 'center';
        h.textBaseline = 'middle';
        h.fillText(state.text, 540, 350);
        const { data } = h.getImageData(0, 0, 1080, 700);
        const rnd = createRng(state.seed);
        const made = [];
        for (let tries = 0; made.length < state.amount && tries < 4e5; tries++) {
          const x = Math.floor(rnd() * 1080);
          const y = Math.floor(rnd() * 700);
          if (data[(y * 1080 + x) * 4 + 3] < 128) continue;
          const a = rnd() * TAU;
          const d = 260 + rnd() * 620;
          made.push({ x: x - 540, y: y - 350, sx: Math.cos(a) * d, sy: Math.sin(a) * d, late: rnd() * 0.45, r: 1.2 + rnd() ** 2 * 3.4 });
        }
        pictures.set(key, made);
      }
      for (const p of pictures.get(key)) {
        const u = clamp((state.draw - p.late) / 0.55);
        const e = 1 - (1 - u) ** 3;
        g.save();
        g.globalAlpha *= 0.15 + 0.85 * e;
        g.beginPath();
        g.arc(lerp(p.sx, p.x, e), lerp(p.sy, p.y, e), p.r, 0, TAU);
        g.fill();
        g.restore();
      }
    },
  },
  // A number that counts. from and to are in "from": {"value": 1} and "value": 12
  number: {
    start: { value: 0, size: 150 },
    draw({ state, texts, x, y, look, colour }) {
      texts.push({
        text: Math.floor(state.value + 1e-6).toLocaleString('en-US') + (state.unit ?? ''),
        x,
        y,
        opts: {
          size: state.size,
          family: look.caption.family,
          weight: look.caption.keyWeight ?? 400,
          color: colour(state.colour ?? 'white'),
          alpha: state.alpha,
          shadowBlur: 24,
          shadowColor: colour('gold'),
        },
      });
    },
  },
  // A short name beside or above a shape. rtl text such as Arabic is set by the browser
  word: {
    start: { text: '', size: 74 },
    draw({ state, texts, x, y, look, colour }) {
      texts.push({
        text: state.text,
        x,
        y,
        opts: {
          size: state.size,
          family: state.family ?? look.caption.family,
          weight: state.weight ?? look.caption.weight,
          letterSpacing: state.spacing ?? 0,
          color: colour(state.colour ?? 'gold'),
          alpha: state.alpha * clamp(state.draw * 2),
          shadowBlur: 22,
          shadowColor: colour(state.colour ?? 'gold'),
        },
      });
    },
  },
  // A point of light. path = "circle" lets it travel round a circle of that size, go = 0..1
  orb: {
    start: { size: 14, round: 0, go: 0 },
    draw({ g, state }) {
      const a = state.go * TAU;
      light(g, state.round * Math.sin(a), -state.round * Math.cos(a), state.size, g.fillStyle);
    },
  },
};
