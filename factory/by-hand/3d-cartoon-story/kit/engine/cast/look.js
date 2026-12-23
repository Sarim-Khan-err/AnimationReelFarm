// The three looks of this kit. Everything in a film is made with one look, so it belongs together:
//   night    glossy toys in a dark room: one warm lamp, neon light from behind, faces that glow
//   story    a picture book: flat light in three steps, dark lines round every shape
//   desert   soft matt figures without a face, low sun, dust
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { op, sculpt, sd } from '/third_party/claymation/lib/claykit.js';

export { op, sd };
export const shade = (c, k) => new THREE.Color(c).multiplyScalar(k);
export const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

export const LOOKS = {
  night: { line: 0, ao: 0.8 },
  story: { line: 0.013, lineColour: 0x1a1730, ao: 0 },
  desert: { line: 0, ao: 1 },
};
let look = 'night';
export const useLook = (name) => { if (!LOOKS[name]) throw new Error(`There is no look "${name}"`); look = name; };
export const isLook = (name) => look === name;

// Light in three steps: shade, half, full.
export const steps = new THREE.DataTexture(new Uint8Array([118, 196, 255]), 3, 1, THREE.RedFormat);
steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;

const known = new Map();
// shine: 0 is matt, 1 is a glossy toy. glow: how much light the thing gives by itself.
export function paint(colour, { shine = 0.8, glow = 0, metal = 0, clear = 1, both = false } = {}) {
  const key = [look, new THREE.Color(colour).getHex(), shine, glow, metal, clear, both].join();
  if (known.has(key)) return known.get(key);
  const side = both ? THREE.DoubleSide : THREE.FrontSide;
  const seeThrough = clear < 1 ? { transparent: true, opacity: clear, depthWrite: false } : {};
  const own = { color: colour, side, vertexColors: true, ...(glow && { emissive: colour, emissiveIntensity: glow }), ...seeThrough };
  const material = look === 'story'
    ? new THREE.MeshToonMaterial({ ...own, gradientMap: steps })
    : look === 'night'
      ? new THREE.MeshPhysicalMaterial({ ...own, roughness: 0.75 - 0.5 * shine, metalness: metal, clearcoat: shine, clearcoatRoughness: 0.14, envMapIntensity: 0.35 + shine * 0.65 })
      : new THREE.MeshPhysicalMaterial({ ...own, roughness: 0.95 - 0.3 * shine, metalness: metal, sheen: 0.6, sheenRoughness: 0.7, sheenColor: new THREE.Color(colour).lerp(new THREE.Color(0xffffff), 0.4), envMapIntensity: 0.3 });
  known.set(key, material);
  return material;
}

const lines = new Map();
function outline(geometry, wide) {
  const width = LOOKS[look].line * wide;
  if (!lines.has(width)) {
    const m = new THREE.MeshBasicMaterial({ color: LOOKS[look].lineColour, side: THREE.BackSide });
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += normalize(normal) * ${width.toFixed(4)};`); };
    m.customProgramCacheKey = () => `line${width}`;
    lines.set(width, m);
  }
  return new THREE.Mesh(geometry, lines.get(width));
}

const white = (g) => { if (!g.attributes.color) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };

// A geometry with the material of this look, its shadow and its line.
export function mesh(geometry, colour, { line = 1, shadow = true, ...finish } = {}) {
  const m = new THREE.Mesh(white(geometry), colour.isMaterial ? colour : paint(colour, finish));
  m.castShadow = shadow && !(finish.clear < 1); m.receiveShadow = true;
  if (LOOKS[look].line && line && !(finish.clear < 1)) m.add(outline(geometry, line));
  return m;
}

// A smooth shape from a distance function, such as op.blend(0.05, sd.sphere(...), sd.capsule(...)).
export const form = (f, bounds, colour, { detail = 44, ...finish } = {}) => mesh(sculpt(f, bounds, { detail, ao: LOOKS[look].ao, aoReach: 0.2 }), colour, finish);
// A box with round edges.
export const block = (w, h, d, colour, { r = 0.05, ...finish } = {}) => mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), colour, finish);
export const ball = (r, colour, finish) => mesh(new THREE.SphereGeometry(r, 40, 28), colour, finish);
export const rod = (r, h, colour, { top = r, ...finish } = {}) => mesh(new THREE.CylinderGeometry(top, r, h, 40), colour, finish);
export const at = (object, x = 0, y = 0, z = 0, turnY = 0, turnX = 0, turnZ = 0) => { object.position.set(x, y, z); object.rotation.set(turnX, turnY, turnZ); return object; };
export const group = (...parts) => new THREE.Group().add(...parts);

// What shiny things mirror: soft panels in a dark room. panels: [[colour, strength, [x, y, z], [w, h]], ...]
export function mirror(renderer, panels, wall = 0x0b0a14) {
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: wall, side: THREE.BackSide })));
  for (const [colour, strength, place, [w, h]] of panels) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(strength), side: THREE.DoubleSide }));
    p.position.set(...place); p.lookAt(0, 0, 0); room.add(p);
  }
  const make = new THREE.PMREMGenerator(renderer);
  const { texture } = make.fromScene(room, 0.02);
  make.dispose();
  return texture;
}

// The main lamp follows a person: call follow(x, z) on every picture.
export function lamps({ key = 0xffe2c4, power = 2.4, from = [-2.2, 3.4, 3.2], sky = 0x8f9cff, ground = 0x40304a, fill = 0.6, rims = [], points = [], reach = 2.4, look: aim = [0, 0.9, 0], soft = 5 } = {}) {
  const sun = new THREE.DirectionalLight(key, power);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = soft; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: 24 });
  const all = group(sun, sun.target, new THREE.HemisphereLight(sky, ground, fill));
  const back = rims.map(([colour, p, place]) => { const l = new THREE.DirectionalLight(colour, p); all.add(l, l.target); l.userData.from = place; return l; });
  for (const [colour, p, place, far = 5] of points) { const l = new THREE.PointLight(colour, p, far, 1.6); l.position.set(...place); all.add(l); }
  all.userData.follow = (x = 0, z = 0) => {
    for (const [l, place] of [[sun, from], ...back.map((b) => [b, b.userData.from])]) { l.target.position.set(aim[0] + x, aim[1], aim[2] + z); l.position.set(aim[0] + x + place[0], aim[1] + place[1], aim[2] + z + place[2]); }
  };
  all.userData.follow();
  return all;
}
