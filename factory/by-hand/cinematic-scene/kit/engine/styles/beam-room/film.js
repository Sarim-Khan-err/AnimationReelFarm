// Turns a list of shots into a film page. The page gives the renderer window.READY, window.DUR, window.SHOTS and window.seekTo(t).
//
// Every picture is the average of many pictures (32 by default). For each of them the lens, the lamp and the clock move a
// very small step. That gives real depth of field, soft shadows, soft light from all sides and motion blur, all at once.
import * as THREE from 'three';
import { noiseBlock, random } from './noise.js';
import { useNoise, SURFACES } from './surfaces.js';
import { OBJECTS } from './objects.js';
import { createAir } from './air.js';
import { COOKIES } from './cookies.js';

const RAD = Math.PI / 180;
const FPS = 30;
const mix = (a, b, k) => a + (b - a) * k;
const ease = (k, soft = 0.2) => { const v = 1 / (1 - soft); k = Math.min(1, Math.max(0, k)); return soft <= 0 ? k : k < soft ? (v * k * k) / (2 * soft) : k > 1 - soft ? 1 - (v * (1 - k) ** 2) / (2 * soft) : v * (k - soft / 2); };
const pair = (v) => (Array.isArray(v) ? v : [v, v]); // 5 or [5, 6]: the same value, or from one to the other
const place = (v) => (Array.isArray(v[0]) ? v : [v, v]);

export async function startFilm({ shots, width = 1080, height = 1920, samples = 32 }) {
  const canvas = document.createElement('canvas');
  Object.assign(canvas.style, { width: '100%', height: '100%', display: 'block' });
  document.body.append(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.NoToneMapping;
  const noise = noiseBlock();
  useNoise(noise);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0, 0, 0);
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 200);
  // the key: one strong lamp behind a pattern (a window, a blind, leaves)
  const key = new THREE.SpotLight('#ffffff', 1, 0, 0.3, 0, 2);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.012; key.shadow.camera.near = 2;
  // the fill: one weak light from another direction of the sky for every sample. The average is soft light with soft contact shadows
  const sky = new THREE.DirectionalLight('#ffffff', 1);
  sky.castShadow = true; sky.shadow.mapSize.set(1024, 1024); sky.shadow.bias = -0.002; sky.shadow.normalBias = 0.03;
  Object.assign(sky.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.5, far: 50 });
  // the light that the table throws back
  const bounce = new THREE.PointLight('#ffffff', 0, 0, 2);
  scene.add(key, key.target, sky, sky.target, bounce);
  const air = createAir(noise, key);
  scene.add(air.dust);
  const pmrem = new THREE.PMREMGenerator(renderer);

  const half = THREE.HalfFloatType;
  const main = new THREE.WebGLRenderTarget(width, height, { type: half, depthTexture: new THREE.DepthTexture(width, height, THREE.UnsignedIntType) });
  const sum = new THREE.WebGLRenderTarget(width, height, { type: THREE.FloatType, depthBuffer: false });
  const mirror = new THREE.WebGLRenderTarget(width >> 1, height >> 1, { type: half });
  const glowA = new THREE.WebGLRenderTarget(width >> 2, height >> 2, { type: half, depthBuffer: false }), glowB = glowA.clone();
  const triangle = new THREE.BufferGeometry();
  triangle.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  triangle.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(triangle);
  quad.frustumCulled = false;
  const flat = new THREE.Scene();
  flat.add(quad);
  const flatCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pass = (material, target, clear = true) => { quad.material = material; renderer.setRenderTarget(target); renderer.autoClear = clear; renderer.render(flat, flatCamera); renderer.autoClear = true; };
  Object.assign(air.pass, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const screen = (uniforms, body) => new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }', fragmentShader: body });
  const soften = screen({ tSrc: { value: null }, uDir: { value: new THREE.Vector2() }, uCut: { value: 0 } }, `uniform sampler2D tSrc; uniform vec2 uDir; uniform float uCut; varying vec2 vUv;
    vec3 at(vec2 u){ vec3 c = texture2D(tSrc,u).rgb; return min(uCut>0. ? max(c-uCut,0.) : c, vec3(6.)); }
    void main(){ vec3 s = at(vUv)*.16; float n = .16; for(int i=1;i<=9;i++){ float x = float(i), w = .16*exp(-x*x/32.); s += (at(vUv+uDir*x)+at(vUv-uDir*x))*w; n += 2.*w; } gl_FragColor = vec4(s/n,1.); }`);
  const develop = screen({ tSrc: { value: sum.texture }, tGlow: { value: glowA.texture }, uExposure: { value: 1 }, uGlow: { value: 0.12 }, uRes: { value: new THREE.Vector2(width, height) } }, `uniform sampler2D tSrc,tGlow; uniform float uExposure,uGlow; uniform vec2 uRes; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec3 c = (texture2D(tSrc,vUv).rgb+texture2D(tGlow,vUv).rgb*uGlow)*uExposure;
      vec2 q = (vUv-.5)*vec2(uRes.x/uRes.y,1.); c *= 1.-.35*smoothstep(.3,.85,length(q));
      // a film curve: dark parts keep their colour, bright parts bend and lose a little colour
      float peak = max(c.r,max(c.g,c.b)); c = mix(c, vec3(peak), smoothstep(1.2,9.,peak)*.55);
      c = clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
      c = mix(c*12.92, 1.055*pow(c,vec3(1./2.4))-.055, step(.0031308,c));
      gl_FragColor = vec4(c+(hash(gl_FragCoord.xy)+hash(gl_FragCoord.xy+7.)-1.)/255.,1.); }`);

  const reflect = { tMirror: { value: mirror.texture }, uMirrorView: { value: new THREE.Matrix4() }, uShift: { value: new THREE.Vector2() }, uShine: { value: 0 } };
  const cookies = Object.fromEntries(Object.entries(COOKIES).map(([name, draw]) => [name, draw()]));

  // the table or the floor. It mirrors what stands on it, softly
  function ground(look, shine) {
    const material = SURFACES[look]();
    const before = material.onBeforeCompile;
    material.onBeforeCompile = (shader) => {
      before(shader);
      Object.assign(shader.uniforms, reflect);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uMirrorView; varying vec4 vMirror;').replace('#include <project_vertex>', '#include <project_vertex>\nvMirror = uMirrorView*modelMatrix*vec4(transformed,1.);');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMirror; uniform vec2 uShift; uniform float uShine; varying vec4 vMirror;')
        .replace('#include <opaque_fragment>', `vec2 mirrorAt = vMirror.xy/vMirror.w*.5+.5; float facing = pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.);
          outgoingLight += texture2D(tMirror, mirrorAt+uShift*(.25+roughnessFactor)+(normal.xy-normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz).xy)*.03).rgb*uShine*(.05+.95*facing)*(1.-roughnessFactor*.8);\n#include <opaque_fragment>`);
    };
    material.customProgramCacheKey = () => `ground-${look}`;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(90, 1, 60), material);
    mesh.position.y = -0.5; mesh.receiveShadow = true;
    mesh.userData.shine = shine;
    return mesh;
  }

  let start = 0;
  const list = shots.map((s) => { const shot = { ...s, start, end: start + s.seconds }; start = shot.end; return shot; });
  for (const shot of list) {
    const set = new THREE.Group();
    set.visible = false;
    shot.floor = ground(shot.room?.floor ?? 'wood', shot.room?.shine ?? 1);
    set.add(shot.floor);
    if (shot.room?.wall) {
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 50), SURFACES[shot.room.wall.look ?? 'plaster']());
      wall.position.set(0, 22, -shot.room.wall.away); wall.receiveShadow = true;
      set.add(wall);
    }
    shot.plumes = [];
    shot.parts = shot.things.map((thing) => {
      const { what, at = [0, 0, 0], turn = 0, size = 1, ...options } = thing;
      const object = OBJECTS[what](options);
      object.position.set(...at); object.rotation.y = turn * RAD; object.scale.setScalar(size);
      set.add(object);
      if (object.air) shot.plumes.push({ ...object.air, at: object.air.at.map((v, i) => at[i] + v * size), radius: object.air.radius * size, height: object.air.height * size, base: object.air.amount, fade: thing.fade });
      return { object, thing, flame: object.getObjectByName('flame'), glow: object.getObjectByName('glow'), screen: object.getObjectByName('screen'), light: object.getObjectByName('screenLight') };
    });
    scene.add(set);
    shot.set = set;
  }

  // a dark room with one bright window, only for the reflections in glass, metal and glaze
  function roomLight(shot) {
    const k = shot.key;
    const room = new THREE.Scene();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(60, 40, 60), new THREE.MeshBasicMaterial({ color: new THREE.Color(k.color ?? '#ffe2b8').multiplyScalar(0.018), side: THREE.BackSide }));
    const window1 = new THREE.Mesh(new THREE.PlaneGeometry(9, 13), new THREE.MeshBasicMaterial({ color: new THREE.Color(k.color ?? '#ffe2b8').multiplyScalar(7), side: THREE.DoubleSide }));
    window1.position.set(...place(k.from)[0]).setLength(24); window1.lookAt(0, 0, 0);
    const card = new THREE.Mesh(new THREE.PlaneGeometry(6, 26), new THREE.MeshBasicMaterial({ color: new THREE.Color('#93a9d6').multiplyScalar(0.55), side: THREE.DoubleSide }));
    card.position.copy(window1.position).multiplyScalar(-0.9).setY(6); card.lookAt(0, 2, 0);
    room.add(wall, window1, card);
    return pmrem.fromScene(room, 0.02).texture;
  }

  const eye = new THREE.Vector3(), look = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), v3 = new THREE.Vector3();
  const lampColor = new THREE.Color(), ambient = new THREE.Color();
  const back = new THREE.PerspectiveCamera();
  const disc = Array.from({ length: samples }, (_, i) => { const a = i * 2.399963, r = Math.sqrt((i + 0.5) / samples); return [Math.cos(a) * r, Math.sin(a) * r]; });
  const order = (() => { const r = random(5), a = disc.map((_, i) => i); for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; })();
  const halton = (i, b) => { let f = 1, r = 0; for (let n = i + 1; n > 0; n = Math.floor(n / b)) { f /= b; r += f * (n % b); } return r; };
  let now = null;

  function open(shot) {
    if (now) now.set.visible = false;
    now = shot; shot.set.visible = true;
    shot.environment ??= roomLight(shot);
    scene.environment = shot.environment; scene.environmentIntensity = shot.shine ?? 0.55;
  }

  function sample(shot, t, i) {
    const s = t - shot.start;
    const raw = s / shot.seconds, k = ease(raw, shot.camera.soft);
    const c = shot.camera, L = shot.key;
    const at = (name, fallback) => { const [a, b] = pair(c[name] ?? fallback); return mix(a, b, k); };
    // the camera walks on a part of a circle round its target
    const [ta, tb] = place(c.to ?? [0, 1, 0]);
    look.set(mix(ta[0], tb[0], k), mix(ta[1], tb[1], k), mix(ta[2], tb[2], k));
    const around = at('around', 0) * RAD, up = at('up', 8) * RAD, far = at('far', 12);
    eye.set(Math.sin(around) * Math.cos(up), Math.sin(up), Math.cos(around) * Math.cos(up)).multiplyScalar(far).add(look);
    camera.fov = 2 * Math.atan(18 / at('lens', 50)) / RAD; // a 24 x 36 mm picture, standing
    camera.position.copy(eye); camera.up.set(0, 1, 0); camera.lookAt(look); camera.updateProjectionMatrix();
    camera.matrixWorld.compose(camera.position, camera.quaternion, camera.scale); camera.matrixWorld.extractBasis(X, Y, Z);
    const focusAt = c.focus ? place(c.focus) : null;
    const focus = focusAt ? v3.set(mix(focusAt[0][0], focusAt[1][0], k), mix(focusAt[0][1], focusAt[1][1], k), mix(focusAt[0][2], focusAt[1][2], k)).sub(eye).dot(Z) * -1 : far;
    const open_ = at('blur', 0.12); // the radius of the lens opening, in units of 10 cm
    const [lx, ly] = disc[i];
    camera.position.addScaledVector(X, lx * open_).addScaledVector(Y, ly * open_);
    const P = camera.projectionMatrix.elements;
    P[8] = (-P[0] * lx * open_) / focus + ((halton(i, 2) - 0.5) * 2) / width;
    P[9] = (-P[5] * ly * open_) / focus + ((halton(i, 3) - 0.5) * 2) / height;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld(true);

    // the lamp
    const [fa, fb] = place(L.from), [oa, ob] = place(L.to ?? [0, 1, 0]);
    const [sx, sy] = disc[order[i]];
    const size = L.soft ?? 0.5;
    key.position.set(mix(fa[0], fb[0], raw), mix(fa[1], fb[1], raw), mix(fa[2], fb[2], raw));
    key.target.position.set(mix(oa[0], ob[0], raw), mix(oa[1], ob[1], raw), mix(oa[2], ob[2], raw));
    v3.subVectors(key.target.position, key.position);
    const away = v3.length();
    X.crossVectors(v3, Y.set(0, 1, 0)).normalize(); Y.crossVectors(X, v3).normalize();
    key.position.addScaledVector(X, sx * size).addScaledVector(Y, sy * size);
    key.angle = (L.spread ?? 12) * RAD; key.shadow.camera.far = away * 2.2;
    const flicker = L.flicker ? 1 + L.flicker * (0.5 * Math.sin(t * 7.3) + 0.3 * Math.sin(t * 13.1 + 1) + 0.2 * Math.sin(t * 23.7 + 2)) : 1;
    const [pa, pb] = pair(L.power ?? 6);
    lampColor.set(L.color ?? '#ffe2b8').multiplyScalar(mix(pa, pb, raw) * away * away * flicker);
    key.color.copy(lampColor); key.map = cookies[L.cookie ?? 'round'];
    key.updateMatrixWorld(); key.target.updateMatrixWorld();

    // the soft light from all sides: one direction for each sample, more from above
    const a = i * 2.399963 + 0.7, h = Math.sqrt((order[i] + 0.5) / samples) * 0.97;
    sky.target.position.copy(look); sky.position.set(Math.cos(a) * h, Math.sqrt(1 - h * h) + 0.05, Math.sin(a) * h).multiplyScalar(22).add(look);
    sky.color.set(shot.fill?.color ?? '#8ea6d8'); sky.intensity = (shot.fill?.power ?? 0.05) * Math.PI; sky.target.updateMatrixWorld();
    bounce.position.set(key.target.position.x, 0.5, key.target.position.z); bounce.color.set(L.color ?? '#ffe2b8'); bounce.intensity = (shot.bounce ?? 0.12) * mix(pa, pb, raw);
    ambient.set(shot.fill?.color ?? '#8ea6d8').multiplyScalar((shot.fill?.power ?? 0.05) * 0.5);

    for (const { thing, flame, glow, screen: face, light } of shot.parts) {
      if (flame) { const f = 1 + 0.06 * Math.sin(t * 9.1) + 0.05 * Math.sin(t * 15.7 + 1); flame.scale.set(1 + 0.04 * Math.sin(t * 11), f, 1); flame.rotation.z = 0.07 * Math.sin(t * 2.3) + 0.04 * Math.sin(t * 5.1); glow.intensity = 9 * f; }
      if (face) { const from = thing.ring ?? 0; const on = s >= from && (thing.glow ?? 1) > 0 ? Math.min(1, (s - from) / 0.12) * (0.86 + 0.14 * Math.cos((s - from) * Math.PI * 2 * 1.1)) : 0; face.material.emissiveIntensity = 1.5 * on; light.intensity = 2.6 * on; }
    }
    shot.plumes.forEach((p) => { p.amount = p.base * (p.fade ? mix(p.fade[0], p.fade[1], raw) : 1); });
    air.set(shot.air ?? {}, shot.plumes, ambient);
    air.dust.material.uniforms.uTime.value = t + 40; air.dust.material.uniforms.uBox.value.set(look.x, 0, look.z, shot.air?.reach ?? 10);
    air.dust.material.uniforms.uFocus.value.set(focus, open_, 1); air.dust.material.uniforms.uTall.value = height; air.dust.material.uniforms.uGap.value = 4.2 / Math.sqrt(samples);

    renderer.shadowMap.needsUpdate = true;
    if (shot.floor.userData.shine > 0) {
      // the same room seen from below the table top
      shot.floor.visible = false; air.dust.visible = false;
      const e = camera.matrixWorld.elements;
      back.position.set(camera.position.x, -camera.position.y, camera.position.z);
      back.up.set(e[4], -e[5], e[6]);
      back.lookAt(v3.set(camera.position.x - e[8], -(camera.position.y - e[9]), camera.position.z - e[10]));
      back.projectionMatrix.copy(camera.projectionMatrix); back.projectionMatrixInverse.copy(camera.projectionMatrixInverse); back.updateMatrixWorld(true);
      reflect.uMirrorView.value.multiplyMatrices(back.projectionMatrix, back.matrixWorldInverse);
      reflect.uShift.value.set(disc[order[(i * 7 + 3) % samples]][0], disc[order[(i * 7 + 3) % samples]][1]).multiplyScalar(0.011);
      reflect.uShine.value = shot.floor.userData.shine;
      renderer.setRenderTarget(mirror); renderer.render(scene, back);
      shot.floor.visible = true;
    } else reflect.uShine.value = 0;
    air.dust.visible = (shot.air?.dust ?? 1) > 0;
    renderer.setRenderTarget(main); renderer.render(scene, camera);
    air.follow(key.map, lampColor);
    const u = air.pass.uniforms;
    u.tScene.value = main.texture; u.tDepth.value = main.depthTexture; u.uInverse.value.copy(camera.projectionMatrixInverse); u.uWorld.value.copy(camera.matrixWorld);
    u.uTime.value = t + 40; u.uSeed.value = (i * 0.61803) % 1; u.uAmount.value = 1 / samples;
    pass(air.pass, sum, false);
  }

  function seekTo(time) {
    const t = Math.min(start - 1e-4, Math.max(0, time));
    const shot = list.find((s) => t < s.end) ?? list.at(-1);
    if (shot !== now) { open(shot); renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(main); renderer.render(scene, camera); air.follow(key.map, lampColor); }
    renderer.setRenderTarget(sum); renderer.setClearColor(0x000000, 0); renderer.clear();
    // the shutter is open for half of a frame
    for (let i = 0; i < samples; i += 1) sample(shot, Math.max(shot.start, t + ((i + 0.5) / samples - 0.5) * (0.5 / FPS)), i);
    const go = (from, to, x, y, cut = 0) => { soften.uniforms.tSrc.value = from; soften.uniforms.uDir.value.set(x / to.width, y / to.height); soften.uniforms.uCut.value = cut; pass(soften, to); };
    go(sum.texture, glowB, 1, 0, 0.75); go(glowB.texture, glowA, 0, 1); go(glowA.texture, glowB, 3, 0); go(glowB.texture, glowA, 0, 3);
    develop.uniforms.uExposure.value = shot.exposure ?? 1;
    pass(develop, null);
  }
  seekTo(0);
  window.beamRoom = { scene, camera, renderer, list };
  window.DUR = start;
  window.SHOTS = list.map(({ name, start: from, seconds }) => ({ name, start: from, seconds }));
  window.seekTo = seekTo;
  window.grab = () => canvas.toDataURL('image/jpeg', 0.96);
  window.READY = true;
}
