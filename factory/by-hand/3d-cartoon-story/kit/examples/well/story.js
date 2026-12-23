// "One deep well": ten seconds in the look "desert". Nobody has a face; the body tells the story.
import { person } from '/engine/cast/person.js';
import { at, ball, block, form, group, hash, lamps, op, rod, sd, shade, useLook } from '/engine/cast/look.js';
import * as thing from '/engine/cast/things.js';

export const meta = { captions: 'desert', words: 4, letters: 20, lens: { bright: 1.05, rich: 1.0, open: 0.03, most: 0.008, shade: 0.9, glow: 0.35, glowFrom: 0.9, dark: 0.35, grain: 0.03 } };

export async function build({ THREE, scene, at: word, line }) {
  useLook('desert');
  const { clamp, smooth } = await import('/engine/film/film.js');
  scene.fog = new THREE.Fog(0xd9a06a, 9, 34);
  const man = person({ wear: 'robe', face: null, skin: 0x8a5a3c, top: 0xc98a34, belt: 0xf0c868, hair: 0xf3e6cc, hairStyle: 'scarf' });
  const other = person({ wear: 'robe', face: null, skin: 0x7a4c34, top: 0x5f8a72, belt: 0xf0c868, hair: 0xe9dcc4, hairStyle: 'scarf' });
  scene.add(man.root, other.root);
  // A sky from brown to gold, dunes, a small town of clay houses.
  const sky = thing.card(60, 30, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6b3f2a'); g.addColorStop(0.45, '#c27b45'); g.addColorStop(0.72, '#f2bd76'); g.addColorStop(1, '#f6d49a'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, { power: 1, dots: 12 });
  sky.material.fog = false; sky.material.toneMapped = true; scene.add(at(sky, 0, 9, -30));
  const sun = thing.bulb(1.5, 0xffe7b0, 1.8); sun.material.fog = false; scene.add(at(sun, -3.4, 6.6, -28));
  const ground = new THREE.PlaneGeometry(70, 60, 220, 190).rotateX(-Math.PI / 2), p = ground.attributes.position;
  const high = (x, z) => { const far = clamp((-z - 5) / 14); return 0.035 * Math.sin(x * 1.3 + z * 2.1) + 0.012 * Math.sin((x * 0.5 + z) * 15) + far * (1.1 * Math.sin(x * 0.23 + 1) + 0.8 * Math.sin(z * 0.31 + x * 0.12)) + far * 0.5; };
  for (let i = 0; i < p.count; i++) { const [x, z] = [p.getX(i), p.getZ(i) - 18]; p.setZ(i, z); p.setY(i, high(x, z)); }
  ground.computeVertexNormals();
  const sand = new THREE.Mesh(ground, new THREE.MeshStandardMaterial({ color: 0xe0ac6c, roughness: 1 })); sand.receiveShadow = true; scene.add(sand);
  for (let i = 0; i < 16; i++) { const x = (i - 7.5) * 1.5 + hash(i, 1), z = -15 - hash(i, 2) * 5, w = 1.4 + hash(i, 3), h = 1.3 + hash(i, 4) * 1.7, c = shade(0xd8a46c, 0.85 + 0.25 * hash(i, 5)), y = high(x, z) - 0.3; const g = group(at(block(w, h, 1.6, c, { r: 0.09, shine: 0 }), 0, h / 2, 0), ...[-0.25, 0.25].map((k) => at(block(0.2, 0.34, 0.06, 0x5a3626, { r: 0.05, shine: 0 }), k * w, h * 0.62, 0.8))); if (hash(i, 6) > 0.6) g.add(at(ball(w * 0.36, c, { shine: 0 }), 0, h, 0)); scene.add(at(g, x, y, z)); }
  const hole = (r) => group(at(form(op.blend(0.05, (x, y, z) => Math.hypot(Math.hypot(x, z) - r, (y - 0.01) * 1.3) - 0.11), [-r - 0.2, -0.03, -r - 0.2, r + 0.2, 0.2, r + 0.2], 0xd19a5a, { detail: 40, shine: 0 })), at(rod(r, 0.012, 0x2a1710, { shine: 0 }), 0, 0.045, 0), at(form(op.blend(0.1, sd.cone(0, 0, 0, 0.3, 0.05, 0.27, 0.05), sd.cone(0.2, 0, 0.1, 0.2, 0.04, 0.16, 0.05)), [-0.35, 0, -0.35, 0.45, 0.3, 0.35], 0xe6b57a, { detail: 40, shine: 0 }), r + 0.42, 0, 0.05));
  const tries = Array.from({ length: 10 }, (_, i) => { const g = hole(0.26); const row = Math.floor(i / 2); at(g, (i % 2 ? 0.62 : -0.85) + 0.2 * hash(i, 9), 0, -0.7 - row * 1.25, hash(i, 8) * 6); scene.add(g); return g; });
  // The deep well: a ring of stones, a frame, a rope and a bucket.
  const well = new THREE.Group(); scene.add(at(well, 0, 0, -0.55));
  for (let row = 0; row < 3; row++) for (let i = 0; i < 12; i++) { const a = ((i + (row % 2) / 2) / 12) * Math.PI * 2; const s = block(0.3, 0.17, 0.2, shade(0xc9a27a, 0.8 + 0.35 * hash(i, row)), { r: 0.06, shine: 0 }); well.add(at(s, Math.sin(a) * 0.58, 0.09 + row * 0.175, Math.cos(a) * 0.58, a)); }
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.5, 48).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x3f8fae, roughness: 0.08, clearcoat: 1, emissive: 0x1f6a8a, emissiveIntensity: 0.5 })); well.add(at(glow, 0, 0.42, 0));
  well.add(at(rod(0.045, 1.75, 0x7a5232, { shine: 0 }), -0.62, 0.87, 0), at(rod(0.045, 1.75, 0x7a5232, { shine: 0 }), 0.62, 0.87, 0)); const beam = rod(0.05, 1.45, 0x8a5f3a, { shine: 0 }); beam.rotation.z = Math.PI / 2; well.add(at(group(beam), 0, 1.7, 0));
  const rope = rod(0.013, 1, 0xe9d3a4, { shine: 0 }), bucket = group(form(op.carve(0.01, sd.cone(0, 0, 0, 0.13, 0.17, 0.26, 0.02), sd.cone(0, 0.05, 0, 0.1, 0.15, 0.4, 0.02)), [-0.2, -0.02, -0.2, 0.2, 0.28, 0.2], 0x9a6a40, { detail: 80, shine: 0 }), at(rod(0.14, 0.01, 0x6fc3df, { shine: 1, glow: 0.35 }), 0, 0.21, 0)); well.add(rope, bucket);
  const dust = thing.burst({ colour: 0xf0c890, count: 16, power: 0.8, size: 0.02, life: 6, seed: 3 }); dust.visible = false;
  const motes = group(...Array.from({ length: 46 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.007 + 0.01 * hash(i, 1), 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe3b0, transparent: true, opacity: 0.55 })); m.userData.p = [hash(i, 2) * 4 - 2, hash(i, 3) * 3, hash(i, 4) * 5 - 2]; return m; })); scene.add(motes);
  const light = lamps({ key: 0xffd9a0, power: 3.3, from: [-3.4, 2.4, -1.6], sky: 0xffdcb0, ground: 0xa8683c, fill: 1.55, rims: [[0xffc27a, 1.6, [2.4, 2.4, -3]]], reach: 5, look: [0, 0.6, -1], soft: 6 }); scene.add(light);
  const cut = { sand: line(1).start - 0.12, deep: line(2).start - 0.12 }, end = line(2).end + 0.65;
  return {
    seconds: end,
    sounds: [{ t: 0.1, sfx: 'whoosh', gain: 0.12 }, { t: cut.sand, sfx: 'whoosh', gain: 0.12 }, { t: cut.deep, sfx: 'whoosh', gain: 0.12 }, { t: word('metres'), sfx: 'chime', gain: 0.25 }],
    each(pose, now, shot) {
      man.rest(); other.rest(); const deep = shot.deep; well.visible = other.root.visible = !!deep; man.root.visible = !deep; tries.forEach((g) => { g.visible = !deep; });
      motes.children.forEach((m, i) => { const [x, y, z] = m.userData.p; m.position.set(((x + now * 0.22 + 2) % 4) - 2, y + Math.sin(now + i) * 0.06, z); });
    },
    shots: [
      { from: 0, camera: { at: [0.9, 2.5, 4.6], look: [0, 0.85, -1.4], fov: 32, to: { at: [0.5, 2.7, 5.0], look: [0, 0.8, -1.7] } }, focus: [0, 0.9, 0.2],
        pose(t) { man.root.position.set(0.15, 0, 0.45); man.root.rotation.y = Math.PI - 0.25; man.alive(t, 1.4); man.head.rotation.set(0.12, Math.sin(t * 0.9) * 0.3, 0); man.arms.forEach((a, i) => { a.shoulder.rotation.set(-0.35, 0, (i ? 1 : -1) * 0.5); a.elbow.rotation.set(-1.0, 0, (i ? -1 : 1) * 0.9); }); } },
      { from: cut.sand, camera: { at: [-0.95, 1.35, 4.9], look: [0.12, 1.12, 0.1], fov: 32, to: { at: [-0.8, 1.3, 4.4], look: [0.12, 1.12, 0.1] } }, focus: [0.05, 1.0, 0.45],
        pose(t) { man.root.position.set(0.12, 0, 0.1); man.root.rotation.y = 0.35; const down = smooth(clamp(t / 0.7)); man.alive(t); man.chest.rotation.x = 0.22 * down; man.head.rotation.set(0.42 * down, 0, 0.08 * down); man.arms.forEach((a, i) => { a.shoulder.rotation.set(-0.75 * down, 0, (i ? 1 : -1) * 0.14); a.elbow.rotation.set(-0.75, 0, 0); }); } },
      { from: cut.deep, deep: true, camera: { at: [-1.3, 1.95, 5.9], look: [0.3, 1.12, -0.3], fov: 32, to: { at: [-0.9, 1.8, 5.4], look: [0.3, 1.14, -0.3] } }, focus: [0.2, 1.0, -0.2],
        pose(t, k, now) {
          const up = smooth(clamp((t - 0.3) / (end - cut.deep - 1.1))), y = 0.3 + 0.62 * up; other.root.position.set(0.62, 0, 0.3); other.root.rotation.y = Math.PI + 0.75; other.alive(t);
          bucket.position.set(0, y, 0); rope.scale.y = 1.7 - y - 0.22; rope.position.set(0, (1.7 + y + 0.22) / 2, 0);
          const pull = (t * 1.5) % 1, h = 1.42 - 0.22 * pull; other.reach(0, [0.05, h, -0.5], { hand: 'fist' }); other.reach(1, [0.05, h - 0.2, -0.45], { hand: 'fist' }); other.chest.rotation.x = 0.1 + 0.05 * Math.sin(t * 9); other.head.rotation.x = 0.18;
        } },
    ],
  };
}
