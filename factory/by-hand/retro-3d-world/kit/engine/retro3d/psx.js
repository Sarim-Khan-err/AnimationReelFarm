// A PlayStation 1 picture in Three.js. MIT, like the rest of this kit.
// What the hardware did, and where it is copied here:
//   whole-pixel corners   -> snap() in the vertex shader (the GPU took integer screen positions)
//   no depth per pixel    -> texture places and colours are blended straight across the screen ("affine")
//   light and fog         -> worked out per corner, at most three lamps (the GTE's light matrix has three rows)
//   textures              -> up to 256 x 256, 16 or 256 colours, no filter, no smaller copies
//   15 bit colour         -> the GPU's own 4 x 4 table is added, then 8 bits are cut to 5
// One difference: this uses a depth buffer. The console sorted whole triangles, so its triangles could pop.
import * as THREE from "three";
export { THREE };

const V2 = THREE.Vector2, V3 = THREE.Vector3;
const rgb = (hex) => { const c = new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace); return new V3(c.r, c.g, c.b); };

// The offsets that the console adds before it cuts a colour (psx-spx, "24bit RGB to 15bit RGB Dithering").
export const PS1_DITHER = [-4, 0, -3, 1, 2, -2, 3, -1, -3, 1, -4, 0, 3, -1, 2, -2];

// ---------------------------------------------------------------- textures
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Median cut: the picture keeps `n` colours, like a texture with a 4 bit (16) or 8 bit (256) colour table.
function limitColours(data, n) {
  const px = [];
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 127) px.push([data[i], data[i + 1], data[i + 2]]);
  if (!px.length) return;
  let boxes = [px];
  while (boxes.length < n) {
    let best = -1, wide = 0, axis = 0;
    boxes.forEach((b, k) => { for (let a = 0; a < 3; a++) { let lo = 255, hi = 0; for (const p of b) { if (p[a] < lo) lo = p[a]; if (p[a] > hi) hi = p[a]; } const w = (hi - lo) * Math.sqrt(b.length); if (b.length > 1 && w > wide) { wide = w; best = k; axis = a; } } });
    if (best < 0) break;
    const b = boxes[best].sort((p, q) => p[axis] - q[axis]), m = b.length >> 1;
    boxes.splice(best, 1, b.slice(0, m), b.slice(m));
  }
  const table = boxes.map((b) => [0, 1, 2].map((a) => { const v = Math.round(b.reduce((s, p) => s + p[a], 0) / b.length) >> 3; return (v << 3) | (v >> 2); }));
  for (let i = 0; i < data.length; i += 4) {
    let d = 1e9, c = table[0];
    for (const t of table) { const e = (t[0] - data[i]) ** 2 + (t[1] - data[i + 1]) ** 2 + (t[2] - data[i + 2]) ** 2; if (e < d) { d = e; c = t; } }
    data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = data[i + 3] > 127 ? 255 : 0;
  }
}

// tex(64, 64, (g, w, h) => {...}): you draw on a canvas, it comes back as a console texture.
export function tex(w, h, draw, { colours = 16, repeat = [1, 1], soft = false } = {}) {
  if (w > 256 || h > 256) throw new Error("A texture page is 256 x 256 at most");
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const g = cv.getContext("2d", { willReadFrequently: true }); draw(g, w, h);
  const im = g.getImageData(0, 0, w, h); limitColours(im.data, colours); g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  t.magFilter = t.minFilter = soft ? THREE.LinearFilter : THREE.NearestFilter; t.generateMipmaps = false;
  return t;
}
export const checker = (a, b, n = 2, size = 32) => tex(size, size, (g) => { const s = size / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * s, y * s, s, s); } });
const WHITE = tex(4, 4, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 4, 4); });
// What a shiny thing reflects: a dark room with one window. It is added on top, like the console's "B + F" mode.
export const roomShine = (sky = "#6d7fb5", floor = "#1b1626", lamp = "#ffffff") => tex(64, 64, (g) => { const q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, sky); q.addColorStop(0.48, "#20243c"); q.addColorStop(0.52, floor); q.addColorStop(1, "#000"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); g.fillStyle = lamp; g.fillRect(14, 10, 9, 14); g.fillRect(25, 10, 5, 14); });

// ---------------------------------------------------------------- the light of a scene, shared by all materials
export function createLook({ ambient = "#5a5f7a", lamps = [], fog = "#12142a", near = 9, far = 26, grid = [360, 640], snap = 1, affine = 1 } = {}) {
  const u = {
    uAmb: { value: rgb(ambient) }, uFogC: { value: rgb(fog) }, uFogR: { value: new V2(near, far) },
    uGrid: { value: new V2(grid[0] / snap, grid[1] / snap) }, uSnap: { value: snap > 0 ? 1 : 0 }, uAffine: { value: affine },
    uLd: { value: [0, 1, 2].map(() => new V3(0, 1, 0)) }, uLc: { value: [0, 1, 2].map(() => new V3()) },
  };
  if (lamps.length > 3) throw new Error("The console lights a corner with three lamps at most");
  lamps.forEach(({ from, colour, power = 1 }, i) => { u.uLd.value[i].set(...from).normalize(); u.uLc.value[i].copy(rgb(colour)).multiplyScalar(power); });
  return u;
}

const VERT = `
uniform vec3 uAmb, uLd[3], uLc[3]; uniform vec2 uFogR, uGrid, uUvO, uUvS; uniform float uSnap, uSpec, uRim, uGlow, uNoFog; uniform vec3 uTint;
#ifdef USE_COLOR
#else
attribute vec3 color;
#endif
varying vec3 vUvW; varying vec4 vColF; varying vec3 vAdd; varying vec2 vPlain; varying vec2 vEnv;
void main(){
  vec4 view = modelViewMatrix * vec4(position, 1.);
  vec3 n = normalize(mat3(modelMatrix) * normal), nv = normalize(normalMatrix * normal), eye = normalize(-view.xyz);
  vec3 L = uAmb, S = vec3(0.);
  for (int i = 0; i < 3; i++) {
    L += uLc[i] * max(0., dot(n, uLd[i]));
    vec3 lv = normalize(mat3(viewMatrix) * uLd[i]);
    S += uLc[i] * pow(max(0., dot(nv, normalize(lv + eye))), 26.) * uSpec;
  }
  S += pow(1. - max(0., dot(nv, eye)), 3.) * uRim * vec3(.75, .82, 1.);
  float fog = (1. - uNoFog) * clamp((-view.z - uFogR.x) / (uFogR.y - uFogR.x), 0., 1.);
  gl_Position = projectionMatrix * view;
  if (uSnap > .5 && gl_Position.w > .05) gl_Position.xy = (floor(gl_Position.xy / gl_Position.w * uGrid * .5) + .5) / (uGrid * .5) * gl_Position.w;
  float w = gl_Position.w;
  vec2 t = uv * uUvS + uUvO;
  vPlain = t; vUvW = vec3(t * w, w);
  vColF = vec4(mix(L, vec3(1.), uGlow) * color * uTint, fog) * w;
  vAdd = S * w;
  vEnv = (nv.xy * .48 + .5) * w;
}`;
const FRAG = `
uniform sampler2D map, uEnv; uniform vec3 uFogC; uniform float uAffine, uShine, uAlpha, uCut, uAddMode;
varying vec3 vUvW; varying vec4 vColF; varying vec3 vAdd; varying vec2 vPlain; varying vec2 vEnv;
void main(){
  float w = vUvW.z;
  vec4 t = texture2D(map, mix(vPlain, vUvW.xy / w, uAffine));
  if (uCut > .5 && t.a < .5) discard;
  vec3 c = min(t.rgb * vColF.rgb / w, 1.) + vAdd / w;
  if (uShine > 0.) c += texture2D(uEnv, vEnv / w).rgb * uShine;
  float f = vColF.a / w;
  c = uAddMode > .5 ? c * (1. - f) : mix(c, uFogC, f);
  gl_FragColor = vec4(clamp(c, 0., 1.), uAlpha);
}`;

// mode: undefined (solid), "half" (half old, half new), "add" (old + new), "quarter" (old + new / 4): the console's own ways to mix.
export function material(look, o = {}) {
  const add = o.mode === "add" || o.mode === "quarter";
  const m = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, side: o.side ?? THREE.DoubleSide,
    transparent: !!o.mode, depthWrite: !o.mode, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      ...look, map: { value: o.map || WHITE }, uEnv: { value: o.env || WHITE }, uTint: { value: rgb(o.colour || "#ffffff").multiplyScalar(o.bright ?? 1) },
      uShine: { value: o.shine || 0 }, uSpec: { value: o.spec || 0 }, uRim: { value: o.rim || 0 }, uGlow: { value: o.glow || 0 }, uNoFog: { value: o.fog === false ? 1 : 0 },
      uAlpha: { value: o.mode === "half" ? 0.5 : o.mode === "quarter" ? 0.25 : 1 }, uCut: { value: o.cut ? 1 : 0 }, uAddMode: { value: add ? 1 : 0 },
      uUvO: { value: new V2(...(o.offset || [0, 0])) }, uUvS: { value: new V2(...(o.repeat || [1, 1])) },
    },
  });
  return m;
}

// ---------------------------------------------------------------- shapes
// Hard faces (one brightness for each face) unless `smooth`. `paint(x, y, z)` gives a colour for each corner.
export function mesh(geometry, mat, { smooth = false, paint, parent, at, turn, size } = {}) {
  let g = geometry;
  if (!smooth) { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); }
  const p = g.attributes.position, c = new Float32Array(p.count * 3).fill(1);
  if (paint) for (let i = 0; i < p.count; i++) { const v = rgb(paint(p.getX(i), p.getY(i), p.getZ(i))); c.set([v.x, v.y, v.z], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false;
  if (at) m.position.set(...at); if (turn) m.rotation.set(...turn); if (size) m.scale.set(...(Array.isArray(size) ? size : [size, size, size]));
  if (parent) parent.add(m);
  return m;
}
export const lathe = (profile, sides = 10) => new THREE.LatheGeometry(profile.map(([x, y]) => new V2(x, y)), sides);
// A floor or wall cut into small squares: big squares bend their texture too much, on the console as well.
export const sheet = (w, h, nx, ny) => new THREE.PlaneGeometry(w, h, nx, ny);
export const triangles = (root) => { let n = 0; root.traverseVisible((o) => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
// Where in the world something has to be so that it shows at (x, y) of the picture (0 to 1, from the top left), `depth` in front of the camera.
export function atScreen(camera, x, y, depth) { camera.updateMatrixWorld(); const h = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * depth; return new V3((x * 2 - 1) * h * camera.aspect, (1 - y * 2) * h, -depth).applyMatrix4(camera.matrixWorld); }

// ---------------------------------------------------------------- the console: small picture, 15 bit colour, large pixels
const POST = `
uniform sampler2D tPic; uniform vec2 uRes; uniform float uLevels, uDither, uT, uVhs; uniform float uTable[16]; varying vec2 vU;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 pic(vec2 u){                                                   // one large pixel, with the console's table and colour depth
  ivec2 p = ivec2(clamp(floor(u * uRes), vec2(0.), uRes - 1.));
  vec3 c = floor(texelFetch(tPic, p, 0).rgb * 255. + .5);
  int row = int(uRes.y) - 1 - p.y, k = (row & 3) * 4 + (p.x & 3);
  float off = 0.; for (int i = 0; i < 16; i++) if (i == k) off = uTable[i];
  float s = 256. / uLevels;                                         // 32 levels: steps of 8, as in the hardware
  c = clamp(c + off * uDither * s / 8., 0., 255.);
  return floor(c / s) / (uLevels - 1.);
}
vec3 toYiq(vec3 c){ return vec3(dot(c, vec3(.299, .587, .114)), dot(c, vec3(.596, -.274, -.322)), dot(c, vec3(.211, -.523, .312))); }
vec3 toRgb(vec3 c){ return vec3(c.x + .956 * c.y + .621 * c.z, c.x - .272 * c.y - .647 * c.z, c.x - 1.106 * c.y + 1.703 * c.z); }
void main(){
  vec3 c = pic(vU);
  if (uVhs > 0.) {                                                  // tape: sharp brightness gets a little soft, colour gets very soft and late
    float line = floor((1. - vU.y) * 480.), fr = floor(uT * 30.);
    float band = smoothstep(.016, .0, vU.y) ;
    float x = vU.x + ((hash(vec2(line, fr)) - .5) * .0016 + sin(line * .09 + uT * 5.) * .0005 + band * (.05 + .03 * hash(vec2(line * .3, fr)))) * uVhs;
    vec3 yiq = vec3(0.); float W = 0.;
    for (int i = -2; i <= 2; i++) { float w = i == 0 ? 2. : 1.; yiq.x += toYiq(pic(vec2(x + float(i) * .0011 * uVhs, vU.y))).x * w; W += w; }
    yiq.x /= W;
    for (int i = 0; i < 9; i++) yiq.yz += toYiq(pic(vec2(x - .006 - float(i - 4) * .0042 * uVhs, vU.y))).yz / 9.;
    yiq.x += (hash(vec2(floor(vU.x * 540.), line) + fr) - .5) * .07 * uVhs;
    float drop = step(.9985, hash(vec2(line, fr * 1.7))) * step(hash(vec2(line, fr)), vU.x) * step(vU.x, hash(vec2(line, fr)) + .16);
    c = mix(c, clamp(toRgb(yiq * vec3(1., .86, .86)) + drop * .5 + band * hash(vec2(vU.x * 90., line)) * .35, 0., 1.), min(1., uVhs * 1.2));
  }
  gl_FragColor = vec4(c, 1.);
}`;

export class Console {
  // levels 32 = the real 15 bit colour. 16 = a coarser look that survives phone video better. dither 0 to 1. vhs 0 to 1.
  constructor(parent, { grid = [360, 640], out = [1080, 1920], levels = 32, dither = 1, vhs = 0 } = {}) {
    if (out[0] % grid[0] || out[1] % grid[1]) throw new Error("The large pixels must fit the picture: use a grid that divides " + out.join(" x "));
    this.grid = grid;
    this.renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(1); this.renderer.setSize(out[0], out[1], false); this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    Object.assign(this.renderer.domElement.style, { position: "absolute", inset: "0", width: "100%", height: "100%" });
    parent.appendChild(this.renderer.domElement);
    this.small = new THREE.WebGLRenderTarget(grid[0], grid[1], { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthBuffer: true });
    this.post = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, glslVersion: null, vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: POST,
      uniforms: { tPic: { value: this.small.texture }, uRes: { value: new V2(...grid) }, uLevels: { value: levels }, uDither: { value: dither }, uTable: { value: PS1_DITHER }, uT: { value: 0 }, uVhs: { value: vhs } } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post); this.quad.frustumCulled = false;
    this.flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  render(scene, camera, t = 0) {
    this.post.uniforms.uT.value = t;
    this.renderer.setRenderTarget(this.small); this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null); this.renderer.render(this.quad, this.flat);
  }
}
