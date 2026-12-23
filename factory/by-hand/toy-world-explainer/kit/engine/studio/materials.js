// materials.js: surfaces, the clean cut through a model, and see-through skin.
import * as THREE from 'three';

// One cut for the whole scene. Everything on the side that `normal` points to is taken away.
// Two planes together take away only the corner where both are true: a quarter cut for machines.
export const cut = {
  a: { value: new THREE.Vector4(0, 0, 1, 1e6) },
  b: { value: new THREE.Vector4(0, 0, 0, -1) },
  helpers: new Set(), // the meshes that draw cut faces. They are only on while something is cut.
};
// normal: direction to the side that goes. at: how far along it the cut sits, in metres from the origin.
export function setCut(normal, at, normal2 = null, at2 = 0) {
  const n = new THREE.Vector3(...normal).normalize();
  cut.a.value.set(n.x, n.y, n.z, at);
  if (normal2) {
    const m = new THREE.Vector3(...normal2).normalize();
    cut.b.value.set(m.x, m.y, m.z, at2);
  } else cut.b.value.set(0, 0, 0, -1);
  for (const h of cut.helpers) h.visible = at < 1e5;
}
export const noCut = () => setCut([0, 0, 1], 1e6);

const PARS = `
uniform vec4 cutA, cutB; uniform float cutOn;
bool goneAt(vec3 p){ return cutOn > .5 && dot(p, cutA.xyz) > cutA.w && dot(p, cutB.xyz) > cutB.w; }`;

const depthOf = new WeakMap();
// Shadows have to know about the cut too.
function depthMaterial() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { cutA: cut.a, cutB: cut.b, cutOn: { value: 1 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 cutP;').replace('#include <project_vertex>', '#include <project_vertex>\ncutP = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 cutP;${PARS}`).replace('void main() {', 'void main() {\nif (goneAt(cutP)) discard;');
  };
  return m;
}

// surface({ colour, rough, metal, coat, bleed, bump, inside, ... }) makes a material that can be cut.
// inside: the colour of the cut face. order: a part inside another part needs a higher number, so its cut face stays on top.
// bump: { size, depth, stretch } adds fine relief that follows the model without a texture.
export function surface({
  colour = '#cccccc', rough = 0.5, metal = 0, coat = 0, coatRough = 0.2, bleed = [0, 0, 0], sheen = 0, map = null, normalMap = null,
  bump = null, inside = null, insideRough = 0.55, marble = 0.12, order = 0, cuttable = true, opacity = 1, emissive = '#000000', glow = 0, spots = null, side, alphaTest = 0, vertexColors = false,
} = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    color: colour, roughness: rough, metalness: metal, clearcoat: coat, clearcoatRoughness: coatRough, map, normalMap, opacity, transparent: opacity < 1,
    emissive, emissiveIntensity: glow, side: side ?? (cuttable ? THREE.DoubleSide : THREE.FrontSide), alphaTest, vertexColors,
  });
  if (sheen) Object.assign(m, { sheen, sheenRoughness: 0.4, sheenColor: new THREE.Color(colour) });
  const u = {
    cutA: cut.a, cutB: cut.b, cutOn: { value: cuttable ? 1 : 0 },
    capColour: { value: new THREE.Color(inside ?? colour) }, capRough: { value: insideRough }, capOrder: { value: order }, marble: { value: marble },
    bumpSize: { value: bump?.size ?? 0 }, bumpDepth: { value: bump?.depth ?? 0 }, bumpStretch: { value: new THREE.Vector3(...(bump?.stretch ?? [1, 1, 1])) },
    spotColour: { value: new THREE.Color(spots?.colour ?? colour) }, spotSize: { value: spots?.size ?? 0 }, spotAmount: { value: spots?.amount ?? 0 },
    wash: { value: 0 }, washColour: { value: new THREE.Color('#ffffff') },
  };
  m.userData.u = u; // u.wash.value = 0..1 lays washColour over the surface: hair that goes grey, a part that heats up
  m.defines = { ...m.defines, BLEED: `vec3(${bleed.map((v) => v.toFixed(3)).join(',')})` };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 cutP; varying vec3 ownP;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nownP = position; cutP = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 cutP; varying vec3 ownP; ${PARS}
uniform vec3 capColour, bumpStretch, spotColour; uniform float capRough, capOrder, marble, bumpSize, bumpDepth, spotSize, spotAmount, wash; uniform vec3 washColour;
uniform mat4 projectionMatrix;
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
#endif
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return .5*n3(p) + .25*n3(p*2.03+7.) + .125*n3(p*4.1+3.) + .0625*n3(p*8.2+1.); }`)
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', `vec4 diffuseColor = vec4( diffuse, opacity );
if (goneAt(cutP)) discard;
bool cap = false; vec3 capN = cutA.xyz, capP = cutP;
#ifdef CAP
{ vec3 d = normalize(cutP - cameraPosition);
  float ta = (cutA.w - dot(cameraPosition, cutA.xyz)) / dot(d, cutA.xyz), tb = 1e9;
  if (dot(cutB.xyz, cutB.xyz) > .5) tb = (cutB.w - dot(cameraPosition, cutB.xyz)) / dot(d, cutB.xyz);
  if (ta < 0.) ta = 1e9; if (tb < 0.) tb = 1e9;
  float t = min(ta, tb); if (tb < ta) capN = cutB.xyz;
  if (t > 1e8) discard;
  cap = true; capP = cameraPosition + d * t; }
#endif
vec4 clipAt = projectionMatrix * viewMatrix * vec4(capP, 1.);
#ifdef CAP
gl_FragDepth = clipAt.z / clipAt.w * .5 + .5 - capOrder * 3e-6;
#endif`)
      .replace('#include <map_fragment>', `#include <map_fragment>
if (wash > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, washColour * (.35 + 1.5 * sqrt(dot(diffuseColor.rgb, vec3(.33)))), wash);
if (spotAmount > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, spotColour, spotAmount * smoothstep(.42, .68, fbm(ownP / spotSize)));
if (cap) { float k = fbm(capP * 90.) - .47; diffuseColor = vec4(capColour * (1. + marble * k * 3.), 1.); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (cap) roughnessFactor = capRough;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (cap) metalnessFactor *= .6;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (bumpDepth > 0. && !cap) {
  float b = fbm(ownP * bumpStretch / bumpSize) * bumpDepth;
  vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px);
  float det = dot(px, r1) * faceDirection; vec3 grad = sign(det) * (dFdx(b) * r1 + dFdy(b) * r2);
  normal = normalize(abs(det) * normal - grad);
}
if (cap) normal = normalize((viewMatrix * vec4(capN, 0.)).xyz);`)
      .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n#ifdef USE_CLEARCOAT\nif (cap) clearcoatNormal = normal;\n#endif')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('vDirectionalShadowCoord[ i ]', '( cap ? directionalShadowMatrix[ i ] * vec4( capP + capN * .002, 1. ) : vDirectionalShadowCoord[ i ] )'));
  };
  if (!cuttable) return m;
  // The cut face is a second material on the same mesh. It paints only where `count` says that the cut goes through something solid.
  const face = m.clone();
  face.onBeforeCompile = m.onBeforeCompile;
  face.defines = { ...m.defines, CAP: '' };
  Object.assign(face, { side: THREE.BackSide, map: null, normalMap: null, transparent: false, opacity: 1, stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.ZeroStencilOp, stencilZPass: THREE.ZeroStencilOp });
  m.userData.face = face;
  depthOf.set(m, depthMaterial());
  return m;
}

// Counts surfaces behind the cut: a back side adds one, a front side takes one away. What is left over is solid.
const counter = (side, op) => {
  const c = new THREE.MeshBasicMaterial({ side, colorWrite: false, depthWrite: false, depthTest: false, stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op });
  c.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { cutA: cut.a, cutB: cut.b, cutOn: { value: 1 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 cutP;').replace('#include <project_vertex>', '#include <project_vertex>\ncutP = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 cutP;${PARS}`).replace('void main() {', 'void main() {\nif (goneAt(cutP)) discard;');
  };
  return c;
};
const countBack = counter(THREE.BackSide, THREE.IncrementWrapStencilOp);
const countFront = counter(THREE.FrontSide, THREE.DecrementWrapStencilOp);
let turn = -9000;

// Put a material on every mesh below `root`, with shadows and cut faces.
// All meshes below one root count as one solid. `holes` are closed meshes that are empty space inside it: a stomach, a pipe.
// Their walls get `holeMaterial`.
export function dress(root, material, { cast = true, receive = true, holes = [], holeMaterial = material } = {}) {
  const meshes = [];
  root.traverse((o) => o.isMesh && !holes.includes(o) && meshes.push(o));
  const face = material.userData.face;
  const extra = (o, m, order) => {
    const c = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, m) : new THREE.Mesh(o.geometry, m);
    if (o.isSkinnedMesh) c.bind(o.skeleton, o.bindMatrix);
    if (o.morphTargetInfluences) { c.morphTargetInfluences = o.morphTargetInfluences; c.morphTargetDictionary = o.morphTargetDictionary; }
    c.renderOrder = order;
    c.receiveShadow = receive;
    c.frustumCulled = false;
    c.visible = cut.a.value.w < 1e5;
    cut.helpers.add(c);
    o.add(c);
  };
  const order = (turn += 3);
  for (const o of meshes) {
    Object.assign(o, { material, castShadow: cast, receiveShadow: receive, customDepthMaterial: depthOf.get(material) });
    if (face) { extra(o, countBack, order); extra(o, countFront, order); extra(o, face, order + 1); }
  }
  for (const h of holes) {
    // Turn the hole inside out: its wall now faces the empty space, and it is taken away from the solid.
    if (!h.userData.flipped) { h.geometry = inside(h.geometry); h.userData.flipped = true; }
    Object.assign(h, { material: holeMaterial, castShadow: cast, receiveShadow: receive, customDepthMaterial: depthOf.get(holeMaterial) });
    if (face) { extra(h, countBack, order); extra(h, countFront, order); extra(h, face, order + 1); }
  }
  return root;
}
function inside(geometry) {
  const g = geometry.clone(), i = g.index?.array.slice() ?? Uint32Array.from({ length: g.attributes.position.count }, (_, k) => k);
  for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]];
  g.setIndex(new THREE.BufferAttribute(i, 1));
  const n = g.attributes.normal;
  if (n) { const f = new Float32Array(n.count * 3); for (let k = 0; k < n.count; k++) { f[k * 3] = -n.getX(k); f[k * 3 + 1] = -n.getY(k); f[k * 3 + 2] = -n.getZ(k); } g.setAttribute('normal', new THREE.BufferAttribute(f, 3)); }
  return g;
}

// See-through skin: only the edge of the body is visible. Draws the nearest surface once, so nothing piles up.
// On a bright wall the edge has to be darker than the wall, on a dark wall brighter.
export function xray({ colour = '#6f9fd6', edge = 1.9, centre = 0.06, strength = 0.85, shine = 0.25 } = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: { colour: { value: new THREE.Color(colour) }, edge: { value: edge }, centre: { value: centre }, strength: { value: strength }, shine: { value: shine }, show: { value: 1 } },
    vertexShader: `#include <common>
#include <skinning_pars_vertex>
#include <morphtarget_pars_vertex>
varying vec3 N, E;
void main(){
#include <beginnormal_vertex>
#include <morphinstance_vertex>
#include <morphnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
  vec4 v = modelViewMatrix * vec4(transformed, 1.); N = normalMatrix * objectNormal; E = -v.xyz; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform vec3 colour; uniform float edge, centre, strength, shine, show; varying vec3 N, E;
void main(){ float f = 1. - abs(dot(normalize(N), normalize(E))); float a = clamp(centre + pow(f, edge) * strength, 0., 1.) * show;
  gl_FragColor = vec4(colour * (.85 + shine * pow(f, edge * 1.6)), a); }`,
    transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth,
  });
  return m;
}
// First pass of see-through skin: writes depth only. Add it before the visible one (see `ghost`).
const shell = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true });
// Turns the meshes below `root` into see-through skin. Something see-through inside it (ribs) needs a lower `order`, so that it is drawn first.
export function ghost(root, material = xray(), order = 90) {
  const pairs = [];
  root.traverse((o) => o.isMesh && pairs.push(o));
  for (const o of pairs) {
    const first = o.clone();
    if (o.isSkinnedMesh) first.bind(o.skeleton, o.bindMatrix);
    first.material = shell;
    first.renderOrder = order;
    first.castShadow = false;
    o.material = material;
    o.renderOrder = order + 1;
    o.castShadow = o.receiveShadow = false;
    o.parent.add(first);
  }
  return root;
}

// Ready surfaces. Numbers are our own choice, matched by eye to wet tissue, bone, steel and so on.
export const SKIN = { colour: '#e2a68a', rough: 0.52, coat: 0.12, coatRough: 0.45, bleed: [0.34, 0.12, 0.07], inside: '#b8453c', insideRough: 0.4 };
export const MATERIALS = {
  skin: (o) => surface({ ...SKIN, bump: { size: 0.0016, depth: 0.00012 }, ...o }),
  lung: (o) => surface({ colour: '#e58e8a', rough: 0.36, coat: 0.55, coatRough: 0.25, bleed: [0.3, 0.1, 0.08], bump: { size: 0.007, depth: 0.0009 }, spots: { colour: '#c96a6c', size: 0.018, amount: 0.7 }, inside: '#c4544f', order: 2, ...o }),
  muscle: (o) => surface({ colour: '#b5322b', rough: 0.36, coat: 0.6, coatRough: 0.22, bleed: [0.26, 0.05, 0.03], bump: { size: 0.004, depth: 0.0008, stretch: [3, 0.35, 3] }, inside: '#8f1f1d', order: 2, ...o }),
  organ: (o) => surface({ colour: '#c8524a', rough: 0.3, coat: 0.8, coatRough: 0.16, bleed: [0.28, 0.07, 0.05], bump: { size: 0.012, depth: 0.0012 }, spots: { colour: '#9e322e', size: 0.03, amount: 0.6 }, inside: '#7d1d1d', order: 2, ...o }),
  liver: (o) => surface({ colour: '#7e2f25', rough: 0.3, coat: 0.75, coatRough: 0.18, bleed: [0.2, 0.04, 0.03], bump: { size: 0.01, depth: 0.0006 }, inside: '#54170f', order: 2, ...o }),
  stomach: (o) => surface({ colour: '#dd8d78', rough: 0.32, coat: 0.7, coatRough: 0.2, bleed: [0.3, 0.1, 0.07], bump: { size: 0.014, depth: 0.0014 }, spots: { colour: '#c46155', size: 0.03, amount: 0.6 }, inside: '#a83f38', order: 2, ...o }),
  brain: (o) => surface({ colour: '#e3a79d', rough: 0.36, coat: 0.6, coatRough: 0.2, bleed: [0.3, 0.12, 0.09], inside: '#d9b0a2', order: 3, ...o }),
  bone: (o) => surface({ colour: '#eadfc8', rough: 0.55, coat: 0.15, coatRough: 0.4, bleed: [0.14, 0.1, 0.05], bump: { size: 0.005, depth: 0.0004 }, inside: '#c98a72', order: 3, ...o }),
  cartilage: (o) => surface({ colour: '#d5dfe3', rough: 0.34, coat: 0.5, coatRough: 0.25, bleed: [0.2, 0.17, 0.15], inside: '#b8c9cf', order: 3, ...o }),
  nerve: (o) => surface({ colour: '#f3d25a', rough: 0.4, coat: 0.4, bleed: [0.2, 0.15, 0.04], inside: '#d8b13c', order: 4, ...o }),
  vein: (o) => surface({ colour: '#3f66b8', rough: 0.32, coat: 0.6, bleed: [0.05, 0.07, 0.16], order: 3, ...o }),
  artery: (o) => surface({ colour: '#c3201f', rough: 0.3, coat: 0.7, bleed: [0.2, 0.03, 0.03], order: 3, ...o }),
  steel: (o) => surface({ colour: '#c9ced3', rough: 0.26, metal: 1, inside: '#8d9399', marble: 0.03, ...o }),
  darkSteel: (o) => surface({ colour: '#5b6167', rough: 0.34, metal: 1, inside: '#40464b', marble: 0.03, ...o }),
  brass: (o) => surface({ colour: '#d9a441', rough: 0.22, metal: 1, inside: '#b37f28', marble: 0.03, ...o }),
  copper: (o) => surface({ colour: '#c9713f', rough: 0.26, metal: 1, inside: '#9d4f26', marble: 0.03, ...o }),
  plastic: (o) => surface({ colour: '#2f6bff', rough: 0.35, coat: 0.35, coatRough: 0.2, marble: 0.02, ...o }),
  rubber: (o) => surface({ colour: '#26282b', rough: 0.82, marble: 0.05, ...o }),
  wood: (o) => surface({ colour: '#b98552', rough: 0.55, coat: 0.15, coatRough: 0.4, bump: { size: 0.01, depth: 0.0004, stretch: [0.12, 2.4, 2.4] }, spots: { colour: '#8d5c31', size: 0.05, amount: 0.7 }, inside: '#d2a672', ...o }),
  cloth: (o) => surface({ colour: '#dfe3e8', rough: 0.9, sheen: 0.4, bump: { size: 0.0015, depth: 0.0002 }, ...o }),
  glass: (o) => surface({ colour: '#dcefff', rough: 0.05, coat: 1, coatRough: 0.03, opacity: 0.22, cuttable: false, side: THREE.DoubleSide, ...o }),
};
