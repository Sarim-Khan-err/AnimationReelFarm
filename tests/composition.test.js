// Where the character and the pictures stand. Two scenes in a row never look the same, and nothing covers the face.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { frameOf, spotsOf } from '../src/modules/draw/spots.js';
import { carryPictures, checkBoard, planScenes, putPicture } from '../src/modules/plan/index.js';
import { timeLines } from '../src/modules/timing/index.js';

const pictures = JSON.parse(fs.readFileSync(new URL('../src/modules/pictures/pictures.json', import.meta.url)));
const vocabulary = Object.fromEntries(Object.entries(pictures).map(([name, p]) => [name, p.tags]));
const plan = (script) => planScenes({ script, vocabulary }).scenes;
const layout = (s) => JSON.stringify([s.actors[0].at, s.props.map((p) => [p.at, p.size])]);
const look = (scenes) => scenes.map(layout);
const LINES = [
  'Coffee has a fake key.',
  'The dog ran.',
  'It is what it is.',
  'The moon and a rocket.',
  'Look at that tree!',
];
// Eleven scripts of twenty scenes, in every mix of none, one and two pictures.
const scripts = Array.from({ length: 11 }, (_, n) =>
  Array.from({ length: 20 }, (_, i) => LINES[(i * (n + 1) + ((i * i) >> 2)) % LINES.length]).join(' '),
);

test('two neighbouring scenes never have the same composition', () => {
  for (const script of scripts) {
    const seen = look(plan(script));
    seen.forEach((now, i) => assert.notEqual(now, seen[i - 1], `scene ${i + 1} of ${script.slice(0, 60)}`));
  }
});

test('eight scenes with one picture each use at least four compositions, and so do eight with two', () => {
  for (const line of ['The dog ran. ', 'The moon and a rocket. ']) {
    const scenes = plan(line.repeat(8));
    assert.ok(new Set(look(scenes)).size >= 4, look(scenes).join('\n'));
  }
});

test('every composition is a storyboard that the check accepts', () => {
  for (const script of scripts) {
    const { scenes, ...rest } = planScenes({ script, vocabulary });
    const time = timeLines({ lines: scenes.map((s) => s.line) });
    const board = { ...rest, duration: time.duration, scenes: scenes.map((s, i) => ({ ...s, ...time.scenes[i] })) };
    assert.equal(checkBoard(board).reason, undefined);
  }
});

test('the same script always gives the same compositions, and another script may start differently', () => {
  assert.deepEqual(plan(scripts[0]), plan(scripts[0]));
  const starts = ['A dog.', 'A dog ran.', 'A dog ran on.', 'The dog ran home.'].map((s) => layout(plan(s)[0]));
  assert.ok(new Set(starts).size > 1);
});

test('an added picture leaves the character where it is, away from the neighbours', () => {
  const scenes = plan(scripts[3]);
  scenes.forEach((scene, index) => {
    if (scene.props.length === 2) return;
    const more = putPicture({ scene, index, slot: scene.props.length, icon: 'cat' });
    assert.equal(more.actors[0].at, scene.actors[0].at);
    assert.equal(more.props.length, scene.props.length + 1);
    for (const next of [scenes[index - 1], scenes[index + 1]]) if (next) assert.notEqual(layout(more), layout(next));
  });
});

test('pictures that are kept after a change of words stand where their new scene has room', () => {
  const oldScenes = plan('The dog ran. The cat slept. The moon and a rocket.');
  oldScenes[0].props[0].icon = 'rocket';
  const scenes = carryPictures({ oldScenes, newScenes: plan('A new line. The dog ran. The cat slept. The tree.') });
  assert.equal(scenes[1].props[0].icon, 'rocket');
  const seen = look(scenes);
  seen.forEach((now, i) => assert.notEqual(now, seen[i - 1]));
});

test('nobody points to the side when the picture is above them', () => {
  for (const script of scripts)
    for (const s of plan(script)) if (s.props[0]?.at === 'top') assert.notEqual(s.actors[0].pose, 'point');
});

const scene = (at, spots, emotion = 'neutral') => ({
  actors: [{ at, emotion }],
  props: spots.map((spot) => ({ at: spot })),
});
test('any allowed storyboard gets pictures beside the character or above it, and never two in one spot', () => {
  const all = ['left', 'center', 'right', 'top', 'ground'];
  for (const at of ['left', 'center', 'right'])
    for (const a of all)
      for (const b of all) {
        const spots = spotsOf(scene(at, [a, b]));
        assert.notDeepEqual(spots[0], spots[1], `${at}: ${a}, ${b}`);
        for (const { side, level } of spots)
          if (level !== 'top')
            assert.ok(side === (at === 'left' ? 1 : at === 'right' ? -1 : side || 9), `${at}: ${a}, ${b}`);
      }
});
test('two pictures on the ground stand on both sides of a character in the middle', () => {
  assert.deepEqual(spotsOf(scene('center', ['ground', 'ground'])), [
    { side: -1, level: 'ground' },
    { side: 1, level: 'ground' },
  ]);
});
test('the camera comes close for a surprise and moves back for a picture above the head', () => {
  assert.equal(frameOf(scene('left', [], 'surprised')), 'close');
  assert.equal(frameOf(scene('left', ['right'], 'surprised')), 'close');
  assert.equal(frameOf(scene('center', ['top'], 'surprised')), 'wide');
  assert.equal(frameOf(scene('left', [])), 'near');
  assert.equal(frameOf(scene('left', ['right', 'ground'], 'surprised')), 'middle');
});

test('a late picture waits for its word then finishes entering while the line is still on screen', async () => {
  const { ageOf } = await import('../src/modules/draw/spots.js');
  const late = { props: [{ start: 1.8 }], dur: 2.2 };
  assert.ok(ageOf(late, 0, 1.7) < 0);
  assert.equal(ageOf(late, 0, 1.8), 0);
  assert.ok(ageOf(late, 0, 2.1) > 0.85);
  assert.equal(ageOf({ ...late, dur: 6 }, 0, 2.8).toFixed(2), '1.00');
});

test('a picture above the head enters below the caption instead of falling through it', () => {
  const scenes = plan('Moon! '.repeat(18));
  const above = scenes.flatMap((scene) => scene.props.filter((picture) => picture.at === 'top'));
  assert.ok(above.length);
  assert.ok(above.every((picture) => picture.motion !== 'drop'));
});
