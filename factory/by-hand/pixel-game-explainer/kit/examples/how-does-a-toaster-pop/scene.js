// "How does a toaster pop?" A closed toaster, then the front goes away and we watch the parts. 270 x 480 art pixels, 15 poses a second.
// Facts: the lever closes the circuit and an electromagnet holds it down; a timer cuts the power; a spring lifts the bread
// (iFixit guide 132261, explainthatstuff.com/electrictoasters.html). The two minutes on the display are our example.
import { ExplainerStage } from "/core/runtime/stage.js";
import { Screen, loadFonts, clamp, lerp } from "/pixel/pixel.js";
import { steps, stops, shake, bits, motes, smooth, out, into } from "/pixel/motion.js";
import { sign, pill, display, tag, caption } from "/pixel/hud.js";
import { KITCHEN as K } from "/pixel/palettes.js";
import { BODY, DOWN, UP, slice, kitchen, shell, feet, hollow, wires, works, handle } from "./toaster.js";
await loadFonts();
const ui = { ink: 0, white: 1, dark: 2, panel: 3, line: 8, paper: 24, hot: 13, warn: 16, dim: 9 };

// ---------- the story, in seconds
const OPEN = 3.0, PUSH = 4.9, CLACK = 5.5, HEAT = 8.8, ZERO = 13.8, POP = 16.8, SIGN = 19.8, END = 23.0, FREEZE = 0.2;
const SAY = [
  [3.9, 6.0, "Push the lever.\nA spring stretches."],
  [6.2, 8.6, "At the bottom,\na magnet holds it."],
  [8.9, 13.4, "The wires glow.\nThe bread browns."],
  [13.9, 16.6, "Time is up.\nThe current stops."],
  [16.9, 19.6, "It lets go.\nThe spring wins."],
];
const events = [{ t: 0.02, sfx: "pop" }, { t: 1.42, sfx: "land" }, { t: OPEN, sfx: "scan" }, { t: PUSH, sfx: "stretch" }, { t: CLACK, sfx: "clack" }, { t: HEAT, sfx: "hum", time: ZERO - HEAT }, ...[0, 1, 2, 3, 4].map((i) => ({ t: HEAT + 0.4 + i, sfx: "tick" })), { t: ZERO, sfx: "bell" }, { t: ZERO + 0.3, sfx: "off" }, { t: ZERO, sfx: "silence", time: POP + FREEZE - ZERO }, { t: POP, sfx: "clack" }, { t: POP + FREEZE, sfx: "boing" }, { t: SIGN, sfx: "win" }];
const stage = new ExplainerStage({ id: "how-does-a-toaster-pop", title: "How does a toaster pop?", duration: END, fps: 30, aspect: "9:16", bg: "#161226", events, captions: [{ start: 0, end: 2.9, text: "How does a toaster pop?" }, ...SAY.map(([start, end, text]) => ({ start, end, text: text.replaceAll("\n", " ") })), { start: SIGN, end: END, text: "No motor. One spring." }] });
const S = new Screen(stage, K.colours, "normal"), { px } = S;
const HITS = [{ t: 0.0, size: 4, time: 0.25 }, { t: 1.42, size: 2, time: 0.12 }, { t: CLACK, size: 3, time: 0.2 }, { t: POP + FREEZE, size: 6, time: 0.3 }];

// one slice for each of 25 steps of brown, made once
const toast = Array.from({ length: 25 }, (_, i) => slice(i / 24));
const bread = (brown) => toast[Math.round(clamp(brown) * 24)];
// the flight: seconds after the pop, how high (art pixels above the resting place) and how far turned
const fly = (u, time, high) => { const k = clamp(u / time); return { y: -high * 4 * k * (1 - k), turn: k >= 1 ? 0 : k * 6.283 }; };

stage.start((time) => {
  const t = steps(time, 15), story = steps(stops(time, [{ t: POP, time: FREEZE }]), 15);
  px.clear(0); kitchen(px);
  // ---------- where everything is
  let at = UP, brown = 0.12, lift = 0, turn = 0, heat = 0, magnet = false, current = false;
  if (t < OPEN) { const f = fly(t + 0.4, 1.82, 66); lift = f.y; turn = f.turn; brown = 0.62; }
  if (t >= OPEN) { at = lerp(UP, DOWN, into((t - PUSH) / (CLACK - PUSH))); current = t >= CLACK && t < ZERO + 0.2; magnet = t >= CLACK && t < POP - 0.2; heat = smooth(HEAT - 0.1, HEAT + 1.2, t) * (1 - smooth(ZERO, ZERO + 1.6, t)); brown = 0.12 + 0.5 * smooth(HEAT + 0.8, ZERO, t); }
  if (story >= POP) { const u = story - POP, v = Math.max(0, u - 0.6); at = u < 0.7 ? lerp(DOWN, UP - 7, out(u / 0.7)) : UP - 7 * Math.cos(u * 14) * Math.exp(-(u - 0.7) * 4); const f = fly(v * 0.55 + (v > 0 ? 0.02 : 0), 1.2, 54); lift = v > 0 ? f.y : 0; turn = v > 0 ? f.turn : 0; }
  if (t >= SIGN) { at = UP; const f = fly(0, 1, 0); lift = f.y; turn = 0; }

  // ---------- draw from back to front
  const open = t < OPEN ? 0 : t >= SIGN ? 1 - smooth(SIGN, SIGN + 0.6, t) : smooth(OPEN, OPEN + 0.8, t), edge = lerp(BODY.x - 4, BODY.x + BODY.w + 4, open), seen = (x) => x < edge;
  feet(px);
  const by = at - 84 + lift, food = () => px.stamp(bread(brown), 74, by, { outline: 0, turn });
  if (open > 0) { hollow(px, heat); wires(px, heat, t); food(); works(px, { at, magnet, current, t }); }
  if (open < 1) { if (open === 0) food(); shell(px, seen); if (open > 0) px.rect(edge, BODY.y - 8, 2, BODY.h + 14, 17); }
  handle(px, at);
  if (heat > 0.4) motes(px, t, { x: 70, y: 176, w: 90, h: 50, count: 26, speed: 16, colour: 9, seed: 4 });
  if (t < 0.9) bits(px, t + 0.1, { x: 114, y: 214, count: 22, speed: 120, spread: 2.2, colours: [23, 21, 19], seed: 2, floor: 390 });
  if (t >= CLACK) bits(px, t - CLACK, { x: 193, y: 350, count: 16, speed: 90, spread: 5, colours: [1, 17, 15, 13], life: 0.45, seed: 5 });
  if (story > POP + 0.6) bits(px, (story - POP - 0.6) * 0.6, { x: 114, y: 214, count: 26, speed: 130, spread: 2.4, colours: [23, 21, 19], life: 1.4, seed: 8, floor: 390 });

  // ---------- the game screen on top
  if (t < OPEN - 0.05) { sign(S, ui, { x: 26, y: 38, w: 218, h: 118, rows: [{ text: "HOW DOES A", size: 20, colour: 0 }, { text: "TOASTER", size: 34, colour: 13, shadow: 11 }, { text: "POP?", size: 34, colour: 13, shadow: 11 }] }); }
  else if (t < SIGN) {
    const slow = t >= ZERO, fast = t >= HEAT && t < ZERO; pill(S, ui, slow ? "SLOW MOTION" : fast ? "24 X FASTER" : "INSIDE", 14, 44, { fill: slow ? 28 : fast ? 13 : 7 });
    const left = Math.round(120 * (1 - clamp((t - HEAT) / (ZERO - HEAT)))), clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; if (t < ZERO || t >= POP || Math.floor(t * 4) % 2) display(S, ui, clock, 178, 40, { on: t >= ZERO ? 13 : 16 }); else display(S, ui, " ", 178, 40);
    for (const [a, b, text] of SAY) if (time >= a && time < b) caption(S, ui, text, 92);
    tag(S, ui, "spring", 178, 182, [200, 262], { k: t < 6.1 && t > 4.4 ? (t - 4.4) / 0.4 : 0 }); tag(S, ui, "magnet", 172, 418, [196, 374], { k: (t > 6.3 && t < 8.7) || (t > 14 && t < 16.7) ? (t - (t > 10 ? 14 : 6.3)) / 0.4 : 0 }); tag(S, ui, "timer", 62, 418, [96, 372], { k: t > 9.4 && t < 14 ? (t - 9.4) / 0.4 : 0 });
  } else { sign(S, ui, { x: 26, y: 38, w: 218, h: 118, rows: [{ text: "NO MOTOR.", size: 32, colour: 0 }, { text: "ONE SPRING.", size: 25, colour: 13, shadow: 11 }] }); }
  S.show(...shake(time, HITS));
});
