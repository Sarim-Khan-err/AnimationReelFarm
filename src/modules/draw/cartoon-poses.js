// Where the arms, legs and head of the Cartoon character are, for each of the nine poses.
// In:  a pose and the time in seconds. Out: plain numbers, always the same ones for the same moment.
// stageAt also says where she stands in a scene and which way she faces.
// Points count from the middle of the feet, y goes up as it gets smaller, and she faces right.
// An arm is [elbow x, elbow y, hand x, hand y]. Drawn as a soft curve, so the lengths need not match.
import { inside } from './safe.js';

const REST = {
  lean: 0, // degrees, the whole upper body around the hip
  low: 0, // how far the hip sinks
  shoulders: 0, // up
  turn: 0, // to the side, which brings the shoulders and the hips together
  head: [0, 0, 0], // forward, down, and tilt in degrees
  arms: [
    [-104, -226, -112, -158],
    [104, -226, 112, -158],
  ],
  hands: ['rest', 'rest'],
  over: [1, 1], // 0 behind the body, 1 before it, 2 before the face
  feet: [
    [-50, 0, 0],
    [48, 0, 0],
  ], // x, height, and tilt in degrees
  gaze: [0.35, 0],
  lids: 0, // 1 is shut
};
const POSES = {
  stand: {},
  think: {
    lean: -2,
    head: [4, 2, 5],
    arms: [
      [-116, -206, 22, -204],
      [128, -214, 62, -306],
    ],
    hands: ['fist', 'chin'],
    over: [1, 2],
    gaze: [0.6, -1],
  },
  point: {
    lean: 3,
    head: [6, 0, 2],
    arms: [
      [-140, -226, -84, -178],
      [128, -262, 184, -326],
    ],
    hands: ['fist', 'point'],
    over: [1, 2],
    gaze: [1, -0.35],
  },
  present: {
    lean: -4,
    head: [0, -2, -3],
    arms: [
      [-120, -216, -153, -240],
      [126, -256, 172, -338],
    ],
    hands: ['open', 'open'],
    over: [1, 2],
    gaze: [0.7, -0.1],
  },
  celebrate: {
    head: [0, -6, 0],
    arms: [
      [-134, -340, -150, -474],
      [134, -340, 150, -474],
    ],
    hands: ['open', 'open'],
    over: [0, 0],
    gaze: [0.2, -0.5],
  },
  shrug: {
    shoulders: 20,
    head: [-4, 12, -8],
    arms: [
      [-112, -204, -160, -276],
      [112, -204, 160, -276],
    ],
    hands: ['open', 'open'],
    gaze: [-0.6, -0.8],
  },
  tired: {
    lean: 9,
    low: 16,
    shoulders: -14,
    head: [18, 28, 9],
    arms: [
      [-82, -190, -62, -114],
      [102, -190, 104, -110],
    ],
    gaze: [0.2, 0.9],
    lids: 0.45,
  },
  push: {
    lean: 17,
    low: 20,
    head: [6, 4, -8],
    turn: 0.5,
    arms: [
      [70, -290, 176, -314],
      [92, -214, 168, -240],
    ],
    hands: ['palm', 'palm'],
    over: [0, 1],
    feet: [
      [-124, 0, 16],
      [44, 0, 0],
    ],
    gaze: [1, 0.2],
  },
  walk: { lean: 5, turn: 0.65, head: [4, 0, -2], over: [0, 1], gaze: [0.8, 0] },
};

export function poseAt(name, t) {
  const p = structuredClone({ ...REST, ...(POSES[name] ?? {}) });
  const breath = Math.sin(t * 2.6);
  p.hop = 0;
  p.head[1] -= breath * 2;
  p.head[2] += Math.sin(t * 1.9) * 1.6;
  for (const arm of p.arms) arm[3] -= breath * 3;
  if (name === 'walk') {
    [0, Math.PI].forEach((half, i) => {
      const a = t * 11 + half;
      const lift = Math.max(0, -Math.sin(a)); // a foot is in the air only while it goes forward
      p.feet[i] = [Math.cos(a) * 58, lift * 36, lift * 24];
      const swing = -Math.cos(a); // against the foot on the same side
      p.arms[i] = [swing * 62 - 14, -216, swing * 118 + 8, -178 - swing * 26];
    });
    p.hop = Math.abs(Math.sin(t * 11)) * 9;
  }
  if (name === 'celebrate') {
    const up = Math.abs(Math.sin(t * 5));
    p.hop = up * 62;
    p.low = 12 * (1 - up) ** 2;
    p.arms[0][2] -= Math.sin(t * 10) * 8;
    p.arms[1][2] += Math.sin(t * 10) * 8;
    p.feet = [
      [-46, -up * 8, up * 24],
      [46, up * 14, up * 24],
    ];
  }
  if (name === 'shrug') for (const arm of p.arms) arm[3] -= Math.sin(t * 3.4) * 8;
  if (name === 'point') p.arms[1][2] += Math.sin(t * 4) * 6;
  if (name === 'present') p.arms[1][3] += Math.sin(t * 3) * 8;
  if (name === 'push') p.lean += Math.sin(t * 9) * 1.6;
  if (name === 'tired') p.head[1] += Math.sin(t * 1.3) * 5;
  return p;
}

const mix = (a, b, k) => {
  if (typeof a === 'number') return a * (1 - k) + b * k; // exactly b at the end
  if (Array.isArray(a)) return a.map((v, i) => mix(v, b[i], k));
  return b;
};
// Between two poses. What cannot be half, a hand or what lies before what, is already the new one.
const between = (a, b, k) => ({
  ...Object.fromEntries(Object.keys(b).map((n) => [n, mix(a[n], b[n], k)])),
  over: b.over,
});

const WALK = 0.7; // seconds. She walks at the start of a scene when she stood somewhere else before
const HALF = 206; // how far her hands reach to each side
const ZOOM = 1.1; // the closest the camera comes. It also moves 20 to the side
const place = (x) => 540 + inside(x - 540, HALF + 20 / ZOOM, 540 / ZOOM);
const ease = (k) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;

// was: the pose of the scene before. from, to: where she stood and where she goes. local: seconds since the scene began.
export function stageAt(name, { t, local, was, from, to }) {
  const [x0, x1] = [place(from), place(to)];
  const facing = x1 > 540 ? -1 : 1; // towards the middle, where the pictures are
  const now = poseAt(name, t);
  if (x0 === x1) return { x: x1, dir: facing, pose: between(poseAt(was, t), now, ease(local / 0.45)) };
  const walk = poseAt('walk', t);
  if (local >= WALK) return { x: x1, dir: facing, pose: between(walk, now, ease((local - WALK) / 0.35)) };
  return {
    x: x0 + ((x1 - x0) * local) / WALK,
    dir: x1 > x0 ? 1 : -1,
    pose: between(poseAt(was, t), walk, ease(local / 0.2)),
  };
}
