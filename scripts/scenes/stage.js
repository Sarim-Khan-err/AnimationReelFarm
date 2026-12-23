// What the scenes share: the size, timing, words and a room for 3D. scripts/build-art.mjs runs the scenes
// for the moving covers.
// A scene is a function that gets ready once and answers a painter: (pen, seconds) => draws one frame.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const W = 864;
export const H = 1536;
export const LOOP = 4.5; // seconds
export const TURN = Math.PI * 2;
export const wave = (t, times = 1, shift = 0) => Math.sin(((t / LOOP) * times + shift) * TURN);
export const mix = (a, b, k) => a + (b - a) * k;
// 0 before `from`, 1 after `to`, and a soft start and stop between them
export function span(t, from, to) {
  const k = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return k * k * (3 - 2 * k);
}
// The same numbers on every run, so the same script gives the same video.
export function dice(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

// lines: [text, colour] or text
export function say(
  pen,
  lines,
  { font, size, y, colour = '#fff', gap = 1.18, edge, shade, align = 'center', x = W / 2 },
) {
  if (globalThis.wordless) return; // for the pictures on the homepage
  pen.save();
  pen.textAlign = align;
  pen.textBaseline = 'middle';
  pen.font = font.replaceAll('$', `${size}px`);
  pen.lineJoin = 'round';
  lines.forEach((line, i) => {
    const [text, own] = Array.isArray(line) ? line : [line];
    const at = y + i * size * gap;
    if (shade) Object.assign(pen, { shadowColor: shade, shadowBlur: size * 0.35, shadowOffsetY: size * 0.05 });
    if (edge) {
      Object.assign(pen, { strokeStyle: edge, lineWidth: size * 0.2 });
      pen.strokeText(text, x, at);
      pen.shadowColor = 'transparent';
    }
    pen.fillStyle = own ?? colour;
    pen.fillText(text, x, at);
  });
  pen.restore();
}

export function vignette(pen, strength = 0.6, colour = '0,0,0') {
  const fade = pen.createRadialGradient(W / 2, H * 0.48, H * 0.22, W / 2, H * 0.5, H * 0.66);
  fade.addColorStop(0, `rgba(${colour},0)`);
  fade.addColorStop(1, `rgba(${colour},${strength})`);
  pen.fillStyle = fade;
  pen.fillRect(0, 0, W, H);
}
export function fill(pen, stops, x0 = 0, y0 = 0, x1 = 0, y1 = H) {
  const paint = pen.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([at, colour]) => paint.addColorStop(at, colour));
  pen.fillStyle = paint;
  pen.fillRect(0, 0, W, H);
}

// A 3D room. pixels: a small number makes the big square pixels of an old game.
export function room({
  background,
  fog,
  fov = 35,
  from = [0, 0, 10],
  to = [0, 0, 0],
  shine = 0.4,
  pixels,
  exposure = 1,
}) {
  const size = pixels ? [pixels, Math.round((pixels * H) / W)] : [W, H];
  const renderer = new THREE.WebGLRenderer({ antialias: !pixels, preserveDrawingBuffer: true });
  renderer.setSize(...size, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = pixels ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  if (fog) scene.fog = new THREE.Fog(fog[0], fog[1], fog[2]);
  if (shine) {
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = shine;
  }
  const camera = new THREE.PerspectiveCamera(fov, W / H, 0.1, 400);
  camera.position.set(...from);
  camera.lookAt(...to);
  const add = (shape, material, [x, y, z] = [0, 0, 0], parent = scene) => {
    const mesh = new THREE.Mesh(shape, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const light = (kind, colour, strength, at, more = {}) => {
    const lamp = Object.assign(new THREE[kind](colour, strength), more);
    if (at) lamp.position.set(...at);
    if (lamp.shadow && more.castShadow) {
      lamp.shadow.mapSize.set(2048, 2048);
      lamp.shadow.bias = -0.0004;
      lamp.shadow.normalBias = 0.03;
      lamp.shadow.radius = 6;
      if (lamp.shadow.camera.isOrthographicCamera)
        Object.assign(lamp.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 60 });
    }
    scene.add(lamp);
    if (lamp.target) scene.add(lamp.target);
    return lamp;
  };
  const show = (pen) => {
    renderer.render(scene, camera);
    pen.imageSmoothingEnabled = !pixels;
    pen.drawImage(renderer.domElement, 0, 0, W, H);
    pen.imageSmoothingEnabled = true;
  };
  return { scene, camera, renderer, add, light, show };
}
export const paint = (color, more = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, ...more });
export { THREE };
