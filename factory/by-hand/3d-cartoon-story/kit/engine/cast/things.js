// Furniture and things for a room, made of round boxes and smooth shapes. y = 0 is the floor, +z is towards the camera.
import * as THREE from 'three';
import { at, ball, block, form, group, hash, isLook, mesh, op, rod, sd, shade } from './look.js';

export const light = (colour, power = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power) });
export const bulb = (r, colour, power = 3) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), light(colour, power)); return m; };
export const panel = (w, h, colour, power = 2) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), light(colour, power));

// A picture drawn with canvas on a flat card: posters, screens, windows, pages.
export function card(w, h, draw, { power = 0, dots = 420 } = {}) {
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(w * dots), height: Math.round(h * dots) });
  draw(canvas.getContext('2d'), canvas.width, canvas.height);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), power ? new THREE.MeshBasicMaterial({ map, color: new THREE.Color(power, power, power) }) : new THREE.MeshStandardMaterial({ map, roughness: 0.8 }));
  m.receiveShadow = true;
  return m;
}

export function sofa({ colour = 0x5b4a9c, wide = 1.7 } = {}) {
  const c = { shine: 0.12, r: 0.1 };
  return group(at(block(wide, 0.3, 0.8, colour, c), 0, 0.24, 0), at(block(wide, 0.62, 0.26, colour, { ...c, r: 0.12 }), 0, 0.6, -0.33), ...[-1, 1].map((s) => at(block(0.24, 0.42, 0.84, shade(colour, 0.92), { ...c, r: 0.11 }), s * (wide / 2 + 0.05), 0.4, 0.02)), ...[-0.25, 0.25].map((x) => at(block(wide * 0.47, 0.17, 0.6, shade(colour, 1.14), { ...c, r: 0.08 }), x * wide * 0.96, 0.46, 0.1)), ...[-1, 1].map((s) => at(rod(0.035, 0.12, 0x2b2020), s * wide * 0.42, 0.05, 0.3)));
}
export const cushion = (colour, turn = 0.2) => { const m = form(sd.box(0, 0, 0, 0.2, 0.2, 0.085, 0.082), [-0.22, -0.22, -0.1, 0.22, 0.22, 0.1], colour, { shine: 0.1 }); m.rotation.set(-0.25, 0, turn); return m; };
export function floorLamp({ glow = 0xffb866, tall = 1.75 } = {}) {
  const shadeForm = new THREE.CylinderGeometry(0.16, 0.27, 0.32, 40, 1, true);
  const cover = new THREE.Mesh(shadeForm, new THREE.MeshBasicMaterial({ color: new THREE.Color(glow).multiplyScalar(1.7), side: THREE.DoubleSide }));
  return group(at(rod(0.17, 0.04, 0x2b2431), 0, 0.02), at(rod(0.018, tall, 0x2b2431), 0, tall / 2), at(cover, 0, tall + 0.05));
}
export function plant({ colour = 0x4f9a63, pot = 0xe2725b, tall = 0.75, seed = 1 } = {}) {
  const g = group(at(rod(0.12, 0.24, pot, { top: 0.16 }), 0, 0.12), at(rod(0.145, 0.02, 0x3a2620), 0, 0.235));
  for (let i = 0; i < 9; i++) { const a = i * 2.4, k = 0.6 + 0.4 * hash(i, seed), leaf = form(op.scale(sd.sphere(0, 0.5, 0, 0.5), 0.26, 1, 0.07), [-0.15, 0, -0.05, 0.15, 1.02, 0.05], shade(colour, 0.8 + 0.4 * hash(i, 3)), { detail: 40, shine: 0.5, line: 0.6 }); leaf.scale.setScalar(tall * k); g.add(at(leaf, Math.cos(a) * 0.03, 0.22, Math.sin(a) * 0.03, -a, 0, 0)); leaf.rotation.set(0, a, 0); leaf.rotateX(0.25 + 0.55 * hash(i, 9)); }
  return g;
}
export function shelf({ wide = 1.2, seed = 1, wood = 0x7a4f3a, colours = [0xff6dbd, 0xffdf3d, 0x54c7ec, 0xff8a3c, 0x8f7bff, 0x5bd6a4] } = {}) {
  const g = group(at(block(wide, 0.05, 0.26, wood, { r: 0.02, shine: 0.3 }), 0, 0));
  for (let i = 0, x = -wide / 2 + 0.1; x < wide / 2 - 0.28; i++) { const w = 0.05 + 0.04 * hash(i, seed), h = 0.24 + 0.13 * hash(i, seed + 1); g.add(at(block(w, h, 0.19, colours[Math.floor(hash(i, seed + 2) * colours.length)], { r: 0.012, shine: 0.3, line: 0.6 }), x + w / 2, 0.025 + h / 2, 0, 0, 0, hash(i, seed + 5) > 0.86 ? -0.12 : 0)); x += w + 0.008; }
  return g;
}
export function clock({ r = 0.24, colour = 0xff6dbd, hour = 8, minute = 10 } = {}) {
  const hand = (l, w, turn) => { const h = new THREE.Group(); h.add(at(block(w, l, 0.012, 0x1c1a2b, { r: 0.005, line: 0 }), 0, l / 2 - 0.02)); h.rotation.z = -turn; h.position.z = 0.045; return h; };
  const dial = rod(r, 0.05, 0xfff6e4, { shine: 0.4, line: 0.8 }); dial.rotation.x = Math.PI / 2;
  const rim = mesh(new THREE.TorusGeometry(r, 0.03, 20, 56), colour, { shine: 0.8 }); rim.position.z = 0.02;
  return group(dial, rim, hand(r * 0.55, 0.026, ((hour + minute / 60) / 12) * Math.PI * 2), hand(r * 0.82, 0.018, (minute / 60) * Math.PI * 2), at(ball(0.02, 0x1c1a2b, { line: 0 }), 0, 0, 0.05), ...Array.from({ length: 12 }, (_, i) => at(block(0.012, i % 3 ? 0.022 : 0.045, 0.008, 0x1c1a2b, { r: 0.003, line: 0 }), Math.sin((i / 6) * Math.PI) * r * 0.84, Math.cos((i / 6) * Math.PI) * r * 0.84, 0.028, 0, 0, (-i / 6) * Math.PI)));
}
export function fridge({ colour = 0xe9f3f2 } = {}) {
  const c = { r: 0.07, shine: 0.75 };
  return group(at(block(0.82, 1.18, 0.7, colour, c), 0, 0.63, 0), at(block(0.82, 0.62, 0.7, colour, c), 0, 1.56, 0), at(block(0.035, 0.42, 0.05, 0x9aa7ad, { metal: 0.8, r: 0.015 }), -0.3, 0.9, 0.38), at(block(0.035, 0.26, 0.05, 0x9aa7ad, { metal: 0.8, r: 0.015 }), -0.3, 1.48, 0.38), at(block(0.13, 0.13, 0.01, 0xffdf3d, { r: 0.004, shine: 0.1 }), 0.12, 1.62, 0.355, 0, 0, 0.1), at(block(0.1, 0.14, 0.01, 0xff6dbd, { r: 0.004, shine: 0.1 }), 0.27, 1.55, 0.355, 0, 0, -0.08));
}
export function counter({ wide = 2, colour = 0x2f6f7a, top = 0xf2e8d8, doors = 3 } = {}) {
  const g = group(at(block(wide, 0.82, 0.6, colour, { r: 0.03, shine: 0.4 }), 0, 0.43, 0), at(block(wide + 0.08, 0.07, 0.68, top, { r: 0.025, shine: 0.7 }), 0, 0.88, 0.02));
  for (let i = 0; i < doors; i++) { const x = -wide / 2 + (wide / doors) * (i + 0.5); g.add(at(block(wide / doors - 0.06, 0.66, 0.03, shade(colour, 1.15), { r: 0.02, shine: 0.4, line: 0.6 }), x, 0.45, 0.31), at(block(0.14, 0.022, 0.03, 0xd9b25a, { metal: 0.6, r: 0.01 }), x, 0.7, 0.34)); }
  return g;
}
export function pendant({ colour = 0xffdf3d, glow = 0xfff0c8, drop = 0.9 } = {}) {
  const cover = new THREE.SphereGeometry(0.24, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
  return group(at(rod(0.008, drop, 0x15131f, { line: 0 }), 0, drop / 2 + 0.2), mesh(cover, colour, { shine: 0.8, both: true }), at(bulb(0.085, glow, 4), 0, 0.02));
}
export function kettle(colour = 0xe8453c) { return group(at(form(op.blend(0.03, sd.ellipsoid(0, 0.12, 0, 0.15, 0.13, 0.15), sd.capsule([0.1, 0.12, 0], [0.24, 0.22, 0], 0.035, 0.025), sd.sphere(0, 0.265, 0, 0.028)), [-0.18, -0.02, -0.18, 0.3, 0.32, 0.18], colour, { detail: 80, shine: 0.9 })), at(mesh(new THREE.TorusGeometry(0.12, 0.016, 12, 32, Math.PI), 0x1c1a2b), 0, 0.2, 0)); }

// Scissors as in a drawing: two round handles, two short blades. open: 0..1
export function scissors({ colour = 0xe8453c, open = 0.35 } = {}) {
  const half = (s) => {
    const g = group(form(op.blend(0.02, (x, y, z) => Math.hypot(Math.hypot((x - 0.1 * s) / 0.85, y + 0.23) - 0.085, z) - 0.03, sd.capsule([0.06 * s, -0.14, 0], [0, 0.02, 0], 0.03)), [-0.24, -0.38, -0.05, 0.24, 0.06, 0.05], colour, { detail: 100, shine: 0.9 }), at(form(op.intersect(sd.box(0, 0.2, 0, 0.034, 0.24, 0.012, 0.01), (x, y) => (x * -s) * 0.9 + (y - 0.36) * 0.34), [-0.05, -0.05, -0.02, 0.05, 0.45, 0.02], 0xdfe6ee, { detail: 110, metal: 0.7, shine: 0.9 }), 0, 0, 0.012 * s));
    g.rotation.z = -s * open * 0.5; return g;
  };
  return group(half(1), half(-1), at(ball(0.022, 0x9aa7ad, { metal: 0.8 }), 0, 0, 0.03));
}

// A thought: a clear bubble with something in it and two small ones that lead to the head.
export function thought(inside, { r = 0.34 } = {}) {
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: isLook('night') ? 0.16 : 0.75, roughness: 0.05, clearcoat: 1, envMapIntensity: 2.2, depthWrite: false, side: THREE.FrontSide });
  const rim = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: {}, vertexShader: 'varying float k; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); k = 1.0 - abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float k; void main(){ gl_FragColor = vec4(vec3(1.0), pow(k, 2.6) * 0.75); }' });
  const bubble = (size, x, y) => at(group(new THREE.Mesh(new THREE.SphereGeometry(size, 48, 32), skin), new THREE.Mesh(new THREE.SphereGeometry(size * 1.002, 48, 32), rim)), x, y, 0);
  const g = group(at(group(bubble(r, 0, 0), inside), 0, 0, 0), bubble(0.07, -r * 0.95, -r * 1.05), bubble(0.04, -r * 1.25, -r * 1.42));
  // grow: 0 is nothing, 1 is full size. The small bubbles come first.
  g.userData.grow = (k) => g.children.forEach((c, i) => { const part = Math.min(1, Math.max(0, k * 1.8 - (2 - i) * 0.35)); const e = part <= 0 ? 0.0001 : 1 + 2.7 * (part - 1) ** 3 + 1.7 * (part - 1) ** 2; c.scale.setScalar(Math.max(0.0001, e)); c.visible = part > 0; });
  return g;
}
// Small drops that fly apart. draw(seconds since the start)
export function burst({ colour = 0xffffff, count = 16, power = 1.6, size = 0.035, life = 0.55, seed = 1 } = {}) {
  const parts = Array.from({ length: count }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(size * (0.5 + hash(i, seed)), 14, 10), light(colour, 1.4)); const a = hash(i, 2) * 6.28, b = hash(i, 3) * 2 - 1; m.userData.way = new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - b * b), b, Math.sin(a) * Math.sqrt(1 - b * b)); return m; });
  const g = group(...parts);
  g.userData.draw = (s) => { g.visible = s >= 0 && s < life; if (!g.visible) return; const k = s / life; for (const m of parts) { m.position.copy(m.userData.way).multiplyScalar(0.3 + power * 0.35 * (1 - (1 - k) ** 2)); m.position.y -= s * s * 1.2; m.scale.setScalar(1 - k * k); } };
  return g;
}
