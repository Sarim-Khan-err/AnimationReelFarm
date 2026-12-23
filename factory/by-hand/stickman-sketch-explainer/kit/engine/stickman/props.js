// About 200 objects (cup, brain, rocket, umbrella ...) from Stickman Kino (MIT), drawn with our shaking line.
// They draw themselves: k goes from 0 to 1.
//   await loadProps();  prop(c, 'umbrella', { x, y, size: 260, k: grow(t, 2.4), colour: '#cf3032' })
import { clamp } from '/core/runtime/motion.js';
import { Ink, draw } from './ink.js';

const store = new Map();
let names = null, drawProp = null;
const node = (tag, attrs = {}, parent) => { const n = { tag, attrs: { ...attrs }, kids: [], textContent: '', setAttribute(k, v) { this.attrs[k] = v; } }; parent?.kids.push(n); return n; };

export async function loadProps() {
  if (names) return names;
  const keep = globalThis.SM, SM = (globalThis.SM = { el: node, R: Math.PI / 180, current: null, Scene: class {}, Thing: class {}, resolveTheme: (t) => t, rng: (seed) => { let a = seed | 0; return () => ((a = (Math.imul(a, 1664525) + 1013904223) | 0) >>> 0) / 4294967296; } });
  await import('/third_party/stickman-kino/sm-props.js');
  names = SM.propNames(); drawProp = SM.drawProp; globalThis.SM = keep;
  return names;
}

// Moves the points of a shape by an SVG transform
function move(shape, list) {
  for (const text of [...list].reverse()) for (const [, name, args] of [...text.matchAll(/(\w+)\(([^)]*)\)/g)].reverse()) {
    const v = args.split(/[ ,]+/).map(Number), a = (v[0] * Math.PI) / 180, [ox, oy] = [v[1] ?? 0, v[2] ?? 0];
    const f = name === 'scale' ? ([x, y]) => [x * v[0], y * (v[1] ?? v[0])] : name === 'translate' ? ([x, y]) => [x + v[0], y + (v[1] ?? 0)] : ([x, y]) => [ox + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a), oy + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a)];
    for (const l of shape.lines) l.points = l.points.map(f);
  }
  return shape;
}

function parts(name, size, { ink, paper, colour, second }) {
  if (!names) throw new Error('Call loadProps() first');
  if (!names.includes(name)) throw new Error(`There is no object "${name}". Objects: ${names.join(', ')}`);
  const root = node('g'), s = size / 100, out = [];
  drawProp(name, root, { theme: { ink, paper, muted: '#a9a39a', soft: '#e9e2d2', accents: ['#cf3032', '#3f7fb5', '#f0b93a'], display: 'Patrick Hand' }, size: 100, line: 4, color: ink, fill: paper, accent: colour, accent2: second });
  const walk = (n, moves) => {
    const a = n.attrs, m = a.transform ? [...moves, a.transform] : moves; let i = null;
    if (n.tag === 'path') i = new Ink().svg(a.d, 1); else if (n.tag === 'circle') i = new Ink().ellipse(a.cx, a.cy, a.r, a.r); else if (n.tag === 'ellipse') i = new Ink().ellipse(a.cx, a.cy, a.rx, a.ry); else if (n.tag === 'rect') i = new Ink().rect(+a.x, +a.y, +a.width, +a.height, +a.rx || 0); else if (n.tag === 'line') i = new Ink().moveTo(a.x1, a.y1).lineTo(a.x2, a.y2);
    if (i) { move(i, m); for (const l of i.lines) l.points = l.points.map(([x, y]) => [x * s, y * s]); out.push({ shape: i, fill: a.fill === 'none' || n.tag === 'line' ? null : a.fill, ink: a.stroke === 'none' ? null : a.stroke, width: (+a['stroke-width'] || 0) / 4, alpha: +(a.opacity ?? 1) }); }
    if (n.tag === 'text') out.push({ text: n.textContent, x: a.x * s, y: a.y * s, size: a['font-size'] * s, fill: a.fill ?? ink, alpha: 1 });
    n.kids.forEach((kid) => walk(kid, m));
  };
  const step = Ink.STEP; Ink.STEP = Math.max(1.5, 9 / s); walk(root, []); Ink.STEP = step;
  return out;
}

export function prop(c, name, { x = 0, y = 0, size = 240, k = 1, turn = 0, flip = false, width = 8, ink = '#191919', paper = '#fffdf6', colour = '#cf3032', second = '#3f7fb5', seed = 3, slip = 4 } = {}) {
  if (k <= 0) return;
  const key = [name, size, ink, paper, colour, second].join();
  if (!store.has(key)) store.set(key, parts(name, size, { ink, paper, colour, second }));
  const list = store.get(key), long = list.map((p) => (p.shape ? p.shape.length : 60) + 40), whole = long.reduce((a, b) => a + b, 0);
  let at = 0;
  c.save(); c.translate(x, y); c.rotate(turn); if (flip) c.scale(-1, 1);
  list.forEach((p, i) => {
    const part = clamp((k * whole - at) / long[i], 0, 1); at += long[i];
    if (part <= 0) return;
    if (p.text) { c.save(); c.globalAlpha *= part; c.fillStyle = p.fill; c.font = `${p.size}px "Patrick Hand"`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.text, p.x, p.y); c.restore(); }
    else draw(c, p.shape, { ink: p.ink, width: width * (p.width || 1), fill: p.fill, k: part, seed: seed + i, slip: p.fill === paper ? 0 : slip, alpha: p.alpha, shake: 2.2 });
  });
  c.restore();
}
