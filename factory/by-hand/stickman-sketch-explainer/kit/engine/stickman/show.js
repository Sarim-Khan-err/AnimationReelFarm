// Puts the pages, the drawings, the voice, the captions and the sounds of one video together.
import { ExplainerStage } from '/core/runtime/stage.js';
import { clamp, smoothstep } from '/core/runtime/motion.js';
import { DRAWINGS, pen } from './ink.js';
import { word } from './pages.js';
import { loadProps } from './props.js';

export async function loadFont(name = 'Patrick Hand', file = '/fonts/patrick-hand.woff2') { const f = new FontFace(name, `url(${file})`); await f.load(); document.fonts.add(f); }

// timing.json, plus when('id'), when('id', 'word') and when('id', 'end')
export async function loadVoice(file = 'timing.json') {
  const voice = await (await fetch(file)).json(), plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  voice.when = (id, text) => {
    const at = voice.lines.findIndex((l) => l.id === id), l = voice.lines[at];
    if (!l) throw new Error(`There is no line "${id}" in the script`);
    if (!text) return l.start; if (text === 'end') return l.end;
    const found = voice.words.find((w) => w.line === at && plain(w.text) === plain(text));
    if (!found) throw new Error(`There is no word "${text}" in the line "${id}"`);
    return found.start;
  };
  await Promise.all([loadFont(), loadProps()]);
  return voice;
}

// How much of a drawing is there: starts at `at`, takes `long` seconds. A hand is quick in the middle and slow at the ends
export const grow = (t, at, long = 0.7) => { const k = clamp((t - at) / long, 0, 1); return k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k); };

export function groups(words, most = 5) {
  const out = []; let now = null;
  for (const w of words) { const last = now?.words.at(-1); if (!now || now.words.length >= most || now.line !== w.line || /[.,!?:;]$/.test(last.text)) out.push((now = { line: w.line, words: [] })); now.words.push(w); }
  for (let i = out.length - 1; i > 0; i--) if (out[i].words.length === 1 && out[i].line === out[i - 1].line && !/[.!?]$/.test(out[i - 1].words.at(-1).text) && out[i - 1].words.length <= most) out[i - 1].words.push(...out.splice(i, 1)[0].words);
  out.forEach((g, i) => { g.start = g.words[0].start - 0.05; g.end = Math.min(g.words.at(-1).end + 0.45, out[i + 1] ? out[i + 1].words[0].start - 0.05 : 1e9); });
  return out;
}
// Handwritten captions. A word fades in when it is spoken, and is red while it is spoken
export function captions(stage, list, t, { size = 96, y = 330, colour = '#191919', light = '#cf3032', width = 860, upper = false, x = 540 } = {}) {
  const g = list.find((q) => t >= q.start && t < q.end); if (!g) return;
  const c = stage.ctx, rows = [[]], gap = size * 0.26; let long = 0;
  c.save(); c.font = `${size}px "Patrick Hand"`;
  for (const w of g.words) { const text = upper ? w.text.toUpperCase() : w.text, wide = c.measureText(text).width; if (long + wide > width && rows.at(-1).length) { rows.push([]); long = 0; } rows.at(-1).push({ w, text, wide }); long += wide + gap; }
  c.restore();
  rows.forEach((row, r) => { let at = x - (row.reduce((s, i) => s + i.wide, 0) + gap * (row.length - 1)) / 2; row.forEach((i, n) => { const on = t >= i.w.start - 0.05 && t < Math.max(i.w.end, i.w.start + 0.14); word(stage, i.text, at + i.wide / 2, y + r * size * 1.02, { size, colour: on ? light : colour, seed: n + r * 9, alpha: Math.max(0.001, smoothstep(0, 0.12, t - i.w.start + 0.08)), role: 'caption' }); at += i.wide + gap; }); });
}

// shots: [{ at, draw(c, t, stage) }]. page: a picture from pages.js, or a function (c, t).
// Between two shots the old drawing stays for a moment as faint pencil, as if somebody rubbed it out.
export function show({ title, voice, shots, page, sounds = [], look = {}, music = 'minimal_pad', rub = 0.3 }) {
  const list = look.none ? [] : groups(voice.words, look.most ?? 5);
  const stage = new ExplainerStage({ id: 'stickman', title, aspect: '9:16', duration: voice.duration, fps: 30, events: sounds.sort((a, b) => a.t - b.t), bgm: music });
  stage.start((t) => {
    const c = stage.ctx, at = Math.max(0, shots.findLastIndex((s) => t >= s.at)), shot = shots[at], old = shots[at - 1];
    pen.n = Math.floor(t * DRAWINGS + 1e-6);
    c.save(); if (typeof page === 'function') page(c, t); else c.drawImage(page, 0, 0); c.restore();
    if (old && t - shot.at < rub) { c.save(); c.globalAlpha = 0.16 * (1 - (t - shot.at) / rub); old.draw(c, shot.at - 0.01, stage); c.restore(); }
    c.save(); shot.draw(c, t, stage); c.restore();
    captions(stage, list, t, { ...look, ...shot.look });
  });
  return stage;
}
