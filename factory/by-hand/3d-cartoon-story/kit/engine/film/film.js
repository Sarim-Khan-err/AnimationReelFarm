// Plays a story: finds the shot for a moment, poses it, draws it through the lens and writes the captions over it.
// The same moment always gives the same picture, so a file can be made picture by picture.
//
// A story is a module that exports `meta` and `build(ctx)`. build returns the shots, in order:
//   { from: seconds, sets: [groups to show], camera: { at, look, fov, to?: { at, look, fov } }, focus?: [x, y, z],
//     lens?: {...}, light?: (seconds) => ..., pose(seconds in the shot, 0..1 through the shot, seconds in the film) }
import * as THREE from 'three';
import { drawCaptions, loadFonts, phrases } from './captions.js';
import { makeLens } from './lens.js';

const W = 1080;
const H = 1920;
const json = (url) => fetch(url).then((r) => (r.ok ? r.json() : null));
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const mix = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k);

// Finds words in the voice, so that every cut and every move can hang on a word.
function clock(said) {
  const clean = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}']/gu, '');
  return {
    // The start of a word, in seconds. nth: 1 is the first time it is said. from: search after this second.
    at(word, nth = 1, from = 0) {
      const found = said.words.filter((w) => clean(w.text) === clean(word) && w.start >= from)[nth - 1];
      if (!found) throw new Error(`The voice never says "${word}" (${nth})`);
      return found.start;
    },
    line: (n) => said.lines[n],
    // How far the mouth is open now, 0 to 1.
    loud: (t) => said.levels?.[Math.round(t * said.rate)] ?? 0,
  };
}

export async function openFilm(query) {
  const url = new URL(query.get('story'), location.href);
  const story = await import(url.href);
  const said = (await json(new URL('voice.json', url))) ?? { words: [], lines: [], levels: [], rate: 30 };
  const meta = { poses: 30, seconds: 10, captions: 'night', sharp: 2, ...story.meta };
  const sharp = Number(query.get('sharp') ?? meta.sharp);
  await loadFonts();

  const canvas = document.querySelector('#world');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(sharp);
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = meta.tone ?? THREE.NeutralToneMapping;
  const lens = makeLens(renderer, W * sharp, H * sharp);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, W / H, 0.2, 60);
  const started = performance.now();
  const time = clock(said);
  const film = await story.build({ THREE, scene, camera, renderer, meta, ...time });
  console.log(`built in ${((performance.now() - started) / 1000).toFixed(1)} s`);
  const groups = new Set(film.shots.flatMap((shot) => shot.sets ?? []));
  const chunks = phrases(said.words, meta);
  const seconds = film.seconds ?? meta.seconds;

  let last = '';
  function world(t) {
    const pose = Math.floor(t * meta.poses + 1e-6);
    const n = Math.max(0, film.shots.findLastIndex((shot) => pose / meta.poses >= shot.from - 1e-6));
    const key = `${pose} ${n}`;
    if (key === last) return false;
    last = key;
    const shot = film.shots[n];
    const now = pose / meta.poses;
    const end = film.shots[n + 1]?.from ?? seconds;
    const local = Math.max(0, now - shot.from);
    const k = clamp(local / Math.max(0.01, end - shot.from));
    for (const group of groups) group.visible = shot.sets?.includes(group) ?? false;
    // First the people and things, then the camera, so that a shot can move its camera with a person.
    film.each?.(pose, now, shot);
    shot.pose?.(local, k, now);
    const { at, look, fov = 30, to, ease = smooth } = shot.camera;
    const go = to ? ease(k) : 0;
    camera.position.set(...mix(at, to?.at ?? at, go));
    camera.fov = mix(fov, to?.fov ?? fov, go);
    camera.up.set(0, 1, 0);
    camera.lookAt(...mix(look, to?.look ?? look, go));
    camera.rotateZ(shot.camera.roll ?? 0);
    camera.updateProjectionMatrix();
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    const focus = typeof shot.focus === 'function' ? shot.focus(local) : (shot.focus ?? shot.camera.look);
    const far = new THREE.Vector3(...focus).applyMatrix4(camera.matrixWorldInverse);
    lens(scene, camera, { ...meta.lens, ...shot.lens, focus: -far.z, seed: pose });
    return true;
  }

  const ctx = document.querySelector('#words').getContext('2d');
  let written = '';
  window.seekTo = (t) => {
    const drawn = world(t);
    const note = drawCaptions(ctx, chunks, t, meta, film);
    const wrote = note !== written;
    written = note;
    return drawn || wrote; // false: the picture is the same as the one before
  };
  window.DUR = seconds;
  window.EVENTS = film.sounds ?? [];
  window.seekTo(Number(query.get('t') ?? 0));
  window.READY = true;
  if (!query.has('capture')) preview(seconds, new URL('sound.wav', url));
}

// In a normal browser window: a small player. Space starts and stops it.
function preview(seconds, sound) {
  const film = document.querySelector('#film');
  const fit = () => { film.style.transform = `scale(${Math.min(innerWidth / W, (innerHeight - 50) / H)})`; };
  addEventListener('resize', fit); fit();
  const bar = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'bar', innerHTML: '<button>Play</button><input type="range" min="0" step="0.01"><span></span>' }));
  const [button, range, label] = bar.children;
  range.max = seconds;
  const audio = new Audio(sound);
  let playing = false, from = 0, t = 0;
  const show = () => { window.seekTo(t); range.value = t; label.textContent = `${t.toFixed(2)} / ${seconds.toFixed(1)} s`; };
  const press = () => { playing = !playing; button.textContent = playing ? 'Stop' : 'Play'; from = performance.now() - t * 1000; audio.currentTime = t; if (playing) audio.play().catch(() => {}); else audio.pause(); };
  button.onclick = press;
  range.oninput = () => { t = Number(range.value); if (playing) press(); show(); };
  addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); press(); } });
  const loop = () => { if (playing) { t = ((performance.now() - from) / 1000) % seconds; show(); } requestAnimationFrame(loop); };
  show(); loop();
}
