// One place, three slow shots, one sentence. Units are metres, +y is up, the camera walks towards -z.
import { ExplainerStage } from "/core/runtime/stage.js";
import { Stage, mood, person, POSE, kf, G } from "/ps2kit/ps2-kit.js";
import { THREE, group, rr, clamp, lerp, smooth, hash, Sprites, skyDome, sea, land, tree, plants, cottage, lighthouse, pier, boat, fence, washing, gulls } from "/retro3d/world.js";
import { loadFonts, blockText } from "/retro3d/hud.js";
await loadFonts();

const CUTS = [0, 4.6, 9.2, 13.8], TEXT = ["what a quiet harbour", "must feel like..."];
const stage = new ExplainerStage({ id: "a-quiet-harbour", title: "What a quiet harbour must feel like", duration: CUTS[3], fps: 30, aspect: "9:16", bg: "#000", captions: [{ start: 0.3, end: 4.4, text: TEXT.join(" ") }], events: [] });
const canvas = document.createElement("canvas"); Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%" }); stage.glContainer.appendChild(canvas);

// ------------------------------------------------------------ the console: 432 x 768, scaled up soft. Little ghost, little glow: it is a calm day
const ps2 = new Stage(canvas, { w: 432, look: { glow: 0.2, sat: 1.06, exposure: 1.0 } }), scene = ps2.scene;

// ------------------------------------------------------------ the shape of the land
const shore = (z) => 5.5 + 3 * Math.sin(z * 0.07 + 0.6) + 26 * smooth(-62, -88, z) - 2 * smooth(-20, -34, z);
const path = (z) => -0.6 + 1.7 * Math.sin(z * 0.11 + 0.4);
const height = (x, z) => { const d = shore(z) - x, hill = 7 * smooth(12, 46, d) + 4.5 * smooth(8, 24, z) + 4 * smooth(-64, -84, z) * smooth(0, 8, d); const bump = (Math.sin(x * 0.31 + z * 0.17) + Math.sin(x * 0.13 - z * 0.29)) * 0.28 * smooth(3, 10, d); return d < 0 ? Math.max(-3, d * 0.35) : 1.15 * smooth(0, 4, d) + hill + bump * (1 - 0.8 * smooth(2.4, 0.9, Math.abs(x - path(z)))); };
const mixc = (a, b, k) => a.map((v, i) => lerp(v, b[i], clamp(k)));
const ground = (x, z) => { const d = shore(z) - x, n = hash(Math.floor(x * 0.8), Math.floor(z * 0.8)); let c = mixc([0.44, 0.56, 0.24], [0.6, 0.62, 0.28], n); c = mixc([0.92, 0.82, 0.6], c, smooth(1.2, 3.4, d)); c = mixc(c, [0.8, 0.66, 0.47], 1 - smooth(0.8, 1.7, Math.abs(x - path(z)) + n * 0.25)); return c; };

const sky = skyDome(scene), water = sea(ps2, scene);
land(scene, height, ground);

// ------------------------------------------------------------ what stands on it
const homes = [cottage(scene, -5.4, height(-4.4, -3) - 0.1, -3.4, 0.62, { door: "#2f7a86" }), cottage(scene, -6.6, height(-6, -17), -17, 0.95, { wall: "#e9cdb0", door: "#a8483a" }), cottage(scene, -5.4, height(-5, -31), -31, 0.8, { wall: "#dfe2d2", door: "#4d6a3a" }), cottage(scene, -12.5, height(-12, -24), -24, 0.7, { wall: "#ecdcbc", door: "#3a5a8a" })];
const tower = lighthouse(scene, 17, height(17, -84) - 0.4, -84);
tree(scene, -3.6, height(-3.6, 5.4), 5.4, { height: 7.6, crown: 3.4, count: 40, lean: 0.9 });
for (const [x, z, h] of [[-10, -9, 6], [-9.5, -13, 5], [-11, -31, 6.5], [-3.6, -40, 5], [-14, -4, 7], [-16, -16, 7.5], [-18, -30, 8], [-9, -46, 6], [-6, -56, 5.5], [-15, -52, 7], [4, -74, 4.5]]) tree(scene, x, height(x, z), z, { height: h, crown: h * 0.42, count: 24, lean: rr(-0.3, 0.4) });
pier(scene, [4.4, 0, -25], [15.5, 0, -29]);
const boats = [boat(scene, 9.4, -24.4, 1.1), boat(scene, 13.2, -30.6, 1.7, "#3f7f9a"), boat(scene, 10.4, -12, 0.5, "#d9c268"), boat(scene, 9.6, -57, -0.5, "#c8503c")];
fence(scene, height, [[3.1, 6], [2.9, 0], [2.7, -6], [3.3, -12]]);
fence(scene, height, [[-3.4, -9], [-3.1, -13.5]]);
const cloth = washing(scene, [-3.2, height(-3.2, -21), -21], [-2.3, height(-2.3, -25), -25]);
const birds = gulls(scene, 6, [11, 9, -34]);
const near = (n, a, b, side) => [...Array(n)].map(() => { const z = rr(b, a); return [path(z) + side * rr(1.2, 2.5), z]; }).filter(([x, z]) => shore(z) - x > 2);
plants(scene, height, [...near(230, 9, -60, -1), ...near(230, 9, -60, 1)], { size: 0.26, colours: ["#ffffff", "#e8f0c8"], bright: 1.1 });
plants(scene, height, [...Array(240)].map(() => { const z = rr(-60, 8); return [path(z) - rr(2.5, 14), z]; }), { size: 0.3, bright: 1.05 });
plants(scene, height, near(60, 8, -10, -1), { flowers: true, size: 0.42, colours: ["#f08ac0", "#f6d25a", "#ffffff", "#c79af0"], bright: 1.25 });
plants(scene, height, near(34, 7, -34, 1), { flowers: true, size: 0.36, colours: ["#ffffff", "#f6d25a", "#f07a6a"], bright: 1.25 });
const walker = person({ top: "#6a7f9c", pants: "#4d4438", hair: "#6b4a2c", style: "short" }, scene), woman = person({ top: "#b8604a", pants: "#d8c8a4", hair: "#3a2618", style: "bun" }, scene), fisher = person({ top: "#d8b84a", pants: "#3c4a5c", hair: "#8a8278", style: "short" }, scene);
const smoke = new Sprites(80, scene);

// ------------------------------------------------------------ the light of each shot: [morning, afternoon, evening]
const DAYS = [
  { sky: [0.5, 0.56, 0.66], ground: [0.34, 0.33, 0.24], key: [0.78, 0.68, 0.46], keyDir: [-0.55, 0.62, 0.45], fog: [0.67, 0.79, 0.86], fogRange: [26, 175], fill: [0.05, 0.05, 0.05], top: [0.2, 0.43, 0.8], low: [0.74, 0.86, 0.93], sun: [-0.5, 0.75, -0.2], sunC: [1, 0.96, 0.84], cloud: 0.6, a: [0.2, 0.47, 0.56], b: [0.11, 0.31, 0.44], lit: 0 },
  { sky: [0.5, 0.5, 0.56], ground: [0.36, 0.31, 0.22], key: [0.92, 0.7, 0.4], keyDir: [0.7, 0.42, 0.3], fog: [0.86, 0.8, 0.7], fogRange: [22, 160], fill: [0.05, 0.05, 0.05], top: [0.28, 0.46, 0.74], low: [0.95, 0.86, 0.7], sun: [0.75, 0.3, -0.6], sunC: [1, 0.88, 0.62], cloud: 0.6, a: [0.3, 0.5, 0.52], b: [0.14, 0.32, 0.42], lit: 0 },
  { sky: [0.3, 0.26, 0.42], ground: [0.2, 0.15, 0.2], key: [0.72, 0.36, 0.22], keyDir: [0.5, 0.2, -0.75], fog: [0.74, 0.44, 0.42], fogRange: [16, 150], fill: [0.12, 0.09, 0.1], top: [0.16, 0.16, 0.42], low: [1, 0.56, 0.36], sun: [0.32, 0.1, -1], sunC: [1, 0.62, 0.34], cloud: 0.85, a: [0.4, 0.3, 0.42], b: [0.16, 0.14, 0.3], lit: 1 },
];
let shown = -1;
function light(i) { if (i === shown) return; shown = i; const d = DAYS[i]; mood(d); sky.u.top.value.set(...d.top); sky.u.low.value.set(...d.low); sky.u.sun.value.set(...d.sun); sky.u.sunC.value.set(...d.sunC); sky.u.cloud.value = d.cloud; water.u.a.value.set(...d.a); water.u.b.value.set(...d.b); homes.forEach((h) => h.light(d.lit)); tower.lamp.material.uniforms.uGlow.value = d.lit ? 1.6 : 0.4; }

const shot = (t) => (t < CUTS[1] ? 0 : t < CUTS[2] ? 1 : 2);
const put = (p, x, z, face) => { p.g.position.set(x, height(x, z), z); p.g.rotation.y = face; };
function pose(t) {
  const i = Math.min(2, shot(t)), u = t - CUTS[i], C = ps2.cam; light(i);
  const step = Math.sin(t * 5.2) * 0.016, sway = Math.sin(t * 1.1) * 0.02;                        // somebody who walks slowly and looks around
  if (i === 0) { const z = 11.2 - u * 0.75; C.position.set(path(z) + 0.5, height(path(z), z) + 1.62 + step, z); C.lookAt(path(z - 9) - 0.2 + u * 0.1, height(path(z - 14), z - 14) + 1.5 + sway, z - 14); C.fov = 62; }
  if (i === 1) { const k = u * 0.7; C.position.set(17.2 - k, 0.78 + 1.75 + step, -29.8 + k * 0.36); C.lookAt(-6, 2.6 + sway, -19 - u * 0.25); C.fov = 60; }
  if (i === 2) { const z = -41 - u * 0.7; C.position.set(path(z) + 1.2, height(path(z), z) + 1.6 + step, z); C.lookAt(12 + u * 0.35, 6.4 + sway, -84); C.fov = 56; }
  C.updateProjectionMatrix(); sky.mesh.position.copy(C.position); sky.u.T.value = water.u.T.value = t;
  const wz = -8 - t * 0.95; put(walker, path(wz) + 0.3, wz, Math.PI + 0.12); POSE.walk(walker, t, 0, 0.7);
  put(woman, -1.8, -23.4, -1.9); POSE.idle(woman, t, 1); for (const s of ["L", "R"]) woman.reach(s, woman.arm[s].s * 0.16, 0.72 + 0.04 * Math.sin(t * 2 + woman.arm[s].s), 0.3);
  fisher.g.position.set(10.2, 0.79, -26.6); fisher.g.rotation.y = 0.35; POSE.idle(fisher, t, 3); fisher.reach("L", 0.1, 0.25, 0.36); fisher.reach("R", -0.1, 0.22, 0.34);
  boats.forEach((b, k) => { b.position.y = -0.02 + Math.sin(t * 1.3 + k * 2) * 0.05; b.rotation.z = Math.sin(t * 1.1 + k) * 0.05; b.rotation.x = Math.sin(t * 0.9 + k * 3) * 0.03; });
  cloth(t); birds(t);
  smoke.begin(); homes.forEach((h, k) => { for (let q = 0; q < 9; q++) { const a = (t * 0.16 + q / 9 + k * 0.3) % 1; smoke.put(0, h.chimney.x + a * 1.9 + Math.sin(a * 6 + k) * 0.2, h.chimney.y + a * 3.2, h.chimney.z, 0.22 + a * 0.9, 0.9, 0.9, 0.92, 0.32 * (1 - a) * smooth(0, 0.12, a)); } });
  if (i === 2) { const g = tower.top; smoke.put(1, g.x, g.y, g.z, 7 + Math.sin(t * 2) * 0.6, 1, 0.8, 0.5, 0.9, { add: 1 }); } smoke.end();
}
stage.start((t) => {
  const u = t - CUTS[Math.min(2, shot(t))];
  ps2.render(t, pose, { ghost: u < 0.05 ? 0 : 0.16, back: Math.min(1 / 45, Math.max(0, u)) });
  const a = Math.min(smooth(0.1, 0.4, t), 1 - smooth(4.2, 4.5, t));
  TEXT.forEach((l, k) => blockText(stage, l, stage.W / 2, stage.H * 0.44 + k * 72, { size: 46, font: "dream", weight: 400, colour: "#FFFFFF", shadow: "#0A0A10", depth: 6, alpha: t < 0.1 ? 1 : a, role: "caption" }));
});
