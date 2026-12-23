// The text on top of the 3D picture. Fonts are in ../fonts (all SIL Open Font License).
export const FONTS = { title: '"Retro Title"', game: '"Silkscreen"', small: '"VT323"', dream: '"Press Start 2P"' };
const FILES = [["Retro Title", "NotoSans-ExtraBold.woff2", "800"], ["Silkscreen", "Silkscreen-Regular.ttf", "400"], ["Silkscreen", "Silkscreen-Bold.ttf", "700"], ["VT323", "VT323-Regular.ttf", "400"], ["Press Start 2P", "PressStart2P-Regular.ttf", "400"]];
export async function loadFonts() {
  await Promise.all(FILES.map(async ([name, file, weight]) => { const f = new FontFace(name, `url(/fonts/${file})`, { weight }); document.fonts.add(await f.load()); }));
}
// Text with a hard block shadow: `depth` copies in black, one step right and down each time. No blur anywhere.
export function blockText(stage, text, x, y, { size = 80, font = "title", weight = 800, colour = "#F4F1DF", shadow = "#07070F", depth = 7, align = "center", alpha = 1, maxWidth = stage.W * 0.88, role = "body" } = {}) {
  if (alpha <= 0.01) return;
  const o = { size, weight, family: FONTS[font], align, maxWidth, alpha, baseline: "alphabetic" };
  for (let i = depth; i > 0; i--) stage.drawText(text, x + i, y + i, { ...o, color: shadow, decorative: true });
  return stage.drawText(text, x, y, { ...o, color: colour, role });
}
// Breaks a sentence into lines of at most `max` letters, all about the same length, so that no word is left alone.
export function wrap(text, max) {
  const fill = (m) => { const out = [""]; for (const w of text.split(" ")) { const l = out.length - 1; if (out[l] && (out[l] + " " + w).length > m) out.push(w); else out[l] = out[l] ? out[l] + " " + w : w; } return out; };
  let best = fill(max);
  for (let m = max - 1; m > 4; m--) { const next = fill(m); if (next.length > best.length) break; best = next; }
  return best;
}
