// "The human alarm clock": 23 seconds, two people, three small sets, eight shots.
import { character } from '/engine/clay/character.js';
import { dropLetters, hash, letters, loadFont, make, sd } from '/engine/clay/clay.js';
import * as set from '/engine/clay/sets.js';

export const meta = {
  seconds: 23.1,
  poses: 12,
  captions: 'clay',
  lens: { bright: 1.2, rich: 0.95, open: 0.05, most: 0.011, dark: 0.26, shade: 0.8 },
};

export async function build({ THREE, scene, at, loud }) {
  const { place } = set;
  const font = await loadFont();
  const poseOf = (t) => Math.floor(t * 12 + 1e-6);
  // A value that jumps from step to step: [[seconds, value], ...]
  const steps = (t, list) => list.findLast(([from]) => t >= from - 1e-6)?.[1] ?? list[0][1];
  // A value that goes from a to b between two moments, slow at both ends.
  const go = (t, from, to, a, b) => { const k = Math.min(1, Math.max(0, (t - from) / (to - from))); return a + (b - a) * k * k * (3 - 2 * k); };

  // ---- the people
  const knocker = character({ seed: 2, skinColour: 0xe0a37c, brow: 0x5b4030, moustache: 0x6b4a34, coat: 0x4f6470, scarf: 0xc9503c, nose: 1.1, hat: { kind: 'cap', colour: 0x8a6f4e } });
  const sleeper = character({ seed: 5, skinColour: 0xe9b594, blush: 0xd06a5c, brow: 0xb9824a, browThick: 1.15, long: 0.94, wide: 1.08, jaw: 1.1, nose: 0.86, coat: 0xe7dcc6, shirt: 0xf3ebd9, buttons: 0x9c5a4a, hat: { kind: 'night', colour: 0x5f7fb0, trim: 0xf2e6cf, side: 1 } });
  const tube = set.tube({ long: 1.25 });
  const pea = set.ballOf(0.045, 0x8fae4a, 4);
  const coin = set.coin();

  // ---- the room with the bed, once by night and once by day
  const room = (day, person) => {
    const g = new THREE.Group();
    g.add(place(set.wallpaper({ colours: day ? [0xe0b26a, 0xe8c384] : [0x4f6f8a, 0x5d7d97], floor: -2 }), 0, -2, -1.15), set.bed(day ? { seed: 5, patches: [0x5f8f86, 0xe3b04b, 0xc65b46, 0xe8dcc2, 0x7a6ea3] } : { seed: 25, wood: 0x7a5136 }));
    const pane = set.windowFrame({ width: 0.95, height: 1.25, bar: 0.08, light: day ? { colour: 0xffe9b8, power: 1.7 } : { colour: 0x2a3d70, power: 1.3 } });
    g.add(place(pane, -1.42, 1.0, -1.05));
    if (!day) { const c = set.candle(); g.add(place(set.bricks({ width: 0.7, height: 1.2, colour: 0x7a5136, mortar: 0x6d472f, brick: [0.7, 0.2], deep: 0.3 }), 1.72, -1.72, -0.3), place(c, 1.7, -0.5, -0.3)); }
    g.add(day
      ? set.lamps({ key: 0xffe3b0, power: 3.1, from: [-3.2, 2.6, 2.8], fill: 0xfff4e2, ground: 0xd9a878, fillPower: 1.35, rim: 0xfff0cf })
      : set.lamps({ key: 0xffd2a0, power: 2.1, from: [2.6, 2.4, 3.0], fill: 0xa9baea, ground: 0x7d6670, fillPower: 1.5, rim: 0x9db8ff, rimPower: 1.8, rimFrom: [-2.4, 2.2, -0.6], extra: [{ at: [1.6, 0.25, 0.1], colour: 0xffa24a, power: 3.2, far: 4 }] }));
    scene.add(g);
    g.userData.sit = () => { g.add(person.root); person.root.position.set(0, -0.12, 0); person.root.rotation.set(-0.12, 0, 0); };
    return g;
  };
  const night = room(false, sleeper);
  const day = room(true, knocker);

  // ---- the street
  const street = new THREE.Group();
  const left = [set.house({ seed: 3, colour: 0x9d4d3a, lights: [1] }), set.house({ seed: 8, colour: 0x7c5a4b, lights: [2], door: 0x7a3a35 })];
  const right = [set.house({ seed: 13, colour: 0x8a4a3e, lights: [], door: 0x34506a }), set.house({ seed: 17, colour: 0xa05a40, lights: [0] })];
  left.forEach((h, i) => street.add(place(h, -2.75, -2, -1.6 - i * 2.9, 1.15)));
  right.forEach((h, i) => street.add(place(h, 2.75, -2, -1.6 - i * 2.9, -1.15)));
  street.add(place(set.house({ seed: 21, width: 3.4, colour: 0x6f5148, lights: [0, 2] }), 0.2, -2, -8));
  street.add(place(set.cobbles(), 0, -2, 0), place(set.lampPost({ tall: 3.3 }), 1.45, -2, -1.5));
  street.add(set.sky({ top: 0x18244a, low: 0x5c73ad, glow: { colour: 0xb8c4e8, at: [-1.2, 1.6], size: 2.6 } }), set.moon({ at: [-0.95, 3.55, -8.6], size: 0.5 }));
  const streetLight = set.lamps({ key: 0xffc98a, power: 2.5, from: [2.6, 3.1, 2.6], fill: 0xa3b4ea, ground: 0x6d5a68, fillPower: 1.9, rim: 0x9fbcff, rimPower: 2.6, rimFrom: [-2.2, 2.4, -2.4], extra: [{ at: [1.45, 1.55, -1.2], colour: 0xffb052, power: 9, far: 7 }] });
  street.add(streetLight);
  scene.add(street);

  // ---- the window from outside
  const front = new THREE.Group();
  front.add(place(set.bricks({ width: 5, height: 6, colour: 0x9d4d3a, seed: 3, holes: [[0, 1.85, 1.62, 2.1]] }), 0, -2.3, 0));
  const pane = set.windowFrame({ width: 1.7, height: 2.15, bar: 0.1, panes: [1, 1], colour: 0xe9dfc8 });
  front.add(place(set.curtain({ width: 0.62, tall: 2.3 }), -0.68, 1.75, -1.0), place(set.curtain({ width: 0.62, tall: 2.3, seed: 34 }), 0.68, 1.75, -1.0));
  front.add(place(pane, 0, -0.45, 0.05));
  front.add(place(set.wallpaper({ width: 4, height: 4, colours: [0xd79a5a, 0xe0a868] }), 0, -2, -1.5));
  const pot = make(sd.cone(0, 0, 0, 0.17, 0.13, 0.26, 0.03), [-0.2, -0.02, -0.2, 0.2, 0.3, 0.2], 0xb5623f, { seed: 40, detail: 80 });
  pot.rotation.x = Math.PI; const potted = new THREE.Group(); pot.position.y = 0.26; potted.add(pot);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, leaf = make(sd.ellipsoid(0, 0.13, 0, 0.045, 0.15, 0.02), [-0.06, -0.03, -0.04, 0.06, 0.3, 0.04], i % 3 ? 0x6f9150 : 0xd9604f, { seed: 50 + i, detail: 90 }); leaf.position.y = 0.24; leaf.rotation.set(Math.cos(a) * 0.6, a, Math.sin(a) * 0.6); potted.add(leaf); }
  front.add(place(potted, 0.62, -0.42, 0.24));
  front.add(set.lamps({ key: 0xd8dcff, power: 1.7, from: [-1.5, 0.5, 4], fill: 0xa3b0e6, ground: 0x7a5f60, fillPower: 1.35, rim: 0xffb867, rimPower: 2.4, rimFrom: [1.4, 1.6, -2.4], extra: [{ at: [0.95, 1.6, -1.1], colour: 0xffb262, power: 3, far: 4 }] }));
  scene.add(front);

  // ---- the title and the letters of the last shot
  const title = new THREE.Group();
  const [top, low] = [letters(font, 'THE HUMAN', 0xffd45e, { size: 0.24, wide: 1.36, seed: 3 }), letters(font, 'ALARM CLOCK', 0xffd45e, { size: 0.26, wide: 1.42, seed: 8 })];
  top.position.y = 0.25; title.add(top, low);
  place(title, 0, 1.36, 0.32); title.rotation.x = 0.04;
  night.add(title);
  const snores = [0.13, 0.18, 0.24].map((size, i) => { const z = letters(font, 'Z', 0x9fd3ea, { size, seed: 60 + i }); day.add(z); return z; });

  const T = { tick: [1, 2, 3].map((n) => at('tick', n)), pence: at('pence'), four: at('four'), got: at('got') };
  const hold = (person, much = 0.012) => (t) => { person.squash(1 + Math.sin(t * 2.2) * much); };
  const breathe = { sleeper: hold(sleeper, 0.018), knocker: hold(knocker) };
  const show = (object, parent) => { parent.add(object); return object; };

  return {
    seconds: meta.seconds,
    // On every pose: the surface moves a little, the lamps flicker.
    each(pose) {
      set.boil(pose);
      for (const g of [night, day, street, front]) g.children.forEach((c) => c.userData.flicker?.(pose));
      for (const thing of [tube, pea, coin]) thing.visible = false;
      knocker.rest(); sleeper.rest();
    },
    sounds: [
      ...Array.from({ length: 20 }, (_, i) => ({ t: 0.2 + i / 12, sfx: 'pop', gain: i % 2 ? 0 : 0.1 })).filter((s) => s.gain),
      { t: 3.75, sfx: 'whoosh', gain: 0.18 }, { t: 5.75, sfx: 'whoosh', gain: 0.14 }, { t: 8.05, sfx: 'pop', gain: 0.4 },
      ...T.tick.map((t) => ({ t, sfx: 'click', gain: 0.9 })), { t: T.tick[2] + 0.3, sfx: 'pop', gain: 0.4 },
      { t: T.pence + 0.05, sfx: 'chime', gain: 0.32 }, { t: 14.5, sfx: 'whoosh', gain: 0.14 }, { t: 16.9, sfx: 'whoosh', gain: 0.14 }, { t: T.got + 0.15, sfx: 'pop', gain: 0.3 },
    ],
    shots: [
      { // The sleeper. The title falls in, letter by letter.
        from: 0, sets: [night],
        camera: { at: [0.3, 0.68, 6.0], look: [0, 0.54, 0], fov: 30, to: { at: [0.16, 0.68, 5.65], look: [0, 0.55, 0] } }, focus: [0, 0.5, 0.35],
        pose(t) {
          night.userData.sit(); breathe.sleeper(t);
          const pose = poseOf(t);
          dropLetters(top, pose - 2); dropLetters(low, pose - 9);
          const out = Math.sin(t * 2.2) > 0.1;
          sleeper.head.rotation.set(0.1 + Math.sin(t * 2.2) * 0.03, -0.1, 0.13);
          sleeper.lids(0.02, 0.4); sleeper.brow(out ? 0.012 : 0, 0.1); sleeper.look(0, 0); sleeper.mouth(out ? 'round' : 'small');
        },
      },
      { // He walks into the picture: a step is six poses, up and down, and he leans from side to side.
        from: 3.75, sets: [street],
        camera: { at: [-0.25, 0.22, 5.5], look: [0.05, 0.36, 0], fov: 30, to: { at: [-0.12, 0.22, 5.2], look: [0.03, 0.36, 0] } }, focus: [0, 0.5, 0.35],
        pose(t) {
          street.add(knocker.root);
          const stop = 1.05, walk = Math.min(t, stop), p = Math.floor(walk * 12) % 6;
          const up = t < stop ? [0, 0.05, 0.08, 0.06, 0.02, -0.02][p] : 0, side = t < stop ? (Math.floor(walk * 2) % 2 ? 1 : -1) : 0;
          knocker.root.position.set(go(t, 0, stop, -1.35, 0), up - 0.02, go(t, 0, stop, -1.1, 0));
          knocker.root.rotation.set(0, go(t, stop - 0.2, stop + 0.25, 0.75, 0), side * 0.045);
          breathe.knocker(t);
          knocker.arms.forEach((a, i) => { a.shoulder.rotation.set(t < stop ? (i ? 1 : -1) * side * 0.45 : 0.05, 0, (i ? 1 : -1) * 0.1); a.elbow.rotation.set(-0.35, 0, 0); a.fist(true); });
          knocker.head.rotation.set(0, steps(t, [[0, 0], [1.25, -0.28], [1.65, 0.26]]), side * -0.05);
          knocker.look(steps(t, [[0, 0.3], [1.17, -0.8], [1.55, 0.8]]), 0.05);
          knocker.lids(knocker.blink(t, 0.62, [0.5, 1.5])); knocker.brow(steps(t, [[0, 0], [1.2, 0.03]]), 0.05); knocker.mouth('shut');
        },
      },
      { // The pea shooter comes up. He aims at us, puffs his cheeks and blows.
        from: 5.75, sets: [street],
        camera: { at: [0.42, 0.1, 5.0], look: [0.02, 0.33, 0], fov: 30, to: { at: [0.3, 0.12, 4.6], look: [0.02, 0.34, 0] } }, focus: [0, 0.5, 0.35],
        pose(t) {
          street.add(knocker.root, tube, pea);
          breathe.knocker(t);
          knocker.root.position.set(0, -0.02, 0); knocker.root.rotation.set(0, -0.12, 0);
          const up = go(t, 1.2, 1.7, 0, 1), blow = t >= 2.35, puff = t >= 1.85 && !blow;
          tube.visible = t > 1.2;
          tube.position.set(-0.05, 0.155 - (1 - up) * 0.9, 0.375 + (1 - up) * 0.2); tube.rotation.set(-0.16 + (1 - up) * 0.9, -0.5, 0);
          knocker.arms[0].fist(true); knocker.arms[1].fist(true);
          if (tube.visible) { const h = tube.localToWorld(new THREE.Vector3(0, -0.02, 0.34)); knocker.root.updateMatrixWorld(true); knocker.grab(0, knocker.root.worldToLocal(h).toArray()); }
          knocker.arms[1].shoulder.rotation.set(-0.1, 0, 0.1); knocker.arms[1].elbow.rotation.set(-0.3, 0, 0);
          knocker.head.rotation.set(steps(t, [[0, 0.02], [1.2, 0.06], [2.35, -0.05], [2.45, 0]]), -0.12, steps(t, [[0, 0.04], [1.2, 0]]));
          knocker.look(steps(t, [[0, -0.5], [0.7, 0.5], [1.2, -0.1], [1.75, 0.15]]), steps(t, [[0, 0], [1.2, -0.5], [1.75, 0.1]]), 0.06);
          knocker.lids(knocker.blink(t, steps(t, [[0, 0.6], [1.75, 0.4], [2.35, 0.95], [2.6, 0.75]]), [0.45])); knocker.brow(steps(t, [[0, 0], [1.75, -0.02], [2.35, 0.05], [2.55, 0.02]]), steps(t, [[0, 0.05], [1.75, -0.2], [2.35, 0.1]]));
          knocker.mouth(puff ? 'shut' : up > 0.6 ? 'round' : 'shut'); knocker.squash(puff ? 1.03 : blow && t < 2.45 ? 0.95 : 1);
          const fly = t - 2.35;
          pea.visible = blow && fly < 0.35;
          pea.position.set(-0.5 - fly * 1.1, 0.35 + fly * 0.5, 1.7 + fly * 7);
        },
      },
      { // The window from outside. Two peas do nothing. The third one works.
        from: 8.75, sets: [front],
        camera: { at: [0.55, 0.3, 5.7], look: [0, 0.42, 0], fov: 30, to: { at: [0.35, 0.35, 5.2], look: [0, 0.42, 0] } }, focus: [0, 0.6, -0.2],
        pose(t, k, now) {
          front.add(sleeper.root, pea);
          const wake = T.tick[2] + 0.18, awake = now >= wake, hit = T.tick.find((s) => now >= s - 0.26 && now < s + 0.5);
          sleeper.root.position.set(0, awake ? 0.05 : 0, -0.62); sleeper.root.rotation.set(0, 0, awake ? 0 : 0.12);
          const since = now - wake;
          sleeper.squash(awake ? steps(since, [[0, 1.12], [0.09, 0.93], [0.17, 1.03], [0.25, 1]]) : 1 + Math.sin(t * 2.2) * 0.015);
          if (awake) { sleeper.grab(0, [-0.33, -0.02, 0.4]); sleeper.grab(1, [0.33, -0.02, 0.4]); }
          sleeper.head.rotation.set(awake ? 0 : 0.16, awake ? steps(since, [[0, 0], [0.5, -0.12]]) : -0.15, awake ? 0 : 0.2);
          sleeper.lids(awake ? sleeper.blink(since, 1.12, [0.45]) : steps(now, [[0, 0.02], [T.tick[1] + 0.05, 0.22], [T.tick[1] + 0.4, 0.02]]), awake ? 1 : 0.4);
          sleeper.look(steps(since, [[-9, 0], [0, 0], [0.55, -0.45]]), steps(since, [[-9, 0], [0, 0.1], [0.55, -0.55]]), awake && since < 0.5 ? -0.2 : 0.05);
          sleeper.brow(awake ? 0.05 : 0, awake ? 0.22 : 0.08); sleeper.mouth(awake ? steps(since, [[0, 'round'], [0.6, 'small']]) : 'small');
          if (hit !== undefined) {
            const s = now - hit, [x, y] = [[-0.3, 0.95], [0.34, 0.6], [0.05, 0.98]][T.tick.indexOf(hit)];
            pea.visible = true;
            if (s < 0) pea.position.set(x - s * -2.2, y + s * 2.6, 0.14 - s * 7);
            else pea.position.set(x - s * 0.5, y - s * s * 6 + s * 0.6, 0.16 + s * 1.7);
          }
        },
      },
      { // He looks up. The pay arrives on his cap.
        from: 11.75, sets: [street],
        camera: { at: [-0.35, 0.9, 5.0], look: [0, 0.42, 0], fov: 30, to: { at: [-0.25, 0.85, 4.7], look: [0, 0.42, 0] } }, focus: [0, 0.6, 0.3],
        pose(t, k, now) {
          street.add(knocker.root, coin);
          const land = T.pence + 0.05 - 11.75, s = t - land, down = s >= 0;
          knocker.root.position.set(0, -0.02, 0); knocker.root.rotation.set(0, 0.1, 0);
          knocker.squash(down ? steps(s, [[0, 0.93], [0.09, 1.04], [0.17, 1]]) : 1 + Math.sin(t * 2.2) * 0.012);
          knocker.arms.forEach((a, i) => { a.fist(false); a.shoulder.rotation.set(-0.35, 0, (i ? 1 : -1) * 0.12); a.elbow.rotation.set(-1.15, 0, (i ? -1 : 1) * 0.15); });
          knocker.head.rotation.set(down ? steps(s, [[0, 0.16], [0.17, 0.02]]) : -0.13, 0.05, down ? steps(s, [[0, 0], [0.5, 0.1]]) : 0);
          knocker.look(down ? steps(s, [[0, 0], [0.5, 0.15]]) : 0.1, down ? steps(s, [[0, 0], [0.33, 0.85]]) : 0.75, down && s < 0.33 ? -0.25 : 0.05);
          knocker.lids(down ? steps(s, [[0, 0.04], [0.17, 1.05], [0.5, 0.8]]) : knocker.blink(t, 0.85, [0.5]), 0.7);
          knocker.brow(down ? steps(s, [[0, -0.02], [0.17, 0.04]]) : 0.03, 0.12); knocker.mouth(down ? steps(s, [[0, 'wide'], [0.33, 'grin']]) : 'shut');
          coin.visible = s > -0.5;
          const y = s < 0 ? 1.28 + s * s * 9 : 1.245 + steps(s, [[0, 0], [0.09, 0.09], [0.17, 0.05], [0.25, 0]]);
          coin.position.set(0.02, y, 0.0); coin.rotation.set(s < 0 ? s * 9 : steps(s, [[0, 0.3], [0.09, -0.3], [0.17, 0.12]]), 0.4, 0);
        },
      },
      { // Very close. He asks us.
        from: 14.5, sets: [street],
        camera: { at: [0.1, 0.34, 3.6], look: [0, 0.39, 0], fov: 28, to: { at: [0.05, 0.38, 3.1], look: [0, 0.4, 0] } }, focus: [0, 0.5, 0.42], lens: { open: 0.07, most: 0.015 },
        pose(t, k, now) {
          street.add(knocker.root);
          knocker.root.position.set(0, -0.02, 0); knocker.root.rotation.set(0, 0, 0); breathe.knocker(t);
          knocker.arms.forEach((a) => { a.shoulder.rotation.set(0, 0, 0); a.elbow.rotation.set(-0.3, 0, 0); });
          knocker.head.rotation.set(0.02, steps(t, [[0, 0.14], [0.45, 0]]), steps(t, [[0, 0], [1.0, 0.1], [1.95, 0.13]]));
          knocker.look(steps(t, [[0, 0.7], [0.45, 0]]), 0, 0.08); knocker.lids(knocker.blink(t, steps(t, [[0, 0.6], [0.9, 0.72]]), [0.36, 2.05]));
          knocker.brow(steps(t, [[0, 0], [0.9, 0.03]]), 0.08, steps(t, [[0, 0], [0.9, 0.035]])); knocker.talk(loud(now), poseOf(now));
        },
      },
      { // The answer: day outside, and he sleeps, with his cap on.
        from: 16.85, sets: [day],
        camera: { at: [0.3, 0.8, 5.4], look: [0, 0.56, 0], fov: 30, to: { at: [0.15, 0.78, 4.9], look: [0, 0.55, 0] } }, focus: [0, 0.5, 0.35],
        pose(t) {
          day.userData.sit(); breathe.knocker(t);
          const out = Math.sin(t * 2.6) > 0;
          knocker.head.rotation.set(0.1 + Math.sin(t * 2.6) * 0.035, 0.1, -0.14); knocker.lids(0.02, 0.4); knocker.look(0, 0); knocker.brow(out ? 0.014 : 0, 0.1); knocker.mouth(out ? 'round' : 'small');
          snores.forEach((z, i) => { const s = (t * 0.55 + 0.75 - i * 0.02 - i * 0.3), on = s > 0; z.visible = on; const p = Math.floor(t * 4 + i); z.position.set(0.12 + i * 0.13 + (hash(p, i) - 0.5) * 0.02, 1.22 + i * 0.17 + Math.sin(t * 2 + i) * 0.03, 0.2); z.rotation.z = -0.15 + (p % 2 ? 0.05 : -0.05); });
        },
      },
      { // One eye opens. Four o'clock.
        from: T.got - 0.05, sets: [day],
        camera: { at: [-0.12, 0.52, 4.3], look: [0, 0.34, 0], fov: 30, to: { at: [-0.05, 0.52, 3.9], look: [0, 0.35, 0] } }, focus: [0, 0.5, 0.35],
        pose(t) {
          day.userData.sit(); snores.forEach((z) => { z.visible = false; });
          const s = t - 0.2;
          knocker.squash(steps(s, [[-1, 1], [0, 1.05], [0.09, 0.98], [0.17, 1]]) + Math.sin(t * 2) * 0.008);
          knocker.head.rotation.set(0.05, steps(s, [[-1, 0.1], [0, 0]]), steps(s, [[-1, -0.14], [0, -0.05], [1.9, 0.08]]));
          const open = steps(s, [[-1, 0.02], [0, 0.5], [0.9, 0.34], [1.9, 0.2], [2.35, 0.02]]);
          knocker.lids(knocker.blink(s, open, [0.55, 1.3]), 0.55); knocker.look(steps(s, [[-1, 0], [0, 0], [0.7, -0.75], [1.35, 0]]), steps(s, [[-1, 0], [0.7, 0.35], [1.35, 0]]), 0.1);
          knocker.brow(steps(s, [[-1, 0], [0, 0.04], [0.5, 0.01]]), 0.12, 0.02); knocker.mouth(steps(s, [[-1, 'round'], [0, 'shut'], [1.0, 'wide'], [1.6, 'shut']]));
        },
      },
    ],
  };
}
