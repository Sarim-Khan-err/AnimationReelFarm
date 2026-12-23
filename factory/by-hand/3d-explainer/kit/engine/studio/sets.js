// sets.js: simple places. Plain, bright and a little out of focus, so that the eye stays on the subject.
import * as THREE from 'three';
import { surface, dress, MATERIALS } from './materials.js';
import { box, rod } from './props.js';

const flat = (colour, rough = 0.9, more = {}) => surface({ colour, rough, cuttable: false, ...more });

// An endless plain studio: one floor and one wall that meet in a curve. Works from every side.
// shine: how much the wall glows by itself, so that it stays bright when the lamp is behind the camera.
export function studio({ wall = '#d5dde4', floor = wall, size = 6, shine = 0.38 } = {}) {
  const root = new THREE.Group();
  const p = [];
  const R = 1.2;
  p.push(new THREE.Vector2(0.001, 0));
  for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI / 2; p.push(new THREE.Vector2(size - R + Math.sin(a) * R, R - Math.cos(a) * R)); }
  p.push(new THREE.Vector2(size, size * 1.6), new THREE.Vector2(0.001, size * 1.9));
  const m = new THREE.Mesh(new THREE.LatheGeometry(p, 96));
  dress(m, flat(wall, 0.95, { side: THREE.DoubleSide, emissive: wall, glow: shine }), { cast: false });
  root.add(m);
  if (floor !== wall) { const f = new THREE.Mesh(new THREE.CircleGeometry(size - R, 96).rotateX(-Math.PI / 2)); f.position.y = 0.001; root.add(dress(f, flat(floor, 0.8), { cast: false })); }
  return root;
}

// A living room or kitchen in the background. The person stands at 0,0,0 and looks at +z.
export function room({ wall = '#e6dfd2', floor = '#b88e64', sofa = '#6d8fa8', plant = true, window: hasWindow = true } = {}) {
  const root = new THREE.Group();
  const put = (m, mat, x, y, z, o) => { m.position.set(x, y, z); root.add(dress(m, mat, o)); return m; };
  const W = flat(wall), white = flat('#f4f2ee', 0.6), wood = flat('#a9794f', 0.55, { coat: 0.2, bump: { size: 0.03, depth: 0.0006, stretch: [0.15, 2, 2] } });
  put(new THREE.Mesh(new THREE.PlaneGeometry(14, 5)), W, 0, 2.2, -2.6, { cast: false });
  const f = put(new THREE.Mesh(new THREE.PlaneGeometry(14, 9).rotateX(-Math.PI / 2)), flat(floor, 0.5, { coat: 0.25, bump: { size: 0.06, depth: 0.001, stretch: [3, 1, 0.12] }, spots: { colour: '#9c7248', size: 0.3, amount: 0.5 } }), 0, 0, 1, { cast: false });
  f.receiveShadow = true;
  put(box(14, 0.12, 0.03, 0.01), white, 0, 0.06, -2.58);
  if (hasWindow) {
    const g = put(new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.6)), new THREE.MeshBasicMaterial({ color: new THREE.Color('#dff1ff').multiplyScalar(1.7) }), -1.25, 1.75, -2.57, { cast: false });
    g.receiveShadow = false;
    for (const [w, h, x, y] of [[1.46, 0.08, 0, 0.82], [1.46, 0.08, 0, -0.82], [0.08, 1.7, -0.69, 0], [0.08, 1.7, 0.69, 0], [0.05, 1.6, 0, 0], [1.3, 0.05, 0, 0.1]]) put(box(w, h, 0.07, 0.01), white, -1.25 + x, 1.75 + y, -2.54);
  }
  // A shelf with books and a picture frame, on the right
  put(box(1.1, 0.05, 0.26, 0.008), wood, 1.35, 1.55, -2.45);
  const covers = ['#c25b4a', '#e0b252', '#4f7f8f', '#e9e2d3', '#6b8f63', '#c98a5a', '#3f5877'];
  covers.forEach((c, i) => put(box(0.045 + (i % 3) * 0.012, 0.2 + ((i * 7) % 4) * 0.02, 0.17, 0.004), flat(c, 0.7), 0.98 + i * 0.075, 1.68 + ((i * 7) % 4) * 0.01, -2.44));
  put(box(0.5, 0.62, 0.03, 0.006), wood, 1.35, 2.2, -2.57);
  put(box(0.42, 0.54, 0.034, 0.002), flat('#93b7c9', 0.8), 1.35, 2.2, -2.568);
  if (sofa) {
    const s = flat(sofa, 0.92, { sheen: 0.4 });
    put(box(2.2, 0.36, 0.9, 0.09), s, 0.35, 0.34, -1.95);
    put(box(2.2, 0.62, 0.26, 0.11), s, 0.35, 0.72, -2.28);
    for (const x of [-0.72, 1.42]) put(box(0.24, 0.6, 0.94, 0.1), s, x, 0.42, -1.94);
    put(box(0.46, 0.4, 0.16, 0.07), flat('#e2b04a', 0.92, { sheen: 0.4 }), 1.05, 0.72, -2.02).rotation.set(-0.25, -0.2, 0.1);
  }
  if (plant) {
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.3, 32)), flat('#dcd6cc', 0.7), -2.25, 0.15, -2.1);
    const leaf = new THREE.SphereGeometry(1, 16, 10);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, h = 0.35 + (i / 26) * 0.95, r = 0.1 + 0.2 * Math.sin((i / 26) * 2.6);
      const m = put(new THREE.Mesh(leaf), flat(i % 3 ? '#4f8a4c' : '#6aa55b', 0.6), -2.25 + Math.cos(a) * r, h, -2.1 + Math.sin(a) * r);
      m.scale.set(0.05, 0.14, 0.018);
      m.rotation.set(Math.sin(a) * 0.9, a, Math.cos(a) * 0.9);
    }
  }
  return root;
}

// A table in front of the person, seen from the front
export function table({ height = 0.78, colour = '#c69a6b', width = 1.6, depth = 0.75, z = 0.72 } = {}) {
  const root = new THREE.Group(), m = MATERIALS.wood({ colour, cuttable: false, spots: null });
  const top = box(width, 0.045, depth, 0.012);
  top.position.set(0, height, z);
  root.add(top);
  for (const x of [-1, 1]) for (const k of [-1, 1]) { const l = rod(0.025, height, 0.004); l.position.set(x * (width / 2 - 0.07), height / 2, z + k * (depth / 2 - 0.07)); root.add(l); }
  return dress(root, m);
}
export { flat };
