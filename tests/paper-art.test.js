// Our own drawings for the Paper look, and the list that says which drawing stands for which picture.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { ARTMAP } from '../src/modules/draw/paper-map.js';
import { generate } from '../vendor/collage-motion/scripts/lib/generate.mjs';

const at = (path) => new URL(`../${path}`, import.meta.url);
const json = (path) => JSON.parse(fs.readFileSync(at(path), 'utf8'));
const svgs = (path) => fs.readdirSync(at(path)).map((file) => file.replace(/\.svg$/, ''));
const pictures = json('src/modules/pictures/pictures.json');
const OURS = 'src/modules/draw/paper-art/';
const ours = svgs(OURS);
const theirs = svgs('vendor/collage-motion/assets/src/');
const kit = { palette: json('vendor/collage-motion/kit/palette.json') };

test('the twenty most common pictures without paper art have it now, and a book is a book', () => {
  const common =
    'brain flask key home snowflake trending-up swords heart-handshake mood-sad mood-happy paw tools-kitchen planet world school music eyeglass car dog cat book bandage hand-finger';
  assert.deepEqual(
    common.split(' ').filter((name) => !ours.includes(name)),
    [],
  );
});

for (const name of ours)
  test(`the drawing ${name} is safe, small and complete`, () => {
    const source = fs.readFileSync(at(`${OURS}${name}.svg`), 'utf8');
    assert.ok(Object.hasOwn(pictures, name), 'no picture has this name');
    assert.ok(!theirs.includes(name), 'collage-motion already has a drawing with this name');
    assert.ok(source.length < 6 * 1024, `${source.length} bytes`);
    assert.match(source, /<svg [^>]*viewBox="0 0 \d+ \d+"/);
    // Only shapes. That leaves no room for scripts, text, pictures or styles.
    const tags = new Set([...source.replace(/<!--.*?-->/gs, '').matchAll(/<([a-z]\w*)/gi)].map((m) => m[1]));
    const shapes = ['svg', 'g', 'path', 'polygon', 'polyline', 'line', 'circle', 'ellipse'];
    assert.deepEqual(
      [...tags].filter((tag) => !shapes.includes(tag)),
      [],
    );
    assert.doesNotMatch(source, /href|url\(|\son\w+=|style=|<!DOCTYPE/i);
    assert.deepEqual(source.match(/https?:[^"]*/g), ['http://www.w3.org/2000/svg']);
    // The paper cutter complains about unknown colours and about pieces that stick out of the drawing.
    const cut = generate(source, name, kit);
    assert.deepEqual(cut.warnings, []);
    assert.ok(cut.meta.pieces >= 4, `only ${cut.meta.pieces} pieces of paper`);
  });

test('every pair joins a picture that exists to a drawing that exists', () => {
  for (const [picture, drawing] of Object.entries(ARTMAP)) {
    assert.ok(Object.hasOwn(pictures, picture), `no picture is called ${picture}`);
    assert.ok(theirs.includes(drawing) || ours.includes(drawing), `no drawing is called ${drawing}`);
  }
});

test('the same paper person returns for the same title, and both people get their turn', async () => {
  const { heroOf } = await import('../src/modules/draw/cast.js');
  const titles = Array.from({ length: 200 }, (_, i) => 'The sky is blue ' + i);
  const people = titles.map((title) => heroOf('paper', title));
  assert.equal(new Set(people).size, 2);
  assert.deepEqual(
    people,
    titles.map((title) => heroOf('paper', title)),
  );
});
