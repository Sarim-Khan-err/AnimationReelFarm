// Parts for a quiet place in a PlayStation 2 game: land, sea, sky, trees made of cards, cottages, a pier, boats, flowers.
// Built on ../ps2kit/ps2-kit.js (MIT, Artem Novitckii): its Build modeller, its light per corner, its people and its Stage.
// PS2 is not PS1: textures bend correctly and are soft, corners don't jump. The age shows in the shapes, the cards, the fog and the light.
import * as THREE from "three";
import { Build, mat, tex, rect, speckle, shade, G, group, rr, rnd, pick, clamp, lerp, smooth, hash, hex, Sprites } from "../ps2kit/ps2-kit.js";
export { THREE, group, rr, pick, clamp, lerp, smooth, hash, Sprites };

// ------------------------------------------------------------ painted textures, 64 to 256 px
const daub = (g, w, h, n, colours, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = pick(colours); g.globalAlpha = 0.25 + rnd() * 0.6; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rr(a, b), rr(a, b) * 0.6, rnd() * 3.1, 0, 6.3); g.fill(); } g.globalAlpha = 1; };
export const GRASS = tex(128, 128, (g) => { rect(g, 0, 0, 128, 128, "#c9c9c9"); daub(g, 128, 128, 500, ["#a8a8a8", "#e6e6e6", "#8f8f8f", "#d8d8d8"], 1, 5); for (let i = 0; i < 900; i++) { g.strokeStyle = pick(["#777", "#fff", "#aaa"]); g.globalAlpha = 0.5; g.beginPath(); const x = rnd() * 128, y = rnd() * 128; g.moveTo(x, y); g.lineTo(x + rr(-2, 2), y - rr(2, 6)); g.stroke(); } g.globalAlpha = 1; });
const LEAF = tex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); for (let i = 0; i < 190; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 50, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d; g.save(); g.translate(x, y); g.rotate(rnd() * 6.28); g.fillStyle = pick(["#5f7a34", "#7c9a40", "#48622a", "#93ae52", "#3a5124"]); g.beginPath(); g.moveTo(-9, 0); g.lineTo(0, -5); g.lineTo(10, 0); g.lineTo(0, 5); g.fill(); g.restore(); } }, { mip: false });
const BARK = tex(64, 128, (g) => { rect(g, 0, 0, 64, 128, "#7a5a40"); for (let i = 0; i < 90; i++) rect(g, rnd() * 64, rnd() * 128, rr(1, 4), rr(10, 40), pick(["#5c412e", "#8f6d50", "#4a3324", "#6b4d36"])); });
const PLASTER = (base) => tex(128, 128, (g) => { rect(g, 0, 0, 128, 128, base); speckle(g, 0, 0, 128, 128, 900, 0.14, 0.3, 3); shade(g, 0, 84, 128, 44, "rgba(70,50,30,0)", "rgba(70,50,30,.5)"); });
const THATCH = tex(128, 128, (g) => { rect(g, 0, 0, 128, 128, "#a5814c"); for (let i = 0; i < 700; i++) rect(g, rnd() * 128, rnd() * 128, 1.4, rr(8, 22), pick(["#7d5e34", "#c39c60", "#92703f", "#d2b076", "#6d5130"])); for (let y = 0; y < 128; y += 32) shade(g, 0, y, 128, 8, "rgba(50,30,10,.55)", "rgba(50,30,10,0)"); });
const WOOD = tex(128, 64, (g) => { rect(g, 0, 0, 128, 64, "#a08262"); for (let y = 0; y < 64; y += 16) { rect(g, 0, y, 128, 15, pick(["#a4866a", "#94765a", "#ae9072"])); rect(g, 0, y + 15, 128, 1.5, "#4e3a2a"); for (let i = 0; i < 26; i++) rect(g, rnd() * 128, y + rnd() * 14, rr(8, 30), 1, "rgba(60,40,26,.4)"); } });
const STONE = tex(128, 128, (g) => { rect(g, 0, 0, 128, 128, "#6f6a64"); for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) { rect(g, x * 22 + (y % 2) * 11 - 10, y * 16 + 1, 20, 14, pick(["#9a948b", "#8a847c", "#a8a297", "#7f7a74"])); } speckle(g, 0, 0, 128, 128, 700, 0.25, 0.2, 2); });
const DOOR = (c) => tex(64, 128, (g) => { rect(g, 0, 0, 64, 128, "#5a4331"); rect(g, 5, 5, 54, 123, c); for (let x = 5; x < 59; x += 11) rect(g, x, 5, 1.6, 123, "rgba(0,0,0,.4)"); rect(g, 8, 34, 48, 4, "rgba(20,14,10,.6)"); rect(g, 8, 94, 48, 4, "rgba(20,14,10,.6)"); rect(g, 47, 66, 6, 6, "#e6c878"); });
const WINDOW = (lit) => tex(64, 64, (g) => { rect(g, 0, 0, 64, 64, "#e9e1cf"); rect(g, 6, 6, 52, 52, lit ? "#ffcf73" : "#3f5266"); if (!lit) { g.fillStyle = "rgba(190,215,235,.55)"; g.beginPath(); g.moveTo(6, 40); g.lineTo(36, 6); g.lineTo(50, 6); g.lineTo(6, 56); g.fill(); } rect(g, 30, 6, 4, 52, "#e9e1cf"); rect(g, 6, 29, 52, 4, "#e9e1cf"); });
const FLOWERS = tex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); for (let i = 0; i < 46; i++) { const x = rr(8, 120), top = rr(12, 80); g.strokeStyle = pick(["#4d6b2c", "#6b8a3a", "#38521f"]); g.lineWidth = 2.4; g.beginPath(); g.moveTo(64 + (x - 64) * 0.7, 128); g.quadraticCurveTo(x, 100, x, top); g.stroke(); if (i % 3) { g.fillStyle = pick(["#ffffff", "#ffffff", "#f0f0f0"]); for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 4, top + Math.sin(k * 1.26) * 4, 3.4, 0, 6.3); g.fill(); } rect(g, x - 1.5, top - 1.5, 3, 3, "#e8b83c"); } } }, { mip: false });
const TUFT = tex(64, 64, (g) => { g.clearRect(0, 0, 64, 64); for (let i = 0; i < 34; i++) { const x = rr(14, 50); g.strokeStyle = pick(["#6f8c3a", "#8aa84a", "#54702c", "#a3bd62"]); g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x, 34, x + rr(-15, 15), rr(4, 30)); g.stroke(); } }, { mip: false });

// ------------------------------------------------------------ sky and sea
const dome = (radius) => new THREE.SphereGeometry(radius, 24, 14);
export function skyDome(parent) {
  const u = { top: { value: new THREE.Vector3(0.2, 0.42, 0.78) }, low: { value: new THREE.Vector3(0.78, 0.86, 0.9) }, sunC: { value: new THREE.Vector3(1, 0.9, 0.7) }, sun: { value: new THREE.Vector3(0, 0.3, -1) }, cloud: { value: 0.7 }, T: { value: 0 } };
  const m = new THREE.Mesh(dome(330), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform vec3 top, low, sunC, sun; uniform float cloud, T; varying vec3 d;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec3 v = normalize(d); float y = max(v.y, 0.); vec3 c = mix(low, top, smoothstep(0., .55, y)); vec2 q = v.xz / (y + .16) + vec2(T * .01, 0.);
        float f = n(q * 1.6) * .5 + n(q * 3.9 + 5.) * .3 + n(q * 9.3) * .2; float k = smoothstep(.5, .72, f) * cloud * smoothstep(.02, .14, y); float u = max(dot(v, normalize(sun)), 0.);
        c = mix(c, mix(vec3(.96), sunC, .4), k); c += sunC * (pow(u, 420.) * 1.4 + pow(u, 14.) * .28); gl_FragColor = vec4(c, 1.); }` }));
  m.renderOrder = -20; m.frustumCulled = false; parent.add(m); return { mesh: m, u };
}
// The sea lies at height 0, because the Stage mirrors the world at height 0.
export function sea(stage, parent, { size = 340, tint = "#2f6f86", deep = "#1d4a63" } = {}) {
  const u = { ...G, ...stage.mirror, T: { value: 0 }, a: { value: new THREE.Vector3(...hex(tint)) }, b: { value: new THREE.Vector3(...hex(deep)) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size, 20, 20).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: "uniform mat4 uTM; varying vec4 vR; varying vec3 vW; varying float vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vR = uTM * w; vec4 v = viewMatrix * w; vD = -v.z; gl_Position = projectionMatrix * v; }",
    fragmentShader: `uniform sampler2D tM; uniform vec3 a, b, uFogC, uEye, uKeyC, uKeyD; uniform vec2 uFogR; uniform float T; varying vec4 vR; varying vec3 vW; varying float vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec2 p = vW.xz; float w1 = n(p * vec2(.5, 1.5) + vec2(T * .25, T * .5)), w2 = n(p * vec2(1.3, 3.6) - vec2(T * .3, -T * .6)), w = w1 * .6 + w2 * .4;
        float gr = 1. - abs(normalize(uEye - vW).y); vec3 c = mix(b, a, w); vec3 r = texture2D(tM, vR.xy / vR.w + vec2((w - .5) * .03, (w - .5) * .05)).rgb;
        c = mix(c, r, .18 + .55 * gr * gr); c += uKeyC * smoothstep(.70, .82, w) * .32; gl_FragColor = vec4(mix(c, uFogC, clamp((vD - uFogR.x) / (uFogR.y - uFogR.x), 0., 1.)), 1.); }` }));
  m.frustumCulled = false; parent.add(m); stage.dry.push(m); return { mesh: m, u };
}

// ------------------------------------------------------------ land: one grid, height and colour from two functions of (x, z)
export function land(parent, height, colour, { x0 = -60, x1 = 60, z0 = -120, z1 = 24, step = 1.5, metres = 3 } = {}) {
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step), P = [], U = [], C = [], I = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * step, z = z0 + j * step; P.push(x, height(x, z), z); U.push(x / metres, z / metres); C.push(...colour(x, z)); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat({ map: GRASS })); m.frustumCulled = false; parent.add(m); return m;
}

// ------------------------------------------------------------ cards: flat pictures of leaves or flowers with hard cut-out edges
function cards(list, material, parent) {                                 // list: [centre, half width, half height, turn, tip, normal, colour]
  const P = [], N = [], U = [], C = [], e = new THREE.Euler(), a = new THREE.Vector3(), q = [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, -1, 0, 0], [1, 1, 1, 1], [-1, 1, 0, 1]];
  for (const [c, w, h, turn, tip, n, col] of list) for (const [x, y, u, v] of q) { a.set(x * w, y * h, 0).applyEuler(e.set(tip, turn, 0, "YXZ")); P.push(c[0] + a.x, c[1] + a.y, c[2] + a.z); N.push(...n); U.push(u, v); C.push(...col); }
  const g = new THREE.BufferGeometry(); for (const [k, d, s] of [["position", P, 3], ["normal", N, 3], ["uv", U, 2], ["color", C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, s));
  const m = new THREE.Mesh(g, material); m.frustumCulled = false; parent.add(m); return m;
}
export function tree(parent, x, y, z, { height = 6, crown = 2.6, count = 26, tint = [1.5, 1.45, 1.2], lean = 0.3 } = {}) {
  const trunk = new Build(), n = 8, H = height * 0.62;
  trunk.at(x, y - 0.3, z).loft([[0.42, 0, 0], [0.26, 0.22, 0.1], [0.2, 0.6, 0.5], [0.14, 1, 1]].map(([r, k, l]) => Build.ring(r * height / 6, r * height / 6, k * H, n, l * lean, 0)));
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + rnd(), b = [Math.cos(a) * crown * 0.6 + lean, H + crown * 0.45 + rnd() * 0.6, Math.sin(a) * crown * 0.6]; trunk.beam([lean * 0.7, H * 0.8, 0], b, 0.13 * height / 6); }
  trunk.mesh(mat({ map: BARK }), parent, { crease: 60 });
  const list = [], cy = y + H + crown * 0.55;
  for (let i = 0; i < count; i++) {
    const a = i * 2.4, v = 1 - (i + 0.5) / count * 1.7, r = Math.sqrt(Math.max(0, 1 - v * v)) * crown * 0.72, d = [Math.cos(a) * r, v * crown * 0.62, Math.sin(a) * r], l = Math.hypot(...d) || 1, k = 0.62 + 0.38 * clamp(v + 0.55);
    list.push([[x + lean + d[0], cy + d[1], z + d[2]], crown * 0.62, crown * 0.52, a + rr(-0.6, 0.6), rr(-0.5, 0.2), [d[0] / l, d[1] / l * 0.8 + 0.3, d[2] / l], tint.map((q) => q * k)]);
  }
  return cards(list, mat({ map: LEAF, alpha: "cut" }), parent);
}
// Flowers or grass standing on the land. `where` gives [x, z] for each one.
export function plants(parent, height, where, { flowers = false, size = 0.45, colours = ["#ffffff"], bright = 1 } = {}) {
  return cards(where.map(([x, z]) => { const s = size * rr(0.7, 1.25), c = hex(pick(colours)).map((v) => v * bright); return [[x, height(x, z) + s * 0.92, z], s, s, rnd() * 3.1, rr(-0.12, 0.12), [0, 1, 0], c]; }), mat({ map: flowers ? FLOWERS : TUFT, alpha: "cut" }), parent);
}

// ------------------------------------------------------------ things people made
export function cottage(parent, x, y, z, turn, { w = 5, d = 4, h = 2.5, roof = 2.3, wall = "#e6d6b4", door = "#2f6a7a", lit = { value: 0 } } = {}) {
  const g = group(parent, x, y, z); g.rotation.y = turn; const W = PLASTER(wall), b = new Build();
  b.box(w, h + 1, d, 0, h / 2 - 0.5, 0, { faces: "lrfb" }); b.tri([w / 2, h, d / 2], [w / 2, h, -d / 2], [w / 2, h + roof * 0.94, 0]); b.tri([-w / 2, h, -d / 2], [-w / 2, h, d / 2], [-w / 2, h + roof * 0.94, 0]); b.mesh(mat({ map: W }), g);
  const r = new Build(), o = 0.45, e = h - 0.35;                        // thatch: thick, with rounded edges
  for (const s of [1, -1]) { const q = (u, yy, zz) => [u * (w / 2 + o), yy, s * zz], f = [q(-1, e, d / 2 + o), q(1, e, d / 2 + o), q(1, h + roof, 0), q(-1, h + roof, 0)]; r.quad(...(s > 0 ? f : [f[1], f[0], f[3], f[2]]), 6, 4, [0, 0, 3, 1.6]); const t = [q(-1, e - 0.28, d / 2 + o - 0.12), q(1, e - 0.28, d / 2 + o - 0.12), f[1], f[0]]; r.quad(...(s > 0 ? t : [t[1], t[0], t[3], t[2]]), 4, 1, [0, 0, 3, 0.2], 0.6); }
  for (const s of [1, -1]) r.tri([s * (w / 2 + o), e, d / 2 + o], [s * (w / 2 + o), e, -d / 2 - o], [s * (w / 2 + o), h + roof, 0], [0, 0], [1.5, 0], [0.7, 1]);
  r.mesh(mat({ map: THATCH }), g);
  new Build().box(0.7, 1.9, 0.7, w * 0.3, h + roof * 0.75, -0.2).mesh(mat({ map: STONE }), g);
  new Build().quad([-0.5, 0, d / 2 + 0.03], [0.5, 0, d / 2 + 0.03], [0.5, 2, d / 2 + 0.03], [-0.5, 2, d / 2 + 0.03]).mesh(mat({ map: DOOR(door) }), g);
  new Build().box(1.5, 0.22, 0.8, 0, 0, d / 2 + 0.4).mesh(mat({ map: STONE }), g);
  const day = mat({ map: WINDOW(false), env: 0.25 }), night = mat({ map: WINDOW(true), glow: 1.1 }), win = [];
  for (const [wx, wz, side] of [[-1.55, d / 2 + 0.03, 0], [1.55, d / 2 + 0.03, 0], [w / 2 + 0.03, 0, 1], [-w / 2 - 0.03, 0, -1]]) { const m = new Build().quad([-0.45, 0.95, 0], [0.45, 0.95, 0], [0.45, 1.85, 0], [-0.45, 1.85, 0]).mesh(day, g); m.position.set(wx, 0, wz); m.rotation.y = side * Math.PI / 2; win.push(m); }
  return { g, light(k) { for (const m of win) m.material = k > 0.5 ? night : day; }, chimney: new THREE.Vector3(w * 0.3, h + roof * 0.75 + 1, -0.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn).add(new THREE.Vector3(x, y, z)) };
}
export function lighthouse(parent, x, y, z, h = 13) {
  const g = group(parent, x, y, z), skin = tex(64, 128, (c) => { rect(c, 0, 0, 64, 128, "#efe9dc"); for (const [a, b] of [[20, 24], [70, 24]]) rect(c, 0, a, 64, b, "#b8483c"); speckle(c, 0, 0, 64, 128, 500, 0.16, 0.2, 3); });
  new Build().loft([[1.9, 0], [1.55, 0.35], [1.25, 0.75], [1.15, 1]].map(([r, k]) => Build.ring(r, r, k * h, 12))).mesh(mat({ map: skin }), g, { crease: 60 });
  new Build().ink("#40464e").tube(1.7, 1.7, 0.25, 12, h).at(0, h + 1.9, 0).tube(1.15, 0.1, 1, 10).mesh(mat({}), g); const lamp = new Build().ink("#fff0c0").tube(0.85, 0.85, 1.7, 8, h + 0.25).mesh(mat({ glow: 0.4, env: 0.3 }), g);
  return { g, lamp, top: new THREE.Vector3(x, y + h + 1, z) };
}
export function pier(parent, a, b, width = 1.8, y = 0.75) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), g = group(parent, a[0], 0, a[2]); g.rotation.y = Math.atan2(B.x - A.x, B.z - A.z);
  const p = new Build(); for (let i = 0; i < L / 0.32; i++) p.box(width + rr(-0.08, 0.08), 0.07, 0.28, rr(-0.03, 0.03), y, i * 0.32 + 0.16); p.mesh(mat({ map: WOOD }), g);
  const q = new Build(); for (let i = 0; i <= L / 2.6; i++) for (const s of [-1, 1]) q.at(s * width * 0.52, -1.6, i * 2.6).tube(0.11, 0.1, y + 2.4, 7); q.mesh(mat({ map: BARK }), g); return g;
}
export function boat(parent, x, z, turn, paint = "#c8503c") {
  const g = group(parent, x, 0, z); g.rotation.y = turn; const n = 9, ring = (k, w, top, keel) => [...Array(n)].map((_, i) => { const a = Math.PI * i / (n - 1); return [Math.cos(a) * w, lerp(top, keel, Math.sin(a)), k]; });
  const S = [[-1.9, 0.5, 0.55, 0.0], [-1.1, 0.72, 0.48, -0.25], [0.2, 0.78, 0.46, -0.3], [1.3, 0.5, 0.58, -0.2], [2.1, 0.04, 0.85, 0.25]].map((s) => ring(...s));
  const hull = new Build().ink(paint); for (let i = 0; i + 1 < S.length; i++) for (let j = 0; j + 1 < n; j++) hull.quad(S[i][j + 1], S[i + 1][j + 1], S[i + 1][j], S[i][j]); hull.mesh(mat({ map: WOOD }), g, { crease: 50 });
  new Build().box(1.35, 0.06, 0.3, 0, 0.32, -0.9).box(1.4, 0.06, 0.3, 0, 0.32, 0.4).mesh(mat({ map: WOOD }), g); return g;
}
export function fence(parent, height, pts) {
  const b = new Build(); for (let i = 0; i + 1 < pts.length; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.6)); for (let k = 0; k < n; k++) { const p = (q) => { const x = lerp(x0, x1, q / n), z = lerp(z0, z1, q / n); return [x, height(x, z), z]; }, A = p(k), B = p(k + 1); b.beam([A[0], A[1] - 0.2, A[2]], [A[0] + rr(-0.04, 0.04), A[1] + 1.05, A[2]], 0.13); for (const y of [0.45, 0.85]) b.beam([A[0], A[1] + y + rr(-0.05, 0.05), A[2]], [B[0], B[1] + y + rr(-0.05, 0.05), B[2]], 0.08); } }
  return b.mesh(mat({ map: BARK, tint: "#cbb79c" }), parent);
}
// Washing on a line, moving with the wind.
export function washing(parent, a, b, colours = ["#f4efe2", "#dfe8ee", "#f4efe2", "#e8c9b8"]) {
  const g = group(parent), rope = new Build().ink("#5b4a38"); for (const p of [a, b]) rope.beam([p[0], p[1] - 0.2, p[2]], [p[0], p[1] + 1.9, p[2]], 0.1); rope.beam([a[0], a[1] + 1.8, a[2]], [b[0], b[1] + 1.8, b[2]], 0.025).mesh(mat({ map: BARK }), g);
  const cloth = colours.map((c, i) => { const k = (i + 0.7) / (colours.length + 0.4), m = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.85, 4, 4).translate(0, -0.42, 0), mat({ tint: c })); m.geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(75).fill(1), 3)); m.position.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k) + 1.79, lerp(a[2], b[2], k)); m.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2; g.add(m); return m; });
  return (t) => cloth.forEach((m, i) => { const p = m.geometry.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, -p.getY(k) * (0.22 + 0.16 * Math.sin(t * 2.6 + i + p.getX(k) * 3)) * 0.8); p.needsUpdate = true; m.geometry.computeVertexNormals(); });
}
// Gulls: two triangles each, on slow circles.
export function gulls(parent, n = 5, [cx, cy, cz] = [10, 12, -30]) {
  const list = [...Array(n)].map((_, i) => { const g = group(parent), w = [1, -1].map((s) => { const q = group(g); new Build().ink("#f3f3ee").tri([0, 0, 0.16], [0, 0, -0.16], [s * 0.85, 0, -0.1]).mesh(mat({ glow: 0.35 }), q); return q; }); return { g, w, r: 5 + hash(i) * 9, s: 0.25 + hash(i, 2) * 0.2, y: hash(i, 5) * 4, p: hash(i, 7) * 6.28 }; });
  return (t) => list.forEach((b, i) => { const a = b.p + t * b.s; b.g.position.set(cx + Math.cos(a) * b.r, cy + b.y, cz + Math.sin(a) * b.r); b.g.rotation.y = -a; const f = Math.sin(t * 7 + i) * (Math.sin(t * 0.8 + i * 2) > 0 ? 0.45 : 0.08) + 0.12; b.w[0].rotation.z = f; b.w[1].rotation.z = -f; });
}
