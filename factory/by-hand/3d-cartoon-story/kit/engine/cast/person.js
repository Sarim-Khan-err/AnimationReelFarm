// One person for every story: a big ball of a head, a small body like a bean, soft arms and legs.
// It stands on y = 0, looks along +z and is about 2 units tall. The head is a little less than half of that: the bigger the
// head, the easier the feeling reads on a phone.
import * as THREE from 'three';
import { feel, makeFace } from './face.js';
import { form, isLook, op, sd, shade } from './look.js';

const { blend, carve, intersect, move, skin: patch, union } = op;
const HIP = 0.62, CHEST = 1.0, NECK = 1.13, SHOULDER = [0.215, 1.0, 0], UPPER = 0.24, LOWER = 0.25, THIGH = 0.29, SHIN = 0.27;

// skin, hair, top, trousers, shoes: colours. wear: 'hoodie', 'shirt', 'dress' or 'robe'. hairStyle: 'spikes', 'bun', 'bob', 'cap', 'scarf' or
// null. face: 'glow', 'dots', 'big' or null (no face at all).
export function person({
  skin = 0x2b3473, hair = null, hairStyle = 'spikes', top = 0xff8a3c, trousers = 0x2a2f45, shoes = 0xf4efe6, sole = 0xffffff, wear = 'hoodie', face = 'glow',
  eyes = {}, head = [1, 0.96, 0.94], belt = 0xd9b25a, scale = 1, shine = 0.85, cloth = 0.12,
} = {}) {
  const root = new THREE.Group(), hips = new THREE.Group(), chest = new THREE.Group(), skull = new THREE.Group();
  root.scale.setScalar(scale);
  hips.position.y = HIP; chest.position.y = 0.1; skull.position.y = NECK - HIP - 0.1;
  const robe = wear === 'robe';
  const skinOf = { shine }, clothOf = { shine: cloth };

  // ---- the head: the middle of the ball is 0.4 above the neck
  const R = 0.43;
  const ballShape = blend(0.05, sd.ellipsoid(0, 0.4, 0, R * head[0], R * head[1], R * head[2]), ...(robe ? [] : [sd.sphere(R * head[0] * 0.99, 0.37, -0.01, 0.075), sd.sphere(-R * head[0] * 0.99, 0.37, -0.01, 0.075)]));
  const ballMesh = form(ballShape, [-0.56, -0.08, -0.5, 0.56, 0.88, 0.5], skin, { detail: 60, ...skinOf });
  ballMesh.geometry.translate(0, -0.4, 0); ballMesh.position.y = 0.4;
  skull.add(ballMesh);
  const picture = face && makeFace(ballMesh.geometry, face, { skin, night: isLook('night'), ...eyes });
  if (picture) ballMesh.add(picture.mesh);
  if (hair !== null) skull.add(...HAIR[hairStyle](hair, R, head));

  // ---- the body
  if (robe) {
    // A long robe that falls in folds, a thin belt, wide sleeves.
    const cone = op.folds(blend(0.1, sd.cone(0, -HIP + 0.01, 0, 0.36, 0.17, 1.02, 0.05), sd.ellipsoid(0, CHEST - HIP - 0.03, 0, 0.23, 0.16, 0.17)), [1, 0, 0.6], 0.15, 0.02, 3);
    hips.add(form(cone, [-0.45, -HIP, -0.42, 0.45, 0.62, 0.42], top, { detail: 46, ...clothOf }));
    const ring = (x, y, z) => { const q = Math.hypot(x, z) - 0.232; return Math.hypot(q, y - 0.13 + 0.05 * z) - 0.024; };
    hips.add(form(ring, [-0.3, 0.05, -0.3, 0.3, 0.22, 0.3], belt, { detail: 90, shine: 0.6, metal: 0.3 }));
  } else {
    const long = wear === 'dress' ? 0.24 : 0;
    const bean = blend(0.12, sd.ellipsoid(0, 0.02, 0, 0.215, 0.17, 0.17), sd.ellipsoid(0, 0.3, 0, 0.225, 0.19, 0.165));
    const upper = wear === 'dress' ? blend(0.08, bean, sd.cone(0, -long - 0.02, 0, 0.31, 0.17, 0.42, 0.04)) : bean;
    hips.add(form(intersect(upper, (x, y) => -0.05 - long - y), [-0.36, -0.06 - long, -0.36, 0.36, 0.52, 0.36], top, { detail: 60, ...clothOf }));
    if (wear !== 'dress') {
      hips.add(form(blend(0.05, sd.ellipsoid(0, -0.03, 0, 0.206, 0.15, 0.162), sd.capsule([0.1, -0.05, 0], [0.1, -0.14, 0], 0.105), sd.capsule([-0.1, -0.05, 0], [-0.1, -0.14, 0], 0.105)), [-0.27, -0.27, -0.22, 0.27, 0.12, 0.22], trousers, { detail: 60, ...clothOf }));
      hips.add(form((x, y, z) => { const q = Math.hypot(x / 1.24, z) - 0.158; return Math.hypot(q, (y + 0.045) * 0.75) - 0.034; }, [-0.3, -0.12, -0.24, 0.3, 0.03, 0.24], shade(top, 0.86), { detail: 80, ...clothOf }));
    }
    if (wear === 'hoodie') {
      chest.add(form((x, y, z) => { const q = Math.hypot(x / 1.12, (z + 0.03) / 1.0) - 0.155; return Math.hypot(q, (y - 0.345 + z * 0.24) * 0.85) - 0.07; }, [-0.31, 0.17, -0.31, 0.31, 0.52, 0.27], shade(top, 0.93), { detail: 70, ...clothOf }));
      hips.add(form(patch(bean, op.scale(sd.box(0, 0.09, 0.2, 0.12, 0.075, 0.2, 0.035), 1, 1, 1), 0.02, 0.02), [-0.17, -0.03, 0, 0.17, 0.2, 0.28], shade(top, 0.93), { detail: 90, ...clothOf }));
      for (const s of [-1, 1]) chest.add(form(sd.coil([[0.055 * s, 0.32, 0.19], [0.062 * s, 0.24, 0.208], [0.06 * s, 0.17, 0.2]], 0.011), [-0.1, 0.14, 0.15, 0.1, 0.35, 0.24], 0xf6efe0, { detail: 170, line: 0.4 }));
    }
    if (wear === 'shirt') chest.add(form((x, y, z) => { const q = Math.hypot(x / 1.05, z) - 0.13; return Math.hypot(q, (y - 0.34 + z * 0.2) * 0.9) - 0.03; }, [-0.2, 0.24, -0.2, 0.2, 0.44, 0.2], shade(top, 1.15), { detail: 90, ...clothOf }));
  }

  // ---- arms. Each joint is a group: turn arms[0].shoulder, .elbow, .wrist. 0 is the right hand of the person (left in the picture).
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group(), elbow = new THREE.Group(), wrist = new THREE.Group();
    shoulder.position.set(SHOULDER[0] * s, SHOULDER[1] - HIP - 0.1, 0);
    const wide = robe ? 1.25 : 1;
    shoulder.add(form(sd.capsule([0, 0, 0], [0, -UPPER, 0], 0.083 * wide, 0.074 * wide), [-0.13, -UPPER - 0.12, -0.13, 0.13, 0.13, 0.13], top, { detail: 64, ...clothOf }));
    elbow.position.y = -UPPER;
    elbow.add(form(robe ? sd.cone(0, -LOWER + 0.03, 0, 0.125, 0.075, 0.3, 0.02) : blend(0.02, sd.capsule([0, 0, 0], [0, -LOWER + 0.05, 0], 0.074, 0.066), (x, y, z) => Math.hypot(Math.hypot(x, z) - 0.055, y + LOWER - 0.045) - 0.026), [-0.14, -LOWER - 0.03, -0.14, 0.14, 0.1, 0.14], top, { detail: 74, ...clothOf }));
    wrist.position.y = -LOWER;
    const palm = sd.ellipsoid(0, -0.055, 0, 0.062, 0.07, 0.045);
    const spread = [-0.04, 0, 0.04].map((x) => sd.capsule([x, -0.09, 0], [x * 1.55, -0.158, 0.012], 0.026, 0.024));
    const closed = [-0.04, 0, 0.04].map((x) => sd.coil([[x, -0.09, 0.012], [x, -0.12, 0.05], [x, -0.075, 0.072]], 0.026));
    const thumb = sd.capsule([-0.045 * s, -0.04, 0.012], [-0.085 * s, -0.095, 0.035], 0.026, 0.023), tucked = sd.capsule([-0.045 * s, -0.04, 0.02], [0, -0.07, 0.085], 0.026, 0.023);
    const point = [sd.capsule([-0.03 * s, -0.09, 0], [-0.03 * s, -0.19, 0], 0.026, 0.024), closed[1], closed[2 * (s < 0 ? 0 : 1)]];
    const hands = [[...spread, thumb], [...closed, tucked], [...point, tucked]].map((fingers) => form(blend(0.018, palm, sd.capsule([0, 0.03, 0], [0, -0.02, 0], 0.046), ...fingers), [-0.13, -0.23, -0.08, 0.13, 0.09, 0.13], skin, { detail: 110, ...skinOf }));
    wrist.add(...hands);
    elbow.add(wrist); shoulder.add(elbow); chest.add(shoulder);
    return { shoulder, elbow, wrist, hold: 0, hand(name = 'open') { hands.forEach((h, i) => { h.visible = i === ['open', 'fist', 'point'].indexOf(name); }); } };
  });

  // ---- legs
  const legs = [-1, 1].map((s) => {
    const hip = new THREE.Group(), knee = new THREE.Group(), foot = new THREE.Group();
    hip.position.set(0.1 * s, -0.06, 0);
    const bare = wear === 'dress' ? skin : trousers;
    if (!robe) {
      hip.add(form(sd.capsule([0, 0, 0], [0, -THIGH, 0], 0.092, 0.076), [-0.12, -THIGH - 0.1, -0.12, 0.12, 0.12, 0.12], bare, { detail: 64, ...clothOf }));
      knee.add(form(sd.capsule([0, 0, 0], [0, -SHIN + 0.08, 0], 0.076, 0.07), [-0.12, -SHIN - 0.02, -0.12, 0.12, 0.1, 0.12], bare, { detail: 64, ...clothOf }));
    }
    knee.position.y = -THIGH; foot.position.y = -SHIN + 0.07;
    const shoe = blend(0.04, sd.ellipsoid(0, -0.002, 0.055, 0.082, 0.07, 0.135), sd.sphere(0, 0.012, -0.03, 0.078));
    foot.add(form(intersect(shoe, (x, y) => -0.045 - y), [-0.11, -0.05, -0.14, 0.11, 0.1, 0.22], shoes, { detail: 90, shine: 0.5 }), form(intersect(move(op.inflate(shoe, 0.012), 0, -0.012, 0), sd.box(0, -0.052, 0.04, 0.2, 0.02, 0.3, 0.008)), [-0.12, -0.08, -0.15, 0.12, -0.02, 0.23], sole, { detail: 100, shine: 0.4 }));
    knee.add(foot); hip.add(knee); hips.add(hip);
    return { hip, knee, foot };
  });

  chest.add(skull); hips.add(chest); root.add(hips);
  const me = {
    root, hips, chest, head: skull, arms, legs,
    // Everything back to standing. Call it first on every picture, then set the pose.
    rest() {
      for (const g of [hips, chest, skull]) { g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1); }
      hips.position.set(0, HIP, 0); root.scale.setScalar(scale); root.rotation.set(0, 0, 0);
      arms.forEach((a, i) => { const s = i ? 1 : -1; a.shoulder.rotation.set(0, 0, 0.16 * s); a.shoulder.position.set(SHOULDER[0] * s, SHOULDER[1] - HIP - 0.1, 0); a.elbow.rotation.set(-0.18, 0, 0); a.wrist.rotation.set(0, 0, 0); a.hand('open'); });
      legs.forEach((l) => { l.hip.rotation.set(0, 0, 0); l.knee.rotation.set(0, 0, 0); l.foot.rotation.set(0, 0, 0); });
    },
    // Breathing and a little sway: a person who stands still still moves.
    alive(t, much = 1) { const b = Math.sin(t * 2.1); chest.scale.set(1 + 0.008 * b * much, 1 + 0.012 * b * much, 1 + 0.01 * b * much); hips.position.y += 0.004 * b * much; skull.rotation.z += 0.018 * Math.sin(t * 1.3) * much; },
    // steps: how many steps have been taken (2 is one left and one right). A step is a third of a second when walking.
    walk(steps, { long = 0.62, bounce = 0.045, arms: swing = 0.6, lean = 0.05 } = {}) {
      const f = steps * Math.PI, s = Math.sin(f);
      legs.forEach((l, i) => { const a = i ? -s : s, up = Math.max(0, i ? -Math.cos(f) : Math.cos(f)); l.hip.rotation.x = -a * long * 0.75; l.knee.rotation.x = 0.1 + up * 0.95 + Math.max(0, -a) * 0.2; l.foot.rotation.x = -l.hip.rotation.x * 0.35 - up * 0.2; });
      arms.forEach((a, i) => { const k = i ? s : -s; a.shoulder.rotation.x = -k * swing; a.elbow.rotation.x = -0.35 - Math.max(0, k) * 0.45; });
      hips.position.y += Math.abs(Math.cos(f)) * bounce - bounce * 0.7; hips.rotation.y = s * 0.12; chest.rotation.y = -s * 0.2; hips.rotation.x = lean;
      skull.rotation.x = -lean + Math.cos(f * 2 - 0.6) * 0.035; skull.rotation.y = s * 0.06; skull.rotation.z = s * 0.035;
    },
    // Puts a hand at a point in the world. The arm bends by itself. side 0: his right hand.
    reach(side, point, { out = 0.8, hand = 'open' } = {}) {
      const a = arms[side], s = side ? 1 : -1, down = new THREE.Vector3(0, -1, 0);
      root.updateMatrixWorld(true);
      const goal = chest.worldToLocal(new THREE.Vector3(...point)), from = a.shoulder.position, len = [UPPER, LOWER + 0.05];
      const way = goal.clone().sub(from), d = Math.min(way.length(), (len[0] + len[1]) * 0.998); way.normalize();
      const cos = THREE.MathUtils.clamp((len[0] ** 2 + d * d - len[1] ** 2) / (2 * len[0] * d), -1, 1);
      const pole = new THREE.Vector3(s * out, -1, -0.35); pole.addScaledVector(way, -pole.dot(way)).normalize();
      const joint = way.clone().multiplyScalar(len[0] * cos).addScaledVector(pole, len[0] * Math.sqrt(1 - cos * cos));
      a.shoulder.quaternion.setFromUnitVectors(down, joint.clone().normalize());
      a.elbow.quaternion.setFromUnitVectors(down, way.multiplyScalar(d).sub(joint).normalize()).premultiply(a.shoulder.quaternion.clone().invert());
      a.hand(hand);
    },
    squash(k) { root.scale.set(scale / Math.sqrt(k), scale * k, scale / Math.sqrt(k)); },
    // feelings: [[seconds, 'calm'], [seconds, 'shocked', {...}]]. loud: 0..1 opens the mouth for the voice.
    feel(t, feelings, { loud = 0, blinks = [] } = {}) {
      if (!picture) return;
      const f = feel(t, feelings, { blinks });
      if (loud > 0.08) { f.gap = Math.max(f.gap * 0.4, 0.12 + loud * 0.75); f.o = Math.max(f.o, 0); }
      picture.draw(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, Math.round(v * 200) / 200])));
    },
  };
  me.rest();
  picture?.draw(feel(0, [[0, 'calm']]));
  return me;
}

const HAIR = {
  spikes(colour, R, [w, h, d]) {
    const cap = carve(0.03, sd.ellipsoid(0, 0.42, -0.02, R * w * 1.06, R * h * 1.05, R * d * 1.06), sd.ellipsoid(0, 0.27, 0.42, 0.5, 0.36, 0.5));
    const tips = [[-0.3, 0.72, 0.2, -0.42, 0.9, 0.3], [-0.12, 0.8, 0.24, -0.16, 1.02, 0.36], [0.08, 0.82, 0.24, 0.12, 1.04, 0.36], [0.26, 0.74, 0.22, 0.4, 0.93, 0.3], [0, 0.8, 0, 0.02, 1.03, 0.02], [-0.3, 0.72, -0.1, -0.44, 0.9, -0.14], [0.3, 0.72, -0.1, 0.44, 0.9, -0.14], [0, 0.72, -0.28, 0.02, 0.92, -0.42], [0.36, 0.5, -0.2, 0.52, 0.58, -0.28], [-0.36, 0.5, -0.2, -0.52, 0.58, -0.28], [0, 0.42, -0.4, 0, 0.44, -0.56]].map(([a, b, c, e, f, g]) => sd.capsule([a, b, c], [e, f, g], 0.13, 0.018));
    return [form(blend(0.05, cap, ...tips), [-0.6, 0.08, -0.62, 0.6, 1.1, 0.5], colour, { detail: 56, shine: 0.35 })];
  },
  bob(colour, R, [w, h, d]) {
    const cap = carve(0.03, blend(0.06, sd.ellipsoid(0, 0.43, -0.03, R * w * 1.1, R * h * 1.08, R * d * 1.1), sd.ellipsoid(0.36, 0.2, -0.04, 0.12, 0.24, 0.2), sd.ellipsoid(-0.36, 0.2, -0.04, 0.12, 0.24, 0.2)), sd.ellipsoid(0, 0.28, 0.44, 0.42, 0.33, 0.44));
    return [form(cap, [-0.56, -0.12, -0.56, 0.56, 0.96, 0.5], colour, { detail: 56, shine: 0.45 })];
  },
  bun(colour, R, size) { return [...HAIR.bob(colour, R, size).slice(0, 0), form(carve(0.03, sd.ellipsoid(0, 0.43, -0.03, R * size[0] * 1.06, R * size[1] * 1.05, R * size[2] * 1.08), sd.ellipsoid(0, 0.26, 0.42, 0.6, 0.38, 0.5)), [-0.54, 0.0, -0.54, 0.54, 0.94, 0.44], colour, { detail: 56, shine: 0.45 }), form(sd.sphere(0, 0.93, -0.12, 0.15), [-0.18, 0.74, -0.3, 0.18, 1.12, 0.06], colour, { shine: 0.45 })]; },
  cap(colour, R, [w, h, d]) {
    const dome = intersect(sd.ellipsoid(0, 0.42, -0.01, R * w * 1.07, R * h * 1.08, R * d * 1.07), (x, y, z) => 0.5 - 0.12 * z - y), front = intersect(sd.ellipsoid(0, 0.5, 0.4, 0.27, 0.035, 0.27), (x, y, z) => 0.25 - z);
    return [form(dome, [-0.54, 0.4, -0.52, 0.54, 0.96, 0.52], colour, { detail: 60, shine: 0.2 }), form(front, [-0.32, 0.4, 0.2, 0.32, 0.58, 0.72], shade(colour, 0.8), { detail: 70, shine: 0.2 })];
  },
  // A cloth over the head that falls on the shoulders, with a band. For people without a face.
  scarf(colour, R, [w, h, d]) {
    const cloth = op.folds(carve(0.04, blend(0.1, sd.ellipsoid(0, 0.42, -0.03, R * w * 1.09, R * h * 1.08, R * d * 1.1), sd.cone(0, -0.16, -0.08, 0.42, 0.24, 0.62, 0.05)), union(sd.ellipsoid(0, 0.33, 0.46, 0.28, 0.4, 0.32), sd.box(0, -0.3, 0.42, 0.5, 0.34, 0.32, 0.05))), [1, 0, 0.5], 0.13, 0.014, 2);
    const band = (x, y, z) => { const q = Math.hypot(x / w, (z + 0.03) / d) - R * 1.07; return Math.hypot(q, y - 0.63 - 0.12 * z) - 0.03; };
    return [form(cloth, [-0.56, -0.18, -0.6, 0.56, 0.95, 0.5], colour, { detail: 56, shine: 0.05 }), form(band, [-0.54, 0.5, -0.56, 0.54, 0.78, 0.52], 0x3a2a20, { detail: 66, shine: 0.1 })];
  },
};
