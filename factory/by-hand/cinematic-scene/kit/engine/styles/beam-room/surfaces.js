// Real things are never one flat colour. Each surface mixes two colours, changes how shiny it is from place to place,
// and has small bumps. All of it comes from the noise block, so there are no picture files.
import * as THREE from 'three';

let block = null;
export const useNoise = (texture) => { block = texture; };

// pattern: how the noise is stretched. wood = long lines, stone = clouds with veins, clay = small dots, plaster = soft clouds
const PATTERN = {
  plain: 'float m = texture(uNoise, p*.21).r;',
  clay: 'vec4 n = texture(uNoise, p*.9); float m = clamp(n.r*.8 + smoothstep(.6,.72,texture(uNoise,p*.8+.3).b)*.35 - .1, 0., 1.);',
  stone: 'vec4 n = texture(uNoise, p*.13); float v = abs(texture(uNoise, p*.09 + n.a*.35).r - .5); float m = clamp(n.r*.9 + (1.-smoothstep(.0,.035,v))*.55 - .15 + (texture(uNoise,p*1.3).b-.5)*.35, 0., 1.);',
  wood: `float plank = floor(p.z/3.1); vec3 q = vec3(p.x*.045 + plank*.37, p.y*.3 + plank*.21, p.z*.62); vec4 n = texture(uNoise, q);
    float ring = .5+.5*sin((n.r*9. + p.z*1.1 + n.a*3.)*6.2831*.55); float grain = texture(uNoise, vec3(p.x*.09, p.y, p.z*2.6)).b;
    float m = clamp(ring*.42 + grain*.5 + (fract(sin(plank*91.7)*43758.5)-.5)*.35, 0., 1.);
    m = mix(m, 1.2, smoothstep(.488,.498,abs(fract(p.z/3.1)-.5)));`,
  plaster: 'vec4 n = texture(uNoise, p*.045); float m = clamp(n.r*.8 + (texture(uNoise,p*.35).r-.5)*.5, 0., 1.);',
};

export function surface({ color = '#888888', color2 = color, pattern = 'plain', rough = [0.5, 0.6], bump = 0, scale = 1, metal = 0, coat = 0, ...more }) {
  const material = new THREE.MeshPhysicalMaterial({ color, metalness: metal, roughness: 1, clearcoat: coat, clearcoatRoughness: 0.08, ...more });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uNoise: { value: block }, uSecond: { value: new THREE.Color(color2) }, uRough: { value: new THREE.Vector2(...rough) }, uBump: { value: bump }, uScale: { value: scale } });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        precision highp sampler3D; uniform sampler3D uNoise; uniform vec3 uSecond; uniform vec2 uRough; uniform float uBump, uScale; varying vec3 vSpot;
        float mixAt(vec3 p){ ${PATTERN[pattern]} return m; }`)
      .replace('#include <map_fragment>', 'float spot = mixAt(vSpot*uScale); diffuseColor.rgb = mix(diffuseColor.rgb, uSecond, clamp(spot,0.,1.));')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(uRough.x, uRough.y, clamp(spot + (texture(uNoise, vSpot*uScale*.31).a-.5)*.8, 0., 1.));')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (uBump > 0.) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); float hx = dFdx(spot)*uBump, hy = dFdy(spot)*uBump;
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); normal = normalize(abs(det)*normal - sign(det)*(hx*r1 + hy*r2)); }`);
  };
  material.customProgramCacheKey = () => `surface-${pattern}`;
  return material;
}

export const SURFACES = {
  clay: () => surface({ color: '#e4dbcb', color2: '#b7a288', pattern: 'clay', rough: [0.3, 0.55], bump: 0.0012, coat: 0.35 }),
  darkClay: () => surface({ color: '#2f3b42', color2: '#6c7672', pattern: 'clay', rough: [0.3, 0.6], bump: 0.0012, coat: 0.5 }),
  stone: () => surface({ color: '#d8cdb8', color2: '#a18f74', pattern: 'stone', rough: [0.6, 0.9], bump: 0.03 }),
  darkStone: () => surface({ color: '#1c1a18', color2: '#36312b', pattern: 'stone', rough: [0.25, 0.6], bump: 0.01 }),
  wood: () => surface({ color: '#4b3323', color2: '#20150d', pattern: 'wood', rough: [0.32, 0.62], bump: 0.012 }),
  blackWood: () => surface({ color: '#17110d', color2: '#0a0706', pattern: 'wood', rough: [0.2, 0.5], bump: 0.01, coat: 0.3 }),
  plaster: () => surface({ color: '#8b7f70', color2: '#6d6255', pattern: 'plaster', rough: [0.85, 0.98], bump: 0.05 }),
  brass: () => surface({ color: '#c79a4a', color2: '#8a6428', pattern: 'plain', rough: [0.18, 0.42], metal: 1 }),
  steel: () => surface({ color: '#a9adb3', color2: '#83878e', pattern: 'plain', rough: [0.15, 0.35], metal: 1 }),
  paper: () => surface({ color: '#ebe2cf', color2: '#d4c6aa', pattern: 'plain', rough: [0.85, 0.95], bump: 0.004 }),
  cloth: () => surface({ color: '#6b2a22', color2: '#4a1a16', pattern: 'clay', rough: [0.75, 0.95], bump: 0.01 }),
  wax: () => surface({ color: '#efe3c8', color2: '#e2cfa6', pattern: 'plain', rough: [0.35, 0.5], bump: 0.004 }),
  blackPiece: () => surface({ color: '#14100e', color2: '#241b16', pattern: 'wood', rough: [0.18, 0.35], coat: 0.6 }),
};
