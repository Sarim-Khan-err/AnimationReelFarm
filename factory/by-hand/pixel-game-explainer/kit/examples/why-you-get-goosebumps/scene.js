// The body style: one big part of the body, 135 x 240 art pixels, each 8 x 8 on the video. 10 poses a second, 3 to 4 tones for each material.
// Facts: cold makes a tiny muscle at each hair pull tight, the hair stands up and the skin around it rises. With fur this keeps warm air in
// (en.wikipedia.org/wiki/Goose_bumps).
import { ExplainerStage } from "/core/runtime/stage.js";
import { Screen, loadFonts, ramp, lerp } from "/pixel/pixel.js";
import { steps, hash, smooth, shake } from "/pixel/motion.js";
await loadFonts();
//                 0 ink      1 white    skin: 2 .. 5                              6 .. 9 flesh                                    10 .. 12 muscle                  13 .. 16 cold air                            17, 18 hair          19 warm
const COLOURS = ["#1c1018", "#fdf6ea", "#ffdcb4", "#f2b98c", "#d18c66", "#a4634e", "#f0a08e", "#d67878", "#ac5265", "#77384f", "#ff6a55", "#d8323e", "#8f1f35", "#dff3f4", "#a9d8df", "#6fa9bd", "#48758f", "#5a3524", "#2f1a16", "#ffc25a"];
const SKIN = [2, 3, 4, 5], FLESH = [6, 7, 8, 9], AIR = [16, 15, 14, 13];
const END = 14, COLD = 3.0, PULL = 5.6, FUR = 9.0;
const SAY = [[0, 2.9, ["Why do you get", "goosebumps?"]], [3.0, 5.5, ["Cold air", "hits your skin."]], [5.6, 8.9, ["Tiny muscles", "pull hairs up."]], [9.0, 11.6, ["With fur, warm", "air stays in."]], [11.7, 14, ["Without fur,", "you get bumps."]]];
const events = [{ t: 0.02, sfx: "pop" }, { t: COLD, sfx: "scan" }, { t: PULL, sfx: "stretch", time: 0.7 }, { t: PULL + 0.75, sfx: "hit" }, { t: FUR, sfx: "win" }, { t: 11.7, sfx: "land" }];
const stage = new ExplainerStage({ id: "why-you-get-goosebumps", title: "Why you get goosebumps", duration: END, fps: 30, aspect: "9:16", bg: "#48758f", events, captions: SAY.map(([start, end, l]) => ({ start, end, text: l.join(" ") })) });
const S = new Screen(stage, COLOURS, "tiny"), { px } = S, HAIRS = [24, 68, 112], TOP = 128;

stage.start((time) => {
  const t = steps(time, 10);
  const cold = Math.max(t < 2.6 ? 1 : 0, smooth(COLD, COLD + 0.5, t)) * (t > 2.6 && t < COLD ? 0 : 1), up = t < 3 ? 1 - smooth(2.3, 2.9, t) : smooth(PULL, PULL + 0.7, t), shiver = up > 0.9 ? Math.round(hash(Math.floor(t * 10)) - 0.5) : 0;
  px.clear(16); px.rect(0, 0, 135, 240, ramp(AIR, (x, y) => y / 150 * (0.55 + 0.45 * cold), 0.5));
  // the wind: long lines with a step, drawn behind the hairs
  if (cold > 0) for (let i = 0; i < 9; i++) { const x = (hash(i) * 260 + t * (60 + 30 * hash(i, 2))) % 260 - 70, y = 62 + i * 7 + Math.round(Math.sin(t * 2 + i) * 2), w = 14 + hash(i, 3) * 26; px.rect(x, y, w, 1, 1); px.rect(x + w - 4, y - 1, 5, 1, 1); }
  // the skin: its top line rises around each hair
  const bump = (x) => HAIRS.reduce((a, h) => a + Math.exp(-(((x - h - 2) / 9) ** 2)), 0) * 9 * up, line = (x) => TOP - Math.round(bump(x) + Math.sin(x * 0.09) * 1.5);
  const furry = t >= FUR && t < 11.7 ? smooth(FUR, FUR + 0.5, t) : 0;
  if (furry) for (let i = 0; i < 46; i++) { const x = hash(i, 1) * 135, y = 126 - ((hash(i, 2) * 26 + t * 5) % 26); if (hash(i, 3) < furry) px.rect(x, y - bump(x) * 0.3, 2, 2, i % 3 ? 19 : 10); }
  for (let x = 0; x < 135; x++) { const y = line(x), slope = (line(x + 2) - line(x - 2)) / 10; px.set(x, y - 1, 0);
    for (let j = y; j < 240; j++) { const d = j - y; px.set(x, j, d < 22 ? ramp(SKIN, () => d / 26 + slope * 0.9 + 0.05, 0.45) : ramp(FLESH, (a, b) => (b - TOP - 18) / 95 + Math.sin(a * 0.12 + b * 0.05) * 0.06, 0.5)); if (d === 21) px.set(x, j, 5); } }
  for (let i = 0; i < 16; i++) { const x = hash(i, 21) * 130, y = 158 + hash(i, 22) * 74; px.rect(x, y, 3, 1, 8).rect(x + 1, y + 1, 3, 1, 9); }
  // each hair: a root in the skin, a shaft in the air, a muscle on one side
  for (const h of HAIRS) {
    const a = lerp(0.98, 0.1, up), foot = [h - 26 * Math.sin(a * 0.62), 184], mouth = [h, line(h) + 3], dir = [Math.sin(a), -Math.cos(a)];
    const m0 = [foot[0] + 7, foot[1] - 10], m1 = [h + 21, TOP + 16 - bump(h + 18) * 0.4], fat = lerp(2, 4.4, up);          // the muscle: short and thick when it pulls
    for (let k = 0; k <= 30; k++) { const u = k / 30, r = fat * (0.45 + 0.75 * Math.sin(u * Math.PI)), x = lerp(m0[0], m1[0], u), y = lerp(m0[1], m1[1], u); px.disc(x, y, r + 1, 0); }
    for (let k = 0; k <= 30; k++) { const u = k / 30, r = fat * (0.45 + 0.75 * Math.sin(u * Math.PI)), x = lerp(m0[0], m1[0], u), y = lerp(m0[1], m1[1], u); px.disc(x, y, r, 12); px.disc(x - 0.6, y - 0.8, r * 0.75, up > 0.5 ? 10 : 11); }
    px.line(...foot, ...mouth, 0, 9); px.line(...foot, ...mouth, 4, 7); px.line(foot[0] - 1, foot[1], mouth[0] - 1, mouth[1], 3, 3); px.disc(foot[0], foot[1] + 2, 7, 0); px.disc(foot[0], foot[1] + 2, 6, 7); px.disc(foot[0] - 1, foot[1] + 1, 3.4, 6);
    px.line(...foot, ...mouth, 18, 2); const L = 44, n = 22; let p = mouth; for (let k = 1; k <= n; k++) { const b = a + k / n * 0.35 * (cold ? 1 : 0.4), q = [p[0] + Math.sin(b) * L / n + (k > 12 ? shiver * 0.3 : 0), p[1] - Math.cos(b) * L / n]; px.line(...p, ...q, k < 16 ? 18 : 17, k < 9 ? 3 : k < 17 ? 2 : 1); p = q; }
    if (furry) for (let f = -4; f <= 4; f++) if (f) { const x = h + f * 5, y = line(x), l = 34 + hash(h, f) * 9; px.line(x, y, x + 5 + shiver, y - l * furry, 17, 2); }
  }
  // text: Press Start 2P at its own size, 8 px: at most 15 letters in a line
  for (const [a, b, l] of SAY) if (time >= a && time < b) l.forEach((s, i) => S.say(s, 67, 30 + i * 14, { font: "arcade", size: 8, colour: 1, outline: 0 }));
  S.show(...shake(time, [{ t: 0, size: 2, time: 0.2 }, { t: PULL + 0.75, size: 2, time: 0.2 }]));
});
