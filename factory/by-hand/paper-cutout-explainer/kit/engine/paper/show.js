// Puts the scenes, the voice, the captions and the sounds of one paper video together.
import { ExplainerStage } from '/core/runtime/stage.js';
import { Easing, clamp } from '/core/runtime/motion.js';
import { canvas, cut, poly, rect, svg, wave } from './paper.js';

export const POSES_A_SECOND = 12; // everything stands still for a twelfth of a second, like photographed paper
const SOUNDS = '../../engine/third_party/collage-motion/sounds/'; // from the folder of a video
export const PAPER = await (await fetch('/third_party/collage-motion/palette.json')).json().then((p) => p.paper);

export async function loadFont(name = 'Gabarito', file = '/fonts/gabarito.woff2') { const f = new FontFace(name, `url(${file})`, { weight: '400 900' }); await f.load(); document.fonts.add(f); }
export async function loadVoice(file = 'timing.json') {
  const voice = await (await fetch(file)).json(), plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  voice.when = (id, text) => {
    const at = voice.lines.findIndex((l) => l.id === id), l = voice.lines[at]; if (!l) throw new Error(`There is no line "${id}" in the script`);
    if (!text) return l.start; if (text === 'end') return l.end;
    const w = voice.words.find((q) => q.line === at && plain(q.text) === plain(text)); if (!w) throw new Error(`There is no word "${text}" in the line "${id}"`); return w.start;
  };
  await loadFont(); return voice;
}

// One of the 41 objects of collage-motion as cut paper: clock, sun, tree, phone, book ...  thing.draw(c, { x, y, size, turn, lift })
export async function thing(name, { colours = {}, seed = 5 } = {}) {
  const reply = await fetch(`/third_party/collage-motion/objects/${name}.svg`); if (!reply.ok) throw new Error(`There is no object "${name}". See engine/third_party/collage-motion/objects`);
  const doc = new DOMParser().parseFromString(await reply.text(), 'image/svg+xml'), [, , w, h] = doc.documentElement.getAttribute('viewBox').split(/[ ,]+/).map(Number), parts = [];
  for (const [i, e] of [...doc.querySelectorAll('polygon, path, circle, ellipse, rect, line, polyline')].entries()) {
    const a = (n) => Number(e.getAttribute(n) ?? 0), paint = (name) => colours[name] ?? PAPER[name] ?? (/^#[0-9a-f]{6}$/i.test(name) ? name : PAPER.cream), fill = e.getAttribute('fill') ?? e.parentNode.getAttribute?.('fill');
    const line = e.tagName === 'line' ? `M${a('x1')},${a('y1')}L${a('x2')},${a('y2')}` : e.tagName === 'polyline' ? `M${e.getAttribute('points').trim().split(/\s+/).join('L')}` : e.tagName === 'path' && e.getAttribute('stroke') && (!fill || fill === 'none') ? e.getAttribute('d') : null;
    if (line) { const p = new Path2D(line), colour = paint(e.getAttribute('stroke')), wide = a('stroke-width') || 6; parts.push({ draw: (c, { lift }) => { c.save(); c.translate(-w / 2, -h / 2); c.lineCap = c.lineJoin = 'round'; c.lineWidth = wide; c.strokeStyle = colour; if (lift) { c.shadowColor = '#180e1e59'; c.shadowOffsetY = 2; c.shadowBlur = 2; } c.stroke(p); c.restore(); } }); continue; } // a wire or a thin strip
    if (!fill || fill === 'none') continue;
    const [cx, cy, r] = [a('cx'), a('cy'), a('r')], [rx, ry] = [e.tagName === 'circle' ? r : a('rx'), e.tagName === 'circle' ? r : a('ry')];
    const d = e.tagName === 'path' ? e.getAttribute('d') : e.tagName === 'polygon' ? `M${e.getAttribute('points').trim().split(/\s+/).join('L')}Z` : e.tagName === 'rect' ? `M${a('x')},${a('y')}h${a('width')}v${a('height')}h${-a('width')}Z` : `M${cx - rx},${cy}a${rx},${ry} 0 1,0 ${2 * rx},0a${rx},${ry} 0 1,0 ${-2 * rx},0Z`;
    parts.push(cut(svg(d, 1, -w / 2, -h / 2), { colour: paint(fill), edge: 'scissors', rim: e.getAttribute('data-rim') === '0' ? 0 : 4, seed: seed + i }));
  }
  return { w, h, parts, draw(c, { x = 0, y = 0, size = 300, turn = 0, lift = 2, flip = false, alpha = 1 } = {}) { const k = size / Math.max(w, h); c.save(); c.globalAlpha *= alpha; c.translate(x, y); c.rotate(turn); c.scale(flip ? -k : k, k); parts.forEach((p, i) => p.draw(c, { lift: i ? Math.min(1, lift) : lift })); c.restore(); } };
}

// ---- movement
// A piece falls onto the page, goes a little too far and settles. Use: { scale: put(t, at).scale, lift: put(t, at).lift }
export function put(t, at, long = 0.42) { const k = clamp((t - at) / long, 0, 1); return { on: t >= at, k, scale: mix(1.35, 1, Easing.easeOutBack(k, 1.8)), lift: 4 - 2.4 * k, turn: (1 - k) * 0.12 }; }
export function slide(t, at, long = 0.5) { return Easing.easeOutBack(clamp((t - at) / long, 0, 1), 1.1); }
const mix = (a, b, k) => a + (b - a) * k;
// Hanging things swing: angle in radians, slower and slower
export const swing = (t, at, wide = 0.25, speed = 7) => (t < at ? wide : wide * Math.cos((t - at) * speed) * Math.exp(-(t - at) * 1.5));

export function groups(words, most = 4) {
  const out = []; let now = null;
  for (const w of words) { const last = now?.words.at(-1); if (!now || now.words.length >= most || now.line !== w.line || /[.,!?:;]$/.test(last.text)) out.push((now = { line: w.line, words: [] })); now.words.push(w); }
  for (let i = out.length - 1; i > 0; i--) if (out[i].words.length === 1 && out[i].line === out[i - 1].line && !/[.!?]$/.test(out[i - 1].words.at(-1).text) && out[i - 1].words.length <= most) out[i - 1].words.push(...out.splice(i, 1)[0].words);
  out.forEach((g, i) => { g.start = g.words[0].start - 0.05; g.end = Math.min(g.words.at(-1).end + 0.4, out[i + 1] ? out[i + 1].words[0].start - 0.05 : 1e9); });
  return out;
}
// Captions on a torn strip of old paper. The spoken word gets a piece of coloured paper behind it
export function captions(stage, list, t, { size = 82, y = 330, paper = '#efe3c4', ink = '#2a2130', light = '#ecbd46', width = 820, weight = 800, family = 'Gabarito', rtl = false, strip = true } = {}) {
  const at = list.findIndex((q) => t >= q.start && t < q.end), g = list[at]; if (!g) return;
  const c = stage.ctx, gap = size * 0.27;
  if (!g.rows) { c.save(); c.font = `${weight} ${size}px ${family}`; g.rows = [[]]; let long = 0; for (const w of g.words) { const wide = c.measureText(w.text).width; if (long + wide > width && g.rows.at(-1).length) { g.rows.push([]); long = 0; } g.rows.at(-1).push({ w, wide }); long += wide + gap; } c.restore(); g.wide = Math.max(...g.rows.map((r) => r.reduce((s, i) => s + i.wide, 0) + gap * (r.length - 1))); }
  const line = size * 1.16, h = g.rows.length * line + 46, turn = wave(at * 3.7, 9) * 0.02;
  if (strip) g.strip ??= cut(rect(-g.wide / 2 - 52, -h / 2, g.wide + 104, h), { colour: paper, seed: at + 3, rim: 10, print: (k, b) => { const e = k.createRadialGradient(0, 0, g.wide * 0.25, 0, 0, g.wide * 0.72); e.addColorStop(0, '#8a5a1a00'); e.addColorStop(1, '#8a5a1a38'); k.fillStyle = e; k.fillRect(b.x, b.y, b.w, b.h); } });
  const age = Math.floor((t - g.start) * 12 + 1e-6) / 12, k = Easing.easeOutBack(clamp(age / 0.25, 0, 1), 1.6);
  c.save(); c.translate(540, y + (1 - k) * -26); c.rotate(turn + (1 - k) * 0.05); if (strip) g.strip.draw(c, { lift: 2 + (1 - k) * 2 });
  g.rows.forEach((row, r) => { let x = (rtl ? 1 : -1) * (row.reduce((s, i) => s + i.wide, 0) + gap * (row.length - 1)) / 2; const yy = (r - (g.rows.length - 1) / 2) * line; for (const [n, i] of row.entries()) { const mid = x + ((rtl ? -1 : 1) * i.wide) / 2, on = t >= i.w.start - 0.05 && t < Math.max(i.w.end, i.w.start + 0.14); x += (rtl ? -1 : 1) * (i.wide + gap); if (on && light) { i.mark ??= cut(rect(-i.wide / 2 - 13, -size * 0.52, i.wide + 26, size * 1.02), { colour: light, edge: 'scissors', rim: 0, seed: n + at }); i.mark.draw(c, { x: mid, y: yy, turn: wave(at + n * 2.3, 4) * 0.03, lift: 0.8 }); } c.save(); if (rtl) c.direction = 'rtl'; stage.drawText(i.w.text, mid, yy + size * 0.03, { size, weight, family, align: 'center', baseline: 'middle', color: ink, role: 'caption' }); c.restore(); } });
  c.restore();
}

// scenes: [{ at, draw(c, t, stage), cut: 'tear' | 'cut' }]. Sounds may be made ones ({ sfx: 'pop' }) or paper sounds ({ paper: 'tear' })
// Paper sounds: tear, slide, drop, pop, rise, strip, hop
export function show({ title, voice, scenes, sounds = [], look = {}, music = 'editorial_pulse', tear = 0.55 }) {
  const list = look.none ? [] : groups(voice.words, look.most ?? 4), halves = [];
  const events = sounds.map(({ paper, ...e }) => (paper ? { ...e, file: `${SOUNDS}${paper}.wav` } : e)); scenes.forEach((s, i) => { if (i && s.cut !== 'cut') events.push({ t: Math.max(0, s.at - 0.05), file: `${SOUNDS}tear.wav`, gain: 0.55 }); });
  const stage = new ExplainerStage({ id: 'paper', title, aspect: '9:16', duration: voice.duration, fps: 30, events: events.sort((a, b) => a.t - b.t), bgm: music });
  stage.start((real) => {
    const c = stage.ctx, t = Math.floor(real * POSES_A_SECOND + 1e-6) / POSES_A_SECOND, i = Math.max(0, scenes.findLastIndex((s) => real >= s.at)), scene = scenes[i], age = Math.floor((real - scene.at) * 24) / 24;
    c.save(); scene.draw(c, Math.max(t, scene.at), stage); c.restore();
    if (i && scene.cut !== 'cut' && age < tear) { // the old scene is torn in two and pulled away
      halves[i] ??= (() => { const pic = canvas(1080, 1920), k = pic.getContext('2d'); scenes[i - 1].draw(k, Math.floor((scene.at - 0.01) * 12) / 12, null); const zig = Array.from({ length: 25 }, (_, n) => [540 + wave(n * 0.55, i * 7) * 150 + wave(n * 1.7, i * 7 + 2) * 34, (n / 24) * 2000 - 40]); const print = (q) => q.drawImage(pic, 0, 0); return [cut(poly([[-60, -40], ...zig, [-60, 1960]]), { print, rim: 20, seed: i * 5, strong: 0.35 }), cut(poly([[1140, -40], ...zig, [1140, 1960]]), { print, rim: 20, seed: i * 5 + 1, strong: 0.35 })]; })();
      const k = Easing.easeInCubic(clamp(age / tear, 0, 1)); halves[i][0].draw(c, { x: -900 * k, y: 60 * k, turn: -0.16 * k, lift: 4 }); halves[i][1].draw(c, { x: 900 * k + 1080 * 0, y: 40 * k, turn: 0.13 * k, lift: 4 });
    }
    // Light in a stop-motion studio is never quite even
    c.save(); c.globalAlpha = 0.022 * Math.abs(wave(t * 12, 3)); c.fillStyle = wave(t * 12, 3) > 0 ? '#ffffff' : '#000000'; c.fillRect(0, 0, 1080, 1920); c.restore();
    captions(stage, list, real, { ...look, ...scene.look });
  });
  return stage;
}
export { rect, poly };
