import { H, paint, room, say, span, THREE, TURN, wave } from './stage.js';

const FONT = '800 $ Gabarito, sans-serif';
const soft = (color, more) =>
  paint(color, { roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.35, sheen: 0.4, ...more });

// A round head with big eyes on a small body.
function figure({ add, scene }, { skin, shirt, hair }) {
  const all = new THREE.Group();
  scene.add(all);
  const head = new THREE.Group();
  head.position.y = 2.15;
  all.add(head);
  const ball = add(new THREE.SphereGeometry(1.25, 64, 48), skin, [0, 0, 0], head);
  ball.scale.set(1.04, 1, 0.98);
  const eyes = [-0.45, 0.45].map((x) => {
    const eye = new THREE.Group();
    eye.position.set(x, 0.1, 1.06);
    eye.rotation.y = x * 0.62;
    head.add(eye);
    add(
      new THREE.SphereGeometry(0.34, 32, 24),
      paint('#ffffff', { roughness: 0.15, clearcoat: 1 }),
      [0, 0, 0],
      eye,
    ).scale.z = 0.45;
    const pupil = new THREE.Group();
    eye.add(pupil);
    add(
      new THREE.SphereGeometry(0.19, 32, 24),
      paint('#24140c', { roughness: 0.1, clearcoat: 1 }),
      [0, 0, 0.1],
      pupil,
    ).scale.z = 0.4;
    add(
      new THREE.SphereGeometry(0.06, 16, 12),
      new THREE.MeshBasicMaterial({ color: '#fff' }),
      [0.07, 0.08, 0.18],
      pupil,
    );
    return { eye, pupil };
  });
  for (const x of [-1, 1]) {
    const brow = add(new THREE.CapsuleGeometry(0.055, 0.34, 6, 12), hair, [x * 0.46, 0.62, 1.07], head);
    brow.rotation.set(-0.35, 0, Math.PI / 2 - x * 0.16);
    add(new THREE.SphereGeometry(0.17, 24, 16), soft('#ff8d7a'), [x * 0.78, -0.3, 0.9], head).scale.set(1, 0.7, 0.35);
    add(new THREE.SphereGeometry(0.24, 24, 16), skin, [x * 1.27, 0, 0], head);
  }
  add(new THREE.SphereGeometry(0.13, 24, 16), skin, [0, -0.13, 1.25], head);
  const mouth = add(
    new THREE.SphereGeometry(0.24, 32, 24),
    paint('#5a1420', { roughness: 0.5 }),
    [0, -0.52, 1.03],
    head,
  );
  const cap = add(new THREE.SphereGeometry(1.31, 64, 32, 0, TURN, 0, 1.12), hair, [0, 0.07, -0.08], head);
  cap.rotation.x = -0.32;
  for (const [x, y, z, r] of [
    [0.1, 1.36, 0.3, 0.32],
    [-0.35, 1.3, 0.35, 0.27],
    [0.48, 1.22, 0.36, 0.25],
  ])
    add(new THREE.SphereGeometry(r, 24, 16), hair, [x, y, z], head);
  add(new THREE.CapsuleGeometry(0.72, 0.75, 12, 32), shirt, [0, 0.15, 0], all);
  const arms = [-1, 1].map((x) => {
    const arm = new THREE.Group();
    arm.position.set(x * 0.72, 0.62, 0.08);
    all.add(arm);
    add(new THREE.CapsuleGeometry(0.19, 0.72, 8, 20), shirt, [0, -0.45, 0], arm);
    add(new THREE.SphereGeometry(0.25, 24, 16), skin, [0, -1.0, 0], arm);
    return arm;
  });
  return { all, head, eyes, mouth, arms };
}

// Someone yawns in a room at night.
function yawn() {
  const set = room({
    background: '#150b33',
    fog: ['#150b33', 12, 26],
    from: [0, 1.7, 12],
    to: [0, 1.0, 0],
    fov: 38,
    shine: 0.32,
  });
  const { add, light, show, camera } = set;
  light('SpotLight', '#ffd9b0', 100, [3.5, 6.5, 6], { castShadow: true, angle: 0.6, penumbra: 0.8 });
  light('PointLight', '#ff3fa4', 55, [-4.4, 2.8, 0.4]);
  light('PointLight', '#22c7ff', 60, [4.4, 1.6, -1]);
  light('AmbientLight', '#6a55c8', 0.9);
  add(new THREE.PlaneGeometry(30, 16), paint('#3a2480', { roughness: 0.8 }), [0, 4, -3.4]);
  add(new THREE.PlaneGeometry(30, 20), paint('#2b1a63', { roughness: 0.35 }), [0, -1.35, 2]).rotation.x = -Math.PI / 2;
  const tube = (color, points) => {
    const line = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p)),
      true,
      'catmullrom',
      0.05,
    );
    add(
      new THREE.TubeGeometry(line, 200, 0.07, 10, true),
      new THREE.MeshBasicMaterial({ color }),
      [0, 0, -3.2],
    ).castShadow = false;
  };
  tube('#ff6dbd', [
    [-3.1, 3.2, 0],
    [-1.4, 3.2, 0],
    [-1.4, 5.4, 0],
    [-3.1, 5.4, 0],
  ]);
  tube(
    '#6fe3ff',
    Array.from({ length: 16 }, (_, i) => [
      2.1 + Math.cos((i / 16) * TURN) * 0.95,
      4.5 + Math.sin((i / 16) * TURN) * 0.95,
      0,
    ]),
  );
  add(new THREE.CapsuleGeometry(0.85, 5, 12, 32), soft('#e8486b'), [0, -0.55, -1.15]).rotation.z = Math.PI / 2;
  add(new THREE.CapsuleGeometry(0.75, 5, 12, 32), soft('#c93159'), [0, 0.75, -1.75]).rotation.z = Math.PI / 2;
  for (const x of [-3.05, 3.05]) add(new THREE.CapsuleGeometry(0.6, 1, 12, 32), soft('#d63c62'), [x, 0, -0.75]);
  const who = figure(set, { skin: soft('#ffbf94'), shirt: soft('#ffcf3f'), hair: soft('#3b2220', { roughness: 0.6 }) });
  return (pen, t) => {
    const open = span(t, 1, 1.9) * (1 - span(t, 3.2, 3.9));
    const blink = Math.max(open * 0.86, ...[0.5, 4.2].map((at) => 1 - Math.min(1, Math.abs(t - at) / 0.09)));
    who.eyes.forEach(({ eye, pupil }) => {
      eye.scale.y = 1 - blink * 0.92;
      pupil.position.x = wave(t, 1) * 0.06 * (1 - open);
    });
    who.mouth.scale.set(0.75 + open * 0.55, 0.22 + open * 1.55, 0.6);
    who.mouth.position.y = -0.52 - open * 0.12;
    who.head.rotation.set(-open * 0.24, wave(t) * 0.12 * (1 - open), wave(t, 1, 0.2) * 0.06);
    who.all.position.y = wave(t, 2) * 0.03;
    who.arms[0].rotation.set(-open * 0.2, 0, -0.35 - open * 2.1);
    who.arms[1].rotation.set(-open * 2.45, 0, 0.32 - open * 0.75);
    camera.position.z = 12 - span(t, 0, 4.5) * 0.8;
    show(pen);
    say(pen, ['Did you just', ['yawn too?', '#ffdf3d']], { font: FONT, size: 92, y: H * 0.81, edge: '#1a0d3d' });
  };
}

// A chick that tries to fly.
function chick() {
  const { add, light, show, scene, camera } = room({
    background: '#8fd8ff',
    fog: ['#b5e6ff', 18, 42],
    from: [0, 2.2, 14],
    to: [0, 1.35, 0],
    fov: 38,
    shine: 0.4,
  });
  light('DirectionalLight', '#fff1cf', 1.9, [5, 9, 7], { castShadow: true });
  light('HemisphereLight', '#d9f3ff', 0.8, null, { groundColor: new THREE.Color('#79c257') });
  const hill = (x, y, z, r, color) =>
    add(new THREE.SphereGeometry(r, 64, 48), soft(color, { roughness: 0.75, clearcoat: 0 }), [x, y, z]);
  hill(0, -9, 0, 9, '#8ed65c');
  hill(-8, -7.5, -9, 10, '#6fc458');
  hill(9, -8, -12, 11.5, '#58b45c');
  for (const [x, y, z, s] of [
    [-4.6, 6.8, -9, 1.2],
    [4.6, 5.3, -8, 1],
  ])
    for (const [dx, r] of [
      [-0.95, 0.75],
      [0, 1.1],
      [1.05, 0.8],
    ])
      add(new THREE.SphereGeometry(r * s, 32, 24), soft('#ffffff', { roughness: 0.9, clearcoat: 0 }), [
        x + dx * s,
        y,
        z,
      ]).castShadow = false;
  for (const [x, z, color] of [
    [-2.7, 1.2, '#ff7aa8'],
    [2.5, 1.7, '#ffffff'],
    [-1.7, 2.8, '#ffd84a'],
    [3.1, 0, '#ff7aa8'],
    [1.5, 3.1, '#ff9d5c'],
  ]) {
    const y = Math.sqrt(81 - x * x - z * z) - 9;
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 8), soft('#3f9a3a'), [x, y + 0.22, z]);
    for (let i = 0; i < 6; i++)
      add(new THREE.SphereGeometry(0.12, 16, 12), soft(color), [
        x + Math.cos((i / 6) * TURN) * 0.15,
        y + 0.5 + Math.sin((i / 6) * TURN) * 0.15,
        z,
      ]);
    add(new THREE.SphereGeometry(0.1, 16, 12), soft('#ffbf2e'), [x, y + 0.5, z + 0.06]);
  }
  const bird = new THREE.Group();
  scene.add(bird);
  const yellow = soft('#ffd23a', { roughness: 0.55 });
  const orange = soft('#ff8a2b');
  add(new THREE.SphereGeometry(1.35, 64, 48), yellow, [0, 1.45, 0], bird).scale.set(1.02, 0.98, 0.95);
  add(new THREE.SphereGeometry(0.95, 48, 32), soft('#fff0b0', { roughness: 0.6 }), [0, 1.12, 0.52], bird).scale.set(
    0.95,
    0.85,
    0.9,
  );
  const eyes = [-0.47, 0.47].map((x) => {
    const eye = new THREE.Group();
    eye.position.set(x, 1.86, 1.1);
    bird.add(eye);
    add(
      new THREE.SphereGeometry(0.21, 32, 24),
      paint('#1f130b', { roughness: 0.08, clearcoat: 1 }),
      [0, 0, 0],
      eye,
    ).scale.z = 0.5;
    add(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff' }), [0.07, 0.08, 0.1], eye);
    add(new THREE.SphereGeometry(0.17, 24, 16), soft('#ff9f7a'), [x * 0.72, -0.36, -0.04], eye).scale.set(
      1,
      0.65,
      0.35,
    );
    return eye;
  });
  const beak = add(new THREE.ConeGeometry(0.2, 0.42, 24), orange, [0, 1.62, 1.42], bird);
  beak.rotation.x = Math.PI / 2;
  for (const [x, lean] of [
    [-0.12, 0.5],
    [0.05, 0],
    [0.2, -0.5],
  ])
    add(new THREE.CapsuleGeometry(0.07, 0.3, 6, 12), yellow, [x, 2.86, 0], bird).rotation.z = lean;
  const wings = [-1, 1].map((x) => {
    const wing = new THREE.Group();
    wing.position.set(x * 1.18, 1.65, 0);
    bird.add(wing);
    add(new THREE.SphereGeometry(0.62, 32, 24), soft('#ffc021'), [x * 0.3, -0.28, 0], wing).scale.set(0.55, 1, 0.75);
    return wing;
  });
  for (const x of [-0.42, 0.42])
    add(new THREE.SphereGeometry(0.26, 24, 16), orange, [x, 0.1, 0.38], bird).scale.set(1, 0.4, 1.5);
  return (pen, t) => {
    const beat = (t % 1.5) / 1.5;
    const jump = Math.max(0, Math.sin(Math.min(1, Math.max(0, (beat - 0.18) / 0.6)) * Math.PI));
    const press = Math.max(0, 1 - Math.abs(beat - 0.12) / 0.12) + Math.max(0, 1 - Math.abs(beat - 0.84) / 0.1);
    bird.position.y = jump * 1.5;
    bird.scale.set(1 + press * 0.09, 1 - press * 0.13, 1 + press * 0.09);
    bird.rotation.set(0, wave(t) * 0.35, wave(t, 2) * 0.05);
    wings.forEach((wing, i) => (wing.rotation.z = (i ? 1 : -1) * (0.15 + jump * (1.1 + Math.sin(t * 40) * 0.45))));
    eyes.forEach((eye) => (eye.scale.y = 1 - 0.9 * Math.max(0, 1 - Math.abs(t - 2.95) / 0.09)));
    camera.position.x = wave(t) * 0.7;
    camera.lookAt(0, 1.35, 0);
    show(pen);
    say(pen, ['Almost', ['got it!', '#ffe14d']], { font: FONT, size: 100, y: H * 0.81, edge: '#1d5a2a' });
  };
}
export const scenes = [yawn, chick];
