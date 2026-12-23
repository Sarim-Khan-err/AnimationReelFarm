// Turns a list of shots into a film page. The page gives the renderer window.READY, window.DUR, window.SHOTS and window.seekTo(t).
import * as THREE from 'three';
import * as L from '../../third_party/sakuragaoka-station/src/world/layout.js';
import { createContext, mulberry32 } from '../../third_party/sakuragaoka-station/src/core/ctx.js';
import { batchStatic } from '../../third_party/sakuragaoka-station/src/core/batch2.js';
import { createPipeline } from './pipeline.js';
import { createSky } from './sky.js';
import { createHero } from './hero.js';

const TOWN = '../../third_party/sakuragaoka-station/src/world/';
const PLACES = ['environment', 'street', 'poles', 'railway', 'station', 'plaza', 'shopsA', 'shopsB', 'houses', 'sakura', 'trains', 'crossing', 'props', 'vehicles', 'characters', 'petals'];
const FPS = 30;
const POSES = 10; // a person changes pose 10 times a second (every third frame). The camera, petals and clouds move on every frame
const clamp = (v) => Math.min(1, Math.max(0, v));
const mix = (a, b, k) => a + (b - a) * k;
// slow start, even middle, slow end: `soft` of the time is used at each end
const ease = (k, soft = 0.25) => { const v = 1 / (1 - soft); k = clamp(k); return k < soft ? (v * k * k) / (2 * soft) : k > 1 - soft ? 1 - (v * (1 - k) ** 2) / (2 * soft) : v * (k - soft / 2); };

export async function startFilm({ shots, width = 1080, height = 1920, sheet }) {
  const canvas = document.createElement('canvas');
  document.body.append(canvas);
  Object.assign(canvas.style, { width: '100%', height: '100%', display: 'block' });
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 2500);
  const sunDir = new THREE.Vector3(...L.SUN_DIR).normalize();
  const quality = { name: 'high', pixelRatio: 1, msaa: 4, shadowMap: 4096, shadowSize: 62, petals: 1 };
  const noOutline = (o) => o.traverse((m) => m.layers.set(1));
  const ctx = createContext({ scene, camera, renderer, audio: null, quality, sunDir });
  const sky = createSky({ scene, renderer, sunDir: ctx.sunDir, rng: mulberry32, noOutline, quality });
  sky.set('day', []);
  ctx.sky = sky;

  const pipeline = createPipeline(renderer, width, height);
  let peopleFrom = 0, peopleTo = 0;
  for (const name of PLACES) {
    if (name === 'characters') peopleFrom = ctx._updates.length;
    const place = await import(`${TOWN}${name}.js`);
    await place.build(ctx);
    if (name === 'characters') peopleTo = ctx._updates.length;
  }
  const wires = ctx.wires.build();
  if (wires) scene.add(wires);
  ctx.wires.setResolution(width, height);
  batchStatic(ctx.staticRoot, { mat: ctx.mat });
  const hero = createHero(ctx, sheet);

  let start = 0;
  const list = shots.map((s) => { const shot = { ...s, start, end: start + s.seconds }; start = shot.end; return shot; });
  let now = null, clock = -1, pose = -1;

  // One step of the town. People get a stepped clock, all other things the real one.
  function step(t, dt, shot) {
    ctx.time = t;
    ctx.shared.uTime.value = t;
    const wind = shot.wind ?? 1;
    ctx.shared.uGust.value = clamp((0.5 + 0.28 * Math.sin(t * 0.37) + 0.14 * Math.sin(t * 1.13 + 1.7) + 0.08 * Math.sin(t * 2.9 + 0.4)) * wind);
    ctx.shared.uSunDir.value.copy(ctx.sunDir);
    ctx.player.position.set(0, -50, 0); // nobody walks around: doors stay shut and cats do not look up
    const posed = Math.floor(t * POSES + 1e-4) / POSES;
    ctx._updates.forEach((update, i) => {
      if (i >= peopleFrom && i < peopleTo) { if (posed !== pose) update(pose < 0 ? 0 : 1 / POSES, posed); } else update(dt, t);
    });
    if (posed !== pose) hero.update(posed, pose < 0 ? 0 : 1 / POSES, posed - (shot.town ?? 14));
    pose = posed;
  }
  function open(shot) {
    now = shot; pose = -1;
    sky.set(shot.look, shot.clouds ?? [], shot.sky);
    hero.play(shot.hero ?? null);
    const [x, y, z] = shot.from.at;
    camera.position.set(x, y, z);
    // twelve seconds of run-up, so that barriers, heads and hair have settled when the shot starts
    const t0 = shot.town ?? 14;
    for (let t = Math.max(0, t0 - 12); t < t0 - 1e-6; t += 1 / FPS) step(t, 1 / FPS, shot);
    clock = t0;
    step(t0, 0, shot);
  }
  function seekTo(time) {
    const t = Math.min(start - 1e-4, Math.max(0, time));
    const shot = list.find((s) => t < s.end) ?? list.at(-1);
    const target = (shot.town ?? 14) + Math.round((t - shot.start) * FPS) / FPS;
    if (shot !== now || target < clock - 1e-4) open(shot);
    while (clock < target - 1e-4) { clock += 1 / FPS; step(clock, 1 / FPS, shot); }
    const k = ease((t - shot.start) / shot.seconds, shot.soft);
    const to = { ...shot.from, ...shot.to };
    const v = (name, i) => mix(i === undefined ? shot.from[name] : shot.from[name][i], i === undefined ? to[name] : to[name][i], k);
    camera.position.set(v('at', 0), v('at', 1), v('at', 2));
    // yaw and pitch in degrees: yaw 0 looks north, 90 west. fov is the height of the picture
    camera.rotation.set((v('pitch') * Math.PI) / 180, (v('yaw') * Math.PI) / 180, 0, 'YXZ');
    camera.fov = v('fov');
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    const shoot = shot.star; // { at: [azimuth, height], angle, from, seconds }
    if (shoot) { const p = (t - shot.start - shoot.from) / shoot.seconds; sky.uniforms.uShoot.value.set((shoot.at[0] * Math.PI) / 180, (shoot.at[1] * Math.PI) / 180, (shoot.angle * Math.PI) / 180, p >= 0 && p <= 1 ? p : -1); } else sky.uniforms.uShoot.value.w = -1;
    sky.update(clock, camera);
    pipeline.render(scene, camera, ctx.sunDir, sky.look, clock);
  }
  renderer.compile(scene, camera);
  seekTo(0);
  window.town = { ctx, scene, camera, hero, sky, list, renderer, reopen: () => { now = null; } };
  window.DUR = start;
  window.SHOTS = list.map(({ name, start: from, seconds }) => ({ name, start: from, seconds }));
  window.seekTo = seekTo;
  window.grab = () => canvas.toDataURL('image/jpeg', 0.95);
  window.READY = true;
}
