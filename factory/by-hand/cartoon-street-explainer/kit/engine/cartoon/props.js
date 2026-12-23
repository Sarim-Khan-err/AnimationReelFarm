// About 200 objects (mug, sofa, bus, brain, pizza ...) from Stickman Kino (MIT), drawn on a canvas with our outline.
//   await loadProps();  prop(c, 'coffee', { x, y, size: 200, colour: '#d9433b' })
import { shape } from './draw.js';

const known = new Map();
let list = null;

// The library makes SVG elements. This stand-in writes them down instead.
const node = (tag, attrs = {}, parent) => {
  const n = { tag, attrs: { ...attrs }, kids: [], textContent: '', setAttribute(k, v) { this.attrs[k] = v; } };
  parent?.kids.push(n);
  return n;
};

export async function loadProps() {
  if (list) return list;
  const keep = globalThis.SM;
  const SM = (globalThis.SM = {
    el: node, R: Math.PI / 180, current: null, Scene: class {}, Thing: class {},
    resolveTheme: (theme) => theme,
    rng: (seed) => { let a = seed | 0; return () => ((a = (Math.imul(a, 1664525) + 1013904223) | 0) >>> 0) / 4294967296; },
  });
  await import('/third_party/stickman-kino/sm-props.js');
  list = SM.propNames();
  known.set('draw', SM.drawProp);
  globalThis.SM = keep;
  return list;
}

// The parts of an object in a box of 100 x 100 around (0, 0), as plain shapes
export function parts(name, { ink = '#3a2015', paper = '#fffaf0', colour, second, line = 4.5 } = {}) {
  if (!list) throw new Error('Call loadProps() first');
  if (!list.includes(name)) throw new Error(`There is no object "${name}". Objects: ${list.join(', ')}`);
  const root = node('g'), theme = { ink, paper, muted: '#b9ab99', soft: '#e8dfcf', accents: ['#d9433b', '#3f9c8f', '#f4b63f'], display: 'Gabarito' };
  known.get('draw')(name, root, { theme, size: 100, line, color: ink, fill: paper, accent: colour, accent2: second });
  const out = [];
  const walk = (n, move) => {
    const a = n.attrs, m = a.transform ? [...move, a.transform] : move, p = new Path2D();
    if (n.tag === 'path') p.addPath(new Path2D(a.d));
    else if (n.tag === 'circle') p.arc(a.cx, a.cy, a.r, 0, 7);
    else if (n.tag === 'ellipse') p.ellipse(a.cx, a.cy, a.rx, a.ry, 0, 0, 7);
    else if (n.tag === 'rect') p.roundRect(a.x, a.y, a.width, a.height, Math.min(a.rx || 0, a.width / 2, a.height / 2));
    else if (n.tag === 'line') { p.moveTo(a.x1, a.y1); p.lineTo(a.x2, a.y2); }
    if (n.tag !== 'g') out.push({ path: p, d: a.d, attrs: a, text: n.tag === 'text' ? n.textContent : null, fill: a.fill === 'none' || n.tag === 'line' ? null : a.fill, stroke: a.stroke === 'none' ? null : a.stroke, width: +a['stroke-width'] || 0, alpha: a.opacity ?? 1, move: m });
    n.kids.forEach((k) => walk(k, m));
  };
  walk(root, []);
  return out;
}

export function transform(c, list) {
  for (const text of list) for (const [, name, args] of text.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const v = args.split(/[ ,]+/).map(Number);
    if (name === 'scale') c.scale(v[0], v[1] ?? v[0]);
    if (name === 'translate') c.translate(v[0], v[1] ?? 0);
    if (name === 'rotate') { if (v.length > 1) c.translate(v[1], v[2]); c.rotate((v[0] * Math.PI) / 180); if (v.length > 1) c.translate(-v[1], -v[2]); }
  }
}

export function prop(c, name, { x = 0, y = 0, size = 160, turn = 0, line = 9, flip = false, ...look } = {}) {
  const key = JSON.stringify([name, look, size, line]);
  if (!known.has(key)) known.set(key, parts(name, { ...look, line: (line * 100) / size }));
  c.save();
  c.translate(x, y); c.rotate(turn); c.scale((size / 100) * (flip ? -1 : 1), size / 100);
  for (const p of known.get(key)) {
    c.save(); c.globalAlpha *= p.alpha; transform(c, p.move);
    if (p.text) { c.fillStyle = p.fill ?? '#000'; c.font = `800 ${p.attrs['font-size']}px Gabarito, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.text, p.attrs.x, p.attrs.y); }
    else shape(c, p.path, p.fill, p.stroke, p.width);
    c.restore();
  }
  c.restore();
}
