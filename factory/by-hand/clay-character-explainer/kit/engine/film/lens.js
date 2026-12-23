// The camera after the light: soft contact shade, a real depth of field, a glow on bright things, tone, dark edges and
// grain. Every size is a part of the picture's height, so a small preview and the final file look the same.
import * as THREE from 'three';

const quad = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const depths = `
uniform sampler2D tDepth; uniform float uNear; uniform float uFar;
float away(vec2 uv){ float z = texture2D(tDepth, uv).x; return uNear * uFar / (uFar - z * (uFar - uNear)); }`;

// Shade where two pieces meet: looks at the depth around each point and darkens the creases.
const SHADE = `
uniform sampler2D tColor; uniform vec2 uSize; uniform float uTan; uniform float uShade; uniform float uReach; varying vec2 vUv;
${depths}
vec3 place(vec2 uv){ float d = away(uv); return vec3((uv * 2.0 - 1.0) * vec2(uTan * uSize.x / uSize.y, uTan) * d, -d); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec4 c = texture2D(tColor, vUv);
  vec3 p = place(vUv); vec2 px = 1.0 / uSize;
  if (uShade <= 0.0 || -p.z > uFar * 0.9) { gl_FragColor = c; return; }
  vec3 r = place(vUv + vec2(px.x, 0.0)) - p, l = p - place(vUv - vec2(px.x, 0.0));
  vec3 u = place(vUv + vec2(0.0, px.y)) - p, d = p - place(vUv - vec2(0.0, px.y));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
  float turn = hash(gl_FragCoord.xy) * 6.2832, dark = 0.0;
  for (int i = 0; i < 20; i++) {
    float k = (float(i) + 0.5) / 20.0, a = float(i) * 2.39996 + turn;
    vec2 at = vUv + vec2(cos(a), sin(a)) * sqrt(k) * uReach / (uTan * -p.z * 2.0) * vec2(uSize.y / uSize.x, 1.0);
    vec3 v = place(at) - p; float far = length(v);
    dark += max(dot(n, v / max(far, 1e-4)) - 0.12, 0.0) * smoothstep(uReach * 1.6, uReach * 0.2, far);
  }
  float a = clamp(1.0 - dark / 20.0 * 2.0 * uShade, 0.0, 1.0);
  gl_FragColor = vec4(c.rgb * mix(vec3(a), vec3(1.0), (1.0 - a) * c.rgb * 0.5), 1.0);
}`;

// Depth of field: looks at 110 points in a disc round every pixel, in two layers.
// own: points that are as soft as this pixel, or softer; they are mixed evenly.
// over: soft things in front of this pixel, which spill over it. What is behind a sharp edge never spills.
const BLUR = `
uniform sampler2D tColor; uniform vec2 uSize; uniform float uFocus; uniform float uOpen; uniform float uMost; varying vec2 vUv;
${depths}
const int POINTS = 110;
float softness(float d){ return clamp(abs(1.0 - uFocus / d) * uOpen, 0.0, uMost); }
float reaches(float r, float s){ return smoothstep(r - 0.0012, r + 0.0012, s); }
void main(){
  float here = away(vUv), mine = softness(here);
  vec4 own = vec4(texture2D(tColor, vUv).rgb, 1.0), over = vec4(0.0);
  for (int i = 0; i < POINTS; i++) {
    float r = uMost * sqrt((float(i) + 0.5) / float(POINTS)), turn = float(i) * 2.39996323;
    vec2 at = vUv + r * vec2(cos(turn) * uSize.y / uSize.x, sin(turn));
    float there = away(at), its = softness(there), inside = reaches(r, mine);
    vec3 c = min(texture2D(tColor, at).rgb, vec3(6.0));
    own += vec4(c, 1.0) * inside * reaches(r, its);
    float spill = there < here * 0.98 ? reaches(r, its) * (1.0 - inside) : 0.0;
    over += vec4(c, 1.0) * spill * (uMost * uMost) / max(its * its, 1e-6);
  }
  vec3 base = own.rgb / own.a;
  gl_FragColor = vec4(over.a > 0.0 ? mix(base, over.rgb / over.a, min(1.0, over.a / float(POINTS))) : base, 1.0);
}`;

const BRIGHT = `
uniform sampler2D tColor; uniform float uFrom; varying vec2 vUv;
void main(){ vec3 c = min(texture2D(tColor, vUv).rgb, vec3(8.0)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(uFrom, uFrom + 0.8, l), 1.0); }`;
const SPREAD = `
uniform sampler2D tColor; uniform vec2 uStep; varying vec2 vUv;
void main(){ vec3 s = vec3(0.0); float n = 0.0; for (int i = -12; i <= 12; i++) { float x = float(i) / 5.0, w = exp(-x * x * 0.5); s += texture2D(tColor, vUv + uStep * float(i)).rgb * w; n += w; } gl_FragColor = vec4(s / n, 1.0); }`;

const FINISH = `
uniform sampler2D tColor; uniform sampler2D tGlow; uniform float uGlow; uniform float uDark; uniform float uGrain; uniform float uSeed; uniform vec2 uSize;
uniform vec3 uTint; uniform float uRich; varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed) * 43758.5453); }
void main(){
  vec3 c = texture2D(tColor, vUv).rgb + texture2D(tGlow, vUv).rgb * uGlow;
  gl_FragColor = vec4(max(c * uTint, 0.0), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  float l = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  gl_FragColor.rgb = mix(vec3(l), gl_FragColor.rgb, uRich);
  vec2 q = vUv - 0.5;
  gl_FragColor.rgb *= 1.0 - uDark * smoothstep(0.32, 0.78, length(q * vec2(0.86, 1.0)));
  gl_FragColor.rgb += (hash(floor(vUv * uSize / uSize.y * 1920.0)) - 0.5) * uGrain;
}`;

export function makeLens(renderer, width, height) {
  const target = (w, h, depth) => {
    const t = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 0 });
    if (depth) t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    return t;
  };
  const shot = target(width, height, true), a = target(width, height), b = target(width, height);
  const [gw, gh] = [Math.round(width / 4), Math.round(height / 4)];
  const g1 = target(gw, gh), g2 = target(gw, gh);
  const uniforms = {
    tColor: { value: null }, tGlow: { value: g1.texture }, tDepth: { value: shot.depthTexture }, uSize: { value: new THREE.Vector2(width, height) },
    uNear: { value: 1 }, uFar: { value: 10 }, uTan: { value: 1 }, uShade: { value: 1 }, uReach: { value: 0.16 }, uFocus: { value: 4 }, uOpen: { value: 0.02 },
    uMost: { value: 0.016 }, uFrom: { value: 1 }, uStep: { value: new THREE.Vector2() }, uGlow: { value: 0.35 }, uDark: { value: 0.35 },
    uGrain: { value: 0.035 }, uSeed: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uRich: { value: 1 },
  };
  const pass = (fragmentShader, toneMapped = false) =>
    new THREE.ShaderMaterial({ uniforms, vertexShader: quad, fragmentShader, depthTest: false, depthWrite: false, toneMapped });
  const passes = { shade: pass(SHADE), blur: pass(BLUR), bright: pass(BRIGHT), spread: pass(SPREAD), finish: pass(FINISH, true) };
  const flat = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); flat.frustumCulled = false;
  const screen = new THREE.Scene().add(flat), eye = new THREE.Camera();
  const run = (name, from, to) => {
    flat.material = passes[name]; uniforms.tColor.value = from.texture;
    renderer.setRenderTarget(to); renderer.render(screen, eye);
  };
  // focus: how far away the sharp part is. open: how fast things get soft. most: the largest blur, as a part of the height.
  return function draw(scene, camera, { focus = 4, open = 0.02, most = 0.016, shade = 1, reach = 0.16, glow = 0.35, glowFrom = 1, dark = 0.35, grain = 0.035, seed = 0, tint = 0xffffff, bright = 1, rich = 1 } = {}) {
    const set = { uNear: camera.near, uFar: camera.far, uTan: Math.tan((camera.fov * Math.PI) / 360), uFocus: focus, uOpen: open, uMost: most, uShade: shade, uReach: reach, uGlow: glow, uFrom: glowFrom, uDark: dark, uGrain: grain, uSeed: (seed % 101) * 0.731, uRich: rich };
    for (const [name, value] of Object.entries(set)) uniforms[name].value = value;
    uniforms.uTint.value.set(tint).multiplyScalar(bright);
    renderer.setRenderTarget(shot); renderer.clear(); renderer.render(scene, camera);
    run('shade', shot, a);
    run('blur', a, b);
    run('bright', b, g1);
    for (const wide of [1, 3]) {
      uniforms.uStep.value.set((wide * 1.2) / gw, 0); run('spread', g1, g2);
      uniforms.uStep.value.set(0, (wide * 1.2) / gh); run('spread', g2, g1);
    }
    run('finish', b, null);
  };
}
