// Paints clouds once, into textures. A cloud is a pile of balls: big ones first, smaller ones on their edges, the way
// background painters stack puffs. Every ball has its own light and shade, and a ball in front hides the one behind it.
// That gives the clear, stepped edges of a painted anime cloud. The sky (sky.js) adds the colours.
// The texture holds: red = how much light (0 shade to 1 light), green = how close to the edge, alpha = cloud or not.
import * as THREE from 'three';

const NOISE = /* glsl */ `
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h22(vec2 p){ float n = h21(p); return vec2(n, h21(p+n+17.3)); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float puff(vec2 p){ vec2 i=floor(p), f=fract(p); float d=1.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 o=h22(i+g); d=min(d,length(g+o-f)); } return 1.-clamp(d,0.,1.); }
float billow(vec2 p){ return puff(p)*.55 + puff(p*2.1+7.)*.28 + puff(p*4.3+3.)*.17; }`;

// The balls of one cloud in a box from 0 to 1. kind: 'tower' (a tall summer cloud), 'bank' (a long low one) or 'small'
export function pile(kind, rng) {
  const balls = [];
  const add = (x, y, r, z) => balls.push([x, y, r, z]);
  if (kind === 'tower') {
    // the outline of the tower: wide foot, a waist, a round head that leans a little with the wind
    const lean = rng.range(0.04, 0.1);
    for (let i = 0; i < 26; i++) {
      const y = 0.1 + 0.74 * (i / 25);
      const half = 0.36 * (1 - y) ** 0.75 + 0.085 + 0.05 * Math.sin(y * 11 + rng.range(0, 0.6));
      for (let k = 0; k < 2; k++) add(0.47 + lean * y + rng.range(-1, 1) * half * 0.72, y + rng.range(-0.02, 0.02), rng.range(0.07, 0.105) * (1.12 - y * 0.35), rng.range(-0.1, 0.1) - y * 0.05);
    }
    for (let i = 0; i < 16; i++) add(rng.range(0.1, 0.92), rng.range(0.06, 0.15), rng.range(0.05, 0.085), rng.range(0, 0.16));
  } else if (kind === 'bank') {
    for (let i = 0; i < 40; i++) {
      const x = rng.range(0.08, 0.92);
      const top = (0.25 + 0.45 * Math.abs(Math.sin(x * 7.3 + 0.6))) * Math.sin(x * Math.PI) ** 0.7;
      add(x, 0.16 + top * rng.range(0, 1) ** 0.7, rng.range(0.09, 0.17) * (0.6 + 0.6 * Math.sin(x * Math.PI)), rng.range(-0.1, 0.1));
    }
  } else {
    // one round heap with a long tail to one side
    for (let i = 0; i < 14; i++) { const x = rng.range(0.14, 0.9); const top = 0.42 * Math.exp(-(((x - 0.38) / 0.17) ** 2)) + 0.1 * Math.sin(x * Math.PI); add(x, 0.24 + top * rng.range(0.1, 1), 0.07 + top * rng.range(0.22, 0.34), rng.range(-0.05, 0.05)); }
  }
  // smaller balls on the edges, twice
  for (const [share, low, high] of [[2.2, 0.38, 0.6], [1.5, 0.36, 0.55]]) {
    const parents = balls.slice();
    for (let i = 0; i < parents.length * share; i++) {
      const [x, y, r, z] = rng.pick(parents);
      const a = rng.range(-0.15, 1.15) * Math.PI; // more on top than below
      const k = rng.range(low, high);
      add(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86, r * k, z + rng.range(0, 0.6) * r);
    }
  }
  return balls.filter(([x, y, r]) => x - r > 0.015 && x + r < 0.985 && y + r < 0.985);
}

export function paintCloud(renderer, balls, { width = 2048, height = 2048, seed = 1, aspect = 1, light = [0.5, 0.75, 0.45] } = {}) {
  const target = new THREE.WebGLRenderTarget(width, height, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute('ball', new THREE.InstancedBufferAttribute(new Float32Array(balls.flat()), 4));
  geo.instanceCount = balls.length;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uSeed: { value: seed * 13.7 }, uAspect: { value: aspect }, uLight: { value: new THREE.Vector3(...light).normalize() } },
    vertexShader: /* glsl */ `
      attribute vec4 ball; uniform float uAspect; varying vec2 vP; varying vec4 vB; varying vec2 vAt;
      void main(){ vP = position.xy*1.25; vB = ball; vec2 at = ball.xy + vP*ball.z*vec2(1./uAspect,1.); vAt = at; gl_Position = vec4(at*2.-1., 0., 1.); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vP; varying vec4 vB; varying vec2 vAt; uniform float uSeed, uAspect; uniform vec3 uLight; ${NOISE}
      void main(){
        vec2 q = vAt*vec2(uAspect,1.)*9. + uSeed;
        float r = length(vP);
        // the edge of every ball is lumpy, and the lumps are bigger on big balls
        float b = billow(q*1.15) - .5, fine = billow(q*3.6) - .5;
        float edge = 1. + b*.34 + fine*.12;
        float d = r/edge; if (d > 1.) discard;
        // the underside is nearly flat
        if (vAt.y < .085 + .035*vn(vec2(vAt.x*7.*uAspect + uSeed, 1.)) + fine*.012) discard;
        float z = sqrt(1.-d*d);
        gl_FragDepth = .5 - (vB.w + z*vB.z)*.45;
        vec3 n = normalize(vec3(vP/edge, z + .12));
        // small lumps bend the light a little
        float e = .02; vec2 g = vec2(billow(q*2.+vec2(e,0.))-billow(q*2.-vec2(e,0.)), billow(q*2.+vec2(0.,e))-billow(q*2.-vec2(0.,e)))/(2.*e);
        n = normalize(n - vec3(-g*.16, 0.));
        float lit = dot(n, uLight)*.5 + .5;
        // the foot of the cloud lies in its own shade, and so does the lower side of every ball
        lit += (vAt.y - .42)*.42 + (vn(q*.35)-.5)*.2 - (1.-smoothstep(-.9,.5,vP.y/edge))*.14;
        gl_FragColor = vec4(clamp(lit,0.,1.), smoothstep(.55,1.,d), 0., 1.);
      }`,
    depthTest: true, depthWrite: true, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const before = renderer.getRenderTarget();
  const clear = renderer.getClearColor(new THREE.Color());
  const alpha = renderer.getClearAlpha();
  renderer.setRenderTarget(target);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1));
  renderer.setRenderTarget(before);
  renderer.setClearColor(clear, alpha);
  mat.dispose(); geo.dispose();
  return target.texture;
}
