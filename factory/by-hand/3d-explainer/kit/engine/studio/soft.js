// soft.js: draws one frame of a Three.js scene many times and takes the average.
// Each pass moves the lens, the key light, one sky light and the clock a little. The average has soft shadows,
// light that gets darker in corners, a real lens blur, motion blur and clean edges, like a slow offline renderer.
import * as THREE from 'three';

// Reflections come from the studio (env). Its diffuse light would shine through walls, so only a little of it is used:
// the sky lights below do that job and they do cast shadows.
THREE.ShaderChunk.lights_fragment_maps = THREE.ShaderChunk.lights_fragment_maps.replace(
  'iblIrradiance += getIBLIrradiance( geometryNormal );',
  'iblIrradiance += 0.12 * getIBLIrradiance( geometryNormal );'
);
// Skin and organs let light bleed around the edge of a shadow. userData.bleed sets it per material.
THREE.ShaderChunk.lights_physical_pars_fragment = THREE.ShaderChunk.lights_physical_pars_fragment
  .replace(
    'void RE_Direct_Physical(',
    '#ifndef BLEED\n#define BLEED vec3(0.0)\n#endif\nvoid RE_Direct_Physical('
  )
  .replace(
    'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
    `vec3 soaked = saturate( ( dot( geometryNormal, directLight.direction ) + BLEED ) / ( 1.0 + BLEED ) );
	reflectedLight.directDiffuse += soaked * directLight.color * BRDF_Lambert( material.diffuseColor );`
  );

const halton = (i, b) => {
  let f = 1, r = 0;
  for (i += 1; i > 0; i = Math.floor(i / b)) r += (f /= b) * (i % b);
  return r;
};
const disk = (u, v) => [Math.sqrt(u) * Math.cos(2 * Math.PI * v), Math.sqrt(u) * Math.sin(2 * Math.PI * v)];

const QUAD = 'varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const ADD = 'uniform sampler2D pic; uniform float w; varying vec2 at; void main(){ gl_FragColor = vec4(min(texture2D(pic, at).rgb, vec3(24.)) * w, w); }';
// Tone curve: Khronos PBR Neutral keeps colours true, then a light S-curve, a lift of saturation and a soft vignette.
const FINISH = `
uniform sampler2D pic; uniform vec2 size; uniform float exposure, contrast, saturation, vignette, glow, blur, blurAt, blurBand;
uniform vec3 tint; varying vec2 at;
vec3 neutral(vec3 c){
  float s = .8 - .04, d = .15, x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04;
  c -= o; float p = max(c.r, max(c.g, c.b)); if (p < s) return c;
  float e = 1. - s, n = 1. - e * e / (p + e - s); c *= n / p;
  return mix(c, vec3(n), 1. - 1. / (d * (p - n) + 1.));
}
vec3 read(vec2 p){
  // Tilt-shift: a round blur that grows away from one level band of the picture.
  float r = blur * smoothstep(blurBand, blurBand + .34, abs(p.y - blurAt));
  if (r < .35) return texture2D(pic, p).rgb;
  vec3 sum = vec3(0.); float n = 0.;
  for (int i = 0; i < 48; i++) {
    float k = (float(i) + .5) / 48., a = float(i) * 2.399963;
    vec3 c = texture2D(pic, p + vec2(cos(a), sin(a)) * sqrt(k) * r / size).rgb;
    float w = 1. + 1.5 * smoothstep(.7, 2., max(c.r, max(c.g, c.b))); sum += c * w; n += w;
  }
  return sum / n;
}
void main(){
  vec3 c = read(at);
  if (glow > 0.) { vec3 g = vec3(0.);
    for (int i = 0; i < 40; i++) { float k = (float(i) + .5) / 40., a = float(i) * 2.399963;
      g += max(texture2D(pic, at + vec2(cos(a), sin(a)) * sqrt(k) * 70. / size).rgb - 1., 0.); }
    c += g / 40. * glow; }
  c = neutral(c * exposure * tint);
  c = pow(c, vec3(1. / 2.2));
  c = mix(c, c * c * (3. - 2. * c), contrast);
  c = mix(vec3(dot(c, vec3(.299, .587, .114))), c, saturation);
  vec2 q = at - .5; c *= 1. - vignette * smoothstep(.12, .62, dot(q, q) * 1.35);
  float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  gl_FragColor = vec4(c + (n - .5) / 255., 1.);
}`;

export class SoftRenderer {
  // width, height: the size of the picture. samples: passes per frame. 6 is a fast look, 24 is good, 48 is for the last render.
  constructor({ width = 1080, height = 1920, samples = 24, shadow = 1536 } = {}) {
    const gl = new THREE.WebGLRenderer({ antialias: false, stencil: true, powerPreference: 'high-performance' });
    gl.setPixelRatio(1);
    gl.setSize(width, height, false);
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFShadowMap;
    gl.toneMapping = THREE.NoToneMapping;
    gl.outputColorSpace = THREE.LinearSRGBColorSpace;
    gl.autoClear = false;
    Object.assign(this, { gl, width, height, samples, shadow });
    const opts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.one = new THREE.WebGLRenderTarget(width, height, { ...opts, depthBuffer: true, stencilBuffer: true });
    this.sum = new THREE.WebGLRenderTarget(width, height, { ...opts, type: THREE.FloatType, depthBuffer: false });
    gl.getContext().getExtension('EXT_float_blend');
    gl.getContext().getExtension('OES_texture_float_linear');
    this.flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.add = new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: ADD, uniforms: { pic: { value: this.one.texture }, w: { value: 1 } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false });
    const u = { exposure: 1, contrast: 0.25, saturation: 1.08, vignette: 0.12, glow: 0, blur: 0, blurAt: 0.5, blurBand: 0.12 };
    this.finish = new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: FINISH, uniforms: { pic: { value: this.sum.texture }, size: { value: new THREE.Vector2(width, height) }, tint: { value: new THREE.Color(1, 1, 1) }, ...Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])) }, depthTest: false, depthWrite: false });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.add);
    this.quad.frustumCulled = false;
    this.key = this.light(5);
    this.sky = this.light(7);
    this.rim = new THREE.DirectionalLight(0xffffff, 1);
    this.floor = new THREE.HemisphereLight(0xffffff, 0xffffff, 0.3);
    this.rig = new THREE.Group();
    this.rig.add(this.key, this.key.target, this.sky, this.sky.target, this.rim, this.rim.target, this.floor);
  }

  light(radius) {
    const l = new THREE.DirectionalLight(0xffffff, 1);
    l.castShadow = true;
    l.shadow.mapSize.set(this.shadow, this.shadow);
    l.shadow.radius = radius;
    l.shadow.bias = -0.0006;
    return l;
  }

  // Points the lights at `at` and covers a ball of `size` metres around it.
  place(at, size) {
    this.at = at.clone();
    this.size = size;
    for (const l of [this.key, this.sky]) {
      const c = l.shadow.camera;
      Object.assign(c, { left: -size, right: size, top: size, bottom: -size, near: size * 0.1, far: size * 8 });
      c.updateProjectionMatrix();
      l.shadow.normalBias = size * 0.004;
      l.target.position.copy(at);
    }
    this.rim.target.position.copy(at);
  }

  // look: see looks.js. lens: { focus: metres, blur: opening in metres }. move(s): puts the scene at a time inside the frame, s = 0..1
  draw(scene, camera, look, { lens = { focus: 1, blur: 0 }, move = null, samples = this.samples, tilt = null } = {}) {
    const { gl, key, sky, at, size } = this;
    if (this.rig.parent !== scene) scene.add(this.rig);
    const K = look.key, S = look.sky, V = (a) => new THREE.Vector3(...a).normalize();
    const kd = V(K.from), kx = new THREE.Vector3(0, 1, 0).cross(kd).normalize(), ky = kd.clone().cross(kx);
    key.color.set(K.colour);
    key.intensity = K.power;
    this.rim.color.set(look.rim.colour);
    this.rim.intensity = look.rim.power;
    this.rim.position.copy(at).addScaledVector(V(look.rim.from), size * 4);
    this.floor.color.set(S.top);
    this.floor.groundColor.set(S.bounce);
    this.floor.intensity = S.fill;
    const top = new THREE.Color(S.top), low = new THREE.Color(S.horizon);
    const eye = camera.position.clone(), right = new THREE.Vector3(), up = new THREE.Vector3();
    const base = (camera.updateProjectionMatrix(), camera.projectionMatrix.clone());
    const old = gl.getClearColor(new THREE.Color()).clone();
    gl.setRenderTarget(this.sum);
    gl.setClearColor(0x000000, 0);
    gl.clear();
    this.add.uniforms.w.value = 1 / samples;
    for (let i = 0; i < samples; i++) {
      if (move) move((i + 0.5) / samples);
      const [ex, ey] = samples > 1 ? [halton(i, 2) - 0.5, halton(i, 3) - 0.5] : [0, 0];
      const [lx, ly] = disk(halton(i, 5), halton(i, 7));
      const [sx, sy] = disk(halton(i, 3), halton(i, 5));
      // Key: a round lamp of K.width (tangent of half its angle).
      key.position.copy(at).addScaledVector(kd.clone().addScaledVector(kx, sx * K.width).addScaledVector(ky, sy * K.width).normalize(), size * 4);
      // Sky: one direction out of the half ball above, all equally likely.
      const h = 0.06 + 0.94 * ((i + 0.5) / samples), a = 2 * Math.PI * halton(i, 2) + 0.7, r = Math.sqrt(1 - h * h);
      sky.position.copy(at).add(new THREE.Vector3(r * Math.cos(a), h, r * Math.sin(a)).multiplyScalar(size * 4));
      sky.color.copy(low).lerp(top, Math.sqrt(h));
      sky.intensity = S.power * 2;
      // Lens: move the eye inside the opening and shear the picture back, so that the plane in focus stands still.
      camera.updateMatrixWorld();
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      up.setFromMatrixColumn(camera.matrixWorld, 1);
      const dx = lx * lens.blur, dy = ly * lens.blur, here = camera.position.clone();
      camera.position.addScaledVector(right, dx).addScaledVector(up, dy);
      camera.projectionMatrix.copy(move ? (camera.updateProjectionMatrix(), camera.projectionMatrix) : base);
      const e = camera.projectionMatrix.elements;
      e[8] += -(e[0] * dx) / lens.focus + (2 * ex) / this.width;
      e[9] += -(e[5] * dy) / lens.focus + (2 * ey) / this.height;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      gl.setRenderTarget(this.one);
      gl.setClearColor(look.clear ?? 0x000000, 1);
      gl.clear();
      gl.render(scene, camera);
      camera.position.copy(here);
      this.quad.material = this.add;
      gl.setRenderTarget(this.sum);
      gl.render(this.quad, this.flat);
    }
    camera.position.copy(eye);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const f = this.finish.uniforms;
    for (const k of ['exposure', 'contrast', 'saturation', 'vignette', 'glow']) if (look[k] != null) f[k].value = look[k];
    f.tint.value.set(look.tint ?? 0xffffff);
    f.blur.value = tilt?.blur ?? 0;
    f.blurAt.value = tilt?.at ?? 0.5;
    f.blurBand.value = tilt?.band ?? 0.12;
    this.quad.material = this.finish;
    gl.setRenderTarget(null);
    gl.render(this.quad, this.flat);
    gl.setClearColor(old, 1);
    return gl.domElement;
  }

  // A studio for reflections: a dim room with bright panels. panels: [x, y, z, width, height, power]
  studio(look) {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: look.env.room, side: THREE.BackSide })));
    for (const [x, y, z, w, h, power] of look.env.panels) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(power), side: THREE.DoubleSide }));
      p.position.set(x, y, z);
      p.lookAt(0, 0, 0);
      s.add(p);
    }
    const pm = new THREE.PMREMGenerator(this.gl), t = pm.fromScene(s, 0.02).texture;
    pm.dispose();
    return t;
  }
}
