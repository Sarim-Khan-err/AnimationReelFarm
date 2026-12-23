import { H, paint, room, say, span, THREE, TURN, W, wave } from './stage.js';

const FONT = '700 $ Geist, sans-serif';
const label = (pen, camera, at, text, side, k) => {
  if (k <= 0) return;
  const p = new THREE.Vector3(...at).project(camera);
  const [x, y] = [((p.x + 1) / 2) * W, ((1 - p.y) / 2) * H];
  const end = x + side * 120;
  pen.save();
  pen.globalAlpha = k;
  pen.strokeStyle = '#0b1f5c';
  pen.lineWidth = 4;
  pen.beginPath();
  pen.moveTo(x, y);
  pen.lineTo(end, y);
  pen.stroke();
  pen.fillStyle = '#0b1f5c';
  pen.beginPath();
  pen.arc(x, y, 9, 0, TURN);
  pen.fill();
  pen.font = '600 40px Geist, sans-serif';
  const wide = pen.measureText(text).width + 48;
  pen.beginPath();
  pen.roundRect(side > 0 ? end : end - wide, y - 36, wide, 72, 36);
  pen.fill();
  pen.fillStyle = '#fff';
  pen.textBaseline = 'middle';
  pen.fillText(text, (side > 0 ? end : end - wide) + 24, y + 2);
  pen.restore();
};

// A pen comes apart, piece by piece.
function pen() {
  const { scene, camera, add, light, show } = room({
    background: '#cfe1ff',
    from: [0, 0.1, 18.5],
    to: [0, -0.35, 0],
    fov: 34,
    shine: 0.6,
  });
  light('DirectionalLight', '#ffffff', 1.9, [5, 8, 9], { castShadow: true });
  add(new THREE.PlaneGeometry(60, 60), paint('#cfe1ff', { roughness: 0.9 }), [0, 0, -3.2]);
  const all = new THREE.Group();
  scene.add(all);
  const tube = (top, bottom, tall, more) => new THREE.CylinderGeometry(top, bottom, tall, 48, 1, more ?? false);
  const blue = paint('#2f6bff', { roughness: 0.25, clearcoat: 1 });
  const steel = paint('#dfe5ee', { roughness: 0.22, metalness: 1 });
  const parts = [];
  const part = (home, away) => {
    const group = new THREE.Group();
    group.position.y = home;
    all.add(group);
    parts.push([group, home, away]);
    return group;
  };
  const cap = part(2.5, 4.35);
  add(tube(0.42, 0.42, 1.5), blue, [0, 0, 0], cap);
  add(tube(0.2, 0.2, 0.7), steel, [0, 1.05, 0], cap);
  add(new THREE.BoxGeometry(0.16, 1.7, 0.1), steel, [0, 0, 0.55], cap);
  const spring = part(1.6, 2.35);
  const coil = new THREE.CatmullRomCurve3(
    Array.from({ length: 160 }, (_, i) => {
      const a = (i / 160) * TURN * 8;
      return new THREE.Vector3(Math.cos(a) * 0.27, (i / 160) * 1.3 - 0.65, Math.sin(a) * 0.27);
    }),
  );
  add(new THREE.TubeGeometry(coil, 400, 0.045, 10), steel, [0, 0, 0], spring);
  const ink = part(0.2, 0);
  add(tube(0.15, 0.15, 2.5), paint('#1737c9', { roughness: 0.15, clearcoat: 1 }), [0, 0, 0], ink);
  add(tube(0.15, 0.05, 0.5), paint('#d9a441', { metalness: 1, roughness: 0.25 }), [0, -1.5, 0], ink);
  const barrel = part(0, -2.7);
  const glass = paint('#ffffff', {
    transparent: true,
    opacity: 0.38,
    roughness: 0.06,
    clearcoat: 1,
    depthWrite: false,
  });
  add(tube(0.42, 0.42, 2.9, true), glass, [0, 0.2, 0], barrel).castShadow = false;
  add(tube(0.44, 0.44, 0.8), blue, [0, -1.0, 0], barrel);
  add(tube(0.44, 0.13, 0.75), steel, [0, -1.77, 0], barrel);
  all.scale.setScalar(0.86);
  return (ctx, t) => {
    const open = span(t, 0.5, 1.9) * (1 - span(t, 3.8, 4.45));
    for (const [group, home, away] of parts) group.position.y = home + (away - home) * open;
    all.rotation.set(0.12, wave(t) * 0.5, -0.26 * (1 - open));
    all.position.y = 0.45;
    show(ctx);
    const shown = span(t, 1.7, 2.1) * (1 - span(t, 3.5, 3.8));
    const at = (y, x = 0) => [x, y * 0.86 + 0.45, 0.2];
    label(ctx, camera, at(4.1, 0.3), 'Button', 1, shown);
    label(ctx, camera, at(2.35, -0.2), 'Spring', -1, shown);
    label(ctx, camera, at(0.2, 0.1), 'Ink', 1, shown);
    label(ctx, camera, at(-3.1, -0.35), 'Barrel', -1, shown);
    say(ctx, ["What's inside", ['a pen?', '#ffe14d']], { font: FONT, size: 86, y: H * 0.85, edge: '#0b1f5c' });
  };
}

// A cut-open engine that runs.
function engine() {
  const { scene, camera, add, light, show } = room({
    background: '#0d1730',
    from: [3.2, 2.2, 17],
    to: [0, 0.1, 0],
    fov: 36,
    shine: 0.55,
  });
  light('DirectionalLight', '#dbe6ff', 2.6, [6, 9, 8], { castShadow: true });
  light('PointLight', '#ff7a2f', 60, [0, 3.1, 1.6]);
  light('PointLight', '#3f7bff', 90, [-6, -1, 4]);
  add(new THREE.CircleGeometry(30, 64), paint('#101d3d', { roughness: 0.7 }), [0, -3.6, 0]).rotation.x = -Math.PI / 2;
  const steel = paint('#c9d3e6', { metalness: 1, roughness: 0.28 });
  const blue = paint('#2d6bff', { roughness: 0.3, clearcoat: 1 });
  const orange = paint('#ff8a2a', { roughness: 0.32, clearcoat: 1 });
  const glass = paint('#a9c6ff', {
    transparent: true,
    opacity: 0.17,
    roughness: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  add(new THREE.CylinderGeometry(1.34, 1.34, 3.9, 64, 1, true), glass, [0, 1.65, 0]).castShadow = false;
  for (const y of [0.2, 0.75, 1.3, 1.85, 2.4, 2.95]) {
    const fin = add(new THREE.TorusGeometry(1.5, 0.09, 12, 60, Math.PI), blue, [0, y, 0]);
    fin.rotation.set(-Math.PI / 2, 0, 0);
  }
  add(new THREE.CylinderGeometry(1.5, 1.5, 0.35, 64), blue, [0, 3.75, 0]);
  const plug = add(new THREE.CylinderGeometry(0.17, 0.17, 1.1, 24), steel, [0, 3.95, 0]);
  add(new THREE.CylinderGeometry(0.3, 0.3, 0.4, 6), paint('#f3f6ff'), [0, 0.7, 0], plug);
  const fire = add(
    new THREE.SphereGeometry(1, 32, 24),
    new THREE.MeshBasicMaterial({ color: '#ffb13d', transparent: true, depthWrite: false }),
    [0, 3, 0],
  );
  fire.castShadow = false;
  const piston = new THREE.Group();
  scene.add(piston);
  add(new THREE.CylinderGeometry(1.22, 1.22, 1.05, 64), steel, [0, 0, 0], piston);
  for (const y of [0.3, 0.1])
    add(new THREE.TorusGeometry(1.22, 0.045, 10, 64), paint('#1c2740'), [0, y, 0], piston).rotation.x = Math.PI / 2;
  const rod = add(new THREE.BoxGeometry(0.42, 1, 0.3), orange);
  const crank = new THREE.Group();
  crank.position.y = -1.95;
  scene.add(crank);
  for (const z of [-0.42, 0.42]) {
    add(new THREE.CylinderGeometry(1.15, 1.15, 0.26, 64), blue, [0, 0, z], crank).rotation.x = Math.PI / 2;
  }
  const pin = add(new THREE.CylinderGeometry(0.24, 0.24, 1.3, 32), steel, [0, 0.8, 0], crank);
  pin.rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.34, 0.34, 3.6, 32), steel, [0, 0, 0], crank).rotation.x = Math.PI / 2;
  const LONG = 2.55;
  return (ctx, t) => {
    const a = (t / 4.5) * TURN * 3;
    crank.rotation.z = -a;
    const [px, py] = [Math.sin(a) * 0.8, crank.position.y + Math.cos(a) * 0.8];
    const top = py + Math.sqrt(LONG ** 2 - px ** 2);
    piston.position.y = top + 0.15;
    rod.position.set(px / 2, (py + top) / 2, 0);
    rod.scale.y = LONG;
    rod.rotation.z = Math.atan2(px, top - py);
    const boom = Math.max(0, Math.cos(a - 0.35)) ** 6;
    fire.scale.setScalar(0.2 + boom * 0.95);
    fire.position.y = 3.05;
    fire.material.opacity = boom * 0.9;
    camera.position.x = 3.2 + wave(t) * 0.8;
    camera.lookAt(0, 0.1, 0);
    show(ctx);
    say(ctx, ['A small fire', ['moves the car', '#ffa24a']], { font: FONT, size: 80, y: H * 0.84, edge: '#0a1228' });
  };
}
export const scenes = [pen, engine];
