// "Why am I here?": one person, two rooms, one book. The look is "night".
import { person } from '/engine/cast/person.js';
import { at, ball, block, form, group, lamps, mirror, op, rod, sd, shade, useLook } from '/engine/cast/look.js';
import * as thing from '/engine/cast/things.js';

export const meta = {
  captions: 'night',
  lens: { bright: 1.12, rich: 1.06, open: 0.035, most: 0.009, shade: 0.75, reach: 0.13, glow: 0.5, glowFrom: 0.95, dark: 0.42, grain: 0.02 },
};

export async function build({ THREE, scene, renderer, at: word, line, loud }) {
  useLook('night');
  scene.background = new THREE.Color(0x0b0917);
  const { mix, clamp, smooth } = await import('/engine/film/film.js');
  const go = (t, from, to, a, b) => mix(a, b, smooth(clamp((t - from) / (to - from))));
  const over = (t, from, long, a, b) => { const k = clamp((t - from) / long); return a + (b - a) * (1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2); }; // goes a little too far, then settles

  const warm = mirror(renderer, [[0xffd9ae, 5, [-5, 5, 4], [4, 4]], [0xff4fb0, 6, [7, 2, -3], [1.2, 7]], [0x7a5cff, 4, [-7, 2, -4], [1.4, 7]], [0xffffff, 1.4, [0, 7, 2], [6, 2]]]);
  const cold = mirror(renderer, [[0xfff0d6, 5, [4, 5, 4], [4, 4]], [0x35e0d0, 6, [-7, 2, -3], [1.2, 7]], [0x4f7bff, 4, [7, 2, -4], [1.4, 7]], [0xffffff, 1.4, [0, 7, 2], [6, 2]]]);

  const he = person({ skin: 0x24327e, hair: 0x140f2a, hairStyle: 'spikes', top: 0xff8736, trousers: 0x3a3f63, shoes: 0xfff3df, face: 'glow' });
  scene.add(he.root);

  // ---- the two rooms, next to each other. The door is at x = 0.
  const home = new THREE.Group(); scene.add(home);
  const wall = (w, h, colour, x, y) => at(block(w, h, 0.12, colour, { r: 0.01, shine: 0.05 }), x, y, -1.56);
  const boards = (from, to, a, b) => { const g = new THREE.Group(); for (let i = 0, x = from; x < to - 0.01; i++, x += 0.34) g.add(at(block(0.33, 0.06, 5, i % 2 ? a : b, { r: 0.012, shine: 0.55 }), x + 0.17, -0.03, 0.7)); return g; };
  home.add(wall(5.4, 3.6, 0x4a3a7c, -2.7, 1.8), wall(5.4, 3.6, 0x1f6d78, 2.7, 1.8), boards(-5.4, 0, 0x6d4350, 0x7b4c57));
  for (let i = 0; i < 16; i++) for (let k = 0; k < 9; k++) home.add(at(block(0.335, 0.06, 0.335, (i + k) % 2 ? 0xd9ece8 : 0x2b7f88, { r: 0.012, shine: 0.8 }), 0.17 + i * 0.34, -0.03, -1.35 + k * 0.34));
  for (const [x, c] of [[-2.7, 0x33285a], [2.7, 0x175660]]) home.add(at(block(5.3, 0.16, 0.05, c, { r: 0.015 }), x, 0.08, -1.48));
  const frame = 0xfff0dc, both = 0x3c3f78;
  home.add(at(block(0.14, 3.6, 0.95, both, { r: 0.01, shine: 0.05 }), 0, 1.8, -1.05), at(block(0.14, 1.4, 1.3, both, { r: 0.01, shine: 0.05 }), 0, 2.95, 0),
    at(block(0.2, 2.2, 0.09, frame, { r: 0.02 }), 0, 1.1, -0.58), at(block(0.2, 0.1, 1.3, frame, { r: 0.02 }), 0, 2.24, 0));
  const post = group(at(block(0.2, 2.2, 0.09, frame, { r: 0.02 }), 0, 1.1, 0.6)), front = group(at(block(0.14, 3.6, 2.4, both, { r: 0.01, shine: 0.05 }), 0, 1.8, 1.85));
  home.add(post, front);

  // ---- the living room
  const city = thing.card(1.15, 1.35, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#120f36'); g.addColorStop(1, '#7a2f7f'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffe9b8'; c.beginPath(); c.arc(w * 0.76, h * 0.2, w * 0.09, 0, 7); c.fill();
    for (let i = 0; i < 9; i++) { const x = (i / 8.4) * w - 10, top = h * (0.45 + 0.3 * Math.abs(Math.sin(i * 2.7))); c.fillStyle = i % 2 ? '#1a1440' : '#241a52'; c.fillRect(x, top, w / 7, h); for (let y = top + 12; y < h; y += 22) for (let k = 0; k < 3; k++) if (Math.sin(i * 7 + y * 3 + k * 5) > 0.1) { c.fillStyle = Math.sin(y + k) > 0.4 ? '#ffd36b' : '#7fe3ff'; c.fillRect(x + 9 + k * 17, y, 8, 10); } }
  }, { power: 1.15 });
  home.add(at(city, -0.95, 1.75, -1.48), ...[[1.29, 0.07, -0.95, 2.45], [1.29, 0.07, -0.95, 1.05], [0.07, 1.45, -1.56, 1.75], [0.07, 1.45, -0.34, 1.75], [0.04, 1.4, -0.95, 1.75]].map(([w, h, x, y]) => at(block(w, h, 0.09, 0xfff0dc, { r: 0.02 }), x, y, -1.46)));
  home.add(at(thing.sofa({ colour: 0x7a4bd0 }), -2.0, 0, -0.85), at(thing.cushion(0xffdf3d, 0.25), -2.55, 0.68, -0.72), at(thing.cushion(0xff6dbd, -0.2), -1.5, 0.68, -0.74));
  home.add(at(thing.floorLamp(), -3.05, 0, -0.95), at(thing.shelf({ wide: 1.3 }), -2.35, 1.95, -1.36), at(thing.plant({ tall: 0.7 }), -0.45, 0, -1.05));
  const neon = (points, colour) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 60, 0.018, 10), thing.light(colour, 2.6)); return m; };
  home.add(at(neon(Array.from({ length: 19 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return [Math.sin(a) ** 3 * 0.2, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.0135, 0]; }), 0xff4fb0), -3.45, 1.9, -1.46));
  const table = group(at(rod(0.27, 0.05, 0xffdf3d, { shine: 0.9 }), 0, 0.52), at(rod(0.03, 0.5, 0x2b2431), 0, 0.26), at(rod(0.16, 0.03, 0x2b2431), 0, 0.015));
  const real = thing.scissors(); real.rotation.set(-Math.PI / 2 + 0.12, 0, 0.7); real.position.set(0, 0.585, 0.02); real.scale.setScalar(0.72); table.add(real);
  home.add(at(table, -2.72, 0, 0.42));
  const rug = rod(0.95, 0.03, 0xff6dbd, { shine: 0.05 }); home.add(at(rug, -1.75, 0.012, 0.35), at(rod(0.7, 0.034, 0xffb3dc, { shine: 0.05 }), -1.75, 0.014, 0.35));

  // ---- the kitchen
  home.add(at(thing.fridge(), 2.62, 0, -1.08), at(thing.counter({ wide: 1.85 }), 1.2, 0, -1.15), at(thing.clock({ hour: 9, minute: 12 }), 1.12, 2.1, -1.46), at(thing.kettle(), 0.75, 0.92, -1.1), at(thing.pendant({}), 1.35, 2.42, -0.35), at(thing.plant({ tall: 0.34, seed: 5, pot: 0xffdf3d }), 1.8, 0.91, -1.15));
  for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) home.add(at(block(0.3, 0.2, 0.03, 0xe6f4f1, { r: 0.012, shine: 0.9 }), 0.44 + i * 0.31, 1.06 + k * 0.21, -1.49));

  const livingLight = lamps({ key: 0xffcf9c, power: 2.5, from: [-2.4, 2.6, 3.4], sky: 0x9b86ff, ground: 0x5a3050, fill: 0.85, rims: [[0xff3fae, 5, [2.6, 1.7, -2.4]], [0x6f7bff, 3.4, [-2.8, 2.2, -2.2]]], points: [[0xffa850, 9, [-3.0, 1.75, -0.6], 5], [0xff4fb0, 3, [-3.4, 1.9, -0.9], 3], [0xc06bff, 2.2, [-0.9, 1.8, -0.9], 3]], reach: 2.6 });
  const kitchenLight = lamps({ key: 0xffe6c0, power: 2.5, from: [1.6, 3.2, 3.2], sky: 0x8fe8ff, ground: 0x1f5058, fill: 0.95, rims: [[0x2fe6d2, 4.6, [-2.6, 1.7, -2.4]], [0x5b8bff, 3.4, [2.8, 2.2, -2.2]]], points: [[0xffe1a0, 6, [1.35, 2.2, -0.35], 4.5]], reach: 2.6 });
  scene.add(livingLight, kitchenLight);

  // ---- the book, far away from the rooms. Its first page turns from right to left, and under it is the next chapter.
  const book = new THREE.Group(); book.position.set(30, 0, 0); scene.add(book);
  const paper = 0xfff1d8, W2 = 1.02, D2 = 1.36;
  const half = (s) => group(at(block(W2 + 0.07, 0.05, D2 + 0.12, 0xe8453c, { r: 0.02, shine: 0.7 }), s * (W2 / 2 + 0.03), 0.03, 0), at(block(W2, 0.13, D2, paper, { r: 0.02, shine: 0.1 }), s * (W2 / 2 + 0.005), 0.115, 0));
  const leftSide = half(-1), rightSide = half(1);
  const print = (title, draw) => thing.card(W2 * 0.86, D2 * 0.86, (c, w, h) => { c.fillStyle = '#fff1d8'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a1d3a'; c.font = `${w * 0.13}px Anton`; c.textAlign = 'center'; c.fillText(title, w / 2, h * 0.13); draw(c, w, h); c.fillStyle = '#c9b494'; for (let i = 0; i < 5; i++) c.fillRect(w * 0.08, h * (0.7 + i * 0.055), w * (i === 4 ? 0.5 : 0.84), h * 0.018); });
  const pageOne = print('CHAPTER 1', (c, w, h) => { c.fillStyle = '#7a4bd0'; c.beginPath(); c.roundRect(w * 0.08, h * 0.2, w * 0.84, h * 0.42, 16); c.fill(); c.fillStyle = '#ffdf3d'; c.beginPath(); c.roundRect(w * 0.2, h * 0.41, w * 0.6, h * 0.14, 14); c.fill(); c.beginPath(); c.roundRect(w * 0.22, h * 0.33, w * 0.56, h * 0.14, 14); c.fill(); });
  const pageTwo = print('CHAPTER 2', (c, w, h) => { c.fillStyle = '#1f8a94'; c.beginPath(); c.roundRect(w * 0.08, h * 0.2, w * 0.84, h * 0.42, 16); c.fill(); c.fillStyle = '#e9f3f2'; c.beginPath(); c.roundRect(w * 0.36, h * 0.26, w * 0.28, h * 0.34, 10); c.fill(); c.fillStyle = '#1f8a94'; c.fillRect(w * 0.36, h * 0.38, w * 0.28, 5); });
  const flatPage = (card, s) => { card.rotation.x = -Math.PI / 2; card.position.set((s * W2) / 2, 0.184, 0); return card; };
  rightSide.add(flatPage(pageTwo, 1));
  const small = thing.scissors(); small.scale.setScalar(0.8); book.add(at(small, W2 / 2, 0.5, 0.08));
  // The page that turns: it bends while it moves.
  const bend = new THREE.PlaneGeometry(W2, D2, 26, 1), under = new THREE.PlaneGeometry(W2 * 0.86, D2 * 0.86, 26, 1);
  const leaf = group(new THREE.Mesh(bend, new THREE.MeshStandardMaterial({ color: paper, side: THREE.DoubleSide, roughness: 0.8 })), new THREE.Mesh(under, new THREE.MeshStandardMaterial({ map: pageOne.material.map, roughness: 0.8 })));
  leaf.children[0].castShadow = true;
  const turn = (k) => {
    
    const angle = k * Math.PI, sag = Math.sin(k * Math.PI) * 0.9;
    for (const [i, part] of leaf.children.entries()) {
      const p = part.geometry.attributes.position, from = i ? W2 * 0.07 : 0, wide = i ? W2 * 0.86 : W2, high = (i ? 0.86 : 1) * D2;
      for (let c = 0; c <= 26; c++) {
        let x = 0, y = 0; const upTo = from + (c / 26) * wide;
        for (let s = 0; s < 20; s++) { const u = (s + 0.5) / 20 * upTo / W2, a = angle - sag * (u - 0.2); x += Math.cos(a) * (upTo / 20); y += Math.sin(a) * (upTo / 20); }
        for (const row of [0, 1]) p.setXYZ(row * 27 + c, x, Math.max(y, 0) + 0.19 + (i ? 0.004 * Math.cos(angle) : 0), (row ? 0.5 : -0.5) * high);
      }
      p.needsUpdate = true; part.geometry.computeVertexNormals();
    }
  };
  const lid = new THREE.Group(); lid.add(rightSide);
  book.add(leftSide, lid, leaf, at(block(9, 0.1, 9, 0x2b1f55, { r: 0.02, shine: 0.5 }), 0, -0.05, 0), at(block(9, 6, 0.1, 0x33265f, { r: 0.02, shine: 0.1 }), 0, 3, -2.6));
  const bookLight = lamps({ key: 0xffe2bc, power: 2.8, from: [-1.8, 3.2, 2.6], sky: 0xa08cff, ground: 0x5a3050, fill: 0.9, rims: [[0xff3fae, 4.4, [2.6, 1.7, -2.4]], [0x4fd8ff, 3, [-2.8, 2, -2]]], reach: 2.4 });
  bookLight.position.x = 0; book.add(bookLight);

  // ---- what he thinks of
  const idea = thing.scissors(); idea.scale.setScalar(0.62); idea.position.y = 0.0;
  const think = thing.thought(idea); scene.add(think);
  const pop = thing.burst({ colour: 0xbfe9ff, count: 22 }); scene.add(pop);
  const dust = thing.burst({ colour: 0xffe9c4, count: 26, power: 3, size: 0.03, life: 0.6, seed: 7 }); book.add(dust);

  // ---- when: every time comes from the voice
  const W = { get: word('up') - 0.02, fetch: word('fetch'), walk: word('walk'), kitchen: word('kitchen'), why: word('why'), called: word('it'), door: word('doorway'), brain: word('your'), chapter: word('chapter'), closes: word('closes'), so: word('so'), nothing: word('nothing'), tests: word('in', 1, word('nothing')) };
  const cut = { walk: W.walk - 0.3, why: W.kitchen + 0.72, called: W.called - 0.12, book: W.brain - 0.06, back: W.so - 0.1, nothing: W.nothing - 0.3, tests: W.tests - 0.12 };
  const seconds = line(9 - 1).end + 0.9;
  const cross = W.kitchen + 0.12; // the moment he is under the door
  const near = (x, y, z) => [x, y, z];

  return {
    seconds,
    sounds: [
      { t: W.get, sfx: 'whoosh', gain: 0.16 }, { t: W.fetch, sfx: 'pop', gain: 0.45 }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ t: cut.walk + 0.16 + i * 0.27, sfx: 'click', gain: 0.22 })),
      { t: cross, sfx: 'pop', gain: 0.6 }, { t: cut.book, sfx: 'whoosh', gain: 0.15 }, { t: W.chapter - 0.35, sfx: 'paper_flip', gain: 0.5 }, { t: W.closes + 0.3, sfx: 'sub_drop', gain: 0.45 }, { t: cut.back, sfx: 'whoosh', gain: 0.15 }, { t: W.so + 0.55, sfx: 'pop', gain: 0.35 }, { t: W.nothing - 0.1, sfx: 'pop', gain: 0.35 },
      ...[0, 1, 2, 3, 4].map((i) => ({ t: cut.tests + 0.5 + i * 0.32, sfx: 'click', gain: 0.18 })), { t: seconds - 0.75, sfx: 'chime', gain: 0.3 },
    ],
    each(pose, now, shot) {
      he.rest(); he.root.position.set(0, 0, 0);
      think.visible = pop.visible = false; idea.visible = now < cut.why; post.visible = true; front.visible = false; home.visible = true;
      const kitchen = shot.room === 'kitchen';
      livingLight.visible = shot.room !== 'book' && !kitchen; kitchenLight.visible = kitchen; book.visible = shot.room === 'book'; home.visible = !book.visible;
      scene.environment = kitchen ? cold : warm;
    },
    shots: [
      { // He sits. He has an idea and stands up.
        from: 0, room: 'living', camera: { at: near(-1.55, 1.25, 6.5), look: [-1.95, 1.22, 0], fov: 30, to: { at: near(-1.7, 1.25, 5.9), look: [-1.92, 1.26, 0] } }, focus: [-1.95, 1.4, 0.2],
        pose(t) {
          const up = over(t, W.get - 0.05, 0.42, 0, 1), sit = 1 - Math.min(up, 1);
          he.root.position.set(-1.95, 0, -0.42 + 0.5 * smooth(clamp((t - W.get) / 0.4)));
          he.hips.position.y = 0.62 + sit * 0.06 + (up > 1 ? (up - 1) * 0.35 : 0);
          he.legs.forEach((l, i) => { l.hip.rotation.x = -1.5 * sit; l.hip.rotation.z = (i ? 1 : -1) * 0.1 * sit; l.knee.rotation.x = 1.42 * sit; });
          he.hips.rotation.x = 0.0 + Math.sin(Math.min(up, 1) * Math.PI) * 0.42;
          he.alive(t);
          he.arms.forEach((a, i) => { a.shoulder.rotation.set(-0.55 * sit - 0.1, 0, (i ? 1 : -1) * 0.16); a.elbow.rotation.x = -0.7 * sit - 0.25; });
          const has = t > W.fetch - 0.05;
          if (has) { const k = over(t, W.fetch - 0.05, 0.3, 0, 1); he.arms[0].shoulder.rotation.set(-0.5 * k, 0, -0.55 * k); he.arms[0].elbow.rotation.set(-2.1 * k, 0, 0.0); he.arms[0].hand('point'); he.head.rotation.set(-0.08, 0.16 * k, -0.05); }
          else he.head.rotation.set(0.06, 0.05, 0);
          he.feel(t, [[0, 'calm', { x: 0.2 }], [W.get - 0.15, 'smile', { y: 0.4 }], [W.fetch - 0.05, 'idea', { x: 0.35, y: 0.5 }], [W.fetch + 0.75, 'happy', { x: 0.2 }]], { blinks: [0.12, W.fetch + 0.6] });
          think.visible = has; think.position.set(-1.42, 2.28 + Math.sin(t * 2.4) * 0.02, 0.15); think.userData.grow(clamp((t - W.fetch) / 0.45)); idea.rotation.set(0, Math.sin(t * 2) * 0.35, -0.4);
          livingLight.userData.follow(-1.95);
        },
      },
      { // He walks through the door. The thought does not fit through it.
        from: cut.walk, room: 'living', camera: { at: [0, 0, 0], look: [0, 0, 0] },
        pose(t, k, now) {
          const x = -1.6 + (now - cut.walk) * (1.6 / (cross - cut.walk)) * 1.0, speed = x + 1.6;
          he.root.position.set(x, 0, 0); he.root.rotation.y = Math.PI / 2 - 0.42; he.walk(speed / 0.47);
          const after = now - cross;
          he.head.rotation.y += -0.18; if (after > 0) he.head.rotation.x += 0.0;
          he.feel(now, [[0, 'happy', { x: 0.1 }], [cross, 'blank'], [cross + 0.3, 'blank', { x: 0.3 }]], { blinks: [cross + 0.05] });
          think.visible = after < 0; think.position.set(x + 0.2, 2.5 + Math.sin(now * 5) * 0.02, 0.1); think.userData.grow(1); think.scale.setScalar(0.8); idea.rotation.set(0, Math.sin(now * 3) * 0.3, -0.4);
          pop.position.set(0.02, 2.42, 0.12); pop.userData.draw(after);
          livingLight.visible = x < 0.05; kitchenLight.visible = !livingLight.visible; scene.environment = x < 0.05 ? warm : cold;
          (x < 0.05 ? livingLight : kitchenLight).userData.follow(x);
          this.camera = { at: [x + 0.2, 1.4, 6.9], look: [x + 0.2, 1.3, 0] }; this.focus = [x, 1.4, 0.2];
        },
      },
      { // The kitchen. Nothing in his head.
        from: cut.why, room: 'kitchen', camera: { at: near(1.25, 1.5, 4.6), look: [1.32, 1.32, 0], fov: 30, to: { at: near(1.27, 1.52, 3.7), look: [1.32, 1.38, 0] } }, focus: [1.32, 1.5, 0.35],
        pose(t, k, now) {
          he.root.position.set(1.32, 0, 0); he.alive(t); think.scale.setScalar(1);
          const s = now - W.why, shrug = over(now, W.why + 0.45, 0.25, 0, 1);
          he.head.rotation.set(s > 0 ? 0 : 0.03, go(now, cut.why + 0.1, cut.why + 0.35, 0.0, -0.4) + go(now, cut.why + 0.5, cut.why + 0.8, 0, 0.75) + go(now, W.why - 0.05, W.why + 0.15, 0, -0.35), shrug * 0.13);
          he.arms.forEach((a, i) => { const g = i ? 1 : -1; a.shoulder.position.y += 0.05 * shrug; a.shoulder.rotation.set(-0.35 * shrug, 0, g * (0.16 + 0.3 * shrug)); a.elbow.rotation.set(-0.18 - 1.15 * shrug, 0, g * 0.55 * shrug); a.wrist.rotation.set(0, g * -1.2 * shrug, g * 0.4 * shrug); });
          he.feel(now, [[0, 'blank'], [cut.why + 0.1, 'blank', { x: -0.7 }], [cut.why + 0.5, 'blank', { x: 0.7 }], [W.why - 0.1, 'confused'], [line(2).end, 'confused', { gap: 0 }]], { loud: now > W.why - 0.05 && now < line(2).end ? loud(now) : 0, blinks: [cut.why + 0.42, line(2).end + 0.1] });
          kitchenLight.userData.follow(1.32);
        },
      },
      { // The door, seen from the kitchen. He looks at it as if it did something.
        from: cut.called, room: 'kitchen', camera: { at: near(4.6, 1.35, 0.75), look: [0, 1.22, 0.02], fov: 30, to: { at: near(4.2, 1.35, 0.6), look: [0, 1.24, 0.02] } }, focus: [0.9, 1.5, 0.2],
        pose(t, k, now) {
          front.visible = true;
          he.root.position.set(0.5, 0, 0.08); he.root.rotation.y = Math.PI / 2 + 0.05; he.alive(t);
          const turn = over(now, W.door - 0.25, 0.3, 0, 1);
          he.chest.rotation.y = 0.12 * turn; he.head.rotation.set(0, 0.42 * turn, 0.08 * turn);
          he.arms[1].shoulder.rotation.set(-0.3 * turn, 0, 0.3 + 0.55 * turn); he.arms[1].elbow.rotation.set(-0.4, 0, 0.3 * turn); he.arms[1].hand(turn > 0.5 ? 'point' : 'open');
          he.arms[0].shoulder.rotation.set(-0.35, 0, -0.55); he.arms[0].elbow.rotation.set(-1.5, 0, 0.9); he.arms[0].hand('fist');
          he.feel(now, [[0, 'confused'], [W.door - 0.2, 'angry', { x: 0.75, browTilt: -0.5 }], [W.door + 0.75, 'tired', { x: -0.2 }]], { blinks: [cut.called + 0.4, W.door + 0.7] });
          kitchenLight.userData.follow(0.5);
        },
      },
      { // The book in his head: a new chapter covers the old one, then the book shuts.
        from: cut.book, room: 'book', camera: { at: near(30.15, 3.5, 6.1), look: [30, 0.62, -0.35], fov: 30, to: { at: near(30.0, 3.3, 5.6), look: [30, 0.68, -0.35] } }, focus: [30, 0.7, -0.5],
        pose(t, k, now) {
          const flip = smooth(clamp((now - W.chapter + 0.45) / 0.55)), shut = clamp((now - W.closes - 0.05) / 0.28) ** 2;
          turn(flip); leaf.visible = shut < 0.02;
          small.position.y = 0.52 + Math.sin(now * 3) * 0.02; small.rotation.set(0.1, Math.sin(now * 1.8) * 0.4, 0); small.scale.setScalar(0.8 * (1 - smooth(clamp((flip - 0.05) / 0.35))) + 0.0001); small.visible = flip < 0.4;
          lid.rotation.z = shut * Math.PI; book.position.x = 30 + shut * 0.5; bookLight.position.x = -shut * 0.5; lid.position.y = shut * 0.37; const hit = now - W.closes - 0.33;
          dust.position.set(-0.5, 0.25, 0.2); dust.userData.draw(hit);
          he.root.position.set(30 + 0.0, 0, -1.25); he.alive(t); he.root.scale.setScalar(0.92);
          const jump = hit > 0 && hit < 0.3 ? Math.sin((hit / 0.3) * Math.PI) * 0.12 : 0; he.root.position.y = jump;
          he.head.rotation.set(0.3 - jump, go(now, W.chapter - 0.4, W.chapter + 0.1, 0.22, -0.2), 0);
          he.arms.forEach((a, i) => { const g = i ? 1 : -1, s = hit > 0 ? over(now, W.closes + 0.33, 0.2, 0, 1) : 0; a.shoulder.rotation.set(-0.5 - s * 0.9, 0, g * (0.2 + s * 0.4)); a.elbow.rotation.set(-1.0 - s * 0.7, 0, 0); });
          he.feel(now, [[0, 'smile', { x: 0.45, y: -0.6 }], [W.chapter - 0.4, 'blank', { x: 0, y: -0.4 }], [W.chapter + 0.1, 'blank', { x: -0.4, y: -0.6 }], [W.closes + 0.33, 'shocked', { y: -0.4 }]], { blinks: [cut.book + 0.5, W.chapter + 0.3] });
        },
      },
      { // Back on the rug. He looks for the thought. It comes, and it is empty.
        from: cut.back, room: 'living', camera: { at: near(-1.35, 1.35, 6.3), look: [-1.72, 1.26, 0], fov: 30, to: { at: near(-1.5, 1.35, 5.8), look: [-1.72, 1.3, 0] } }, focus: [-1.75, 1.4, 0.2],
        pose(t, k, now) {
          const come = smooth(clamp(t / 0.55)); he.root.position.set(-1.25 - 0.5 * come, 0, 0.15); he.root.rotation.y = -1.1 * (1 - come);
          if (come < 1) he.walk(come * 1.8); else he.alive(t);
          const hand = over(now, W.so + 0.6, 0.3, 0, 1); if (hand > 0) { he.root.updateMatrixWorld(true); const chin = he.head.localToWorld(new THREE.Vector3(0.05, 0.03, 0.42)); const low = he.root.localToWorld(new THREE.Vector3(-0.3, 0.75, 0.2)); he.reach(1, low.lerp(chin, clamp(hand)).toArray(), { hand: 'point' }); }
          he.head.rotation.set(-0.06, 0.2, 0.1 * hand);
          he.feel(now, [[0, 'calm'], [W.so + 0.55, 'confused', { x: 0.5, y: 0.7, sweat: 0 }]], { blinks: [cut.back + 0.4] });
          think.visible = now > W.so + 0.55; think.position.set(-1.2, 2.3 + Math.sin(t * 2.4) * 0.02, 0.15); think.userData.grow(clamp((now - W.so - 0.55) / 0.4));
          livingLight.userData.follow(-1.75);
        },
      },
      { // "Nothing."
        from: cut.nothing, room: 'living', camera: { at: near(-1.6, 1.5, 3.9), look: [-1.72, 1.36, 0], fov: 30, to: { at: near(-1.65, 1.5, 3.5), look: [-1.73, 1.4, 0] } }, focus: [-1.75, 1.5, 0.4],
        pose(t, k, now) {
          he.root.position.set(-1.75, 0, 0.15); he.alive(t); const s = now - W.nothing + 0.1;
          think.visible = s < 0; think.position.set(-1.22, 2.25, 0.05); think.userData.grow(1); pop.position.copy(think.position); pop.userData.draw(s);
          he.head.rotation.set(s > 0 ? 0.06 : -0.05, s > 0 ? 0 : 0.2, s > 0 ? 0 : 0.08);
          he.feel(now, [[0, 'confused', { x: 0.5, y: 0.7 }], [W.nothing - 0.1, 'tired', { lid: 0.42 }], [line(7).end + 0.05, 'sad', { y: -0.1 }]], { loud: now < line(7).end ? loud(now) : 0, blinks: [line(7).end + 0.25] });
          livingLight.userData.follow(-1.75);
        },
      },
      { // The scissors were there all the time. He walks away from them.
        from: cut.tests, room: 'living', camera: { at: near(-4.95, 1.25, 1.0), look: [-1.0, 0.5, 0.1], fov: 42, to: { at: near(-4.75, 1.22, 0.95), look: [-1.0, 0.5, 0.1] } }, focus: [-2.72, 0.6, 0.45], lens: { open: 0.03, most: 0.007 },
        pose(t, k, now) {
          front.visible = true;
          const x = -1.05 + Math.max(0, t - 0.45) * 0.6; he.root.position.set(x, 0, 0.0);
          const turned = smooth(clamp((t - 0.1) / 0.4)); he.root.rotation.y = -0.9 + turned * (Math.PI / 2 + 0.9);
          if (t > 0.45) he.walk((x + 1.05) / 0.36, { bounce: 0.03, lean: 0.12, arms: 0.35 }); else he.alive(t);
          he.head.rotation.x += 0.18; he.feel(now, [[0, 'sad']]);
          real.scale.setScalar(0.72); livingLight.userData.follow(-1.6);
        },
      },
    ],
  };
}
