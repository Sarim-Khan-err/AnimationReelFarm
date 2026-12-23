// Small tools on top of third_party/claymation: seeing where a surface is, tool lines, paint, and puffy letters.
import * as THREE from 'three';
import opentype from 'three/addons/libs/opentype.module.js';
import { clay, noise3, op, piece, sd } from '/third_party/claymation/lib/claykit.js';
import { logoShape } from '/third_party/claymation/lib/claytext.js';

export { clay, noise3, op, piece, sd };

// Where the front of a shape is at (x, y): walks from the front to the back until it touches.
export function front(f, x, y, from = 1) {
  let z = from;
  for (let i = 0; i < 90; i++) { const d = f(x, y, z); if (d < 0.0008) break; z -= d * 0.8; }
  return z;
}

// The direction a surface faces at a point.
export function facing(f, x, y, z, e = 0.01) {
  return new THREE.Vector3(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize();
}

// Puts a small piece on a surface, turned the way the surface faces.
export function stick(object, f, x, y, { sink = 0, from = 1, turn = 0 } = {}) {
  const z = front(f, x, y, from);
  const n = facing(f, x, y, z);
  object.position.set(x, y, z).addScaledVector(n, -sink);
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
  object.rotateZ(turn);
  return object;
}

// Lines pressed in with a tool. way: a function that says how far along you are ACROSS the lines, in world units.
export const combed = (f, way, { every = 0.045, deep = 0.012, seed = 1 } = {}) => (x, y, z) => {
  const d = f(x, y, z);
  if (d > deep * 3) return d;
  const u = way(x, y, z) / every + 0.35 * noise3(x * 7, y * 7, z * 7, seed);
  return d + deep * (0.5 + 0.5 * Math.cos(u * Math.PI * 2)) ** 2;
};

// Colours that melt into each other, as if two pieces of clay were kneaded together at the seam.
export function tones(base, patches) {
  const start = new THREE.Color(base);
  const list = patches.map((p) => ({ ...p, colour: new THREE.Color(p.colour) }));
  const out = new THREE.Color();
  return (x, y, z) => {
    out.copy(start);
    for (const { at, size, colour, much = 0.6 } of list) {
      const far = Math.hypot(x - at[0], y - at[1], z - at[2]) / size + 0.12 * noise3(x * 9, y * 9, z * 9, 3);
      out.lerp(colour, much * THREE.MathUtils.smoothstep(1.15 - far, 0, 0.8));
    }
    return out;
  };
}

// The clay of this kit: fingerprints you can see from close by, matt, with a soft shine only where a thumb was.
export const FINISH = { detail: 1.5, prints: 0.75, scale: 3.4, boil: 0.0035, shine: 0.3, tint: 0.9, wax: 0.35 };
export const make = (f, bounds, colour, { seed = 1, detail = 60, lumps = 1, dents = 3, ao = 1, floor = null, paint = null, ...material } = {}) =>
  piece(f, bounds, colour, { seed, detail, lumps, dents, ao: Math.max(ao, 0.01), floor, paint, material: { ...FINISH, ...material } });

const fonts = new Map();
export async function loadFont(url = '/engine/fonts/TitanOne-Regular.ttf') {
  if (!fonts.has(url)) fonts.set(url, fetch(url).then((r) => r.arrayBuffer()).then((b) => opentype.parse(b)));
  return fonts.get(url);
}

// One line of thick letters, each one its own piece of clay, a little crooked. The outline of the font is made fatter,
// then every edge is rolled over, so a letter looks like a cushion with a bevel, not like a cut-out.
//   letters(font, 'WHO WOKE', 0x9fd3ea, { size: 0.3, wide: 1.6 })     size: the height of a capital, wide: the most room it may take
export function letters(font, text, colour, { size = 0.3, wide: fit = 0, depth = 0.44, fat = 0.045, gap = 0.05, crooked = 1, seed = 1, colours = null, glow = 0.2 } = {}) {
  const group = new THREE.Group();
  const cap = font.charToGlyph('H').getBoundingBox();
  const unit = size / (cap.y2 - cap.y1); // one unit of the font in world units
  let x = 0;
  [...text].forEach((letter, n) => {
    const glyph = font.charToGlyph(letter);
    if (letter === ' ') { x += size * 0.42; return; }
    const box = glyph.getBoundingBox();
    const [w, h] = [(box.x2 - box.x1) * unit, (box.y2 - box.y1) * unit];
    const path = glyph.getPath(0, 0, font.unitsPerEm).toPathData(1);
    const shape = logoShape(path, { size: h, depth: size * depth, inflate: size * fat, round: size * depth * 0.49, fillRule: 'nonzero', resolution: 120 });
    const mesh = make(shape.f, shape.bounds, colours?.[n % colours.length] ?? colour, { seed: seed * 31 + n, detail: Math.ceil(26 / size), lumps: 0.55, dents: 3, scale: 5, shine: 0.45 });
    mesh.material.emissive = mesh.material.color.clone(); mesh.material.emissiveIntensity = glow; // a title has its own small lamp
    const lean = (hash(n, seed) - 0.5) * 0.13 * crooked;
    mesh.position.set(x + w / 2, box.y1 * unit + (hash(n, seed + 7) - 0.5) * size * 0.1 * crooked, (hash(n, seed + 3) - 0.5) * size * 0.12);
    mesh.rotation.set((hash(n, seed + 5) - 0.5) * 0.1 * crooked, (hash(n, seed + 9) - 0.5) * 0.16 * crooked, lean);
    mesh.userData.home = mesh.position.clone();
    x += w + size * (gap + fat * 2);
    group.add(mesh);
  });
  const wide = x - size * (gap + fat * 2);
  for (const mesh of group.children) { mesh.position.x -= wide / 2; mesh.userData.home.x -= wide / 2; }
  const k = fit ? Math.min(1, fit / wide) : 1;
  group.scale.setScalar(k);
  group.userData = { width: wide * k, height: size * k };
  return group;
}

// Letters fall in one after the other and squash when they land. pose: how many poses since the first one.
export function dropLetters(group, pose, every = 1) {
  group.children.forEach((mesh, n) => {
    const p = pose - n * every;
    const [y, s] = p < 0 ? [9, 1] : p < 1 ? [0.35, 1.15] : p < 2 ? [0, 0.82] : p < 3 ? [0.02, 1.06] : [0, 1];
    mesh.visible = p >= 0;
    mesh.position.y = mesh.userData.home.y + y;
    mesh.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
  });
}

export const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
