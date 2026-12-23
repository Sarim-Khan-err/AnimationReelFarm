// Faces: big white eyes with lids, brows and a mouth that opens for every sound.
import { clamp, createRng, smoothstep } from '/core/runtime/motion.js';
import { box, curve, ellipse, mix, shade, shape } from './draw.js';

// How far open, how wide, how round, and what shows inside. Letters are the shapes of Rhubarb Lip Sync.
export const MOUTHS = {
  X: { open: 0, wide: 0.3, round: 0, teeth: 0, tongue: 0 }, // rest
  A: { open: 0, wide: 0.27, round: 0, teeth: 0, tongue: 0 }, // P B M
  B: { open: 0.13, wide: 0.36, round: 0.1, teeth: 1, tongue: 0 }, // S T K, and EE
  C: { open: 0.26, wide: 0.37, round: 0.35, teeth: 0.6, tongue: 0.5 }, // men, bat
  D: { open: 0.44, wide: 0.38, round: 0.5, teeth: 0.5, tongue: 0.8 }, // father
  E: { open: 0.25, wide: 0.28, round: 0.8, teeth: 0.3, tongue: 0.4 }, // off, bird
  F: { open: 0.16, wide: 0.15, round: 1, teeth: 0, tongue: 0 }, // you, show
  G: { open: 0.1, wide: 0.32, round: 0.1, teeth: 0.9, tongue: 0 }, // F V
  H: { open: 0.24, wide: 0.34, round: 0.3, teeth: 0.5, tongue: 1 }, // L, TH
  YAWN: { open: 0.64, wide: 0.4, round: 0.85, teeth: 0.25, tongue: 1 },
  GASP: { open: 0.34, wide: 0.2, round: 1, teeth: 0, tongue: 0.4 },
};

// lid: 0 open, 1 closed. low: the lower lid. brow: up (+) or down (-). tilt: angry (+) or worried (-). smile: -1 to 1
export const FEELINGS = {
  calm: { lid: 0.12, low: 0, brow: 0, tilt: 0, smile: 0.25, pupil: 1 },
  happy: { lid: 0, low: 0.22, brow: 0.35, tilt: -0.1, smile: 0.9, pupil: 1.1 },
  smug: { lid: 0.45, low: 0.12, brow: 0.1, tilt: 0.15, smile: 0.7, pupil: 1 },
  bored: { lid: 0.52, low: 0, brow: -0.1, tilt: 0, smile: -0.25, pupil: 0.95 },
  tired: { lid: 0.62, low: 0.1, brow: 0.05, tilt: -0.35, smile: -0.35, pupil: 0.9 },
  shocked: { lid: -0.12, low: -0.05, brow: 0.9, tilt: -0.2, smile: -0.2, pupil: 0.55 },
  worried: { lid: 0, low: 0.05, brow: 0.35, tilt: -0.7, smile: -0.6, pupil: 0.8 },
  angry: { lid: 0.3, low: 0.2, brow: -0.5, tilt: 0.8, smile: -0.7, pupil: 0.85 },
  doubt: { lid: 0.36, low: 0.25, brow: 0.2, tilt: 0.35, smile: -0.3, pupil: 0.9 },
  yawn: { lid: 1, low: 0.2, brow: 0.6, tilt: -0.5, smile: 0, pupil: 1 },
};

export function blend(a, b, k) {
  const out = {};
  for (const key of Object.keys(a)) out[key] = mix(a[key], b[key], k);
  return out;
}

// 0 open to 1 closed. People blink every 2 to 6 seconds, for about a fifth of a second. Sometimes twice.
export function blink(t, seed = 1) {
  const rng = createRng(seed * 977 + 5);
  for (let at = 0.6 + rng() * 1.6; at < t + 0.3; at += 2 + rng() * 3.6) {
    const twice = rng() < 0.18;
    for (const start of twice ? [at, at + 0.26] : [at]) {
      const d = t - start;
      if (d >= 0 && d < 0.2) return d < 0.067 ? d / 0.067 : d < 0.1 ? 1 : 1 - (d - 0.1) / 0.1;
    }
  }
  return 0;
}

// The mouth at one moment. cues come from timing.json. The mouth goes 0.04 s ahead of the sound, or it looks late.
export function mouthAt(cues, who, t, ahead = 0.04) {
  const at = t + ahead;
  let now = MOUTHS.X, before = MOUTHS.X, start = -9;
  for (const cue of cues) {
    if (cue.who !== who) continue;
    if (cue.start > at) break;
    before = now;
    if (cue.end + 0.05 > at) { now = MOUTHS[cue.shape] ?? MOUTHS.B; start = cue.start; }
    else { now = MOUTHS.X; start = cue.end + 0.05; }
  }
  return blend(before, now, smoothstep(0, 0.055, at - start));
}

// size is the width of the head. All other sizes follow from it.
export function drawMouth(c, x, y, size, mouth, feeling, ink, line) {
  const w = size * mouth.wide * 0.5 * (1 + 0.18 * Math.max(0, feeling.smile)), h = size * mouth.open;
  const lift = -feeling.smile * size * 0.055;
  c.save();
  c.translate(x, y);
  if (h < size * 0.035) {
    const p = new Path2D();
    p.moveTo(-w, lift); p.quadraticCurveTo(0, -lift * 1.7, w, lift);
    shape(c, p, null, ink, line);
    if (feeling.smile > 0.5) { // a small dent at each end of a smile
      const q = new Path2D();
      q.moveTo(w - line, lift - line * 1.2); q.lineTo(w + line, lift + line * 0.5);
      shape(c, q, null, ink, line * 0.9);
    }
    c.restore();
    return;
  }
  const r = mouth.round, top = -h * mix(0.22, 0.4, r), low = h * mix(0.78, 0.6, r), side = lift * (1 - r);
  const p = curve([[-w, side], [-w * 0.55, top + side * 0.3], [0, top], [w * 0.55, top + side * 0.3], [w, side], [w * mix(0.72, 0.8, r), low * 0.72], [0, low], [-w * mix(0.72, 0.8, r), low * 0.72]], true);
  c.save();
  c.fillStyle = '#5a1420'; c.fill(p); c.clip(p);
  if (mouth.tongue > 0.05) { c.fillStyle = '#e8697a'; c.fill(ellipse(size * 0.01, low + h * mix(0.35, 0.06, mouth.tongue), w * 0.72, h * 0.42)); }
  if (mouth.teeth > 0.05) { c.fillStyle = '#fffdf4'; c.fill(box(-w, top - size * 0.08, w * 2, size * 0.08 + Math.max(size * 0.045, h * 0.24) * mouth.teeth, size * 0.02)); }
  c.restore();
  shape(c, p, null, ink, line);
  c.restore();
}

// Two eyes that may touch. look is [-1..1, -1..1]
export function drawEyes(c, x, y, size, { feeling, lid, look, skin, ink, line, gap = 0.2, r = 0.155, turn = 0, brows = true, brow = ink, pupil = 0.3, second = 0.94 }) {
  const closed = clamp(Math.max(feeling.lid, lid), -0.2, 1);
  for (const side of [-1, 1]) {
    const far = side < 0 ? 1 - 0.12 * turn : 1, rr = size * r * (side < 0 ? far * second : 1);
    const ex = x + side * size * gap * 0.5 * (1 + 0.42), ey = y, ry = rr * 1.1;
    const eye = ellipse(ex, ey, rr, ry);
    c.save();
    c.fillStyle = '#ffffff'; c.fill(eye); c.clip(eye);
    const pr = rr * pupil * feeling.pupil;
    c.fillStyle = '#17100f';
    c.fill(ellipse(ex + look[0] * (rr - pr * 1.15) + side * -rr * 0.06, ey + look[1] * (ry - pr * 1.2), pr, pr * 1.12));
    c.fillStyle = shade(skin, -0.1);
    if (closed > 0) c.fillRect(ex - rr * 1.2, ey - ry * 1.3, rr * 2.4, ry * (0.3 + 2.02 * closed));
    if (feeling.low > 0) c.fillRect(ex - rr * 1.2, ey + ry * (1 - feeling.low * 0.9), rr * 2.4, ry);
    c.restore();
    if (closed > 0.02 && closed < 0.97) {
      const ly = ey - ry + ry * 2.02 * closed, half = rr * Math.sqrt(Math.max(0, 1 - ((ly - ey) / ry) ** 2));
      const q = new Path2D(); q.moveTo(ex - half, ly); q.lineTo(ex + half, ly);
      shape(c, q, null, ink, line);
    } else if (closed >= 0.97) {
      const q = new Path2D(); q.moveTo(ex - rr * 0.85, ey + ry * 0.12); q.quadraticCurveTo(ex, ey + ry * 0.55, ex + rr * 0.85, ey + ry * 0.12);
      shape(c, q, null, ink, line);
    }
    shape(c, eye, null, ink, line);
    if (brows) {
      const by = ey - ry * (1.42 + feeling.brow * 0.42), tilt = feeling.tilt * side * -0.34 + (side > 0 ? 0.06 : -0.06);
      c.save(); c.translate(ex, by); c.rotate(tilt);
      const q = new Path2D(); q.moveTo(-rr * 0.68, rr * 0.1); q.quadraticCurveTo(0, -rr * 0.2, rr * 0.68, rr * 0.1);
      shape(c, q, null, brow, line * 1.7);
      c.restore();
    }
  }
}
