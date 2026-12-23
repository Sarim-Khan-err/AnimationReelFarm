// toys.js: a town of soft, matte, slightly lumpy toys: people with round eyes, mud-brick houses, palms, pots, awnings.
// Everything is made in code. A grown-up is 1.15 units tall, a door 1.3, a house 2 to 3.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { surface, dress } from './materials.js';

const TAU = Math.PI * 2;
export const dice = (seed = 1) => { let s = (seed * 7919 + 13) % 2147483647; return (a = 0, b = 1) => a + (b - a) * ((s = (s * 16807) % 2147483647) / 2147483647); };
const lerp = (a, b, t) => a + (b - a) * t;

// Matte toy plastic or painted clay. bleed keeps the shadows warm and soft.
const kept = new Map();
export function clay(colour, more = {}) {
  const key = colour + JSON.stringify(more);
  if (!kept.has(key)) kept.set(key, surface({ colour, rough: 0.82, coat: 0.05, coatRough: 0.5, bleed: [0.16, 0.12, 0.09], bump: { size: 0.05, depth: 0.0035 }, inside: more.inside ?? colour, marble: 0.08, ...more }));
  return kept.get(key);
}

// Soft bumps, like clay that was pressed by hand. size: distance between bumps, amount: their height.
function wave(x, y, z, s) {
  return Math.sin(x * s + 1.7 * Math.sin(y * s * 0.7)) * Math.sin(y * s * 1.1 + 1.3 * Math.sin(z * s * 0.8)) + 0.6 * Math.sin(z * s * 1.3 + x * s * 0.6 + 2);
}
export function lump(geometry, amount = 0.012, size = 0.3, seed = 0) {
  geometry.deleteAttribute('uv');
  geometry.deleteAttribute('normal');
  const g = mergeVertices(geometry, 1e-5);
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, s = TAU / size;
  for (let i = 0; i < p.count; i++) {
    const k = amount * 0.7 * wave(p.getX(i) + seed * 3.1, p.getY(i) + seed * 1.7, p.getZ(i) - seed * 2.3, s);
    p.setXYZ(i, p.getX(i) + n.getX(i) * k, p.getY(i) + n.getY(i) * k, p.getZ(i) + n.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}
// A block with round edges and soft bumps.
export function block(w, h, d, { r = 0.08, amount = 0.012, size = 0.7, seed = 0, step = 0.09 } = {}) {
  const n = (v) => Math.max(4, Math.min(48, Math.round(v / step)));
  const g = new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d)), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  const R = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(THREE.MathUtils.clamp(v.x, -w / 2 + R, w / 2 - R), THREE.MathUtils.clamp(v.y, -h / 2 + R, h / 2 - R), THREE.MathUtils.clamp(v.z, -d / 2 + R, d / 2 - R));
    v.sub(c);
    if (v.lengthSq() > 1e-12) v.normalize().multiplyScalar(R);
    v.add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return new THREE.Mesh(lump(g, amount, size, seed));
}
export const orb = (r, { amount = 0, size = 0.2, seed = 0, detail = 40 } = {}) => new THREE.Mesh(lump(new THREE.SphereGeometry(r, detail, Math.round(detail * 0.65)), amount, size, seed));
// A turned shape. points: [radius, height] from bottom to top.
export const turned = (points, { amount = 0.006, size = 0.25, seed = 0, sides = 48, smooth = true } = {}) => {
  const p = points.map(([a, b]) => new THREE.Vector2(a, b));
  return new THREE.Mesh(lump(new THREE.LatheGeometry(smooth ? new THREE.SplineCurve(p).getPoints(48).map((q) => q.setX(Math.max(0, q.x))) : p, sides), amount, size, seed));
};
export const stick = (r, h, seed = 0) => new THREE.Mesh(lump(new THREE.CapsuleGeometry(r, h, 6, 18), r * 0.12, 0.2, seed));

const put = (root, mesh, material, x = 0, y = 0, z = 0, o) => { dress(mesh, material, o); mesh.position.set(x, y, z); root.add(mesh); return mesh; };

// A person. hat: 'cap' | 'turban' | 'scarf' | 'hair' | 'bun' | 'straw' | 'none'. robe: long clothes instead of trousers.
//   const p = figure({ clothes: '#e8743b', hat: 'turban', beard: '#4a3426' });
//   p.set({ walk: t * 1.6, look: [0.3, 0], smile: 1, brow: 0.4, blink: 0, open: 0, left: [0.3, 0.7, 0.2], right: null, nod: 0, turn: 0, tilt: 0, squash: 0 })
export function figure({ skin = '#c98d62', clothes = '#e8743b', trousers = '#5b4a3c', shoes = '#4a3426', hat = 'cap', hatColour = '#f2ead8', beard = null, robe = true, belt = null, child = false, wide = 1, seed = 1 } = {}) {
  const tint = (c, more) => clay(c, { cuttable: false, ...more }); // people are never cut
  const root = new THREE.Group(), all = new THREE.Group(), head = new THREE.Group(), trunk = new THREE.Group();
  root.add(all);
  all.add(trunk);
  const S = tint(skin, { bleed: [0.3, 0.13, 0.08] }), C = tint(clothes), black = tint('#17110d', { rough: 0.25, coat: 1, coatRough: 0.05, bump: null }), white = tint('#ffffff', { rough: 0.35, coat: 0.7, coatRough: 0.12, bump: null, bleed: [0.1, 0.1, 0.1] });
  const low = robe ? 0.13 : 0.24;
  const body = put(trunk, turned([[0, low], [0.2 * wide, low], [0.245 * wide, low + 0.05], [0.235 * wide, 0.4], [0.185 * wide, 0.6], [0.135, 0.72], [0.08, 0.79], [0, 0.8]], { amount: 0.008, seed }), C);
  body.scale.z = 0.86;
  if (belt) { const b = put(trunk, new THREE.Mesh(lump(new THREE.TorusGeometry(0.222 * wide, 0.028, 14, 60).rotateX(Math.PI / 2), 0.004, 0.2, seed)), tint(belt), 0, 0.44); b.scale.z = 0.88; }
  // Head
  trunk.add(head);
  head.position.y = 0.92;
  const skull = put(head, orb(0.205, { amount: 0.007, size: 0.3, seed }), S);
  skull.scale.set(1.02, 0.97, 0.96);
  put(head, orb(0.038, { amount: 0.003, seed }), S, 0, -0.02, 0.2).scale.set(1, 0.9, 1);
  for (const s of [1, -1]) put(head, orb(0.042), S, 0.2 * s, -0.01, 0).scale.set(0.55, 1, 0.9);
  const eyes = [1, -1].map((s) => {
    const e = new THREE.Group();
    e.position.set(0.072 * s, 0.045, 0.148);
    head.add(e);
    put(e, orb(0.058, { detail: 32 }), white);
    const pupil = put(e, orb(0.027, { detail: 24 }), black);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0625, 32, 16, 0, TAU, 0, Math.PI / 2));
    put(e, lid, tint(skin, { bleed: [0.3, 0.13, 0.08], side: THREE.DoubleSide }));
    const brow = put(head, new THREE.Mesh(new THREE.CapsuleGeometry(0.0125, 0.062, 6, 12).rotateZ(Math.PI / 2)), tint(beard ?? '#3a281c'), 0.076 * s, 0.138, 0.178);
    return { pupil, lid, brow, s };
  });
  const lashMat = tint('#3a281c', { rough: 0.6 });
  for (const e of eyes) { // a closed eye is a small arch
    const pts = Array.from({ length: 9 }, (_, i) => { const u = (i / 8 - 0.5) * 2; return new THREE.Vector3(u * 0.046, 0.014 - 0.024 * u * u, 0.066 - 0.024 * u * u); });
    e.shut = put(e.lid.parent, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0068, 10)), lashMat, 0, -0.012, 0.0);
  }
  const mouthMat = tint('#5a1f1c', { rough: 0.5 });
  const curveMouth = [1, -1].map((d) => { // d = 1 smile, -1 sad
    const pts = Array.from({ length: 9 }, (_, i) => { const u = (i / 8 - 0.5) * 2; return new THREE.Vector3(u * 0.052, d * 0.024 * u * u, -0.012 * u * u); });
    return put(head, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0075, 10)), mouthMat, 0, -0.095, 0.186);
  });
  const hole = put(head, orb(0.03, { detail: 24 }), mouthMat, 0, -0.095, 0.178);
  if (beard) {
    const b = put(head, orb(0.15, { amount: 0.02, size: 0.09, seed }), tint(beard), 0, -0.13, 0.05);
    b.scale.set(1.12, 0.85, 0.95);
    for (const s of [1, -1]) { const m = put(head, new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.06, 6, 12)), tint(beard), 0.036 * s, -0.062, 0.19); m.rotation.set(0, 0, 1.15 * s); }
  }
  const H = tint(hatColour);
  if (hat === 'cap') put(head, turned([[0.0, 0.2], [0.13, 0.19], [0.185, 0.13], [0.2, 0.06], [0.19, 0.045], [0, 0.06]], { amount: 0.004, seed }), H).position.y = 0.045;
  if (hat === 'turban') {
    for (let i = 0; i < 4; i++) { const r = put(head, new THREE.Mesh(lump(new THREE.TorusGeometry(0.168 - i * 0.026, 0.05, 16, 60).rotateX(Math.PI / 2), 0.006, 0.12, seed + i)), H, 0, 0.158 + i * 0.043, -0.02); r.rotation.set(0.16 * (i % 2 ? 1 : -1) - 0.1, 0, 0.13 * (i % 2 ? -1 : 1)); }
    put(head, orb(0.07), H, 0, 0.3, -0.02);
  }
  if (hat === 'scarf') {
    const g = new THREE.SphereGeometry(0.232, 48, 32), m = put(head, new THREE.Mesh(lump(g, 0.008, 0.2, seed)), H, 0, 0.012, -0.052);
    m.scale.set(1.04, 1.08, 1);
    const drape = put(head, turned([[0, -0.36], [0.2, -0.35], [0.23, -0.28], [0.17, -0.12], [0.19, 0], [0, 0]], { amount: 0.01, seed }), H, 0, 0, -0.04);
    drape.scale.z = 0.8;
  }
  if (hat === 'hair' || hat === 'bun') {
    const m = put(head, orb(0.218, { amount: 0.012, size: 0.1, seed }), H, 0, 0.045, -0.04);
    m.scale.set(1.04, 0.95, 0.98);
    if (hat === 'bun') put(head, orb(0.085, { amount: 0.008, size: 0.08, seed }), H, 0, 0.27, -0.06);
  }
  if (hat === 'straw') {
    put(head, turned([[0, 0.2], [0.1, 0.19], [0.15, 0.1], [0.17, 0.035], [0.3, 0.0], [0.33, -0.012], [0.32, -0.03], [0.17, 0.005], [0, 0.01]], { amount: 0.005, seed }), H, 0, 0.1, 0).rotation.x = -0.06;
  }
  // Legs and arms. Hands and feet are pulled to where they should be; a ball hides every joint.
  const T = robe ? tint(clothes) : tint(trousers), limb = (r, m) => { const g = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 20, 1, true).rotateX(Math.PI / 2)); g.add(c); dress(g, m); all.add(g); return g; };
  const span = (g, a, b) => { g.position.copy(a).add(b).multiplyScalar(0.5); g.scale.set(1, 1, a.distanceTo(b)); g.lookAt(g.parent.localToWorld(b.clone())); };
  const legs = [1, -1].map((s) => ({ s, leg: limb(0.062, T), foot: put(all, orb(0.085, { amount: 0.004, seed }), tint(shoes)) }));
  for (const l of legs) l.foot.scale.set(0.85, 0.62, 1.35);
  const arms = [1, -1].map((s) => ({ s, up: limb(0.052, C), low: limb(0.049, C), elbow: put(all, orb(0.0525, { detail: 24 }), C), shoulder: put(all, orb(0.06, { detail: 24 }), C), hand: put(all, orb(0.057, { amount: 0.004, seed }), S) }));
  const hold = { left: arms[0].hand, right: arms[1].hand };
  const set = ({ walk = null, look = [0, 0], blink = 0, brow = 0, smile = 0.5, open = 0, left = null, right = null, nod = 0, turn = 0, tilt = 0, lean = 0, squash = 0 } = {}) => {
    const w = walk == null ? 0 : walk * TAU, go = walk == null ? 0 : 1, bob = go * 0.022 * Math.abs(Math.sin(w));
    all.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5);
    trunk.position.y = bob;
    trunk.rotation.set(lean + go * 0.05, 0, go * 0.05 * Math.sin(w));
    head.rotation.set(nod, turn, tilt - go * 0.04 * Math.sin(w));
    head.position.y = 0.92;
    for (const e of eyes) {
      const x = THREE.MathUtils.clamp(look[0], -1, 1) * 0.55, y = THREE.MathUtils.clamp(look[1], -1, 1) * 0.5;
      e.pupil.position.set(Math.sin(x) * Math.cos(y), Math.sin(y), Math.cos(x) * Math.cos(y)).multiplyScalar(0.0385);
      e.lid.rotation.x = lerp(-0.75, 1.62, blink);
      e.shut.visible = blink > 0.9;
      e.brow.position.y = 0.112 + 0.018 * Math.max(0, brow) - 0.006 * Math.max(0, -brow);
      e.brow.rotation.z = e.s * (0.42 * Math.min(0, -Math.abs(brow)) * (brow > 0 ? 0.35 : -1)) - 0.08 * e.s;
    }
    curveMouth[0].visible = open < 0.05 && smile >= 0;
    curveMouth[1].visible = open < 0.05 && smile < 0;
    curveMouth[0].scale.y = Math.max(0.12, smile);
    curveMouth[1].scale.y = Math.max(0.12, -smile);
    hole.visible = open >= 0.05;
    hole.scale.set(1.15 - 0.2 * open, 0.4 + 1.1 * open, 0.55);
    all.updateMatrixWorld(true);
    for (const l of legs) {
      const p = Math.sin(w + (l.s > 0 ? 0 : Math.PI)), lift = Math.max(0, Math.cos(w + (l.s > 0 ? 0 : Math.PI)));
      const foot = new THREE.Vector3(0.088 * l.s, 0.05 + go * 0.07 * lift, 0.03 + go * 0.15 * p), hip = new THREE.Vector3(0.085 * l.s, 0.3 + bob, 0);
      l.foot.position.copy(foot);
      l.foot.rotation.x = -go * 0.35 * lift;
      span(l.leg, hip, foot.clone().add(new THREE.Vector3(0, 0.02, -0.03)));
    }
    trunk.updateMatrix();
    for (const a of arms) {
      const aim = a.s > 0 ? left : right, p = Math.sin(w + (a.s > 0 ? Math.PI : 0));
      const S0 = new THREE.Vector3(0.142 * a.s * Math.sqrt(wide), 0.665, 0).applyMatrix4(trunk.matrix);
      const H0 = aim ? new THREE.Vector3(...aim) : new THREE.Vector3(0.262 * a.s * Math.sqrt(wide), 0.36, 0.03).applyMatrix4(trunk.matrix).add(new THREE.Vector3(0, 0, go * 0.13 * p));
      const reach = H0.distanceTo(S0), long = 0.36;
      if (reach > long) H0.lerpVectors(S0, H0, long / reach);
      const d = H0.clone().sub(S0), bend = Math.sqrt(Math.max(0, (long / 2) ** 2 - (d.length() / 2) ** 2));
      const out = new THREE.Vector3(0.75 * a.s, -0.55, -0.35).projectOnPlane(d.clone().normalize()).normalize();
      const E = S0.clone().add(H0).multiplyScalar(0.5).addScaledVector(out, bend);
      a.shoulder.position.copy(S0); a.elbow.position.copy(E); a.hand.position.copy(H0);
      span(a.up, S0, E);
      span(a.low, E, H0.clone().lerp(E, 0.12));
    }
    return p;
  };
  if (child) root.scale.setScalar(0.72);
  const p = { root, head, set, hold, body };
  set();
  return p;
}

// Arched opening: a dark or painted leaf in a round-topped frame.
function arch(w, h, depth) {
  const s = new THREE.Shape(), r = w / 2;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0);
  return new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 4, curveSegments: 24 }));
}
export const SAND = ['#e3b27c', '#dba36c', '#e9bf8f', '#d2965f', '#edc99c'];
const PAINT = ['#2f8f9d', '#3f7fb5', '#c9573a', '#5a9a5f', '#e0a93b'];

// A mud-brick house. It stands on y = 0 and its door looks to +z.
// roof: 'flat' | 'dome' | 'stairs'. Colours come from the seed when you leave them out.
export function house({ w = 1.9, h = 1.9, d = 1.8, colour = null, paint = null, roof = 'flat', door = true, windows = 2, awning = null, beams = true, seed = 1 } = {}) {
  const root = new THREE.Group(), R = dice(seed), wall = clay(colour ?? SAND[Math.floor(R(0, 5))], { bump: { size: 0.09, depth: 0.007 }, spots: { colour: '#cf9a66', size: 0.7, amount: 0.3 } }), trim = clay('#f3e3c6'), p = paint ?? PAINT[Math.floor(R(0, 5))], leaf = clay(p), dark = clay('#4b3020'), wood = clay('#8a5a35', { bump: { size: 0.03, depth: 0.003, stretch: [2, 0.2, 2] } });
  put(root, block(w, h, d, { r: 0.13, amount: 0.03, size: 1.1, seed }), wall, 0, h / 2, 0);
  put(root, block(w + 0.07, 0.17, d + 0.07, { r: 0.075, amount: 0.018, size: 0.6, seed: seed + 1 }), wall, 0, h, 0);
  const front = d / 2 + 0.012;
  let used = 0;
  if (door) {
    const x = windows > 0 ? -w * 0.2 : 0;
    put(root, arch(0.62, 1.12, 0.05), trim, x, 0, front);
    put(root, arch(0.5, 1.04, 0.05), leaf, x, 0, front + 0.035);
    put(root, orb(0.028), clay('#e9c46a', { rough: 0.4 }), x + 0.16, 0.5, front + 0.12);
    put(root, block(0.78, 0.09, 0.3, { r: 0.04, seed }), trim, x, 0.04, front + 0.13);
    used = 1;
  }
  const spots = [[w * 0.24, h * 0.44], [-w * 0.2, h * 0.79], [w * 0.24, h * 0.79]].filter((q, i) => i > 0 || used);
  for (const [x, y] of spots.slice(0, windows)) {
    if (y < 1.35 && y > 0.95 && x < 0) continue;
    put(root, arch(0.38, 0.5, 0.03), trim, x, y - 0.22, front);
    put(root, arch(0.27, 0.41, 0.03), dark, x, y - 0.19, front + 0.03);
    for (const s of [1, -1]) put(root, block(0.15, 0.42, 0.035, { r: 0.015, amount: 0.002 }), leaf, x + 0.27 * s, y + 0.0, front + 0.045).rotation.y = -0.35 * s;
  }
  if (beams) for (let i = 0; i < Math.floor(w / 0.36); i++) put(root, stick(0.045, 0.2, i), wood, -w / 2 + 0.28 + i * 0.36, h - 0.24, d / 2 + 0.06).rotation.x = Math.PI / 2;
  if (awning) {
    const g = new THREE.Group(), n = 7, wide = w * 0.94;
    for (let i = 0; i < n; i++) put(g, block(wide / n + 0.004, 0.035, 0.72, { r: 0.016, amount: 0.002 }), clay(i % 2 ? '#f6ead2' : awning), -wide / 2 + (i + 0.5) * (wide / n), 0, 0.36);
    g.position.set(0, 1.42, d / 2);
    g.rotation.x = 0.36;
    root.add(g);
    for (const s of [1, -1]) put(root, stick(0.026, 1.1), wood, s * wide * 0.47, 0.58, d / 2 + 0.64);
  }
  if (roof === 'dome') put(root, turned([[Math.min(w, d) * 0.4, 0], [Math.min(w, d) * 0.4, 0.1], [Math.min(w, d) * 0.34, 0.38], [Math.min(w, d) * 0.18, 0.62], [0, 0.7]], { amount: 0.015, size: 0.5, seed }), clay('#f1dcb6'), 0, h + 0.06, 0);
  if (roof === 'stairs') { put(root, block(w * 0.5, 0.75, d * 0.55, { r: 0.09, amount: 0.02, seed: seed + 4 }), wall, w * 0.2, h + 0.4, -d * 0.16); put(root, arch(0.36, 0.56, 0.03), dark, w * 0.2, h + 0.06, d * 0.125); }
  return root;
}

// A wind tower: a tall chimney whose slots catch the wind above the roofs.
export function windTower({ w = 0.72, h = 1.9, colour = '#e3b27c', slots = 4 } = {}) {
  const root = new THREE.Group(), wall = clay(colour, { bump: { size: 0.09, depth: 0.007 } }), dark = clay('#6b472d'), wood = clay('#8a5a35');
  const t = 0.09, open = h * 0.4;
  // Four posts and three fins leave real openings, so that air can go in.
  put(root, block(w, 0.14, w, { r: 0.05, seed: 3 }), wall, 0, h, 0);
  for (const x of [1, -1]) for (const z of [1, -1]) put(root, block(t, open + 0.1, t, { r: 0.03, seed: 5 }), wall, x * (w / 2 - t / 2), h - open / 2 - 0.03, z * (w / 2 - t / 2));
  for (let i = 1; i <= slots - 1; i++) for (const [a, b] of [[1, 0], [0, 1]]) for (const s of [1, -1]) { const u = -w / 2 + (i * w) / slots; put(root, block(a ? w * 0.13 : 0.05, open + 0.04, a ? 0.05 : w * 0.13, { r: 0.015, amount: 0.003 }), wall, a ? u : s * (w / 2 - 0.03), h - open / 2 - 0.03, a ? s * (w / 2 - 0.03) : u); }
  const low = h - open;
  for (const [x, z, a, b] of [[0, w / 2 - t / 2, w, t], [0, -w / 2 + t / 2, w, t], [w / 2 - t / 2, 0, t, w], [-w / 2 + t / 2, 0, t, w]]) put(root, block(a, low, b, { r: 0.03, amount: 0.012, seed: 7 }), wall, x, low / 2, z);
  for (const s of [1, -1]) put(root, block(w * 1.05, open * 0.98, 0.03, { r: 0.01, amount: 0.002 }), dark, 0, h - open / 2, 0).rotation.y = (s * Math.PI) / 4; // walls inside that turn the wind down
  for (const y of [low - 0.12, h - 0.02]) for (const s of [1, -1]) put(root, stick(0.028, w * 1.25), wood, s * w * 0.27, y, 0).rotation.x = Math.PI / 2;
  return root;
}

export function palm({ h = 2.4, seed = 1 } = {}) {
  const root = new THREE.Group(), R = dice(seed), bark = clay('#9b6b42'), lean = R(-0.35, 0.35), n = 9;
  let x = 0;
  for (let i = 0; i < n; i++) { const u = i / (n - 1); x = lean * u * u; put(root, turned([[0, 0], [0.085, 0], [0.115 - 0.03 * u, 0.24], [0.06, (h / n) * 1.12], [0, (h / n) * 1.12]], { amount: 0.004, seed: i }), bark, x, u * h * (1 - 1 / n), 0); }
  const crown = new THREE.Group();
  crown.position.set(x, h * 0.98, 0);
  root.add(crown);
  for (let i = 0; i < 9; i++) {
    const long = 0.95, m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14)), p = m.geometry.attributes.position;
    for (let k = 0; k < p.count; k++) { const u = (p.getX(k) + 1) / 2, wide = Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.08)), 0.7); p.setXYZ(k, u * long, p.getY(k) * 0.028 + 0.34 * u - 0.85 * u * u, p.getZ(k) * 0.13 * wide); }
    m.geometry.computeVertexNormals();
    put(crown, m, clay(i % 2 ? '#5f9e4a' : '#4d8a45'), 0, 0.02, 0).rotation.set(0, (i / 9) * TAU + R(-0.2, 0.2), R(-0.1, 0.2));
  }
  for (let i = 0; i < 4; i++) put(crown, orb(0.055), clay('#b5642e'), 0.09 * Math.cos(i * 1.6), -0.04, 0.09 * Math.sin(i * 1.6));
  return root;
}
export function pot({ h = 0.42, colour = '#c0673c', plant = false, seed = 1 } = {}) {
  const root = new THREE.Group();
  put(root, turned([[0, 0], [0.32 * h, 0.01], [0.5 * h, 0.42 * h], [0.34 * h, 0.82 * h], [0.3 * h, 0.88 * h], [0.38 * h, h], [0.3 * h, h], [0.24 * h, 0.86 * h], [0, 0.8 * h]], { amount: 0.006, seed }), clay(colour));
  if (plant) for (let i = 0; i < 9; i++) { const a = i * 2.4; const m = put(root, orb(0.12, { amount: 0.015, size: 0.12, seed: i }), clay(i % 2 ? '#6aa84f' : '#57923f'), Math.cos(a) * 0.11, h + 0.08 + (i % 3) * 0.08, Math.sin(a) * 0.11); m.scale.setScalar(0.8); }
  return root;
}
// Cloth between two walls. sway(t)
export function sail({ w = 2, d = 0.9, colour = '#e8743b', sag = 0.16 } = {}) {
  const g = new THREE.PlaneGeometry(w, d, 30, 12).rotateX(-Math.PI / 2), m = new THREE.Mesh(g);
  dress(m, clay(colour, { side: THREE.DoubleSide, cuttable: false, emissive: colour, glow: 0.3 }));
  const rest = g.attributes.position.array.slice();
  m.sway = (t) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = rest[i * 3] / (w / 2), z = rest[i * 3 + 2]; p.setY(i, -sag * (1 - x * x) + 0.02 * Math.sin(t * 2.4 + x * 3 + z * 5)); } p.needsUpdate = true; g.computeVertexNormals(); };
  m.sway(0);
  return m;
}
export function lamp({ on = 1 } = {}) {
  const root = new THREE.Group();
  put(root, stick(0.03, 1.5), clay('#5b4030'), 0, 0.78, 0);
  put(root, orb(0.11), clay('#ffd98a', { emissive: '#ffb84a', glow: 2.4 * on, cuttable: false }), 0, 1.66, 0, { cast: false });
  put(root, turned([[0, 0.12], [0.05, 0.1], [0.15, 0], [0, 0.01]], { amount: 0 }), clay('#5b4030'), 0, 1.74, 0);
  return root;
}
export function basket(colours = ['#d9512c'], seed = 1) {
  const root = new THREE.Group(), R = dice(seed);
  put(root, turned([[0, 0], [0.17, 0], [0.22, 0.13], [0.24, 0.16], [0.2, 0.16], [0, 0.1]], { amount: 0.004, seed }), clay('#b98149', { bump: { size: 0.02, depth: 0.004, stretch: [0.4, 3, 0.4] } }));
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.045 * Math.sqrt(i); put(root, orb(0.055), clay(colours[i % colours.length], { rough: 0.55 }), Math.cos(a) * r, 0.17 + 0.05 * (1 - r / 0.2) + R(0, 0.02), Math.sin(a) * r); }
  return root;
}

// Ground, hills and sky. sky: [top, bottom]
export function land({ ground = '#e6bd8d', sky = ['#6fb4e8', '#d9ecf5'], hills = '#d6a273', size = 60 } = {}) {
  const root = new THREE.Group();
  const g = new THREE.Mesh(new THREE.CircleGeometry(size, 96).rotateX(-Math.PI / 2));
  dress(g, clay(ground, { cuttable: false, bump: { size: 0.22, depth: 0.012 }, spots: { colour: '#d3a06a', size: 1.6, amount: 0.45 } }), { cast: false });
  root.add(g);
  const R = dice(5), m = clay(hills, { cuttable: false });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, r = R(24, 34), k = orb(R(4, 8), { amount: 0.3, size: 6, seed: i, detail: 48 }); put(root, k, m, Math.cos(a) * r, -1, Math.sin(a) * r, { cast: false }); k.scale.y = R(0.35, 0.8); }
  const dome = new THREE.SphereGeometry(size * 0.98, 48, 32), c = new Float32Array(dome.attributes.position.count * 3), A = new THREE.Color(sky[0]), B = new THREE.Color(sky[1]);
  for (let i = 0; i < c.length / 3; i++) new THREE.Color().lerpColors(B, A, Math.min(1, Math.max(0, dome.attributes.position.getY(i) / size) * 2.4)).toArray(c, i * 3);
  dome.setAttribute('color', new THREE.BufferAttribute(c, 3));
  root.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false })));
  return root;
}

// A whole town around one street along z. width: from wall to wall. rows: houses on every side.
export function town({ seed = 3, rows = 5, width = 2.1, depth = 3, towers = 0.3, palms = 0.35 } = {}) {
  const root = new THREE.Group(), R = dice(seed), houses = [];
  for (let k = -depth; k <= depth; k++) {
    if (k === 0) continue;
    const side = Math.sign(k), row = Math.abs(k) - 1;
    for (let i = 0; i < rows; i++) {
      const w = R(1.7, 2.3), h = R(1.5, 2.5) + (row === 0 ? 0.3 : 0), d = R(1.7, 2.2);
      const m = house({ w, h, d, seed: Math.round(R(1, 900)), roof: ['flat', 'flat', 'stairs', 'dome'][Math.floor(R(0, 4))], awning: row === 0 && R() < 0.4 ? ['#d9573b', '#2f8f9d', '#e0a93b'][Math.floor(R(0, 3))] : null, windows: Math.floor(R(1, 4)) });
      m.position.set(side * (width / 2 + d / 2 + row * 3.0 + R(0, 0.12)), 0, (i - (rows - 1) / 2) * 2.42 + R(-0.1, 0.1) + (row % 2 ? 1 : 0));
      m.rotation.y = -side * Math.PI / 2 + R(-0.05, 0.05);
      root.add(m);
      houses.push(m);
      if (R() < towers) { const t = windTower({ h: R(1.4, 1.9) }); t.position.set(-w * 0.2, h, -d * 0.2); m.add(t); }
      if (R() < palms) { const t = palm({ h: R(1.9, 2.8), seed: i + k * 9 + 40 }); t.position.set(side * (width / 2 + row * 3.0 + d + 0.42), 0, m.position.z + 1.2); root.add(t); }
    }
  }
  root.userData.houses = houses;
  return root;
}
