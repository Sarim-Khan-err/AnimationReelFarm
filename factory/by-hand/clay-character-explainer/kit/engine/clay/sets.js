// Small sets, built the way a model maker builds them: every brick, board and stone is its own lump of clay.
// One unit is one head of a character. The front of a set looks along +z.
import * as THREE from 'three';
import { clay, combed, hash, make, noise3, op, sd } from './clay.js';

const { blend, carve, move, rotateX, rotateZ, skin, union } = op;
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k);
const group = (...parts) => new THREE.Group().add(...parts);

// Light for one set: a soft main lamp, a weak fill from everywhere and a rim from behind. All three belong to the set, so
// each set has its own light. flicker(pose) changes the lamp a little on every pose, as real lamps do.
export function lamps({ key = 0xfff0dc, power = 2.8, from = [-2.4, 3.4, 3.4], fill = 0xdfe8ff, ground = 0xc79f83, fillPower = 1.15, rim = 0xdfeaff, rimPower = 1.4, rimFrom = [2, 2.6, -3], look = [0, 0.2, 0], reach = 2.6, extra = [] } = {}) {
  const main = new THREE.DirectionalLight(key, power);
  main.position.set(...look).add(new THREE.Vector3(...from));
  main.target.position.set(...look);
  main.castShadow = true;
  main.shadow.mapSize.set(2048, 2048);
  main.shadow.radius = 5;
  main.shadow.bias = -0.0005;
  main.shadow.normalBias = 0.02;
  Object.assign(main.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: 14 });
  const back = new THREE.DirectionalLight(rim, rimPower);
  back.position.set(...look).add(new THREE.Vector3(...rimFrom));
  back.target.position.set(...look);
  const points = extra.map(({ at, colour, power: p, far = 6 }) => { const l = new THREE.PointLight(colour, p, far, 1.6); l.position.set(...at); l.userData.power = p; return l; });
  const all = group(main, main.target, back, back.target, new THREE.HemisphereLight(fill, ground, fillPower), ...points);
  all.userData.flicker = (pose, much = 0.016) => {
    main.intensity = power * (1 + (hash(pose, 1) - 0.5) * 2 * much);
    points.forEach((l, i) => { l.intensity = l.userData.power * (1 + (hash(pose, 5 + i) - 0.5) * 0.16); });
  };
  return all;
}

// A big painted card far behind the set.
export function sky({ top = 0x1d2a4f, low = 0x4a5f92, glow = null, at = [0, 2, -9], size = [22, 16] } = {}) {
  const g = new THREE.PlaneGeometry(...size, 60, 44);
  const pos = g.attributes.position, colour = new Float32Array(pos.count * 3), a = new THREE.Color(top), b = new THREE.Color(low), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const [x, y] = [pos.getX(i), pos.getY(i)];
    const k = THREE.MathUtils.clamp(0.5 - y / size[1] + 0.13 * noise3(x * 0.5, y * 0.9, 0, 4), 0, 1);
    c.copy(a).lerp(b, k * k * (3 - 2 * k));
    if (glow) c.lerp(new THREE.Color(glow.colour), Math.exp(-(((x - glow.at[0]) ** 2 + (y - glow.at[1]) ** 2) / glow.size ** 2)) * 0.8);
    c.toArray(colour, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  const card = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  card.position.set(...at);
  return card;
}

export const lit = (colour, power = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), fog: false });

export function moon({ at = [2.2, 4.2, -8.5], size = 0.75, colour = 0xfff0c4 } = {}) {
  const m = make(carve(0.03, sd.sphere(0, 0, 0, size), union(...[[0.3, 0.2, 0.18], [-0.25, 0.32, 0.12], [-0.1, -0.3, 0.2]].map(([x, y, r]) => sd.sphere(x * size, y * size, size * 0.98, r * size)))), [-size, -size, -size, size, size, size].map((v) => v * 1.06), colour, { seed: 9, detail: 26 / size });
  m.material.emissive = new THREE.Color(colour); m.material.emissiveIntensity = 0.85;
  m.position.set(...at); m.castShadow = false;
  return m;
}

// A wall of separate bricks. holes: [[x, y, w, h], ...] openings, measured from the middle of the bottom edge.
export function bricks({ width = 3, height = 4, brick = [0.36, 0.15], gap = 0.026, deep = 0.1, colour = 0xa8533c, mortar = 0xcdb9a1, holes = [], seed = 1, detail = 44 } = {}) {
  const [bw, bh] = brick;
  const cell = (x, y) => { const row = Math.floor(y / bh), off = (row % 2) * 0.5 * bw; const col = Math.floor((x + off) / bw); return [col, row, (col + 0.5) * bw - off, (row + 0.5) * bh]; };
  const open = (x, y) => { let d = Infinity; for (const [hx, hy, w, h] of holes) d = Math.min(d, Math.max(Math.abs(x - hx) - w / 2, Math.abs(y - hy - h / 2) - h / 2)); return d; };
  const f = (x, y, z) => {
    const [c, r, cx, cy] = cell(x, y), n = hash(c + seed * 13, r);
    const qx = Math.abs(x - cx) - bw / 2 + gap / 2 + 0.035, qy = Math.abs(y - cy) - bh / 2 + gap / 2 + 0.035, qz = Math.abs(z) - deep - n * 0.018 + 0.035;
    const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - 0.035;
    return Math.max(Math.min(d, Math.abs(z) - deep + 0.035), -open(x, y));
  };
  const tone = new THREE.Color();
  const paint = (x, y, z) => {
    const [c, r, cx, cy] = cell(x, y);
    if (Math.abs(x - cx) > bw / 2 - gap * 0.5 || Math.abs(y - cy) > bh / 2 - gap * 0.5) return tone.set(mortar);
    return tone.set(colour).multiplyScalar(0.72 + 0.5 * hash(c * 3 + seed, r * 7)).lerp(new THREE.Color(0x7a5a4a), 0.25 * hash(c, r + 50));
  };
  return make(f, [-width / 2, 0, -deep - 0.03, width / 2, height, deep + 0.03], 0, { seed, detail, lumps: 0.6, dents: 6, paint });
}

// Round stones set in a floor, y = 0.
export function cobbles({ width = 6, depth = 8, stone = 0.3, colour = 0x6d7488, joint = 0x474c5e, detail = 24, seed = 3 } = {}) {
  const at = (x, z) => { const r = Math.floor(z / stone), off = (r % 2) * 0.5 * stone, c = Math.floor((x + off) / stone); return [c, r, (c + 0.5) * stone - off, (r + 0.5) * stone]; };
  const f = (x, y, z) => {
    const [c, r, cx, cz] = at(x, z), n = hash(c + seed, r);
    return Math.min(y + 0.05, sd.ellipsoid(cx, -0.03 + n * 0.02, cz, stone * 0.47, 0.085, stone * 0.45)(x, y, z));
  };
  const tone = new THREE.Color();
  return make(f, [-width / 2, -0.12, -depth, width / 2, 0.12, 1.5], 0, { seed, detail, lumps: 0.5, dents: 0, ao: 1, paint: (x, y, z) => { const [c, r] = at(x, z); return y < -0.035 ? tone.set(joint) : tone.set(colour).multiplyScalar(0.72 + 0.55 * hash(c, r * 3)); } });
}

const board = (w, h, d, colour, { seed = 1, along = 'x', detail = 60, ...more } = {}) =>
  make(combed(sd.box(0, 0, 0, w / 2, h / 2, d / 2, Math.min(w, h, d) * 0.28), (x, y, z) => (along === 'x' ? y : x) + 0.3 * z, { every: 0.09, deep: 0.006, seed }), [-w / 2 - 0.03, -h / 2 - 0.03, -d / 2 - 0.03, w / 2 + 0.03, h / 2 + 0.03, d / 2 + 0.03], colour, { seed, detail, lumps: 0.7, dents: 3, ...more });
export const place = (object, x = 0, y = 0, z = 0, turn = 0) => { object.position.set(x, y, z); object.rotation.y = turn; return object; };

// A window: a frame, bars, a sill. panes: how many across and down. The middle of its bottom edge is at 0, 0.
export function windowFrame({ width = 1.4, height = 1.9, bar = 0.1, colour = 0xe9e2d0, panes = [2, 2], glass = true, light = null, seed = 1, detail = 60, arch = 0xc9b49a } = {}) {
  const g = new THREE.Group();
  const side = (x) => place(board(bar, height, bar * 1.3, colour, { seed: seed + x * 10, along: 'y', detail }), x, height / 2);
  g.add(side(-width / 2 + bar / 2), side(width / 2 - bar / 2));
  g.add(place(board(width, bar, bar * 1.3, colour, { seed: seed + 3, detail }), 0, height - bar / 2), place(board(width, bar, bar * 1.3, colour, { seed: seed + 4, detail }), 0, bar / 2));
  for (let i = 1; i < panes[0]; i++) g.add(place(board(bar * 0.6, height, bar * 0.8, colour, { seed: seed + 5 + i, along: 'y', detail }), -width / 2 + (width * i) / panes[0], height / 2));
  for (let i = 1; i < panes[1]; i++) g.add(place(board(width, bar * 0.6, bar * 0.8, colour, { seed: seed + 8 + i, detail }), 0, (height * i) / panes[1]));
  g.add(place(board(width + 0.36, 0.13, 0.36, arch, { seed: seed + 11, detail }), 0, -0.05, 0.12), place(board(width + 0.3, 0.2, 0.2, arch, { seed: seed + 12, detail }), 0, height + 0.1, 0.03));
  if (light) { const m = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.96, height * 0.96), lit(light.colour, light.power)); g.add(place(m, 0, height / 2, -0.05)); }
  else if (glass) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.96, height * 0.96), new THREE.MeshPhysicalMaterial({ color: 0xbfd6ea, transparent: true, opacity: 0.05, roughness: 0.12, clearcoat: 1, depthWrite: false }));
    m.castShadow = false; g.add(place(m, 0, height / 2, 0)); g.userData.glass = m;
  }
  return g;
}

// The front of a small house. lights: how many of its windows are lit (by number).
export function house({ width = 2.6, floors = 2, colour = 0x9d4d3a, trim = 0xd8ccb6, door = 0x3f5a50, roof = 0x4a4f63, lights = [], pane = 0x1a2238, seed = 1, detail = 26 } = {}) {
  const g = new THREE.Group();
  const tall = floors * 1.75 + 0.35;
  const spots = [];
  for (let f = 0; f < floors; f++) for (const x of [-width * 0.25, width * 0.25]) if (f || x > 0) spots.push([x, f * 1.75 + 0.55]);
  g.add(bricks({ width, height: tall, colour, seed, detail, brick: [0.34, 0.16], holes: [...spots.map(([x, y]) => [x, y, 0.66, 0.95]), [-width * 0.25, 0, 0.72, 1.45]] }));
  spots.forEach(([x, y], i) => { const on = lights.includes(i); g.add(place(windowFrame({ width: 0.7, height: 0.98, bar: 0.07, colour: trim, arch: trim, seed: seed + i, detail: 40, light: on ? { colour: 0xffb54a, power: 1.5 } : { colour: pane, power: 1 } }), x, y, 0.06)); });
  g.add(place(board(0.7, 1.45, 0.1, door, { seed: seed + 20, along: 'y', detail: 40 }), -width * 0.25, 0.72, 0.02));
  g.add(place(make(sd.sphere(0, 0, 0, 0.045), [-0.06, -0.06, -0.06, 0.06, 0.06, 0.06], 0xd9ab46, { detail: 90 }), -width * 0.25 + 0.24, 0.7, 0.1));
  g.add(place(board(width + 0.3, 0.22, 0.42, trim, { seed: seed + 21, detail: 30 }), 0, tall, 0.06));
  const slates = (x, y, z) => { const r = Math.floor(y / 0.16), off = (r % 2) * 0.13; const u = ((x + off) % 0.26 + 0.26) % 0.26 - 0.13; return Math.min((z + y * 0.6 - 0.05) * 0.85, sd.box(0, r * 0.16 + 0.08, -y * 0.6, 0.12, 0.1, 0.1 + 0.02 * hash(Math.floor((x + off) / 0.26), r), 0.03)(u, y, z)); };
  const top = make(slates, [-width / 2 - 0.1, 0, -1.2, width / 2 + 0.1, 1.5, 0.2], roof, { seed: seed + 22, detail: 24, lumps: 0.5, dents: 3 });
  g.add(place(top, 0, tall + 0.08));
  const chimney = bricks({ width: 0.5, height: 1.1, deep: 0.2, colour: shade(colour, 0.85), seed: seed + 4, detail, brick: [0.25, 0.14] });
  g.add(place(chimney, width * 0.28, tall + 0.7, -0.5));
  return g;
}

export function lampPost({ tall = 3.4, colour = 0x2c3140, glow = 0xffc766 } = {}) {
  const g = new THREE.Group();
  const post = blend(0.05, sd.capsule([0, 0, 0], [0, tall, 0], 0.075, 0.05), sd.cylinder(0, 0.12, 0, 0.17, 0.14, 0.05), sd.cylinder(0, 0.9, 0, 0.11, 0.06, 0.04), sd.capsule([-0.22, tall - 0.18, 0], [0.22, tall - 0.18, 0], 0.03));
  g.add(make(post, [-0.3, 0, -0.22, 0.3, tall + 0.06, 0.22], colour, { seed: 71, detail: 46, lumps: 0.9 }));
  const box = blend(0.02, sd.cone(0, tall + 0.5, 0, 0.27, 0.05, 0.22), sd.sphere(0, tall + 0.77, 0, 0.05), sd.cylinder(0, tall + 0.03, 0, 0.14, 0.03, 0.02), ...[0, 1, 2, 3].map((i) => { const a = (i + 0.5) * Math.PI / 2; return sd.capsule([Math.cos(a) * 0.14, tall, Math.sin(a) * 0.14], [Math.cos(a) * 0.23, tall + 0.52, Math.sin(a) * 0.23], 0.024); }));
  g.add(make(box, [-0.32, tall - 0.05, -0.32, 0.32, tall + 0.86, 0.32], colour, { seed: 72, detail: 62, lumps: 0.6 }));
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 18).scale(1, 1.35, 1), lit(glow, 2.6));
  g.add(place(flame, 0, tall + 0.27));
  return g;
}

// A bed seen from its foot, with the person sitting against the pillow: a headboard, a pillow, a patchwork blanket.
export function bed({ wood = 0x8a5a38, pillow = 0xf3ead6, patches = [0xc65b46, 0xe3b04b, 0x5f8f86, 0xe8dcc2, 0x7a6ea3], sheet = 0xf6efdf, seed = 5 } = {}) {
  const g = new THREE.Group();
  const planks = [-1.05, -0.63, -0.21, 0.21, 0.63, 1.05].map((x, i) => place(board(0.38, 2.0 - Math.abs(x) * 0.28, 0.13, shade(wood, 0.86 + 0.25 * hash(i, 3)), { seed: seed + i, along: 'y', detail: 44 }), x, 0.1 - Math.abs(x) * 0.14, -0.72));
  g.add(...planks, place(board(2.65, 0.2, 0.24, wood, { seed: seed + 9, detail: 44 }), 0, 0.98, -0.72));
  for (const s of [-1, 1]) { g.add(place(make(blend(0.04, sd.capsule([0, -1.6, 0], [0, 1.05, 0], 0.12, 0.11), sd.sphere(0, 1.24, 0, 0.17)), [-0.22, -1.7, -0.22, 0.22, 1.45, 0.22], wood, { seed: seed + 12 + s, detail: 42, lumps: 1 }), 1.36 * s, 0, -0.7)); }
  const soft = op.folds(sd.box(0, 0, 0, 0.92, 0.52, 0.24, 0.23), [1, 0.35, 0], 0.42, 0.028, 4);
  g.add(place(make(blend(0.05, soft, sd.sphere(0.9, 0.48, 0, 0.07), sd.sphere(-0.9, 0.48, 0, 0.07)), [-1.05, -0.62, -0.32, 1.05, 0.62, 0.32], pillow, { seed: seed + 14, detail: 44, lumps: 1.6, dents: 9 }), 0, 0.28, -0.42));
  // The blanket: a big soft slab that lies over the chest and falls away to the front.
  const over = (x, y, z) => { const lift = 0.13 * Math.exp(-(x * x) / 0.32); return sd.box(0, 0, 0, 1.5, 0.62, 0.5, 0.3)(x, y - lift * 1.2, z - lift * 1.6); };
  const blanket = op.folds(over, [0.75, 0.3, 0.5], 0.5, 0.045, 8);
  const tone = new THREE.Color();
  const size = 0.34;
  const paint = (x, y, z) => {
    const v = y - z * 0.5, u = x + 0.02 * noise3(x * 4, v * 4, 0, 2);
    const [i, j] = [Math.floor(u / size + 100.5), Math.floor(v / size + 100)];
    const [a, b] = [Math.abs((u / size + 100.5) % 1 - 0.5), Math.abs((v / size + 100) % 1 - 0.5)];
    return Math.max(a, b) > 0.462 ? tone.set(0xf0e2c4) : tone.set(patches[Math.floor(hash(i, j * 3) * patches.length)]);
  };
  g.add(place(make(blanket, [-1.62, -0.75, -0.62, 1.62, 0.95, 0.95], 0, { seed: seed + 15, detail: 46, lumps: 1.5, dents: 10, paint }), 0, -1.12, 0.32));
  const fold = op.folds(sd.capsule([-1.35, -0.06, 0], [1.35, -0.06, 0], 0.13), [1, 0, 0.3], 0.3, 0.022, 3);
  const bent = (x, y, z) => { const lift = 0.13 * Math.exp(-(x * x) / 0.32); return fold(x, (y - lift) * 1.0, (z - lift * 1.6) * 0.8); };
  g.add(place(make(bent, [-1.52, -0.32, -0.3, 1.52, 0.4, 0.55], sheet, { seed: seed + 16, detail: 56, lumps: 1.1, dents: 6 }), 0, -0.5, 0.62));
  return g;
}

// A wall in a room: long strips of clay laid side by side, with a skirting board.
export function wallpaper({ width = 6, height = 5, colours = [0x6f93a5, 0x86a8b5], every = 0.42, floor = -1.9, seed = 6 } = {}) {
  const tone = new THREE.Color();
  const f = (x, y, z) => { const u = (((x / every) % 1) + 1) % 1; return z + 0.012 - 0.02 * Math.sin(u * Math.PI) ** 0.5; };
  const wall = make(f, [-width / 2, 0, -0.1, width / 2, height, 0.06], 0, { seed, detail: 24, lumps: 1.4, dents: 12, ao: 0.1, paint: (x) => tone.set(colours[((Math.floor(x / every) % colours.length) + colours.length) % colours.length]) });
  return place(wall, 0, floor, 0);
}

export function candle({ tall = 0.42, wax = 0xf4e7c8, dish = 0xc49a4a } = {}) {
  const g = new THREE.Group();
  const plate = carve(0.02, blend(0.03, sd.cylinder(0, 0.03, 0, 0.2, 0.035, 0.03), sd.torus(0.23, 0.07, 0, 0.055, 0.018)), sd.cylinder(0, 0.08, 0, 0.16, 0.035, 0.02));
  g.add(make(plate, [-0.24, -0.03, -0.24, 0.32, 0.12, 0.24], dish, { seed: 81, detail: 90, shine: 0.8 }));
  g.add(make(blend(0.02, sd.cylinder(0, 0.04 + tall / 2, 0, 0.075, tall / 2, 0.03), sd.drop(0.06, tall * 0.55, 0.04, 0.026, 0.012, 0.16), sd.drop(-0.05, tall * 0.4, 0.055, 0.024, 0.01, 0.2)), [-0.11, 0, -0.11, 0.11, tall + 0.1, 0.12], wax, { seed: 82, detail: 110, shine: 0.7 }));
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.052, 18, 14).scale(1, 2, 1), lit(0xffc65a, 3));
  g.add(place(flame, 0, tall + 0.17)); g.userData.flame = flame;
  return g;
}

// A long tube to blow through. It points along +z.
export const tube = ({ long = 1.5, colour = 0x8d6a3e, r = 0.045 } = {}) =>
  make(carve(0.01, blend(0.02, move(rotateX(sd.cylinder(0, 0, 0, r, long / 2, 0.02), Math.PI / 2), 0, 0, long / 2), ...[0.03, long * 0.45, long - 0.03].map((z) => move(rotateX(sd.torus(0, 0, 0, r, 0.02), Math.PI / 2), 0, 0, z))), sd.capsule([0, 0, long - 0.15], [0, 0, long + 0.2], r * 0.6)), [-0.1, -0.1, -0.04, 0.1, 0.1, long + 0.04], colour, { seed: 91, detail: 84, lumps: 0.8 });

// A curtain that hangs from y = 0 down to -tall.
export const curtain = ({ width = 0.5, tall = 2, colour = 0xb9503f, seed = 31 } = {}) =>
  make(op.folds((x, y, z) => sd.box(0, -tall / 2, 0, (width / 2) * (0.82 + 0.18 * Math.min(1, Math.abs(y + tall * 0.55) / (tall * 0.4))), tall / 2, 0.05, 0.04)(x, y, z), [1, 0, 0], 0.13, 0.05, seed), [-width / 2 - 0.08, -tall - 0.02, -0.14, width / 2 + 0.08, 0.02, 0.14], colour, { seed, detail: 44, lumps: 1.2, dents: 4 });

export const ballOf = (r, colour, seed = 1) => make(sd.sphere(0, 0, 0, r), Array.from({ length: 6 }, (_, i) => (i < 3 ? -1 : 1) * r * 1.15), colour, { seed, detail: Math.ceil(8 / r), lumps: 0.7, dents: 1 });

// A coin with a rolled edge and a pressed mark.
export const coin = ({ r = 0.13, colour = 0xd79a3c } = {}) =>
  make(carve(0.008, blend(0.01, sd.cylinder(0, 0, 0, r * 0.92, 0.02, 0.014), sd.torus(0, 0, 0, r * 0.92, 0.024)), union(sd.capsule([0, 0.024, -r * 0.45], [0, 0.024, r * 0.45], 0.012), sd.capsule([-r * 0.25, 0.024, -r * 0.3], [0, 0.024, -r * 0.45], 0.012))), [-r * 1.2, -0.05, -r * 1.2, r * 1.2, 0.05, r * 1.2], colour, { seed: 95, detail: 170, shine: 1, lumps: 0.4 });

// Clay that is touched for every picture is never the same twice: call this once for every pose.
export { boil } from '/third_party/claymation/lib/claykit.js';
