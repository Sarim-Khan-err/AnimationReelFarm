// Small signs of a feeling around the head of a 3D character, because the KayKit faces cannot change:
// a mark for a surprise, a rain cloud for sadness and steam for anger.
import * as THREE from 'three';
import { plain, skin } from './materials.js';
import { back, clamp, easeOut } from './maths.js';
import { model } from './objects.js';

const MAKE = {
  surprised(stage, kind) {
    const paint = skin(plain('#FFC93C'), kind);
    return [-0.42, 0, 0.42].map((lean) => {
      const dash = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.2, 6, 12), paint);
      dash.userData.lean = lean;
      return dash;
    });
  },
  sad(stage, kind) {
    const drop = new THREE.SphereGeometry(0.045, 12, 10).scale(1, 1.9, 1);
    const water = skin(plain('#4FA8FF'), kind);
    return [model(stage, 'cloud_small', 0.66, kind), ...Array.from({ length: 6 }, () => new THREE.Mesh(drop, water))];
  },
  angry: (stage, kind) => Array.from({ length: 6 }, () => model(stage, 'cloud_small', 0.34, kind)),
};

// each one: (part, number, seconds, side). side: where there is room, -1 or 1
const MOVE = {
  surprised(dash, n, t, side) {
    const k = back(t / 0.3);
    const a = side * -0.85 + dash.userData.lean;
    const r = 0.82 + 0.06 * Math.sin(t * 9);
    dash.position.set(-Math.sin(a) * r, Math.cos(a) * r, 0.1);
    dash.rotation.z = a;
    dash.scale.setScalar(Math.max(0.001, k));
  },
  sad(part, n, t) {
    if (!n) {
      part.position.set(Math.sin(t * 1.1) * 0.06, 0.72, -0.1);
      return part.scale.setScalar(Math.max(0.001, back(t / 0.5)));
    }
    const k = (t * 1.3 + n * 0.37) % 1;
    part.position.set((((n * 5) % 7) / 6 - 0.5) * 0.5, 0.74 - k * 0.42, 0.14);
    part.scale.setScalar(t < 0.5 ? 0.001 : Math.sin(k * Math.PI));
  },
  angry(puff, n, t) {
    const k = (t * 1.1 + Math.floor(n / 2) / 3) % 1;
    const out = n % 2 ? 1 : -1;
    puff.position.set(out * (0.4 + easeOut(k) * 0.4), 0.2 + k * 0.4, 0);
    puff.scale.setScalar(Math.max(0.001, Math.sin(k * Math.PI) * (0.6 + k) * clamp(t * 3)));
  },
};

// head: where the head is. side: the side of the head with room for a mark. t: seconds in this scene.
export function signs(stage, kind, emotion, head, side, t) {
  stage.signs ??= new Map();
  stage.signs.forEach((group) => (group.visible = false));
  if (!MAKE[emotion] || t <= 0) return;
  const key = `${kind}/${emotion}`;
  if (!stage.signs.has(key)) {
    const group = new THREE.Group();
    group.add(...MAKE[emotion](stage, kind).filter(Boolean));
    group.traverse((o) => (o.castShadow = o.receiveShadow = false));
    stage.scene.add(group);
    stage.signs.set(key, group);
  }
  const group = stage.signs.get(key);
  group.visible = true;
  group.position.copy(head);
  group.children.forEach((part, n) => MOVE[emotion](part, n, t, side));
}
