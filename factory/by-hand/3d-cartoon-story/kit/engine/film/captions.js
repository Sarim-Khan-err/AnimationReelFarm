// The words over the picture. Each look has its own letters; the timing is the same: two or three words at a time,
// each group appears with its first word and never crosses the end of a sentence.
const W = 1080;
const H = 1920;
export const LOOKS = {
  // Tall white capitals, the word that is said is yellow.
  night: { font: 'Anton', size: 104, y: 0.755, colour: '#FFFFFF', now: '#FFDF3D', edge: '#0A0714', width: 18, upper: true, space: 1 },
  // Round white letters with a dark blue edge.
  story: { font: 'Fredoka', weight: 700, size: 94, y: 0.775, colour: '#FFFFFF', now: '#FFE27A', edge: '#17204A', width: 22, drop: 4 },
  // Thin tall letters at the top of the picture, cream and gold, with a soft shadow instead of an edge.
  desert: { font: 'Instrument Serif', size: 124, y: 0.165, colour: '#FFF3DA', now: '#F6C761', glow: 'rgba(40,18,6,.85)', blur: 22, still: true },
};
const FONTS = { Anton: ['Anton-Regular.ttf'], Fredoka: ['Fredoka.ttf', { weight: '300 700' }], 'Instrument Serif': ['InstrumentSerif-Regular.ttf'] };

export const loadFonts = () =>
  Promise.all(Object.entries(FONTS).map(async ([name, [file, how]]) => {
    const face = new FontFace(name, `url(/engine/fonts/${file})`, how);
    document.fonts.add(await face.load());
  }));

// Words in groups. meta.words: the most words in one group. meta.letters: the most letters in one line.
export function phrases(words, { words: most = 3, letters = 17 } = {}) {
  const groups = [];
  for (const word of words) {
    const last = groups.at(-1);
    const text = last?.words.map((w) => w.text).join(' ') ?? '';
    const ends = !last || last.words.length >= most || `${text} ${word.text}`.length > letters || /[.!?,:;]["”']?$/.test(text) || word.start - last.words.at(-1).end > 0.35;
    if (ends) groups.push({ words: [word] });
    else last.words.push(word);
  }
  // One short word alone at the end of a sentence reads badly, so it takes a word from the group before.
  groups.forEach((group, n) => {
    const before = groups[n - 1];
    if (group.words.length === 1 && before?.words.length > 2 && !/[.!?,:;]$/.test(before.words.at(-1).text)) group.words.unshift(before.words.pop());
  });
  return groups.map((group, n) => {
    const end = group.words.at(-1).end;
    const next = groups[n + 1]?.words[0].start ?? Infinity;
    return { words: group.words, start: group.words[0].start, end: next - end < 0.4 ? next : end + 0.25 };
  });
}

// Draws the group for this moment and returns a note of what is on screen.
export function drawCaptions(ctx, groups, t, meta, film) {
  ctx.clearRect(0, 0, W, H);
  film.over?.(ctx, t);
  const extra = film.overKey?.(t) ?? '';
  const group = groups.find((g) => t >= g.start - 0.02 && t < g.end);
  const look = { ...LOOKS[meta.captions], ...meta.captionLook };
  if (!group || !look.font || film.quiet?.(t)) return extra;
  const age = (t - group.start) * 30; // in pictures
  const grow = look.still ? 1 : age < 1 ? 0.86 : age < 3 ? 1.05 : 1;
  const active = group.words.findLastIndex((w) => t >= w.start - 0.02);
  const clean = (s) => (look.upper ? s.toUpperCase() : s).replace(/[.,;:"“”]+$/g, '').replace(/^["“”]+/, '');
  ctx.save();
  ctx.font = `${look.weight ?? 400} ${look.size}px "${look.font}"`;
  ctx.letterSpacing = `${look.space ?? 0}px`;
  const parts = group.words.map((w) => clean(w.text));
  const gap = ctx.measureText(' ').width * 1.05;
  const widths = parts.map((p) => ctx.measureText(p).width);
  const full = widths.reduce((a, b) => a + b, 0) + gap * (parts.length - 1);
  const scale = Math.min(1, (W * 0.84) / full) * grow;
  ctx.translate(W / 2, H * look.y);
  ctx.scale(scale, scale);
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const each = (draw) => { let x = -full / 2; parts.forEach((p, n) => { draw(p, x, n); x += widths[n] + gap; }); };
  ctx.lineWidth = look.width;
  ctx.strokeStyle = look.edge;
  ctx.fillStyle = look.edge;
  if (look.width) {
    if (look.drop) each((p, x) => { ctx.strokeText(p, x, look.drop); });
    each((p, x) => ctx.strokeText(p, x, 0));
  }
  if (look.glow) { ctx.shadowColor = look.glow; ctx.shadowBlur = look.blur ?? 24; }
  each((p, x, n) => { ctx.fillStyle = n === active ? look.now : look.colour; ctx.fillText(p, x, 0); });
  ctx.restore();
  return `${extra}|${group.start}|${active}|${grow}`;
}
