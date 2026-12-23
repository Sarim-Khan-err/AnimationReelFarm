// A pixel art screen: every pixel is a number from a small palette. Nothing here can make a colour that is not in the palette,
// a half pixel or a soft edge. Canvas 2D only, no libraries. 255 means "nothing here".
export const NONE = 255;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];                          // the 4 x 4 ordered dither
export const bayer = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

// ------------------------------------------------------------ colours: a colour is a palette number, or a function (x, y) that gives one
// ramp: from the first number to the last one while value goes from 0 to 1. band 1: dither everywhere, 0.3: only near each border, 0: flat steps.
export const ramp = (list, value, band = 0.35) => (x, y) => { const v = clamp(value(x, y)) * (list.length - 1), i = Math.floor(v), f = (v - i - 0.5) / Math.max(band, 1e-4) + 0.5; return list[Math.min(list.length - 1, i + (f > bayer(x, y) ? 1 : 0))]; };
export const across = (x0, x1) => (x) => (x - x0) / (x1 - x0);
export const down = (y0, y1) => (x, y) => (y - y0) / (y1 - y0);
export const ball = (cx, cy, r, lx = -0.45, ly = -0.55) => (x, y) => { const u = (x + 0.5 - cx) / r, v = (y + 0.5 - cy) / r, z = Math.sqrt(Math.max(0, 1 - u * u - v * v)); return 0.12 + 0.95 * Math.max(0, u * lx + v * ly + z * 0.7); };
export const around = (cx, cy, r) => (x, y) => 1 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;     // 1 in the middle, 0 at distance r
export const mix = (k, a, b) => (x, y) => { const c = k > bayer(x, y) ? b : a; return typeof c === "function" ? c(x, y) : c; };

export class Pixels {
  constructor(w, h, fill = NONE) { this.w = w; this.h = h; this.p = new Uint8Array(w * h).fill(fill); }
  clear(c = NONE) { this.p.fill(c); return this; }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? NONE : this.p[y * this.w + x]; }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const v = typeof c === "function" ? c(x, y) : c; if (v !== NONE) this.p[y * this.w + x] = v; }
  rect(x, y, w, h, c) { x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++) for (let i = Math.max(0, x); i < Math.min(this.w, x + w); i++) this.set(i, j, c); return this; }
  // A rectangle with round corners of r pixels.
  round(x, y, w, h, c, r = 3) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) { const e = Math.min(j, h - 1 - j), k = e < r ? Math.round(r - Math.sqrt(r * r - (r - e - 0.5) ** 2)) : 0; this.rect(x + k, y + j, w - 2 * k, 1, c); } return this; }
  frame(x, y, w, h, c, t = 1) { this.rect(x, y, w, t, c).rect(x, y + h - t, w, t, c).rect(x, y, t, h, c).rect(x + w - t, y, t, h, c); return this; }
  line(x0, y0, x1, y1, c, t = 1) {                                                               // Bresenham: a clean line without double corners
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, o = Math.floor((t - 1) / 2); let e = dx + dy;
    for (;;) { if (t === 1) this.set(x0, y0, c); else this.rect(x0 - o, y0 - o, t, t, c); if (x0 === x1 && y0 === y1) return this; const q = 2 * e; if (q >= dy) { e += dy; x0 += sx; } if (q <= dx) { e += dx; y0 += sy; } }
  }
  path(points, c, t = 1) { for (let i = 0; i + 1 < points.length; i++) this.line(...points[i], ...points[i + 1], c, t); return this; }
  oval(cx, cy, rx, ry, c) { for (let j = Math.floor(cy - ry); j <= cy + ry; j++) for (let i = Math.floor(cx - rx); i <= cx + rx; i++) if (((i + 0.5 - cx) / rx) ** 2 + ((j + 0.5 - cy) / ry) ** 2 <= 1) this.set(i, j, c); return this; }
  disc(cx, cy, r, c) { return this.oval(cx, cy, r, r, c); }
  poly(pts, c) { const y0 = Math.floor(Math.min(...pts.map((p) => p[1]))), y1 = Math.ceil(Math.max(...pts.map((p) => p[1]))); for (let y = y0; y < y1; y++) { const s = y + 0.5, xs = []; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if (ay <= s !== by <= s) xs.push(ax + (s - ay) / (by - ay) * (bx - ax)); } xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i] - 0.5); x < xs[i + 1] - 0.5; x++) this.set(x, y, c); } return this; }
  // A picture typed as text: one letter is one pixel. key = { "#": 1, "o": 5 }, everything else is empty.
  sprite(rows, x, y, key, flip = false) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch in key) this.set(x + (flip ? r.length - 1 - i : i), y + j, key[ch]); })); return this; }
  // Puts another layer on this one. Draw a moving thing on its own layer first: then its dither moves with it and does not crawl.
  stamp(src, x = 0, y = 0, { outline = null, flip = false, turn = 0, map = null, inside = null } = {}) {
    x = Math.round(x); y = Math.round(y); let s = src;
    if (turn) { const R = Math.ceil(Math.hypot(src.w, src.h)), c = Math.cos(turn), n = Math.sin(turn); s = new Pixels(R, R); for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { const a = i + 0.5 - R / 2, b = j + 0.5 - R / 2; s.p[j * R + i] = src.get(Math.floor(a * c + b * n + src.w / 2), Math.floor(-a * n + b * c + src.h / 2)); } x -= Math.round((R - src.w) / 2); y -= Math.round((R - src.h) / 2); }
    const at = (i, j) => s.get(flip ? s.w - 1 - i : i, j), o = outline === null ? 0 : 1;
    for (let j = -o; j < s.h + o; j++) for (let i = -o; i < s.w + o; i++) {
      if (inside && !inside(x + i, y + j)) continue; const v = at(i, j);
      if (v !== NONE) this.set(x + i, y + j, map ? (typeof map === "function" ? map(v, i, j) : map[v] ?? v) : v);
      else if (o && (at(i - 1, j) !== NONE || at(i + 1, j) !== NONE || at(i, j - 1) !== NONE || at(i, j + 1) !== NONE)) this.set(x + i, y + j, outline);
    }
    return this;
  }
  // Changes colours that are already there: night, flash, red alarm. fn gets (colour, x, y).
  recolour(fn, x = 0, y = 0, w = this.w, h = this.h) { x = Math.max(0, Math.round(x)); y = Math.max(0, Math.round(y)); const X = Math.min(this.w, x + Math.round(w)), Y = Math.min(this.h, y + Math.round(h)); for (let j = y; j < Y; j++) for (let i = x; i < X; i++) { const k = j * this.w + i; this.p[k] = fn(this.p[k], i, j); } return this; }
}

// ------------------------------------------------------------ text: a font file, drawn small, then every pixel is on or off
export const FONTS = {
  slab: { family: "Alfa Slab One", file: "AlfaSlabOne-Regular.ttf" },                            // titles, 22 px and larger
  text: { family: "VT323", file: "VT323-Regular.ttf" },                                          // captions, 32 px or more: at 20 px the letters m and w fill up
  label: { family: "Silkscreen", file: "Silkscreen-Regular.ttf" },                               // labels, 8 or 16 px, capitals only
  arcade: { family: "Press Start 2P", file: "PressStart2P-Regular.ttf" },                        // numbers, 8 or 16 px
};
export async function loadFonts(base = "/fonts/") { await Promise.all(Object.values(FONTS).map(async (f) => { const face = new FontFace(f.family, `url(${base}${f.file})`); document.fonts.add(await face.load()); })); }
const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true }), seen = new Map();
export function word(text, font = "text", size = 32) {
  const key = `${font}|${size}|${text}`; if (seen.has(key)) return seen.get(key);
  const css = `${size}px "${FONTS[font].family}"`; pen.font = css; const W = Math.ceil(pen.measureText(text).width) + 4, H = Math.ceil(size * 1.5);
  pen.canvas.width = W; pen.canvas.height = H; pen.font = css; pen.textBaseline = "alphabetic"; pen.fillStyle = "#000"; pen.fillText(text, 2, Math.round(size * 1.1));
  const d = pen.getImageData(0, 0, W, H).data; let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 127) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const out = new Pixels(Math.max(1, x1 - x0 + 1), Math.max(1, y1 - y0 + 1)); out.base = Math.round(size * 1.1) - y0; out.text = text;
  for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) if (d[((y + y0) * W + x + x0) * 4 + 3] > 127) out.p[y * out.w + x] = 0;
  seen.set(key, out); return out;
}

// ------------------------------------------------------------ the screen: a grid that fits 1080 x 1920 a whole number of times
export const GRIDS = { tiny: [135, 240], small: [180, 320], normal: [270, 480] };                 // x 8, x 6, x 4
export class Screen {
  constructor(stage, palette, grid = "normal") {
    const [w, h] = GRIDS[grid] || grid; if (stage.W % w || stage.H % h) throw new Error(`${w} x ${h} does not fit ${stage.W} x ${stage.H} a whole number of times`);
    if (palette.length > 64) throw new Error("A palette has at most 64 colours. The look needs 16 to 32.");
    this.stage = stage; this.w = w; this.h = h; this.k = stage.W / w; this.px = new Pixels(w, h, 0); this.boxes = [];
    this.small = Object.assign(document.createElement("canvas"), { width: w, height: h }); this.c = this.small.getContext("2d"); this.img = this.c.createImageData(w, h);
    this.rgb = new Uint32Array(palette.map((hex) => { const n = parseInt(hex.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; })); this.data = new Uint32Array(this.img.data.buffer);
  }
  // Text on the picture. x, y is the baseline in art pixels. check: false for text that belongs to a drawing.
  say(text, x, y, { font = "text", size = 32, colour = 1, shadow = null, outline = null, align = "center", depth = 2, check = true, role = "caption" } = {}) {
    const s = word(text, font, size), X = Math.round(align === "center" ? x - s.w / 2 : align === "right" ? x - s.w : x), Y = Math.round(y - s.base);
    if (shadow !== null) for (let i = depth; i > 0; i--) this.px.stamp(s, X + (depth > 2 ? 0 : i), Y + i, { map: () => shadow, outline: outline === null ? null : shadow });
    this.px.stamp(s, X, Y, { map: typeof colour === "function" ? (v, i, j) => colour(i, j) : () => colour, outline });
    if (check) this.boxes.push({ text, X, Y, w: s.w, h: s.h, size, role }); return { x: X, y: Y, w: s.w, h: s.h };
  }
  show(dx = 0, dy = 0) {                                                                          // dx, dy: screen shake in whole art pixels
    const { p } = this.px; for (let i = 0; i < p.length; i++) this.data[i] = this.rgb[p[i]] ?? this.rgb[0]; this.c.putImageData(this.img, 0, 0);
    const g = this.stage.ctx; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.scale(g.canvas.width / this.w, g.canvas.height / this.h);
    g.drawImage(this.small, 0, 0); if (dx || dy) g.drawImage(this.small, Math.round(dx), Math.round(dy)); g.restore();
    // tell the text check of the shared engine where the words are
    for (const b of this.boxes) this.stage.frameTexts?.push({ text: b.text, role: b.role, x0: b.X * this.k, y0: b.Y * this.k, x1: (b.X + b.w) * this.k, y1: (b.Y + b.h) * this.k, alpha: 1 });
    this.boxes.length = 0;
  }
}
