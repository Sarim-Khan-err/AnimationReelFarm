// A cartoon character with joints: hips, spine, neck, head, two arms and two legs with elbows and knees.
// It walks, talks, blinks, looks around and reacts. actor.draw(c, t, voice) depends only on t.
//
//   const omar = actor({ kind: 'person', skin: '#c98d63', ... }, [
//     { t: 0, x: -200 },
//     { t: 0.2, walk: 380, for: 1.6 },
//     { t: 2, pose: 'shrug', feel: 'doubt', look: [1, -0.2] },
//   ]);
import { Easing, clamp, noise2D, smoothstep } from '/core/runtime/motion.js';
import { TAU, box, curve, ellipse, joint, limb, mix, shade, shape } from './draw.js';
import { FEELINGS, MOUTHS, blend, blink, drawEyes, drawMouth, mouthAt } from './face.js';

export const DRAWINGS = 15; // new drawings of a character in one second: "on twos" in a video with 30 frames

// Hands, from the shoulder. near and far: [forward, down], elbow: the side it sticks out to, grip: the drawing of the hand
export const POSES = {
  stand: { near: [22, 226], far: [-14, 222], lean: 0, head: 0, crouch: 0, grip: 'rest', farGrip: 'rest' },
  wave: { near: [150, -120], far: [-14, 222], lean: -0.03, head: -0.05, crouch: 0, grip: 'open', farGrip: 'rest', wag: 1 },
  point: { near: [232, -30], far: [-34, 200], lean: 0.05, head: 0.02, crouch: 0, grip: 'point', farGrip: 'rest' },
  up: { near: [96, -196], far: [-34, 200], lean: 0, head: -0.06, crouch: 0, grip: 'point', farGrip: 'rest' },
  shrug: { near: [152, 48], far: [-152, 48], lean: -0.04, head: 0.12, crouch: 0, grip: 'open', farGrip: 'open', lift: 26 },
  hips: { near: [34, 150], far: [-52, 150], lean: -0.05, head: -0.03, crouch: 0, grip: 'fist', farGrip: 'fist', out: 1 },
  think: { near: [92, -44], far: [70, 118], lean: 0.02, head: 0.07, crouch: 0, grip: 'fist', farGrip: 'fist' },
  cover: { near: [108, -58], far: [-14, 222], lean: -0.1, head: -0.16, crouch: 0, grip: 'open', farGrip: 'rest' },
  stretch: { near: [96, -218], far: [-108, -204], lean: -0.09, head: -0.2, crouch: 0, grip: 'fist', farGrip: 'fist' },
  cheer: { near: [130, -190], far: [-130, -190], lean: -0.04, head: -0.1, crouch: 0, grip: 'open', farGrip: 'open' },
  recoil: { near: [118, -50], far: [60, -70], lean: -0.2, head: -0.1, crouch: 22, grip: 'open', farGrip: 'open' },
  slump: { near: [44, 226], far: [6, 226], lean: 0.17, head: 0.24, crouch: 26, grip: 'rest', farGrip: 'rest' },
  hold: { near: [118, 78], far: [90, 104], lean: 0, head: 0.03, crouch: 0, grip: 'fist', farGrip: 'fist' },
  explain: { near: [140, 64], far: [-14, 210], lean: 0.02, head: 0, crouch: 0, grip: 'open', farGrip: 'rest', beat: 1 },
};
const NUMBERS = ['lean', 'head', 'crouch', 'lift', 'wag', 'beat', 'out'];
const full = (pose) => ({ lift: 0, wag: 0, beat: 0, out: 0, ...pose });
const mixPose = (a, b, k) => {
  const out = { near: [0, 1].map((i) => mix(a.near[i], b.near[i], k)), far: [0, 1].map((i) => mix(a.far[i], b.far[i], k)), grip: k > 0.4 ? b.grip : a.grip, farGrip: k > 0.4 ? b.farGrip : a.farGrip };
  for (const n of NUMBERS) out[n] = mix(a[n], b[n], k);
  return out;
};

// Turns the list of cues into the state at time t
function direct(cues, t, step) {
  const s = { x: 0, dir: 1, went: 0, walking: 0, pose: full(POSES.stand), feel: FEELINGS.calm, look: [0.35, 0], mouth: null, jump: 0, squash: 0, turn: 0.65, hold: null, hidden: false };
  for (const cue of cues) {
    if (cue.t > t) break;
    const d = t - cue.t;
    if (cue.x !== undefined) s.x = cue.x;
    if (cue.dir) s.dir = cue.dir;
    if (cue.turn !== undefined) s.turn = mix(s.turn, cue.turn, smoothstep(0, 0.2, d));
    if (cue.hold !== undefined) s.hold = cue.hold;
    if (cue.hidden !== undefined) s.hidden = cue.hidden;
    if (cue.walk !== undefined) {
      const long = cue.for ?? Math.abs(cue.walk - s.x) / 330, k = clamp(d / long, 0, 1), ramp = 0.12;
      // Starts and stops within an eighth of the way, with an even pace between
      const e = k < ramp ? (k * k) / (2 * ramp) : k > 1 - ramp ? 1 - ramp - ((1 - k) ** 2) / (2 * ramp) : k - ramp / 2;
      const from = s.x, part = e / (1 - ramp);
      if (cue.walk !== from) s.dir = cue.back ? -Math.sign(cue.walk - from) : Math.sign(cue.walk - from);
      s.x = mix(from, cue.walk, part);
      s.went += Math.abs(cue.walk - from) * part;
      s.walking = k < 1 ? Math.min(1, k * 8, (1 - k) * 8) : 0;
    }
    // Poses overshoot a little and then settle: that is what makes them lively
    if (cue.pose) s.pose = mixPose(s.pose, full(typeof cue.pose === 'string' ? POSES[cue.pose] : { ...POSES.stand, ...cue.pose }), Easing.easeOutBack(clamp(d / (cue.over ?? 0.3), 0, 1), 1.9));
    if (cue.feel) s.feel = blend(s.feel, FEELINGS[cue.feel] ?? cue.feel, smoothstep(0, cue.over ?? 0.14, d));
    if (cue.look) s.look = [0, 1].map((i) => mix(s.look[i], cue.look[i], smoothstep(0, 0.1, d)));
    if (cue.mouth !== undefined) {
      const [name, long] = [].concat(cue.mouth);
      if (name && long && d < long) s.mouth = blend(MOUTHS.X, MOUTHS[name], Math.min(smoothstep(0, 0.45, d), smoothstep(0, 0.3, long - d)));
      else s.mouth = name && !long ? MOUTHS[name] : null;
    }
    if (cue.jump && d < 0.62) { // down, up, down, land
      s.jump = d < 0.14 ? 0 : d < 0.5 ? Math.sin(((d - 0.14) / 0.36) * Math.PI) * cue.jump : 0;
      s.squash = d < 0.14 ? Math.sin((d / 0.14) * Math.PI * 0.5) * 0.12 : d < 0.5 ? -0.05 : (1 - (d - 0.5) / 0.12) * 0.14;
    }
    if (cue.squash && d < 0.35) s.squash += Math.sin((d / 0.35) * Math.PI) * cue.squash;
  }
  return s;
}

// One foot of a walk. phase 0 to 1: the first 58% stands on the ground and slides back exactly as fast as the body goes
// forward, so it does not skate. The rest swings forward.
const DOWN = 0.58;
function foot(phase, stride) {
  const p = ((phase % 1) + 1) % 1, reach = stride * DOWN * 0.5;
  if (p < DOWN) {
    const k = p / DOWN;
    return { x: mix(reach, -reach, k), y: k > 0.78 ? -26 * ((k - 0.78) / 0.22) ** 1.5 : 0, tip: k < 0.16 ? -0.34 * (1 - k / 0.16) : k > 0.72 ? 0.75 * ((k - 0.72) / 0.28) : 0 };
  }
  const k = (p - DOWN) / (1 - DOWN), e = k * k * (3 - 2 * k);
  return { x: mix(-reach, reach, e), y: -26 * (1 - k) - 46 * Math.sin(k * Math.PI), tip: mix(0.75, -0.34, e) };
}

function hand(c, at, angle, grip, skin, ink, line, r = 25) {
  c.save();
  c.translate(...at); c.rotate(angle);
  const finger = (a, long, w = r * 0.62) => limb(c, [[0, 0], [Math.cos(a) * long * 0.5, Math.sin(a) * long * 0.5], [Math.cos(a) * long, Math.sin(a) * long]], w, skin, ink, line);
  const all = (list) => { for (const [a, long, w] of list) finger(a, long, w); shape(c, ellipse(r * 0.24, 0, r * 0.86, r * 0.8), skin); for (const [a, long, w = r * 0.62] of list) limb(c, [[0, 0], [Math.cos(a) * long * 0.4, Math.sin(a) * long * 0.4], [Math.cos(a) * long * 0.8, Math.sin(a) * long * 0.8]], w, skin); };
  shape(c, ellipse(r * 0.24, 0, r, r * 0.92), skin, ink, line);
  if (grip === 'open') all([[-1.15, r * 1.75], [-0.42, r * 2], [0.12, r * 2.05], [0.64, r * 1.8]]);
  else if (grip === 'point') all([[-1.25, r * 1.3], [0, r * 2.3]]);
  else if (grip === 'rest') all([[-0.7, r * 1.35]]);
  c.restore();
}

// ---- heads. (0, 0) is the middle of the head. w and h are its size. turn 0 looks at us, 1 looks to the side.
const HEADS = {
  person(c, o, f) {
    const { w, h } = o.size, { ink, line } = f, x = f.turn * w * 0.1;
    hairBack(c, o, f);
    shape(c, ellipse(-w * 0.47 - x * 0.2, h * 0.07, w * 0.1, h * 0.12), o.skin, ink, line);
    const skull = curve([[-w * 0.47, -h * 0.08], [-w * 0.33, -h * 0.42], [0, -h * 0.51], [w * 0.35, -h * 0.41], [w * 0.48, -h * 0.05], [w * 0.4, h * 0.3], [w * 0.08, h * (0.48 + f.jaw * 0.12 + Math.max(0, f.jaw - 0.45) * 1.25)], [-w * 0.3, h * (0.36 + Math.max(0, f.jaw - 0.45) * 0.7)]], true);
    shape(c, skull, o.skin, ink, line);
    c.save(); c.clip(skull); c.fillStyle = shade(o.skin, -0.13); c.globalAlpha = 0.55; c.fill(curve([[-w * 0.6, -h * 0.5], [-w * 0.42, 0], [-w * 0.22, h * 0.34], [w * 0.1, h * 0.52], [-w * 0.6, h * 0.6]], true)); c.restore();
    if (o.cheeks) { c.save(); c.globalAlpha = 0.45; c.fillStyle = o.cheeks; c.fill(ellipse(x - w * 0.24, h * 0.17, w * 0.085, h * 0.05)); c.fill(ellipse(x + w * 0.31, h * 0.17, w * 0.075, h * 0.05)); c.restore(); }
    f.mouth(x * 1.25 + w * 0.045, h * (0.255 + Math.max(0, f.jaw - 0.45) * 0.42));
    f.eyes(x * 1.1 + w * 0.03, -h * 0.05);
    const nx = x * 1.55 + w * 0.045, nose = new Path2D();
    nose.moveTo(nx - w * 0.02, h * 0.0); nose.quadraticCurveTo(nx + w * 0.115, h * 0.075, nx + w * 0.055, h * 0.125); nose.quadraticCurveTo(nx, h * 0.15, nx - w * 0.03, h * 0.12);
    shape(c, nose, o.skin, ink, line * 0.95);
    hairFront(c, o, f);
  },
  ball(c, o, f) { // a plain white ball, for drawings with thin limbs
    const { w, h } = o.size;
    shape(c, ellipse(0, 0, w * 0.5, h * 0.5), o.skin, f.ink, f.line);
    f.eyes(f.turn * w * 0.12, -h * 0.07); f.mouth(f.turn * w * 0.15, h * 0.22);
    if (o.glasses) for (const s of [-1, 1]) shape(c, ellipse(f.turn * w * 0.12 + s * w * 0.17, -h * 0.07, w * 0.16, w * 0.16), null, f.ink, f.line);
  },
  dog(c, o, f) {
    const { w, h } = o.size, { ink, line } = f, x = f.turn * w * 0.12;
    const ear = (s, back) => { c.save(); c.translate(s * w * 0.37, -h * 0.3); c.rotate(s * (0.24 + f.lag * 0.9) + f.lag * 0.7); shape(c, curve([[-w * 0.1, -h * 0.05], [w * 0.1, -h * 0.05], [w * 0.15, h * 0.26], [0, h * 0.42], [-w * 0.14, h * 0.25]], true), back ? shade(o.ears, -0.12) : o.ears, ink, line); c.restore(); };
    ear(1, true);
    const skull = curve([[-w * 0.4, -h * 0.1], [-w * 0.27, -h * 0.42], [w * 0.05, -h * 0.47], [w * 0.36, -h * 0.34], [w * 0.43, -h * 0.02], [w * 0.36, h * 0.27], [0, h * 0.38], [-w * 0.33, h * 0.24]], true);
    shape(c, skull, o.skin, ink, line);
    if (o.patch) { c.save(); c.clip(skull); c.fillStyle = o.patch; c.fill(ellipse(x + w * 0.24, -h * 0.17, w * 0.23, h * 0.27, 0.2)); c.restore(); shape(c, skull, null, ink, line); }
    f.eyes(x + w * 0.02, -h * 0.13);
    const drop = f.jaw * h * 0.3, sx = x * 1.9 + w * 0.06;
    if (f.jaw > 0.12) f.mouth(sx, h * 0.25);
    const snout = curve([[sx - w * 0.24, h * 0.13], [sx - w * 0.1, h * 0.0], [sx + w * 0.12, h * 0.0], [sx + w * 0.26, h * 0.12], [sx + w * 0.17, h * 0.235 - drop * 0.12], [sx, h * (f.jaw > 0.12 ? 0.2 : 0.255) - drop * 0.1], [sx - w * 0.16, h * 0.235 - drop * 0.12]], true);
    shape(c, snout, o.muzzle, ink, line);
    if (f.jaw <= 0.12) { // a closed mouth: a line down from the nose and two bows
      const bow = new Path2D(), y = h * 0.165, up = -h * 0.035 * f.smile;
      bow.moveTo(sx, h * 0.08); bow.lineTo(sx, y); bow.moveTo(sx - w * 0.14, y + up); bow.quadraticCurveTo(sx - w * 0.05, y + h * 0.05, sx, y); bow.quadraticCurveTo(sx + w * 0.05, y + h * 0.05, sx + w * 0.15, y + up);
      shape(c, bow, null, ink, line * 0.7);
    }
    shape(c, curve([[sx - w * 0.09, h * 0.0], [sx, -h * 0.045], [sx + w * 0.1, h * 0.0], [sx, h * 0.085]], true), '#2a1b1b', ink, line * 0.5);
    c.fillStyle = '#ffffffaa'; c.fill(ellipse(sx - w * 0.02, h * 0.0, w * 0.025, h * 0.014));
    ear(-1, false);
  },
  cat(c, o, f) {
    const { w, h } = o.size, { ink, line } = f, x = f.turn * w * 0.11;
    for (const s of [-1, 1]) { c.save(); c.translate(s * w * 0.3 + x * 0.3, -h * 0.34); c.rotate(s * 0.16 + f.lag * 0.35); const p = curve([[-w * 0.15, h * 0.1], [s * w * 0.05, -h * 0.29], [w * 0.15, h * 0.1]], true); shape(c, p, o.skin, ink, line); shape(c, curve([[-w * 0.07, h * 0.05], [s * w * 0.04, -h * 0.16], [w * 0.07, h * 0.05]], true), o.muzzle); c.restore(); }
    const skull = curve([[-w * 0.5, h * 0.02], [-w * 0.34, -h * 0.36], [0, -h * 0.43], [w * 0.36, -h * 0.35], [w * 0.5, h * 0.02], [w * 0.33, h * 0.33], [0, h * 0.4 + f.jaw * h * 0.08], [-w * 0.33, h * 0.33]], true);
    shape(c, skull, o.skin, ink, line);
    c.save(); c.clip(skull); if (o.stripes) for (const k of [-1, 0, 1]) limb(c, [[x * 0.6 + k * w * 0.1, -h * 0.5], [x * 0.6 + k * w * 0.09, -h * 0.38], [x * 0.6 + k * w * 0.075, -h * 0.29]], w * 0.05, o.stripes); c.restore(); shape(c, skull, null, ink, line);
    f.mouth(x * 1.4, h * 0.24);
    f.eyes(x, -h * 0.06);
    for (const s of [-1, 1]) for (const k of [-1, 1]) shape(c, curve([[x * 1.3 + s * w * 0.25, h * (0.15 + k * 0.025)], [x + s * w * 0.42, h * (0.13 + k * 0.05)], [x + s * w * 0.58, h * (0.14 + k * 0.085)]]), null, ink, line * 0.55);
    shape(c, curve([[x * 1.4 - w * 0.05, h * 0.1], [x * 1.4 + w * 0.05, h * 0.1], [x * 1.4, h * 0.155]], true), '#d9717c', ink, line * 0.7);
  },
};

function hairBack(c, o, { ink, line, lag }) {
  const { w, h } = o.size, s = o.hair?.style;
  if (s === 'long' || s === 'scarf') shape(c, curve([[-w * 0.5, -h * 0.25], [0, -h * 0.58], [w * 0.5, -h * 0.25], [w * 0.52 - lag * 40, h * 0.35], [w * 0.36 - lag * 70, h * 0.62], [-w * 0.4 - lag * 70, h * 0.66], [-w * 0.6 - lag * 40, h * 0.3]], true), shade(o.hair.colour, s === 'scarf' ? -0.12 : -0.05), ink, line);
  if (s === 'bun') { c.save(); c.translate(-w * 0.24, -h * 0.5); c.rotate(lag); shape(c, ellipse(0, 0, w * 0.2, w * 0.19), o.hair.colour, ink, line); c.restore(); }
}
function hairFront(c, o, { ink, line, turn }) {
  const { w, h } = o.size, s = o.hair?.style, col = o.hair?.colour;
  if (!s || s === 'bald') return;
  const x = turn * w * 0.05;
  const cut = {
    short: [[-w * 0.5, h * 0.06], [-w * 0.53, -h * 0.24], [-w * 0.32, -h * 0.55], [w * 0.05, -h * 0.63], [w * 0.4, -h * 0.5], [w * 0.5, -h * 0.2], [w * 0.36 + x, -h * 0.27], [w * 0.05 + x, -h * 0.31], [-w * 0.24 + x, -h * 0.25], [-w * 0.37, -h * 0.05], [-w * 0.41, h * 0.07]],
    bun: [[-w * 0.5, h * 0.1], [-w * 0.53, -h * 0.22], [-w * 0.32, -h * 0.51], [w * 0.05, -h * 0.57], [w * 0.42, -h * 0.42], [w * 0.52, -h * 0.04], [w * 0.41 + x, -h * 0.1], [w * 0.24 + x, -h * 0.3], [w * 0.08 + x, -h * 0.42], [-w * 0.1 + x, -h * 0.26], [-w * 0.33, -h * 0.08], [-w * 0.41, h * 0.12]],
    long: [[-w * 0.52, h * 0.2], [-w * 0.53, -h * 0.24], [-w * 0.32, -h * 0.53], [w * 0.05, -h * 0.59], [w * 0.42, -h * 0.44], [w * 0.52, h * 0.0], [w * 0.42 + x, -h * 0.16], [w * 0.12 + x, -h * 0.35], [-w * 0.2, -h * 0.2], [-w * 0.4, h * 0.14]],
    scarf: [[-w * 0.5, h * 0.4], [-w * 0.55, -h * 0.2], [-w * 0.3, -h * 0.56], [w * 0.08, -h * 0.62], [w * 0.46, -h * 0.44], [w * 0.56, h * 0.05], [w * 0.36, h * 0.52], [w * 0.45, h * 0.1], [w * 0.34, -h * 0.26], [0, -h * 0.38], [-w * 0.32, -h * 0.22], [-w * 0.4, h * 0.14]],
  }[s];
  if (s === 'curly') { // a cloud of curls with one outline
    const curls = [[-0.44, -0.02, 0.13], [-0.45, -0.22, 0.15], [-0.33, -0.42, 0.17], [-0.12, -0.53, 0.18], [0.12, -0.55, 0.18], [0.33, -0.44, 0.16], [0.45, -0.25, 0.12]];
    for (const [cx, cy, r] of curls) shape(c, ellipse(cx * w, cy * h, r * w, r * w), null, ink, line * 2);
    for (const [cx, cy, r] of curls) shape(c, ellipse(cx * w, cy * h, r * w, r * w), col);
    for (const [cx, cy, r] of curls.slice(1, 6)) { const p = new Path2D(); p.arc(cx * w, cy * h, r * w * 0.55, 3.5, 5.2); shape(c, p, null, shade(col, 0.16), line * 0.8); }
    return;
  }
  const p = curve(cut, true);
  shape(c, p, col, ink, line);
  c.save(); c.clip(p); const g = new Path2D(); g.moveTo(-w * 0.28, -h * 0.4); g.quadraticCurveTo(0, -h * 0.52, w * 0.24, -h * 0.44); shape(c, g, null, shade(col, 0.14), line * 1.3); c.restore();
}

// ---- mascots: the body is the head, with thin arms and legs
export const MASCOTS = {
  heart: [[0, -96], [70, -150], [140, -96], [118, 10], [0, 128], [-118, 10], [-140, -96], [-70, -150]],
  drop: [[0, -170], [58, -62], [112, 34], [72, 118], [0, 138], [-72, 118], [-112, 34], [-58, -62]],
  brain: [[-20, -128], [52, -136], [104, -92], [140, -36], [128, 40], [76, 82], [0, 92], [-80, 84], [-134, 34], [-138, -42], [-92, -106]],
  cell: [[0, -128], [92, -92], [130, 0], [94, 92], [0, 128], [-94, 94], [-130, 2], [-92, -90]],
  bean: [[-10, -146], [78, -118], [106, -24], [74, 86], [0, 134], [-86, 104], [-112, 6], [-80, -108]],
};

export function actor(look, cues = []) {
  const o = { kind: 'person', ink: '#3a2015', line: 9, scale: 1, seed: 1, legs: '#33475c', shoes: '#f4efe6', limbs: look.kind === 'mascot' ? 'thin' : 'full', drawings: DRAWINGS, ...look };
  o.size = { w: 262, h: 270, ...(look.size ?? {}) };
  // Without an outline (line: 0) the eyes and the mouth still need one
  o.face = look.face ?? (o.line ? o.ink : '#2a1c1c'); o.fine = o.line ? o.line * 0.8 : 6;
  cues.sort((a, b) => a.t - b.t);

  function at(t) {
    const s = direct(cues, t), before = direct(cues, t - 0.1);
    s.speed = (s.x - before.x) / 0.1;
    s.lag = clamp((-s.speed * s.dir) / 1500, -0.35, 0.35) - (s.jump - before.jump) / 420;
    return s;
  }

  function drawHead(c, s, t, voice) {
    const speaking = s.mouth ? s.mouth : mouthAt(voice?.mouths ?? [], o.name ?? null, t);
    const lid = s.feel.lid >= 0.95 ? 0 : blink(t, o.seed);
    const f = {
      ink: o.ink, line: o.line, turn: s.turn, lag: s.lag, jaw: clamp(speaking.open, 0, 1), smile: s.feel.smile,
      eyes: (x, y) => drawEyes(c, x, y, o.size.w, { feeling: s.feel, lid, look: s.look, skin: o.skin, ink: o.face, line: o.fine, turn: s.turn, brow: o.brow ?? o.hair?.colour ?? o.face, ...o.eyes }),
      mouth: (x, y) => drawMouth(c, x, y, o.size.w, speaking, s.feel, o.face, o.fine),
    };
    HEADS[o.head ?? { person: 'person', dog: 'dog', cat: 'cat', stick: 'ball' }[o.kind] ?? 'person'](c, o, f);
  }

  // Two legs
  function drawPerson(c, s, t, voice) {
    const { ink, line } = o, thin = o.limbs === 'thin', pose = s.pose, stride = 250, turn = s.went / stride;
    const w = s.walking, legs = [101, 101], hipY = -232;
    const step = [foot(turn, stride), foot(turn + 0.5, stride)];
    const dip = w * (Math.cos(turn * TAU * 2 - 0.9) * 9 + 5); // lowest just after a foot lands, highest as the legs pass
    const breath = Math.sin(t * 2.1 + o.seed) * 0.5 + 0.5;
    const hips = [0, hipY + dip + pose.crouch * (1 - w)], lean = pose.lean + w * 0.07;
    const drawLeg = (i) => {
      const side = i ? -1 : 1, still = [side * 40, -34], go = step[i];
      const ankle = [mix(still[0], go.x, w), mix(still[1], -34 + go.y, w)], tip = go.tip * w;
      const from = [hips[0] + side * 30 * (1 - w * 0.5), hips[1]];
      const leg = joint(from, ankle, legs[0], legs[1], -1), col = i ? shade(o.legs, -0.16) : o.legs;
      limb(c, [from, leg.mid, leg.end], thin ? 11 : 54, thin ? ink : col, ink, thin ? 0 : line);
      c.save(); c.translate(...leg.end); c.rotate(tip);
      if (thin) limb(c, [[0, 0], [2, 28], [34, 28]], 11, ink);
      else {
        const shoe = i ? shade(o.shoes, -0.16) : o.shoes, sole = new Path2D();
        shape(c, curve([[-33, 29], [-35, -4], [-12, -12], [16, -8], [46, 6], [64, 20], [62, 32], [0, 34]], true), shoe, ink, line);
        sole.moveTo(-30, 21); sole.quadraticCurveTo(14, 23, 60, 21); shape(c, sole, null, ink, line * 0.6);
      }
      c.restore();
    };
    // Mascots have no separate body
    if (o.kind === 'mascot') return drawMascot(c, s, t, voice, { hips, drawLeg, lean, breath, turn, w });
    if (o.tail) { c.save(); c.translate(hips[0] - 62, hips[1] - 24); c.rotate(-0.5 + Math.sin(t * 3) * 0.12 - s.lag); limb(c, [[0, 0], [-90, -10], [-104, -110]], 26, o.skin, ink, line); c.restore(); }
    const drawArm = (near, elbow = near) => {
      const swing = Math.sin(turn * TAU) * (near ? -1 : 1) * w;
      const from = [near ? 66 : -66, -182 - breath * 3 - pose.lift], want = near ? pose.near : pose.far;
      const beat = near && voice ? emphasis(voice, o.name, t) * pose.beat : 0;
      const wag = near ? Math.sin(t * 13) * 26 * pose.wag : 0;
      const to = [from[0] + mix(want[0], 16 + swing * 104, w) + wag, from[1] + mix(want[1], 208 - Math.abs(swing) * 24, w) - beat * 52 + noise2D(t * 0.8, near ? 1 : 9, o.seed) * 5];
      const arm = joint(from, to, 118, 114, near ? 1 : want[0] > 20 ? 1 : -1);
      const col = near ? o.top : shade(o.top, -0.14), skin = near ? o.skin : shade(o.skin, -0.1);
      if (thin) { limb(c, [from, arm.mid, arm.end], 11, ink); shape(c, ellipse(...arm.end, 13, 13), o.skin, ink, line * 0.8); return; }
      hand(c, arm.end, arm.angle, w > 0.5 ? 'fist' : near ? pose.grip : pose.farGrip, skin, ink, line, 27);
      if (near && s.hold) { c.save(); c.translate(...arm.end); s.hold(c, t); c.restore(); }
      if (o.sleeve === 'short') { limb(c, [from, arm.mid, arm.end], 40, skin, ink, line); const k = 0.62, half = [mix(from[0], arm.mid[0], k), mix(from[1], arm.mid[1], k)]; limb(c, [from, [mix(from[0], half[0], 0.5), mix(from[1], half[1], 0.5)], half], 62, col, ink, line); }
      else limb(c, [from, arm.mid, arm.end], 52, col, ink, line);
    };
    c.save();
    drawLeg(1);
    c.save(); c.translate(...hips); c.rotate(lean); drawArm(false); c.restore();
    drawLeg(0);
    c.translate(...hips); c.rotate(lean);
    const b = breath * 3 + pose.lift * 0.4, wide = thin ? 74 : 92;
    const body = curve([[-wide * 0.92, 22], [-wide, -60], [-wide * 0.98, -150 - b], [-wide * 0.5, -214 - b], [wide * 0.5, -214 - b], [wide * 0.98, -150 - b], [wide * 1.04, -60], [wide * 0.94, 22], [0, 36]], true);
    shape(c, body, o.top, ink, line);
    c.save(); c.clip(body); c.fillStyle = shade(o.top, -0.16); c.globalAlpha = 0.6; c.fillRect(-wide * 1.2, -240, wide * 0.62, 300); c.globalAlpha = 1; dress(c, o, { wide, b, ink, line }); c.restore();
    shape(c, body, null, ink, line);
    c.save();
    c.translate(6, -206 - b); c.rotate(pose.head - lean * 0.6 + Math.sin(turn * TAU * 2) * 0.018 * w + noise2D(t * 0.55, 3, o.seed) * 0.02);
    if (!thin) limb(c, [[0, 6], [0, -10], [0, -30]], 66, shade(o.skin, -0.16), ink, line);
    c.translate(4, -o.size.h * 0.48 - 14);
    drawHead(c, s, t, voice);
    c.restore();
    drawArm(true);
    c.restore();
  }

  function drawMascot(c, s, t, voice, { hips, drawLeg, lean, breath, turn, w }) {
    const { ink, line } = o, pose = s.pose, points = MASCOTS[o.shape ?? 'cell'];
    drawLeg(1); drawLeg(0);
    c.save(); c.translate(hips[0], hips[1] - 96); c.rotate(lean + pose.head * 0.5); c.scale(1.18 - breath * 0.012, 1.18 + breath * 0.016);
    const arm = (near) => {
      const side = near ? 1 : -1, from = [side * 100, 14], want = near ? pose.near : pose.far, swing = Math.sin(turn * TAU) * (near ? -1 : 1) * w;
      const a = joint(from, [from[0] + mix(want[0] * 0.62, swing * 70 + side * 20, w), from[1] + mix(want[1] * 0.5, 84, w) + (near ? Math.sin(t * 13) * 14 * pose.wag : 0)], 62, 66, side * (want[1] < 0 ? -1 : 1));
      limb(c, [from, a.mid, a.end], 11, ink); hand(c, a.end, a.angle, near ? pose.grip : pose.farGrip, o.gloves ?? '#ffffff', ink, line * 0.75, 19);
    };
    arm(false); arm(true);
    const body = curve(points, true);
    shape(c, body, o.skin, ink, line);
    c.save(); c.clip(body); c.fillStyle = shade(o.skin, -0.16); c.globalAlpha = 0.6; c.translate(-26, 24); c.lineWidth = 60; c.strokeStyle = shade(o.skin, -0.16);
    c.beginPath(); c.moveTo(-150, -60); c.quadraticCurveTo(-120, 130, 60, 150); c.stroke(); c.restore();
    c.save(); c.globalAlpha = 0.55; limb(c, [[42, -88], [66, -84], [82, -62]], 13, '#ffffff'); c.restore();
    if (o.shape === 'brain') for (const d of ['M-20 -124 Q-6 -84 -34 -62 Q-70 -44 -44 -20', 'M52 -132 Q40 -96 72 -82 Q104 -70 96 -40', 'M-134 -30 Q-104 -40 -92 -66', 'M-60 82 Q-64 56 -92 52', 'M126 36 Q98 40 92 60']) shape(c, new Path2D(d), null, shade(o.skin, -0.3), line * 0.75);
    const size = o.size.w; o.size.w = 236;
    const speaking = s.mouth ?? mouthAt(voice?.mouths ?? [], o.name ?? null, t), lid = s.feel.lid >= 0.95 ? 0 : blink(t, o.seed);
    drawEyes(c, s.turn * 22, -26, 236, { feeling: s.feel, lid, look: s.look, skin: o.skin, ink, line: line * 0.75, turn: s.turn, ...o.eyes });
    drawMouth(c, s.turn * 26, 40, 220, speaking, s.feel, ink, line * 0.75);
    o.size.w = size;
    c.restore();
  }

  // Four legs: dogs, cats and other animals. The legs move in pairs across the body, as in a trot.
  function drawAnimal(c, s, t, voice) {
    const { ink, line } = o, w = s.walking, stride = 190, turn = s.went / stride, breath = Math.sin(t * 2.6 + o.seed);
    const sit = clamp(s.pose.crouch / 60, 0, 1) * (1 - w), bob = w * Math.cos(turn * TAU * 2) * 6;
    const hip = [mix(-104, -84, sit), mix(-128, -86, sit) + bob], chest = [mix(92, 60, sit), mix(-136, -176, sit) - bob * 0.5];
    const leg = (front, near) => {
      const from = front ? [chest[0] - 6 + (near ? 10 : -14), chest[1] + 26] : [hip[0] + (near ? 8 : -12), hip[1] + 14];
      const go = foot(turn + (front === near ? 0 : 0.5), stride), base = front ? from[0] + mix(4, 14, sit) : from[0] + mix(-6, 62, sit);
      const to = [mix(base, from[0] + go.x * 0.72, w), mix(-10, -10 + go.y * 0.7, w)], long = front ? mix(56, 74, sit) : 60;
      const j = joint(from, to, long, long, front ? 1 : -1), col = near ? o.skin : shade(o.skin, -0.16);
      shape(c, curve([[j.end[0] - 17, 6], [j.end[0] - 14, j.end[1] - 8], [j.end[0] + 14, j.end[1] - 8], [j.end[0] + 30, j.end[1] + 6], [j.end[0] + 26, j.end[1] + 16], [j.end[0] - 12, j.end[1] + 16]].map(([x, y]) => [x, Math.min(y, j.end[1] + 16)]), true), near ? o.muzzle : shade(o.muzzle, -0.14), ink, line);
      limb(c, [from, j.mid, j.end], front ? 36 : 44, col, ink, line);
    };
    c.save(); c.translate(hip[0] - 34, hip[1] - 22); c.rotate(Math.sin(t * (s.feel.smile > 0.5 ? 16 : 5)) * (s.feel.smile > 0.5 ? 0.42 : 0.14) - s.lag); limb(c, [[0, 0], [-46, -22], [-54, -86]], 24, o.skin, ink, line); c.restore();
    leg(true, false); leg(false, false);
    const mid = [(hip[0] + chest[0]) / 2, (hip[1] + chest[1]) / 2], a = Math.atan2(chest[1] - hip[1], chest[0] - hip[0]), half = Math.hypot(chest[0] - hip[0], chest[1] - hip[1]) / 2 + 58;
    leg(false, true);
    c.save(); c.translate(...mid); c.rotate(a);
    const body = curve([[-half, -4], [-half * 0.72, -56], [0, -54 - breath * 2], [half * 0.72, -62], [half, -6], [half * 0.66, 58], [0, 50 + breath * 2], [-half * 0.7, 56]], true);
    shape(c, body, o.skin, ink, line);
    c.save(); c.clip(body); if (o.patch) { c.fillStyle = o.patch; c.fill(ellipse(-half * 0.3, -40, 66, 44, 0.2)); } c.fillStyle = shade(o.skin, -0.18); c.globalAlpha = 0.5; c.fillRect(-half, 26, half * 2, 60); c.restore(); shape(c, body, null, ink, line); c.restore();
    leg(true, true);
    c.save(); c.translate(chest[0] + 34, chest[1] - 24); c.rotate(s.pose.head + Math.sin(turn * TAU * 2 + 0.6) * 0.04 * w);
    limb(c, [[-10, 16], [0, 0], [6, -24]], 72, o.skin, ink, line);
    if (o.collar) limb(c, [[-34, -6], [2, 12], [36, -8]], 16, o.collar, ink, line);
    c.translate(24, -78); drawHead(c, s, t, voice); c.restore();
  }

  return {
    look: o, cues, at,
    // c: a 2D canvas. t: seconds. voice: timing.json. y: where the ground is
    draw(c, t, voice, y = 0) {
      const time = Math.floor(t * o.drawings + 1e-6) / o.drawings, s = at(time);
      if (s.hidden) return s;
      const quad = o.kind === 'dog' || o.kind === 'cat4';
      c.save();
      c.translate(s.x, y);
      if (o.shadow !== false) { c.save(); c.globalAlpha = 0.2 * (1 - Math.min(0.6, s.jump / 300)); c.fillStyle = '#1c1030'; c.fill(ellipse(0, 6, (quad ? 170 : 118) * o.scale, 18 * o.scale)); c.restore(); }
      c.translate(0, -s.jump);
      c.scale(o.scale * s.dir * (1 + s.squash * 0.7), o.scale * (1 - s.squash));
      (quad ? drawAnimal : drawPerson)(c, s, time, voice);
      c.restore();
      return s;
    },
    // Where the top of the head is, to aim the camera or a speech balloon
    headAt: (t, y = 0) => { const s = at(t); return [s.x, y - s.jump - (o.kind === 'dog' ? 330 : 214 + 206 + o.size.h) * o.scale]; },
  };
}

// 1 on the first sound of a long word, for hands that move with the voice
export function emphasis(voice, who, t) {
  let most = 0;
  for (const word of voice?.words ?? []) if ((word.who ?? null) === (who ?? null) && word.text.replace(/\W/g, '').length > 3) {
    const d = t - word.start + 0.06;
    if (d > 0 && d < 0.4) most = Math.max(most, Math.sin(Math.min(1, d / 0.4) * Math.PI));
  }
  return most;
}

function dress(c, o, { wide, b, ink, line }) {
  const kind = o.outfit;
  if (kind === 'stripes') { c.fillStyle = o.second; for (let y = -196; y < 40; y += 46) c.fillRect(-wide * 1.2, y - b, wide * 2.4, 20); }
  if (kind === 'hoodie') {
    shape(c, curve([[-58, -212 - b], [0, -150 - b], [58, -212 - b]]), null, ink, line * 0.8);
    for (const x of [-20, 22]) shape(c, curve([[x, -168 - b], [x * 1.1, -140 - b], [x, -112 - b]]), null, '#ffffff', line * 0.7);
    shape(c, box(-46, -66, 98, 66, 22), shade(o.top, -0.08), ink, line * 0.7);
  }
  if (kind === 'coat') { shape(c, curve([[-30, -216 - b], [10, -120 - b], [8, 60]]), null, ink, line * 0.8); shape(c, curve([[-40, -216 - b], [8, -170 - b], [54, -216 - b]], true), o.second, ink, line * 0.7); for (const y of [-96, -48]) shape(c, ellipse(28, y, 7, 7), o.second, ink, line * 0.5); }
  if (kind === 'apron') { shape(c, box(-50, -150, 108, 240, 14), o.second, ink, line * 0.7); }
  if (kind === 'scarf') shape(c, curve([[-70, -220 - b], [0, -186 - b], [74, -220 - b], [70, -188 - b], [0, -150 - b], [-68, -186 - b]], true), o.second, ink, line * 0.8);
}
