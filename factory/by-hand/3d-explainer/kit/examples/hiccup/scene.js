// What every shot shows. Metres; the man stands at 0,0,0 and looks at +z. His eyes are at 1.64, his mouth at 1.56.
import * as THREE from 'three';
import { mix, smooth, pop, kick, clamp } from '/studio/film.js';
import { MATERIALS as X, ghost, xray, dress, setCut, surface } from '/studio/materials.js';
import { load, single, soften, person } from '/studio/models.js';
import { studio, room, table } from '/studio/sets.js';
import { flow, nerve, label, ball, box } from '/studio/props.js';

export default async function scenes({ stage }) {
  const ARMS = { upperarm_l: [0, 0, -40], upperarm_r: [0, 0, 40], lowerarm_l: [-12, 0, -6], lowerarm_r: [-12, 0, 6] };
  const man = await person('man', { shirt: '#3f86c9' });
  const glass = await person('man');
  glass.pose(ARMS).bare(true);
  ghost(glass.root);
  // One hiccup, t seconds after it starts: the chest jumps, the head snaps back, the mouth opens and shuts.
  const hiccup = (who, t, more = {}) => {
    const h = t < 0 ? 0 : smooth(0, 0.05, t) * Math.exp(-Math.max(0, t - 0.05) * 7);
    const s = kick(t, 38, 8) * 2;
    who.pose({ ...ARMS, spine_02: [-3 * h, 0, 0], spine_03: [-5 * h + s, 0, 0], clavicle_l: [0, 0, 9 * h], clavicle_r: [0, 0, -9 * h], neck_01: [-7 * h, 0, s], head: [-9 * h + 2 * s + (more.nod ?? 0), more.turn ?? 0, 0] });
    who.root.position.y = 0.012 * h;
    const blink = more.blink ?? 0;
    who.face({ open: 0.55 * h, wide: h, brows_up: 0.9 * h, blink: Math.max(0, blink - h), smile: more.smile ?? 0, worry: more.worry ?? 0 });
    return h;
  };

  // The inside. All organs share one frame; this fits it into the man.
  const body = new THREE.Group();
  body.scale.setScalar(0.96);
  body.position.y = 0.877;
  const lungs = new THREE.Group(), lungParts = await load('lung-male', X.lung());
  lungs.add(lungParts.root);
  const pipeParts = await load('trachea-male', X.cartilage()), voiceBox = await load('larynx-male', X.cartilage()), heart = await load('heart-male', X.organ());
  const domeSkin = X.muscle({ colour: '#c33a30', side: THREE.DoubleSide });
  const dome = await single('diaphragm', domeSkin);
  const stomach = await single('stomach', X.stomach(), { inside: surface({ colour: '#c9574e', rough: 0.28, coat: 0.8, bump: { size: 0.006, depth: 0.0012 }, order: 2 }), wall: 0.0045 });
  const gullet = await single('esophagus', X.stomach());
  // The spine is solid. The ribs are made of light, because the nerves behind them matter more.
  const spine = new THREE.Group(), ribs = new THREE.Group();
  spine.add((await load('vertebra', X.bone())).root, (await load('intervertebral-disk', X.cartilage())).root);
  for (const n of ['rib', 'body-of-sternum', 'zone-of-sternum', 'costal-cartilage']) ribs.add((await load(n)).root);
  ghost(ribs, xray({ colour: '#fff3df', edge: 1.3, centre: 0.16, strength: 0.6, shine: 0.3 }), 84);
  // down: 0 = relaxed, 1 = pulled flat. push: how far the stomach lifts its left side.
  const LOW = 0.27, TOP = 0.458;
  const breathe = (down, push = 0) => {
    soften(dome.mesh, (x, y, z) => {
      const w = smooth(LOW, TOP, y), p = push * Math.exp(-((x - 0.055) ** 2 + (z - 0.02) ** 2) / 0.0035);
      return [x, y - 0.036 * down * w + 0.03 * p * w, z];
    });
    lungs.scale.set(1 + 0.05 * down, 1 + 0.17 * down, 1 + 0.07 * down);
    lungs.position.y = 0.615 - 0.615 * (1 + 0.17 * down);
    heart.root.position.y = -0.032 * down;
  };
  const place = (x, y, z) => new THREE.Vector3(x * 0.96, y * 0.96 + 0.877, z * 0.96);

  // The middle line of the windpipe was measured on the model.
  const throat = [[0, 1.562, 0.26], [0, 1.568, 0.15], [0, 1.578, 0.07], [0, 1.566, 0.022], [-0.002, 1.535, 0.03], [-0.0015, 1.505, 0.04], [-0.001, 1.472, 0.03], [-0.001, 1.44, 0.014], [-0.005, 1.397, -0.004]];
  const air = { count: 46, size: 0.0014, length: 6, spread: 0.006, speed: 0.5, onTop: true, colour: '#7fd0ff', glow: 1.1 };
  const inLeft = flow([...throat, [0.03, 1.372, -0.008], [0.07, 1.33, 0]], air), inRight = flow([...throat, [-0.035, 1.372, -0.008], [-0.075, 1.33, 0]], { ...air, seed: 5 });
  const airflow = (t, a) => { inLeft.at(t, a); inRight.at(t, a); };

  // The nerves of the diaphragm leave the neck and pass the heart on both sides.
  const nerves = [1, -1].map((s) => nerve([[0.02 * s, 1.54, -0.02], [0.035 * s, 1.47, 0.005], [0.028 * s, 1.41, 0.035], [0.05 * s, 1.35, 0.06], [0.058 * s, 1.31, 0.055], [0.075 * s, 1.285, 0.03]], { radius: 0.0032 }));

  // Food: every piece has its place in the stomach, found once by asking whether a point is inside.
  const food = new THREE.Group(), pieces = [];
  {
    const wall = new THREE.Mesh(stomach.mesh.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(), b = new THREE.Box3().setFromObject(wall), v = new THREE.Vector3();
    let seed = 3;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const mats = ['#f0c04a', '#8a4326', '#79ad3c', '#d64a32'].map((c) => surface({ colour: c, rough: 0.55, coat: 0.3, bleed: [0.2, 0.12, 0.05], bump: { size: 0.004, depth: 0.001 }, cuttable: false }));
    for (let i = 0; i < 4000 && pieces.length < 120; i++) {
      v.set(mix(b.min.x, b.max.x, rnd()), mix(b.min.y, b.max.y, rnd()), mix(b.min.z, b.max.z, rnd()));
      if (v.z > 0.055) continue; // behind the cut
      const deep = [[1, 0.1, 0], [-1, 0, 0.1], [0, 0, 1], [0.1, 0, -1], [0, -1, 0.1]].every((d) => {
        ray.set(v, new THREE.Vector3(...d).normalize());
        const hit = ray.intersectObject(wall);
        return hit.length % 2 === 1 && hit[0].distance > 0.0095;
      });
      if (!deep || pieces.some((p) => p.home.distanceTo(v) < 0.0105)) continue;
      const kind = i % 4, m = kind === 0 ? box(0.021, 0.0052, 0.0052, 0.0012) : kind === 1 ? box(0.014, 0.0075, 0.012, 0.0028) : ball(kind === 2 ? 0.0048 : 0.0085);
      m.scale.set(1, 0.75 + 0.4 * rnd(), 1);
      pieces.push({ mesh: dress(m, mats[kind]), home: v.clone(), turn: [rnd() * 6, rnd() * 6, rnd() * 6] });
      food.add(m);
    }
    pieces.sort((p, q) => p.home.y - q.home.y);
  }

  body.add(lungs, pipeParts.root, voiceBox.root, heart.root, dome, stomach, gullet, spine, ribs, food);
  const only = (...list) => { for (const c of body.children) c.visible = list.includes(c); };

  // The voice box from above: a wet tunnel, a lid at the front, two pale cords that meet in the middle.
  const gate = new THREE.Group(), cords = [];
  {
    const wet = { rough: 0.3, coat: 0.9, coatRough: 0.14, cuttable: false, side: THREE.DoubleSide };
    const flesh = surface({ ...wet, colour: '#cf6a62', bleed: [0.34, 0.09, 0.07], bump: { size: 0.0035, depth: 0.0007 }, spots: { colour: '#a53a3a', size: 0.006, amount: 0.7 } });
    const pearl = surface({ ...wet, colour: '#ffffff', vertexColors: true, bleed: [0.3, 0.14, 0.1], bump: { size: 0.0016, depth: 0.0001, stretch: [5, 1, 0.4] } });
    const profile = [[0.0165, 0.06], [0.0152, 0.045], [0.0135, 0.03], [0.0128, 0.02], [0.0114, 0.012], [0.0122, 0.006], [0.0118, 0.0], [0.0108, -0.005], [0.0103, -0.02], [0.01, -0.09]];
    const wall = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(profile.map((p) => new THREE.Vector2(...p))).getPoints(90), 96));
    wall.scale.set(1, 1, 1.25);
    gate.add(dress(wall, flesh));
    for (let i = 0; i < 9; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.0106, 0.0011, 14, 80).rotateX(Math.PI / 2)); r.position.y = -0.016 - i * 0.0065; r.scale.z = 1.25; gate.add(dress(r, flesh)); }
    // A cord is a sheet from the wall to a round, pale edge. `open` 0..1 swings the edge away from the middle line, most at the back.
    const A = 22, B = 48;
    for (const s of [1, -1]) {
      const g = new THREE.BufferGeometry(), n = (A + 1) * (B + 1), colour = new Float32Array(n * 3), index = [], c = new THREE.Color(), rosy = new THREE.Color('#cf6a62'), pale = new THREE.Color('#fbe3da');
      for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) {
        c.lerpColors(rosy, pale, smooth(0.2, 0.5, i / A)).toArray(colour, (j * (A + 1) + i) * 3);
        if (i < A && j < B) { const k = j * (A + 1) + i; index.push(k, k + 1, k + A + 1, k + 1, k + A + 2, k + A + 1); }
      }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)).setAttribute('color', new THREE.BufferAttribute(colour, 3)).setIndex(index);
      gate.add(dress(new THREE.Mesh(g), pearl));
      cords.push((open) => {
        const p = g.attributes.position;
        for (let j = 0; j <= B; j++) {
          const v = j / B, z = mix(0.0146, -0.0146, v), side = 0.0122 * Math.sqrt(Math.max(0, 1 - (z / 0.0153) ** 2)) + 0.0006;
          const edge = Math.min(side - 0.0004, 0.00006 + 0.0078 * open * Math.pow(v, 0.8)), r = Math.min(0.0017, (side - edge) / 2);
          for (let i = 0; i <= A; i++) {
            const u = i / A, a = Math.PI * clamp((u - 0.55) / 0.45);
            const x = u < 0.55 ? mix(side, edge + r, u / 0.55) : edge + r - Math.sin(a) * r;
            p.setXYZ(j * (A + 1) + i, s * x, (u < 0.55 ? mix(0.0028, r, smooth(0, 1, u / 0.55)) - 0.0012 * Math.sin((u / 0.55) * Math.PI) : Math.cos(a) * r) + 0.0004 * Math.sin(v * 9 + s), z);
          }
        }
        p.needsUpdate = true;
        g.computeVertexNormals();
      });
    }
    // The lid that covers the windpipe when we swallow. It stands at the front.
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 48, 24));
    lid.scale.set(1.15, 0.16, 1);
    lid.position.set(0, 0.0235, 0.0185);
    lid.rotation.x = 0.75;
    gate.add(dress(lid, flesh));
    gate.position.set(0, 5, 0);
  }
  const breeze = flow([[0, 5.045, -0.006], [0, 5.012, -0.005], [0, 4.99, -0.004], [0, 4.92, -0.002]], { count: 40, size: 0.0002, length: 16, spread: 0.0032, speed: 0.2, colour: '#8fd8ff', glow: 1.2 });

  const plain = studio({ wall: '#cdd8e2' }), red = studio({ wall: '#6a221e', shine: 0.15 }), home = room(), desk = table({ z: 0.62, height: 0.92 });
  const soda = new THREE.Group();
  {
    const g = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.03, 0], [0.036, 0.13], [0.0335, 0.13], [0.028, 0.008], [0, 0.008]].map((p) => new THREE.Vector2(...p)), 64));
    const cola = new THREE.Mesh(new THREE.CylinderGeometry(0.0325, 0.028, 0.095, 48));
    cola.position.y = 0.058;
    soda.add(dress(cola, surface({ colour: '#3a1408', rough: 0.15, coat: 1, cuttable: false })), dress(g, X.glass()));
    soda.position.set(-0.2, 0.945, 0.5);
  }

  // The sound itself as a word that jumps out of the mouth.
  function shout(x, [px, py], j, stage) {
    if (j < 0 || j > 0.9) return;
    const k = pop(j, 0.25);
    x.save();
    x.globalAlpha = 1 - smooth(0.65, 0.9, j);
    x.translate(Math.max(225, px - 210), py + 170 - 40 * k);
    x.rotate(-0.14);
    x.scale(k, k);
    stage.drawText('HIC!', 0, 0, { size: 150, weight: 800, family: 'Captions', align: 'center', baseline: 'middle', color: '#ffe14d', strokeColor: '#000', strokeWidth: 22, role: 'sound' });
    x.restore();
  }

  return {
    // 1. Somebody we could be. It happens at once.
    hook: {
      show: [home, man.root, desk, soda],
      frame({ t, u, at }) {
        const second = at('hiccup');
        hiccup(man, t > second ? t - second : t - 0.28, { blink: smooth(0.1, 0.2, t) * 0 });
        const j = t > second ? t - second : t - 0.28;
        return { from: [0.42 - 0.1 * u, 1.66, mix(1.95, 1.62, u)], to: [-0.02, mix(1.27, 1.42, smooth(0, 1, u)), 0], fov: 32, focus: mix(1.9, 1.56, u), blur: 0.009, size: 1.5, light: [0, 1.2, -0.2], shake: 0.006 * Math.exp(-Math.max(0, j) * 9) * (j > 0) };
      },
    },
    // 2. The same body, made of glass. The muscle lights up when it is named.
    dome: {
      show: [plain, glass.root, body],
      enter() { only(lungs, pipeParts.root, voiceBox.root, heart.root, dome); },
      frame({ t, u, at }) {
        const k = smooth(0, 0.25, t - at('dome-shaped'));
        breathe(0.06 * Math.sin(t * 3));
        domeSkin.emissive.set('#ff5a2a');
        domeSkin.emissiveIntensity = 0.55 * k * (0.75 + 0.25 * Math.sin(t * 9));
        return {
          from: [mix(0.75, 0.3, smooth(0, 1, u)), mix(1.5, 1.22, smooth(0, 1, u)), mix(1.75, 1.05, smooth(0, 1, u))], to: [0, mix(1.36, 1.27, smooth(0, 1, u)), 0], fov: 30, size: 0.55, blur: 0.004,
          over: (x, { project, stage }) => label(x, project, place(-0.075, 0.375, 0.1), 'Diaphragm', { dx: 30, dy: 560, show: smooth(0, 0.35, t - at('dome-shaped')), stage }),
        };
      },
    },
    // 3. Breathing in: the muscle goes down, the lungs grow, air streams in.
    breath: {
      show: [plain, glass.root, body, inLeft, inRight],
      enter() { only(lungs, pipeParts.root, voiceBox.root, dome); domeSkin.emissiveIntensity = 0.12; },
      frame({ t, u, at }) {
        const k = smooth(0, 0.95, t - at('pulls'));
        breathe(k);
        airflow(t, k);
        return { from: [mix(-0.75, -0.55, u), 1.36, mix(1.25, 1.05, u)], to: [0, 1.36, 0], fov: 32, size: 0.55, blur: 0.004 };
      },
    },
    // 4. A stomach, cut open, fills up and pushes.
    stomach: {
      show: [red, body], look: 'inside-body',
      enter() { only(dome, stomach, gullet, food); setCut([0, 0, 1], 0.055); domeSkin.emissiveIntensity = 0; },
      frame({ t, d, u, at }) {
        const big = smooth(0, 0.9, t - at('swollen')), hit = t - at('pushes');
        const g = 1 + 0.2 * big;
        for (const o of [stomach, food]) { o.scale.setScalar(g); o.position.set(0.045 * (1 - g), 0.31 * (1 - g) + 0.012 * big, 0.03 * (1 - g)); }
        breathe(0, big * (1 + 0.25 * kick(hit, 22, 5)));
        const full = at('swollen') + 0.45;
        pieces.forEach((p, i) => {
          const start = (i / pieces.length) * full - 0.25, f = clamp((t - start) / 0.34);
          p.mesh.visible = f > 0;
          const mouth = new THREE.Vector3(0.022, 0.398, 0.02);
          p.mesh.position.lerpVectors(mouth, p.home, f * f).add(new THREE.Vector3(0.02 * Math.sin(f * Math.PI), 0, 0));
          p.mesh.rotation.set(...p.turn.map((r) => r * (0.4 + 0.6 * f)));
        });
        return { from: [mix(0.26, 0.12, u), mix(1.26, 1.22, u), mix(0.62, 0.5, u)], to: [mix(0.03, 0.056, u), 1.2, 0.03], fov: mix(32, 34, u), size: 0.24, blur: 0.004, shake: 0.004 * Math.exp(-Math.max(0, hit) * 6) * (hit > 0) };
      },
    },
    // 5. Signals run down two nerves, then the muscle snaps down.
    nerve: {
      show: [plain, glass.root, body, ...nerves],
      enter() { only(heart.root, pipeParts.root, voiceBox.root, dome, spine, ribs); },
      frame({ t, u, at }) {
        const sick = smooth(0, 0.3, t - at('irritates')), j = t - at('jerks');
        for (const n of nerves) { n.at(t * mix(0.6, 2, sick), 1); n.children[0].material.emissive.set('#ff7a00'); n.children[0].material.emissiveIntensity = 0.2 + 1.4 * sick * (0.6 + 0.4 * Math.sin(t * 34)); }
        const snap = j < 0 ? 0 : 1 - Math.exp(-j * 30) * Math.cos(j * 40);
        breathe(1.7 * snap);
        domeSkin.emissive.set('#ff3a1a');
        domeSkin.emissiveIntensity = j > 0 ? 0.9 * Math.exp(-j * 4) : 0.05;
        const m = smooth(0.1, 0.75, u);
        return { from: [mix(0.42, 0.5, m), mix(1.52, 1.3, m), mix(0.78, 0.95, m)], to: [0, mix(1.44, 1.29, m), 0], fov: 32, size: 0.45, blur: 0.004, shake: 0.012 * Math.exp(-Math.max(0, j) * 8) * (j > 0) };
      },
    },
    // 6. From the side: air shoots in.
    rush: {
      show: [plain, glass.root, body, inLeft, inRight],
      enter() { only(lungs, pipeParts.root, voiceBox.root, dome); domeSkin.emissiveIntensity = 0; breathe(1); },
      frame({ t, u }) {
        airflow(t * 3.2 + 2, 1);
        return { from: [mix(1.05, 0.95, u), 1.52, mix(0.42, 0.6, u)], to: [0, mix(1.52, 1.46, u), 0.03], fov: 28, size: 0.5, blur: 0.004 };
      },
    },
    // 7. Inside the throat, looking down. The cords hit each other.
    cords: {
      show: [gate, breeze], look: 'inside-body', grade: { exposure: 1.25 },
      frame({ t, u, at }) {
        const j = t - at('slam');
        const shut = smooth(-0.06, 0.0, j), open = (0.95 + 0.05 * Math.sin(t * 5)) * (1 - shut) + 0.14 * Math.max(0, kick(j - 0.02, 46, 11));
        for (const move of cords) move(open);
        breeze.at(t + 1, (1 - shut) * 0.9);
        const near = smooth(0, 1, u), y = mix(0.082, 0.06, near);
        return { from: [0.003, 5 + y, -0.012], to: [0, 5, -0.0012], up: [0, 0, 1], fov: 30, size: 0.05, light: [0, 5.01, 0], blur: 0.0009, focus: y, shake: 0.03 * Math.exp(-Math.max(0, j) * 9) * (j > 0), flash: j > 0 ? 0.3 * Math.exp(-j * 22) : 0 };
      },
    },
    // 8. Back outside: that is the sound.
    hic: {
      show: [home, man.root],
      frame({ t, u, at }) {
        const j = t - at('slam');
        hiccup(man, j, { turn: -8 });
        return { from: [0.34, 1.58, mix(0.92, 0.82, u)], to: [-0.06, 1.55, 0], fov: 30, focus: mix(0.88, 0.78, u), blur: 0.007, size: 1.4, light: [0, 1.2, -0.2], shake: 0.008 * Math.exp(-Math.max(0, j) * 9) * (j > 0),
          over: (x, { project, stage }) => shout(x, project([0.0, 1.55, 0.12]), j, stage) };
      },
    },
    // 9. The odd fact at the end. He gets old while the years count up.
    record: {
      show: [home, man.root, desk, soda],
      frame({ t, d, u, at }) {
        const a = at('But'), life = clamp((t - a) / (d - 0.35 - a)), beats = [at('hiccuped'), at('for'), at('sixty-eight'), at('years')], last = beats.filter((b) => t >= b).at(-1);
        const calm = 1 - smooth(a - 0.1, a + 0.2, t);
        hiccup(man, last == null ? -1 : t - last, { smile: 0.8 * calm, blink: smooth(0.5, 0.6, t) * (1 - smooth(0.68, 0.78, t)), nod: 7 * life, worry: 0.7 * (1 - calm) });
        for (const k of ['hair', 'brows']) man.wear[k].userData.u.wash.value = 0.95 * smooth(0.1, 0.95, life);
        const j = last == null ? -1 : t - last;
        return {
          from: [-0.3, 1.62, mix(1.75, 1.36, smooth(0, 1, u))], to: [0, mix(1.46, 1.54, smooth(0, 1, u)), 0], fov: 31, focus: mix(1.68, 1.29, smooth(0, 1, u)), blur: 0.009, size: 1.5, light: [0, 1.2, -0.2], shake: 0.004 * Math.exp(-Math.max(0, j) * 9) * (j > 0),
          over(x, { stage }) {
            if (t < a) return;
            x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 18; x.shadowOffsetY = 6;
            stage.drawText(String(Math.round(mix(1922, 1990, smooth(0.05, 1, life)))), stage.W / 2, 300, { size: 170, weight: 800, family: 'Captions', align: 'center', baseline: 'middle', color: '#ffe14d', strokeColor: '#000', strokeWidth: 22, alpha: smooth(0, 0.15, t - a), role: 'year' });
            x.restore();
          },
        };
      },
    },
  };
}
