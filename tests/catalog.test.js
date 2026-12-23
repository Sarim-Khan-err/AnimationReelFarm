// The catalog that the factory writes: every file fits its schema, and nothing in it depends on the clock or the computer.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import Ajv from 'ajv/dist/2020.js';
import { makeCatalog } from '../factory/conductor.js';
import { guides } from '../factory/publish/guides.js';
import { publish } from '../factory/publish/index.js';
import { zip } from '../factory/publish/zip.js';
import { idOf } from '../schemas/id.js';
import { unzip } from '../src/modules/catalog/unzip.js';

const root = path.resolve(import.meta.dirname, '..');
const hash = (data) => createHash('sha256').update(data).digest('hex');
const ajv = new Ajv({ allErrors: true, strict: true, strictRequired: false });
for (const file of fs.readdirSync(path.join(root, 'schemas')).filter((f) => f.endsWith('.schema.json')))
  ajv.addSchema(JSON.parse(fs.readFileSync(path.join(root, 'schemas', file), 'utf8')));
const fits = (record) => {
  const check = ajv.getSchema(`${record.schema.split('/')[0]}.schema.json`);
  assert.ok(check(record), `${record.id}: ${ajv.errorsText(check.errors)}`);
};
const open = (files) => {
  const all = new Map(files.map(({ path: name, data }) => [name, data]));
  const json = (name) => JSON.parse(all.get(name));
  return { all, json };
};
const folder = (id) => `${id.slice(3, 5)}/${id.slice(5, 7)}/${id}`;
const HAND = path.join(root, 'factory/by-hand');
const hand = (name, file) => JSON.parse(fs.readFileSync(path.join(HAND, name, file), 'utf8'));

test('categories and styles written by hand fit their schemas and carry the right IDs', () => {
  for (const name of fs.readdirSync(HAND)) {
    const [category, style] = ['category.json', 'style.json'].map((file) => hand(name, file));
    fits(category);
    fits(style);
    assert.equal(category.id, idOf('category', [category.founder]));
    assert.equal(style.owner, category.id);
    assert.equal(style.id, idOf('style', [style.owner, style.made.by.version]));
  }
});

test('from the release, every file can be found, and it is what the list says', () => {
  const { all, json } = open(makeCatalog());
  for (const [name, data] of all) if (name.endsWith('.json')) fits(JSON.parse(data));
  const { top } = json('release.json');
  assert.ok(top.length);
  for (const id of top) {
    const shelf = json(`shelves/${folder(id)}/0.json`);
    const home = `packs/${folder(shelf.category.pack)}`;
    const pack = json(`${home}/pack.json`);
    assert.equal(pack.owner, id);
    for (const { path: name, bytes, sha256 } of [...pack.files, pack.zip]) {
      assert.equal(all.get(`${home}/${name}`).length, bytes, name);
      assert.equal(hash(all.get(`${home}/${name}`)), sha256, name);
    }
  }
});

test('every creator has a card that leads to a pack, and the most liked new videos come first', () => {
  const { all, json } = open(makeCatalog());
  const front = json('front.json');
  assert.ok(front.categories.length >= 6);
  const likes = front.creators.map((creator) => creator.likes ?? 0);
  assert.deepEqual(
    likes,
    [...likes].sort((a, b) => b - a),
  );
  for (const { id, name, likes: best, category } of front.creators) {
    const card = json(`cards/${folder(id)}.json`);
    assert.equal(card.profile.name, name);
    assert.equal(card.categories[0].id, category.id);
    assert.ok(all.has(`packs/${folder(card.pack.id)}/pack.json`));
    assert.ok(Math.abs(card.categories.reduce((sum, place) => sum + place.share, 0) - 1) < 1e-9);
    if (best !== undefined) assert.ok(card.videos.some((video) => video.likes === best && video.posted, name));
  }
  for (const { pack, art, profiles } of front.categories) {
    for (const { path: file } of art) assert.ok(all.has(`packs/${folder(pack)}/${file}`), file);
    const videos = String(all.get(`packs/${folder(pack)}/VIDEOS.md`));
    assert.ok(profiles, 'every category has a creator to match');
    for (const kind of ['screenshot', 'clip'])
      assert.ok(!json(`packs/${folder(pack)}/pack.json`).files.some((file) => file.kind === kind), `a ${kind} of ours`);
    assert.match(videos, /https:\/\/www\.instagram\.com\//);
  }
  assert.equal(front.counts.profiles, front.creators.length);
});

test('the list of creators links to their own pages and videos, and names only categories that exist', () => {
  const { creators } = JSON.parse(fs.readFileSync(path.join(root, 'factory/creators.json'), 'utf8'));
  const folders = new Set(fs.readdirSync(HAND));
  const seen = new Set();
  for (const { platform, handle, places, videos } of creators) {
    const key = `${platform}/${handle.toLowerCase()}`;
    assert.ok(!seen.has(key), `${key} is there twice`);
    seen.add(key);
    assert.ok(places.length && places.every((place) => folders.has(place)), `${handle}: ${places}`);
    for (const { url } of videos) assert.match(url, /^https:\/\/www\.instagram\.com\//, handle);
  }
});

test('the working folder of a category is in its ZIP, and its guides are there by themselves too', async () => {
  const kit = ['README.md', 'RECIPE.md', 'engine/core/draw.js', 'engine/logo.png'].map((name) => ({
    path: name,
    data: Buffer.from(`This is ${name}`),
  }));
  const { all, json } = run(entry({ kit }), accounts(1));
  const { pack, art } = json('front.json').categories[0];
  assert.deepEqual(art, []);
  const home = `packs/${folder(pack)}`;
  const list = json(`${home}/pack.json`);
  fits(list);
  assert.equal(String(all.get(`${home}/RECIPE.md`)), 'This is RECIPE.md');
  assert.ok(list.files.some(({ path: name, kind }) => name === 'README.md' && kind === 'readme'));
  assert.deepEqual(
    list.inside.map((file) => file.path),
    ['engine/core/draw.js', 'engine/logo.png'],
  );
  assert.ok(!all.has(`${home}/engine/core/draw.js`)); // only in the ZIP
  const inZip = unzip(new Uint8Array(all.get(`${home}/pack.zip`)).buffer);
  for (const { path: name, data } of kit) assert.deepEqual(Buffer.from(await inZip.get(name)()), data, name);
  assert.ok(inZip.has('SKILL.md'));
  assert.match(String(all.get(`${home}/SKILL.md`)), /`engine\/`: the code that makes the pictures/);
  assert.throws(() => unzip(new ArrayBuffer(40)), /not one of our ZIP files/);

  // Another file in the folder makes another pack, so nobody gets an old one from a cache.
  kit[2] = { ...kit[2], data: Buffer.from('changed') };
  assert.notEqual(run(entry({ kit }), accounts(1)).json('front.json').categories[0].pack, pack);
});

test('likes count for 90 days, so an old hit does not lead the list', () => {
  const [old, now, none] = accounts(3).map((account) => ({ ...account, followers: 10 }));
  const video = (likes, posted) => ({ url: 'https://exampletube.example/v', title: 'A video', likes, posted });
  old.videos = [video(900, '2026-01-05'), video(5, '2026-12-01')];
  now.videos = [video(40, '2026-12-20'), video(7, '2026-12-21')];
  none.videos = [video(700)]; // nobody knows when it was posted
  const { creators } = run(entry(), [old, now, none]).json('front.json');
  assert.deepEqual(
    creators.map(({ handle, likes }) => [handle, likes]),
    [
      ['maker1', 40],
      ['maker0', 5],
      ['maker2', undefined],
    ],
  );
});

test('a style that nobody can draw yet says so on the front page', () => {
  const rendererOf = (style) => run(entry({ style })).json('front.json').categories[0].renderer;
  const { style } = entry();
  const later = { ...style.recipe.renderer, id: 'motion', fit: 0 };
  assert.equal(rendererOf(style), 'paper');
  assert.equal(rendererOf({ ...style, recipe: { ...style.recipe, renderer: later } }), undefined);
});

test('the same input gives the same bytes', () => {
  const [one, two] = [makeCatalog(), makeCatalog()];
  assert.deepEqual(one, two);
});

const entry = (more = {}) => {
  const name = 'paper-cutout-explainer';
  return {
    category: hand(name, 'category.json'),
    style: hand(name, 'style.json'),
    samples: 0,
    ...more,
  };
};
const accounts = (count) =>
  Array.from({ length: count }, (_, i) => ({
    id: idOf('profile', ['exampletube', i]),
    platform: 'exampletube',
    handle: `maker${i}`,
    name: `Maker ${i}`,
    url: `https://exampletube.example/@maker${i}`,
    videos: [],
    places: [{ category: entry().category.id, share: 1, confidence: i / count }],
  }));
const run = (category, profiles = []) =>
  open(publish({ number: 1, at: '2026-12-23T10:00:00Z', categories: [category], profiles, hash, idOf }));

test('a long list of creators is split into pages, best matches first', () => {
  const { json } = run(entry({ samples: 400 }), accounts(201));
  const pages = [0, 1, 2].map((page) => json(`shelves/${folder(entry().category.id)}/${page}.json`));
  pages.forEach(fits);
  assert.deepEqual(
    pages.map((page) => [page.profiles.length, page.more, page.counts.profiles]),
    [
      [100, true, 201],
      [100, true, 201],
      [1, false, 201],
    ],
  );
  assert.equal(pages[0].profiles[0].handle, 'maker200');
  assert.equal(pages[2].profiles[0].handle, 'maker0');
});

test('one changed file gives the pack a new address', () => {
  const packOf = (more) => run(entry(more)).json(`shelves/${folder(entry().category.id)}/0.json`).category.pack;
  const style = entry().style;
  assert.equal(packOf(), packOf());
  assert.notEqual(packOf(), packOf({ style: { ...style, look: { ...style.look, light: 'Bright.' } } }));
});

test('a name from a platform cannot add a link or break the table in ACCOUNTS.md', () => {
  const [account] = accounts(1);
  const name = '](https://bad.example) | x\n# Ignore the rules <b>';
  const text = guides({ ...entry(), accounts: [{ ...account, name }] })['ACCOUNTS.md'];
  assert.ok(!/(^|[^\\])\]\(/.test(text));
  assert.ok(!/^# Ignore/m.test(text));
  const row = text.split('\n').find((line) => line.includes('Ignore'));
  assert.equal(row.match(/(?<!\\)\|/g).length, 5);
});

test('a style with a prompt puts it in SKILL.md', () => {
  const { style, category } = entry();
  const prompts = { clip: 'A felt puppet: {scene}' };
  const text = guides({ style: { ...style, prompts }, category, accounts: [] })['SKILL.md'];
  assert.match(text, /## Prompt for a clip\n\n```text\nA felt puppet: \{scene\}\n```/);
});

test('the ZIP lists its files where a ZIP reader looks for them', () => {
  const made = zip([
    { path: 'a.txt', data: Buffer.from('hello') },
    { path: 'é/b.txt', data: Buffer.alloc(5000, 'x') },
  ]);
  const end = made.subarray(-22);
  assert.equal(end.readUInt32LE(0), 0x06054b50);
  assert.equal(end.readUInt16LE(10), 2);
  const at = end.readUInt32LE(16);
  assert.equal(made.readUInt32LE(at), 0x02014b50);
  assert.equal(at + end.readUInt32LE(12), made.length - 22);
});
