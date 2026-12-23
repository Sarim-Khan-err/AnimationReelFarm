import { dice, fill, H, LOOP, mix, paint, room, say, span, THREE, TURN, vignette, W, wave } from './stage.js';

const FONT = '500 $ Georgia, serif';
const roll = dice(77);
const motes = Array.from({ length: 120 }, () => [roll(), roll(), roll(), roll()]);
function dust(pen, t, colour, most) {
  for (const [a, b, c, d] of motes) {
    const x = (a + 0.02 * wave(t, 1, d)) * W;
    const y = (((b - t / LOOP) % 1) + 1) % 1;
    const r = mix(1.2, c > 0.93 ? 13 : 4, c);
    pen.fillStyle = `rgba(${colour},${most * d * Math.sin(y * Math.PI) * (r > 6 ? 0.35 : 1)})`;
    pen.beginPath();
    pen.arc(x, y * H * 0.8, r, 0, TURN);
    pen.fill();
  }
}

// The last king on the board, in one beam of light.
function king() {
  const { scene, camera, add, light, show } = room({
    background: '#060504',
    fog: ['#060504', 9, 24],
    from: [0, 2.6, 11],
    to: [0, 1.7, 0],
    fov: 34,
    shine: 0.05,
    exposure: 1.15,
  });
  const beam = light('SpotLight', '#ffd7a0', 520, [2.6, 9.5, 2.2], { castShadow: true, angle: 0.36, penumbra: 0.75 });
  beam.target.position.set(0, 0, 0);
  light('PointLight', '#3d64ff', 22, [-5, 3.2, -4]);
  light('PointLight', '#ff8f3d', 3.5, [3, 1, 5]);
  const tiles = [
    paint('#e6d3b1', { roughness: 0.32, clearcoat: 0.5 }),
    paint('#2a1a10', { roughness: 0.28, clearcoat: 0.5 }),
  ];
  for (let x = -5; x <= 5; x++)
    for (let z = -5; z <= 5; z++)
      add(new THREE.BoxGeometry(1.7, 0.3, 1.7), tiles[(x + z + 10) % 2], [x * 1.7, -0.15, z * 1.7]);
  const turned = (points, material, at, parent) =>
    add(
      new THREE.LatheGeometry(
        points.map((p) => new THREE.Vector2(...p)),
        80,
      ),
      material,
      at,
      parent,
    );
  const black = paint('#17110d', { roughness: 0.2, clearcoat: 1 });
  const white = paint('#efe0c2', { roughness: 0.3, clearcoat: 0.8 });
  const foot = [
    [0, 0],
    [0.78, 0],
    [0.82, 0.12],
    [0.76, 0.26],
    [0.6, 0.34],
    [0.64, 0.46],
    [0.5, 0.58],
    [0.34, 0.9],
    [0.27, 1.5],
    [0.26, 2.05],
  ];
  const lord = new THREE.Group();
  scene.add(lord);
  turned(
    [
      ...foot,
      [0.46, 2.18],
      [0.46, 2.28],
      [0.3, 2.36],
      [0.36, 2.5],
      [0.48, 3.02],
      [0.5, 3.1],
      [0.34, 3.22],
      [0.12, 3.3],
      [0, 3.32],
    ],
    white,
    [0, 0, 0],
    lord,
  );
  add(new THREE.BoxGeometry(0.13, 0.56, 0.12), white, [0, 3.56, 0], lord);
  add(new THREE.BoxGeometry(0.4, 0.13, 0.12), white, [0, 3.6, 0], lord);
  const pawn = [
    [0, 0],
    [0.6, 0],
    [0.63, 0.1],
    [0.56, 0.22],
    [0.44, 0.3],
    [0.3, 0.6],
    [0.21, 1.05],
    [0.36, 1.14],
    [0.36, 1.2],
    [0.2, 1.28],
    [0.34, 1.42],
    [0.39, 1.62],
    [0.33, 1.84],
    [0.17, 1.98],
    [0, 2.02],
  ];
  for (const [x, z, a] of [
    [-2.5, 0.6, 1.2],
    [2.3, -1.4, -2.1],
    [1.5, 2.3, 0.4],
    [-1.7, -2.6, 2.7],
  ]) {
    const fallen = turned(pawn, black, [x, 0.55, z]);
    fallen.rotation.set(Math.PI / 2 - 0.12, 0, a);
  }
  return (pen, t) => {
    const a = -0.32 + span(t, -1, 5.5) * 0.62;
    camera.position.set(Math.sin(a) * 12.4, 2.7, Math.cos(a) * 12.4);
    camera.lookAt(0, 0.85, 0);
    show(pen);
    pen.save();
    pen.globalCompositeOperation = 'screen';
    const ray = pen.createLinearGradient(0, 0, 0, H * 0.72);
    ray.addColorStop(0, 'rgba(255,205,140,.34)');
    ray.addColorStop(1, 'rgba(255,190,120,0)');
    pen.fillStyle = ray;
    pen.filter = 'blur(26px)';
    pen.beginPath();
    (pen.moveTo(W * 0.56, -60),
      pen.lineTo(W * 0.72, -60),
      pen.lineTo(W * 0.86, H * 0.72),
      pen.lineTo(W * 0.14, H * 0.72));
    pen.fill();
    pen.filter = 'none';
    dust(pen, t, '255,214,160', 0.7);
    pen.restore();
    vignette(pen, 0.85);
    say(pen, ['He won.', ['There was no one', '#e9c48c'], ['left to tell.', '#e9c48c']], {
      font: FONT,
      size: 62,
      y: H * 0.79,
      colour: '#fff',
      gap: 1.3,
    });
  };
}

// One person on the dunes at the end of the day.
function dunes() {
  const ridge = (x, seed, tall, wide) =>
    Math.sin(x / wide + seed) * tall + Math.sin(x / (wide * 0.43) + seed * 2.3) * tall * 0.3;
  const layers = [
    [0.55, 1, 46, 230, '#c98a63', '#8d5749', 6],
    [0.61, 2.6, 62, 280, '#d07f49', '#7d4338', 14],
    [0.69, 4.1, 74, 330, '#dd8238', '#6b3228', 26],
    [0.8, 5.5, 88, 300, '#c9651f', '#45201f', 48],
  ];
  return (pen, t) => {
    const k = t / LOOP;
    fill(pen, [
      [0, '#26314f'],
      [0.24, '#7d6b7f'],
      [0.44, '#eb9c62'],
      [0.56, '#ffd08a'],
    ]);
    const sun = pen.createRadialGradient(590, H * 0.485, 0, 590, H * 0.485, 560);
    sun.addColorStop(0, '#fffbe8');
    sun.addColorStop(0.1, '#ffeec0');
    sun.addColorStop(0.14, 'rgba(255,214,140,.75)');
    sun.addColorStop(1, 'rgba(255,170,90,0)');
    pen.fillStyle = sun;
    pen.fillRect(0, 0, W, H);
    layers.forEach(([y, seed, tall, wide, lit, dark, speed], i) => {
      const top = (x) => H * y - ridge(x + k * speed, seed, tall, wide);
      const paintIt = pen.createLinearGradient(0, H * y - tall, 0, H * y + 330);
      paintIt.addColorStop(0, lit);
      paintIt.addColorStop(1, dark);
      pen.fillStyle = paintIt;
      pen.beginPath();
      pen.moveTo(0, H);
      for (let x = 0; x <= W; x += 6) pen.lineTo(x, top(x));
      pen.lineTo(W, H);
      pen.fill();
      pen.strokeStyle = 'rgba(255,226,170,.55)';
      pen.lineWidth = 3;
      pen.beginPath();
      for (let x = 0; x <= W; x += 6) pen.lineTo(x, top(x));
      pen.stroke();
      if (i !== 2) return;
      const x = 300 + k * 74;
      const y0 = top(x) + 5;
      const step = Math.sin(k * TURN * 5);
      pen.strokeStyle = pen.fillStyle = '#231317';
      pen.lineCap = 'round';
      pen.lineWidth = 9;
      for (const s of [step, -step]) {
        pen.beginPath();
        pen.moveTo(x, y0 - 46);
        pen.lineTo(x + s * 15, y0);
        pen.stroke();
      }
      pen.beginPath();
      pen.moveTo(x - 7, y0 - 108);
      pen.quadraticCurveTo(x + 24, y0 - 82, x + 17, y0 - 36);
      pen.lineTo(x - 26 - step * 5, y0 - 30);
      pen.quadraticCurveTo(x - 23, y0 - 84, x - 7, y0 - 108);
      pen.fill();
      pen.beginPath();
      pen.arc(x + 2, y0 - 119, 14, 0, TURN);
      pen.fill();
      pen.beginPath(); // the scarf in the wind
      pen.moveTo(x - 4, y0 - 106);
      pen.bezierCurveTo(x - 42, y0 - 118 + step * 6, x - 64, y0 - 86 - step * 8, x - 104, y0 - 106 + step * 9);
      pen.bezierCurveTo(x - 66, y0 - 74 - step * 8, x - 42, y0 - 98, x - 4, y0 - 93);
      pen.fillStyle = '#a32a22';
      pen.fill();
    });
    pen.save();
    pen.globalCompositeOperation = 'screen';
    dust(pen, t, '255,205,140', 0.6);
    pen.restore();
    vignette(pen, 0.55, '20,8,10');
    say(pen, ['She walked', 'until the map ended'], {
      font: FONT,
      size: 62,
      y: H * 0.86,
      gap: 1.3,
      shade: 'rgba(30,8,4,.8)',
    });
  };
}
export const scenes = [king, dunes];
