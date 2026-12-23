// props.js: things that explain: air and blood that flow, nerves with signals, shock rings, labels, arrows, simple parts.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { surface, dress, MATERIALS } from './materials.js';

const V = (a) => (a.isVector3 ? a : new THREE.Vector3(...a));
export const curve = (points, tension = 0.5) => new THREE.CatmullRomCurve3(points.map(V), false, 'catmullrom', tension);

// A bent tube with round ends. radius: a number, or a function of 0..1 along the tube.
export function tube(points, radius, { steps = 80, sides = 18 } = {}) {
  const c = curve(points), f = c.computeFrenetFrames(steps, false), r = typeof radius === 'function' ? radius : () => radius;
  const pos = [], index = [];
  for (let i = 0; i <= steps; i++) {
    const p = c.getPointAt(i / steps), q = r(i / steps);
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const d = f.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(f.binormals[i], Math.sin(a));
      pos.push(p.x + d.x * q, p.y + d.y * q, p.z + d.z * q);
      if (i < steps) { const k = i * sides + j, n = i * sides + ((j + 1) % sides); index.push(k, n, k + sides, n, n + sides, k + sides); }
    }
  }
  for (const [end, first] of [[0, 0], [1, steps * sides]]) {
    const p = c.getPointAt(end), k = pos.length / 3;
    pos.push(p.x, p.y, p.z);
    for (let j = 0; j < sides; j++) { const a = first + j, b = first + ((j + 1) % sides); index.push(...(end ? [k, a, b] : [k, b, a])); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return new THREE.Mesh(g);
}

// Many small things moving along a line: air (blue streaks), blood cells, food, electrons.
// flow.at(t, amount) shows the state at t seconds. amount 0..1 fades it in and out.
export function flow(points, { count = 60, size = 0.004, length = 4, spread = 0.01, speed = 0.4, material = null, colour = '#8fd3ff', glow = 1.6, geometry = null, seed = 1, spin = false, onTop = false } = {}) {
  const c = curve(points), long = c.getLength();
  const g = geometry ?? new THREE.CapsuleGeometry(size, size * length, 3, 8).rotateX(Math.PI / 2);
  const m = new THREE.InstancedMesh(g, material ?? surface({ colour, emissive: colour, glow, rough: 0.4, cuttable: false }), count);
  m.frustumCulled = false;
  m.castShadow = !!material;
  // onTop: visible through walls, for air in a pipe or a signal in a nerve
  if (onTop) { m.material.depthTest = false; m.material.transparent = true; m.renderOrder = 80; }
  const rnd = (i) => { const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };
  const o = new THREE.Object3D();
  m.at = (t, amount = 1, end = 1) => {
    for (let i = 0; i < count; i++) {
      const u = (rnd(i) + (t * speed * (0.8 + 0.4 * rnd(i + 99))) / long) % 1;
      const a = rnd(i + 7) * Math.PI * 2, r = Math.sqrt(rnd(i + 31)) * spread;
      const p = c.getPointAt(u), d = c.getTangentAt(u);
      const side = new THREE.Vector3(-d.y, d.x, 0.0001).normalize(), up = d.clone().cross(side);
      o.position.copy(p).addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r);
      o.lookAt(o.position.clone().add(d));
      if (spin) o.rotation.set(rnd(i) * 6 + t * 3 * rnd(i + 3), rnd(i + 1) * 6 + t * 2, 0);
      o.scale.setScalar(u > end ? 0 : amount * Math.min(1, u * 12, (end - u) * 12 + 0.001) * (0.6 + 0.8 * rnd(i + 55)));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

// A nerve with signals running along it. nerve.at(t, amount)
export function nerve(points, { radius = 0.0022, signals = 5, speed = 0.5 } = {}) {
  const root = new THREE.Group();
  root.add(dress(tube(points, radius), MATERIALS.nerve({ emissive: '#ffb300', glow: 0.15 })));
  const f = flow(points, { count: signals, size: radius * 1.3, length: 3, spread: 0, speed, colour: '#fff2a8', glow: 2.6 });
  root.add(f);
  root.at = f.at;
  return root;
}

// Rings that run outwards: a sound, a hit. rings.at(t since the hit)
export function rings({ colour = '#ffffff', count = 3, reach = 0.4, life = 0.7, gap = 0.12, thick = 0.02 } = {}) {
  const root = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(new THREE.RingGeometry(1 - thick * 3, 1, 96), new THREE.MeshBasicMaterial({ color: colour, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    m.renderOrder = 95;
    root.add(m);
  }
  root.at = (t) => root.children.forEach((m, i) => {
    const u = (t - i * gap) / life;
    m.visible = u > 0 && u < 1;
    m.scale.setScalar(0.02 + reach * (1 - (1 - u) ** 2));
    m.material.opacity = 0.9 * (1 - u) ** 1.5;
  });
  root.at(-1);
  return root;
}

// A fat 3D arrow that bends along a line and grows from its tail. arrow.at(0..1)
export function arrow(points, { radius = 0.008, colour = '#ffd21f', head = 2.4 } = {}) {
  const root = new THREE.Group(), c = curve(points), m = surface({ colour, rough: 0.4, coat: 0.4, cuttable: false, emissive: colour, glow: 0.25 });
  const tip = dress(new THREE.Mesh(new THREE.ConeGeometry(radius * head, radius * head * 2, 32).rotateX(Math.PI / 2)), m);
  root.add(tip);
  let shaft = null;
  root.at = (u) => {
    root.visible = u > 0.02;
    if (!root.visible) return;
    if (shaft) { root.remove(shaft); shaft.geometry.dispose(); }
    const n = 14, p = Array.from({ length: n }, (_, i) => c.getPointAt((i / (n - 1)) * Math.min(1, u)));
    shaft = dress(tube(p, radius, { steps: 40, sides: 14 }), m);
    root.add(shaft);
    tip.position.copy(p.at(-1));
    tip.lookAt(p.at(-1).clone().add(c.getTangentAt(Math.min(1, u))));
  };
  root.at(1);
  return root;
}

const mixed = (a, b, t) => a + (b - a) * t;
// A name beside a part, joined with a line. Use it from `over` in a shot: label(ctx, project, [x,y,z], 'Diaphragm', { dx, dy, show })
export function label(x, project, point, text, { dx = 220, dy = -160, show = 1, size = 56, colour = '#ffffff', stage } = {}) {
  if (show <= 0) return;
  const [px, py] = project(point), s = Math.min(1, show * 1.6), t = Math.max(0, Math.min(1, show * 2 - 0.8));
  // The name never leaves the picture: 60 px stay free on both sides.
  x.font = `800 ${size}px Captions`;
  const wide = x.measureText(text).width + 74, far = dx > 0 ? Math.min(px + dx, stage.W - wide) : Math.max(px + dx, wide);
  const ex = mixed(px, far, s), ey = py + dy * s;
  x.save();
  x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 10;
  x.lineWidth = 6; x.strokeStyle = x.fillStyle = colour; x.lineCap = 'round';
  x.beginPath(); x.arc(px, py, 10 * s, 0, 7); x.fill();
  x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke();
  stage.drawText(text, ex + Math.sign(dx) * 14, ey, { size, weight: 800, family: 'Captions, Montserrat, sans-serif', color: colour, strokeColor: '#000', strokeWidth: 10, align: dx > 0 ? 'left' : 'right', baseline: 'middle', alpha: t, role: 'label' });
  x.restore();
}

export const box = (w, h, d, r = 0.01) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)));
export const ball = (r) => new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32));
// A solid ring or pipe wall: outer and inner radius, height. Closed, so it can be cut.
export function pipe(outer, inner, height, bevel = 0.0006) {
  const b = Math.min(bevel, (outer - inner) / 3), h = height / 2;
  const p = [[inner, -h + b], [inner + b, -h], [outer - b, -h], [outer, -h + b], [outer, h - b], [outer - b, h], [inner + b, h], [inner, h - b], [inner, -h + b]].map(([a, c]) => new THREE.Vector2(a, c));
  return new THREE.Mesh(new THREE.LatheGeometry(p, 96));
}
export function rod(radius, height, bevel = 0.0006) {
  const b = Math.min(bevel, radius / 3), h = height / 2;
  return new THREE.Mesh(new THREE.LatheGeometry([[0, -h], [radius - b, -h], [radius, -h + b], [radius, h - b], [radius - b, h], [0, h]].map(([a, c]) => new THREE.Vector2(a, c)), 96));
}
// A coil spring that can be pressed. spring.length = metres
export function spring({ radius = 0.004, wire = 0.0005, turns = 9, length = 0.03, material = MATERIALS.steel() } = {}) {
  const root = new THREE.Group();
  let mesh = null, now = 0;
  Object.defineProperty(root, 'length', { get: () => now, set(l) {
    if (Math.abs(l - now) < 1e-7) return;
    now = l;
    if (mesh) { root.remove(mesh); mesh.geometry.dispose(); }
    const n = turns * 16, p = Array.from({ length: n + 1 }, (_, i) => new THREE.Vector3(Math.cos((i / 16) * Math.PI * 2) * radius, (i / n - 0.5) * l, Math.sin((i / 16) * Math.PI * 2) * radius));
    mesh = dress(tube(p, wire, { steps: turns * 28, sides: 10 }), material);
    root.add(mesh);
  } });
  root.length = length;
  return root;
}
