// A person of clay, from the head to the belt: a tall egg of a head, two very big eyes that are half shut, thick rolled
// eyebrows, a fat nose and mouths that are swapped, not bent, the way puppet films do it.
//
// One unit is one head. The chin is near y = 0, the top of the head near y = 1.05, the person looks along +z.
import * as THREE from 'three';
import { clay, combed, front, hash, make, noise3, op, sd, stick, tones } from './clay.js';

const { blend, carve, inflate, intersect, move, rotateZ, scale, skin, union } = op;
const darker = (c, k) => new THREE.Color(c).multiplyScalar(k);

export const MOUTHS = ['shut', 'small', 'open', 'wide', 'round', 'grin'];

export function character({
  skinColour = 0xd9996c, blush = 0xc4553f, long = 1, wide = 1, jaw = 1, nose = 1, eyes = 1, eyeWhite = 0xfaf3e2, pupil = 0.3,
  brow = 0x4a2f22, browThick = 1, hair = null, hairStyle = 'short', moustache = null, beard = null, ears = 1, bags = 1,
  coat = 0x5b6b4e, shirt = 0xe9dcc3, scarf = null, buttons = 0x2b211c, hat = null, seed = 1, fine = 1,
} = {}) {
  const root = new THREE.Group();
  const head = new THREE.Group();
  head.position.y = 0.02;
  const S = (n) => seed * 100 + n;
  const D = (n) => Math.round(n * fine);
  const add = (where, mesh) => { where.add(mesh); return mesh; };

  // ---- the head
  const eyeR = 0.188 * eyes;
  const eyeX = 0.178 * wide;
  const eyeY = 0.56 * long;
  const skull = blend(0.22,
    sd.ellipsoid(0, 0.66 * long, -0.02, 0.375 * wide, 0.42 * long, 0.36),
    sd.ellipsoid(0, 0.24 * long, 0.03, 0.355 * wide * jaw, 0.3, 0.33));
  const eyeZ = front(skull, eyeX, eyeY) - eyeR * 0.42;
  const sockets = union(sd.sphere(eyeX, eyeY, eyeZ, eyeR * 1.05), sd.sphere(-eyeX, eyeY, eyeZ, eyeR * 1.05));
  const noseY = 0.4 * long;
  const noseZ = front(skull, 0, noseY);
  const snout = blend(0.05,
    sd.capsule([0, noseY + 0.17, noseZ - 0.02], [0, noseY + 0.02, noseZ + 0.075 * nose], 0.045, 0.085 * nose),
    sd.ellipsoid(0, noseY - 0.01, noseZ + 0.085 * nose, 0.115 * nose, 0.09 * nose, 0.1 * nose),
    sd.sphere(0.1 * nose, noseY - 0.03, noseZ + 0.02, 0.058 * nose), sd.sphere(-0.1 * nose, noseY - 0.03, noseZ + 0.02, 0.058 * nose));
  const holes = union(sd.sphere(0.045 * nose, noseY - 0.095 * nose, noseZ + 0.085 * nose, 0.022), sd.sphere(-0.045 * nose, noseY - 0.095 * nose, noseZ + 0.085 * nose, 0.022));
  const ear = (s) => {
    const at = [0.385 * wide * s, 0.47 * long, -0.02];
    return carve(0.03, sd.ellipsoid(...at, 0.065 * ears, 0.115 * ears, 0.09 * ears), sd.ellipsoid(at[0] + 0.045 * s, at[1], at[2] + 0.05, 0.035, 0.06, 0.05));
  };
  const cheeks = union(sd.sphere(0.21 * wide, 0.29 * long, 0.2, 0.13), sd.sphere(-0.21 * wide, 0.29 * long, 0.2, 0.13));
  let face = blend(0.1, skull, cheeks);
  face = carve(0.03, face, sockets);
  if (bags) {
    // A soft roll under each eye, laid on the cheek.
    const roll = (side) => {
      const arc = [];
      for (let i = 0; i <= 10; i++) {
        const a = -2.72 + (i / 10) * 2.3, x = eyeX * side + Math.cos(a) * eyeR * 1.3, y = eyeY + Math.sin(a) * eyeR * 1.42;
        arc.push([x, y, front(face, x, y) - 0.004]);
      }
      return sd.coil(arc, 0.027 * bags);
    };
    face = blend(0.022, face, roll(1), roll(-1));
  }
  face = blend(0.045, face, snout, ear(1), ear(-1));
  face = carve(0.015, face, holes);
  const neck = sd.capsule([0, -0.24, -0.04], [0, 0.12, -0.02], 0.155, 0.17);
  face = blend(0.06, face, neck);
  add(head, make(face, [-0.52 * wide, -0.3, -0.45, 0.52 * wide, 1.14 * long, 0.62], 0, {
    seed: S(1), detail: D(74), lumps: 0.75, dents: 5,
    paint: tones(skinColour, [
      { at: [0, noseY - 0.02, noseZ + 0.12], size: 0.17 * nose, colour: blush, much: 0.62 },
      { at: [0.25 * wide, 0.32 * long, 0.27], size: 0.17, colour: blush, much: 0.5 }, { at: [-0.25 * wide, 0.32 * long, 0.27], size: 0.17, colour: blush, much: 0.5 },
      { at: [0.42 * wide, 0.47 * long, 0], size: 0.14, colour: blush, much: 0.45 }, { at: [-0.42 * wide, 0.47 * long, 0], size: 0.14, colour: blush, much: 0.45 },
      { at: [0, 0.62 * long, 0.2], size: 0.4, colour: darker(skinColour, 0.86), much: 0.4 },
    ]),
  }));

  // ---- the eyes: a ball, a bead pressed into it, and two lids that slide over the ball
  const balls = [], tops = [], lows = [];
  const lidSkin = new THREE.Color(skinColour).lerp(new THREE.Color(blush), 0.22).multiplyScalar(0.93);
  const lidR = eyeR * 1.09;
  const lidShape = blend(0.012, intersect(sd.sphere(0, 0, 0, lidR), (x, y) => -y),
    (x, y, z) => Math.hypot(Math.hypot(x, z) - lidR * 0.985, y) - 0.017);
  const lid = make(lidShape, [-lidR - 0.03, -0.03, -lidR - 0.03, lidR + 0.03, lidR + 0.02, lidR + 0.03], lidSkin, { seed: S(4), detail: D(120), lumps: 0.3, dents: 2, ao: 0.4 });
  const ball = make(sd.sphere(0, 0, 0, eyeR), Array.from({ length: 6 }, (_, i) => (i < 3 ? -1 : 1) * eyeR * 1.05), eyeWhite, { seed: S(5), detail: D(80), lumps: 0.12, dents: 0, ao: 0, prints: 0.3, shine: 1, tint: 0.5 });
  const bead = new THREE.Mesh(new THREE.SphereGeometry(eyeR * pupil, 28, 20), new THREE.MeshPhysicalMaterial({ color: 0x14100d, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12 }));
  bead.castShadow = true;
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(eyeX * side, eyeY, eyeZ);
    const turn = new THREE.Group();
    turn.add(ball.clone());
    const dot = bead.clone();
    dot.scale.z = 0.3;
    dot.position.z = eyeR * 0.965;
    turn.add(dot);
    const top = new THREE.Group(), low = new THREE.Group();
    top.add(lid.clone());
    const under = lid.clone();
    under.rotation.z = Math.PI;
    low.add(under);
    // Outer corners hang a little, which makes the tired look.
    top.rotation.order = low.rotation.order = 'ZXY';
    eye.add(turn, top, low);
    head.add(eye);
    balls.push(turn); tops.push(top); lows.push(low);
  }
  // ---- eyebrows: thick sausages with tool lines
  const brows = [];
  for (const side of [-1, 1]) {
    const t = browThick;
    const shape = combed(sd.coil([[-0.115, -0.02, -0.02], [-0.05, 0.02, 0.012], [0.04, 0.026, 0.012], [0.13, -0.016, -0.035]], 0.042 * t, 0.028 * t), (x, y) => x * 0.8 + y * 0.9, { every: 0.045, deep: 0.013, seed: S(9) });
    const mesh = make(shape, [-0.23, -0.1, -0.1, 0.22, 0.1, 0.09], brow, { seed: S(10) + side, detail: D(150), lumps: 0.5, dents: 2, ao: 0.5 });
    if (side < 0) mesh.scale.x = -1;
    const holder = new THREE.Group();
    holder.add(mesh);
    const y = eyeY + eyeR * 1.2;
    holder.position.set(eyeX * side * 1.12, y, Math.max(front(face, eyeX * side, y), eyeZ + eyeR * 0.72) + 0.01);
    holder.rotation.x = -0.12;
    holder.userData.home = holder.position.clone();
    head.add(holder);
    brows.push(holder);
  }

  // ---- mouths: six pieces, only one is on the face at a time
  const mouthY = 0.165 * long;
  const lips = new THREE.Color(skinColour).lerp(new THREE.Color(blush), 0.55).multiplyScalar(0.88);
  const dark = 0x3a1414;
  const mouths = {};
  const hole = (w, h, { teeth = 0, tongue = 0, bend = 0 }) => {
    const g = new THREE.Group();
    const box = [-w - 0.05, -h - 0.06, -0.05, w + 0.05, h + 0.06, 0.06];
    const ring = (x, y, z) => { const by = y - bend * (x / w) ** 2 * h; const k = Math.hypot(x / w, by / h); const d = (k - 1) * Math.min(w, h) * (k < 1 ? 1 : 0.9); return Math.hypot(d, z * 0.9) - 0.021; };
    const flat = (x, y, z) => { const by = y - bend * (x / w) ** 2 * h; return Math.max((Math.hypot(x / w, by / h) - 1) * Math.min(w, h), Math.abs(z + 0.012) - 0.014); };
    g.add(make(flat, box, dark, { seed: S(20), detail: D(130), lumps: 0, dents: 0, ao: 0, shine: 0.7, prints: 0.2 }));
    g.add(make(ring, box, lips, { seed: S(21), detail: D(140), lumps: 0.35, dents: 1, ao: 0.4 }));
    const inside = (x, y, z) => { const by = y - bend * (x / w) ** 2 * h; return (Math.hypot(x / w, by / h) - 1) * Math.min(w, h) + 0.006; };
    if (teeth) g.add(make(intersect(sd.box(0, h * (1 - teeth) + bend * h * 0.2, 0.008, w, h * teeth, 0.016, 0.012), inside), box, 0xf6ecd4, { seed: S(22), detail: D(150), lumps: 0.2, dents: 0, ao: 0, shine: 0.8 }));
    if (tongue) g.add(make(intersect(sd.ellipsoid(0, -h * 0.85, 0.004, w * 0.72, h * 0.62, 0.026), inside), box, 0xcb5d5a, { seed: S(23), detail: D(140), lumps: 0.3, dents: 1, ao: 0 }));
    return g;
  };
  const line = (points, r) => { const g = new THREE.Group(); g.add(make(sd.coil(points, r), [-0.2, -0.08, -0.05, 0.2, 0.08, 0.05], darker(lips, 0.5), { seed: S(24), detail: D(150), lumps: 0.4, dents: 1, ao: 0 })); return g; };
  mouths.shut = line([[-0.1, 0.004, -0.014], [-0.04, -0.008, 0], [0.04, -0.008, 0], [0.1, 0.008, -0.014]], 0.013);
  mouths.small = hole(0.062, 0.026, { teeth: 0.5 });
  mouths.open = hole(0.085, 0.056, { teeth: 0.34, tongue: 1 });
  mouths.wide = hole(0.115, 0.074, { teeth: 0.3, tongue: 1, bend: 0.12 });
  mouths.round = hole(0.05, 0.058, { tongue: 0.6 });
  mouths.grin = hole(0.13, 0.045, { teeth: 0.55, bend: 0.75 });
  const mouthHome = new THREE.Group();
  stick(mouthHome, face, 0, mouthY, { sink: 0.004 });
  if (moustache) mouthHome.position.y -= 0.02;
  head.add(mouthHome);
  Object.values(mouths).forEach((m) => mouthHome.add(m));

  // ---- hair on the face
  if (moustache) {
    const side = (s) => sd.coil([[0.015 * s, 0, 0.012], [0.09 * s, -0.012, 0.012], [0.165 * s, -0.05, -0.03], [0.215 * s, -0.045, -0.085]], 0.056, 0.024);
    const f = combed(blend(0.02, side(1), side(-1)), (x, y) => y + Math.abs(x) * 0.4, { every: 0.038, deep: 0.013, seed: S(30) });
    const m = make(f, [-0.27, -0.13, -0.15, 0.27, 0.08, 0.08], moustache, { seed: S(30), detail: D(150), lumps: 0.5, dents: 2, ao: 0.6 });
    m.position.set(0, noseY - 0.105 * nose - 0.035, front(face, 0, noseY - 0.17) + 0.03);
    head.add(m);
  }
  if (beard) {
    const region = blend(0.08, sd.ellipsoid(0, 0.0, 0.06, 0.42 * wide, 0.25, 0.46), sd.ellipsoid(0.34 * wide, 0.26, 0.0, 0.11, 0.24, 0.19), sd.ellipsoid(-0.34 * wide, 0.26, 0.0, 0.11, 0.24, 0.19));
    const free = sd.ellipsoid(0, mouthY - 0.005, 0.42, 0.15, 0.085, 0.3);
    const chin = blend(0.1, skin(face, region, 0.05, 0.05), sd.ellipsoid(0, -0.05, 0.2, 0.2, 0.15, 0.15));
    const f = combed(carve(0.03, chin, free), (x, y) => x * 1.0 + noise3(x * 4, y * 4, 0, 5) * 0.03, { every: 0.04, deep: 0.018, seed: S(31) });
    head.add(make(f, [-0.55, -0.24, -0.25, 0.55, 0.52, 0.62], beard, { seed: S(31), detail: D(84), lumps: 0.6, dents: 2 }));
  }

  // ---- hair on the head
  if (hair) {
    const top = 1.05 * long;
    const cut = hairStyle === 'sides'
      ? union(sd.ellipsoid(0.36 * wide, 0.62 * long, -0.12, 0.17, 0.27, 0.32), sd.ellipsoid(-0.36 * wide, 0.62 * long, -0.12, 0.17, 0.27, 0.32), sd.ellipsoid(0, 0.55, -0.4, 0.42, 0.34, 0.16))
      : carve(0.05, sd.ellipsoid(0, top - 0.16, -0.12, 0.52, 0.36, 0.48), sd.ellipsoid(0, 0.66 * long, 0.52, 0.42, 0.24 * long, 0.42));
    const f = combed(skin(skull, cut, 0.055, 0.045), (x, y, z) => (hairStyle === 'sides' ? y * 0.9 + z * 0.35 : x + z * 0.25), { every: 0.045, deep: 0.02, seed: S(33) });
    head.add(make(f, [-0.56, 0.12, -0.6, 0.56, top + 0.12, 0.42], hair, { seed: S(33), detail: D(80), lumps: 0.8, dents: 3 }));
    if (hairStyle === 'bun') head.add(make(combed(sd.ellipsoid(0, top + 0.02, -0.18, 0.17, 0.15, 0.17), (x, y) => y + x * 0.6, { every: 0.045, deep: 0.018 }), [-0.22, top - 0.18, -0.4, 0.22, top + 0.22, 0.04], hair, { seed: S(34), detail: D(100) }));
  }

  // ---- hats
  if (hat) head.add(HATS[hat.kind]({ ...hat, skull, long, wide, S, D }));

  // ---- the body: a pear with a coat, flat strips for the collar and a row of buttons
  const body = new THREE.Group();
  const chest = blend(0.2, sd.ellipsoid(0, -0.78, -0.05, 0.52, 0.52, 0.36), sd.ellipsoid(0, -0.36, -0.07, 0.42, 0.18, 0.24));
  add(body, make(chest, [-0.62, -1.25, -0.48, 0.62, -0.1, 0.4], coat, { seed: S(40), detail: D(50), lumps: 1.3, dents: 7 }));
  const collar = (s) => {
    const strip = skin(chest, rotateZ(sd.box(0, 0, 0.3, 0.075, 0.3, 0.6, 0.03), 0.42 * s), 0.04, 0.03);
    return (x, y, z) => skin(chest, move(rotateZ(sd.box(0, 0, 0.3, 0.075, 0.27, 0.6, 0.03), 0.45 * s), 0.13 * s, -0.42, 0), 0.045, 0.03)(x, y, z);
  };
  add(body, make(union(collar(1), collar(-1)), [-0.5, -0.78, 0, 0.5, -0.1, 0.5], darker(coat, 1.22), { seed: S(41), detail: D(80), lumps: 0.6, dents: 3 }));
  add(body, make(skin(chest, sd.ellipsoid(0, -0.36, 0.3, 0.13, 0.26, 0.4), 0.022, 0.02), [-0.2, -0.7, 0, 0.2, -0.05, 0.45], shirt, { prints: 0, seed: S(42), detail: D(80), lumps: 0.5, dents: 2 }));
  if (buttons !== null) {
    [-0.72, -0.9].forEach((y, i) => { const b = make(carve(0.01, sd.cylinder(0, 0, 0, 0.042, 0.018, 0.012), union(sd.sphere(0.013, 0.02, 0, 0.009), sd.sphere(-0.013, 0.02, 0, 0.009))), [-0.05, -0.03, -0.05, 0.05, 0.03, 0.05], buttons, { seed: S(43) + i, detail: D(190), lumps: 0.3, dents: 0, ao: 0 }); const h = new THREE.Group(); b.rotation.x = Math.PI / 2; h.add(b); body.add(stick(h, chest, 0, y, { sink: -0.012 })); });
  }
  if (scarf) {
    const ring = combed((x, y, z) => { const q = Math.hypot(x / 1.02, (z + 0.03) / 0.95) - 0.225; return Math.hypot(q, (y + 0.17 + 0.1 * z) * 0.9) - 0.085; }, (x, y, z) => Math.atan2(x, z) * 0.23 + y * 0.35, { every: 0.05, deep: 0.013 });
    const tail = combed(op.move(rotateZ(sd.box(0, -0.2, 0, 0.075, 0.22, 0.035, 0.03), 0.16), 0.1, -0.18, 0.31), (x, y) => x, { every: 0.05, deep: 0.01 });
    add(body, make(blend(0.03, ring, tail), [-0.36, -0.66, -0.36, 0.36, -0.05, 0.4], scarf, { seed: S(45), detail: D(80), lumps: 0.8, dents: 4 }));
  }

  // ---- arms: an upper arm, a lower arm and a hand with four fat fingers. Each joint is a group you can turn.
  const arms = [-1, 1].map((side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(0.44 * side, -0.42, -0.04);
    shoulder.userData.home = shoulder.position.clone();
    shoulder.add(make(sd.capsule([0, 0, 0], [0, -0.42, 0], 0.145, 0.115), [-0.19, -0.56, -0.19, 0.19, 0.18, 0.19], coat, { seed: S(50) + side, detail: D(60), lumps: 1, dents: 4 }));
    const elbow = new THREE.Group();
    elbow.position.y = -0.42;
    elbow.add(make(blend(0.03, sd.capsule([0, 0, 0], [0, -0.34, 0], 0.115, 0.1), sd.torus(0, -0.35, 0, 0.085, 0.035)), [-0.16, -0.42, -0.16, 0.16, 0.14, 0.16], coat, { seed: S(52) + side, detail: D(70), lumps: 0.8, dents: 3 }));
    const wrist = new THREE.Group();
    wrist.position.y = -0.39;
    wrist.add(hand(side, false), hand(side, true));
    wrist.children[1].visible = false;
    elbow.add(wrist);
    shoulder.add(elbow);
    body.add(shoulder);
    return { shoulder, elbow, wrist, fist(on) { wrist.children[0].visible = !on; wrist.children[1].visible = on; } };
  });
  function hand(side, closed) {
    const s = side;
    const palm = sd.ellipsoid(0, -0.08, 0, 0.088, 0.1, 0.055);
    const fingers = closed
      ? [-0.06, -0.02, 0.02, 0.06].map((x, i) => sd.coil([[x, -0.12, 0.02], [x, -0.165, 0.07], [x, -0.115, 0.105], [x, -0.07, 0.085]], 0.03 - Math.abs(i - 1.5) * 0.001))
      : [-0.066, -0.022, 0.022, 0.066].map((x, i) => sd.capsule([x * 0.95, -0.14, 0], [x * 1.45, -0.255 + Math.abs(i - 1.5) * 0.014, 0.02], 0.032, 0.029));
    const thumb = closed ? sd.capsule([0.07 * -s, -0.05, 0.03], [0.0, -0.1, 0.115], 0.036, 0.031) : sd.capsule([0.06 * -s, -0.05, 0.01], [0.135 * -s, -0.13, 0.04], 0.036, 0.031);
    return make(blend(0.022, palm, sd.capsule([0, 0.06, 0], [0, -0.04, 0], 0.062, 0.066), ...fingers, thumb), [-0.2, -0.32, -0.09, 0.2, 0.12, 0.17], 0, {
      seed: S(56) + s + (closed ? 5 : 0), detail: D(96), lumps: 0.5, dents: 3, paint: tones(skinColour, [{ at: [0, -0.24, 0.04], size: 0.13, colour: blush, much: 0.35 }]),
    });
  }

  root.add(body, head);
  let shown = 'shut';
  const me = {
    root, head, body, arms, brows, mouths,
    // where the eyes look: x to the side, y up, both -1..1. cross: how much each eye goes its own way.
    look(x, y, cross = 0.12) { balls.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.set(-y * 0.55 - 0.03 * s * cross * 4, x * 0.62 + s * cross, 0); }); },
    // how open the eyes are: 0 is shut, 0.55 the tired look of this style, 1 is wide awake
    lids(open, low = 0.5, slant = 0.13) {
      balls.forEach((b) => { b.children[1].visible = open > 0.14; });
      tops.forEach((g, i) => g.rotation.set(0.36 - open * 1.25, 0, (i ? -1 : 1) * slant * (1 - open * 0.5)));
      lows.forEach((g) => g.rotation.set(open < 0.12 ? 0.42 : 0.5 + 0.5 * (1 - low), 0, 0));
    },
    // eyebrows: up in world units, tilt: + is worried (inner ends up), - is angry
    brow(up = 0, tilt = 0, odd = 0) { brows.forEach((b, i) => { const s = i ? 1 : -1; b.position.y = b.userData.home.y + up + odd * s; b.rotation.z = -tilt * s; }); },
    mouth(name) { shown = name; for (const [key, m] of Object.entries(mouths)) m.visible = key === name; },
    get says() { return shown; },
    // The mouth for the loudness of the voice (0..1). pose: the number of the pose; a mouth stays for two poses.
    talk(loud, pose) {
      if (loud < 0.12) return me.mouth('shut');
      const n = Math.floor(hash(Math.floor(pose / 2), seed) * 3);
      me.mouth(loud < 0.34 ? ['small', 'round', 'small'][n] : loud < 0.68 ? ['open', 'small', 'round'][n] : ['wide', 'open', 'wide'][n]);
    },
    // Blinks: two poses shut, then back. at: the seconds of every blink. Returns how open the eyes are.
    blink(t, open, at, poses = 12) {
      for (const b of at) { const p = Math.floor((t - b) * poses + 1e-6); if (p === 0) return open * 0.35; if (p === 1) return 0; if (p === 2) return open * 0.5; }
      return open;
    },
    // Puts a hand at a point (in the space of the person): the arm bends by itself. side: 0 is his right hand.
    grab(side, target, out = 0.7) {
      const { shoulder, elbow } = arms[side], [a, b] = [0.42, 0.47], down = new THREE.Vector3(0, -1, 0);
      const from = shoulder.userData.home, way = new THREE.Vector3(...target).sub(from), far = way.length(); way.normalize();
      shoulder.position.copy(from).addScaledVector(way, Math.min(0.2, Math.max(0, far - (a + b) * 0.995)));
      const d = Math.min(way.copy(new THREE.Vector3(...target)).sub(shoulder.position).length(), (a + b) * 0.995); way.normalize();
      const cos = Math.min(1, (a * a + d * d - b * b) / (2 * a * d));
      const bend = new THREE.Vector3((side ? 1 : -1) * out, -1, -0.2).addScaledVector(way, -new THREE.Vector3((side ? 1 : -1) * out, -1, -0.2).dot(way)).normalize();
      const joint = way.clone().multiplyScalar(a * cos).addScaledVector(bend, a * Math.sqrt(1 - cos * cos));
      shoulder.quaternion.setFromUnitVectors(down, joint.clone().normalize());
      elbow.quaternion.setFromUnitVectors(down, way.clone().multiplyScalar(d).sub(joint).normalize()).premultiply(shoulder.quaternion.clone().invert());
    },
    // Arms down, hands open.
    rest() { arms.forEach((a) => { a.shoulder.position.copy(a.shoulder.userData.home); a.shoulder.rotation.set(0, 0, 0); a.elbow.rotation.set(0, 0, 0); a.wrist.rotation.set(0, 0, 0); a.fist(false); }); },
    squash(s) { root.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); },
  };
  me.look(0, 0); me.lids(0.55); me.brow(); me.mouth('shut');
  return me;
}

// Hats take the shape of the skull, so they sit on every head.
const HATS = {
  // A flat cap with a short stiff front.
  cap({ colour = 0x6d5a45, skull, long, S, D }) {
    const g = new THREE.Group();
    const top = 1.03 * long;
    const dome = blend(0.05, sd.ellipsoid(0, top + 0.03, -0.05, 0.45, 0.19, 0.46), sd.cylinder(0, top - 0.06, -0.03, 0.4, 0.06, 0.045));
    const cloth = combed(dome, (x, y, z) => Math.atan2(x, z + 0.05) * 0.3, { every: 0.235, deep: 0.02, seed: S(60) });
    g.add(make(cloth, [-0.56, top - 0.17, -0.58, 0.56, top + 0.28, 0.5], colour, { seed: S(60), detail: D(64), lumps: 1.1, dents: 6 }));
    const front1 = intersect(sd.ellipsoid(0, top - 0.13, 0.2, 0.34, 0.045, 0.32), (x, y, z) => 0.16 - z);
    g.add(make(front1, [-0.42, top - 0.22, 0.1, 0.42, top - 0.04, 0.64], darker(colour, 0.82), { seed: S(61), detail: D(76), lumps: 0.7, dents: 3 }));
    const button = make(sd.sphere(0, top + 0.215, -0.05, 0.04), [-0.06, top + 0.14, -0.12, 0.06, top + 0.28, 0.02], darker(colour, 0.82), { seed: S(62), detail: D(130), lumps: 0.3 });
    g.add(button);
    return g;
  },
  // A long night cap that falls over to one side, with a ball at the end.
  night({ colour = 0xb7433c, trim = 0xf2e6cf, side = 1, skull, long, S, D }) {
    const g = new THREE.Group();
    const top = long;
    const cone = sd.coil([[0, top, -0.05], [0.03 * side, top + 0.14, -0.08], [0.18 * side, top + 0.25, -0.08], [0.38 * side, top + 0.2, -0.04], [0.5 * side, top + 0.0, 0.02]], 0.36, 0.06);
    const f = combed(blend(0.05, cone, sd.ellipsoid(0, top - 0.02, -0.04, 0.4, 0.2, 0.4)), (x, y, z) => y - 0.2 * x * side, { every: 0.12, deep: 0.017, seed: S(63) });
    g.add(make(f, [-0.5, top - 0.14, -0.5, 0.62, top + 0.66, 0.42].map((v, i) => (side < 0 && (i === 0 || i === 3) ? (i === 0 ? -0.62 : 0.5) : v)), colour, { seed: S(63), detail: D(62), lumps: 1.1, dents: 6 }));
    const band = (x, y, z) => { const q = Math.hypot(x / 1.03, (z + 0.035)) - 0.375; return Math.hypot(q, (y - top + 0.1 + 0.07 * z) * 0.85) - 0.066; };
    g.add(make(combed(band, (x, y, z) => Math.atan2(x, z) * 0.38 + y * 0.2, { every: 0.055, deep: 0.013 }), [-0.5, top - 0.24, -0.5, 0.5, top + 0.02, 0.46], trim, { seed: S(64), detail: D(72), lumps: 0.8, dents: 4 }));
    const ball = make(sd.sphere(0, 0, 0, 0.1), [-0.12, -0.12, -0.12, 0.12, 0.12, 0.12], trim, { seed: S(65), detail: D(110), lumps: 1.6, dents: 4 });
    ball.position.set(0.53 * side, top - 0.1, 0.05);
    g.add(ball);
    return g;
  },
  // A long strip of cloth wound round the head.
  wrap({ colour = 0xd9a13b, tall = 0.3, long, S, D }) {
    const g = new THREE.Group();
    const top = 0.99 * long;
    const turns = [];
    for (let i = 0; i <= 70; i++) { const k = i / 70, a = k * Math.PI * 2 * 3.4, r = 0.41 - 0.19 * k; turns.push([Math.sin(a) * r, top - 0.07 + k * tall + Math.sin(a) * 0.035, Math.cos(a) * r - 0.03]); }
    const f = combed(sd.coil(turns, 0.092, 0.075), (x, y, z) => y + Math.atan2(x, z) * 0.02, { every: 0.05, deep: 0.013 });
    g.add(make(union(f, sd.ellipsoid(0, top + 0.02, -0.03, 0.36, 0.26, 0.36)), [-0.56, top - 0.24, -0.58, 0.56, top + 0.42, 0.52], colour, { seed: S(66), detail: D(66), lumps: 0.8, dents: 5 }));
    return g;
  },
};
