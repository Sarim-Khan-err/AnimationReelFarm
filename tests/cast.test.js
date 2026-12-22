// Who plays in the 3D looks, and which pictures are real 3D objects.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { heroOf, HEROES, OBJECTS } from '../src/modules/draw/cast.js';

const read = (path) => fs.readFileSync(new URL(path, import.meta.url));
const pictures = JSON.parse(read('../src/modules/pictures/pictures.json'));

test('the script chooses the character, always the same one, and each one gets its turn', () => {
  const titles = Array.from({ length: 200 }, (_, i) => `This is reel number ${i}`);
  for (const kind of ['toy', 'clay']) {
    const chosen = titles.map((title) => heroOf(kind, title));
    assert.deepEqual(
      chosen,
      titles.map((title) => heroOf(kind, title)),
    );
    for (const name of HEROES[kind]) {
      const share = chosen.filter((c) => c === name).length / titles.length;
      assert.ok(share > 0.35 && share < 0.65, `${name} plays in ${share * 100}%`);
      assert.ok(fs.existsSync(new URL(`../src/modules/draw/models/hero-${name}.glb`, import.meta.url)), name);
    }
  }
});

test('the example keeps the two characters that the box shows', () => {
  assert.equal(heroOf('toy', 'Why does coffee wake you up?'), 'mage');
  assert.equal(heroOf('clay', 'Why does coffee wake you up?'), 'barbarian');
});

test('every picture with a 3D object exists, and so does the object', () => {
  const glb = read('../src/modules/draw/models/places.glb');
  const packed = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString());
  const objects = new Set(packed.nodes.map((node) => node.name));
  for (const [picture, object] of Object.entries(OBJECTS)) {
    assert.ok(Object.hasOwn(pictures, picture), `no picture ${picture}`);
    assert.ok(objects.has(object), `no object ${object} for ${picture}`);
  }
});

test('the clay octopus is a model with eight arms, even with no icon paths on hand', async () => {
  const { thing } = await import('../src/modules/draw/objects.js');
  const stage = { icons: new Map(), scene: { add() {} }, parts: new Map() };
  const animal = thing(stage, 'octopus', null, 'clay', 0);
  assert.ok(animal);
  assert.equal(animal.children.filter((mesh) => mesh.name === 'arm').length, 8);
  assert.ok(animal.userData.half > 0 && animal.userData.half < 0.6);
});
