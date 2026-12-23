// Three places for a "choose one" video. Each returns { group, update(t) }.
import { THREE, material, mesh, sheet, checker, tex, rng } from "./psx.js";

// An endless checkered floor that ends in fog.
export function floor(look, parent, { a = "#4a4d63", b = "#2c2e44", tile = 1.5, y = -2.6 } = {}) {
  const m = material(look, { map: checker(a, b, 2, 32), repeat: [40 / (tile * 2), 40 / (tile * 2)] });
  return mesh(sheet(40, 40, 26, 26), m, { parent, at: [0, y, -8], turn: [-Math.PI / 2, 0, 0] });
}

// A curtain: a sheet with folds. The folds move a little, all from the time t.
export function curtain(look, parent, { colour = "#b8384e", dark = "#4f1220", w = 14, h = 13, folds = 15, at = [0, 0, 0], turn = 0, sway = 0.06 } = {}) {
  const cloth = tex(32, 64, (g) => { const r = rng(4); g.fillStyle = "#e9e4e4"; g.fillRect(0, 0, 32, 64); for (let i = 0; i < 60; i++) { g.fillStyle = r() < 0.5 ? "#d2caca" : "#fbf6f6"; g.fillRect((r() * 32) | 0, (r() * 64) | 0, 1, 4 + r() * 12); } }, { colours: 16 });
  const n = folds * 4, geo = sheet(w, h, n, 5), step = w / folds;
  const c1 = new THREE.Color().setStyle(colour, THREE.LinearSRGBColorSpace), c2 = new THREE.Color().setStyle(dark, THREE.LinearSRGBColorSpace);
  const fold = (x) => Math.sin((x / step) * Math.PI * 2) * 0.75 + Math.sin((x / step) * Math.PI * 2 * 0.37 + 1.3) * 0.25;
  const m = mesh(geo, material(look, { map: cloth, repeat: [folds, 3] }), { smooth: true, parent, at, turn: [0, turn, 0], paint: (x) => "#" + c2.clone().lerp(c1, fold(x) * 0.5 + 0.5).getHexString(THREE.LinearSRGBColorSpace) });
  const p = geo.attributes.position, base = Float32Array.from(p.array);
  const update = (t) => { for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], low = 0.5 - y / h; p.setZ(i, fold(x) * 0.32 + Math.sin(t * 0.9 + x * 0.8) * sway * low * 2); } p.needsUpdate = true; };
  update(0);
  return { mesh: m, update };
}

export function curtainRoom(look, parent, o = {}) {
  const g = new THREE.Group(); parent.add(g);
  floor(look, g, { a: o.floorA || "#8f7a4e", b: o.floorB || "#3b1420", tile: o.tile || 1, y: -2.6 });
  const cloth = { colour: o.colour, dark: o.dark, h: 15 };
  const c = [curtain(look, g, { ...cloth, w: 15, folds: 16, at: [0, 4.6, -9] }), curtain(look, g, { ...cloth, w: 22, folds: 20, at: [-3, 4.6, -1], turn: Math.PI / 2 }), curtain(look, g, { ...cloth, w: 22, folds: 20, at: [3, 4.6, -1], turn: -Math.PI / 2 })];
  return { group: g, update: (t) => c.forEach((k) => k.update(t)) };
}

export function fogRoom(look, parent, o = {}) {
  const g = new THREE.Group(); parent.add(g); floor(look, g, { a: o.floorA, b: o.floorB, tile: o.tile });
  return { group: g, update() {} };
}

export function starRoom(look, parent, { count = 320, seed = 9 } = {}) {
  const g = new THREE.Group(); parent.add(g); const r = rng(seed), P = [], C = [];
  for (let i = 0; i < count; i++) { const s = r() < 0.12 ? 0.045 : 0.025, x = (r() - 0.5) * 16, y = (r() - 0.5) * 26, z = -10 - r() * 3, k = 0.45 + r() * 0.55; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(x + a * s, y + b * s, z); C.push(k, k, k); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(P.length), 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  const m = new THREE.Mesh(geo, material(look, { glow: 1, fog: false })); m.frustumCulled = false; g.add(m);
  return { group: g, update(t) { g.rotation.z = t * 0.004; } };
}
