// Captions that follow the voice, word by word. They read timing.json, so they cannot drift.
import { clamp } from '/core/runtime/motion.js';

export async function loadFont(name = 'Gabarito', file = '/fonts/gabarito.woff2') {
  const font = new FontFace(name, `url(${file})`, { weight: '400 900' });
  await font.load();
  document.fonts.add(font);
}

// Groups of up to `most` words. A new group starts after a full stop, a comma or a new line of the script.
export function groups(words, most = 4) {
  const out = [];
  let now = null;
  for (const word of words) {
    const last = now?.words.at(-1);
    if (!now || now.words.length >= most || now.line !== word.line || /[.,!?:;]$/.test(last.text)) out.push((now = { line: word.line, who: word.who, words: [] }));
    now.words.push(word);
  }
  // Nobody can read a single short word that flashes by: put it with its neighbour
  for (let i = out.length - 1; i > 0; i--) if (out[i].words.length === 1 && out[i].line === out[i - 1].line && !/[.!?]$/.test(out[i - 1].words.at(-1).text) && out[i - 1].words.length <= most) out[i - 1].words.push(...out.splice(i, 1)[0].words);
  out.forEach((g, i) => { g.start = g.words[0].start - 0.04; g.end = Math.min(g.words.at(-1).end + 0.35, out[i + 1] ? out[i + 1].words[0].start - 0.04 : 1e9); });
  return out;
}

// look: { size, y, colour, light, edge, thick, box, upper, rtl }
export function captions(stage, list, t, look = {}) {
  const g = list.find((x) => t >= x.start && t < x.end);
  if (!g) return;
  const { size = 88, y = 330, colour = '#ffffff', light = '#ffd84d', edge = '#23130c', thick = 20, box = null, upper = false, rtl = false, family = 'Gabarito', weight = 800, width = 900 } = look;
  const c = stage.ctx, text = (w) => (upper ? w.text.toUpperCase() : w.text);
  c.save(); c.font = `${weight} ${size}px ${family}`; c.lineJoin = 'round';
  const gap = size * 0.24, rows = [[]];
  let long = 0;
  for (const word of g.words) {
    const w = c.measureText(text(word)).width;
    if (long + w > width && rows.at(-1).length) { rows.push([]); long = 0; }
    rows.at(-1).push({ word, w }); long += w + gap;
  }
  c.restore();
  const grow = 1 - 0.12 * (1 - clamp((t - g.start) / 0.12, 0, 1)) ** 2;
  rows.forEach((row, r) => {
    const whole = row.reduce((s, i) => s + i.w, 0) + gap * (row.length - 1);
    let x = stage.W / 2 - (whole / 2) * (rtl ? -1 : 1);
    for (const { word, w } of row) {
      const mid = x + (w / 2) * (rtl ? -1 : 1), on = t >= word.start - 0.04 && t < Math.max(word.end, word.start + 0.12), said = t >= word.start - 0.04;
      x += (w + gap) * (rtl ? -1 : 1);
      const pop = on ? 1 + 0.07 * Math.sin(clamp((t - word.start + 0.04) / 0.16, 0, 1) * Math.PI) : 1;
      c.save(); c.translate(mid, y + r * size * 1.12); c.scale(grow * pop, grow * pop);
      if (box && on) { c.fillStyle = box; c.beginPath(); c.roundRect(-w / 2 - 16, -size * 0.56, w + 32, size * 1.12, 14); c.fill(); }
      if (rtl) c.direction = 'rtl';
      stage.drawText(text(word), 0, 0, { size, weight, family, align: 'center', baseline: 'middle', color: on && !box ? light : box && on ? '#16151a' : colour, alpha: said || !look.waits ? 1 : 0.35, strokeColor: thick && !(box && on) ? edge : null, strokeWidth: thick, role: 'caption' });
      c.restore();
    }
  });
}
