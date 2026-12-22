// How the 3D characters move. The movements inside the KayKit models carry the body. Where they are too small to read
// on a phone, the arms, the back and the head are turned further here. The faces cannot change, so a feeling
// shows in the body, the head and the tempo.
import * as THREE from 'three';
import { finish } from './materials.js';
import { clamp, easeOut } from './maths.js';

// Which way the upper and the lower arm point: [outwards, up, forwards].
// `near` is the arm on the side of the picture, `far` is the other one.
const HANGING = [
  [0.25, -0.95, 0.1],
  [0.1, -0.95, 0.3],
];
const POSES = {
  stand: { clip: 'Idle' },
  think: {
    clip: 'Idle',
    near: () => [
      [0.3, -0.62, 0.72],
      [-0.42, 0.75, 0.5],
    ],
    far: () => [
      [0.35, -0.85, 0.4],
      [-0.9, 0.15, 0.42],
    ],
    head: (t) => [-0.04, 0, 0.16 + Math.sin(t * 1.4) * 0.05],
  },
  point: {
    clip: 'Spellcast_Shoot',
    once: true,
    near: (t) => [
      [0.92, 0.12 + Math.sin(t * 3) * 0.05, 0.36],
      [0.92, 0.3 + Math.sin(t * 3) * 0.05, 0.28],
    ],
    far: () => [
      [0.7, -0.7, -0.15],
      [-0.55, -0.55, 0.62],
    ],
    head: () => [0, 0.22, 0],
  },
  present: {
    clip: 'Spellcast_Raise',
    once: true,
    near: (t) => [
      [0.86, -0.22 + Math.sin(t * 2.4) * 0.05, 0.45],
      [0.74, 0.55, 0.4],
    ],
    head: () => [-0.05, 0, 0],
  },
  celebrate: {
    clip: 'Cheer',
    near: (t) => [
      [0.72, 0.55 + Math.sin(t * 9) * 0.15, 0.2],
      [0.45 + Math.sin(t * 9) * 0.25, 0.88, 0.15],
    ],
    head: (t) => [-0.12, 0, Math.sin(t * 4.5) * 0.08],
    hop: (t) => Math.abs(Math.sin(t * 5)) * 0.2,
  },
  shrug: {
    clip: 'Idle',
    near: (t) => [
      [0.62, -0.62 + lift(t) * 0.22, 0.42],
      [0.88, 0.1 + lift(t) * 0.45, 0.42],
    ],
    head: (t) => [0, 0, 0.2 * lift(t)],
    hop: (t) => 0.03 * lift(t),
  },
  tired: {
    clip: 'Sit_Floor_Idle',
    before: 'Sit_Floor_Down',
    back: 0.04,
    head: (t) => [Math.sin(t * 1.2) * 0.04 - 0.04, 0, 0],
  },
  push: {
    clip: 'Walking_A',
    tempo: 0.7,
    turn: 0.85,
    back: 0.34,
    near: (t) => [
      [0.12, 0.05 + Math.sin(t * 8) * 0.04, 1],
      [-0.05, 0.12, 1],
    ],
    head: () => [0.05, 0, 0],
  },
  walk: { clip: 'Walking_A' },
};
// Up twice, and then it stays up.
const lift = (t) => (t < 1.1 ? Math.abs(Math.sin((t * Math.PI) / 0.74)) : 1) * 0.9 + 0.1;

// The hats hide the face as soon as the head goes down, so the back bends and the head stays up.
// back: how far the back leans forwards. head: [down, to the side, tilted]. hop: how far the feet leave the floor.
const FEELINGS = {
  neutral: { head: (t) => [Math.sin(t * 1.3) * 0.03, Math.sin(t * 0.8) * 0.08, 0] },
  happy: {
    tempo: 1.3,
    back: -0.07,
    head: (t) => [-0.08, 0, Math.sin(t * 5) * 0.09],
    hop: (t) => Math.abs(Math.sin(t * 5)) * 0.06,
  },
  sad: { tempo: 0.5, back: 0.2, head: (t) => [-0.16, Math.sin(t * 1.6) * 0.16, 0.13], arms: () => HANGING },
  surprised: {
    tempo: 1.6,
    back: -0.16,
    head: (t) => [-0.16 + 0.08 * clamp(t), 0, 0],
    hop: (t) => Math.sin(clamp(t / 0.42) * Math.PI) * 0.34,
    arms: () => [
      [0.75, -0.25, 0.5],
      [0.12, 0.9, 0.42],
    ],
  },
  angry: {
    clip: 'Unarmed_Idle',
    tempo: 1.8,
    back: 0.24,
    head: (t) => [-0.24, Math.sin(t * 23) * 0.045, 0],
    arms: (t) => [
      [0.62, -0.75, 0.15],
      [-0.1, -0.4 + Math.sin(t * 23) * 0.06, 0.9],
    ],
  },
};

// Puts a loaded character on the stage.
export function enter(stage, gltf, kind) {
  const mixer = new THREE.AnimationMixer(gltf.scene);
  const actions = Object.fromEntries(gltf.animations.map((c) => [c.name, mixer.clipAction(c)]));
  const box = new THREE.Box3().setFromObject(gltf.scene);
  gltf.scene.scale.setScalar(2.25 / (box.max.y - box.min.y));
  finish(gltf.scene, kind);
  const holder = new THREE.Group();
  holder.add(gltf.scene);
  stage.scene.add(holder);
  const bones = {};
  gltf.scene.traverse((o) => (bones[o.name] = o));
  const rest = Object.values(bones).map((o) => [o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
  return { holder, mixer, actions, bones, rest };
}

// Where the middle of the head is now.
export const headOf = (hero) => hero.bones.head.localToWorld(new THREE.Vector3(0, 0.45, 0));

const UP = new THREE.Vector3(0, 1, 0);
const inverseOf = (object) => object.getWorldQuaternion(new THREE.Quaternion()).invert();
// Turns a bone by three angles, as seen from the front of the character.
function turn(hero, name, [x, y, z]) {
  const bone = hero.bones[name];
  const view = inverseOf(hero.holder).multiply(bone.parent.getWorldQuaternion(new THREE.Quaternion()));
  const by = new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
  bone.quaternion.premultiply(view.clone().invert().multiply(by).multiply(view));
}
// Points a bone in a direction, as seen from the front of the character. amount: 0 to 1.
function aim(hero, name, direction, amount) {
  const bone = hero.bones[name];
  const now = bone.getWorldQuaternion(new THREE.Quaternion());
  const wanted = new THREE.Vector3(...direction).normalize();
  wanted.applyQuaternion(hero.holder.getWorldQuaternion(new THREE.Quaternion()));
  const by = new THREE.Quaternion().setFromUnitVectors(UP.clone().applyQuaternion(now), wanted);
  now.premultiply(new THREE.Quaternion().slerp(by, amount));
  bone.quaternion.copy(inverseOf(bone.parent).multiply(now));
}

// Shows the character at one moment. time: seconds in this pose. side: where the picture is, -1, 0 or 1.
// above: the picture is over the head. mouth: how far it is open, 0 to 1.
export function play(hero, { pose, emotion, time, side = 0, above = false, mouth = 0 }) {
  const now = POSES[pose] ?? POSES.stand;
  const feeling = FEELINGS[emotion] ?? FEELINGS.neutral;
  const t = Math.max(0, time);
  const amount = easeOut(t / 0.35);
  hero.mixer.stopAllAction();
  for (const [o, position, quaternion, scale] of hero.rest) {
    o.position.copy(position);
    o.quaternion.copy(quaternion);
    o.scale.copy(scale);
  }
  clips(hero, now, feeling, t);
  hero.mixer.update(0);

  hero.holder.position.y += (now.hop ? now.hop(t) : (feeling.hop?.(t) ?? 0)) * amount;
  hero.holder.rotation.y += (now.turn ?? 0) * (side || 1) * amount;
  hero.holder.scale.y *= 1 + mouth * 0.012;
  hero.holder.updateWorldMatrix(true, true);
  turn(hero, 'spine', [((now.back ?? 0) + (feeling.back ?? 0)) * amount, 0, 0]);
  const heads = [now.head?.(t) ?? [0, 0, 0], feeling.head(t)];
  const [down, aside, tilt] = [0, 1, 2].map((i) => (heads[0][i] + heads[1][i]) * amount);
  turn(hero, 'head', [
    down + mouth * 0.07,
    aside * (heads[0][1] ? side || 1 : 1),
    tilt * (heads[0][2] ? -(side || 1) : 1),
  ]);

  if (pose === 'walk') return;
  const near = now.near ?? (now.clip === 'Idle' ? feeling.arms : undefined);
  if (!near) return;
  for (const [letter, out] of [
    ['l', 1],
    ['r', -1],
  ]) {
    const arm = out === (side || 1) ? near : (now.far ?? near);
    let [upper, lower] = arm(t);
    if (above && pose === 'present')
      [upper, lower] = [
        [0.72, 0.35, 0.4],
        [0.3, 0.92, 0.25],
      ];
    aim(hero, `upperarm${letter}`, [upper[0] * out, upper[1], upper[2]], amount);
    aim(hero, `lowerarm${letter}`, [lower[0] * out, lower[1], lower[2]], amount);
  }
}

// The movements that come with the model.
function clips(hero, now, feeling, t) {
  const show = (name, at, weight) => {
    const action = hero.actions[name];
    if (weight <= 0) return;
    action.reset().play();
    action.setEffectiveWeight(weight);
    action.time = Math.min(at, action.getClip().duration - 0.001);
  };
  const length = (name) => hero.actions[name].getClip().duration;
  const calm = feeling.clip ?? 'Idle';
  const tempo = (now.tempo ?? 1) * (feeling.tempo ?? 1);
  const idle = (weight) => show(calm, (t * tempo) % length(calm), weight);
  if (now.clip === 'Idle') return idle(1);
  if (now.clip === 'Walking_A') return show(now.clip, (t * (now.tempo ?? 1)) % length(now.clip), 1);
  if (now.before && t < length(now.before)) return show(now.before, t, 1);
  if (now.before) return show(now.clip, ((t - length(now.before)) * tempo) % length(now.clip), 1);
  const k = now.once ? clamp((length(now.clip) - t) / 0.25) : 1;
  const w = Math.min(k, clamp(t / 0.2));
  show(now.clip, now.once ? t : t % length(now.clip), w);
  idle(1 - w);
}
