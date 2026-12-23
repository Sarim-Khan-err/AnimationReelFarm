// The things that thin-lines can draw. Sizes are pixels of the finished video. "draw" goes from 0 to 1 while the thing appears.
import { clamp, lerp } from '/core/runtime/motion.js';
import { outCubic } from '/lib/film.js';

const TAU = Math.PI * 2;
const made = new Map();
const once = (key, build) => made.get(key) ?? (made.set(key, build()), made.get(key));

// "sin(x) + x^2 / 4" becomes a function. It knows all names of Math, such as sin, sqrt, abs, PI
const names = Object.getOwnPropertyNames(Math).filter((n) => /^\w+$/.test(n));
const formula = (text, ...inputs) => once(`f${inputs}${text}`, () => new Function(...inputs, `const {${names}} = Math; return ${text.replaceAll('^', '**')}`));

// A line through points, with a soft light around it. from and to are shares of its length
function trace(g, points, from, to, { colour, width, shine = 1 }) {
  const long = [0];
  for (let i = 1; i < points.length; i++) long.push(long[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const [a, b] = [from * long.at(-1), to * long.at(-1)];
  if (b - a < 0.5) return null;
  const at = (d) => {
    let i = long.findIndex((l) => l >= d);
    if (i <= 0) return points[i === 0 ? 0 : points.length - 1];
    const u = (d - long[i - 1]) / (long[i] - long[i - 1] || 1);
    return [lerp(points[i - 1][0], points[i][0], u), lerp(points[i - 1][1], points[i][1], u)];
  };
  g.beginPath();
  g.moveTo(...at(a));
  for (let i = 0; i < points.length; i++) if (long[i] > a && long[i] < b) g.lineTo(...points[i]);
  const tip = at(b);
  g.lineTo(...tip);
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = colour;
  g.lineWidth = width;
  if (shine) {
    g.save();
    g.shadowColor = colour;
    g.shadowBlur = 26 * shine;
    g.stroke();
    g.shadowBlur = 8 * shine;
    g.stroke();
    g.restore();
  } else g.stroke();
  return tip;
}

function pathPoints(d) {
  return once(`p${d}`, () => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    node.setAttribute('d', d);
    const long = node.getTotalLength();
    return Array.from({ length: 1024 }, (_, i) => {
      const p = node.getPointAtLength((i / 1024) * long);
      return [p.x - 500, p.y - 500];
    });
  });
}

// The circles that draw a closed line: one turning arrow for every speed (the Fourier series of the points), longest first
function circlesOf(d) {
  return once(`c${d}`, () => {
    const points = pathPoints(d);
    const N = points.length;
    const parts = [];
    for (let speed = -120; speed <= 120; speed++) {
      let [re, im] = [0, 0];
      points.forEach(([x, y], i) => {
        const a = (-TAU * speed * i) / N;
        re += (x * Math.cos(a) - y * Math.sin(a)) / N;
        im += (x * Math.sin(a) + y * Math.cos(a)) / N;
      });
      if (speed) parts.push([speed, re, im]);
    }
    return parts.sort((p, q) => Math.hypot(q[1], q[2]) - Math.hypot(p[1], p[2]));
  });
}

export const SHAPES = {
  // Circles on circles. "terms" are [speed, right, up] of every arrow, or give "d" (one closed SVG path in a box of 1000) and "count".
  // turn: how far the arrows have turned, 1 is once round. from: where the drawn line starts. light: 0 hides the circles
  circles: {
    start: { size: 1, count: 40, turn: 0, since: 0, light: 1, ink: 1 },
    draw({ g, state, colour }) {
      const terms = state.terms ? state.terms.map(([n, x, y]) => [-n, x, -y]) : circlesOf(state.d);
      const tips = (turn) => {
        let [x, y] = [0, 0];
        const list = [[0, 0]];
        for (let k = 0; k < Math.min(terms.length, Math.ceil(state.count)); k++) {
          const [n, re, im] = terms[k];
          const share = clamp(state.count - k) * state.size;
          const a = TAU * n * turn;
          x += share * (re * Math.cos(a) - im * Math.sin(a));
          y += share * (re * Math.sin(a) + im * Math.cos(a));
          list.push([x, y]);
        }
        return list;
      };
      const start = Math.max(state.since, state.turn - 1);
      if (state.ink > 0 && state.turn - start > 0.002) {
        const steps = Math.ceil((state.turn - start) * 900);
        g.save();
        g.globalAlpha *= state.ink;
        trace(
          g,
          Array.from({ length: steps + 1 }, (_, i) => tips(start + ((state.turn - start) * i) / steps).at(-1)),
          0,
          1,
          { colour: colour(state.colour ?? 'yellow'), width: state.width ?? 8 },
        );
        g.restore();
      }
      if (state.light <= 0) return;
      g.save();
      g.globalAlpha *= state.light * (terms.length > 20 ? 0.6 : 0.95);
      const list = tips(state.turn);
      for (let k = 0; k + 1 < list.length; k++) {
        const r = Math.hypot(list[k + 1][0] - list[k][0], list[k + 1][1] - list[k][1]);
        if (r < 1.5) continue;
        g.strokeStyle = colour('blue');
        g.lineWidth = k < 3 ? 5 : 3.5;
        g.beginPath();
        g.arc(...list[k], r, 0, 7);
        g.stroke();
        g.strokeStyle = colour('ink');
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(...list[k]);
        g.lineTo(...list[k + 1]);
        g.stroke();
      }
      g.fillStyle = colour('ink');
      g.beginPath();
      g.arc(...list.at(-1), 10, 0, 7);
      g.fill();
      g.restore();
    },
  },

  // A square, a triangle or lines of dots that grow layer by layer. layers may be 2.5: the third layer is half there
  dots: {
    start: { layers: 1, gap: 100, dot: 30, form: 'square', tones: ['blue', 'yellow', 'mint', 'red', 'violet'] },
    draw({ g, state, colour }) {
      const { layers, gap, form } = state;
      const most = Math.ceil(state.most ?? layers);
      for (let i = 0; i < most; i++)
        for (let j = 0; j < (form === 'square' ? most : i + 1); j++) {
          const layer = form === 'square' ? Math.max(i, j) : i;
          const p = outCubic(layers - layer);
          if (p <= 0) continue;
          const middle = (Math.max(1, Math.min(layers, most)) - 1) / 2;
          const x = form === 'square' ? (i - middle) * gap : (j - i / 2) * gap;
          const y = form === 'square' ? (middle - j) * gap : (i - middle) * gap * 0.866;
          const own = state.one ? state.one : state.tones[layer % state.tones.length];
          g.save();
          g.globalAlpha *= p;
          g.fillStyle = colour(own);
          g.beginPath();
          g.arc(x, y, state.dot * (0.4 + 0.6 * p), 0, 7);
          g.fill();
          g.restore();
        }
    },
  },

  // Two axes with marks. The curve below uses the same box when both have the same numbers
  axes: {
    start: { wide: 820, high: 720, x0: -5, x1: 5, y0: -5, y1: 5, step: 1, colour: 'quiet', width: 3 },
    draw({ g, state, colour }) {
      const { wide, high, x0, x1, y0, y1, step } = state;
      const X = (x) => ((x - x0) / (x1 - x0) - 0.5) * wide;
      const Y = (y) => (0.5 - (y - y0) / (y1 - y0)) * high;
      const p = state.draw;
      g.strokeStyle = colour(state.colour);
      g.lineWidth = state.width;
      g.beginPath();
      g.moveTo(X(0) * (1 - p) + X(x0) * p, Y(0));
      g.lineTo(X(0) * (1 - p) + X(x1) * p, Y(0));
      g.moveTo(X(0), Y(0) * (1 - p) + Y(y0) * p);
      g.lineTo(X(0), Y(0) * (1 - p) + Y(y1) * p);
      for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) if (Math.abs(x) <= p * Math.max(-x0, x1) && x) (g.moveTo(X(x), Y(0) - 9), g.lineTo(X(x), Y(0) + 9));
      for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) if (Math.abs(y) <= p * Math.max(-y0, y1) && y) (g.moveTo(X(0) - 9, Y(y)), g.lineTo(X(0) + 9, Y(y)));
      g.stroke();
    },
  },

  // A curve from a formula: "fn": "sin(a*x)". a and b are numbers that a later scene can change, and the curve follows
  curve: {
    start: { wide: 820, high: 720, x0: -5, x1: 5, y0: -5, y1: 5, a: 1, b: 0, fn: 'x' },
    draw({ g, state, colour, t }) {
      const f = formula(state.fn, 'x', 'a', 'b', 't');
      const points = [];
      for (let i = 0; i <= 400; i++) {
        const x = lerp(state.x0, state.x1, i / 400);
        const y = f(x, state.a, state.b, t);
        if (Number.isFinite(y) && y >= state.y0 - 1 && y <= state.y1 + 1) points.push([(i / 400 - 0.5) * state.wide, (0.5 - (y - state.y0) / (state.y1 - state.y0)) * state.high]);
      }
      if (points.length > 1) trace(g, points, 0, state.draw, { colour: colour(state.colour ?? 'blue'), width: state.width ?? 8 });
    },
  },

  // Any line: the d of an SVG path in a box of 1000 by 1000. fill: 0..1 fills it
  path: {
    start: { size: 760, d: '', fill: 0 },
    draw({ g, state, colour }) {
      const s = state.size / 1000;
      const points = pathPoints(state.d).map(([x, y]) => [x * s, y * s]);
      if (/z\s*$/i.test(state.d)) points.push(points[0]);
      if (state.fill) {
        g.save();
        g.globalAlpha *= state.fill;
        g.fillStyle = colour(state.inside ?? state.colour ?? 'blue');
        g.beginPath();
        points.forEach((p) => g.lineTo(...p));
        g.fill();
        g.restore();
      }
      trace(g, points, 0, state.draw, { colour: colour(state.colour ?? 'blue'), width: state.width ?? 8 });
    },
  },

  circle: {
    start: { size: 300, fill: 0 },
    draw({ g, state, colour }) {
      if (state.fill) {
        g.save();
        g.globalAlpha *= state.fill;
        g.fillStyle = colour(state.inside ?? state.colour ?? 'blue');
        g.beginPath();
        g.arc(0, 0, state.size, 0, 7);
        g.fill();
        g.restore();
      }
      trace(
        g,
        Array.from({ length: 181 }, (_, i) => [state.size * Math.sin((i / 180) * TAU), -state.size * Math.cos((i / 180) * TAU)]),
        0,
        state.draw,
        { colour: colour(state.colour ?? 'blue'), width: state.width ?? 8 },
      );
    },
  },

  arrow: {
    start: { x2: 200, y2: -200 },
    draw({ g, state, colour }) {
      const tip = trace(
        g,
        [
          [0, 0],
          [state.x2, state.y2],
        ],
        0,
        state.draw,
        { colour: colour(state.colour ?? 'yellow'), width: state.width ?? 8, shine: 0.5 },
      );
      if (!tip) return;
      const a = Math.atan2(state.y2, state.x2);
      g.fillStyle = colour(state.colour ?? 'yellow');
      g.beginPath();
      for (const [r, b] of [
        [20, 0],
        [24, 2.5],
        [24, -2.5],
      ])
        g.lineTo(tip[0] + r * Math.cos(a + b), tip[1] + r * Math.sin(a + b));
      g.fill();
    },
  },

  // Letters of a printed formula: "z^{2} + x_{n}". Single letters are slanted, words are not. *5* gets the colour of the key words
  formula: {
    start: { size: 96, text: '' },
    draw({ state, colour, texts, x, y }) {
      const parts = [];
      let key = false;
      for (const [part, mark, low, group, word, space, sign] of state.text.matchAll(/([\^_])(?:\{([^}]*)\}|(.))|([A-Za-zα-ωΑ-Ω]+|[\d.,]+)|(\s+)|(.)/g)) {
        if (sign === '*') key = !key;
        else if (mark) parts.push({ text: low ?? group, lift: mark === '^' ? -0.42 : 0.2, scale: 0.68, key });
        else parts.push({ text: word ?? sign ?? ' ', lift: 0, scale: 1, key });
      }
      const ctx = texts.ctx;
      const whole = parts.map((p) => {
        const slanted = /^[A-Za-zα-ω]$/.test(p.text);
        const family = slanted ? 'KaTeX Math' : 'KaTeX Main';
        ctx.font = `${slanted ? 'italic ' : ''}${state.size * p.scale}px "${family}"`;
        return { ...p, family, style: slanted ? 'italic' : 'normal', wide: ctx.measureText(p.text).width + (p.scale < 1 ? state.size * 0.04 : 0) };
      });
      let at = x - whole.reduce((n, p) => n + p.wide, 0) / 2;
      const p = outCubic(state.draw * 1.6);
      for (const part of whole) {
        if (part.text.trim())
          texts.push({
            text: part.text,
            x: at,
            y: y + part.lift * state.size,
            opts: {
              size: state.size * part.scale,
              family: `"${part.family}"`,
              style: part.style,
              color: colour(part.key ? 'yellow' : (state.colour ?? 'ink')),
              alpha: state.alpha * p,
              role: 'formula',
            },
          });
        at += part.wide;
      }
    },
  },

  // A number that counts from one scene to the next
  number: {
    start: { size: 150, value: 0, digits: 0, before: '', after: '' },
    draw({ state, colour, texts, x, y }) {
      const shown = state.value.toLocaleString('en-US', { minimumFractionDigits: state.digits, maximumFractionDigits: state.digits });
      texts.push({
        text: state.before + shown + state.after,
        x,
        y,
        opts: { size: state.size, family: '"KaTeX Main"', align: 'center', color: colour(state.colour ?? 'yellow'), alpha: state.alpha, role: 'formula' },
      });
    },
  },
};
