// "Choose a ...": a title, four things in a 2 x 2 grid, then each one alone with its rule, then the grid again. It loops.
// The places in the picture were measured on public covers of this kind of video: title at 0.17 to 0.22 of the height,
// rows at 0.37 to 0.45 and 0.65 to 0.72, columns at 0.27 and 0.70 of the width.
import { ExplainerStage } from "/core/runtime/stage.js";
import { THREE, Console, createLook, atScreen, triangles, mesh, material, tex } from "./psx.js";
import { loadFonts, blockText, wrap } from "./hud.js";
import { curtainRoom, fogRoom, starRoom } from "./rooms.js";

const clamp = (x) => Math.min(1, Math.max(0, x)), ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const LOOKS = {
  curtain: { ambient: "#5b5268", fog: "#14060c", near: 12, far: 27, lamps: [{ from: [-0.5, 0.9, 0.8], colour: "#fff1d6", power: 0.62 }, { from: [0.9, 0.1, 0.4], colour: "#8c6cff", power: 0.26 }] },
  fog: { ambient: "#6b7090", fog: "#0f1126", near: 7, far: 20, lamps: [{ from: [-0.6, 0.9, 0.7], colour: "#ffffff", power: 0.8 }, { from: [0.9, -0.2, 0.3], colour: "#5b78ff", power: 0.35 }] },
  stars: { ambient: "#33364a", fog: "#000000", near: 30, far: 60, lamps: [{ from: [-0.7, 0.7, 0.8], colour: "#ffffff", power: 1.05 }] },
};
const ROOMS = { curtain: curtainRoom, fog: fogRoom, stars: starRoom };

export async function chooseVideo({ id, title, question = "Which one?", items, room = "curtain", roomOptions = {}, look = {}, console: con = {}, intro = 3.6, each = 5.4, outro = 3.2, turn = 0.22 }) {
  if (items.length !== 4) throw new Error("This layout has four things");
  await loadFonts();
  const duration = intro + each * 4 + outro, start = (i) => intro + i * each;
  turn = Math.max(1, Math.round(turn * duration)) / duration;         // whole turns, so the end fits the start
  const events = [{ t: 0.05, sfx: "open" }, ...items.flatMap((_, i) => [{ t: +(start(i) - 0.05).toFixed(3), sfx: "move" }, { t: +(start(i) + 0.45).toFixed(3), sfx: "select" }, { t: +(start(i) + each * 0.5).toFixed(3), sfx: "catch" }]), { t: +(duration - outro).toFixed(3), sfx: "back" }];
  const captions = items.map((it, i) => ({ start: start(i) + 0.5, end: start(i) + each - 0.15, text: `${it.name}. ${it.gives} ${it.but}` }));
  // what the voice says, and how long it may take (tools/make.mjs reads this)
  window.SAY = [{ t: 0.35, text: title + ".", max: intro - 0.6 }, ...items.flatMap((it, i) => [{ t: start(i) + 0.45, text: `${it.name}. ${it.gives}`, max: each * 0.5 - 0.1 }, { t: start(i) + each * 0.5 + 0.4, text: it.but, max: each * 0.5 - 0.5 }]), { t: duration - outro + 0.5, text: question, max: outro - 0.7 }];
  const stage = new ExplainerStage({ id, title, duration, fps: 30, aspect: "9:16", bg: "#000", captions, events });
  if (!stage.isPortrait) stage.setAspect("9:16");

  const grid = con.grid || [360, 640];
  const lights = createLook({ ...LOOKS[room], grid, ...look });
  const ps = new Console(stage.glContainer, { grid, levels: 16, ...con });
  const scene = new THREE.Scene(); scene.background = new THREE.Color().setStyle(look.fog || LOOKS[room].fog, THREE.LinearSRGBColorSpace);
  const cam = new THREE.PerspectiveCamera(46, 9 / 16, 0.1, 80); cam.position.set(0, 0.9, 8.4); cam.lookAt(0, 0.35, 0); cam.updateMatrixWorld();
  const place = ROOMS[room](lights, scene, roomOptions);
  const blob = tex(32, 32, (g) => { const q = g.createRadialGradient(16, 16, 2, 16, 16, 16); q.addColorStop(0, "#000"); q.addColorStop(0.75, "#000"); q.addColorStop(0.76, "rgba(0,0,0,0)"); g.fillStyle = q; g.fillRect(0, 0, 32, 32); });
  const things = items.map((it, i) => {
    const g = new THREE.Group(), body = new THREE.Group(); scene.add(g); g.add(body); const run = it.build(body, lights);
    const s = mesh(new THREE.PlaneGeometry(1.5, 1.5), material(lights, { map: blob, mode: "half", cut: true, colour: "#000000" }), { parent: scene, turn: [-Math.PI / 2, 0, 0] });
    return { g, body, run, s, home: atScreen(cam, i % 2 ? 0.725 : 0.275, i < 2 ? 0.385 : 0.66, 8.2), tilt: it.tilt || [0.28, 0, 0], size: it.size || 1 };
  });
  const middle = atScreen(cam, 0.5, 0.43, 6.3);
  const V = new THREE.Vector3();

  stage.start((t) => {
    place.update(t);
    let alone = 0;                                                     // 0: the grid, 1: one thing fills the picture
    things.forEach((o, i) => {
      const a = ease((t - start(i)) / 0.5) * (1 - ease((t - (start(i) + each - 0.3)) / 0.5));
      const other = things.reduce((m, _, j) => (j === i ? m : Math.max(m, ease((t - start(j)) / 0.4) * (1 - ease((t - (start(j) + each - 0.3)) / 0.5)))), 0);
      alone = Math.max(alone, a);
      V.copy(o.home).lerp(middle, a); V.y -= other * 9 * (1 - a); V.z -= other * 3 * (1 - a);
      V.y += Math.sin(t * 2.1 + i * 1.7) * 0.05;
      o.g.position.copy(V); o.g.scale.setScalar(o.size * (0.66 + a * 0.3)); o.g.rotation.set(...o.tilt);
      o.body.rotation.y = (t * turn + i * 0.13) * Math.PI * 2;       // everything turns at the same speed
      if (o.run) o.run(t, a);
      o.s.position.set(V.x, -2.55, V.z - 0.2 - a * 1.5);   // in the single view the shadow moves back, so the picture does not cut it
      o.s.visible = room !== "stars" && V.y > -2.2;
    });
    ps.render(scene, cam, t);

    const { W, H } = stage, first = 1 - alone, i = Math.min(3, Math.max(0, Math.floor((t - intro) / each)));
    const last = t > duration - outro + 0.25, on = ease((t - 0.15) / 0.12);
    const head = wrap(last ? question : title, 18);
    if (first > 0.6) head.forEach((l, k) => blockText(stage, l, W / 2, H * 0.2 + (k - (head.length - 1)) * 104, { size: 96, alpha: last ? 1 : Math.max(on, t < 0.15 ? 1 : 0), role: "title" }));
    if (first > 0.6) things.forEach((_, k) => blockText(stage, `0${k + 1}`, W * (k % 2 ? 0.725 : 0.275), H * (k < 2 ? 0.51 : 0.79), { size: 60, font: "small", weight: 400, depth: 4, role: "number" }));
    if (alone > 0.95) {
      const u = t - start(i), it = items[i];
      blockText(stage, `0${i + 1}`, W / 2, H * 0.145, { size: 64, font: "small", weight: 400, depth: 4, role: "number" });
      blockText(stage, it.name, W / 2, H * 0.2, { size: 100, role: "title" });
      const lines = wrap(it.gives, 27), more = wrap(it.but, 27);
      lines.forEach((l, k) => u > 0.6 && blockText(stage, l, W / 2, H * 0.655 + k * 68, { size: 56, role: "caption" }));
      more.forEach((l, k) => u > each * 0.5 && blockText(stage, l, W / 2, H * 0.655 + (lines.length + k) * 68 + 14, { size: 56, colour: "#FFE26B", role: "caption" }));
    }
    window.TRIANGLES = triangles(scene);
  });
}
