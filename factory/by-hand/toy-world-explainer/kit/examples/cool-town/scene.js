// What every shot shows. A person is 1.15 tall, a house about 2, the street runs along z.
import * as THREE from 'three';
import { mix, smooth, pop, clamp } from '/studio/film.js';
import { setCut, dress } from '/studio/materials.js';
import { flow } from '/studio/props.js';
import { figure, house, windTower, palm, pot, sail, basket, land, town, block, orb, clay, stick, turned, dice } from '/studio/toys.js';

const at = (o, x, y, z, turn = 0) => { o.position.set(x, y, z); o.rotation.y = turn; return o; };
const group = (...list) => { const g = new THREE.Group(); if (list.length) g.add(...list); return g; };
// Eyes close for a moment every three seconds or so.
const blinks = (t, shift = 0) => { const k = (t + shift) % 2.9; return k < 0.16 ? Math.sin((k / 0.16) * Math.PI) : 0; };

export default async function scenes() {
  const day = land(), night = land({ ground: '#5a6496', hills: '#3a447c', sky: ['#121a4a', '#3b4a96'] }), evening = land({ ground: '#dcae80', hills: '#c98563', sky: ['#7f9be0', '#ffc38e'] });
  const place = town({ seed: 11, rows: 9, width: 2.5, depth: 4 });

  // The hero: a potter in an orange robe.
  const hero = figure({ clothes: '#e8743b', hat: 'turban', hatColour: '#f4ead6', beard: '#4a3022', belt: '#2f8f9d', seed: 4 });
  const woman = figure({ skin: '#cf9468', clothes: '#3a9dab', hat: 'scarf', hatColour: '#f0c04a', seed: 7 });
  const boy = figure({ skin: '#c98d62', clothes: '#f4ead6', trousers: '#7a5a3c', robe: false, hat: 'cap', hatColour: '#d9573b', child: true, seed: 9 });
  const old = figure({ skin: '#b97a50', clothes: '#7a5fa8', hat: 'straw', hatColour: '#e6c27c', beard: '#efeae0', seed: 12 });

  // 1. The square: one hot man, one very big sun.
  const square = group(
    at(house({ w: 2.3, h: 2.2, seed: 3, awning: '#2f8f9d', paint: '#2f8f9d' }), -1.9, 0, -2.5, 0.25), at(house({ w: 2.1, h: 1.8, seed: 8, roof: 'dome', paint: '#c9573a' }), 0.75, 0, -3.1, -0.05), at(house({ w: 2, h: 2.3, seed: 21, roof: 'stairs', paint: '#3f7fb5' }), 3.0, 0, -2.4, -0.4),
    at(palm({ h: 2.7, seed: 3 }), -3.1, 0, -0.9), at(palm({ h: 2.3, seed: 6 }), 1.95, 0, -1.5), at(pot({ plant: true, seed: 2 }), 1.25, 0, -1.2), at(pot({ h: 0.5, seed: 4, colour: '#d9825a' }), 1.55, 0, -0.9), at(basket(['#e0a93b', '#d9573b'], 3), -1.0, 0, -0.85),
  );
  const drops = Array.from({ length: 5 }, () => { const d = orb(0.028, { detail: 20 }); d.material = clay('#8fdcff', { rough: 0.1, coat: 1, bump: null, emissive: '#4fb8ff', glow: 0.25 }); d.castShadow = true; return d; });
  const sweat = group(...drops);
  const fan = group(); // a palm leaf fan in his hand
  {
    const leaf = orb(0.15), h = stick(0.014, 0.22);
    leaf.scale.set(1, 1.1, 0.1); leaf.position.y = 0.25; h.position.y = 0.05;
    dress(leaf, clay('#b7c86a')); dress(h, clay('#8a5a35'));
    fan.add(leaf, h);
    for (let i = -2; i <= 2; i++) { const rib = stick(0.007, 0.2); dress(rib, clay('#8fa24a')); rib.position.set(0.05 * i, 0.25, 0.012); rib.rotation.z = -0.24 * i; fan.add(rib); }
  }
  hero.hold.right.add(fan);

  // 3. A narrow lane, seen along its floor.
  const lane = group(), R = dice(4);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const m = house({ w: 2.2, h: R(2.4, 3.1), d: 1.7, seed: 30 + i * 3 + s, windows: 3, roof: i % 2 ? 'flat' : 'stairs' }); at(m, s * (0.98 + 0.85), 0, 1.6 - i * 2.25, (-s * Math.PI) / 2); lane.add(m); }
  const cloths = ['#e0694a', '#3a9dab'].map((c, i) => { const m = sail({ w: 2.15, d: 0.8, colour: c }); m.position.set(0, 2.5 + 0.12 * i, -1.0 - i * 2.4); lane.add(m); return m; });
  lane.add(at(pot({ plant: true, seed: 5 }), -0.72, 0, 1.0), at(pot({ h: 0.36, seed: 6, colour: '#d9825a' }), 0.74, 0, -0.6), at(basket(['#5a9a5f', '#e0a93b'], 8), 0.72, 0, 1.3));

  // 4 and 6. A house that can be cut open: one closed shell with an empty room inside.
  const wall = clay('#e3b27c', { bump: { size: 0.09, depth: 0.007 }, inside: '#b9754a', spots: { colour: '#c48a55', size: 0.7, amount: 0.35 } });
  const plaster = clay('#ffe0ae', { emissive: '#ffd79a', glow: 0.16 });
  const thick = group();
  {
    // A thick wall as a slab, with little lights of heat inside
    const slab = block(3.4, 2.9, 0.62, { r: 0.12, amount: 0.03, size: 1.1, seed: 5 });
    dress(slab, wall);
    slab.position.set(0, 1.45, 0);
    thick.add(slab);
  }
  // A toy sun and a toy moon on sticks
  const sun = group(), moon = group();
  for (const [g, c, e, k] of [[sun, '#ffd23f', '#ffb000', 0.9], [moon, '#f4f0dc', '#cfd8ff', 0.7]]) { const b = orb(0.34); dress(b, clay(c, { emissive: e, glow: k, cuttable: false }), { cast: false }); const h = stick(0.03, 2.6); dress(h, clay('#8a5a35', { cuttable: false })); h.position.y = -1.6; g.add(b, h); }
  for (let i = 0; i < 10; i++) { const r = stick(0.035, 0.13), a = (i / 10) * Math.PI * 2; dress(r, clay('#ffd23f', { emissive: '#ffb000', glow: 0.9, cuttable: false }), { cast: false }); r.position.set(0, Math.sin(a) * 0.52, Math.cos(a) * 0.52); r.rotation.x = Math.PI / 2 - a; sun.add(r); }
  sun.scale.setScalar(0.72); moon.scale.setScalar(0.72);
  const heat = [];
  const warm = group();
  { const r = dice(8); for (let i = 0; i < 90; i++) { const m = orb(0.03 + 0.022 * r(), { detail: 20 }); m.material = clay('#ff9a3d', { emissive: '#ff6a1a', glow: 1.7, bump: null, cuttable: false }); m.userData = { y: r(0.35, 2.7), z: r(-0.25, 0.25), late: r(), x: r(-0.02, 0.02) }; warm.add(m); heat.push(m); } }

  const home = group();
  {
    const t = 0.24, W = 3.0, H = 2.1, D = 2.4, add = (m, x, y, z, mat = wall) => { dress(m, mat); m.position.set(x, y, z); home.add(m); return m; };
    // Seen from the front, without the front wall: back, two sides, floor, and a roof with a hole for the tower.
    add(block(W, H, t, { r: 0.07, amount: 0.015, seed: 1 }), 0, H / 2, -D / 2);
    for (const s of [-1, 1]) add(block(t, H, D, { r: 0.07, amount: 0.015, seed: 2 }), s * (W / 2 - t / 2), H / 2, 0);
    add(block(W - 0.1, 0.1, D, { r: 0.03, amount: 0.006, seed: 3 }), 0, 0.05, 0, clay('#c98a5c'));
    add(block(W - 2 * t, H - 0.2, 0.04, { r: 0.015, amount: 0.008 }), 0, H / 2, -D / 2 + t / 2 + 0.02, plaster);
    const hole = 0.62, x0 = -0.78; // the tower stands over the hole
    add(block(W + 0.06, 0.2, D * 0.52, { r: 0.07, amount: 0.014, seed: 4 }), 0, H, -D * 0.26);
    const left = x0 - hole / 2 + W / 2, right = W / 2 - x0 - hole / 2;
    add(block(left, 0.2, D * 0.5, { r: 0.05, amount: 0.012, seed: 5 }), -W / 2 + left / 2, H, D * 0.24);
    add(block(right, 0.2, D * 0.5, { r: 0.05, amount: 0.012, seed: 6 }), W / 2 - right / 2, H, D * 0.24);
    const rug = add(block(1.7, 0.03, 1.0, { r: 0.014, amount: 0.003 }), 0.35, 0.115, 0.3, clay('#b8433a')); rug.receiveShadow = true;
    add(block(1.45, 0.034, 0.76, { r: 0.014, amount: 0.003 }), 0.35, 0.116, 0.3, clay('#f0c987'));
    add(block(1.2, 0.038, 0.52, { r: 0.014, amount: 0.003 }), 0.35, 0.117, 0.3, clay('#2f6f8f'));
    for (const [x, c] of [[0.95, '#e0a93b'], [1.12, '#2f8f9d']]) add(block(0.42, 0.42, 0.16, { r: 0.075, amount: 0.012, size: 0.3 }), x, 0.34, -0.25 + (x - 0.95), clay(c)).rotation.set(-0.3, -0.35, 0);
    const niche = add(block(0.7, 0.05, 0.22, { r: 0.02, amount: 0.004 }), 0.6, 1.25, -D / 2 + 0.2, clay('#8a5a35'));
    home.add(at(pot({ h: 0.26, seed: 3 }), 0.42, 1.28, -D / 2 + 0.2), at(pot({ h: 0.2, seed: 5, colour: '#2f8f9d' }), 0.74, 1.28, -D / 2 + 0.2), at(pot({ h: 0.5, seed: 9, plant: true }), -1.0, 0.1, -0.7));
    const tower = windTower({ w: 0.8, h: 2.0 });
    at(tower, x0, H + 0.06, 0.3);
    home.add(tower);
  }
  const curtain = group(), strips = [];
  for (let i = 0; i < 5; i++) { const s = block(0.1, 0.62, 0.018, { r: 0.008, amount: 0.001 }); s.geometry.translate(0, -0.31, 0); s.material = clay(i % 2 ? '#f6ead2' : '#d9573b'); s.castShadow = true; s.position.set(-1.0 + i * 0.112, 1.98, 0.62); curtain.add(s); strips.push(s); }
  const breeze = { count: 70, size: 0.013, length: 8, spread: 0.13, speed: 1.9, colour: '#8fdcff', glow: 0.9, onTop: true };
  const inside = flow([[-3.4, 3.95, 0.5], [-1.9, 3.85, 0.42], [-0.95, 3.72, 0.32], [-0.78, 3.0, 0.3], [-0.78, 2.1, 0.3], [-0.6, 1.0, 0.35], [0.2, 0.62, 0.45], [1.15, 0.72, 0.45], [1.3, 1.2, 0.4]], breeze);
  const gusts = [0, 1, 2].map((i) => flow([[-4.5, 3.6 - i * 0.35, 1.2 - i], [-1.5, 3.7 - i * 0.2, 0.7 - i * 0.6], [1.5, 3.55 - i * 0.3, 0.3 - i * 0.5], [4.5, 3.8 - i * 0.3, -0.4 - i * 0.6]], { ...breeze, count: 26, spread: 0.3, seed: i + 2, onTop: false }));

  const draught = flow([[-2.2, 1.5, -0.55], [-0.6, 1.25, -0.5], [0.8, 1.45, -0.55], [2.4, 1.2, -0.5]], { ...breeze, count: 26, spread: 0.32, speed: 1.3, size: 0.011, onTop: false, seed: 9 });

  // 5. The roofs, with one big tower in front
  const roofs = group(at(house({ w: 2.6, h: 2.1, d: 2.2, seed: 14, paint: '#2f8f9d' }), 0, 0, 0), at(windTower({ w: 0.95, h: 2.2 }), -0.25, 2.1, -0.1));
  [[-2.9, -1.4, 5], [2.9, -1.2, 9], [-1.6, -3.4, 17], [1.7, -3.7, 23], [-4.6, -4.2, 31], [4.6, -4.4, 37], [0.2, -6.2, 41], [-3.2, -7, 43], [3.5, -7.2, 47]].forEach(([x, z, s], i) => { const h = 1.7 + 0.5 * ((i * 3) % 4) / 3; roofs.add(at(house({ w: 2.2, h, d: 2, seed: s, roof: ['dome', 'stairs', 'flat'][i % 3] }), x, 0, z, 0.1 * (i % 3) - 0.1)); if (i % 2) roofs.add(at(windTower({ h: 1.6 }), x - 0.2, h, z)); else roofs.add(at(palm({ h: 2.9, seed: i + 5 }), x + 1.5, 0, z + 0.4)); });

  // 8. A wall painting of a house with two slanted wind openings on its roof, as in the old picture. Drawn by us.
  const mural = group();
  {
    const slab = block(3.7, 3.5, 0.3, { r: 0.1, amount: 0.004, size: 1, seed: 9 });
    slab.material = clay('#ecd3a4', { spots: { colour: '#d0a56c', size: 0.5, amount: 0.7 }, bump: { size: 0.06, depth: 0.008 } });
    slab.receiveShadow = true; slab.position.set(0, 1.75, -0.2);
    let layer = 0;
    mural.add(slab);
    const ink = (w, h, x, y, c, turn = 0) => { const m = block(w, h, 0.05, { r: 0.014, amount: 0.0015, size: 0.3 }); dress(m, clay(c)); m.position.set(x, y + 0.25, -0.045 + 0.004 * layer++); m.rotation.z = turn; mural.add(m); return m; };
    ink(2.0, 1.35, 0.1, 1.55, '#c9693f'); ink(1.8, 1.15, 0.1, 1.55, '#f4e4c0'); ink(0.42, 0.85, -0.42, 1.4, '#7a3b26');
    for (const x of [0.25, 0.75]) ink(0.3, 0.3, x, 1.85, '#2f6f8f');
    ink(2.2, 0.12, 0.1, 2.27, '#7a3b26');
    for (const x of [-0.45, 0.45]) { ink(0.62, 0.09, x + 0.05, 2.55, '#7a3b26', 0.75); ink(0.09, 0.46, x + 0.26, 2.52, '#7a3b26'); }
    for (const [x, y] of [[-1.35, 1.2], [1.45, 1.2]]) { ink(0.09, 0.85, x, y, '#8a5a35'); for (let i = 0; i < 5; i++) ink(0.42, 0.075, x + 0.15 * Math.cos(i * 0.78), y + 0.45 + 0.15 * Math.sin(i * 0.78), '#4f7f45', i * 0.78); }
    ink(3.0, 0.1, 0, 0.72, '#2f6f8f');
  }

  const walkers = [woman, boy, old];
  const stand = (p, x, z, turn, pose) => { at(p.root, x, 0, z, turn); p.set(pose); };
  const miniature = { blur: 15, at: 0.5, band: 0.12 };

  return {
    // 1. A question, a hot man, a fan. Something moves in the first frame.
    hot: {
      show: [day, square, hero.root, sweat, boy.root],
      enter() { fan.visible = true; },
      frame({ t, u, at: word }) {
        const flap = Math.sin(t * 15), sigh = smooth(0.1, 0.5, t) * (1 - smooth(1.2, 1.6, t));
        stand(hero, 0, 0, 0.08, { right: [-0.27, 0.8 + 0.02 * flap, 0.2], left: [0.24, 0.52, 0.16], look: [0.15 * Math.sin(t * 1.5), 0.25], brow: 0.8, smile: -0.9, open: 0.35 + 0.35 * sigh, tilt: 0.06 * Math.sin(t * 2), blink: 0.32 + 0.6 * blinks(t, 1.2) });
        fan.rotation.set(0.1, 0.2, 0.15 + 0.4 * flap);
        drops.forEach((d, i) => { const k = (t * 1.1 + i * 0.21) % 1, s = i % 2 ? 1 : -1; d.position.set(s * (0.2 + 0.22 * k + 0.02 * i), 1.02 + 0.32 * k - 0.75 * k * k, 0.12); d.scale.setScalar(k < 0.85 ? 1 - 0.4 * k : 0.001); });
        stand(boy, mix(2.0, -2.6, u), -1.55, -Math.PI / 2, { walk: t * 1.9, smile: 0.2 });
        return { from: [mix(0.75, 0.45, u), mix(1.35, 1.2, u), mix(3.0, 2.25, u)], to: [0, mix(0.95, 0.88, u), 0], fov: 34, size: 4.2, light: [0, 1, -0.8], blur: 0.05, tilt: { blur: 7, at: 0.52, band: 0.24 } };
      },
    },
    // 2. The whole town as a miniature. High camera, narrow sharp band.
    town: {
      show: [day, place, ...walkers.map((w) => w.root)],
      frame({ t, u }) {
        stand(woman, -0.35, mix(2.2, 0.8, u), 0, { walk: t * 1.8 }); stand(old, 0.4, mix(-1.5, -0.2, u), Math.PI, { walk: t * 1.3 }); stand(boy, 0.1, mix(4.4, 2.4, u), 0.1, { walk: t * 2.2 });
        const a = mix(0.5, 0.22, smooth(0, 1, u)), r = mix(17, 13.5, smooth(0, 1, u));
        return { from: [Math.sin(a) * r, mix(17.5, 14.5, u), Math.cos(a) * r], to: [0, 0.4, 0.2], fov: 36, size: 13, blur: 0.3, tilt: miniature };
      },
    },
    // 3. In the lane. The sun moves, the shade climbs down one wall.
    street: {
      show: [day, lane, woman.root, old.root], grade: { exposure: 1.12 },
      frame({ t, u, at: word }) {
        for (const [i, c] of cloths.entries()) c.sway(t + i);
        stand(woman, -0.22, mix(-3.4, -0.6, u), 0.05, { walk: t * 1.9, smile: 0.9, look: [0.2, 0], blink: blinks(t) });
        stand(old, 0.42, -0.2, -0.75, { smile: 0.6, look: [-0.4, 0.1], brow: 0.3, left: [0.3, 0.9 + 0.03 * Math.sin(t * 9), 0.1], blink: blinks(t, 1.7) });
        return { from: [mix(0.3, 0.05, u), mix(0.75, 1.05, u), mix(4.3, 3.4, u)], to: [0, mix(1.35, 1.15, u), -1], fov: 38, size: 4.6, light: [0, 1.2, -0.6], blur: 0.035, focus: mix(5, 3.8, u), tilt: { blur: 6, at: 0.45, band: 0.26 } };
      },
    },
    // 4. The wall, cut through. Heat goes in on the sunny side, stops half way, and leaves at night.
    wall: {
      show: [day, night, thick, warm, hero.root, sun, moon],
      enter() { setCut([1, 0, 0], 0.0); fan.visible = false; },
      frame({ t, d, at: word }) {
        const dark = smooth(-0.25, 0.25, t - word('and')), soak = smooth(word('soaked') - 0.4, word('and') - 0.2, t);
        day.visible = dark < 0.5; night.visible = dark >= 0.5;
        at(sun, -0.9, mix(2.1, 2.5, t / d) - 3.5 * smooth(-0.35, 0, t - word('and')), 0.84); at(moon, -0.9, -1.2 + 3.7 * smooth(0, 0.35, t - word('and')), -0.95);
        for (const r of sun.children.slice(2)) r.scale.setScalar(1 + 0.12 * Math.sin(t * 8));
        for (const m of heat) {
          const q = m.userData, go = clamp(soak * 1.7 - q.late * 0.7), out = clamp((t - word('let') + 0.2) / 1.1 - q.late * 0.6);
          // Out of the sun (on the +z side) into the wall, later back into the night air.
          const z = out > 0 ? mix(q.z, 1.5, out * out) : mix(1.6, q.z, 1 - (1 - go) ** 2);
          m.position.set(-0.02 + q.x, q.y + (out > 0 ? 0.5 * out : 0) + 0.02 * Math.sin(t * 6 + q.late * 20), z);
          m.scale.setScalar(go <= 0 ? 0.001 : Math.max(0.001, Math.min(1, go * 4) * (1 - out)));
        }
        stand(hero, -0.3, -0.86, 1.25, { smile: 0.9, look: [0.5, 0.2], brow: 0.4, blink: dark > 0.5 ? 0.35 + 0.65 * blinks(t) : blinks(t), nod: -0.05 });
        return { from: [mix(4.7, 4.4, t / d), 1.9, mix(0.9, 0.6, t / d)], to: [0, 1.32, 0.0], fov: 45, size: 3.4, blur: 0.03, tilt: { blur: 5, at: 0.5, band: 0.3 }, night: dark };
      },
    },
    // 5. Up over the roofs, to the tower.
    roof: {
      show: [day, roofs, ...gusts],
      frame({ t, u }) {
        gusts.forEach((g) => g.at(t, smooth(0.3, 0.7, u)));
        const k = smooth(0, 1, u);
        return { from: [mix(1.6, 1.9, k), mix(2.0, 4.6, k), mix(5.6, 4.6, k)], to: [-0.1, mix(1.6, 3.3, k), -0.2], fov: 36, size: 7, light: [0, 2, -1.5], blur: 0.07, tilt: { blur: 9, at: 0.52, band: 0.2 } };
      },
    },
    // 6. The house, open at the front: wind goes in at the top and comes out over the rug.
    tower: {
      show: [day, home, curtain, inside, hero.root],
      enter() { setCut([0, 0, 1], 0.32); fan.visible = false; },
      frame({ t, d, u, at: word }) {
        const reach = clamp(0.3 + 0.85 * smooth(word('caught') - 0.1, word('room'), t)), cool = smooth(-0.3, 0.2, t - word('room'));
        inside.at(t, 1, reach);
        strips.forEach((s, i) => { s.rotation.x = -(0.35 + 0.18 * Math.sin(t * 9 + i)) * smooth(0.5, 0.8, reach); s.rotation.z = 0.1 * Math.sin(t * 7 + i * 1.4) * smooth(0.5, 0.8, reach); });
        stand(hero, 0.42, 0.06, -0.25, { smile: mix(-0.6, 1, cool), look: [-0.5 * (1 - cool), 0.5 * (1 - cool)], brow: 0.6, open: 0.5 * cool * (1 - smooth(0.3, 0.6, t - word('room'))), blink: blinks(t, 0.6), left: cool > 0.05 ? [mix(0.26, 0.42, cool), mix(0.36, 0.98, cool), 0.08] : null, right: cool > 0.05 ? [mix(-0.26, -0.42, cool), mix(0.36, 0.98, cool), 0.08] : null });
        hero.root.position.y = 0.12;
        const k = smooth(0.1, 0.85, u);
        return { from: [mix(-0.5, 0.35, k), mix(3.9, 1.75, k), mix(5.4, 5.2, k)], to: [mix(-0.6, 0, k), mix(3.1, 1.62, k), 0], fov: mix(36, 43, k), size: 4, light: [0, 1.8, 0], blur: 0.03, tilt: { blur: 5, at: 0.5, band: 0.3 } };
      },
    },
    // 7. He is happy.
    relax: {
      show: [day, home, curtain, draught, hero.root],
      enter() { setCut([0, 0, 1], 0.9); fan.visible = false; },
      frame({ t, u, at: word }) {
        draught.at(t + 4, 1);
        strips.forEach((s, i) => { s.rotation.x = -(0.35 + 0.18 * Math.sin(t * 9 + i)); });
        const hop = Math.max(0, Math.sin(clamp((t - word('bill') + 0.1) / 0.45) * Math.PI));
        stand(hero, 0.35, 0.3, -0.12, { smile: 1, brow: 0.7, blink: t < word('no', 1) ? smooth(0, 0.15, t) : blinks(t, 2.2), nod: -0.12 * (t < word('no', 1)), left: [0.36, mix(0.6, 1.05, hop), 0.14], right: [-0.36, mix(0.6, 1.05, hop), 0.14], squash: -0.05 * hop });
        hero.root.position.y = 0.12 + 0.12 * hop;
        return { from: [0.1, 1.05, mix(2.75, 2.35, u)], to: [0.33, 0.92, 0.2], fov: 34, size: 2.6, light: [0, 1, 0], blur: 0.03, tilt: { blur: 7, at: 0.5, band: 0.25 } };
      },
    },
    // 8. The old painting, then back.
    old: {
      show: [evening, mural, old.root, boy.root], look: 'toy-evening',
      frame({ t, u, at: word }) {
        stand(old, -0.85, 1.0, 2.6, { look: [0.4, 0.6], smile: 0.6, brow: 0.6, right: [-0.38, 0.98 + 0.02 * Math.sin(t * 5), 0.2], turn: -0.1, blink: blinks(t) });
        stand(boy, 0.8, 1.05, -2.4, { look: [-0.3, 0.8], smile: 0.8, brow: 1, open: 0.5 * smooth(0, 0.2, t - word('three')), nod: -0.2, blink: blinks(t, 1) });
        const k = smooth(0, 1, u);
        return { from: [mix(-0.4, 0.35, k), mix(1.5, 1.7, k), mix(5.4, 6.8, k)], to: [0, mix(1.7, 1.5, k), 0], fov: 37, size: 3.8, light: [0, 1.6, 0], blur: 0.04, tilt: { blur: 7, at: 0.5, band: 0.26 } };
      },
    },
  };
}
