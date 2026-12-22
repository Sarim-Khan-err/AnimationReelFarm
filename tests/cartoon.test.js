// The Cartoon look. Its character: nine poses, five faces, feet on the ground, and never outside the safe area.
// Its places: one for each setting.
import assert from 'node:assert/strict';
import test from 'node:test';
import { drawCharacter } from '../src/modules/draw/cartoon-character.js';
import { blinkAt } from '../src/modules/draw/cartoon-face.js';
import { drawPlace } from '../src/modules/draw/cartoon-places.js';
import { poseAt, stageAt } from '../src/modules/draw/cartoon-poses.js';

const POSES = ['stand', 'think', 'point', 'present', 'celebrate', 'shrug', 'tired', 'push', 'walk'];
const FACES = ['neutral', 'happy', 'sad', 'surprised', 'angry'];
const GROUND = 1430;

// A canvas that remembers what was asked, and where every outlined shape is on the picture.
function paper() {
  const log = [];
  const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
  let m = [1, 0, 0, 1, 0, 0];
  let points = [];
  const saved = [];
  const add = (x, y) => points.push([m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]);
  const mul = ([a, b, c, d, e, f]) => {
    const [A, B, C, D, E, F] = m;
    m = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F];
  };
  const pairs = (list) => {
    for (let i = 0; i < list.length; i += 2) add(list[i], list[i + 1]);
  };
  const does = {
    save: () => saved.push(m),
    restore: () => (m = saved.pop()),
    translate: (x, y) => mul([1, 0, 0, 1, x, y]),
    scale: (x, y) => mul([x, 0, 0, y, 0, 0]),
    rotate: (a) => mul([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]),
    beginPath: () => (points = []),
    moveTo: (...p) => pairs(p),
    lineTo: (...p) => pairs(p),
    quadraticCurveTo: (...p) => pairs(p.slice(2)),
    bezierCurveTo: (...p) => pairs(p.slice(4)),
    rect: (x, y, w, h) => pairs([x, y, x + w, y + h]),
    roundRect: (x, y, w, h) => pairs([x, y, x + w, y + h]),
    ellipse: (x, y, a, b) => pairs([x - a, y, x + a, y, x, y - b, x, y + b]),
    createLinearGradient: () => {
      const stops = [];
      return Object.defineProperty({ stops }, 'addColorStop', { value: (...stop) => stops.push(stop) });
    },
    arc: (x, y, r) => pairs([x - r, y, x + r, y, x, y - r, x, y + r]),
    stroke() {
      const half = this.lineWidth / 2;
      for (const [x, y] of points) {
        box.left = Math.min(box.left, x - half);
        box.right = Math.max(box.right, x + half);
        box.top = Math.min(box.top, y - half);
        box.bottom = Math.max(box.bottom, y + half);
      }
    },
  };
  const ctx = new Proxy(
    {},
    {
      get: (own, name) =>
        name in own ? own[name] : (...args) => (log.push([name, ...args]), does[name]?.apply(own, args)),
      set: (own, name, value) => (log.push([name, value]), (own[name] = value), true),
    },
  );
  return { ctx, log, box };
}
function picture({ pose = 'stand', emotion = 'neutral', t = 0.4, talk = 0, stage } = {}) {
  const p = paper();
  const where = stage ?? { x: 540, dir: 1, pose: poseAt(pose, t) };
  drawCharacter(p.ctx, { ...where, ground: GROUND, emotion, t, talk });
  return p;
}
const seconds = Array.from({ length: 60 }, (_, i) => i / 12);

test('every pose and every face is a different picture', () => {
  const seen = new Set(POSES.flatMap((pose) => FACES.map((e) => JSON.stringify(picture({ pose, emotion: e }).log))));
  assert.equal(seen.size, POSES.length * FACES.length);
});

test('the same moment is always the same picture', () => {
  for (const pose of POSES)
    for (const emotion of FACES) {
      const now = { pose, emotion, t: 3.21, talk: 0.4 };
      assert.deepEqual(picture(now).log, picture(now).log);
    }
});

test('the mouth moves in every face while she speaks', () => {
  for (const emotion of FACES)
    assert.notDeepEqual(picture({ emotion, talk: 0.8 }).log, picture({ emotion, talk: 0 }).log, emotion);
});

test('she stands on the ground, and only leaves it to jump', () => {
  for (const pose of POSES) {
    const lowest = seconds.map((t) => picture({ pose, t }).box.bottom - GROUND);
    assert.ok(Math.max(...lowest) < 8, `${pose} sinks ${Math.max(...lowest)}`);
    if (pose !== 'celebrate') assert.ok(Math.min(...lowest) > -10, `${pose} floats ${Math.min(...lowest)}`);
  }
});

test('all of her stays in the safe area, wherever she stands and however close the camera is', () => {
  for (const pose of POSES)
    for (const at of [270, 540, 810])
      for (const t of seconds) {
        const stage = stageAt(pose, { t, local: 2, was: pose, from: at, to: at });
        const { left, right, top } = picture({ t, stage }).box;
        for (const [zoom, pan] of [
          [1.08, 0],
          [1.06, 26],
          [1.06, -26],
          [1.1, 20],
        ]) {
          const seen = (x) => 540 + pan + (x - 540) * zoom;
          assert.ok(seen(left) >= 60 && seen(right) <= 960, `${pose} at ${at}: ${seen(left)} to ${seen(right)}`);
        }
        assert.ok(top > 700, `${pose} reaches up to ${top}, into the captions`);
      }
});

test('she walks to a new place, looks where she goes, and then turns to the middle', () => {
  const at = (local) => stageAt('point', { t: 5 + local, local, was: 'stand', from: 270, to: 810 });
  const still = stageAt('stand', { t: 5, local: 9, was: 'stand', from: 270, to: 270 });
  assert.equal(at(0).x, still.x);
  assert.equal(at(0.3).dir, 1);
  const steps = [0, 0.2, 0.4, 0.6, 0.8].map((local) => at(local).x);
  assert.deepEqual(
    steps,
    steps.toSorted((a, b) => a - b),
  );
  assert.equal(at(0.8).x, at(2).x);
  assert.equal(at(2).dir, -1);
  assert.deepEqual(at(2).pose, poseAt('point', 7));
});

test('no arm disappears on the way from one pose to another', () => {
  for (const was of POSES)
    for (const pose of POSES)
      for (const to of [270, 810])
        for (const local of [0, 0.1, 0.3, 0.65, 0.75, 0.9]) {
          const stage = stageAt(pose, { t: 1 + local, local, was, from: 270, to });
          const cuffs = picture({ stage }).log.filter(
            ([name, x, , w]) => name === 'roundRect' && x === -42 && w === 25,
          );
          assert.equal(cuffs.length, 2, `${was} to ${pose} after ${local}`);
        }
});

const placed = (name, t) => {
  const { ctx, log } = paper();
  drawPlace(ctx, name, t);
  return log;
};
test('four settings are four different places, and the same moment is always the same place', () => {
  const places = ['outside', 'room', 'city', 'night'];
  assert.equal(new Set(places.map((name) => JSON.stringify(placed(name, 2)))).size, 4);
  for (const name of places) assert.deepEqual(placed(name, 3.7), placed(name, 3.7));
});

test('she blinks now and then', () => {
  const lids = Array.from({ length: 24 * 20 }, (_, i) => blinkAt(i / 24));
  const blinks = lids.filter((v, i) => v > 0.9 && lids[i - 1] <= 0.9).length;
  assert.ok(blinks >= 4 && blinks <= 9, `${blinks} blinks in 20 seconds`);
  assert.ok(lids.filter((v) => v > 0).length < lids.length * 0.1);
});

test('a moon in the story replaces the moon on the street', () => {
  const { ctx, log } = paper();
  drawPlace(ctx, 'night', 2, [{ icon: 'moon' }]);
  assert.notDeepEqual(log, placed('night', 2));
});
