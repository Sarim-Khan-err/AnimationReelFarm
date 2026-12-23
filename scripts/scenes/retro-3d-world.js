import { H, paint, room, say, THREE, TURN, W, wave } from './stage.js';

const FONT = '$ Silkscreen, monospace';
function checks(a, b, times) {
  const canvas = new OffscreenCanvas(64, 64);
  const pen = canvas.getContext('2d');
  pen.fillStyle = a;
  pen.fillRect(0, 0, 64, 64);
  pen.fillStyle = b;
  pen.fillRect(0, 0, 32, 32);
  pen.fillRect(32, 32, 32, 32);
  const cloth = new THREE.CanvasTexture(canvas);
  cloth.wrapS = cloth.wrapT = THREE.RepeatWrapping;
  cloth.repeat.set(times, times);
  cloth.magFilter = THREE.NearestFilter;
  cloth.colorSpace = THREE.SRGBColorSpace;
  return cloth;
}
const menu = (pen, lines, y, size = 60) => say(pen, lines, { font: FONT, size, y, shade: 'rgba(0,0,0,.9)' });

// Three shiny things to choose from.
function choose() {
  const { scene, camera, add, light, show } = room({
    background: '#16060d',
    fog: ['#16060d', 18, 40],
    from: [0, 3, 16.5],
    to: [0, 0.9, 0],
    fov: 42,
    shine: 0.9,
    pixels: 288,
  });
  light('DirectionalLight', '#fff2dd', 1.5, [3, 8, 6], { castShadow: true });
  const floor = add(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ map: checks('#1a1a22', '#e9e2d2', 15), roughness: 0.18, metalness: 0.2 }),
    [0, -1.6, 0],
  );
  floor.rotation.x = -Math.PI / 2;
  const red = paint('#a3122a', { roughness: 0.8 });
  for (let i = -9; i <= 9; i++) add(new THREE.CylinderGeometry(0.55, 0.62, 16, 8), red, [i * 0.95, 4, -7]);
  const gold = (color) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: 0.12, flatShading: true });
  const things = [
    add(new THREE.OctahedronGeometry(0.95), gold('#39e6c4'), [-2.35, 1, 0]),
    add(new THREE.TorusKnotGeometry(0.62, 0.23, 48, 6), gold('#ffc53a'), [0, 1, 0]),
    add(new THREE.IcosahedronGeometry(0.92), gold('#c36bff'), [2.35, 1, 0]),
  ];
  for (const { position } of things) {
    add(new THREE.CylinderGeometry(0.75, 0.95, 1, 10), paint('#3a3346', { roughness: 0.3, flatShading: true }), [
      position.x,
      -1.1,
      0,
    ]);
  }
  const hand = add(new THREE.ConeGeometry(0.28, 0.55, 4), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  hand.rotation.x = Math.PI;
  return (pen, t) => {
    const on = Math.min(2, Math.floor(t / 1.5));
    things.forEach((thing, i) => {
      thing.rotation.set(0.3, (t / 4.5) * TURN * (i === on ? 2 : 1), 0);
      thing.scale.setScalar(i === on ? 1.2 : 0.92);
      thing.position.y = 1 + wave(t, 2, i / 3) * 0.12;
    });
    hand.position.set(things[on].position.x, 2.75 + Math.abs(wave(t, 6)) * 0.16, 0);
    camera.position.x = wave(t) * 0.6;
    camera.lookAt(0, 0.9, 0);
    show(pen);
    menu(pen, ['CHOOSE ONE'], H * 0.17, 82);
    menu(pen, [[['SHIELD', 'LUCK', 'TIME'][on], ['#5ff5d8', '#ffd35c', '#dda0ff'][on]]], H * 0.73, 74);
    menu(pen, ['PRESS START'], H * 0.84, 38);
  };
}

// The first level of a game that never came out.
function island() {
  const { scene, camera, add, light, show } = room({
    background: '#7ec6e8',
    fog: ['#9ed6ee', 16, 46],
    from: [0, 5, 15],
    fov: 42,
    shine: 0,
    pixels: 264,
  });
  light('HemisphereLight', '#dff4ff', 1.8, null, { groundColor: new THREE.Color('#5a7f45') });
  light('DirectionalLight', '#fff0c4', 3, [7, 10, 5], { castShadow: true });
  const flat = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true });
  const sea = add(
    new THREE.PlaneGeometry(140, 140, 50, 50),
    new THREE.MeshPhongMaterial({ color: '#1f7fc4', flatShading: true, shininess: 90 }),
    [0, -0.9, 0],
  );
  sea.rotation.x = -Math.PI / 2;
  const still = sea.geometry.attributes.position.array.slice();
  add(new THREE.CylinderGeometry(5.2, 6.4, 1.2, 14), flat('#ecd592'), [0, -0.7, 0]);
  add(new THREE.CylinderGeometry(4, 5, 1.1, 12), flat('#5fae48'), [0, 0.1, 0]);
  add(new THREE.ConeGeometry(2.4, 2.6, 7), flat('#4c9440'), [-1.8, 1.4, -1.6]);
  for (let i = 0; i < 6; i++) {
    add(new THREE.CylinderGeometry(0.95 - i * 0.09, 1.02 - i * 0.09, 0.86, 10), flat(i % 2 ? '#f4f1e6' : '#d8413c'), [
      1.3,
      1 + i * 0.85,
      -0.4,
    ]);
  }
  add(
    new THREE.CylinderGeometry(0.62, 0.62, 0.7, 8),
    new THREE.MeshBasicMaterial({ color: '#fff3a8' }),
    [1.3, 6.1, -0.4],
  );
  add(new THREE.ConeGeometry(0.85, 0.8, 8), flat('#a92c2c'), [1.3, 6.85, -0.4]);
  for (const [x, z, tall] of [
    [-2.6, 1.7, 1.7],
    [-0.6, 2.5, 1.35],
    [3, 1.6, 1.5],
    [-3.4, -0.2, 1.4],
  ]) {
    add(new THREE.CylinderGeometry(0.1, 0.16, tall, 5), flat('#8a5a34'), [x, 0.6 + tall / 2, z]);
    for (let i = 0; i < 5; i++) {
      const leaf = add(new THREE.ConeGeometry(0.24, 1.25, 4), flat('#3f9a3a'), [
        x + Math.cos((i / 5) * TURN) * 0.5,
        0.62 + tall,
        z + Math.sin((i / 5) * TURN) * 0.5,
      ]);
      leaf.rotation.set(Math.sin((i / 5) * TURN) * 1.75, 0, -Math.cos((i / 5) * TURN) * 1.75);
    }
  }
  const coins = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * TURN;
    const coin = add(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 12), flat('#ffd23d'), [
      Math.cos(a) * 3.5,
      1.5,
      Math.sin(a) * 3.5,
    ]);
    coin.rotation.z = Math.PI / 2;
    return coin;
  });
  for (const [x, y, z, s] of [
    [-9, 9, -16, 1.6],
    [7, 11, -20, 2],
    [1, 13, -24, 1.5],
  ])
    for (const [dx, r] of [
      [-1.1, 0.8],
      [0, 1.2],
      [1.2, 0.9],
    ])
      add(new THREE.IcosahedronGeometry(r * s), flat('#ffffff'), [x + dx * s, y, z]).castShadow = false;
  return (pen, t) => {
    const now = sea.geometry.attributes.position;
    for (let i = 0; i < now.count; i++)
      now.array[i * 3 + 2] =
        still[i * 3 + 2] +
        Math.sin(still[i * 3] * 0.7 + (t / 4.5) * TURN * 2) * 0.22 +
        Math.cos(still[i * 3 + 1] * 0.9 + (t / 4.5) * TURN) * 0.2;
    now.needsUpdate = true;
    const a = 0.35 + wave(t) * 0.42;
    camera.position.set(Math.sin(a) * 17, 6.2 + wave(t, 1, 0.25) * 0.8, Math.cos(a) * 17);
    camera.lookAt(0, 2.6, 0);
    coins.forEach((coin, i) => {
      coin.rotation.y = (t / 4.5) * TURN * 3 + i;
      coin.position.y = 1.55 + wave(t, 2, i / 7) * 0.14;
    });
    show(pen);
    pen.fillStyle = 'rgba(8,20,48,.62)';
    pen.fillRect(48, 116, W - 96, 104);
    say(pen, ['LIGHTHOUSE BAY'], { font: FONT, size: 46, y: 166, align: 'left', x: 84 });
    say(pen, [['7', '#ffd23d']], { font: FONT, size: 56, y: 166, align: 'right', x: W - 84 });
    menu(pen, ['LEVEL 1', ['FIND THE COINS', '#ffe26b']], H * 0.83, 62);
  };
}
export const scenes = [island, choose];
