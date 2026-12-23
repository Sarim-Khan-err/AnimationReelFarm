// "How long did it take?": 9 seconds, two people who talk, one set. The shortest way to see how a story is written.
import { character } from '/engine/clay/character.js';
import { combed, dropLetters, letters, loadFont, make, op, sd } from '/engine/clay/clay.js';
import * as set from '/engine/clay/sets.js';

export const meta = { captions: 'clay', lens: { bright: 1.15, rich: 0.96, open: 0.05, most: 0.011, dark: 0.28, shade: 0.85 } };

export async function build({ THREE, scene, line, loud }) {
  const { place } = set;
  const steps = (t, list) => list.findLast(([from]) => t >= from - 1e-6)?.[1] ?? list[0][1];
  const poseOf = (t) => Math.floor(t * 12 + 1e-6);

  // 1. The people. Change colours, nose, hair and hat: that is a new person.
  const potter = character({ seed: 11, skinColour: 0xb9774c, blush: 0x9a4a30, brow: 0xe6e0d4, beard: 0xe6e0d4, moustache: 0xe6e0d4, coat: 0x7d8f6a, shirt: 0xe9dcc3, nose: 1.15, hat: { kind: 'wrap', colour: 0xe3ae48 } });
  const buyer = character({ seed: 7, skinColour: 0xd99b70, brow: 0x2b1c16, moustache: 0x2b1c16, coat: 0x8a3f5e, shirt: 0xf3e3bd, long: 1.06, wide: 0.92, nose: 0.95, hat: { kind: 'wrap', colour: 0x3f7f8c, tall: 0.2 } });

  // 2. The place: a wall with an arch, shelves with pots, a table. Near things, the people, far things.
  const shop = new THREE.Group(); scene.add(shop);
  const arch = (x, y) => Math.min(Math.max(Math.abs(x - 0.95) - 0.62, Math.abs(y - 1) - 1), Math.hypot(x - 0.95, y - 2) - 0.62);
  shop.add(place(make((x, y, z) => Math.max(Math.abs(z) - 0.16, -arch(x, y)), [-2.6, 0, -0.17, 2.6, 4.2, 0.17], 0xd8a873, { detail: 30, lumps: 2.2, dents: 24, seed: 3 }), 0, -1.6, -1.5));
  shop.add(set.sky({ top: 0x6fb3cf, low: 0xf6dca6, at: [1, 1.5, -8], size: [16, 10] }), place(set.house({ seed: 6, colour: 0xd9b07c, trim: 0xf0dcb4, door: 0x3f7f8c, roof: 0xb5623f, pane: 0x6b5348 }), 1.9, -1.6, -5.2, -0.25));
  const plank = (y) => place(make(combed(sd.box(0, 0, 0, 0.62, 0.045, 0.17, 0.025), (x, py, z) => z + py, { every: 0.06, deep: 0.006 }), [-0.66, -0.08, -0.2, 0.66, 0.08, 0.2], 0x7d5133, { seed: 21 }), -0.78, y, -1.16);
  const pot = (r, h, colour, seed) => make(combed(op.carve(0.02, op.blend(0.05, sd.ellipsoid(0, h * 0.42, 0, r, h * 0.45, r), sd.cylinder(0, h * 0.86, 0, r * 0.62, h * 0.12, 0.02)), sd.cylinder(0, h, 0, r * 0.48, h * 0.2, 0.02)), (x, y) => y, { every: 0.045, deep: 0.007 }), [-r - 0.03, -0.03, -r - 0.03, r + 0.03, h + 0.04, r + 0.03], colour, { seed, detail: 80 });
  shop.add(plank(0.55), plank(1.25)); [[-1.2, 0.6, 0.13, 0.3, 0xb5623f], [-0.86, 0.6, 0.16, 0.36, 0x3f7f8c], [-0.48, 0.6, 0.12, 0.24, 0xe3ae48], [-1.1, 1.3, 0.16, 0.34, 0xe9dcc3], [-0.66, 1.3, 0.13, 0.4, 0xb5623f]].forEach(([x, y, r, h, c], i) => shop.add(place(pot(r, h, c, 30 + i), x, y, -1.14)));
  shop.add(set.lamps({ key: 0xffe4b8, power: 3, from: [-2.8, 2.8, 3], fill: 0xfff2dc, ground: 0xd39a68, fillPower: 1.45, rim: 0xbfe6ff, rimPower: 1.7 }));
  const bowl = make(combed(op.carve(0.02, op.intersect(sd.ellipsoid(0, 0.18, 0, 0.23, 0.2, 0.23), (x, y) => y - 0.2), sd.ellipsoid(0, 0.24, 0, 0.18, 0.17, 0.18)), (x, y) => y, { every: 0.04, deep: 0.008 }), [-0.26, -0.05, -0.26, 0.26, 0.23, 0.26], 0x4f9aa8, { seed: 50, detail: 84, shine: 0.7 });
  shop.add(bowl);

  // 3. The title: two short lines of letters.
  const font = await loadFont();
  const title = new THREE.Group(); const [a, b] = [letters(font, 'HOW LONG', 0xa9ddf2, { size: 0.21, wide: 1.2, seed: 4 }), letters(font, 'DID IT TAKE?', 0xa9ddf2, { size: 0.22, wide: 1.34, seed: 9 })];
  a.position.y = 0.235; title.add(a, b); shop.add(place(title, 0, 1.5, 0.3));

  // 4. The shots. Every time comes from a line of the voice.
  const [first, ask, ten, thirty] = [0, 1, 2, 3].map(line);
  const cut = { ask: ask.start - 0.12, ten: ten.start - 0.17 };
  const seconds = thirty.end + 0.85;
  return {
    seconds,
    sounds: [{ t: 0.15, sfx: 'pop', gain: 0.2 }, { t: cut.ask, sfx: 'whoosh', gain: 0.12 }, { t: ten.end + 0.25, sfx: 'click', gain: 0.4 }, { t: thirty.end + 0.05, sfx: 'chime', gain: 0.25 }],
    each(pose) { set.boil(pose); shop.children.forEach((c) => c.userData.flicker?.(pose)); for (const p of [potter, buyer]) { p.rest(); p.root.visible = false; } title.visible = false; },
    shots: [
      { from: 0, sets: [shop], camera: { at: [-0.25, 0.8, 6.5], look: [0, 0.63, 0], fov: 30, to: { at: [-0.12, 0.8, 6.1], look: [0, 0.64, 0] } }, focus: [0, 0.5, 0.35],
        pose(t) {
          shop.add(buyer.root); buyer.root.visible = title.visible = true; buyer.root.position.set(0, -0.12, 0); buyer.root.rotation.set(0, 0, 0);
          dropLetters(a, poseOf(t) - 1); dropLetters(b, poseOf(t) - 6);
          const up = steps(t, [[0, -0.5], [0.5, -0.3], [0.58, -0.12], [0.67, 0.0], [0.75, 0.03], [0.83, 0]]); bowl.position.set(0.0, -0.42 + up, 0.62); bowl.rotation.set(0.45, 0, 0.12);
          buyer.grab(0, [-0.24, -0.23 + up, 0.6]); buyer.grab(1, [0.24, -0.23 + up, 0.6]);
          buyer.head.rotation.set(0.12, 0, steps(t, [[0, 0], [0.9, 0.1], [1.5, -0.06]])); buyer.look(steps(t, [[0, 0], [1.2, 0.25]]), -0.75, -0.08); buyer.lids(buyer.blink(t, 0.72, [1.1])); buyer.brow(steps(t, [[0, 0], [0.75, 0.03]]), 0.05); buyer.mouth('shut'); buyer.squash(1 + Math.sin(t * 2.2) * 0.012);
        } },
      { from: cut.ask, sets: [shop], camera: { at: [0.5, 0.55, 4.6], look: [-0.02, 0.36, 0], fov: 30, to: { at: [0.42, 0.52, 4.2], look: [-0.02, 0.37, 0] } }, focus: [0, 0.5, 0.35],
        pose(t, k, now) {
          shop.add(buyer.root); buyer.root.visible = true; buyer.root.position.set(0, -0.1, 0); buyer.root.rotation.set(0, 0.22, 0); bowl.position.set(-0.36, -0.2, 0.6); bowl.rotation.set(0.35, 0, -0.1); buyer.grab(0, [-0.36, -0.12, 0.42]);
          buyer.head.rotation.set(0, steps(t, [[0, -0.1], [0.5, 0.05]]), steps(t, [[0, 0.05], [0.8, -0.08]])); buyer.look(steps(t, [[0, -0.5], [0.5, 0.1]]), steps(t, [[0, -0.4], [0.5, 0]])); buyer.lids(buyer.blink(t, 0.62, [0.42])); buyer.brow(0.03, 0, 0.03); buyer.talk(now < ask.end ? loud(now) : 0, poseOf(now));
        } },
      { from: cut.ten, sets: [shop], camera: { at: [-0.35, 0.5, 4.9], look: [0, 0.38, 0], fov: 30, to: { at: [-0.12, 0.46, 3.7], look: [0, 0.38, 0] } }, focus: [0, 0.5, 0.35],
        pose(t, k, now) {
          shop.add(potter.root); potter.root.visible = true; potter.root.position.set(0, -0.1, 0); potter.root.rotation.set(0, -0.08, 0); bowl.position.set(0, -9, 0);
          const s = now - ten.end, says = (now > ten.start - 0.05 && now < ten.end) || (now > thirty.start - 0.05 && now < thirty.end); potter.squash(1 + Math.sin(t * 2) * 0.01);
          potter.head.rotation.set(steps(s, [[-9, 0.02], [0.35, 0.05]]), 0, steps(s, [[-9, 0], [0.35, 0.07]])); potter.look(steps(s, [[-9, 0.05], [0.1, 0.5], [0.45, 0]]), 0, 0.09); potter.lids(potter.blink(t, steps(s, [[-9, 0.55], [0.45, 0.68]]), [0.2, 1.35, seconds - cut.ten - 0.55])); potter.brow(steps(s, [[-9, 0], [0.45, 0.035]]), 0.06); potter.talk(says ? loud(now) : 0, poseOf(now));
        } },
    ],
  };
}
