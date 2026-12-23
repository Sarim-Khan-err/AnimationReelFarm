// Four things on a breakfast table, from few triangles. Every texture is painted here in code.
import { THREE, material, mesh, lathe, tex, checker, roomShine, rng } from "/retro3d/psx.js";
const SHINE = roomShine();
const glazed = (look, o) => material(look, { env: SHINE, shine: 0.3, spec: 0.7, rim: 0.35, ...o });
const ring = (R, r, a, b, arc) => new THREE.TorusGeometry(R, r, a, b, arc);

export function mug(root, look) {
  const stripes = tex(64, 32, (g) => { g.fillStyle = "#c93a38"; g.fillRect(0, 0, 64, 32); g.fillStyle = "#e9ddc0"; g.fillRect(0, 16, 64, 2); g.fillRect(0, 20, 64, 2); g.fillRect(0, 0, 64, 8); g.fillStyle = "#96262c"; g.fillRect(0, 24, 64, 8); });
  mesh(lathe([[0.001, -0.75], [0.62, -0.75], [0.7, -0.62], [0.7, 0.75], [0.6, 0.75], [0.58, 0.4], [0.001, 0.4]], 10), glazed(look, { map: stripes }), { parent: root });
  mesh(ring(0.36, 0.11, 5, 7, Math.PI * 1.1), glazed(look, { colour: "#d8413c" }), { parent: root, at: [0.66, 0.05, 0], turn: [0, 0, -Math.PI * 0.55] });
  mesh(new THREE.CircleGeometry(0.6, 10), material(look, { colour: "#5a2f1c", env: SHINE, shine: 0.35 }), { parent: root, at: [0, 0.5, 0], turn: [-Math.PI / 2, 0, 0] });
  const puff = tex(32, 32, (g) => { const r = rng(3); for (let i = 0; i < 40; i++) { g.fillStyle = ["#4c4a58", "#3a3846", "#2b2a36"][(r() * 3) | 0]; const a = r() * 6.28, d = r() * 11; g.fillRect(16 + Math.cos(a) * d - 3, 16 + Math.sin(a) * d - 3, 6, 6); } });
  const steam = [0, 1, 2].map(() => mesh(new THREE.PlaneGeometry(0.7, 0.7), material(look, { map: puff, mode: "add", cut: true, glow: 1 }), { parent: root }));
  return (t, alone = 0) => steam.forEach((s, i) => { const k = (t * 0.45 + i / 3) % 1; s.position.set(Math.sin(k * 5 + i * 2) * 0.16, 0.7 + k * (0.75 - alone * 0.45), 0); s.scale.setScalar(Math.max(0.01, 0.35 + k * 0.55 - Math.max(0, k - 0.75) * 3.4)); s.rotation.y = -root.rotation.y; });
}

export function toast(root, look) {
  const s = new THREE.Shape([[-0.72, -0.8], [0.72, -0.8], [0.76, 0.3], [0.92, 0.5], [0.86, 0.78], [0.55, 0.92], [-0.55, 0.92], [-0.86, 0.78], [-0.92, 0.5], [-0.76, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)));
  const crumb = tex(64, 64, (g) => { const r = rng(8); g.fillStyle = "#e2a95c"; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 420; i++) { g.fillStyle = ["#c98a3e", "#f0c27a", "#b87630", "#d99a4a"][(r() * 4) | 0]; g.fillRect((r() * 64) | 0, (r() * 64) | 0, 1 + ((r() * 3) | 0), 1 + ((r() * 2) | 0)); } });
  // the faces show the crumb, the rim shows the crust
  const slab = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false }); slab.translate(0, 0, -0.12);
  const face = material(look, { map: crumb, repeat: [0.5, 0.5], offset: [0.5, 0.5], rim: 0.15 });
  mesh(slab, face, { parent: root, paint: (x, y) => "#ffffff" });
  for (const z of [0.2, -0.2]) mesh(new THREE.BoxGeometry(0.5, 0.42, 0.16), glazed(look, { colour: "#ffe27a", spec: 0.9 }), { parent: root, at: [0.04, 0.12, z], turn: [0, 0, 0.3] });
}

export function egg(root, look) {
  const cup = checker("#f2efe2", "#2b2b3f", 8, 64);
  mesh(lathe([[0.001, -0.95], [0.5, -0.95], [0.46, -0.84], [0.16, -0.66], [0.16, -0.5], [0.5, -0.2], [0.56, 0.08], [0.48, 0.08]], 10), glazed(look, { map: cup }), { parent: root });
  const P = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; P.push([Math.max(0.001, Math.sin(a) * 0.52), -Math.cos(a) * 0.7 * (i > 4 ? 1.12 : 1) + 0.38]); }
  const shell = tex(64, 64, (g) => { const r = rng(12); g.fillStyle = "#f0c9a0"; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 46; i++) { g.fillStyle = r() < 0.5 ? "#c98f63" : "#dba87c"; g.fillRect((r() * 64) | 0, (r() * 64) | 0, 1 + ((r() * 2) | 0), 1); } });
  mesh(lathe(P, 11), glazed(look, { map: shell, spec: 1, shine: 0.16 }), { parent: root });
}

export function cereal(root, look) {
  const band = tex(64, 32, (g) => { g.fillStyle = "#3b7fd0"; g.fillRect(0, 0, 64, 32); g.fillStyle = "#f4ead0"; for (let x = 0; x < 64; x += 16) { g.fillRect(x + 2, 14, 8, 8); } g.fillStyle = "#2a5ba0"; g.fillRect(0, 26, 64, 6); });
  mesh(lathe([[0.001, -0.6], [0.45, -0.6], [0.5, -0.5], [0.95, 0.1], [1.05, 0.42], [0.95, 0.42], [0.8, 0.1]], 12), glazed(look, { map: band }), { parent: root });
  mesh(new THREE.CircleGeometry(0.97, 12), material(look, { colour: "#fff8ea", env: SHINE, shine: 0.12 }), { parent: root, at: [0, 0.3, 0], turn: [-Math.PI / 2, 0, 0] });
  const r = rng(5), hue = ["#e8a03c", "#d8413c", "#5bb56a", "#e8a03c", "#f0c850"], bits = [];
  for (let i = 0; i < 13; i++) { const a = i * 2.4, d = Math.sqrt(i / 13) * 0.74; bits.push(mesh(ring(0.15, 0.065, 4, 6), glazed(look, { colour: hue[i % 5], shine: 0.1 }), { parent: root, at: [Math.cos(a) * d, 0.35, Math.sin(a) * d], turn: [-Math.PI / 2 + (r() - 0.5) * 0.7, (r() - 0.5) * 0.7, 0] })); }
  const spoon = new THREE.Group(); spoon.position.set(0.55, 0.55, 0.25); spoon.rotation.set(0.3, 0, -0.75); root.add(spoon);
  mesh(new THREE.BoxGeometry(0.1, 0.95, 0.05), glazed(look, { colour: "#b9c2d8", shine: 0.6 }), { parent: spoon, at: [0, 0.32, 0] });
  return (t) => bits.forEach((b, i) => { b.position.y = 0.35 + Math.sin(t * 2.2 + i) * 0.03; });
}
