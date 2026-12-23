// The parts of the game screen: a sign, a pill, a bar, a display, a label with a line, a text box, a caption.
// All sizes are art pixels on the 270 x 480 grid. `ui` holds palette numbers: { ink, dark, panel, line, paper, white, hot, warn, dim }.
import { word, clamp } from "./pixel.js";

export function lines(text, max, font = "text", size = 32) {                                      // words into lines of at most `max` art pixels, all about the same length
  if (text.includes("\n")) return text.split("\n");                                             // a break you typed yourself wins
  const fit = (m) => { const o = [""]; for (const w of text.split(" ")) { const l = o.length - 1, s = o[l] ? `${o[l]} ${w}` : w; if (o[l] && word(s, font, size).w > m) o.push(w); else o[l] = s; } return o; };
  let best = fit(max); for (let m = max - 6; m > 40; m -= 6) { const n = fit(m); if (n.length > best.length) break; best = n; } return best;
}
export function caption(S, ui, text, y, { size = 32, max = 236, gap = 27 } = {}) { const l = lines(text, max, "text", size); l.forEach((s, i) => S.say(s, S.w / 2, y + i * gap, { size, colour: ui.white, outline: ui.ink, shadow: ui.ink, depth: 2 })); return y + l.length * gap; }
export function pill(S, ui, text, x, y, { fill = ui.hot, ink = ui.white } = {}) { const w = word(text, "label", 16).w + 14; S.px.round(x - 1, y - 1, w + 2, 20, ui.ink, 5); S.px.round(x, y, w, 18, fill, 4); S.say(text, x + 7, y + 14, { font: "label", size: 16, colour: ink, align: "left", role: "hud" }); return w; }
export function display(S, ui, text, x, y, { on = ui.warn, w = 78 } = {}) { S.px.round(x, y, w, 26, ui.ink, 3); S.px.round(x + 1, y + 1, w - 2, 24, ui.line, 3); S.px.rect(x + 3, y + 3, w - 6, 20, ui.dark); S.say(text, x + w / 2, y + 21, { font: "arcade", size: 16, colour: on, role: "hud" }); }
export function bar(S, ui, k, x, y, w, { parts = 12, colours = [ui.warn, ui.hot], label = "" } = {}) {
  if (label) S.say(label, x, y - 4, { font: "label", size: 16, colour: ui.white, outline: ui.ink, align: "left", role: "hud" });
  S.px.rect(x - 1, y - 1, w + 2, 14, ui.ink); S.px.rect(x, y, w, 12, ui.line); S.px.rect(x + 1, y + 1, w - 2, 10, ui.dark); const s = (w - 4) / parts;
  for (let i = 0; i < parts; i++) if (i < Math.round(clamp(k) * parts)) S.px.rect(x + 2 + Math.round(i * s), y + 2, Math.max(1, Math.round(s) - 1), 8, colours[Math.min(colours.length - 1, Math.floor(i / parts * colours.length))]);
}
// A board on two posts or chains, with a striped edge. rows: [{ text, size, colour }]
export function sign(S, ui, { x = 35, y = 80, w = 200, h = 100, rows, chains = true, face = ui.paper, shape = null, stripes = true }) {
  const { px } = S; if (chains) for (const c of [x + 26, x + w - 28]) for (let j = -2; j < y; j += 6) { px.rect(c, j, 3, 5, ui.ink); px.rect(c + 1, j + 1, 1, 3, ui.line); }
  if (shape) shape(px, x, y, w, h); else { px.round(x, y, w, h, ui.ink, 6); px.round(x + 2, y + 2, w - 4, h - 4, stripes ? (i, j) => ((i + j) % 16 < 8 ? ui.warn : ui.ink) : ui.line, 5); px.round(x + 7, y + 7, w - 14, h - 14, ui.ink, 3); px.round(x + 8, y + 8, w - 16, h - 16, face, 3); }
  rows = rows.map((r) => { let size = r.size; while (size > 10 && word(r.text, r.font || "slab", size).w > w - 28) size--; return { ...r, size }; });   // a long word gets smaller, it never touches the edge
  const tall = rows.reduce((a, r) => a + word(r.text, r.font || "slab", r.size).h + (r.gap ?? 8), -(rows.at(-1).gap ?? 8)); let top = y + (h - tall) / 2;
  for (const r of rows) { const b = word(r.text, r.font || "slab", r.size); S.say(r.text, x + w / 2, top + b.base, { font: r.font || "slab", size: r.size, colour: r.colour, shadow: r.shadow ?? null, role: "title" }); top += b.h + (r.gap ?? 8); }
}
export function plate(S, ui, text, y, { fill = ui.hot, ink = ui.white } = {}) { const w = word(text, "text", 20).w + 18, x = Math.round(S.w / 2 - w / 2); S.px.round(x - 1, y - 1, w + 2, 24, ui.ink, 3); S.px.round(x, y, w, 22, fill, 3); S.say(text, S.w / 2, y + 16, { size: 20, colour: ink }); }
export function box(S, ui, text, y, { max = 220, size = 32 } = {}) { const l = lines(text, max, "text", size), w = Math.max(...l.map((s) => word(s, "text", size).w)) + 26, h = l.length * 26 + 16, x = Math.round(S.w / 2 - w / 2); S.px.rect(x, y, w, h, ui.ink); S.px.frame(x + 1, y + 1, w - 2, h - 2, ui.white); S.px.frame(x + 4, y + 4, w - 8, h - 8, ui.white); l.forEach((s, i) => S.say(s, S.w / 2, y + 30 + i * 26, { size, colour: ui.white })); return h; }
// A name for a part, with a line to it. k 0 to 1 draws the line first, then the name.
export function tag(S, ui, text, x, y, to, { k = 1, fill = ui.white, ink = ui.ink } = {}) { if (k <= 0) return; const w = word(text, "label", 16).w + 12, from = [x + (to[0] > x + w / 2 ? w - 8 : 8), to[1] > y ? y + 20 : y], e = [from[0] + (to[0] - from[0]) * clamp(k * 2), from[1] + (to[1] - from[1]) * clamp(k * 2)]; S.px.line(...from, ...e, ui.ink, 3); S.px.line(...from, ...e, fill); S.px.rect(e[0] - 2, e[1] - 2, 5, 5, ui.ink); S.px.rect(e[0] - 1, e[1] - 1, 3, 3, fill); S.px.round(x - 1, y - 1, w + 2, 22, ui.ink, 3); S.px.round(x, y, w, 20, fill, 3); S.say(text, x + w / 2, y + 15, { font: "label", size: 16, colour: ink, role: "label" }); }
