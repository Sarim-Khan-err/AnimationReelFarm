// The stick figure: a round head, a line for the body, arms and legs with elbows and knees, drawn with the shaking line.
// It walks, talks, blinks and points. figure(look, cues).draw(c, t, voice, ground) depends only on t.
import { Easing, clamp, createRng, lerp as mix, smoothstep } from '/core/runtime/motion.js';
import { DRAWINGS, Ink, box, curve, draw, line, oval, shade } from './ink.js';

// Hands from the shoulder: [forward, down]. lean and head in radians, crouch in units
export const POSES = {
  stand: { near: [44, 176], far: [-44, 176], lean: 0, head: 0, crouch: 0 },
  point: { near: [196, -38], far: [-60, 150], lean: 0.05, head: 0.03, crouch: 0 },
  up: { near: [78, -178], far: [-60, 150], lean: 0, head: -0.06, crouch: 0 },
  wave: { near: [120, -130], far: [-50, 170], lean: -0.03, head: -0.05, crouch: 0, wag: 1 },
  shrug: { near: [138, 26], far: [-138, 26], lean: 0, head: 0.13, crouch: 0, lift: 22 },
  think: { near: [58, -58], far: [84, 92], lean: 0.03, head: 0.09, crouch: 0 },
  hips: { near: [38, 118], far: [-38, 118], lean: -0.03, head: 0, crouch: 0, out: 1 },
  hold: { near: [120, 34], far: [104, 58], lean: 0, head: 0.04, crouch: 0 },
  reach: { near: [168, 60], far: [150, 84], lean: 0.16, head: 0.06, crouch: 14 },
  cheer: { near: [104, -168], far: [-104, -168], lean: 0, head: -0.08, crouch: 0 },
  scared: { near: [84, -84], far: [52, -96], lean: -0.17, head: -0.1, crouch: 24 },
  sad: { near: [30, 186], far: [4, 186], lean: 0.12, head: 0.26, crouch: 14 },
  explain: { near: [142, 34], far: [-46, 172], lean: 0.02, head: 0, crouch: 0, beat: 1 },
  look: { near: [116, -34], far: [-46, 172], lean: 0.05, head: 0.1, crouch: 0 },
  run: { near: [96, 30], far: [-88, 60], lean: 0.24, head: 0.02, crouch: 10 },
};
// brow: up or down, tilt: angry (+) or worried (-), smile -1 to 1, lid 0 to 1, big: size of the eyes
export const FEELINGS = {
  calm: { brow: 0, tilt: 0, smile: 0.3, lid: 0, big: 1 }, happy: { brow: 0.4, tilt: 0, smile: 1, lid: 0, big: 1 }, sad: { brow: 0.2, tilt: -0.8, smile: -0.8, lid: 0.15, big: 1 },
  shocked: { brow: 1, tilt: -0.1, smile: -0.1, lid: 0, big: 1.45 }, angry: { brow: -0.5, tilt: 0.9, smile: -0.7, lid: 0.2, big: 1 }, doubt: { brow: 0.3, tilt: 0.4, smile: -0.3, lid: 0.35, big: 1 },
  bored: { brow: -0.1, tilt: 0, smile: -0.2, lid: 0.55, big: 1 }, worried: { brow: 0.4, tilt: -0.7, smile: -0.5, lid: 0, big: 1.15 }, asleep: { brow: 0, tilt: 0, smile: 0.2, lid: 1, big: 1 },
};
const MOUTHS = { X: [0, 0.3], A: [0, 0.26], B: [0.1, 0.34], C: [0.2, 0.34], D: [0.32, 0.34], E: [0.2, 0.24], F: [0.12, 0.12], G: [0.07, 0.28], H: [0.18, 0.3], GASP: [0.28, 0.17] };
const NONE = { lift: 0, wag: 0, beat: 0, out: 0 };
const numbers = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, Array.isArray(a[n]) ? a[n].map((v, i) => mix(v, b[n][i], k)) : mix(a[n], b[n], k)]));

function direct(cues, t) {
  const s = { x: 0, y: 0, dir: 1, went: 0, walking: 0, pose: { ...NONE, ...POSES.stand }, feel: FEELINGS.calm, look: [0.3, 0], mouth: null, jump: 0, squash: 0, hold: null, hidden: false, k: 1, sit: 0 };
  for (const q of cues) {
    if (q.t > t) break;
    const d = t - q.t;
    for (const n of ['x', 'y', 'dir', 'hold', 'hidden']) if (q[n] !== undefined) s[n] = q[n];
    if (q.appear) s.k = clamp(d / q.appear, 0, 1); // draws itself
    if (q.sit !== undefined) s.sit = mix(s.sit, q.sit, smoothstep(0, 0.25, d));
    if (q.walk !== undefined) {
      const long = q.for ?? Math.abs(q.walk - s.x) / 300, k = clamp(d / long, 0, 1), r = 0.12, e = (k < r ? (k * k) / (2 * r) : k > 1 - r ? 1 - r - (1 - k) ** 2 / (2 * r) : k - r / 2) / (1 - r), from = s.x;
      if (q.walk !== from) s.dir = Math.sign(q.walk - from);
      s.x = mix(from, q.walk, e); s.went += Math.abs(q.walk - from) * e; s.walking = k < 1 ? Math.min(1, k * 8, (1 - k) * 8) : 0;
    }
    if (q.pose) s.pose = numbers(s.pose, { ...NONE, ...(typeof q.pose === 'string' ? POSES[q.pose] : { ...POSES.stand, ...q.pose }) }, Easing.easeOutBack(clamp(d / (q.over ?? 0.3), 0, 1), 1.9));
    if (q.feel) s.feel = numbers(s.feel, FEELINGS[q.feel] ?? q.feel, smoothstep(0, 0.13, d));
    if (q.look) s.look = s.look.map((v, i) => mix(v, q.look[i], smoothstep(0, 0.1, d)));
    if (q.mouth !== undefined) { const [name, long] = [].concat(q.mouth); s.mouth = name && (!long || d < long) ? MOUTHS[name] : null; }
    if (q.jump && d < 0.6) { s.jump = d < 0.12 ? 0 : d < 0.48 ? Math.sin(((d - 0.12) / 0.36) * Math.PI) * q.jump : 0; s.squash = d < 0.12 ? (d / 0.12) * 0.1 : d < 0.48 ? -0.04 : (1 - (d - 0.48) / 0.12) * 0.12; }
  }
  return s;
}

const DOWN = 0.58; // the part of a step cycle in which a foot stands
function foot(phase, stride) {
  const p = ((phase % 1) + 1) % 1, reach = stride * DOWN * 0.5;
  if (p < DOWN) return { x: mix(reach, -reach, p / DOWN), y: 0, tip: 0 };
  const k = (p - DOWN) / (1 - DOWN); return { x: mix(-reach, reach, k * k * (3 - 2 * k)), y: -44 * Math.sin(k * Math.PI), tip: 0.5 * (1 - k) - 0.2 * k };
}
// Two bones from a to b. side says where the elbow or the knee goes
function joint(a, b, one, two, side) {
  const dx = b[0] - a[0], dy = b[1] - a[1], far = Math.hypot(dx, dy) || 0.01, d = clamp(far, Math.abs(one - two) + 1, one + two - 0.5), angle = Math.atan2(dy, dx), k = Math.acos(clamp((one * one + d * d - two * two) / (2 * one * d), -1, 1));
  return [[a[0] + Math.cos(angle + k * side) * one, a[1] + Math.sin(angle + k * side) * one], [a[0] + (dx / far) * d, a[1] + (dy / far) * d]];
}
const limb = (a, m, b) => { const i = new Ink(), q = (p, o, k) => [mix(p[0], o[0], k), mix(p[1], o[1], k)]; return i.moveTo(...a).lineTo(...q(a, m, 0.72)).quadraticCurveTo(...m, ...q(m, b, 0.28)).lineTo(...b); };

function blink(t, seed) {
  const rng = createRng(seed * 977 + 5);
  for (let at = 0.7 + rng() * 1.6; at < t; at += 2.2 + rng() * 3.4) if (t - at < 0.2) return true;
  return false;
}
export function mouthAt(cues, who, t) { const at = t + 0.05, q = cues.findLast((m) => m.who === who && m.start <= at); return q && at < q.end + 0.05 ? MOUTHS[q.shape] ?? MOUTHS.B : MOUTHS.X; }
function emphasis(voice, who, t) { let most = 0; for (const w of voice?.words ?? []) if ((w.who ?? null) === (who ?? null) && w.text.length > 4) { const d = t - w.start + 0.06; if (d > 0 && d < 0.4) most = Math.max(most, Math.sin((d / 0.4) * Math.PI)); } return most; }

// eyes: 'dots' or 'round' (white, with pupils). body: null for a line, or a colour for a shirt.
// extra: 'scarf', 'tie', 'cap', 'bun', 'glasses', or a function (c, o, s, t) that draws on the head
export function figure(look, cues = []) {
  const o = { name: null, ink: '#191919', paper: '#ffffff', width: 10, head: 78, eyes: 'dots', body: null, extra: 'scarf', colour: '#cf3032', scale: 1, seed: 1, drawings: DRAWINGS * 1.5, hands: true, face: true, ...look };
  cues.sort((a, b) => a.t - b.t);
  const pen = (more = {}) => ({ ink: o.ink, width: o.width, ...more });

  function head(c, s, t, voice) {
    const r = o.head, f = s.feel, x = s.look[0] * r * 0.24 + r * 0.06, y = s.look[1] * r * 0.2, shut = f.lid > 0.9 || blink(t, o.seed), show = s.k > 0.55 ? 1 : 0;
    draw(c, new Ink().ellipse(0, 0, r, r * 0.97), pen({ fill: o.paper, k: clamp(s.k * 2, 0, 1), seed: o.seed }));
    if (!show || !o.face) return extras(c, s, t, 'front');
    for (const side of [-1, 1]) {
      const ex = x + side * r * 0.32, ey = y - r * 0.08, big = r * (o.eyes === 'round' ? 0.23 : 0.105) * f.big;
      if (shut) draw(c, curve([[ex - r * 0.14, ey], [ex, ey + r * 0.07], [ex + r * 0.14, ey]]), pen({ width: o.width * 0.72, seed: o.seed + side, shake: 1.2 }));
      else if (o.eyes === 'round') {
        draw(c, oval(ex, ey, big, big * 1.12), pen({ width: o.width * 0.62, fill: '#ffffff', seed: o.seed + side, shake: 1.4 }));
        c.fillStyle = o.ink; c.beginPath(); c.ellipse(ex + s.look[0] * big * 0.45, ey + s.look[1] * big * 0.5, big * 0.42, big * 0.46, 0, 0, 7); c.fill();
      } else { c.fillStyle = o.ink; c.beginPath(); c.ellipse(ex, ey, big, big * 1.55 * (1 - f.lid * 0.7), 0, 0, 7); c.fill(); }
      const by = ey - r * (0.33 + f.brow * 0.12) - (o.eyes === 'round' ? r * 0.08 : 0), tilt = f.tilt * side * 0.07 * r;
      if (Math.abs(f.brow) + Math.abs(f.tilt) > 0.15) draw(c, line([ex - r * 0.17, by + tilt], [ex + r * 0.17, by - tilt]), pen({ width: o.width * 0.72, seed: o.seed + side * 3, shake: 1.2 }));
    }
    const [open, wide] = s.mouth ?? mouthAt(voice?.mouths ?? [], o.name, t), my = y + r * 0.42, w = r * wide * 1.15, lift = f.smile * r * 0.11;
    if (open < 0.03) draw(c, curve([[x - w, my - lift], [x, my + lift * 0.9], [x + w, my - lift]]), pen({ width: o.width * 0.72, seed: o.seed + 9, shake: 1.2 }));
    else { const h = open * r; draw(c, curve([[x - w, my - h * 0.35 - lift * 0.3], [x, my - h * 0.5], [x + w, my - h * 0.35 - lift * 0.3], [x + w * 0.62, my + h * 0.55], [x, my + h * 0.8], [x - w * 0.62, my + h * 0.55]], true), pen({ width: o.width * 0.62, fill: '#5a1a1c', seed: o.seed + 9, shake: 1.2 })); }
    extras(c, s, t, 'front');
  }
  function extras(c, s, t) {
    const r = o.head, late = clamp(-s.speed * s.dir / 420, -0.7, 0.7);
    for (const e of [].concat(o.extra ?? [])) {
      if (typeof e === 'function') e(c, o, s, t);
      if (e === 'glasses') { for (const k of [-1, 1]) draw(c, oval(s.look[0] * r * 0.24 + r * 0.06 + k * r * 0.33, -r * 0.08, r * 0.27), pen({ width: o.width * 0.6, shake: 1.2, seed: k + 5 })); }
      if (e === 'bun') { draw(c, oval(-r * 0.35, -r * 1.12, r * 0.34), pen({ fill: o.ink, seed: 21 })); draw(c, curve([[-r * 0.95, -r * 0.2], [-r * 0.6, -r * 0.86], [r * 0.2, -r * 0.98], [r * 0.86, -r * 0.42]]), pen({ width: o.width * 2.2, seed: 22 })); }
      if (e === 'cap') draw(c, curve([[-r * 0.92, -r * 0.5], [-r * 0.66, -r * 1.1], [r * 0.3, -r * 1.2], [r * 0.88, -r * 0.6], [r * 1.44, -r * 0.52], [r * 1.38, -r * 0.38], [-r * 0.9, -r * 0.38]], true), pen({ fill: o.colour, seed: 23 }));
      if (e === 'hair') for (const k of [-0.3, 0, 0.3]) draw(c, curve([[k * r, -r * 0.95], [k * r * 1.6 + late * 20, -r * 1.25], [k * r * 2.2 + late * 34, -r * 1.3]]), pen({ width: o.width * 0.8, seed: 30 + k * 10 }));
    }
  }
  function scarf(c, s, t) {
    if (![].concat(o.extra ?? []).includes('scarf') || s.k < 0.8) return;
    const late = clamp(-s.speed * s.dir / 380, -1.2, 1.2), sway = Math.sin(t * 3) * 5, tail = (dx, dy, seed) => draw(c, curve([[-14, 4], [-34 + late * 40 + sway * 0.5, 40], [-30 + dx + late * 96 + sway, 84 + dy - Math.abs(late) * 34], [-6 + dx + late * 90 + sway, 92 + dy - Math.abs(late) * 30], [6, 40], [10, 8]], true), pen({ fill: o.colour, width: o.width * 0.8, seed, slip: 3 }));
    tail(-22, -8, 41); tail(6, 6, 42);
    draw(c, curve([[-40, -8], [0, 6], [42, -10], [44, 14], [0, 30], [-42, 16]], true), pen({ fill: o.colour, width: o.width * 0.8, seed: 43, slip: 3 }));
  }

  return {
    look: o, cues, at: (t) => direct(cues, t),
    draw(c, t, voice, ground = 0) {
      const time = Math.floor(t * o.drawings + 1e-6) / o.drawings, s = direct(cues, time); s.speed = time - 0.1 < (cues[0]?.t ?? 0) ? 0 : (s.x - direct(cues, time - 0.1).x) / 0.1;
      if (s.hidden) return s;
      const pose = s.pose, w = s.walking, turn = s.went / 230, step = [foot(turn, 230), foot(turn + 0.5, 230)], legs = 108, neck = o.body ? -170 : -164, breath = Math.sin(time * 2.2 + o.seed) * 2;
      const hipY = -204 + w * (Math.cos(turn * Math.PI * 4 - 0.9) * 8 + 4) + pose.crouch * (1 - w) + s.sit * 92, lean = pose.lean + w * 0.07;
      const part = (from, to) => clamp((s.k - from) / (to - from), 0, 1);
      c.save(); c.translate(s.x, ground + s.y - s.jump); c.scale(o.scale * s.dir * (1 + s.squash * 0.6), o.scale * (1 - s.squash));
      const leg = (i) => { const side = i ? -1 : 1, ankle = [mix(side * 34 + s.sit * 120, step[i].x, w), mix(-6, -6 + step[i].y, w)], [knee, end] = joint([0, hipY], ankle, legs, legs, -1), tip = step[i].tip * w, l = limb([side * (o.body ? 16 : 3), hipY], knee, end); l.lineTo(end[0] + Math.cos(tip) * 30, end[1] + Math.sin(tip) * 30 + 2); draw(c, l, pen({ k: part(0.7, 1), seed: o.seed + 50 + i })); };
      const arm = (near) => {
        const want = near ? pose.near : pose.far, swing = Math.sin(turn * Math.PI * 2) * (near ? -1 : 1) * w, beat = near && voice ? emphasis(voice, o.name, time) * pose.beat : 0;
        const from = [near && o.body ? 40 : o.body ? -40 : 0, neck + 26 - pose.lift], to = [from[0] + mix(want[0], swing * 92 + 8, w) + (near ? Math.sin(time * 13) * 24 * pose.wag : 0), from[1] + mix(want[1], 168 - Math.abs(swing) * 18, w) - beat * 50];
        const [elbow, end] = joint(from, to, 96, 96, near ? (pose.out > 0.5 ? -1 : 1) : pose.out > 0.5 || want[0] > 20 ? 1 : -1);
        draw(c, limb(from, elbow, end), pen({ k: part(0.6, 0.95), seed: o.seed + 60 + near }));
        if (o.hands && s.k > 0.9) draw(c, oval(...end, 12), pen({ fill: o.paper, width: o.width * 0.75, seed: o.seed + 64 + near, shake: 1.2 }));
        if (near && s.hold) { c.save(); c.translate(...end); s.hold(c, time); c.restore(); }
      };
      leg(1);
      c.save(); c.translate(0, hipY); c.rotate(lean); arm(false); c.restore();
      leg(0);
      c.translate(0, hipY); c.rotate(lean);
      if (o.body) draw(c, curve([[-44, 14], [-50, -80], [-40, neck + 6], [0, neck - 8 - breath], [40, neck + 6], [50, -80], [44, 14], [0, 20]], true), pen({ fill: o.body, k: part(0.45, 0.8), seed: o.seed + 70, slip: 4 }));
      else draw(c, curve([[0, 2], [3, neck / 2], [0, neck]]), pen({ k: part(0.45, 0.75), seed: o.seed + 70 }));
      c.save(); c.translate(0, neck - breath * 0.6 - pose.lift * 0.4); scarf(c, s, time); c.rotate(pose.head - lean * 0.5); c.translate(0, -o.head * 0.96); head(c, s, time, voice); c.restore();
      arm(true); c.restore();
      return s;
    },
  };
}
