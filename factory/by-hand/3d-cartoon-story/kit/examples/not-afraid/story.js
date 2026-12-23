// "Not afraid": seven seconds in the look "story". Flat light in three steps, dark lines, a painted room at night.
import { person } from '/engine/cast/person.js';
import { at, block, form, lamps, op, sd, useLook } from '/engine/cast/look.js';
import * as thing from '/engine/cast/things.js';

export const meta = { captions: 'story', lens: { bright: 1.12, rich: 1.0, open: 0.014, most: 0.003, shade: 0, glow: 0.25, glowFrom: 1.1, dark: 0.22, grain: 0.015 } };

export async function build({ THREE, scene, at: word, line, loud }) {
  useLook('story');
  scene.background = new THREE.Color(0x16205a);
  const { clamp, smooth } = await import('/engine/film/film.js');
  const over = (t, from, long) => { const k = clamp((t - from) / long); return 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; };
  const boy = person({ skin: 0xf2bd96, hair: 0x5a3324, hairStyle: 'spikes', top: 0x7fb0ff, wear: 'shirt', trousers: 0x7fb0ff, shoes: 0xf2bd96, sole: 0xe0a67e, face: 'dots', eyes: { eyeX: 17, eyeY: 0, size: 1.12 } });
  scene.add(boy.root);
  // A painted wall: big soft brush strokes, so that the background is a picture and not a plain colour.
  const wall = thing.card(7, 4.4, (c, w, h) => {
    c.fillStyle = '#2c3d8f'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) { const x = (i * 7919) % w, y = (i * 5431) % h; c.globalAlpha = 0.07; c.fillStyle = i % 3 ? '#4d63c4' : '#1b2868'; c.beginPath(); c.ellipse(x, y, 90 + (i % 7) * 22, 16 + (i % 5) * 5, -0.5 + ((i * 13) % 10) / 20, 0, 7); c.fill(); }
    c.globalAlpha = 0.35; for (let x = 60; x < w; x += 150) for (let y = 60 + ((x / 150) % 2) * 75; y < h; y += 150) { c.fillStyle = '#7f92e6'; c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 7 : 17, a = (k * Math.PI) / 5; c.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r); } c.fill(); }
  }, { power: 0.8, dots: 200 });
  scene.add(at(wall, 0, 2.15, -1.5), at(block(7, 0.06, 5, 0x7a5a8c, { r: 0.01 }), 0, -0.03, 0.9), at(block(7, 0.18, 0.06, 0xdfe5ff, { r: 0.015 }), 0, 0.09, -1.46));
  const sky = thing.card(1.05, 1.3, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0e1540'); g.addColorStop(1, '#3f58b8'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#fff2b8'; c.beginPath(); c.arc(w * 0.62, h * 0.32, w * 0.15, 0, 7); c.fill(); c.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) { c.beginPath(); c.arc((i * 97) % w, (i * 61) % (h * 0.8), 1.5 + (i % 3), 0, 7); c.fill(); } }, { power: 1.1 });
  scene.add(at(sky, -0.98, 1.75, -1.46), ...[[1.2, 0.08, -0.98, 2.43], [1.2, 0.08, -0.98, 1.07], [0.08, 1.4, -1.54, 1.75], [0.08, 1.4, -0.42, 1.75], [0.045, 1.35, -0.98, 1.75], [1.05, 0.045, -0.98, 1.75]].map(([w, h, x, y]) => at(block(w, h, 0.08, 0xffffff, { r: 0.015 }), x, y, -1.44)));
  const curtain = (x) => form(op.folds(sd.box(0, 0, 0, 0.19, 0.86, 0.05, 0.04), [1, 0, 0], 0.12, 0.045, 2), [-0.26, -0.9, -0.12, 0.26, 0.9, 0.12], 0xff7f8f, { detail: 40 });
  scene.add(at(curtain(), -1.66, 1.72, -1.34), at(curtain(), -0.3, 1.72, -1.34));
  const clock = thing.clock({ hour: 2, minute: 3, r: 0.27, colour: 0xffc94d }); scene.add(at(clock, 0.78, 2.12, -1.4));
  scene.add(at(thing.shelf({ wide: 0.9, seed: 4, wood: 0xb9794f }), 0.95, 1.32, -1.3), at(block(1.5, 0.5, 1.1, 0xffffff, { r: 0.12 }), 1.45, 0.3, -0.7), at(block(1.54, 0.34, 1.14, 0xffc94d, { r: 0.12 }), 1.5, 0.42, -0.62));
  const light = lamps({ key: 0xffe9d2, power: 2.7, from: [-2.6, 3.0, 3.0], sky: 0xc9d2ff, ground: 0x8a78b8, fill: 1.9, soft: 2, reach: 2.6 }); scene.add(light);
  const cut = line(2).start - 0.12, end = line(2).end + 0.5;
  return {
    seconds: end,
    sounds: [{ t: 0.05, sfx: 'click', gain: 0.4 }, { t: 1.05, sfx: 'click', gain: 0.4 }, { t: 2.05, sfx: 'click', gain: 0.4 }, { t: 3.05, sfx: 'click', gain: 0.4 }, { t: cut, sfx: 'whoosh', gain: 0.15 }, { t: word('again') - 0.05, sfx: 'pop', gain: 0.35 }],
    each() { boy.rest(); },
    shots: [
      { from: 0, camera: { at: [0.1, 1.35, 6.4], look: [0, 1.22, 0], fov: 30, to: { at: [0.05, 1.4, 5.3], look: [0, 1.32, 0] } }, focus: [0, 1.4, 0.3],
        pose(t) {
          const says = line(1); boy.alive(t); const s = over(t, says.start - 0.1, 0.25);
          boy.head.rotation.set(0, t < says.start - 0.1 ? 0.25 : 0, 0.05 * s);
          boy.arms.forEach((a, i) => { const g = i ? 1 : -1; a.shoulder.rotation.set(0.35 * s, 0, g * (0.16 + 0.5 * s)); a.elbow.rotation.set(-0.2 - 0.3 * s, 0, g * -1.7 * s); a.hand(s > 0.5 ? 'fist' : 'open'); });
          boy.feel(t, [[0, 'worried', { x: 0.6 }], [says.start - 0.1, 'proud', { side: 0.1 }], [says.end + 0.05, 'worried', { x: -0.5 }]], { loud: t > says.start && t < says.end ? loud(t) : 0, blinks: [0.7, says.end - 0.05] });
        } },
      { from: cut, camera: { at: [-0.35, 1.5, 4.4], look: [0.16, 1.5, 0], fov: 32, to: { at: [-0.3, 1.52, 4.0], look: [0.18, 1.54, 0] } }, focus: [0, 1.5, 0.3],
        pose(t, k, now) {
          const again = word('again') - 0.05, s = over(now, again, 0.2); boy.alive(now); boy.root.position.set(-0.12, 0, 0);
          boy.head.rotation.set(-0.12 * (1 - s), now < again ? 0.55 : 0.05, 0.06); boy.arms.forEach((a, i) => { a.shoulder.rotation.set(-0.6, 0, (i ? -1 : 1) * 0.25); a.elbow.rotation.set(-1.7, 0, 0); a.hand('fist'); });
          boy.feel(now, [[0, 'worried', { x: 0.7, y: 0.5 }], [again, 'smile', { sweat: 0.8, x: 0 }]], { blinks: [cut + 0.6, again + 0.5] });
        } },
    ],
  };
}
