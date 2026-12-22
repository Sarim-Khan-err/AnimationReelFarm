// What the surfaces of the 3D looks are made of: smooth plastic in Toy, and bumpy clay with fingerprints in Clay.
import * as THREE from 'three';

export const clayTime = { value: 0 };
const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// Bumps like fingerprints. They move a little a few times a second, as in real stop motion.
function clayify(material) {
  material.roughness = 0.92;
  material.metalness = 0;
  material.envMapIntensity = 0.5;
  material.onBeforeCompile = (s) => {
    s.uniforms.clayTime = clayTime;
    s.vertexShader = `varying vec3 vClay;\n${s.vertexShader}`.replace(
      '#include <project_vertex>',
      `#include <project_vertex>\nvClay = (modelMatrix * vec4(transformed, 1.)).xyz;`,
    );
    s.fragmentShader =
      `varying vec3 vClay;uniform float clayTime;${NOISE}\nfloat bump(vec3 p){return n3(p*7.)*.9+n3(p*17.)*.35+abs(sin((p.x*.8+p.y+n3(p*5.)*.7)*40.))*.022;}\n${s.fragmentShader}`
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
        vec3 cp = vClay + clayTime * vec3(.13, .29, .17); float e = .012; float b0 = bump(cp);
        vec3 g = vec3(bump(cp+vec3(e,0,0))-b0, bump(cp+vec3(0,e,0))-b0, bump(cp+vec3(0,0,e))-b0) / e;
        normal = normalize(normal - (viewMatrix * vec4(g, 0.)).xyz * .055);`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>\ndiffuseColor.rgb *= .94 + .12 * n3(vClay * 9.);`,
        );
  };
  material.customProgramCacheKey = () => 'clay';
  return material;
}
const made = new Map();
export function skin(material, kind) {
  const key = material.uuid + kind;
  if (!made.has(key)) {
    const m = material.clone();
    m.side = THREE.FrontSide;
    if (kind === 'clay') clayify(m);
    else Object.assign(m, { roughness: 0.42, metalness: 0 });
    made.set(key, m);
  }
  return made.get(key);
}
export function finish(object, kind) {
  object.traverse((o) => {
    if (!o.isMesh) return;
    o.material = skin(o.material, kind);
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
  });
  return object;
}
export const plain = (color) => new THREE.MeshStandardMaterial({ color });
