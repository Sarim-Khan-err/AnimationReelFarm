// A paper puppet: pieces of paper that hang together with brass pins. It walks, talks, blinks and points.
//   const nora = puppet({ skin: '#c48e64', top: '#cf4530', ... }, [{ t: 0, x: 300 }, { t: 1, pose: 'point', feel: 'happy' }]);
//   nora.draw(c, t, voice, ground)
import { Easing, clamp, createRng, lerp as mix, smoothstep } from '/core/runtime/motion.js';
import { cut, disc, pin, poly, rect, shade, smooth } from './paper.js';

// Hands from the shoulder: [forward, down]
export const POSES = {
  stand: { near: [22, 206], far: [-22, 206], lean: 0, head: 0, crouch: 0 },
  point: { near: [196, -46], far: [-40, 196], lean: 0.03, head: 0.03, crouch: 0 },
  up: { near: [70, -190], far: [-40, 196], lean: 0, head: -0.05, crouch: 0 },
  wave: { near: [120, -140], far: [-30, 200], lean: -0.02, head: -0.04, crouch: 0, wag: 1 },
  shrug: { near: [124, 40], far: [-112, 40], lean: 0, head: 0.12, crouch: 0, lift: 14 },
  think: { near: [62, -52], far: [70, 120], lean: 0.02, head: 0.08, crouch: 0 },
  hold: { near: [128, 40], far: [112, 66], lean: 0.02, head: 0.05, crouch: 0 },
  work: { near: [150, 84], far: [128, 104], lean: 0.1, head: 0.14, crouch: 0 },
  shade: { near: [84, -78], far: [-40, 196], lean: 0.06, head: -0.08, crouch: 0 },
  scared: { near: [96, -90], far: [-96, -90], lean: -0.08, head: -0.06, crouch: 10 },
  cheer: { near: [110, -180], far: [-110, -180], lean: 0, head: -0.05, crouch: 0 },
  sad: { near: [26, 208], far: [-6, 208], lean: 0.08, head: 0.22, crouch: 8 },
};
export const FEELINGS = {
  calm: { brow: 0, tilt: 0, smile: 0.3, lid: 0.1, big: 1 }, happy: { brow: 0.35, tilt: 0, smile: 1, lid: 0, big: 1 }, sad: { brow: 0.2, tilt: -0.7, smile: -0.8, lid: 0.3, big: 1 }, doubt: { brow: 0.3, tilt: 0.35, smile: -0.35, lid: 0.35, big: 1 },
  shocked: { brow: 1, tilt: -0.1, smile: -0.2, lid: 0, big: 1.4 }, angry: { brow: -0.5, tilt: 0.8, smile: -0.7, lid: 0.25, big: 1 }, worried: { brow: 0.4, tilt: -0.6, smile: -0.5, lid: 0, big: 1.1 }, asleep: { brow: 0, tilt: 0, smile: 0.2, lid: 1, big: 1 },
};
const OPEN = { X: 0, A: 0, B: 1, C: 2, D: 3, E: 4, F: 5, G: 1, H: 2, GASP: 5 }; // which of the six mouths
const NONE = { lift: 0, wag: 0 };
const blend = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, Array.isArray(a[n]) ? a[n].map((v, i) => mix(v, b[n][i], k)) : mix(a[n], b[n], k)]));

function direct(cues, t) {
  const s = { x: 0, y: 0, dir: 1, went: 0, walking: 0, pose: { ...NONE, ...POSES.stand }, feel: FEELINGS.calm, look: [0.4, 0], mouth: null, hold: null, hidden: false, lift: 1 };
  for (const q of cues) {
    if (q.t > t) break; const d = t - q.t;
    for (const n of ['x', 'y', 'dir', 'hold', 'hidden']) if (q[n] !== undefined) s[n] = q[n];
    if (q.walk !== undefined) { const long = q.for ?? Math.abs(q.walk - s.x) / 260, k = clamp(d / long, 0, 1), from = s.x; if (q.walk !== from) s.dir = Math.sign(q.walk - from); s.x = mix(from, q.walk, k); s.went += Math.abs(q.walk - from) * k; s.walking = k < 1 ? 1 : 0; }
    if (q.drop !== undefined) { const k = clamp(d / 0.42, 0, 1); s.y = -(1 - Easing.easeOutBack(k, 1.4)) * q.drop; s.lift = 1 + 3 * (1 - k); } // falls onto the page
    if (q.pose) s.pose = blend(s.pose, { ...NONE, ...(typeof q.pose === 'string' ? POSES[q.pose] : { ...POSES.stand, ...q.pose }) }, Easing.easeOutBack(clamp(d / (q.over ?? 0.34), 0, 1), 1.6));
    if (q.feel) s.feel = blend(s.feel, FEELINGS[q.feel] ?? q.feel, smoothstep(0, 0.14, d));
    if (q.look) s.look = s.look.map((v, i) => mix(v, q.look[i], smoothstep(0, 0.1, d)));
    if (q.mouth !== undefined) { const [name, long] = [].concat(q.mouth); s.mouth = name && (!long || d < long) ? OPEN[name] : null; }
  }
  return s;
}
function joint(a, b, one, two, side) {
  const dx = b[0] - a[0], dy = b[1] - a[1], far = Math.hypot(dx, dy) || 0.01, d = clamp(far, Math.abs(one - two) + 1, one + two - 0.5), g = Math.atan2(dy, dx), k = Math.acos(clamp((one * one + d * d - two * two) / (2 * one * d), -1, 1));
  return [[a[0] + Math.cos(g + k * side) * one, a[1] + Math.sin(g + k * side) * one], [a[0] + (dx / far) * d, a[1] + (dy / far) * d]];
}
const blinks = (t, seed) => { const rng = createRng(seed * 977 + 5); for (let at = 0.8 + rng() * 1.6; at < t; at += 2.2 + rng() * 3.4) if (t - at < 0.17) return true; return false; };

// The pieces. A limb hangs down from its joint at (0, 0)
function pieces(o) {
  const S = o.seed * 40, sc = { edge: 'scissors' }, limb = (w0, w1, long) => smooth([[-w0, -w0 * 0.7], [0, -w0], [w0, -w0 * 0.7], [w1, long * 0.6], [w1, long + w1 * 0.5], [0, long + w1], [-w1, long + w1 * 0.5], [-w1, long * 0.6]]);
  const P = {
    head: cut(smooth([[-70, -20], [-62, -78], [0, -104], [62, -78], [72, -20], [58, 52], [22, 88], [-22, 88], [-58, 52]]), { ...sc, colour: o.skin, seed: S, print: (c) => { for (const x of [-42, 46]) for (let i = 0; i < 24; i++) { const a = i * 2.4, r = 3.3 * Math.sqrt(i); c.fillStyle = '#b8322c55'; c.beginPath(); c.arc(x + Math.cos(a) * r, 34 + Math.sin(a) * r, 1.7, 0, 7); c.fill(); } } }),
    ear: cut(disc(0, 0, 17, 22), { ...sc, colour: shade(o.skin, -0.12), seed: S + 1 }), neck: cut(rect(-24, -20, 48, 60), { ...sc, colour: shade(o.skin, -0.2), seed: S + 2 }),
    nose: cut(poly([[-4, -22], [17, 12], [-10, 15]]), { ...sc, rim: 1, colour: shade(o.skin, -0.1), seed: S + 3 }),
    torso: cut(smooth([[-66, -8], [-40, -24], [40, -24], [66, -8], [74, 90], [80, 196], [0, 206], [-80, 196], [-74, 90]]), { ...sc, colour: o.top, seed: S + 4, print: (c) => o.print?.(c, o) }),
    arm: cut(limb(25, 21, 104), { ...sc, colour: o.sleeve ?? shade(o.top, 0.06), seed: S + 5 }), arm2: cut(limb(25, 21, 104), { ...sc, colour: shade(o.top, -0.16), seed: S + 6 }),
    fore: cut(limb(21, 17, 80), { ...sc, colour: o.sleeve ?? shade(o.top, 0.06), seed: S + 7 }), fore2: cut(limb(21, 17, 80), { ...sc, colour: shade(o.top, -0.16), seed: S + 8 }),
    hand: cut(smooth([[-13, -6], [13, -6], [18, 14], [27, 22], [20, 30], [12, 26], [8, 44], [-10, 44], [-18, 18]]), { ...sc, colour: o.skin, seed: S + 9 }),
    thigh: cut(limb(33, 27, 104), { ...sc, colour: o.legs, seed: S + 10 }), thigh2: cut(limb(33, 27, 104), { ...sc, colour: shade(o.legs, -0.2), seed: S + 11 }), shin: cut(limb(27, 21, 96), { ...sc, colour: o.legs, seed: S + 12 }), shin2: cut(limb(27, 21, 96), { ...sc, colour: shade(o.legs, -0.2), seed: S + 13 }),
    shoe: cut(smooth([[-24, -14], [14, -18], [48, 2], [54, 18], [-24, 18]]), { ...sc, colour: o.shoes, seed: S + 14 }),
    brow: cut(rect(-17, -4.5, 34, 9), { ...sc, rim: 0, colour: o.hair, seed: S + 15 }), lid: cut(rect(-17, -13, 34, 26), { ...sc, rim: 0, colour: shade(o.skin, -0.09), seed: S + 16 }),
    pinned: o.robe ? cut(smooth([[-78, -20], [78, -20], [104, 130], [122, 236], [0, 250], [-122, 236], [-104, 130]]), { ...sc, colour: o.robe, seed: S + 17, print: (c) => { c.strokeStyle = '#1c102026'; c.lineWidth = 5; for (const x of [-46, 0, 46]) { c.beginPath(); c.moveTo(x, 20); c.lineTo(x * 1.5, 240); c.stroke(); } } }) : null,
  };
  const m = (d, fill, teeth) => { const e = document.createElement('canvas'); e.width = 120; e.height = 110; const c = e.getContext('2d'); c.scale(1.4, 1.4); c.translate(43, 36); const p = new Path2D(d); c.fillStyle = '#fbf7ec'; c.strokeStyle = '#fbf7ec'; c.lineWidth = 5; c.stroke(p); c.fillStyle = fill; c.fill(p); if (teeth) { c.save(); c.clip(p); c.fillStyle = '#fbf7ec'; c.fillRect(-40, teeth - 12, 80, 13); c.restore(); } return e; };
  P.mouths = [null, m('M-24 -5 L24 -6 L18 6 L-17 7 Z', '#6d1f24', -1), m('M-23 -8 L23 -9 L17 11 L-3 16 L-18 10 Z', '#6d1f24', -3), m('M-24 -12 L24 -13 L20 14 L2 25 L-19 15 Z', '#6d1f24', -6), m('M-15 -11 L14 -12 L18 3 L10 17 L-9 17 L-18 4 Z', '#6d1f24'), m('M-9 -8 L8 -9 L11 2 L5 11 L-6 11 L-11 2 Z', '#6d1f24')];
  if (o.style === 'long') P.back = cut(smooth([[-86, -40], [-58, -112], [20, -124], [84, -84], [96, 20], [88, 118], [20, 132], [-70, 122], [-98, 30]]), { colour: shade(o.hair, -0.1), seed: S + 20, rim: 5 });
  if (o.style === 'bun') P.back = cut(disc(-34, -122, 40, 36), { colour: o.hair, seed: S + 20, rim: 5 });
  const fringe = { short: [[-78, 0], [-84, -60], [-44, -118], [26, -126], [78, -88], [80, -34], [52, -62], [4, -72], [-42, -62], [-58, -24]], long: [[-80, 26], [-86, -58], [-46, -116], [24, -124], [78, -88], [84, 16], [58, -44], [10, -76], [-34, -58], [-60, -2]], bun: [[-78, 6], [-84, -58], [-44, -114], [24, -120], [76, -86], [80, -14], [58, -52], [16, -78], [-34, -58], [-60, -12]] }[o.style];
  if (fringe) P.front = cut(smooth(fringe), { colour: o.hair, seed: S + 21, rim: 5 });
  if (o.beard) P.beard = cut(smooth([[-70, 6], [-46, 26], [0, 30], [48, 26], [72, 4], [70, 70], [36, 128], [0, 142], [-36, 126], [-68, 70]]), { colour: o.beard, seed: S + 22, rim: 5 });
  if (o.hat === 'cap') P.hat = cut(smooth([[-92, -44], [-78, -104], [-10, -142], [66, -122], [104, -72], [88, -44], [0, -58]]), { colour: o.hatColour, seed: S + 23, rim: 6 });
  if (o.hat === 'turban') P.hat = cut(smooth([[-94, -36], [-98, -92], [-50, -140], [18, -150], [82, -116], [98, -62], [84, -32], [0, -54]]), { colour: o.hatColour, seed: S + 23, rim: 6, print: (c) => { c.strokeStyle = '#1c102030'; c.lineWidth = 6; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-104, -40 - i * 26); c.quadraticCurveTo(0, -92 - i * 22, 104, -46 - i * 24); c.stroke(); } } });
  if (o.hat === 'scarf') { P.back = cut(smooth([[-90, -30], [-66, -116], [10, -132], [84, -98], [100, 0], [100, 110], [0, 142], [-98, 116]]), { colour: shade(o.hatColour, -0.14), seed: S + 20, rim: 5 }); P.hat = cut(smooth([[-84, 70], [-92, -40], [-58, -116], [14, -132], [82, -94], [94, 0], [78, 84], [70, 10], [52, -48], [6, -74], [-40, -56], [-60, 0], [-56, 60]]), { colour: o.hatColour, seed: S + 23, rim: 6 }); }
  return P;
}

export function puppet(look, cues = []) {
  const o = { name: null, skin: '#c48e64', top: '#3f7f98', legs: '#44464f', shoes: '#4b3327', hair: '#2c2026', style: 'short', scale: 1, seed: 1, pins: true, ...look };
  let P = null; cues.sort((a, b) => a.t - b.t);
  return {
    look: o, at: (t) => direct(cues, t),
    draw(c, t, voice, ground = 0) {
      P ??= pieces(o); const s = direct(cues, t); if (s.hidden) return s;
      const n = Math.round(t * 12), rng = createRng(n * 13 + o.seed), shiver = () => (rng() - 0.5) * 0.012, pose = s.pose, w = s.walking, turn = s.went / 210, swing = Math.sin(turn * Math.PI * 2), L = s.lift;
      const hang = (piece, a, b, more = {}) => piece.draw(c, { x: a[0], y: a[1], turn: Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2 + shiver(), lift: L, ...more });
      // A puppet can not bend its back. It rocks from foot to foot and hops
      const hipY = -218 - w * Math.abs(Math.cos(turn * Math.PI * 2)) * 14 + pose.crouch, lean = pose.lean + w * 0.05 + w * Math.cos(turn * Math.PI * 4) * 0.025;
      c.save(); c.translate(s.x + (rng() - 0.5) * 1.6, ground + s.y + (rng() - 0.5) * 1.6); c.scale(o.scale * s.dir, o.scale);
      const leg = (near) => {
        const ph = ((turn + (near ? 0 : 0.5)) % 1 + 1) % 1, down = ph < 0.55, k = down ? ph / 0.55 : (ph - 0.55) / 0.45, fx = down ? mix(58, -58, k) : mix(-58, 58, k), fy = down ? 0 : -38 * Math.sin(k * Math.PI);
        const hip = [near ? 26 : -26, hipY], ankle = [mix(near ? 30 : -30, fx, w), mix(-20, -20 + fy, w)], [knee, end] = joint(hip, ankle, 102, 98, -1);
        hang(near ? P.shin : P.shin2, knee, end); P.shoe.draw(c, { x: end[0], y: end[1] + 2, turn: down ? 0 : 0.3 * w * (1 - 2 * k), lift: L }); hang(near ? P.thigh : P.thigh2, hip, knee); if (o.pins && !o.robe) pin(c, ...knee, 8);
      };
      const arm = (near) => {
        const from = [near ? 56 : -56, 14 - pose.lift], want = near ? pose.near : pose.far, wag = near ? Math.sin(t * 12) * 24 * pose.wag : 0, to = [from[0] + mix(want[0], (near ? -1 : 1) * swing * 80 + 10, w) + wag, from[1] + mix(want[1], 196, w)];
        const [elbow, end] = joint(from, to, 104, 106, near ? 1 : want[0] > 20 ? 1 : -1), a = Math.atan2(end[1] - elbow[1], end[0] - elbow[0]), wrist = [elbow[0] + Math.cos(a) * 88, elbow[1] + Math.sin(a) * 88];
        P.hand.draw(c, { x: wrist[0], y: wrist[1], turn: a - Math.PI / 2, lift: L, flip: !near }); if (near && s.hold) { c.save(); c.translate(...end); s.hold(c, t); c.restore(); }
        hang(near ? P.fore : P.fore2, elbow, wrist); hang(near ? P.arm : P.arm2, from, elbow); if (o.pins) { pin(c, ...elbow, 8); pin(c, ...from, 10); }
      };
      const up = () => { c.translate(0, hipY); c.rotate(lean + shiver()); c.translate(0, -186); };
      leg(false); c.save(); up(); arm(false); c.restore(); leg(true);
      if (P.pinned) P.pinned.draw(c, { x: 0, y: hipY + 4, turn: w * swing * 0.05 + shiver(), lift: L });
      c.save(); up(); P.neck.draw(c, { y: -30, lift: L }); P.torso.draw(c, { lift: L }); if (o.pins && !o.robe) for (const x of [-26, 26]) pin(c, x, 186, 8);
      c.save(); c.translate(0, -34); c.rotate(pose.head + shiver() * 1.4); c.translate(0, -86); head(c, s, t, voice, L); c.restore();
      arm(true); c.restore(); c.restore(); return s;
    },
  };
  function head(c, s, t, voice, L) {
    const f = s.feel, x = s.look[0] * 14, y = s.look[1] * 9, shut = f.lid > 0.9 || blinks(t, o.seed);
    P.back?.draw(c, { lift: L }); P.ear.draw(c, { x: -70, y: 0, lift: L }); P.head.draw(c, { lift: L });
    if (o.faceless) { P.front?.draw(c, { lift: L }); P.hat?.draw(c, { lift: L }); return; }
    P.beard?.draw(c, { x: x * 0.3, lift: 1 });
    for (const side of [-1, 1]) {
      const ex = x + side * 27, ey = y - 14, r = 8.5 * f.big;
      if (!shut) { c.fillStyle = '#fbf7ec'; c.beginPath(); c.ellipse(ex, ey, r * 1.75, r * 1.65, 0, 0, 7); c.fill(); c.fillStyle = '#1b1a20'; c.beginPath(); c.arc(ex + s.look[0] * r * 0.55, ey + s.look[1] * r * 0.55, r, 0, 7); c.fill(); if (f.lid > 0.15) P.lid.draw(c, { x: ex, y: ey - 13 - r * 1.2 + f.lid * 22, lift: 0.5 }); }
      else { c.strokeStyle = '#1b1a20'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(ex - 12, ey + 2); c.quadraticCurveTo(ex, ey + 9, ex + 12, ey + 2); c.stroke(); }
      P.brow.draw(c, { x: ex, y: ey - 26 - f.brow * 11, turn: f.tilt * side * -0.42, lift: 0.8 });
    }
    P.nose.draw(c, { x: x * 1.5 + 3, y: y + 14, lift: 1 });
    const open = s.mouth ?? mouth(voice?.mouths ?? [], o.name, t), mx = x * 1.2, my = y + 50;
    if (open) { c.save(); c.shadowColor = '#180e1e40'; c.shadowOffsetY = 2; c.shadowBlur = 2; c.drawImage(P.mouths[open], mx - 43, my - 36, 120 / 1.4, 110 / 1.4); c.restore(); }
    else { c.strokeStyle = '#6d1f24'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(mx - 20, my - f.smile * 6); c.quadraticCurveTo(mx, my + f.smile * 9, mx + 20, my - f.smile * 6); c.stroke(); }
    P.front?.draw(c, { lift: 1 }); P.hat?.draw(c, { lift: 1.2 });
  }
}
export function mouth(cues, who, t) { const at = t + 0.05, q = cues.findLast((m) => m.who === who && m.start <= at); return q && at < q.end + 0.06 ? OPEN[q.shape] ?? 1 : 0; }
